import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { dashboard, filters } from './server.mjs';

test('UTC through date includes the last day and never exceeds cutoff', () => {
  const now = new Date('2026-12-09T10:00Z');
  const parse = value => filters(new URLSearchParams(value), now);
  assert.equal(parse('from=2026-12-01').lo, '2026-12-01T00:00:00.000Z');
  assert.equal(parse('to=2026-12-08').hi, '2026-12-09T00:00:00.000Z');
  assert.equal(parse('to=2026-12-09').hi, now.toISOString());
  for (const value of ['build=abc', 'qa=all', 'to=2026-12-10', 'from=2026-02-30',
    'from=2026-12-02&to=2026-12-01']) assert.throws(() => parse(value));
});

test('only an unexpired local session can read aggregates', async t => {
  let code, calls = 0, time = 0;
  const server = dashboard(value => { code = value; }, ({ qa }) => {
    calls++;
    if (qa === 'used') throw new Error('private connection detail');
    return { participation: [{ runs: 2 }] };
  }, () => time).listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  const request = (path, authorization = '', method = 'GET', headers = {}) =>
    fetch(base + path, { method, headers: { authorization, ...headers } });
  const signIn = token => request('/login', token, 'POST');
  for (const path of ['/', '/dashboard.js', '/style.css']) {
    const response = await request(path);
    assert.equal(response.status, 200);
    const body = await response.text();
    assert.ok(!body.includes(code));
    assert.doesNotMatch(body, /PGHOST|PGPASSWORD|postgresql:\/\/|private connection detail/);
  }
  const token = 'Bearer ' + code;
  assert.equal((await request('/report')).status, 401);
  assert.equal((await signIn('wrong')).status, 401);
  assert.equal((await request('/login', token, 'POST', { origin:'https://example.org' })).status, 403);
  const { session } = await (await signIn(token)).json();
  assert.ok(session);
  assert.equal((await signIn(token)).status, 401);
  assert.equal((await request('/report', token)).status, 401);
  assert.equal((await request('/report?qa=invalid', session)).status, 400);
  assert.equal((await request('/server.mjs', session)).status, 404);
  assert.equal((await request('/report', session, 'POST')).status, 404);
  assert.equal(calls, 0);
  const ok = await request('/report', session);
  assert.equal(ok.headers.get('cache-control'), 'no-store');
  assert.equal((await ok.json()).participation[0].runs, 2);
  const failure = await request('/report?qa=used', session);
  assert.equal(failure.status, 503);
  assert.equal(await failure.text(), 'null');
  assert.equal((await request('/logout', session, 'POST')).status, 200);
  assert.equal((await request('/report', session)).status, 401);
  const next = await (await signIn('Bearer ' + code)).json();
  time = 1800000;
  assert.equal((await request('/report', next.session)).status, 401);
  assert.equal(calls, 2);
});
