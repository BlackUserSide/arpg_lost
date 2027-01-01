import { mkdirSync, writeFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { distance } from '../../src/core/math';
import { planRunRewards, runOutcome, templeProgress } from '../../src/core/run/rewards';
import { createRun, stepRun } from '../../src/core/run/run';
import { createTempleRun } from '../../src/core/run/temple';
import type { RunState } from '../../src/core/run/types';
import { clearShot, detour } from '../../src/core/world/terrain';
import { content } from '../../src/data';
import { mapsData as maps } from '../../src/data/maps';
import { templeLayout as layout } from '../../src/data/temple';
import { playMap } from './mapPolicy';

const routes = ['rooms', 'rush', 'cap', 'full'] as const;
type Route = typeof routes[number];
const dt = 1 / 60;

function measure(hero: string, seed: number, route: Route) {
  const run: RunState = route === 'rooms' ? createRun(content, maps, hero, seed, {}, 1)
    : createTempleRun(content, maps, layout, hero, seed, {}, 1);
  const { world, temple } = run;
  const player = world.player;
  const plan = run.rooms.flatMap(r => r.waves.flat());
  const population = temple?.population ?? plan.length;
  const elites = temple ? run.eliteIds.length : plan.filter(m => m.rank === 'elite').length;
  const marks = temple?.markedIds.length ?? 0;
  const groupById = new Map(temple?.groups.flatMap(g => g.ids.map(id => [id, g] as const)));
  let combat = 0, travel = 0, idle = 0, recent = 0, peak = 0, groups = 0;
  let altar = 0, boss = 0, atAltar = 0, incoming = 0, outgoing = 0;
  let lockedVisit = false;
  const stationary = new Map<number, { since: number; pos: typeof player.pos }>();
  const suspects = new Set<number>();

  function readyForAltar() {
    if (!temple || temple.markedIds.length) return false;
    if (route === 'full') return !temple.remainingIds.length;
    return route === 'rush' || templeProgress(temple).shards === layout.shardCap;
  }

  function targets() {
    if (!temple) return world.mobs;
    if (run.phase !== 'altar') return world.mobs.filter(m => !m.sleeping);
    if (temple.markedIds.length) return world.mobs.filter(m => temple.markedIds.includes(m.id));
    return readyForAltar() ? [] : world.mobs.filter(m => temple.remainingIds.includes(m.id));
  }

  playMap(content, maps, hero, 1, '', seed, {}, hero === 'warrior', true, false, false, undefined, {
    run, targets,
    step(input, aim) {
      const from = player.pos;
      // Approach to contact. Two bodies can already be in melee range beside the ruin.
      const bypass = temple && (!input.basicAttack || !clearShot(world, from, aim)) &&
        detour(world, player, aim, distance(from, aim) - player.radius);
      const action = bypass ? { ...input, move: bypass, skills: [], basicAttack: false } : input;
      const events = stepRun(run, temple && run.phase === 'altar' && !readyForAltar()
        ? { ...action, interact: false } : action,
        content, maps, dt);
      for (const e of events) {
        if (e.type === 'altarActivated') {
          altar = run.elapsed;
          atAltar = temple ? templeProgress(temple).kills : world.kills;
        }
        if (e.type === 'bossSpawned') boss = run.elapsed;
        if (e.type === 'action') recent = 60;
        if (e.type === 'hit' || e.type === 'dot') {
          recent = 60;
          if (e.targetId === player.id) incoming += e.amount;
          else if (world.mobs.some(m => m.id === e.targetId) || events.some(d => d.type === 'death' && d.id === e.targetId))
            outgoing += e.amount;
        }
      }
      if (recent > 0) { combat++; recent--; }
      else if (distance(from, player.pos) > 0) travel++;
      else idle++;
      const active = world.mobs.filter(m => !m.sleeping);
      peak = Math.max(peak, active.length);
      if (temple) {
        if (temple.markedIds.length && distance(player.pos, layout.template.altar) <= maps.rules.altarRadius)
          lockedVisit = true;
        groups = Math.max(groups, new Set(active.flatMap(m => groupById.has(m.id) ? [groupById.get(m.id)] : [])).size);
        for (const m of active) {
          const sample = stationary.get(m.id);
          if (distance(m.pos, player.pos) < 520 || m.casting) stationary.delete(m.id);
          else if (!sample || distance(sample.pos, m.pos) > 5) stationary.set(m.id, { since: run.elapsed, pos: { ...m.pos } });
          else if (run.elapsed - sample.since >= 5) suspects.add(m.id);
        }
      }
      return events;
    },
  });
  const reward = run.status === 'active' ? null : planRunRewards(runOutcome(run, maps), maps.rewards);
  return {
    hero, seed, route, population, elites, marks, result: run.failReason ?? run.status, seconds: run.elapsed,
    travel: travel * dt, combat: combat * dt, idle: idle * dt, altar, atAltar, boss,
    fight: boss ? run.elapsed - boss : 0, kills: world.kills, xp: world.xpGained + run.bonusXp,
    originals: temple ? templeProgress(temple).kills : world.kills - Number(run.bossKilled),
    shards: reward?.shards ?? null, incoming, outgoing, tier: run.status === 'won' ? reward?.speedTier?.extraItems ?? 0 : -1,
    groups, peak, lockedVisit, remaining: temple?.markedIds.length ?? 0, suspects: suspects.size,
  };
}

it('compares map one routes on matched starting heroes', () => {
  const rows = [];
  for (let seed = 1; seed <= Number(process.env.TEMPLE_SEEDS ?? 60); seed++) {
    for (const hero of ['warrior', 'ranger', 'mage']) {
      for (const route of routes) {
        const row = measure(hero, seed, route);
        expect(row.travel + row.combat + row.idle).toBeCloseTo(row.seconds, 1);
        if (row.altar) {
          expect(row.remaining).toBe(0);
          if (route === 'cap') expect(row.atAltar).toBeGreaterThanOrEqual(53);
          if (route === 'full') expect(row.atAltar).toBe(row.population);
        }
        rows.push(row);
      }
    }
  }
  mkdirSync('docs/simulations', { recursive: true });
  writeFileSync('docs/simulations/temple.json', JSON.stringify(rows));
});
