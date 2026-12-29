import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createCharacter, createProfile } from '../core/progression/profile';
import { createRun, stepRun } from '../core/run/run';
import { finishRun } from '../core/run/finish';
import { content } from '../data';
import { mapsData } from '../data/maps';
import { itemsData } from '../data/items';
import { profileRules } from '../data/profile';
import { saveProfile } from '../save/profileStore';
import { BetaEvents, KEY, type BetaConfig } from './betaEvents';
import { batch, emptyQueue, settle } from './betaDelivery';
import { pagesConfig, syntheticLaunch } from './betaConfig';

const build = 'pages-123456-1';
const hero = { id: 'c1', classId: 'mage', level: 2, name: 'Private Name' };
const map = { mapLevel: 10 };
const config: BetaConfig = {
  policy: { origin: 'https://example.github.io', start: 0, end: Date.UTC(2030, 0), builds: new Map([[build, 'standard']]) },
  build, endpoint: 'https://example.invalid/functions/v1/beta-events',
};
const storage = new Map<string, string>();
const state = () => JSON.parse(storage.get(KEY)!);
const send = vi.fn(async (_url: string, init: RequestInit) => {
  const { events } = JSON.parse(String(init.body));
  return Response.json({ results: events.map(() => 'accepted') });
});
const payload = (index: number) => JSON.parse(String(send.mock.calls[index]![1].body));
let events: BetaEvents;

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(Date.UTC(2026, 11, 1));
  vi.stubGlobal('navigator', { locks: { request: async (_: string, work: () => void) => work() } });
  vi.stubGlobal('localStorage', { getItem: (key: string) => storage.get(key), setItem: (k: string, v: string) => storage.set(k, v) });
  vi.stubGlobal('fetch', send);
  events = new BetaEvents(config);
});
afterEach(() => {
  events.destroy();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  storage.clear();
});

async function optIn() {
  expect(await events.menu(false, null, true)).toBe(true);
  await events.consent(true, false);
}

