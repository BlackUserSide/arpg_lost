const login = document.querySelector('#login');
const logout = document.querySelector('#logout');
const panel = document.querySelector('#panel');
const status = document.querySelector('#status');
const filters = document.querySelector('#filters');
const results = document.querySelector('#results');
let session;
let expiry;

function element(tag, ...children) {
  const node = document.createElement(tag);
  node.append(...children);
  return node;
}

function group(className, ...children) {
  const node = element('div', ...children);
  node.className = className;
  return node;
}

function table(headings, rows) {
  if (!rows.length) return element('p', 'No observations.');
  const row = (tag, values) => element('tr', ...values.map(value => element(tag, value ?? 'N/A')));
  const wrapper = group('scroll', element('table', element('thead', row('th', headings)),
    element('tbody', ...rows.map(values => row('td', values)))));
  wrapper.tabIndex = 0;
  return wrapper;
}

function ratio(n, total) {
  if (!total) return 'N/A (0/0)';
  const bar = document.createElement('meter');
  bar.max = total;
  bar.value = n;
  return element('div', (100 * n / total).toFixed(1) + '% · ' + n + '/' + total, bar);
}

function pick(name, values, initial = '') {
  const input = document.createElement('select');
  if (!initial) input.add(new Option('All', ''));
  for (const value of [...new Set(values)].sort((a,b) => String(a).localeCompare(String(b), 'en', { numeric: true }))) {
    input.add(new Option(value, value));
  }
  input.value = initial;
  return element('label', name, input);
}

function maps(rows, progress) {
  const labels = [pick('Class', rows.map(r => r.class_id)), pick('Map', rows.map(r => r.map_level)),
    pick('Mission', rows.map(r => r.mission))];
  const level = pick('Hero level', Array.from({ length: 40 }, (_, i) => i + 1), '2');
  const body = element('div');
  const controls = group('detail', ...labels);
  function render() {
    const [hero, map, mission] = labels.map(label => label.control.value);
    const matches = r => (!hero || hero === r.class_id) && (!map || map === String(r.map_level))
      && (!mission || mission === r.mission);
    const selected = rows.filter(matches);
    const key = r => r.class_id + ' · ' + r.map_level + ' · ' + r.mission + (r.target ? ' → ' + r.target : '');
    const seconds = value => value == null ? 'N/A' : value + ' s';
    const levels = progress.filter(r => r.lvl === Number(level.control.value) && matches(r)
      && (map || mission ? r.map_level !== null : r.map_level === null));
    body.replaceChildren(
      table(['Class · map · mission', 'Installs', 'Runs', 'Win', 'Death', 'Timeout', 'Abandoned', 'Missing'],
        selected.map(r => [key(r), r.installations, r.runs, ratio(r.wins,r.decided), ratio(r.deaths,r.decided),
          ratio(r.timeouts,r.decided), ratio(r.abandons,r.runs), ratio(r.missing,r.runs)])),
      element('details', element('summary', 'Median duration by outcome'),
        table(['Class · map · mission', 'Win', 'Death', 'Timeout', 'Abandoned'],
          selected.map(r => [key(r), ...[r.win_s,r.death_s,r.timeout_s,r.abandon_s].map(seconds)]))),
      group('row', element('h3', 'Character progression'), level),
      table(['Class', 'Creation', 'Installs', 'Runs', 'Reached level', 'Levels / eligible run'],
        levels.map(r => [r.map_level ? key(r) : r.class_id, r.creation.replace('_',' '), r.installations, r.runs,
          ratio(r.reached, r.characters), r.eligible ? r.levels_per_run.toFixed(2) + ' · ' + r.gains + '/' + r.eligible : 'N/A'])));
  }
  controls.onchange = level.onchange = render;
  render();
  return element('section', element('h3', 'Map outcomes'),
    element('p', 'Win, death and timeout use decided runs. Abandoned and missing use all starts.'),
    controls, body);
}

