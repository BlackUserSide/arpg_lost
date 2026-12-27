/** Diagnostic only. Run with tools/sim/vitest.config.ts and --disable-console-intercept. */
import { PASSIVE_ORDER, score, playMap } from './mapPolicy';
import { it, expect } from 'vitest';
import { content } from '../../src/data';
import { mapsData as maps } from '../../src/data/maps';
import { itemsData as items } from '../../src/data/items';
import { passiveTree as tree } from '../../src/data/passives';
import { createRng } from '../../src/core/rng';
import { vec } from '../../src/core/math';
import { mobLevelScaling, mobPoolAt } from '../../src/core/run/run';
import { createWorld, spawnMob, step, type Loadout } from '../../src/core/world/world';
import { allocate, allocatePath, createAllocation } from '../../src/core/passives/allocation';
import { heroModifiers, heroMechanics } from '../../src/core/progression/hero';
import { createProfile } from '../../src/core/progression/profile';
import { grantRunRewards, planRunRewards } from '../../src/core/run/rewards';
import { grantXp, mobXp } from '../../src/core/progression/levels';
import { canEquip, equippedWeapon, type Equipment } from '../../src/core/items/equipment';
import { generateItem } from '../../src/core/items/generate';
import { EQUIP_SLOTS } from '../../src/core/items/types';

const scenario = process.env['AUDIT_CASE'] ?? 'base';
const scenarios = ['base', 'early', 'summons', 'gems', 'curve', 'rare', 'mobility', 'rareMove', 'curveMove', 'rage', 'orbit', 'guard', 'orbitRare', 'guardRare', 'arc', 'arcRare'];
if (!scenarios.includes(scenario)) throw Error('Unknown AUDIT_CASE');
const gems = !['base', 'early', 'summons'].includes(scenario);
const rare = ['rare', 'rareMove', 'orbitRare', 'guardRare', 'arcRare'].includes(scenario);
const solo = ['rage', 'orbit', 'guard', 'orbitRare', 'guardRare', 'arc', 'arcRare'].includes(scenario);
const mobility = solo || ['mobility', 'curveMove', 'rareMove'].includes(scenario);
const cultist = content.mobs['cultist']!;
const warrior = content.classes['warrior']!;
const arc = warrior.basicAttack.delivery;
if (arc.kind !== 'arc') throw Error('Warrior attack changed');
const game = scenario.startsWith('arc') ? {
  ...content, classes: {
    ...content.classes, warrior: {
      ...warrior, basicAttack: { ...warrior.basicAttack, delivery: { ...arc, maxTargets: 3 } },
    }
  },
} : scenario === 'rage' ? {
  ...content, classes: {
    ...content.classes, warrior: {
      ...warrior, resource: { ...warrior.resource, onHit: { ...warrior.resource.onHit!, amount: 7 } },
    }
  },
} : scenario === 'summons' ? {
  ...content, mobs: { ...content.mobs, cultist: { ...cultist, abilities: { ...cultist.abilities!, list: [] } } },
} : content;
const scaling = maps.rules.mobScaling;
const layout = ['curve', 'curveMove'].includes(scenario) ? {
  ...maps, rules: {
    ...maps.rules, mobScaling: {
      ...scaling, life: { ...scaling.life, compound: 0.02 }, damage: { ...scaling.damage, compound: 0.012 },
    }
  },
} : maps;
const dt = 1 / 60;
const samples = Number(process.env['AUDIT_N'] ?? 24);
if (!Number.isInteger(samples) || samples < 1) throw Error('Invalid AUDIT_N');
const specs: Record<string, string[]> = { warrior: ['bz', 'gd'], ranger: ['sn', 'tr'], mage: ['py', 'cr'] };

