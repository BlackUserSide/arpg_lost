import { mobRank } from '../../src/core/world/state';
import { itemsData as items } from '../../src/data/items';
import { distance, dot, normalize, rotate, sub, vec } from '../../src/core/math';
import { createRun, currentTemplate, openDoor, stepRun } from '../../src/core/run/run';
import { actionReady, playerStat, type Loadout } from '../../src/core/world/world';
import type { Content } from '../../src/core/world/content';
import type { MapsData, RunInput, RunState, RunStepEvent } from '../../src/core/run/types';
import { itemModifiers } from '../../src/core/items/generate';
import type { Item, ItemsData } from '../../src/core/items/types';

const dt = 1 / 60;
// Frozen routes from mobScaling.sim.ts, without assuming its gear or projectile hit rates.
export const PASSIVE_ORDER: Record<string, readonly string[]> = {
  warrior: ['w_a1', 'w_a2', 'w_a3', 'w_c1', 'w_c2', 'w_a4', 'w_n1', 'i_w', 'w_b1', 'w_b2', 'w_d1', 'w_n2', 'wr_3', 'wr_2', 'wr_4', 'wr_5', 'wr_n', 'i_wr', 'k_precise', 'wr_1', 'mw_1', 'mw_2', 'mw_4', 'mw_5', 'mw_n', 'i_mw'],
  ranger: ['r_a1', 'r_a2', 'r_a4', 'r_n1', 'r_a3', 'r_b1', 'r_b2', 'r_c1', 'r_c2', 'r_d1', 'r_n2', 'i_r', 'wr_1', 'wr_2', 'wr_4', 'wr_5', 'wr_n', 'i_wr', 'k_precise', 'rm_3', 'rm_2', 'rm_4', 'rm_5', 'rm_n', 'i_rm'],
  mage: ['m_a1', 'm_a2', 'm_a3', 'm_a4', 'm_n1', 'm_b1', 'm_b2', 'm_c1', 'm_c2', 'm_d1', 'm_n2', 'i_m', 'mw_3', 'mw_2', 'mw_4', 'mw_5', 'mw_n', 'i_mw', 'rm_1', 'rm_2', 'rm_4', 'rm_5', 'rm_n', 'i_rm', 'k_crystal'],
};

// Transparent heuristic for comparing alternatives within one slot. No unique effects assumed.
export function score(item: Item): number {
  const w = items.bases[item.baseId]?.weapon;
  let value = w ? Object.values(w.damage).reduce((v, r) => v + (r.min + r.max) / 2, 0) * w.attacksPerSecond : 0;
  for (const m of itemModifiers(item, items)) {
    if (m.stat === 'damage') value += m.value * (m.kind === 'flat' ? 1 : 20);
    if (m.stat === 'life' || m.stat === 'energyShield') value += m.value * (m.kind === 'flat' ? 0.2 : 25);
    if (m.stat === 'armour') value += m.value * (m.kind === 'flat' ? 0.04 : 6);
    if (m.stat.endsWith('Resistance')) value += m.value * 10;
    if (m.stat.endsWith('Speed')) value += m.value * 15;
  }
  return value;
}


// Rough class-aware priorities, fixed before the runs. No outcome-dependent selection.
export function gearPriority(item: Item, data: ItemsData, classId: string) {
  const w = data.bases[item.baseId]?.weapon;
  const mage = classId === 'mage';
  let value = w ? Object.values(w.damage).reduce((a, r) => a + (r.min + r.max) / 2, 0)
    * w.attacksPerSecond * (mage ? 0.25 : 1) : 0;
  for (const m of itemModifiers(item, data)) {
    const flat = m.kind === 'flat';
    const x = m.value;
    if (m.stat === 'damage') {
      if (flat) value += x * (classId === 'warrior' && m.damageType === 'physical' ? 1.25 : 1);
      else if (!(mage && m.tags?.includes('attack')) && !(!mage && m.tags?.includes('spell'))) value += x * 35;
    }
    if (m.stat === (mage ? 'castSpeed' : 'attackSpeed')) value += x * 55;
    if (m.stat === 'movementSpeed') value += x * 30;
    if (m.stat === 'life') value += x * (flat ? 0.19 : 67);
    if (m.stat === 'energyShield') value += x * (flat ? (mage ? 0.19 : 0.08) : (mage ? 18 : 3));
    if (m.stat === 'armour') value += x * (flat ? 0.055 : classId === 'warrior' ? 16 : 4);
    if (m.stat.endsWith('Resistance')) value += x * 22;
    if (m.stat === 'lifeRegen') value += x;
    if (m.stat === 'resourceRegen' && classId !== 'warrior') value += x * 2;
  }
  return value;
}

