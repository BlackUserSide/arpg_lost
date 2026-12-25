/**
 * Paired balance experiments. All changes are in-memory and only affect this sim.
 * W_LEVELS=20,40 W_SPECS=bz,gd W_GEAR=standard,rare W_TRIALS=base,life,armour W_N=24
 * node node_modules/vitest/vitest.mjs run --config tools/sim/vitest.config.ts tools/sim/warrior.sim.ts --disable-console-intercept
 */
import { it, expect } from 'vitest';
import { content } from '../../src/data';
import { mapsData as maps } from '../../src/data/maps';
import { itemsData as items } from '../../src/data/items';
import { passiveTree as tree } from '../../src/data/passives';
import { createRng } from '../../src/core/rng';
import { allocate, allocatePath, createAllocation } from '../../src/core/passives/allocation';
import { heroModifiers, heroMechanics } from '../../src/core/progression/hero';
import { createProfile } from '../../src/core/progression/profile';
import { grantRunRewards, planRunRewards } from '../../src/core/run/rewards';
import { canEquip, equippedWeapon, type Equipment } from '../../src/core/items/equipment';
import { generateItem } from '../../src/core/items/generate';
import { EQUIP_SLOTS, type Item } from '../../src/core/items/types';
import type { Loadout } from '../../src/core/world/world';
import type { Content, ActionDef } from '../../src/core/world/content';
import type { Modifier } from '../../src/core/stats/types';
import { PASSIVE_ORDER, playMap, score } from './mapPolicy';

const list = (key: string, fallback: string) => (process.env['W_' + key] ?? fallback).split(',');
const n = Number(process.env['W_N'] ?? 24);
const start = Number(process.env['W_START'] ?? 0);
const ids: Record<string, string> = { bz: 'warrior', gd: 'warrior', sn: 'ranger', py: 'mage' };
const profiles = ['old', 'standard', 'fast', 'rare', 'chest'];
const route = (spec: string) => {
  if (spec === 'gd') return ['entry', 'key', 'a1', 'a2', 'b1'];
  if (spec === 'bz') return ['entry', 'key', 'a1', 'a2', 'c1'];
  return ['entry', 'key', 'a1', 'b1', 'c1'];
};

function setup(spec: string, level: number, seed: number, profile: string): Loadout {
  const classId = ids[spec]!;
  const cls = content.classes[classId]!;
  const hero = { classId, level, passives: createAllocation(), equipment: {} as Equipment };
  for (const id of PASSIVE_ORDER[classId]!) allocatePath(tree, hero, id);
  for (const suffix of route(spec)) allocate(tree, hero, spec + '_' + suffix);
  if (level >= 30 && spec === 'gd' && !hero.passives.specNodes.includes('gd_a2')) throw Error('Missing counter');
  const rng = createRng(seed ^ 134567);
  const rare = profile === 'rare';
  const fast = profile === 'fast' || rare || profile === 'chest';
  const plan = planRunRewards({
    mapLevel: level, timeLeftFraction: fast ? 0.4 : 0.2, won: true,
    reachedBossRoom: true, bossKilled: true, roomsCleared: 3, elitesKilled: 4
  }, maps.rewards);
  const who = { ...hero, weaponType: cls.weaponType };
  const usable = (item: Item, target: typeof EQUIP_SLOTS[number]) =>
    !item.unique && !canEquip(item, target, who, items);
  if (profile === 'chest' && level > 1) {
    // Roll rewards for 12 hypothetical fast clears. Fresh stash per chest.
    const drops = Array.from({ length: 12 }, (_, i) => {
      const p = createProfile();
      p.nextItemId = 1 + 10 * i;
      return grantRunRewards(p, rng, plan, items, cls.weaponType).items;
    }).flat().sort((a, b) => score(b) - score(a));
    for (const target of EQUIP_SLOTS) {
      const item = drops.find(x => usable(x, target) && x !== hero.equipment.ring1);
      if (item) hero.equipment[target] = item;
    }
  } else if (level > 1) {
    const draws = rare ? 25 : level <= 5 ? 3 : 6;
    const reward = plan.items[1]!;
    for (const target of EQUIP_SLOTS) {
      const slot = target === 'ring1' || target === 'ring2' ? 'ring' : target;
      let best = -Infinity;
      for (let i = 0, k = 0; i < draws; k++) {
        if (k > 1000) throw Error('No legal gear');
        const raw = generateItem(rng, target + k, {
          slot, itemLevel: profile === 'old' ? level : reward.itemLevel,
          luck: reward.luck, ...(rare ? { rarity: 'rare' as const } : {})
        }, items);
        const item = profile === 'old' ? raw : { ...raw, requiredLevel: plan.mapLevel };
        if (!usable(item, target)) continue;
        i++;
        if (score(item) > best) {
          hero.equipment[target] = item;
          best = score(item);
        }
      }
    }
  }
  return {
    level, modifiers: heroModifiers(hero, items, tree), mechanics: heroMechanics(hero, tree, items),
    weapon: equippedWeapon(hero.equipment, items, cls.weapon),
    skills: Object.fromEntries(cls.skills.map(s => [s.id, { level: level >= 10 ? 3 : level >= 6 ? 2 : 1, xp: 0 }])),
    supports: level < 8 ? {} : { [cls.skills[0]!.id]: [{ defId: 'pure_power', tier: 2 }, { defId: 'vampirism', tier: 2 }] },
  };
}

