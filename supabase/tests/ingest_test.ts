import assert from 'node:assert/strict';
import { readPolicy } from '../functions/beta-events/contract.ts';
import { handler, type Write } from '../functions/beta-events/handler.ts';
import { storage } from '../functions/beta-events/storage.ts';

const now = Date.now();
const day = 86400000;
const iso = (ms: number) => new Date(ms).toISOString();
const env: Record<string, string> = {
  BETA_ORIGIN: 'https://example.github.io',
  BETA_BUILDS: 'pages-1-1:standard,pages-2-1:chapters',
  BETA_START: iso(now - 31 * day),
  BETA_END: iso(now + day),
};
const policy = readPolicy((key) => env[key])!;
const headers = { origin: env.BETA_ORIGIN, 'content-type': 'application/json' };
const request = (body: BodyInit, init: RequestInit = {}) =>
  new Request('https://example.test/beta-events', { method: 'POST', headers, body, ...init });
const batch = (...events: unknown[]) => JSON.stringify({ consent: true, events });
const base = {
  v: 1,
  installation_id: crypto.randomUUID(),
  session_id: crypto.randomUUID(),
  build_id: 'pages-1-1',
  at: iso(now),
  qa: 'clean',
};
const session = {
  ...base,
  event_id: crypto.randomUUID(),
  event: 'session_started',
  has_character: false,
};
const hero = { class_id: 'mage', character_id: crypto.randomUUID() };
const creation = { ...base, ...hero, event_id: crypto.randomUUID(), event: 'character_created' };
const start = {
  ...base,
  ...hero,
  event_id: crypto.randomUUID(),
  event: 'run_started',
  run_id: crypto.randomUUID(),
  level_before: 1,
  map_level: 39,
  mission: 'standard',
};
const chapter = { ...start, mission: 'escort', target: 40, build_id: 'pages-2-1' };
const end = {
  ...base,
  event_id: crypto.randomUUID(),
  event: 'run_ended',
  run_id: start.run_id,
  level_after: 40,
  elapsed_s: 300,
  outcome: 'won',
};
const ok: Write = (events) => Promise.resolve({ results: events.map(() => 'accepted') });
const receive = handler(policy, ok, () => now);

Deno.test('closed by default, exact origin, preflight and write-only methods', async () => {
  for (const key of Object.keys(env)) {
    assert.equal(readPolicy((name) => name === key ? undefined : env[name]), null);
  }
  assert.equal(readPolicy((name) => name === 'BETA_BUILDS' ? 'pages-01-1:standard' : env[name]), null);
  for (const time of [policy.start - 1, policy.end]) {
    assert.equal((await handler(policy, ok, () => time)(request(batch(session)))).status, 403);
  }
  for (const origin of ['', 'null', headers.origin + '.evil.test']) {
    const response = await receive(request(batch(session), { headers: { ...headers, origin } }));
    assert.equal(response.status, 403);
    assert.equal(response.headers.get('access-control-allow-origin'), null);
  }
  for (const suffix of ['/events', '?select=*']) {
    const response = await receive(new Request('https://example.test/beta-events' + suffix, { headers }));
    assert.equal(response.status, 404);
    assert.equal(await response.text(), '');
  }
  for (const method of ['GET', 'HEAD', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']) {
    const response = await receive(new Request('https://example.test/beta-events', { method, headers }));
    assert.equal(response.status, method === 'OPTIONS' ? 204 : 405);
    assert.equal(response.headers.get('access-control-allow-origin'), headers.origin);
    assert.equal(await response.text(), '');
  }
});

Deno.test('strict v1, original JSON, one installation and positive consent before storage', async () => {
  let calls = 0;
  const check = handler(policy, (events, deadline) => {
    calls++;
    return ok(events, deadline);
  }, () => now);
  const raw = batch(session);
  for (
    const value of [
      'null',
      '{}',
      batch(),
      batch(null),
      batch([start]),
      batch(session, { ...end, installation_id: crypto.randomUUID() }),
      raw.replace('true', 'false'),
      raw.replace('"consent"', '"consent":false,"consent"'),
      raw.replace('"v":1', '"v":1,"\\u0076":1'),
      raw.replace('"v":1', '"v":1.00000000000000001'),
      raw.replace('"v":1', '"v":1e0'),
      ...[
        { event: 'other' },
        { v: 2 },
        { v: '1' },
        { qa: 'unknown ' },
        { session_id: null },
        { installation_id: '00000000-0000-0000-0000-000000000000' },
        { event_id: 'bad' },
        { build_id: 'pages-3-1' },
        { at: iso(now - 30 * day) },
        { at: iso(now + 1) },
        { at: '2026-02-30T00:00:00.000Z' },
        { received_at: iso(now) },
        { name: 'private' },
        { has_character: undefined },
        { has_character: 1 },
      ].map((change) => batch(start, { ...session, ...change })),
      batch({ ...creation, class_id: 'other' }),
      batch({ ...creation, character_id: false }),
      batch({ ...start, level_before: 0 }),
      batch({ ...start, map_level: 41 }),
      batch({ ...start, target: 40 }),
      batch({ ...chapter, build_id: base.build_id }),
      batch({ ...chapter, target: 39 }),
      batch({ ...chapter, mission: 'chapter_boss' }),
      batch({ ...chapter, mission: 'other' }),
      batch({ ...end, outcome: 'lost' }),
      batch({ ...end, level_after: 1.2 }),
      batch({ ...end, elapsed_s: -1 }),
      batch({ ...end, elapsed_s: 301 }),
    ]
  ) {
    const response = await check(request(value));
    assert.equal(response.status, 422);
    assert.equal(await response.text(), '');
  }
  assert.equal((await check(request('{'))).status, 400);
  assert.equal((await check(request(new Uint8Array([255])))).status, 400);
  assert.equal(
    (await check(request(raw, { headers: { ...headers, 'content-type': 'text/plain' } }))).status,
    415,
  );
  assert.equal(calls, 0);
});

Deno.test('bounded stream and batch, including exact limits and all mission forms', async () => {
  const full = batch(...Array(20).fill(start)).padEnd(16384);
  assert.equal((await receive(request(full))).status, 200);
  assert.equal(
    (await receive(request(full, { headers: { ...headers, 'content-length': '16385' } }))).status,
    413,
  );
  assert.equal((await receive(request(batch(...Array(21).fill(start))))).status, 413);
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(new TextEncoder().encode(full));
      controller.enqueue(new Uint8Array([32]));
      controller.close();
    },
  });
  assert.equal((await receive(request(stream))).status, 413);
  for (const mission of ['clear', 'defend', 'escort', 'chapter_boss']) {
    const target = mission === 'chapter_boss' ? 39 : 40;
    assert.equal((await receive(request(batch({ ...chapter, mission, target })))).status, 200);
  }
});

