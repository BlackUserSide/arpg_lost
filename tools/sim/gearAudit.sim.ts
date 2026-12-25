/** Diagnostic only. See docs/balance/gear-audit.md for experiment definitions and invocation. */
import { it, expect } from 'vitest';
import { content } from '../../src/data';
import { mapsData as maps } from '../../src/data/maps';
import { itemsData as stock } from '../../src/data/items';
import { craftingRules } from '../../src/data/crafting';
import { passiveTree as tree } from '../../src/data/passives';
import { createRng } from '../../src/core/rng';
import { allocate, allocatePath, createAllocation } from '../../src/core/passives/allocation';
import { heroModifiers, heroMechanics } from '../../src/core/progression/hero';
import { createProfile } from '../../src/core/progression/profile';
import { grantRunRewards, planRunRewards } from '../../src/core/run/rewards';
import { canEquip, equippedWeapon, type Equipment } from '../../src/core/items/equipment';
import { generateItem, salvageValue } from '../../src/core/items/generate';
import { applyCraft } from '../../src/core/items/craft';
import { EQUIP_SLOTS, type BaseDef, type Item, type ItemsData, type ValueRange } from '../../src/core/items/types';
import type { Modifier } from '../../src/core/stats/types';
import { PASSIVE_ORDER, playMap, score, gearPriority } from './mapPolicy';

const ids: Record<string, string> = { bz: 'warrior', gd: 'warrior', sn: 'ranger', py: 'mage' };
const spec = process.env['G_SPEC'] ?? 'bz';
const classId = ids[spec]!;
const cls = content.classes[classId]!;
const level = Number(process.env['G_LEVEL'] ?? 40);
const start = Number(process.env['G_START'] ?? 200);
const n = Number(process.env['G_N'] ?? 24);
const mode = process.env['G_MODE'] ?? 'standard';
const variants = (process.env['G_VARIANTS'] ?? 'legacy,fit').split(',');
const farm = Number(mode);
const scale = (r: ValueRange, k: number) => ({ ...r, min: Math.round(r.min * k), max: Math.round(r.max * k) });

// Extra bases enter the same uniform draw as existing bases, including weapons of other classes.
function catalog(v: string): ItemsData {
  const bases = { ...stock.bases };
  for (const b of Object.values(stock.bases)) {
    for (const [unlock, k] of [[30, 1.4], [40, 1.9]] as const) {
      const id = b.id + '_' + unlock;
      const extra: BaseDef = { ...b, id, level: unlock };
      if (b.weapon && b.level === 20 && /weapons|bases/.test(v)) {
        const damage = Object.fromEntries(Object.entries(b.weapon.damage).map(([type, r]) =>
          [type, { min: Math.round(r.min * k), max: Math.round(r.max * k) }]));
        bases[id] = { ...extra, weapon: { ...b.weapon, damage } };
      }
      if (b.level === 15 && (b.armour || b.energyShield) && /defences|bases/.test(v)) {
        bases[id] = {
          ...extra, ...(b.armour && { armour: scale(b.armour, k) }),
          ...(b.energyShield && { energyShield: scale(b.energyShield, k) })
        };
      }
    }
  }
  const ilvl = mode === 'standard' ? level + 2 : mode === 'rare' ? level + 3 : level;
  const target = v.includes('strong') ? [15, 35, 50, 25, 5] : [10, 25, 50, 50, 25];
  const t = /tiers|strong/.test(v) ? Math.min(1, Math.max(0, (ilvl - 30) / 10)) : 0;
  const tierWeights = stock.rules.tierWeights.map((w, i) => w + t * (target[i]! - w));
  return { ...stock, bases, rules: { ...stock.rules, tierWeights } };
}

const probes: Record<string, Modifier[]> = {
  hp: [{ stat: 'life', kind: 'flat', value: 100 }],
  armour: [{ stat: 'armour', kind: 'flat', value: 150 }],
  res: (['fireResistance', 'coldResistance', 'lightningResistance'] as const)
    .map(stat => ({ stat, kind: 'flat', value: 0.2 })),
  hit: [{ stat: 'damage', damageType: 'physical', kind: 'flat', value: 20 }],
  regen: [{ stat: 'lifeRegen', kind: 'flat', value: 5 }],
};