describe('closed-beta boundaries', () => {
  it('leaves seeded simulation, rewards and signed save bytes identical during an outage', async () => {
    await optIn();
    function play(client?: BetaEvents) {
      const profile = createProfile();
      const created = createCharacter(profile, { name: 'Test', classId: 'mage' }, profileRules, ['mage']);
      if (!created.ok) throw Error(created.error);
      const player = created.character;
      client?.created(player);
      const run = createRun(content, mapsData, player.classId, 42, {}, 1);
      client?.started(player, run);
      const input = { move: { x: 0, y: 0 }, aim: { x: 1, y: 0 }, basicAttack: true, skills: [] };
      for (let i = 0; i < 120; i++) stepRun(run, input, content, mapsData, 1 / 60);
      run.status = 'won';
      run.bossKilled = true;
      const summary = finishRun(profile, player.id, run, { maps: mapsData, items: itemsData, classes: content.classes });
      expect(summary).not.toBeNull();
      const saves = new Map<string, string>();
      saveProfile({ getItem: key => saves.get(key) ?? null, setItem: (key, value) => saves.set(key, value), removeItem: key => saves.delete(key) }, profile);
      client?.ended(run, player.level, false);
      return { saves, summary, world: JSON.stringify(run.world) };
    }
    const baseline = play();
    send.mockRejectedValueOnce(Error());
    const measured = play(events);
    await events.flush();
    expect(state().queue.failures).toBe(1);
    expect(measured).toEqual(baseline);
  });

  it('requires a standalone matching origin, approved artifact and explicit launch', () => {
    const fixture = syntheticLaunch();
    const { origin } = fixture.policy;
    expect(pagesConfig(build, origin, true)).toBeNull();
    expect(pagesConfig(build, origin, false, fixture)).toBeNull();
    expect(pagesConfig(build, origin + '.invalid', true, fixture)).toBeNull();
    expect(pagesConfig('pages-123456-2', origin, true, fixture)).toBeNull();
    expect(pagesConfig(build, origin, true, fixture)?.build).toBe(build);
  });

  it('has no identity, queue or network before consent and never backfills', async () => {
    await events.menu(false, null, true);
    await events.consent(false, false);
    events.created(hero);
    events.started(hero, map);
    await events.flush();
    expect(state().identity).toBeUndefined();
    expect(state().queue.events).toEqual([]);
    expect(send).not.toHaveBeenCalled();
    await events.consent(true, true);
    await events.flush();
    expect(payload(0).events).toEqual([expect.objectContaining({ event: 'session_started', has_character: true })]);
  });

  it('records only paired explicit outcomes, with separate immediate attempts and no private fields', async () => {
    await optIn();
    await events.menu(false, null, true);
    events.created(hero);
    const previous = structuredClone(hero);
    for (const reason of ['death', 'timeout', 'abandoned', null] as const) {
      events.started(hero, map);
      const result = { status: reason ? 'failed' as const : 'won' as const, failReason: reason, elapsed: 13.92 };
      events.ended(result, 3, reason === 'abandoned');
      events.ended(result, 3, false);
    }
    events.started(hero, map);
    events.ended({ status: 'failed', failReason: 'abandoned', elapsed: 0 }, 2, false);
    await events.flush(true);
    expect(send.mock.calls[0]![1]).toMatchObject({ keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer' });
    const rows = payload(0).events;
    expect(rows).toHaveLength(11);
    expect(rows[1]).toMatchObject({ event: 'character_created', qa: 'clean', class_id: 'mage' });
    expect(hero).toEqual(previous);
    expect(JSON.stringify(rows)).not.toContain(hero.name);
    expect(JSON.stringify(rows)).not.toContain('"c1"');
    const attempts = new Set();
    for (const [i, outcome] of ['death', 'timeout', 'abandoned', 'won'].entries()) {
      const start = rows[i * 2 + 2];
      attempts.add(start.run_id);
      expect(start).toMatchObject({ session_id: rows[0].session_id, character_id: rows[1].character_id, mission: 'standard', level_before: 2 });
      expect(start).not.toHaveProperty('target');
      expect(rows[i * 2 + 3]).toMatchObject({ run_id: start.run_id, outcome, elapsed_s: 13, level_after: 3 });
    }
    expect(attempts.size).toBe(4);
  });

  it('allows chapter values only in an approved chapter build', async () => {
    await optIn();
    events.started(hero, { ...map, chapterTarget: 10 });
    expect(state().queue.events).toHaveLength(1);
    events.destroy();
    events = new BetaEvents({ ...config, policy: { ...config.policy, builds: new Map([[build, 'chapters']]) } });
    await events.menu(true, 'sig', false);
    events.started(hero, { ...map, chapterTarget: 10 });
    events.started(hero, { ...map, mission: { kind: 'defend', target: 11, step: 2, rooms: 1, speed: 1, bonus: 0, duration: 240, guarded: 0 } });
    expect(state().queue.events.slice(-2)).toMatchObject([{ mission: 'chapter_boss', target: 10 }, { mission: 'defend', target: 11 }]);
  });

  it('preserves QA and mapped heroes over reload, retiring mappings for replacement profiles', async () => {
    await events.menu(true, 'old', false);
    await events.consent(true, true);
    events.started(hero, map);
    const first = state().queue.events[1];
    expect(first.qa).toBe('unknown');
    events.qaUsed();
    events.saved('new', ['c1']);
    events.destroy();
    events = new BetaEvents(config);
    await events.menu(true, 'new', false);
    events.started(hero, map);
    const next = state().queue.events.at(-1);
    expect(next).toMatchObject({ qa: 'used', installation_id: first.installation_id, character_id: first.character_id });
    expect(next.session_id).not.toBe(first.session_id);
    events.destroy();
    events = new BetaEvents(config);
    await events.menu(false, null, true);
    events.created(hero);
    expect(state().queue.events.at(-1).character_id).not.toBe(first.character_id);
    expect(state().queue.events.at(-1).qa).toBe('clean');
  });
});

describe('private delivery', () => {
  it('stops at the beta deadline even with retries pending', async () => {
    events = new BetaEvents({ ...config, policy: { ...config.policy, end: Date.now() + 500 } });
    await optIn();
    await vi.advanceTimersByTimeAsync(2000);
    expect(send).not.toHaveBeenCalled();
    expect(state().queue.events).toEqual([]);
    expect(events.choice).toBe('off');
  });

  it('aborts an outstanding upload on withdrawal from another tab', async () => {
    await optIn();
    send.mockImplementationOnce((_, init) => new Promise((_, reject) => init.signal!.addEventListener('abort', () => reject(Error()))));
    const pending = events.flush();
    await vi.advanceTimersByTimeAsync(1);
    const other = new BetaEvents(config);
    await other.menu(false, null, true);
    await other.consent(false, false);
    events.sync();
    await pending;
    expect(send.mock.calls[0]![1].signal?.aborted).toBe(true);
    expect(state().queue.events).toEqual([]);
    other.destroy();
  });

  it('fails closed if writes are blocked', async () => {
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => { throw Error(); } });
    await events.menu(false, null, true);
    await events.consent(true, false);
    events.created(hero);
    await events.flush();
    expect(events.choice).toBe('unavailable');
    expect(send).not.toHaveBeenCalled();
  });

  it('keeps stable payloads offline, on reload and after invalid replies or rate limiting', async () => {
    await optIn();
    send.mockRejectedValueOnce(Error()).mockResolvedValueOnce(Response.json({ results: [] }))
      .mockResolvedValueOnce(new Response(null, { status: 429, headers: { 'Retry-After': '60' } }));
    await events.flush();
    events.destroy();
    events = new BetaEvents(config);
    await events.menu(false, null, true);
    await events.flush(true);
    expect(send).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(9000);
    expect(send).toHaveBeenCalledTimes(3);
    await vi.advanceTimersByTimeAsync(50000);
    expect(send).toHaveBeenCalledTimes(3);
    await vi.advanceTimersByTimeAsync(10000);
    expect(send).toHaveBeenCalledTimes(4);
    expect(payload(3).events[0]).toEqual(payload(0).events[0]);
    expect(state().queue.events).toEqual([]);
  });

  it('discards timed-out events and retries across withdrawal, reload and re-consent', async () => {
    await optIn();
    const discarded = state().queue.events[0].event_id;
    send.mockImplementationOnce((_, init) => new Promise((_, reject) => init.signal!.addEventListener('abort', () => reject(Error()))));
    const pending = events.flush();
    await vi.advanceTimersByTimeAsync(8001);
    await pending;
    expect(state().queue.failures).toBe(1);
    await events.consent(false, false);
    expect(state().queue).toEqual(emptyQueue());
    events.created(hero);
    await vi.advanceTimersByTimeAsync(60000);
    events.destroy();
    events = new BetaEvents(config);
    expect(await events.menu(true, null, false)).toBe(false);
    expect(events.choice).toBe('off');
    events.started(hero, map);
    await vi.advanceTimersByTimeAsync(60000);
    expect(send).toHaveBeenCalledTimes(1);
    await events.consent(true, true);
    await vi.advanceTimersByTimeAsync(1500);
    expect(send).toHaveBeenCalledTimes(2);
    expect(payload(1).events).toEqual([expect.objectContaining({
      event: 'session_started', event_id: expect.not.stringMatching(discarded),
    })]);
  });

  it('treats legacy pending deletion as opt-out and drops obsolete credentials', async () => {
    await optIn();
    const old = state();
    old.choice = 'deleting';
    old.identity.proof = 'obsolete';
    storage.set(KEY, JSON.stringify(old));
    events.destroy();
    events = new BetaEvents(config);
    await events.menu(false, null, false);
    expect(events.choice).toBe('off');
    expect(state().identity).toEqual({ id: old.identity.id });
    expect(state().queue).toEqual(emptyQueue());
    expect(send).not.toHaveBeenCalled();
  });

  it('bounds the queue, removes untrusted extras and expires offline events', async () => {
    await optIn();
    for (let i = 0; i < 105; i++) events.started(hero, map);
    const stored = state();
    expect(stored.queue.events).toHaveLength(100);
    stored.queue.events[0].name = 'Private Name';
    storage.set(KEY, JSON.stringify(stored));
    await events.flush();
    expect(payload(0).events).toHaveLength(20);
    expect(state().queue.events).toHaveLength(79);
    vi.setSystemTime(Date.now() + 30 * 86400000);
    await events.flush();
    expect(send).toHaveBeenCalledTimes(1);
    expect(state().queue.events).toEqual([]);
  });

  it('splits oversized batches and counts conflicts separately from rejections', () => {
    const q = emptyQueue();
    q.events = Array.from({ length: 4 }, (_, event_id) => ({ event_id }));
    settle(q, batch(q), { status: 413, delay: 0 }, events.stats, Date.now());
    expect(batch(q)).toHaveLength(2);
    settle(q, batch(q), { status: 200, results: ['accepted', 'conflict'], delay: 0 }, events.stats, Date.now());
    settle(q, batch(q), { status: 422, delay: 0 }, events.stats, Date.now());
    expect(q.events).toHaveLength(0);
    expect(events.stats).toEqual({ conflicts: 1, rejected: { 413: 1, 422: 1 } });
  });
});
