import { describe, expect, it } from 'vitest';
import { content } from '../../data/index';
import { itemsData } from '../../data/items';
import { mapsData } from '../../data/maps';
import { templeLayout as layout } from '../../data/temple';
import { add, distance, sub, vec, type Vec2 } from '../math';
import { createCharacter, createProfile } from '../progression/profile';
import { allyTarget, spawnMob, type Loadout } from '../world/world';
import { clearShot, travelDistance } from '../world/terrain';
import { missionFor } from './chapters';
import { finishRun } from './finish';
import { planRunRewards, runOutcome, templeProgress } from './rewards';
import { canActivateAltar, createRun, openDoor, stepRun } from './run';
import { createTempleRun, templeAimTarget, type TempleRun } from './temple';
import type { RunInput } from './types';

const dt = 1 / 60;
const idle = { move: vec(0, 0), aim: vec(0, 0), basicAttack: false, skills: [] };
const interact = { ...idle, interact: true };
const { entry, altar } = layout.template;
const at = (x: number, y = 0) => add(entry, vec(x, y));
const trial = (id = 'warrior', seed = 3, loadout: Loadout = {}) =>
  createTempleRun(content, mapsData, layout, id, seed, loadout, 1);
const tick = (run: TempleRun, input: RunInput = idle) => stepRun(run, input, content, mapsData, dt);
function wait(run: TempleRun, steps: number) {
  for (let i = 0; i < steps; i++) tick(run);
}
function walk(run: TempleRun, goal: Vec2) {
  const player = run.world.player;
  for (let i = 0; i < 1000 && distance(player.pos, goal) > 2; i++) {
    tick(run, { ...idle, move: sub(goal, player.pos) });
  }
  expect(distance(player.pos, goal)).toBeLessThanOrEqual(2);
}
function unlock(run: TempleRun) {
  run.world.player.pos = altar;
  for (const mob of run.world.mobs) if (run.temple.markedIds.includes(mob.id)) mob.life = 0;
  tick(run);
  expect(canActivateAltar(run, mapsData)).toBe(true);
}
function summon(run: TempleRun) {
  unlock(run);
  tick(run, interact);
  wait(run, 89);
  expect(run.bossId).toBeNull();
  expect(tick(run, interact)).toContainEqual(expect.objectContaining({ type: 'bossSpawned' }));
  return run.world.mobs.find(m => m.id === run.bossId)!;
}
function lethalZone(run: TempleRun) {
  run.world.hostileZones.push({ id: run.world.nextId++, sourceId: 1, sourceDefId: 'zombie', abilityId: 'explosive',
    pos: run.world.player.pos, radius: 50, remaining: dt, total: dt, damage: { physical: { min: 100000, max: 100000 } } });
}