function build(classId: string, level: number, spec: string, seed: number, draws: number): Loadout {
  const cls = content.classes[classId]!;
  const hero = { classId, level, passives: createAllocation(), equipment: {} as Equipment };
  for (const id of PASSIVE_ORDER[classId]!) allocatePath(tree, hero, id);
  for (const suffix of ['entry', 'key', 'a1', 'b1', 'c1']) allocate(tree, hero, spec + '_' + suffix);
  const rng = createRng(seed);
  for (const target of EQUIP_SLOTS) {
    const slot = target === 'ring1' || target === 'ring2' ? 'ring' : target;
    let best = -Infinity;
    for (let i = 0, k = 0; i < draws; k++) {
      if (k > 1000) throw Error('no legal item');
      const item = generateItem(rng, target + k, { slot, itemLevel: level, luck: 0.15, ...(rare ? { rarity: 'rare' as const } : {}) }, items);
      if (item.unique || canEquip(item, target, { ...hero, weaponType: cls.weaponType }, items)) continue;
      i++;
      const value = score(item);
      if (value > best) {
        hero.equipment[target] = item;
        best = value;
      }
    }
  }
  return {
    level, modifiers: heroModifiers(hero, items, tree), mechanics: heroMechanics(hero, tree, items),
    weapon: equippedWeapon(hero.equipment, items, cls.weapon),
    skills: Object.fromEntries(cls.skills.map(s => [s.id, { level: level >= 10 ? 3 : 1, xp: 0 }])),
  };
}

function play(id: string, level: number, spec: string, seed: number, draws: number, close: boolean, campaign = layout, trackedMob?: string) {
  const cls = content.classes[id]!;
  const loadout = build(id, level, spec, seed ^ 134567, draws);
  const modifiers = [...(loadout.modifiers ?? [])];
  if (scenario.startsWith('guard')) modifiers.push({ stat: 'damageTaken', kind: 'more', value: -0.2 });
  const supports = gems ? {
    [cls.skills[0]!.id]: [
      { defId: 'pure_power', tier: 2 }, { defId: 'vampirism', tier: 2 },
    ]
  } : {};
  return playMap(game, campaign, id, level, spec, seed, { ...loadout, modifiers, supports }, close, mobility, scenario.startsWith('orbit'), false,
    trackedMob ? { field: false, retreat: false, trackedMob, sidestep: process.env['AUDIT_SIDESTEP'] === '1' } : undefined);
}

function median(a: number[]) {
  return a.length ? a.sort((a, b) => a - b)[Math.floor(a.length / 2)]!.toFixed(1) : '-';
}

it.runIf(scenario === 'rareMove').each([
  { name: 'Bone Berserker', mob: 'boneBerserker', levels: [25, 26, 29, 37, 39] },
  { name: 'Dark Priest', mob: 'darkPriest', levels: [30, 32, 33, 38] },
  { name: 'Naga', mob: 'naga', levels: [35, 36, 37] },
  { name: 'Executioner', mob: 'executioner', levels: [40] },
])('compares $name maps against the original pool', ({ mob, levels }) => {
  const waves = layout.rules.waves;
  const control = { ...layout, rules: { ...layout.rules, waves: {
    ...waves, mobPool: waves.mobPool.filter(e => e.mobId !== mob),
  } } };
  console.log('map class pool wins medianWinSeconds medianIncomingDps kills medianSpawnToKill');
  for (const level of levels) {
    for (const [id, branches] of Object.entries(specs)) {
      for (const campaign of [control, layout]) {
        const rows = Array.from({ length: samples }, (_, i) =>
          play(id, level, branches[0]!, (i + 1) * 104729, 20, id === 'warrior', campaign, mob));
        const wins = rows.filter(r => r.result === 'won');
        const kills = rows.flatMap(r => r.killTimes);
        console.log(mob, level, id, campaign === control ? 'before' : 'after', wins.length,
          median(wins.map(r => r.time)), median(rows.map(r => r.incomingDps)), kills.length, median(kills));
      }
    }
  }
});