function simulate(v: string, seed: number, data: ItemsData) {
  const hero = { classId, level, passives: createAllocation(), equipment: {} as Equipment };
  for (const id of PASSIVE_ORDER[classId]!) allocatePath(tree, hero, id);
  const route = spec === 'bz' ? ['entry', 'key', 'a1', 'a2', 'c1'] : spec === 'gd'
    ? ['entry', 'key', 'a1', 'a2', 'b1'] : ['entry', 'key', 'a1', 'b1', 'c1'];
  for (const suffix of route) allocate(tree, hero, spec + '_' + suffix);
  const rng = createRng(seed ^ 134567);
  const rare = mode === 'rare';
  const plan = planRunRewards({
    mapLevel: farm ? level - 2 : level, timeLeftFraction: rare ? 0.4 : 0.2,
    won: true, reachedBossRoom: true, bossKilled: true, roomsCleared: 3, elitesKilled: 4,
  }, maps.rewards);
  const who = { level, weaponType: cls.weaponType };
  const rate = (i: Item) => v === 'legacy' ? score(i) : gearPriority(i, data, classId);
  const p = createProfile();
  const drops: Item[] = [];
  for (let r = 0; r < farm; r++) {
    const reward = grantRunRewards(p, rng, plan, data, cls.weaponType);
    drops.push(...reward.items.filter(i => !i.unique));
    p.stash.items = [];
  }
  for (const slot of EQUIP_SLOTS) {
    const candidates: Item[] = [];
    if (farm) {
      for (const i of drops) if (i !== hero.equipment.ring1 && !canEquip(i, slot, who, data)) candidates.push(i);
    } else {
      for (let k = 0; candidates.length < (rare ? 25 : 6); k++) {
        if (k > 1000) throw Error('no legal gear');
        const reward = plan.items[1]!;
        const raw = generateItem(rng, slot + k, {
          slot: slot.startsWith('ring') ? 'ring' : slot as BaseDef['slot'], itemLevel: reward.itemLevel,
          luck: reward.luck, ...(rare ? { rarity: 'rare' as const } : {}),
        }, data);
        const i = { ...raw, requiredLevel: level };
        if (!i.unique && !canEquip(i, slot, who, data)) candidates.push(i);
      }
    }
    const best = candidates.sort((a, b) => rate(b) - rate(a))[0];
    if (best) hero.equipment[slot] = best;
  }
  const chosen = Object.values(hero.equipment);
  const earned = (p.currency['shards'] ?? 0) + drops.reduce((s, i) => s + (chosen.includes(i) ? 0 : salvageValue(i, data)), 0);
  p.currency['shards'] = earned;
  if (v.includes('craft')) {
    if (!farm) throw Error('Crafting requires a chest budget');
    p.stash.items = chosen;
    const craftRng = createRng(seed ^ 856399);
    for (const slot of ['weapon', 'gloves', 'amulet', 'ring1', 'ring2', 'armour', 'helmet', 'boots'] as const) {
      let item = hero.equipment[slot];
      while (item && item.affixes.length < 6) {
        const op = item.rarity === 'rare' ? 'addAffix' : 'upgradeRarity';
        const result = applyCraft(p, item.id, op, {}, craftRng, { items: data, crafting: craftingRules });
        if (!result.ok) break;
        item = hero.equipment[slot] = result.item;
      }
    }
  }
  const worn = Object.values(hero.equipment);
  if (p.currency['shards'] < 0 || new Set(worn.map(i => i.id)).size !== worn.length) throw Error('invalid loadout');
  for (const slot of EQUIP_SLOTS) {
    const item = hero.equipment[slot];
    if (item && canEquip(item, slot, who, data)) throw Error('illegal equipment');
  }
  const mods = [...heroModifiers(hero, data, tree), ...(probes[v] ?? [])];
  const run = playMap(content, maps, classId, level, spec, seed, {
    level, modifiers: mods, mechanics: heroMechanics(hero, tree, data),
    weapon: equippedWeapon(hero.equipment, data, cls.weapon),
    skills: Object.fromEntries(cls.skills.map(s => [s.id, { level: 3, xp: 0 }])),
    supports: { [cls.skills[0]!.id]: [{ defId: 'pure_power', tier: 2 }, { defId: 'vampirism', tier: 2 }] },
  }, classId === 'warrior', true, false);
  return {
    ...run, earned, spent: earned - p.currency['shards'], filled: worn.length,
    weapon: Number(!!hero.equipment.weapon), rare: worn.filter(i => i.rarity === 'rare').length,
    affixes: worn.reduce((s, i) => s + i.affixes.length, 0)
  };
}

if (!cls || !Number.isInteger(start) || start < 0 || !Number.isInteger(n) || n < 1 ||
  !Number.isInteger(level) || level < 10 || level > content.progression.maxLevel ||
  (!['standard', 'rare'].includes(mode) && !(Number.isInteger(farm) && farm > 0))) {
  throw Error('Invalid gear audit parameters');
}