Deno.test('no acknowledgement until commit, no payload or error reflection', async () => {
  const pending = Promise.withResolvers<unknown>();
  const called = Promise.withResolvers<void>();
  const response = handler(policy, () => {
    called.resolve();
    return pending.promise;
  })(request(batch(session)));
  await called.promise;
  assert.equal(await Promise.race([response, Promise.resolve('pending')]), 'pending');
  pending.reject(new Error('private connection details'));
  const failure = await response;
  assert.equal(failure.status, 503);
  assert.equal(await failure.text(), '');
  for (const result of [null, { results: [session] }, { results: [] }]) {
    const reject = handler(policy, () => Promise.resolve(result));
    assert.equal((await reject(request(batch(session)))).status, 503);
  }
  const limited = handler(policy, () => Promise.resolve({ retry_after: 42 }));
  const retry = await limited(request(batch(session)));
  assert.equal(retry.status, 429);
  assert.equal(retry.headers.get('Retry-After'), '42');
  assert.equal(await retry.text(), '');
});

Deno.test('local PostgreSQL over TLS: end first, retries, conflicts and outage', {
  ignore: Deno.args[0] !== '--local-postgres',
}, async () => {
  const ca = await Deno.readTextFile(Deno.args[1]);
  const db = storage('postgres://test_writer@127.0.0.1:56118/postgres', ca);
  const server = Deno.serve(
    { hostname: '127.0.0.1', port: 0, onListen: () => {} },
    handler(policy, db.write),
  );
  const send = (body: string) =>
    fetch('http://127.0.0.1:' + server.addr.port + '/beta-events', { method: 'POST', headers, body });
  try {
    const first = await send(batch(end, session, creation, start));
    assert.equal(first.status, 200);
    assert.deepEqual(await first.json(), { results: Array(4).fill('accepted') });
    const retry = await send(batch(
      end,
      { ...start, map_level: 21 },
      { ...end, event_id: crypto.randomUUID() },
      start,
    ));
    assert.deepEqual(await retry.json(), { results: ['accepted', 'conflict', 'conflict', 'accepted'] });
  } finally {
    await server.shutdown();
    await db.close();
  }
  const offline = storage('postgres://test_writer@127.0.0.1:1/postgres', ca);
  try {
    const response = await handler(policy, offline.write)(request(batch(session)));
    assert.equal(response.status, 503);
    assert.equal(await response.text(), '');
  } finally {
    await offline.close();
  }
});