it('compares full map runs with a fixed input policy', () => {
  console.log('Scenario', scenario, 'seeds', samples);
  console.log('level spec draws range won death timeout reachedBoss timeWin bossWin pool maxHit% hitsPerVolley');
  const levels = scenario === 'summons' ? [20] : scenario === 'early' ? [5] : gems ? [20, 40] : [1, 10, 15, 20, 30, 40];
  for (const level of levels) for (const [id, branches] of Object.entries(specs)) {
    if (solo && id !== 'warrior') continue;
    for (const spec of scenario === 'base' && level >= 20 ? branches : branches.slice(0, 1)) {
      for (const draws of rare ? [25] : level === 1 ? [0] : level === 5 ? [3] : !gems && level === 40 ? [6, 1] : [6]) {
        for (const close of id === 'ranger' ? [false, true] : [id === 'warrior']) {
          const rows = Array.from({ length: samples }, (_, i) => play(id, level, spec, 20261224 + 7919 * i, draws, close));
          const wins = rows.filter(r => r.result === 'won');
          const count = (s: string) => rows.filter(r => r.result === s).length;
          expect(wins.length + count('death') + count('timeout')).toBe(samples);
          console.log('MAP', level, spec, draws, close ? 'near' : 'far', wins.length, count('death'), count('timeout'),
            rows.filter(r => r.boss > 0).length, median(wins.map(r => r.time)), median(wins.map(r => r.boss)),
            median(rows.map(r => r.initial)), median(rows.map(r => 100 * r.maxHit)),
            median(rows.filter(r => r.volley).map(r => r.landed / r.volley)));
        }
      }
    }
  }
});

it('checks progression on a first-clear-only route', () => {
  const hero = { level: 1, xp: 0 };
  const nova = content.mobs['necromancer']!.abilities!.list.find(a => a.id === 'darkNova');
  if (nova?.kind !== 'nova') throw Error('Missing nova');
  for (let l = 1; l <= 40; l++) {
    const pool = mobPoolAt(maps.rules, l);
    const avg = pool.reduce((n, m) => n + m.weight * content.mobs[m.mobId]!.xp, 0) / pool.reduce((n, m) => n + m.weight, 0);
    const { combatRooms, waves, elites, boss } = maps.rules;
    const mean = (r: { min: number, max: number }) => (r.min + r.max) / 2;
    const base = combatRooms * (mean(waves.count) * mean(waves.mobs) + mean(elites.count) * elites.scaling.xp) * avg
      + content.mobs[boss.mobId]!.xp * boss.scaling.xp;
    grantXp(hero, mobXp(base, l, content.progression) * (1 + content.progression.mapClearBonus), content.progression);
    const scale = mobLevelScaling(maps.rules, l);
    console.log('XP', l, hero.level, scale.life.toFixed(2), scale.damage.toFixed(2), Math.round(content.mobs[boss.mobId]!.life * scale.life), Math.round(nova.damage.cold!.max * scale.damage));
  }
});

it('checks the equipment gate for each timed chest', () => {
  for (let l = 37; l <= 40; l++) for (const timeLeftFraction of [0, 0.2, 0.4]) {
    const plan = planRunRewards({
      won: true, bossKilled: true, mapLevel: l, timeLeftFraction,
      roomsCleared: 3, reachedBossRoom: true, elitesKilled: 4
    }, maps.rewards);
    const item = grantRunRewards(createProfile(), createRng(l), plan, items).items[0]!;
    expect(item.requiredLevel).toBe(l);
    const base = items.bases[item.baseId]!;
    console.log('CHEST', l, timeLeftFraction, plan.items.length, item.level,
      canEquip(item, base.slot === 'ring' ? 'ring1' : base.slot, { level: l, weaponType: base.weapon?.type ?? 'sword' }, items) ?? 'ok');
  }
});