it.skipIf(process.env['G_ECON'] === '1')('compares the same map seeds across equipment scenarios', () => {

  for (const v of variants) {
    if (!Object.hasOwn(probes, v) && !/^(legacy|fit|tiers|strong|weapons|defences|bases|tiersbases|craft|tierscraft|basescraft|tiersbasescraft)$/.test(v))
      throw Error('unknown variant ' + v);
    const data = catalog(v);
    const rows = Array.from({ length: n }, (_, i) => simulate(v, 20261224 + 7919 * (start + i), data));
    const wins = rows.filter(r => r.result === 'won');
    const deaths = rows.filter(r => r.result === 'death').length;
    const timeout = rows.filter(r => r.result === 'timeout').length;
    expect(wins.length + deaths + timeout).toBe(n);
    const med = (key: 'initial' | 'armour' | 'earned' | 'spent' | 'filled' | 'rare' | 'affixes' | 'time', sample = rows) => {
      const a = sample.map(r => r[key]).sort((x, y) => x - y);
      return a.length ? ((a[Math.floor((a.length - 1) / 2)]! + a[Math.floor(a.length / 2)]!) / 2).toFixed(1) : '-';
    };
    console.log('DATA ' + [spec, level, mode, v, start, n, wins.length, rows.filter(r => r.boss).length, deaths, timeout,
      med('time', wins), med('initial'), med('armour'), med('filled'), rows.filter(r => r.weapon).length,
      med('rare'), med('affixes'), med('earned'), med('spent'), rows.map(r => r.result === 'won' ? 'W' : r.result === 'death' ? 'D' : 'T').join('')].join(','));
  }
});

// Earliest chest at which a set can be assembled. Craft prices are deterministic for
// this strategy. No currency is spent until the checkpoint, so milestones are alternatives.
it.runIf(process.env['G_ECON'] === '1')('measures chest milestones', () => {
  for (const fraction of [0, 0.2, 0.4]) {
    const plan = planRunRewards({
      mapLevel: 38, timeLeftFraction: fraction, won: true, reachedBossRoom: true,
      bossKilled: true, roomsCleared: 3, elitesKilled: 4,
    }, maps.rewards);
    const milestones: number[][] = [];
    const costs = new Map<string, number>();
    function price(item: Item): number {
      const key = item.baseId + item.rarity + item.affixes.length;
      const known = costs.get(key);
      if (known !== undefined) return known;
      const p = createProfile();
      p.currency['shards'] = 1000;
      p.stash.items = [item];
      const rng = createRng(3254);
      while (item.affixes.length < 6) {
        const op = item.rarity === 'rare' ? 'addAffix' : 'upgradeRarity';
        const result = applyCraft(p, item.id, op, {}, rng, { items: stock, crafting: craftingRules });
        if (!result.ok) throw Error(result.error);
        item = result.item;
      }
      const cost = 1000 - p.currency['shards'];
      costs.set(key, cost);
      return cost;
    }
    for (let i = 0; i < n; i++) {
      const rng = createRng(20261224 + 7919 * (start + i));
      const p = createProfile();
      const best: Record<string, number[]> = {};
      const natural: Record<string, number> = {};
      const times = [201, 201, 201, 201, 201, 201];
      let budget = 0;
      for (let r = 1; r <= 200; r++) {
        const reward = grantRunRewards(p, rng, plan, stock, cls.weaponType);
        p.stash.items = [];
        budget += reward.shards;
        for (const item of reward.items) {
          if (item.unique) continue;
          const b = stock.bases[item.baseId]!;
          const salvage = salvageValue(item, stock);
          budget += salvage;
          if (b.weapon && b.weapon.type !== cls.weaponType) continue;
          const list = best[b.slot] ??= [];
          // Keeping a candidate forfeits its salvage value.
          list.push(price(item) + salvage);
          list.sort((a, b) => a - b);
          list.length = Math.min(list.length, b.slot === 'ring' ? 2 : 1);
          if (item.rarity === 'rare') natural[b.slot] = Math.min(b.slot === 'ring' ? 2 : 1, (natural[b.slot] ?? 0) + 1);
        }
        const all = Object.values(best).flat();
        if (best['weapon']) times[0] = Math.min(times[0]!, r);
        if (natural['weapon']) times[1] = Math.min(times[1]!, r);
        if (all.length === 8) times[2] = Math.min(times[2]!, r);
        if ((best['weapon']?.[0] ?? Infinity) <= budget) times[3] = Math.min(times[3]!, r);
        if (all.length === 8 && all.reduce((s, a) => s + a, 0) <= budget) times[4] = Math.min(times[4]!, r);
        if (Object.values(natural).reduce((s, a) => s + a, 0) === 8) times[5] = Math.min(times[5]!, r);
        if (times.every(x => x <= r)) break;
      }
      milestones.push(times);
    }
    for (const [j, label] of ['weapon', 'rareWeapon', 'allSlots', 'craftWeapon6', 'craftAll6', 'rareAll'].entries()) {
      const a = milestones.map(m => m[j]!).sort((x, y) => x - y);
      console.log('ECON ' + [spec, fraction, start, n, label, a[Math.ceil(n * 0.5) - 1], a[Math.ceil(n * 0.9) - 1],
        ...[6, 12, 24, 48, 200].map(k => a.filter(x => x <= k).length)].join(','));
    }
  }
});
