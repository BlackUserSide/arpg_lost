/** Paired late campaign battles, no profile mutations. See docs/balance/chapter-combat.md. */
import { it, expect } from 'vitest';
import { content } from '../../src/data';
import { mapsData } from '../../src/data/maps';
import { itemsData } from '../../src/data/items';
import { passiveTree } from '../../src/data/passives';
import { createRng } from '../../src/core/rng';
import { allocate, allocatePath, createAllocation, allocatableNodes, spentPoints, totalPoints } from '../../src/core/passives/allocation';
import { heroModifiers, heroMechanics } from '../../src/core/progression/hero';
import { canEquip, equippedWeapon, type Equipment } from '../../src/core/items/equipment';
import { generateItem, itemModifiers } from '../../src/core/items/generate';
import { EQUIP_SLOTS, type Item } from '../../src/core/items/types';
import { PASSIVE_ORDER, gearPriority, playMap } from './mapPolicy';

const tree = { ...passiveTree, points: { ...passiveTree.points, specMilestones: [6, 14, 22, 28, 36] } };
const classes: Record<string, string> = { bz: 'warrior', gd: 'warrior', sn: 'ranger', tr: 'ranger', py: 'mage', cr: 'mage' };
const specs = process.env['CH_SPECS']?.split(',') ?? Object.keys(classes);
const samples = Number(process.env['CH_N'] ?? 3);

function build(spec: string, level: number, seed: number, defence: number, draws = 12) {
  const classId = classes[spec]!;
  const cls = content.classes[classId]!;
  const hero = { classId, level, equipment: {} as Equipment, passives: createAllocation() };
  for (const id of PASSIVE_ORDER[classId]!) allocatePath(tree, hero, id);
  const route = spec === 'bz' ? ['a2', 'c1'] : spec === 'gd' || spec === 'tr' ? ['a2', 'b1'] : ['b1', 'c1'];
  for (const part of ['entry', 'key', 'a1', ...route]) allocate(tree, hero, spec + '_' + part);
  // Spend remaining wheel points deterministically, avoiding additional keystones.
  while (spentPoints(tree, hero.passives) < totalPoints(tree, level)) {
    const id = allocatableNodes(tree, hero).find(k => !k.startsWith('k_') && !tree.nodes[k]!.specId);
    if (!id || allocate(tree, hero, id)) break;
  }
  expect(hero.passives.specNodes.length).toBe(level >= 36 ? 5 : 4);
  expect(spentPoints(tree, hero.passives)).toBeLessThanOrEqual(level - 1);
  const rng = createRng(seed ^ 134567);
  for (const target of EQUIP_SLOTS) {
    const slot = target === 'ring1' || target === 'ring2' ? 'ring' : target;
    let best = -Infinity;
    for (let n = 0, k = 0; n < 12; k++) {
      if (k > 2000) throw Error('No equipment candidates');
      const item = generateItem(rng, target + k, { slot, itemLevel: level, rarity: 'rare' }, itemsData);
      if (canEquip(item, target, { ...hero, weaponType: cls.weaponType }, itemsData)) continue;
      n++;
      // Consume all 12 draws so the next slot sees the same items in the scarce trial.
      if (n > draws) continue;
      const value = gearPriority(item, itemsData, classId) + defence * protection(item);
      if (value > best) {
        best = value;
        hero.equipment[target] = item;
      }
    }
  }
  return {
    level, points: spentPoints(tree, hero.passives), modifiers: heroModifiers(hero, itemsData, tree), mechanics: heroMechanics(hero, tree, itemsData),
    weapon: equippedWeapon(hero.equipment, itemsData, cls.weapon),
    skills: Object.fromEntries(cls.skills.map(skill => [skill.id, { level: 3, xp: 0 }])),
    supports: { [cls.skills[0]!.id]: [{ defId: 'pure_power', tier: 2 }, { defId: 'vampirism', tier: 2 }] },
  };
}

function protection(item: Item) {
  let result = 0;
  for (const m of itemModifiers(item, itemsData)) {
    const flat = m.kind === 'flat';
    if (m.stat === 'life' || m.stat === 'energyShield') result += m.value * (flat ? 0.19 : 60);
    if (m.stat === 'armour') result += m.value * (flat ? 0.055 : 12);
    if (m.stat.endsWith('Resistance')) result += m.value * 22;
  }
  return result;
}

it('compares field missions and boss encounters at the same equipment budget', () => {
  expect(Number.isInteger(samples) && samples > 0 && specs.every(s => !!classes[s])).toBe(true);
  const rules = mapsData.rules;
  const trials = ['short', 'base', 'long', 'balanced', 'guard', 'tough', 'boss', 'retreat', 'scarce', 'scarceBoss', 'scarceShort'];
  const selected = process.env['CH_TRIAL'];
  if (selected) expect(trials).toContain(selected);
  if (selected === 'retreat') expect(specs).toContain('tr');
  console.log('HEADER spec,target,area,seed,trial,rooms,defence,life,result,seconds,cleared,bossSeconds,pool,armour,hits,maxHitFraction,lastHit,potions,xp,points');
  for (const spec of specs) for (let j = 0; j < samples; j++) for (let target = 31; target <= 40; target++) {
    const seed = 20261224 + j * 104729 + target * 7919;
    const id = classes[spec]!;
    const kits = [0, 0.5, 1.5].map(d => build(spec, target, seed, d));
    kits.push(build(spec, target, seed, 0, 3));
    for (const trial of trials) {
      if (selected && trial !== selected) continue;
      if (trial === 'retreat' && spec !== 'tr') continue;
      const field = trial !== 'boss' && trial !== 'scarceBoss';
      const area = field ? target - 1 : target;
      const combatRooms = !field ? 3 : trial === 'short' || trial === 'scarceShort' ? 5 : trial === 'long' ? 7 : 6;
      const kit = trial.startsWith('scarce') ? 3 : trial === 'balanced' ? 1 : trial === 'guard' ? 2 : 0;
      const life = { ...rules.mobScaling.life, linear: trial === 'tough' ? 0.46 : rules.mobScaling.life.linear };
      const maps = { ...mapsData, rules: { ...rules, combatRooms, mobScaling: { ...rules.mobScaling, life } } };
      const r = playMap(content, maps, id, area, spec, seed, kits[kit]!, id === 'warrior', true, false, false,
        { field, retreat: trial === 'retreat' });
      expect(['won', 'death', 'timeout']).toContain(r.result);
      expect(r.time).toBeLessThanOrEqual(300.01);
      if (field) expect(r.boss).toBe(0);
      if (r.result === 'won') expect(r.rooms).toBe(combatRooms);
      console.log('BATTLE ' + [spec, target, area, seed, trial, combatRooms, [0, 0.5, 1.5, 0][kit], life.linear,
        r.result, r.time, r.rooms, r.boss, r.initial, r.armour, r.hitsTaken, r.maxHit, r.lastHit, r.potions,
        r.run.world.xpGained, kits[kit]!.points].map(v => typeof v === 'number' ? +v.toFixed(4) : v).join(','));
    }
  }
}, 1800000);