interface Trial {
  hp?: number; armour?: number; regen?: number; lifeBase?: number; armourBase?: number;
  radius?: number; guard?: number; dash?: number; cry?: number; leech?: number;
  adaptive?: boolean; melee?: number; cleave?: number; physical?: number;
}
const trials: Record<string, Trial> = {
  basic: {}, rank1: {}, rusty_sword: {}, broadsword: {}, war_sword: {},
  live: {}, base: {}, reach: { adaptive: true }, life: { hp: 8 }, armour: { armour: 6 }, regen: { regen: 3 },
  initial: { lifeBase: 140, armourBase: 100 }, wide: { radius: 120 }, full: { radius: 120, adaptive: true },
  guard: { guard: 0.2 }, dash: { dash: 0.4 }, cry: { cry: 0.3 }, leech: { leech: 0.05 },
  swing: { hp: 7, armour: 5, melee: 0.01 },
  flat: { hp: 7, armour: 5, physical: 1 },
  edge: { hp: 7, armour: 5, physical: 1.5 },
  blade: { hp: 7, armour: 5, physical: 2 },
  tempo: { hp: 7, armour: 5, melee: 0.01, cry: 0.25 },
  steel: { hp: 7, armour: 6, cleave: 0.25, cry: 0.25 },
  wall: { hp: 7, armour: 6, melee: 0.01, dash: 0.4 },
  simple: { hp: 8, armour: 9 },
  rally: { hp: 8, armour: 6, cry: 0.3 },
  drain: { hp: 7, armour: 6, leech: 0.025 },
  presser: { hp: 7, armour: 5, cry: 0.25, dash: 0.35 },
  growth: { hp: 8, armour: 6 }, active: { hp: 8, armour: 6, radius: 120, dash: 0.4, cry: 0.3 },
};

function experiment(t: Trial, level: number): Content {
  const w = content.classes['warrior']!;
  const skills = w.skills.map((a): ActionDef => {
    if (a.id === 'cleave' && t.cleave && level >= 10) {
      return { ...a, modifiers: [...(a.modifiers ?? []), { stat: 'damage', kind: 'more', value: t.cleave }] };
    }
    if (a.id === 'cleave' && t.radius && a.delivery.kind === 'arc') return { ...a, delivery: { ...a.delivery, radius: t.radius } };
    const guard = a.id === 'shield_charge' ? t.dash : a.id === 'battle_cry' ? t.cry : 0;
    if (!guard) return a;
    return {
      ...a, selfEffects: [...(a.selfEffects ?? []), {
        kind: 'buff', id: a.id + '_guard',
        duration: a.id === 'shield_charge' ? 2 : 6, modifiers: [{ stat: 'damageTaken', kind: 'more', value: -guard }]
      }]
    };
  });
  const baseStats = {
    ...w.baseStats, life: t.lifeBase ?? w.baseStats.life!, armour: t.armourBase ?? w.baseStats.armour!,
    lifeRegen: t.regen ?? w.baseStats.lifeRegen!
  };
  const perLevel = { ...content.progression.perLevel };
  if (t.hp !== undefined) perLevel.life = t.hp;
  if (t.armour !== undefined) perLevel.armour = t.armour;
  // Historical experiments replace the class bonuses to avoid applying them twice.
  return { ...content, classes: { ...content.classes, warrior: { ...w, skills, baseStats } }, progression: { ...content.progression, perLevel, classBonuses: {} } };
}

