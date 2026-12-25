import type { MapProgress } from '../progression/profile';
import { EQUIP_SLOTS, type Slot } from '../items/types';
import type { RewardPlan } from './rewards';

export function requiredWins(target: number) {
  return target <= 5 ? [0, 0, 1, 2, 2][target - 1]! : [0, 3, 5, 7, 9, 11, 14, 13][Math.floor((target - 1) / 5)]!;
}

export interface Mission {
  target: number;
  step: number;
  rooms: number;
  speed: number;
  bonus: number;
  kind: 'clear' | 'defend' | 'escort';
  duration: number;
  guarded: number;
}

export function missionFor(maps: MapProgress, requested: number, seconds: number): Mission | undefined {
  const p = maps.chapter;
  if (!p || requested !== maps.unlocked || p.target !== requested || p.complete || p.wins >= requiredWins(requested)) return;
  const i = Math.floor((requested - 1) / 5);
  const count = [5, 6, 7, 7, 7, 7, 6, 5][i]!;
  const shorten = count === 7 && p.timeouts >= 2;
  const step = p.wins + 1;
  const duration = i >= 2 && step % 2 === 0 ? seconds : 0;
  return { target: requested, step, rooms: shorten ? 6 : count, speed: [180,210,210,220,225,225,205,190][i]!,
    bonus: shorten ? 1.07 * 7 / 6 - 1 : i === 7 ? 0.524 : i === 6 ? 0.27 : 0.07,
    kind: !duration ? 'clear' : step % 4 === 2 ? 'defend' : 'escort', duration, guarded: 0 };
}

export function ward(m: Mission, elapsed: number) {
  return { x: m.kind === 'escort' ? 200 + 800 * Math.min(1, elapsed / m.duration) : 600, y: 400 };
}

export function missionRewards(plan: RewardPlan, m: Mission, elapsed: number): RewardPlan {
  const fast = m.duration ? m.guarded >= m.duration * 0.85 : elapsed <= m.speed + 1e-6;
  const extra = m.duration ? m.guarded >= m.duration * 0.7 : elapsed <= m.speed + 30 + 1e-6;
  const slot = EQUIP_SLOTS[(Math.floor((m.step - 1) / 3) + m.target) % EQUIP_SLOTS.length]!;
  const focus: Slot = slot === 'ring1' || slot === 'ring2' ? 'ring' : slot;
  const base = { itemLevel: plan.mapLevel + Number(fast), luck: 0 };
  return { mapLevel: plan.mapLevel, items: [...(extra ? [base] : []), m.step % 3 ? base : { ...base, focus }],
    shards: plan.shards + (m.target > 35 ? 2 : 0), essence: Math.round((plan.essence + (m.target > 35 ? 0.15 : 0)) * 10000) / 10000 };
}