/** Deterministic input policy shared with the original class comparison. */
export function playMap(game: Content, layout: MapsData, id: string, level: number, spec: string,
  seed: number, loadout: Loadout, close: boolean, mobility: boolean, orbit: boolean, adaptive = false,
  experiment?: { field: boolean; retreat: boolean; normalHits?: number[]; basicOnly?: boolean; trackedMob?: string; sidestep?: boolean },
  trial?: {
    run: RunState;
    targets: () => RunState['world']['mobs'];
    step: (input: RunInput, goal: RunInput['aim']) => RunStepEvent[];
  }) {
  const cls = game.classes[id]!;
  const run = trial?.run ?? createRun(game, layout, id, seed, loadout, level);
  const w = run.world;
  const p = w.player;
  const melee = id === 'warrior';
  const ranger = id === 'ranger';
  const pool = () => playerStat(cls, p, 'life') + playerStat(cls, p, 'energyShield');
  const initial = pool();
  const armour = playerStat(cls, p, 'armour');
  const arc = p.actions.skills[0]!.delivery;
  const radius = melee && arc.kind === 'arc' ? arc.radius : 95;
  let potions = 0, charges = 0, cleaves = 0, contacts = 0, counters = 0, cries = 0;
  let hitsTaken = 0;
  let incoming = 0;
  const spawned = new Map<number, number>();
  const killTimes: number[] = [];
  let boss = 0;
  let volley = 0;
  let landed = 0;
  let maxHit = 0;
  let lastHit = 0;
  let retreatUntil = 0;
  let fieldCleared = false;
  const normal = new Map<number, number>();
  for (let i = 0; run.status === 'active'; i++) {
    if (run.temple && i === 36000) break; // Censored bot trial, never settle as a game timeout.
    if (!run.temple && i > 19000) throw Error('timer');
    const t = currentTemplate(run, layout);
    if (experiment?.normalHits) for (const m of w.mobs) {
      if (!normal.has(m.id) && mobRank(game.mobs[m.defId]!, m) === 'normal') normal.set(m.id, 0);
    }
    for (const mob of w.mobs) {
      if (mob.defId === experiment?.trackedMob && !mob.rank && !spawned.has(mob.id)) spawned.set(mob.id, run.elapsed);
    }
    const dist = (m: { pos: typeof p.pos }) => distance(p.pos, m.pos);
    const enemy = [...(trial?.targets() ?? w.mobs)].sort((a, b) => dist(a) - dist(b))[0];
    const aim = enemy?.pos ?? openDoor(run, layout) ?? (t.kind === 'boss' ? t.altar : p.pos);
    const d = distance(aim, p.pos);
    const reach = melee ? 55 : close ? 60 : 290;
    let move = sub(aim, p.pos);
    if (enemy && d < reach) move = melee || close ? vec(0, 0) : rotate(move, 1.75);
    if (orbit && enemy && d < 75) move = rotate(move, d < 53 ? 1.9 : 1.25);
    // Go around the near edge of a pillar, flee telegraphed zones and nova.
    for (const o of w.obstacles) {
      const v = sub(o.pos, p.pos);
      if (dist(o) < o.radius + p.radius + 22 && dot(normalize(move), normalize(v)) > 0.2)
        move = rotate(v, 1.66);
    }
    const danger = w.hostileZones.find(z => dist(z) < z.radius + p.radius + 10)
      ?? w.mobs.find(m => m.casting?.abilityId === 'darkNova' && dist(m) < 185);
    const fan = w.mobs.find(m => m.casting?.kind === 'projectileFan' && dist(m) < 170);
    if (fan) move = rotate(sub(p.pos, fan.pos), 1.57);
    if (danger) move = sub(p.pos, danger.pos);
    // A stationary hero at the exact centre has no outward direction.
    if (experiment?.sidestep && danger && 'pulses' in danger && danger.pulses && !move.x && !move.y) move = vec(1, 0);
    const extended = adaptive && melee && p.resource >= p.actions.skills[0]!.resourceCost;
    const attack = !!enemy && d < (melee ? (extended ? radius : 70) + enemy.radius : 490);
    const trap = ranger && actionReady(p, p.actions.skills[1]!) && d <= 295 && (spec === 'tr' || d > 155) && p.resource >= 14;
    const cry = !experiment?.basicOnly && melee && actionReady(p, p.actions.skills[2]!) && p.resource >= 15 && !p.buffs.some(b => b.id === 'battle_cry');
    const enemies = run.temple ? w.mobs.filter(m => !m.sleeping || m === enemy) : w.mobs;
    const nova = id === 'mage' && actionReady(p, p.actions.skills[1]!) && d < 135 && enemies.length >= 3;
    const primary = melee ? w.mobs.filter(m => dist(m) < (adaptive ? radius + m.radius : 105)).length >= 2 || level >= 10 :
      !ranger || d < 140 || enemies.length >= 3;

    const charge = mobility && melee && !!enemy && d > 100 && d < 235 && !danger && !fan && p.resource >= 10 && actionReady(p, p.actions.skills[1]!);
    const evade = mobility && !melee && (!!danger || !!fan || d < 85 && !!enemy)
      && actionReady(p, p.actions.skills[2]!) && p.resource >= p.actions.skills[2]!.resourceCost;
    const escape = rotate(sub(vec(w.bounds.width / 2, w.bounds.height / 2), p.pos), 0.4);
    if (experiment?.retreat && trap && enemy && attack && !evade) retreatUntil = i + 30;
    if (i < retreatUntil && enemy && d < 190 && !danger && !fan) move = sub(p.pos, enemy.pos);
    const input: RunInput = {
      move, aim: evade ? vec(p.pos.x + escape.x, p.pos.y + escape.y) : aim, interact: true, potion: i % 60 === 0 && p.life + p.energyShield < 0.62 * pool(),
      basicAttack: attack, skills: experiment?.basicOnly ? [false, false, false] : evade ? [false, false, true] : charge ? [false, true, false] : [attack && primary && !trap && !cry && !nova, attack && (trap || nova), attack && cry],
    };
    const events = trial ? trial.step(input, aim) : stepRun(run, input, game, layout, dt);
    for (const e of events) {
      if ((e.type === 'hit' || e.type === 'dot') && e.targetId === p.id) incoming += e.amount;
      if (e.type === 'death' && spawned.has(e.id)) {
        killTimes.push(run.elapsed - spawned.get(e.id)!);
        spawned.delete(e.id);
      }
      if (e.type === 'hit' && normal.has(e.targetId)) normal.set(e.targetId, normal.get(e.targetId)! + 1);
      if (e.type === 'death' && normal.has(e.id)) {
        experiment?.normalHits?.push(normal.get(e.id)!);
        normal.delete(e.id);
      }
      if (e.type === 'potionDrink') potions++;
      if (e.type === 'counter') counters++;
      if (e.type === 'action' && e.actionId === 'shield_charge') charges++;
      if (e.type === 'action' && e.actionId === 'battle_cry') cries++;
      if (e.type === 'action' && e.actionId === 'cleave') cleaves++;
      if (e.type === 'hit' && e.actionId === 'cleave') contacts++;
      if (e.type === 'hit' && e.targetId === p.id) hitsTaken++;
      if (e.type === 'hit' && e.targetId === p.id) lastHit = e.amount;
      if (e.type === 'bossSpawned') boss = run.elapsed;
      if (e.type === 'hit' && e.targetId === p.id) maxHit = Math.max(maxHit, e.amount / pool());
      if (e.type === 'action' && e.actionId === 'volley') volley++;
      if (e.type === 'hit' && e.actionId === 'volley') landed++;
    }
    // Field missions end before the boss room. Never pass this active run to finishRun.
    if (experiment?.field && run.status === 'active' && run.roomsCleared === layout.rules.combatRooms) {
      fieldCleared = true;
      break;
    }
  }
  return {
    run, result: fieldCleared ? 'won' : run.failReason ?? run.status, lastHit,
    incomingDps: incoming / run.elapsed, killTimes,
    time: run.elapsed, boss: boss ? run.elapsed - boss : 0,
    initial, maxHit, volley, landed, armour, potions, charges, cries, cleaves, contacts, counters, hitsTaken, rooms: run.roomsCleared
  };
}
