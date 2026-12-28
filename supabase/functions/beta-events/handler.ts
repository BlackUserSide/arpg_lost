import { parseBatch, type Policy } from './contract.ts';

export type Write = (events: Record<string, unknown>[], end: number) => Promise<unknown>;
const maxBytes = 16 * 1024;

async function readBody(request: Request): Promise<string | 400 | 413> {
  if (Number(request.headers.get('content-length')) > maxBytes) return 413;
  if (!request.body) return 400;
  const reader = request.body.getReader();
  const bytes = new Uint8Array(maxBytes);
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (size + value.byteLength > maxBytes) {
        void reader.cancel().catch(() => {});
        return 413;
      }
      bytes.set(value, size);
      size += value.byteLength;
    }
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, size));
  } catch {
    return 400;
  } finally {
    reader.releaseLock();
  }
}

export function handler(policy: Policy | null, write: Write, clock = Date.now) {
  return async (request: Request): Promise<Response> => {
    const headers = new Headers({ 'Vary': 'Origin', 'Cache-Control': 'no-store' });
    function empty(status: number, retry?: number) {
      if (retry) headers.set('Retry-After', String(retry));
      return new Response(null, { status, headers });
    }

    if (!policy || request.headers.get('origin') !== policy.origin) return empty(403);
    headers.set('Access-Control-Allow-Origin', policy.origin);
    headers.set('Access-Control-Expose-Headers', 'Retry-After');
    const url = new URL(request.url);
    if (!url.pathname.endsWith('/beta-events') || url.search) return empty(404);
    if (request.method === 'OPTIONS') {
      headers.set('Access-Control-Allow-Methods', 'POST');
      headers.set('Access-Control-Allow-Headers', 'Content-Type');
      headers.set('Access-Control-Max-Age', '600');
      return empty(204);
    }
    if (request.method !== 'POST') {
      headers.set('Allow', 'POST, OPTIONS');
      return empty(405);
    }
    if (
      !/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(request.headers.get('content-type') ?? '') ||
      request.headers.has('content-encoding')
    ) return empty(415);

    const raw = await readBody(request);
    if (typeof raw !== 'string') return empty(raw);
    const now = clock();
    if (now < policy.start || now >= policy.end) return empty(403);
    const batch = parseBatch(raw, policy, now);
    if (typeof batch === 'number') return empty(batch);

    try {
      const reply = await write(batch, policy.end);
      if (reply && typeof reply === 'object') {
        if (
          'retry_after' in reply && typeof reply.retry_after === 'number' &&
          Number.isInteger(reply.retry_after) && reply.retry_after >= 1 && reply.retry_after <= 86400
        ) {
          return empty(429, reply.retry_after);
        }
        if (
          'results' in reply && Array.isArray(reply.results) && reply.results.length === batch.length &&
          reply.results.every((value) => value === 'accepted' || value === 'conflict')
        ) {
          return Response.json({ results: reply.results }, { headers });
        }
      }
    } catch (error) {
      // Reject expired or otherwise invalid rows without exposing diagnostics.
      if (
        error instanceof Error && 'code' in error &&
        (error.code === '22023' || error.code === '23514')
      ) return empty(422);
    }
    return empty(503, 5);
  };
}
