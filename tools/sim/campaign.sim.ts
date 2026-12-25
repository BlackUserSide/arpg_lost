/** End-to-end map progression. Chapter experiments and CLI flags: docs/balance/journey-audit.md. */
import { expect, it } from 'vitest';
import { content as original } from '../../src/data';
import { mapsData as originalMaps } from '../../src/data/maps';
import { itemsData as items } from '../../src/data/items';
import { craftingRules } from '../../src/data/crafting';
import { passiveTree as originalTree } from '../../src/data/passives';
import { createRng } from '../../src/core/rng';
import { allocate, allocatePath, allocatableNodes, spentPoints } from '../../src/core/passives/allocation';
import { grantBonusXp } from '../../src/core/world/world';
import { itemModifiers } from '../../src/core/items/generate';
import { heroModifiers, heroMechanics } from '../../src/core/progression/hero';
import { addCurrency, createCharacter, createProfile, type Profile, type CharacterRecord } from '../../src/core/progression/profile';
import { canEnterMap } from '../../src/core/run/progress';
import { finishRun } from '../../src/core/run/finish';
import { canEquip, equippedWeapon, requiredHeroLevel } from '../../src/core/items/equipment';
import { equipFromStash, rollItem, salvageFromStash, storeLoot } from '../../src/core/items/inventory';
import { applyCraft } from '../../src/core/items/craft';
import { EQUIP_SLOTS, type Item } from '../../src/core/items/types';
import { salvageSupport, socketSupport, socketedSupports, unsocketSupport } from '../../src/core/supports/tab';
import { PASSIVE_ORDER, gearPriority, playMap } from './mapPolicy';

const spec = process.env['P_SPEC'] ?? 'bz';
const index = Number(process.env['P_INDEX'] ?? 0);
const cap = Number(process.env['P_LIMIT'] ?? 900);
const policy = process.env['P_POLICY'] ?? 'mixed';
// Pace experiments affect only the simulation. Earlier policies use unmodified game data.
const paced = ['circuit', 'open'].includes(policy);
const chapters = policy === 'chapters' || policy === 'defensive';
const chapterRules = [
  { steps: [0, 0, 1, 2, 2], rooms: 5, target: 180, bonus: 0.07 },
  { steps: 3, rooms: 6, target: 210, bonus: 0.07 },
  { steps: 5, rooms: 7, target: 210, bonus: 0.07 },
  { steps: 7, rooms: 7, target: 220, bonus: 0.07 },
  { steps: 9, rooms: 7, target: 225, bonus: 0.07 },
  { steps: 11, rooms: 7, target: 225, bonus: 0.07 },
  { steps: 14, rooms: 6, target: 205, bonus: 0.27 },
  { steps: 13, rooms: 5, target: 190, bonus: 0.524 },
];
const content = !paced ? original : {
  ...original, progression: { ...original.progression, xpCurve: { base: 245, exponent: 1.15 } },
};
const tree = !paced && !chapters ? originalTree : {
  ...originalTree, points: { ...originalTree.points, specMilestones: [6, 14, 22, 28, 36] },
};

function mapData(area: number, hero: number) {
  if (!paced) return originalMaps;
  const rules = originalMaps.rules;
  const scaling = rules.mobScaling;
  // Optional overlevel challenge. Recompute from the original curves on each map.
  const gap = policy === 'open' ? Math.max(0, area - hero) : 0;
  const curve = (linear: number, compound: number, factor: number) => {
    const steps = Math.max(1, area - 1);
    return { linear: ((1 + linear * steps) * factor - 1) / steps, compound };
  };
  return { ...originalMaps, rules: { ...rules, mobScaling: {
    ...scaling, life: curve(0.46, scaling.life.compound, 1.45 ** gap),
    damage: curve(scaling.damage.linear, scaling.damage.compound, 1.35 ** gap),
  } } };
}
const ids: Record<string, string> = { bz: 'warrior', gd: 'warrior', sn: 'ranger', tr: 'ranger', py: 'mage', cr: 'mage' };
const classId = ids[spec]!;
const cls = content.classes[classId]!;
const supports = content.supports!;
const seed = 20261224 + 7919 * index;
const craftData = { items, crafting: craftingRules };
function rate(i: Item) {
  let score = gearPriority(i, items, classId);
  if (policy === 'defensive') for (const m of itemModifiers(i, items)) {
    const flat = m.kind === 'flat';
    if (m.stat === 'life' || m.stat === 'energyShield') score += m.value * (flat ? 0.095 : 30);
    if (m.stat === 'armour') score += m.value * (flat ? 0.0275 : 6);
    if (m.stat.endsWith('Resistance')) score += m.value * 11;
  }
  return score;
}