type Row = ReturnType<typeof playMap>;
const median = (xs: number[]) => {
  if (!xs.length) return '-';
  xs.sort((a, b) => a - b);
  return ((xs[Math.floor((xs.length - 1) / 2)]! + xs[Math.floor(xs.length / 2)]!) / 2).toFixed(1);
};

it('compares warrior balance on identical seeds and gear', () => {
  expect(Number.isInteger(n) && n > 0).toBe(true);
  expect(Number.isInteger(start) && start >= 0).toBe(true);
  console.log('columns trial,map,spec,gear,start,n,won,boss,death,timeout,winSeconds,bossSeconds,pool,armour,rooms,potions,charges,cries,counters,cleaveTargets,hitsTaken,normalKills,medianHits,oneHits');
  for (const level of list('LEVELS', '20,40').map(Number)) for (const spec of list('SPECS', 'bz,gd')) {
    if (!Number.isInteger(level) || level < 1 || level > content.progression.maxLevel) throw Error('Invalid level ' + level);
    if (!Object.hasOwn(ids, spec)) throw Error('Unknown specialization ' + spec);
    if (level < 6 && spec === 'gd') continue;
    for (const gear of list('GEAR', 'standard,rare')) {
      if (!profiles.includes(gear)) throw Error('Unknown profile ' + gear);
      const id = ids[spec]!;
      const seeds = Array.from({ length: n }, (_, i) => 20261224 + 7919 * (start + i));
      const builds = seeds.map(seed => setup(spec, level, seed, gear));
      for (const name of list('TRIALS', 'live')) {
        const t = trials[name];
        if (!t) throw Error('Unknown trial ' + name);
        if (id !== 'warrior' && name !== 'base' && name !== 'live') continue;
        const sword = items.bases[name]?.weapon;
        const current = sword || ['live', 'basic', 'rank1'].includes(name);
        const game = id === 'warrior' && !current ? experiment(t, level) : content;
        const normalHits: number[] = [];
        const rows = builds.map((b, i) => {
          const mods: Modifier[] = [...(b.modifiers ?? [])];
          // Damage uses the starting level. HP and armour also update on level-ups inside a map.
          if (t.melee) mods.push({ stat: 'damage', kind: 'more', value: t.melee * Math.max(0, level - 10), tags: ['melee'] });
          if (t.physical) mods.push({
            stat: 'damage', kind: 'flat', damageType: 'physical',
            value: t.physical * Math.max(0, level - 10), tags: ['melee'],
          });
          if (t.guard) mods.push({ stat: 'damageTaken', kind: 'more', value: -t.guard });
          const mechanics = [...(b.mechanics ?? [])];
          if (t.leech) mechanics.push({ kind: 'lifeLeech', fraction: t.leech, maxPerSecond: 0.2 });
          // Isolate the weapon base or skill ranks, keeping affixes, supports and passives identical.
          const loadout = { ...b, modifiers: mods, mechanics, ...(sword && { weapon: sword }), ...(name === 'rank1' && { skills: {} }) };
          return playMap(game, maps, id, level, spec, seeds[i]!, loadout, id === 'warrior', true, false, t.adaptive,
            { field: false, retreat: false, normalHits, basicOnly: name === 'basic' });
        });
        const wins = rows.filter(x => x.result === 'won');
        const died = rows.filter(x => x.result === 'death').length;
        const timeout = rows.filter(x => x.result === 'timeout').length;
        expect(wins.length + died + timeout).toBe(n);
        const med = (f: (r: Row) => number) => median(rows.map(f));
        console.log('DATA ' + [name, level, spec, gear, start, n, wins.length, rows.filter(x => x.boss).length, died, timeout,
          median(wins.map(x => x.time)), median(wins.map(x => x.boss)), med(x => x.initial), med(x => x.armour),
          med(x => x.rooms), med(x => x.potions), med(x => x.charges), med(x => x.cries), med(x => x.counters),
          med(x => x.contacts / Math.max(1, x.cleaves)), med(x => x.hitsTaken),
          normalHits.length, median(normalHits), normalHits.filter(h => h === 1).length].join(','));
      }
    }
  }
});
