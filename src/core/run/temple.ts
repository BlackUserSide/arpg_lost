import { weightedPick } from '../items/generate';
import { add, distance, type Vec2 } from '../math';
import { createRng } from '../rng';
import type { Content } from '../world/content';
import { clearShot } from '../world/terrain';
import { clampToArena, spawnMob, spawnRadius, type Loadout, type MobState } from '../world/world';
import { createRun, mobPoolAt, ranked, rollEliteModifier } from './run';
import type { MapsData, RunState, TempleLayout, TempleState } from './types';

export type TempleRun = RunState & { temple: TempleState };

/** One permanent space. Reuse the altar and boss phases, with no combat rooms or waves. */
export function createTempleRun(content: Content, maps: MapsData, layout: TempleLayout, classId: string,
  seed: number, loadout: Loadout, mapLevel: number): TempleRun {
  const { template, eliteSites, sideSites, offsets, markCounts } = layout;
  const run = createRun(content, {
    ...maps, templates: { [template.id]: template }, rules: { ...maps.rules, combatRooms: 0 },
  }, classId, seed, loadout, mapLevel);
  const { world } = run;
  world.solidTerrain = true;
  const rng = createRng(run.rngState);
  const pool = mobPoolAt(maps.rules, run.mapLevel);
  if (!pool.length || !offsets.length || !sideSites.length) throw new Error('Empty temple encounter');
  const side = rng.int(0, sideSites.length - 1);
  const groups = [...eliteSites, ...sideSites].map((centre, index) => {
    const elite = index < eliteSites.length || index === eliteSites.length + side;
    const ids = offsets.map((offset, slot) => {
      const defId = weightedPick(rng, pool, e => e.weight)!.mobId;
      const isElite = elite && slot === 0;
      const modifier = isElite && rollEliteModifier(rng, maps.rules, run.mapLevel);
      const spawn = isElite ? {
        ...ranked(defId, 'elite', maps.rules.elites.scaling),
        ...(modifier ? { eliteModifier: modifier } : {}),
      } : { defId };
      const mob = spawnMob(world, content, spawn, add(centre, offset), []);
      mob.sleeping = true;
      if (isElite) run.eliteIds.push(mob.id);
      return mob.id;
    });
    return { centre, ids, active: false };
  });
  const candidates = [...run.eliteIds];
  const count = markCounts[rng.int(0, markCounts.length - 1)];
  if (!count || count > candidates.length) throw new Error('Invalid temple mark count');
  const markedIds = Array.from({ length: count }, () => candidates.splice(rng.int(0, candidates.length - 1), 1)[0]!);
  const remainingIds = world.mobs.map(m => m.id);
  run.rngState = rng.getState();
  const temple = { layout, groups, population: remainingIds.length, remainingIds, markedIds, ticks: 0 };
  const trial = Object.assign(run, { temple });
  const boss = maps.rules.boss;
  const largest = Math.max(world.player.radius, ...pool.map(e => spawnRadius(content, ranked(e.mobId, 'elite', maps.rules.elites.scaling))));
  validateLayout(trial, largest, spawnRadius(content, ranked(boss.mobId, 'boss', boss.scaling)));
  return trial;
}

function validateLayout({ temple, world }: TempleRun, largest: number, bossRadius: number): void {
  const { template } = temple.layout;
  const walkable = (p: Vec2, r: number) => distance(p, clampToArena(p, r, world)) < 1e-8;
  // A rectangle minus one strictly interior disk is connected. Check the expanded
  // disk against the inset perimeter, so every legal point has a path to entry.
  const ruin = world.obstacles[0];
  const clearance = Math.max(largest, bossRadius);
  if (world.obstacles.length !== 1 || !ruin ||
      Math.min(ruin.pos.x, world.bounds.width - ruin.pos.x, ruin.pos.y, world.bounds.height - ruin.pos.y)
        <= ruin.radius + 2 * clearance ||
      !walkable(template.entry, largest) || !walkable(template.altar, largest) || !walkable(template.bossSpawn, bossRadius)) {
    throw new Error('Unreachable temple layout');
  }
  for (const [i, mob] of world.mobs.entries()) {
    if (!walkable(mob.pos, Math.max(largest, mob.radius)) ||
        world.mobs.some((other, j) => j < i && distance(mob.pos, other.pos) < mob.radius + other.radius)) {
      throw new Error('Invalid temple spawn');
    }
  }
}

/** Supply the eligible screen/range filter for a tap. Manual aim bypasses this selection. */
export function templeAimTarget(run: TempleRun, eligible: (mob: MobState) => boolean): MobState | undefined {
  const from = run.world.player.pos;
  let best: MobState | undefined;
  let nearest = Infinity;
  for (const mob of run.world.mobs) {
    if (mob.life <= 0 || !eligible(mob) || !clearShot(run.world, from, mob.pos)) continue;
    if (best && !best.sleeping && mob.sleeping) continue;
    const edge = distance(from, mob.pos) - mob.radius;
    if (edge < nearest || (best?.sleeping && !mob.sleeping)) {
      best = mob;
      nearest = edge;
    }
  }
  return best;
}