function allocatePoints(h: CharacterRecord) {
  for (const id of PASSIVE_ORDER[classId]!) allocatePath(tree, h, id);
  const route = spec === 'bz' ? ['entry', 'key', 'a1', 'a2', 'c1'] :
    spec === 'gd' || spec === 'tr' ? ['entry', 'key', 'a1', 'a2', 'b1'] : ['entry', 'key', 'a1', 'b1', 'c1'];
  for (const part of route) allocate(tree, h, spec + '_' + part);
  if (chapters) while (spentPoints(tree, h.passives) < h.level - 1) {
    const id = allocatableNodes(tree, h).find(k => !k.startsWith('k_') && !tree.nodes[k]!.specId);
    if (!id || allocate(tree, h, id)) break;
  }
}

function manageGems(p: Profile, h: CharacterRecord) {
  for (const gem of h.supports) if (gem.socket) unsocketSupport(h, gem.id);
  const preferences = ['pure_power', 'vampirism', 'extra_projectiles', 'bleed', 'ignite_on_hit',
    'chain_lightning', 'wider_swing', 'increased_area', 'pierce', 'stun'];
  const sorted = [...h.supports].sort((a, b) => b.tier - a.tier);
  for (const [i, skill] of cls.skills.entries()) {
    let slot = 0;
    const order = spec === 'tr' && i === 1 ? ['pure_power', 'increased_area', 'vampirism'] : preferences;
    for (const id of order) {
      const gem = sorted.find(g => !g.socket && g.defId === id);
      if (gem && !socketSupport(h, gem.id, skill.id, slot, cls, supports)) slot++;
      if (slot === supports.rules.slotsPerSkill) break;
    }
  }
  for (const g of sorted) if (!g.socket) salvageSupport(p, h, g.id, supports);
}

function manageGear(p: Profile, h: CharacterRecord, rng: ReturnType<typeof createRng>) {
  const who = { level: h.level, weaponType: cls.weaponType, equipment: h.equipment };
  const opening = p.currency['shards'] ?? 0;
  // Spend spare currency on one legal alternative, leaving the old item equipped
  // until the candidate's rolled stats can actually be compared.
  if ((policy === 'invest' || chapters) && opening >= 70) {
    let candidate = p.stash.items.filter(i => !i.unique && i.affixes.length < 6 && i.level >= h.level - 2
      && EQUIP_SLOTS.some(s => !canEquip(i, s, who, items)))
      .sort((a, b) => rate(b) - rate(a))[0];
    while (candidate && candidate.affixes.length < 6) {
      const result = applyCraft(p, candidate.id, candidate.rarity === 'rare' ? 'addAffix' : 'upgradeRarity', {}, rng, craftData);
      if (!result.ok) break;
      candidate = result.item;
    }
    if (chapters && candidate?.rarity === 'rare' && candidate.affixes.length === 6) {
      const current = candidate;
      const originalValue = rate(current);
      const values = current.affixes.map((_, j) => originalValue -
        rate({ ...current, affixes: current.affixes.filter((_, k) => k !== j) }));
      const worst = Math.min(...values);
      if (worst <= 1) applyCraft(p, candidate.id, 'rerollAffix', { index: values.indexOf(worst) }, rng, craftData);
    }
  }
  const investment = opening - (p.currency['shards'] ?? 0);
  const sorted = [...p.stash.items].sort((a, b) => rate(b) - rate(a));
  let changes = 0;
  for (const i of sorted) {
    const slot = EQUIP_SLOTS.filter(s => !canEquip(i, s, who, items))
      .sort((a, b) => (h.equipment[a] ? rate(h.equipment[a]!) : -1) - (h.equipment[b] ? rate(h.equipment[b]!) : -1))[0];
    if (!slot) continue;
    const current = h.equipment[slot];
    if (current && rate(i) <= rate(current)) continue;
    if (equipFromStash(p, h.id, i.id, cls.weaponType, items, slot)) throw Error('Equip failed');
    changes++;
  }
  // Keep top candidates for future levels, bounded below the stash capacity.
  const counts = new Map<string, number>();
  for (const i of [...p.stash.items].sort((a, b) => rate(b) - rate(a))) {
    const base = items.bases[i.baseId]!;
    const count = counts.get(base.slot) ?? 0;
    if (requiredHeroLevel(i, items) > h.level && (!base.weapon || base.weapon.type === cls.weaponType)
      && count < (base.slot === 'ring' ? 4 : 3)) counts.set(base.slot, count + 1);
    else salvageFromStash(p, i.id, items);
  }
  const before = p.currency['shards'] ?? 0;
  for (const slot of ['weapon', 'gloves', 'amulet', 'ring1', 'ring2', 'armour', 'helmet', 'boots'] as const) {
    let i = h.equipment[slot];
    while (i && !i.unique && i.affixes.length < 6) {
      const result = applyCraft(p, i.id, i.rarity === 'rare' ? 'addAffix' : 'upgradeRarity', {}, rng, craftData);
      if (!result.ok) break;
      i = result.item;
    }
  }
  return { changes, spent: investment + before - (p.currency['shards'] ?? 0) };
}

