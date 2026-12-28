import { parseBatch, type Policy } from '../../supabase/functions/beta-events/contract';

export type EventRow = Record<string, unknown>;
export interface Queue {
  events: EventRow[];
  retryAt: number;
  failures: number;
  limit: number;
}

export function emptyQueue(): Queue {
  return { events: [], retryAt: 0, failures: 0, limit: 20 };
}

const envelope = (events: EventRow[]) => JSON.stringify({ consent: true, events });

// Revalidate persisted data before sending. Every allowed field is ASCII.
export function prune(queue: Queue, installation: string, policy: Policy, now: number): void {
  queue.events = queue.events.slice(-100).filter(e =>
    now < policy.end && e?.installation_id === installation && Array.isArray(parseBatch(envelope([e]), policy, now)));
}

export interface DeliveryStats {
  conflicts: number;
  rejected: Record<number, number>;
}

type Reply = { status: number; results?: string[]; delay: number };

export async function deliver(url: string, events: EventRow[], controller: AbortController, keepalive: boolean): Promise<Reply> {
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(url, {
      method: 'POST', body: envelope(events), signal: controller.signal, keepalive,
      credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer',
      headers: { 'Content-Type': 'application/json' },
    });
    const delay = Number(response.headers.get('Retry-After')) * 1000;
    const reply = { status: response.status, delay: Number.isFinite(delay) ? delay : 0 };
    if (response.status !== 200) return reply;
    const { results } = await response.json();
    if (Array.isArray(results) && results.length === events.length &&
      results.every(r => r === 'accepted' || r === 'conflict')) return { ...reply, results };
    return reply;
  } catch {
    return { status: 0, delay: 0 };
  } finally {
    clearTimeout(timeout);
  }
}

export function settle(queue: Queue, sent: EventRow[], reply: Reply, stats: DeliveryStats, now: number): void {
  const { status, results, delay } = reply;
  if (!results && !(status >= 400 && status < 500 && status !== 429 && status !== 408)) {
    queue.failures = Math.min(queue.failures + 1, 10);
    const backoff = Math.min(300000, 1000 * 2 ** queue.failures);
    queue.retryAt = now + Math.max(delay, Math.ceil(backoff * (0.5 + crypto.getRandomValues(new Uint16Array(1))[0]! / 131072)));
    return;
  }
  queue.failures = queue.retryAt = 0;
  if (!results) {
    stats.rejected[status] = (stats.rejected[status] ?? 0) + 1;
    if (status === 413 && sent.length > 1) {
      queue.limit = Math.ceil(sent.length / 2);
      return;
    }
  } else {
    stats.conflicts += results.filter(r => r === 'conflict').length;
  }
  const ids = new Set(sent.map(e => e.event_id));
  queue.events = queue.events.filter(e => !ids.has(e.event_id));
}

export function batch(queue: Queue): EventRow[] {
  const events = queue.events.slice(0, Math.max(1, Math.min(20, queue.limit)));
  while (events.length && envelope(events).length > 16384) events.pop();
  return events;
}
