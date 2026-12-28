export type Policy = {
  origin: string;
  builds: Map<string, 'standard' | 'chapters'>;
  start: number;
  end: number;
};

type Fields = Record<string, unknown>;

function object(value: unknown): value is Fields {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function oneOf(value: unknown, ...options: string[]) {
  return typeof value === 'string' && options.includes(value);
}

function uuid(value: unknown) {
  return typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(value);
}

function level(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 40;
}

function timestamp(value: unknown) {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value)) return NaN;
  const ms = Date.parse(value);
  return Number.isFinite(ms) && new Date(ms).toISOString() === value ? ms : NaN;
}

export function readPolicy(get: (key: string) => string | undefined): Policy | null {
  const origin = get('BETA_ORIGIN') ?? '';
  const start = timestamp(get('BETA_START'));
  const end = timestamp(get('BETA_END'));
  const builds: Policy['builds'] = new Map();
  if (!/^https:\/\/[a-z0-9-]+\.github\.io$/.test(origin) || !(start < end)) return null;
  for (const entry of (get('BETA_BUILDS') ?? '').split(',')) {
    const match = /^(pages-[1-9]\d{0,19}-[1-9]\d{0,5}):(standard|chapters)$/.exec(entry);
    if (!match?.[1] || builds.has(match[1])) return null;
    builds.set(match[1], match[2] === 'standard' ? 'standard' : 'chapters');
  }
  return { origin, start, end, builds };
}

function validEvent(e: Fields, policy: Policy, now: number) {
  const at = timestamp(e.at);
  if (
    e.v !== 1 || !uuid(e.event_id) || !uuid(e.installation_id) || !uuid(e.session_id) ||
    !oneOf(e.qa, 'clean', 'used', 'unknown') ||
    typeof e.build_id !== 'string' || !policy.builds.has(e.build_id) ||
    !(at >= policy.start && at <= now && at > now - 30 * 86400000)
  ) return false;

  // All eight common fields (including event) and each required extra are checked
  // explicitly. The exact count then excludes any additional keys, even nulls.
  const extras = Object.keys(e).length - 8;
  const hero = uuid(e.character_id) && oneOf(e.class_id, 'warrior', 'ranger', 'mage');
  switch (e.event) {
    case 'session_started':
      return extras === 1 && typeof e.has_character === 'boolean';
    case 'character_created':
      return extras === 2 && hero;
    case 'run_started':
      if (!hero || !uuid(e.run_id) || !level(e.level_before) || !level(e.map_level)) return false;
      if (e.mission === 'standard') return extras === 6;
      if (extras !== 7 || policy.builds.get(e.build_id) !== 'chapters' || !level(e.target)) return false;
      return e.mission === 'chapter_boss'
        ? e.target === e.map_level
        : oneOf(e.mission, 'clear', 'defend', 'escort') && e.target === e.map_level + 1;
    case 'run_ended':
      return extras === 4 && uuid(e.run_id) && level(e.level_after) &&
        oneOf(e.outcome, 'won', 'death', 'timeout', 'abandoned') &&
        typeof e.elapsed_s === 'number' && Number.isInteger(e.elapsed_s) &&
        e.elapsed_s >= 0 && e.elapsed_s <= 300;
    default:
      return false;
  }
}

export function parseBatch(raw: string, policy: Policy, now: number): Fields[] | 400 | 413 | 422 {
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return 400;
  }
  if (!object(body) || !Array.isArray(body.events)) return 422;
  const events: unknown[] = body.events;
  if (events.length > 20) return 413;
  if (body.consent !== true || Object.keys(body).length !== 2 || !events.length) return 422;

  // In valid JSON every colon outside strings introduces one object member.
  // Compare with the surviving keys to catch duplicates, including escaped spellings.
  // Only unsigned integer tokens are allowed, before JS rounding can hide fractions.
  const structure = raw.replace(/"(?:[^"\\]|\\.)*"/g, '');
  if (/[.\-+]|\d[eE]/.test(structure)) return 422;
  let members = 2;
  const batch: Fields[] = [];
  for (const e of events) {
    if (!object(e) || !validEvent(e, policy, now)) return 422;
    if (batch[0] && e.installation_id !== batch[0].installation_id) return 422;
    members += Object.keys(e).length;
    batch.push(e);
  }
  return structure.split(':').length === members + 1 ? batch : 422;
}