it('plays from a new account with persistent progress', () => {
  expect(['mixed', 'invest', 'rush', 'level', 'circuit', 'open', 'chapters', 'defensive']).toContain(policy);
  expect(cls && Number.isInteger(index) && index >= 0 && Number.isInteger(cap) && cap > 0).toBe(true);
  const p = createProfile();
  const created = createCharacter(p, { name: 'Test', classId }, { nameMinLength: 2, nameMaxLength: 16, maxCharacters: 5 }, Object.keys(content.classes));
  if (!created.ok) throw Error(created.error);
  const h = created.character;
  const rng = createRng(seed ^ 491277);
  let failures = 0, rest = 0, farmPenalty = 0, rotation = 0;
  let step = 0;
  // Optional paired diagnostic: shorten seven-room missions after repeated timeouts on this stage.
  let stageTimeouts = 0;
  const shards = () => p.currency['shards'] ?? 0;
  console.log('COLUMNS policy,spec,index,attempt,frontier,map,before,after,xpAfter,result,seconds,rooms,boss,killXP,bonusXP,items,locked,changes,spent,shards,earned,slots,rares,affixes,primary,gems,nodes,specNodes,pool,armour,seed' +
    (chapters ? ',step,focus,essence,points' : ''));
  for (let a = 1; a <= cap; a++) {
    const frontier = h.maps.unlocked;
    const before = h.level;
    const farm = policy === 'level' || policy === 'circuit' ? frontier > before : rest > 0;
    const top = Math.max(1, Math.min(frontier - 1, before));
    const offset = paced && farm ? rotation++ % Math.min(top, 3) : 0;
    const chapter = Math.floor((frontier - 1) / 5);
    const { steps, rooms: plannedRooms, target, bonus } = chapterRules[chapter]!;
    const required = typeof steps === 'number' ? steps : steps[frontier - 1]!;
    const field = chapters && step < required;
    const map = field ? frontier - 1 : farm ? Math.max(1, top - Math.max(farmPenalty, offset)) : frontier;
    const shorten = field && plannedRooms === 7 && process.env['P_SHORTEN'] === '1' && stageTimeouts >= 2;
    const combatRooms = shorten ? 6 : plannedRooms;
    const maps = field ? { ...originalMaps, rules: { ...originalMaps.rules, combatRooms } } : mapData(map, before);
    const focus = field && step % 3 === 2 ? EQUIP_SLOTS[(Math.floor(step / 3) + frontier) % EQUIP_SLOTS.length] : undefined;
    if (!canEnterMap(h, map)) throw Error('Locked map');
    const runSeed = (seed + a * 104729) >>> 0;
    const balance = shards();
    const battle = playMap(content, maps, classId, map, spec, runSeed, {
      level: before, xp: h.xp, skills: h.skills, supports: socketedSupports(h),
      modifiers: heroModifiers(h, items, tree), mechanics: heroMechanics(h, tree, items),
      weapon: equippedWeapon(h.equipment, items, cls.weapon),
    }, classId === 'warrior', true, false, false, field ? { field, retreat: false } : undefined);
    const { run } = battle;
    const fast = Number(run.elapsed <= target + 1e-6);
    if (field && battle.result === 'won') {
      if (run.roomsCleared !== combatRooms || run.bossKilled || run.status !== 'active') throw Error('Invalid field clear');
      run.status = 'won';
      run.bonusXp = run.world.xpGained * (shorten ? 1.07 * 7 / 6 - 1 : bonus);
      grantBonusXp(run.world, content, run.bonusXp, []);
    }
    const rewards = field ? { ...maps.rewards, chest: { ...maps.rewards.chest, speedTiers: [],
      items: Number(!focus) + Number(run.elapsed <= target + 30 + 1e-6), bossItemLevelBonus: fast } } : maps.rewards;
    const done = finishRun(p, h.id, run, { maps: { ...maps, rewards }, items, classes: content.classes, supports });
    if (!done || h.level !== run.world.player.level || h.xp !== run.world.player.xp || h.stats.runs !== a) throw Error('Record mismatch');
    const won = run.status === 'won';
    const loot = [...done.rewards.items];
    if (field && won) {
      if (focus) {
        const slot = focus === 'ring1' || focus === 'ring2' ? 'ring' : focus;
        const bases = Object.fromEntries(Object.entries(items.bases).filter(([, b]) => !b.weapon || b.weapon.type === cls.weaponType));
        const draw = createRng(run.world.lootRngState);
        const roll = draw.int(1, 99);
        const item = { ...rollItem(p, draw, { slot, itemLevel: map + fast,
          rarity: roll <= 55 ? 'normal' : roll <= 88 ? 'magic' : 'rare' }, { ...items, bases }), requiredLevel: map };
        if (!storeLoot(p, item, items)) throw Error('No space for targeted item');
        loot.push(item);
      }
      if (chapter === 7) {
        addCurrency(p, 'shards', 2);
        addCurrency(p, 'essence', 0.15);
      }
      step++;
    } else if (won) {
      step = 0;
      stageTimeouts = 0;
    } else if (field && battle.result === 'timeout') stageTimeouts++;
    if (h.maps.unlocked !== Math.min(maps.rules.maxLinearMap, frontier + Number(won && map === frontier))) throw Error('Bad unlock');
    if (h.level !== before) allocatePoints(h);
    manageGems(p, h);
    const { spent, changes } = manageGear(p, h, rng);
    const worn = Object.values(h.equipment);
    if (shards() < 0 || worn.some(i => requiredHeroLevel(i, items) > h.level)) throw Error('Invalid loadout');
    const locked = loot.filter(i => requiredHeroLevel(i, items) > h.level).length;
    console.log('ROW ' + [policy, spec, index, a, frontier, map, before, h.level, h.xp.toFixed(2), battle.result,
      battle.time.toFixed(2), battle.rooms, Number(!!battle.boss), run.world.xpGained.toFixed(2), run.bonusXp.toFixed(2),
      loot.length, locked, changes, spent, shards(), shards() + spent - balance,
      worn.length, worn.filter(i => i.rarity === 'rare').length, worn.reduce((s, i) => s + i.affixes.length, 0),
      h.skills[cls.skills[0]!.id]?.level ?? 1, h.supports.length, h.passives.nodes.length, h.passives.specNodes.length,
      battle.initial.toFixed(1), battle.armour.toFixed(1), runSeed,
      ...(chapters ? [step, focus ?? '-', p.currency['essence'] ?? 0, spentPoints(tree, h.passives)] : [])].join(','));
    if (won && map === maps.rules.maxLinearMap) break;
    if (farm) {
      farmPenalty = won ? Math.max(0, farmPenalty - 1) : Math.min(4, farmPenalty + 1);
      if (rest > 0) rest--;
      if (h.level > before) rest = 0;
    } else if (won) {
      failures = 0;
      farmPenalty = 0;
    } else if ((policy === 'mixed' || policy === 'invest' || policy === 'open') && ++failures >= 2) {
      rest = 5;
      failures = 0;
    }
  }
}, 1800000);