function buildReport(data, build) {
  const rows = key => data[key].filter(r => r.build_id === build);
  const [totals] = rows('participation');
  const [quality] = rows('quality');
  const [replay] = rows('replay');
  const article = element('article', group('row', element('h2', build), element('small', 'QA · ' + data.qa)));
  if (totals) {
    article.append(group('cards', ...['Installations','Sessions','Characters','Runs'].map(name =>
      element('div', name, element('strong', totals[name.toLowerCase()])))),
    element('p', 'Participation counts valid starts in this build. Installations can overlap across builds.'));
  } else article.append(element('p', 'No valid starts in this window.'));
  const repeat = element('section', element('h3', 'Repeat play'),
    replay ? table(['Sessions', 'Installs', 'Runs', '2+ starts'],
      [[replay.sessions, replay.installations, replay.runs, ratio(replay.replayed, replay.sessions)]])
      : element('p', 'N/A · No sessions with a first start in range.'));
  const returns = element('section', element('h3', 'Return visits'));
  if (data.complete) {
    returns.append(table(['Day', 'Installs', 'Runs', 'Immature', 'Returned', 'Build Δ', 'QA Δ'],
      rows('retention').sort((a,b) => a.n-b.n).map(r => ['D' + r.n, r.installations, r.runs, r.immature,
        ratio(r.returned,r.eligible), r.changed_build, r.changed_qa])));
  } else returns.append(element('p', 'D1 / D7 and onboarding unavailable · Incomplete history.'));
  article.append(group('split', repeat, returns),
    element('p','Repeat play counts sessions starting their first run in range. Scroll wide tables for more columns.'));
  if (data.complete) article.append(element('h3','Onboarding'), table(
    ['First menu', 'Installs', 'Runs', 'Created', 'Started', 'Matched', 'First win', 'Ambiguous'],
    rows('onboarding').map(r => [r.has_character ? 'Existing hero' : 'New', r.installations, r.runs,
      ...[r.created,r.started,r.matched,r.wins].map(n => ratio(n,r.installations)), r.ambiguous])));
  const order = (a,b) => a.class_id.localeCompare(b.class_id) || a.map_level - b.map_level
    || String(a.mission).localeCompare(String(b.mission)) || String(a.creation).localeCompare(String(b.creation));
  if (totals) article.append(maps(rows('outcomes').sort(order), rows('progress').sort(order)));
  article.append(element('h3', 'Data quality'), table(
    ['Events', 'Clock anomalies', 'Starts without menu', 'Tied first starts', 'Unmatched ends'],
    quality ? [[quality.events, quality.clock_anomalies, quality.starts_without_menu,
      quality.tied_first_starts, quality.unmatched_ends]] : []));
  return article;
}

function lock(message) {
  clearTimeout(expiry);
  session = undefined;
  results.replaceChildren();
  panel.hidden = logout.hidden = true;
  login.hidden = false;
  status.textContent = message;
}

async function refresh() {
  const active = session;
  const fields = filters.elements;
  const params = new URLSearchParams(new FormData(filters));
  results.replaceChildren();
  status.textContent = 'Loading statistics…';
  for (const field of fields) field.disabled = true;
  try {
    const response = await fetch('/report?' + params, { headers: { Authorization: active } });
    const data = await response.json();
    if (active !== session) return;
    if (response.status === 401) return lock('Session expired. Enter the latest code.');
    if (response.status === 400) { status.textContent = 'Check the UTC date range.'; return; }
    if (!response.ok) throw new Error();
    const build = fields.build;
    build.replaceChildren(new Option('All builds',''));
    for (const id of new Set([...data.builds, data.build].filter(Boolean))) build.add(new Option(id,id));
    build.value = data.build;
    const builds = data.builds.filter(id => ['quality','participation','onboarding','retention','replay']
      .some(key => data[key].some(r => r.build_id === id)));
    status.textContent = 'Provisional · Received through ' + data.cutoff.slice(0,19).replace('T',' ') +
      ' UTC · ' + (data.complete ? 'Continuous history confirmed' : 'Incomplete history · Onboarding and D1 / D7 unavailable');
    results.replaceChildren(...builds.map(id => buildReport(data,id)));
    if (!builds.length) results.append(element('p','No observations for this selection.'));
  } catch {
    if (session === active) status.textContent = 'Statistics unavailable. Check the database connection and refresh.';
  } finally {
    for (const field of fields) field.disabled = false;
  }
}

filters.onsubmit = event => { event.preventDefault(); refresh(); };
filters.onchange = () => { results.replaceChildren(); status.textContent = 'Refresh to apply filters.'; };
logout.onclick = () => {
  fetch('/logout', { method:'POST', headers:{ Authorization:session } }).catch(() => {});
  lock('Signed out.');
};
login.onsubmit = async event => {
  event.preventDefault();
  const code = login.elements.code.value;
  login.reset();
  try {
    const response = await fetch('/login', { method:'POST', headers:{ Authorization:'Bearer ' + code } });
    if (!response.ok) return lock('Invalid code. Use the latest code from the terminal.');
    session = (await response.json()).session;
    expiry = setTimeout(() => lock('Session expired.'), 1800000);
    login.hidden = true;
    panel.hidden = logout.hidden = false;
    refresh();
  } catch { lock('Local server unavailable.'); }
};