describe('open temple encounters', () => {
  it('leaves the campaign and experimental escort on timed wave rules', () => {
    const mission = missionFor({ unlocked: 11, chapter: { target: 11, wins: 3, timeouts: 0, complete: false } }, 11, 120);
    expect(mission?.kind).toBe('escort');
    for (const m of [undefined, mission]) {
      const run = createRun(content, mapsData, 'mage', 3, {}, 11, m);
      expect(run.temple).toBeUndefined();
      expect(run.world.solidTerrain).toBeUndefined();
      expect(run.phase).toBe('waves');
      run.waveTimer = dt;
      expect(stepRun(run, idle, content, mapsData, dt).some(e => e.type === 'waveStart')).toBe(true);
      run.elapsed = mapsData.rules.timeLimit - dt;
      stepRun(run, idle, content, mapsData, dt);
      expect(run.failReason).toBe('timeout');
    }
  });

  it('rolls the four sites and all eleven distinct subsets for each side choice', () => {
    const cases = new Set<string>();
    for (let seed = 1; seed <= 1000 && cases.size < 44; seed++) {
      const run = trial('mage', seed);
      const { groups, markedIds } = run.temple;
      expect(groups.map(g => g.ids.length)).toEqual(Array(7).fill(10));
      expect(run.eliteIds.slice(0, 3)).toEqual([1, 11, 21]);
      expect(run.eliteIds).toHaveLength(4);
      expect(new Set(markedIds).size).toBe(markedIds.length);
      expect(markedIds.every(id => run.eliteIds.includes(id))).toBe(true);
      expect([2, 3, 4]).toContain(markedIds.length);
      cases.add([run.eliteIds[3], ...[...markedIds].sort()].join(','));
    }
    expect(cases.size).toBe(44);
    expect([1, 2, 3].map(seed => trial('mage', seed).temple.markedIds)).toEqual([[51, 21, 1, 11], [1, 31, 21], [51, 1]]);
  });

  it('rejects inaccessible points and overlapping bodies before play', () => {
    const create = (config: typeof layout) => createTempleRun(content, mapsData, config, 'mage', 1, {}, 1);
    expect(() => create({ ...layout, template: { ...layout.template, altar: at(1400) } })).toThrow(/layout/);
    expect(() => create({ ...layout, offsets: [vec(0, 0), vec(0, 0)] })).toThrow(/spawn/);
    expect(() => create({ ...layout, eliteSites: [at(1400), ...layout.eliteSites.slice(1)] })).toThrow(/spawn/);
  });

  it('keeps all routes open both ways for the largest eligible elite', () => {
    const run = trial();
    const radius = Math.max(...Object.values(content.mobs).filter(m => !m.boss).map(m => m.radius)) * mapsData.rules.elites.scaling.radius;
    const paths = [
      [at(950, 200), at(2000, 200)],
      ...[-1, 1].map(s => [at(1050, s * 650), at(1450, s * 550), at(1900, s * 600)]),
    ];
    for (const path of paths) {
      const points = [entry, at(550), at(950), ...path, at(2000), altar];
      for (const route of [points, [...points].reverse()]) {
        route.slice(1).forEach((to, i) => {
          const from = route[i]!;
          const d = distance(from, to);
          const dir = vec((to.x - from.x) / d, (to.y - from.y) / d);
          expect(travelDistance(run.world, from, radius, dir, d)).toBe(d);
        });
      }
    }
  });

  it('walks the bypass to the locked altar, pulls two groups on return and retreats without a reset', () => {
    const run = trial();
    run.world.player.invulnerable = 100;
    for (const p of [at(0, 300), at(950, 300), at(950, 200), at(2000, 200), altar]) walk(run, p);
    tick(run, interact);
    expect(run.phase).toBe('altar');
    expect(run.world.mobs.every(m => m.sleeping)).toBe(true);
    for (const p of [at(2000), at(1900, 600), at(1450, 550), at(1450, 200), at(950, 200), at(0, 300), entry]) walk(run, p);
    expect(run.temple.groups.map(g => g.active)).toEqual([false, false, true, false, false, false, true]);
    expect(run.world.mobs).toHaveLength(70);
    expect(openDoor(run, mapsData)).toBeNull();
    expect(run.world.mobs.filter(m => !m.sleeping).every(m => m.pos.x < at(1450).x)).toBe(true);
  });

  it('brings a crowd through the eastern crossing without waking neighbouring groups', () => {
    const run = trial();
    const { player } = run.world;
    player.invulnerable = 100;
    player.pos = at(1900, -600);
    tick(run);
    player.pos = at(1900, 600);
    tick(run);
    player.pos = at(2550);
    wait(run, 900);
    const active = run.world.mobs.filter(m => !m.sleeping);
    expect(active).toHaveLength(20);
    expect(active.every(m => m.pos.x > at(2000).x)).toBe(true);
    expect(run.temple.groups.filter(g => g.active)).toHaveLength(2);
  });

  it('requires sight at the inclusive alert boundary and ignores missed shots', () => {
    const run = trial('ranger');
    const { player } = run.world;
    player.pos = at(349);
    tick(run, { ...idle, aim: at(349, 500), basicAttack: true });
    wait(run, 55);
    expect(run.temple.groups[0]!.active).toBe(false);
    player.pos = at(350);
    run.world.obstacles = [{ pos: at(450), radius: 15 }];
    tick(run);
    expect(run.temple.groups[0]!.active).toBe(false);
    run.world.obstacles = [];
    tick(run);
    expect(run.world.mobs.filter(m => !m.sleeping)).toHaveLength(10);
  });

  it('blocks direct shots at rubble and wakes all survivors of a lethal ranged opener', () => {
    const run = trial('ranger');
    const { player, mobs } = run.world;
    player.pos = at(1100);
    mobs[0]!.pos = at(1650);
    mobs[0]!.life = 1;
    tick(run, { ...idle, aim: at(1650), basicAttack: true });
    wait(run, 60);
    expect(run.world.projectiles).toHaveLength(0);
    expect(run.temple.groups[0]!.active).toBe(false);
    player.pos = at(1100, 200);
    mobs[0]!.pos = at(1650, 200);
    tick(run, { ...idle, aim: mobs[0]!.pos, basicAttack: true });
    wait(run, 48);
    expect(run.world.mobs.filter(m => !m.sleeping)).toHaveLength(9);
    expect(run.temple.markedIds).toEqual([51]);
  });

  it('routes a marked archer around cover until it can shoot', () => {
    const archers = { ...mapsData, rules: { ...mapsData.rules, waves: { ...mapsData.rules.waves, mobPool: [{ mobId: 'archer', weight: 1 }] } } };
    const run = createTempleRun(content, archers, layout, 'mage', 3, {}, 1);
    const mark = run.world.mobs[0]!;
    run.world.player.pos = at(350);
    tick(run);
    mark.pos = at(1150);
    run.world.player.pos = at(1650);
    expect(clearShot(run.world, mark.pos, run.world.player.pos)).toBe(false);
    let fired = false;
    for (let i = 0; i < 600 && !fired; i++) fired = tick(run).some(e => e.type === 'mobAttack' && e.id === mark.id);
    expect(fired).toBe(true);
    expect(clearShot(run.world, mark.pos, run.world.player.pos)).toBe(true);
  });

  it.each([['warrior', 1, 230], ['ranger', 2, 200], ['mage', 2, 350]] as const)(
    '%s replays the same movement skill, with full travel or first contact', (id, slot, range) => {
      function play(y: number) {
        const run = trial(id);
        const hero = run.world.player;
        hero.pos = at(1220, y);
        hero.resource = 100;
        tick(run, { ...idle, aim: at(2000, y), skills: [0, 1, 2].map(i => i === slot) });
        expect(hero.resource).toBeLessThan(100);
        wait(run, 25);
        expect(hero.pos.x).toBeCloseTo(y ? at(1220 + range).x : at(1280).x - hero.radius);
        if (id === 'ranger') expect(hero.buffs.some(b => b.id === 'roll_haste')).toBe(true);
        hero.pos = at(350);
        tick(run, { ...idle, aim: at(550), basicAttack: true });
        wait(run, 45);
        return run;
      }
      expect(play(200)).toEqual(play(200));
      play(0);
    });

  it('uses active targets first for taps and allies, and counts a distant ally kill', () => {
    const run = trial('mage', 3, { mechanics: itemsData.uniques.abyss_eye!.mechanics! });
    const { world } = run;
    const mark = world.mobs[0]!;
    const sleeper = world.mobs[10]!;
    world.player.pos = at(350);
    world.mobs[1]!.life = 0;
    tick(run);
    const ally = world.allies[0]!;
    world.player.pos = entry;
    ally.pos = at(50);
    sleeper.pos = at(55);
    mark.pos = at(72);
    mark.life = 1;
    expect(templeAimTarget(run, () => true)).toBe(mark);
    expect(templeAimTarget(run, m => m.pos.x <= at(55).x)).toBe(sleeper);
    expect(allyTarget(world, ally)).toBe(mark);
    expect(tick(run)).toContainEqual(expect.objectContaining({ type: 'allyKill', mobId: mark.id }));
    expect(run.temple.markedIds).toEqual([51]);
    expect(templeProgress(run.temple).kills).toBe(2);
    expect(sleeper.sleeping).toBe(true);
  });

  it('wakes multiple packs hit by one trap and keeps active enemies and effects through activation', () => {
    const run = trial('ranger', 3, { mechanics: itemsData.uniques.abyss_eye!.mechanics! });
    const { world } = run;
    world.mobs[2]!.pos = at(300);
    world.mobs[12]!.pos = at(310);
    tick(run, { ...idle, aim: at(300), skills: [false, true] });
    wait(run, 31);
    expect(run.temple.groups.filter(g => g.active)).toHaveLength(2);
    unlock(run);
    const pursuer = world.mobs.find(m => !m.sleeping)!;
    const start = distance(pursuer.pos, altar);
    const action = world.player.actions.basicAttack;
    world.player.echoes.push({ timer: 0.2, actionId: action.id, action, facing: vec(-1, 0), aim: entry });
    world.decoys.push({ id: world.nextId++, pos: entry, radius: 10, kind: 'decoy', remaining: 3, bossTauntRemaining: 1, tauntRadius: 30 });
    world.hostileZones.push({ id: world.nextId++, pos: entry, sourceId: 1, sourceDefId: 'zombie', abilityId: 'explosive', radius: 50, remaining: 3, total: 3 });
    world.player.actionTimer = 0;
    world.player.cooldowns = {};
    tick(run, { ...interact, aim: entry, skills: [false, true] });
    expect(run.phase).toBe('summoning');
    expect(world.traps).toHaveLength(1);
    expect(world.player.echoes).toHaveLength(1);
    wait(run, 12);
    expect(world.projectiles.filter(p => p.owner === 'player' && p.sourceId === action.id)).toHaveLength(1);
    wait(run, 80);
    expect(run.phase).toBe('boss');
    expect(distance(pursuer.pos, altar)).toBeLessThan(start);
    expect(world.traps).toHaveLength(1);
    expect(world.decoys).toHaveLength(1);
    expect(world.hostileZones.some(z => z.total === 3)).toBe(true);
    expect(world.allies.length).toBeGreaterThan(0);
  });
});