it('measures sustained single-target damage and projectile overlap', () => {
  const dummy = { ...content.mobs['zombie']!, id: 'dummy', moveSpeed: 0, life: 1e8, radius: 26, boss: true };
  const data = { ...content, mobs: { ...content.mobs, dummy } };
  for (const id of Object.keys(specs)) for (const level of [1, 20]) {
    const branch = specs[id]![0]!;
    const loadout = build(id, level, branch, 10, 0);
    for (const d of id === 'ranger' ? [55, 110, 280, 480] : [id === 'mage' ? 280 : 55]) {
      for (const primary of [true, false]) {
        const w = createWorld(data, id, 321, loadout, level, { bounds: { width: 1800, height: 900 }, endless: false });
        const p = w.player;
        const aim = vec(p.pos.x + d, p.pos.y);
        const target = spawnMob(w, data, { defId: 'dummy' }, aim, []);
        target.attackTimer = 999;
        let hits = 0, uses = 0, damage = 0, burst = 0;
        for (let i = 0; i < 120 * 60; i++) {
          const events = step(w, { aim, move: vec(0, 0), basicAttack: true, skills: [primary] }, data, dt);
          for (const e of events) {
            if (e.type === 'action' && e.actionId === 'volley') uses++;
            if (e.type === 'hit' && e.actionId === 'volley') hits++;
            if ((e.type === 'hit' || e.type === 'dot') && e.targetId === target.id) {
              if (i < 600) burst += e.amount;
              if (i >= 1800) damage += e.amount;
            }
          }
        }
        console.log('DPS', id, level, d, primary ? 'skill' : 'basic', (burst / 10).toFixed(1), (damage / 90).toFixed(1),
          uses ? (hits / uses).toFixed(2) : '-');
      }
    }
  }
});

it('isolates one necromancer fan against a stationary warrior', () => {
  for (const d of [45, 55, 90, 110, 280]) {
    const w = createWorld(content, 'warrior', 25, {}, 1, { bounds: { width: 1800, height: 900 }, endless: false });
    const aim = vec(w.player.pos.x + d, w.player.pos.y);
    const boss = spawnMob(w, content, { defId: 'necromancer' }, aim, []);
    boss.attackTimer = 999;
    boss.abilityTimers = { boneSpears: 0, darkNova: 999, graveCircles: 999, raiseDead: 999 };
    let hits = 0;
    for (let i = 0; i < 150; i++) {
      const events = step(w, { aim, move: vec(0, 0), basicAttack: false, skills: [] }, content, dt);
      hits += events.filter(e => e.type === 'hit' && e.targetId === w.player.id).length;
    }
    console.log('FAN', d, hits);
  }
});


// Unopposed threat including summons. Refill both pools each tick to measure damage beyond lethal.
it('measures 12 seconds of pressure on a stationary target', () => {
  for (const defId of Object.keys(content.mobs)) {
    const results: string[] = [];
    for (const id of Object.keys(specs)) {
      const totals: number[] = [];
      const peaks: number[] = [];
      for (let i = 0; i < samples; i++) {
        const seed = 20261224 + 7919 * i;
        const w = createWorld(content, id, seed, build(id, 40, specs[id]![0]!, seed ^ 134567, 6), 40, {
          bounds: { width: 1800, height: 900 }, endless: false, mobScale: mobLevelScaling(maps.rules, 40),
        });
        const p = w.player;
        const life = p.life, shield = p.energyShield;
        const aim = vec(p.pos.x + 280, p.pos.y);
        spawnMob(w, content, { defId }, aim, []);
        const window: number[] = [];
        let total = 0, peak = 0, recent = 0;
        for (let tick = 0; tick < 720; tick++) {
          p.life = life;
          p.energyShield = shield;
          const events = step(w, { aim, move: vec(0, 0), basicAttack: false, skills: [] }, content, dt);
          let amount = 0;
          for (const e of events) if ((e.type === 'hit' || e.type === 'dot') && e.targetId === p.id) amount += e.amount;
          total += amount;
          window.push(amount);
          recent += amount - (window.length > 60 ? window.shift()! : 0);
          peak = Math.max(peak, recent);
        }
        expect(p.dead).toBe(false);
        totals.push(100 * total / (life + shield));
        peaks.push(100 * peak / (life + shield));
      }
      results.push(id, median(totals), median(peaks));
    }
    console.log('THREAT', defId, ...results);
  }
});
