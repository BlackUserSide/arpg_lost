import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const host = '127.0.0.1';
const files = new Map([
  ['/', ['text/html; charset=utf-8', 'index.html']],
  ['/dashboard.js', ['text/javascript; charset=utf-8', 'dashboard.js']],
  ['/style.css', ['text/css; charset=utf-8', 'style.css']],
  ['/title.woff2', ['font/woff2', '../../node_modules/@fontsource/cormorant-sc/files/cormorant-sc-latin-700-normal.woff2']],
  ['/body.woff2', ['font/woff2', '../../node_modules/@fontsource/pt-sans/files/pt-sans-latin-400-normal.woff2']],
]);

export function filters(params, now = new Date()) {
  const { from = '', to = '', build = '', qa = 'clean' } = Object.fromEntries(params);
  const cutoff = now.toISOString();
  for (const day of [from, to]) {
    if (!day) continue;
    if (!/^\d{4}-\d\d-\d\d$/.test(day) || day.startsWith('0000') || day > cutoff.slice(0, 10)
        || new Date(day).toISOString().slice(0, 10) !== day) throw new Error('Invalid date');
  }
  if ((to && from > to) || !['clean', 'used', 'unknown'].includes(qa)
      || (build && !/^pages-[1-9]\d{0,19}-[1-9]\d{0,5}$/.test(build))) throw new Error('Invalid filter');
  const lo = from ? new Date(from).toISOString() : '-infinity';
  const hi = to && to < cutoff.slice(0, 10) ? new Date(Date.parse(to) + 86400000).toISOString() : cutoff;
  if (lo === hi) throw new Error('Empty time interval');
  return { lo, hi, cutoff, qa, build, complete: process.env.DASHBOARD_COMPLETE_HISTORY === 'true' };
}

export function query(params) {
  const args = Object.entries(params).flatMap(([key, value]) => ['-v', key + '=' + value]);
  return new Promise((resolve, reject) => {
    const child = execFile('psql', ['-XqAtw', '-v', 'ON_ERROR_STOP=1', ...args], {
      windowsHide: true, timeout: 20000, maxBuffer: 16 * 1024 * 1024,
      env: { ...process.env, PGSSLMODE: process.env.PGHOST === host ? 'disable' : 'verify-full',
        PGCONNECT_TIMEOUT: '5', PGOPTIONS: '-c default_transaction_read_only=on -c statement_timeout=15000' },
    }, (error, stdout) => {
      if (error) return reject(error);
      try { resolve(JSON.parse(stdout)); } catch (err) { reject(err); }
    });
    child.stdin.on('error', reject);
    child.stdin.end(`select telemetry.dashboard(:'lo', :'hi', :'cutoff', :'complete', :'qa', nullif(:'build',''));`);
  });
}

// One active tab. No cookies shared across localhost ports, no persistent browser storage.
export function dashboard(showCode, read = query, clock = Date.now) {
  let code, session, expires, busy = false;
  function rotate() {
    code = randomBytes(16).toString('hex');
    showCode(code);
  }
  rotate();
  return createServer(async (req, res) => {
    const origin = 'http://' + host + ':' + req.socket.localPort;
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; object-src 'none'");
    function send(status, body = null) {
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(body));
    }
    if ('http://' + req.headers.host !== origin || (req.headers.origin && req.headers.origin !== origin)
        || !req.url.startsWith('/') || req.url.startsWith('//')) return send(403);
    if (req.url === '/favicon.ico') return res.writeHead(204).end();
    const asset = files.get(req.url);
    if (req.method === 'GET' && asset) {
      try {
        const bytes = readFileSync(new URL(asset[1], import.meta.url));
        res.writeHead(200, { 'Content-Type': asset[0] });
        return res.end(bytes);
      } catch { return send(404); }
    }
    if (req.method === 'POST' && req.url === '/login') {
      if (req.headers.authorization !== 'Bearer ' + code) return send(401);
      session = 'Bearer ' + randomBytes(32).toString('hex');
      expires = clock() + 30 * 60 * 1000;
      rotate();
      return send(200, { session });
    }
    if (!session || req.headers.authorization !== session || clock() >= expires) return send(401);
    if (req.method === 'POST' && req.url === '/logout') {
      session = undefined;
      return send(200);
    }
    const url = new URL(req.url, origin);
    if (req.method !== 'GET' || url.pathname !== '/report') return send(404);
    let params;
    try { params = filters(url.searchParams); } catch { return send(400); }
    if (busy) return send(429);
    busy = true;
    try {
      const data = await read(params);
      if (session !== req.headers.authorization || clock() >= expires) return send(401);
      send(200, { ...params, ...data });
    } catch { send(503); } finally { busy = false; }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!process.env.PGHOST || !process.env.PGUSER || !process.env.PGDATABASE) {
    throw new Error('Set PGHOST, PGUSER and PGDATABASE for the reporting login. See tools/dashboard/README.md.');
  }
  dashboard(code => console.log('One-time login code:', code)).listen(8128, host,
    () => console.log('Open http://127.0.0.1:8128'));
}