describe('temple objectives and settlement', () => {
  it('ignores unmarked elites, repeated deaths, raised enemies, replacements and summons', () => {
    const run = trial();
    const { world, temple } = run;
    world.player.pos = altar;
    world.mobs[10]!.life = 0;
    tick(run, interact);
    expect(temple.markedIds).toEqual([51, 1]);
    const first = world.mobs[0]!;
    first.life = 0;
    tick(run);
    expect(temple.markedIds).toEqual([51]);
    world.mobs.push({ ...first });
    spawnMob(world, content, { defId: 'runner' }, entry, []).life = 0;
    spawnMob(world, content, { defId: 'runner', summonerId: 51 }, entry, []).life = 0;
    tick(run);
    expect(templeProgress(temple).kills).toBe(2);
    for (const mob of world.mobs.filter(m => m.id !== 51).slice(0, 50)) mob.life = 0;
    tick(run);
    expect(templeProgress(temple)).toMatchObject({ kills: 52, shards: 5 });
    world.mobs.find(m => m.id === 51)!.life = 0;
    tick(run, interact);
    expect(templeProgress(temple)).toEqual({ population: 70, kills: 53, shards: 6, remainingMarks: 0 });
    expect(run.phase).toBe('altar');
    world.player.pos = add(altar, vec(91, 0));
    tick(run, interact);
    expect(run.phase).toBe('altar');
    world.player.pos = add(altar, vec(90, 0));
    expect(tick(run, interact).filter(e => e.type === 'altarActivated')).toHaveLength(1);
    expect(tick(run, interact).some(e => e.type === 'altarActivated')).toBe(false);
  });

  it.each([70, 80, 81])('pays at each exact integer threshold for %i originals', population => {
    const { temple } = trial();
    for (let i = 1; i <= 6; i++) {
      const threshold = Math.ceil(i * population / 8);
      for (const kills of [threshold - 1, threshold, population]) {
        const remainingIds = Array.from({ length: population - kills }, (_, j) => j + 1);
        expect(templeProgress({ ...temple, population, remainingIds }).shards).toBe(kills === population ? 6 : kills < threshold ? i - 1 : i);
      }
    }
  });

  it.each([false, true])('settles death once with activation = %s and includes final step kills', activated => {
    const run = trial();
    unlock(run);
    if (activated) tick(run, interact);
    for (const m of run.world.mobs.slice(0, 7)) m.life = 0;
    lethalZone(run);
    tick(run);
    expect(run.failReason).toBe('death');
    const summary = settle(run);
    expect(summary.plan.shards).toBe(1);
    expect(summary.plan.items).toEqual(activated ? [{ itemLevel: 1, luck: 0 }] : []);
  });

  it('keeps actual boss summons active and outside the frozen roster', () => {
    const run = trial();
    run.world.player.invulnerable = 30;
    const boss = summon(run);
    wait(run, 600);
    const minions = run.world.mobs.filter(m => m.summonerId === boss.id);
    expect(minions).toHaveLength(4);
    expect(minions.every(m => !m.sleeping)).toBe(true);
    for (const m of minions) m.life = 0;
    tick(run);
    expect(templeProgress(run.temple)).toEqual({ kills: 2, population: 70, remainingMarks: 0, shards: 0 });
  });

  it('waits beyond five minutes without warnings, then pays a full clear only once', () => {
    const run = trial();
    for (let i = 0; i < 18001; i++) {
      if (tick(run).some(e => e.type === 'timeWarning')) throw new Error('Unexpected timer warning');
    }
    expect(run.status).toBe('active');
    expect(run.elapsed).toBeGreaterThan(300);
    const boss = summon(run);
    for (const mob of run.world.mobs) mob.life = 0;
    expect(tick(run)).toContainEqual({ type: 'rankedKill', id: boss.id, rank: 'boss' });
    expect(run.status).toBe('won');
    expect(templeProgress(run.temple).kills).toBe(70);
    const result = settle(run);
    expect(result.rewards.shards).toBe(6);
    expect(result.plan.speedTier).toBeUndefined();
  });

  it('prioritizes hero death over the boss and keeps kill progress', () => {
    const run = trial();
    summon(run).life = 0;
    lethalZone(run);
    tick(run);
    expect(run.failReason).toBe('death');
    expect(templeProgress(run.temple).kills).toBe(2);
    expect(settle(run).plan.items).toHaveLength(1);
  });

  it.each([[10800, 2], [10801, 1], [14400, 1], [14401, 0], [18001, 0]])(
    'wins at step %i with %i extra items and no timeout', (ticks, extra) => {
      const run = trial();
      const boss = summon(run);
      run.temple.ticks = ticks - 2;
      expect(tick(run).some(e => e.type === 'timeWarning')).toBe(false);
      expect(run.status).toBe('active');
      boss.life = 0;
      tick(run);
      expect(run.status).toBe('won');
      expect(run.elapsed).toBe(ticks * dt);
      expect(tick(run)).toEqual([]);
      const summary = settle(run);
      expect(summary.plan).toEqual(planRunRewards(runOutcome(run, mapsData), mapsData.rewards));
      expect(summary.plan.items).toHaveLength(mapsData.rewards.chest.items + extra);
      expect(summary.plan.shards).toBe(0);
      expect(summary.unlockedMap).toBeNull();
    });
});

function settle(run: TempleRun) {
  const profile = createProfile();
  const result = createCharacter(profile, { name: 'Aria', classId: 'warrior' },
    { maxCharacters: 5, nameMinLength: 2, nameMaxLength: 16 }, ['warrior']);
  if (!result.ok) throw new Error('Missing test character');
  const data = { maps: mapsData, items: itemsData, classes: content.classes };
  const summary = finishRun(profile, result.character.id, run, data)!;
  const after = structuredClone(profile);
  expect(finishRun(profile, result.character.id, run, data)).toBeNull();
  expect(profile).toEqual(after);
  return summary;
}
