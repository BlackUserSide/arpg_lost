// The 0.4 map mob types (docs/design/mobs.md, decision 2026-10-25) from game data: ordinary (non-boss) mobs that use
// the generic mob ability AI (abilities.ts), the shieldbearer's armour, the cultist's rewardless minions.
import { describe, expect, it } from 'vitest';
import { vec } from '../math';
import { content as gameContent } from '../../data';
import { mitigate } from '../combat/mitigation';
import type { Content } from './content';
import { createWorld, spawnMob, step, type PlayerInput, type WorldEvent, type WorldState } from './world';

const DT = 1 / 60;
const idle: PlayerInput = { move: vec(0, 0), aim: vec(0, 0), basicAttack: false, skills: [] };

/** An idle mage at (700, 800) who cannot die (the tests watch the mobs, not the hero). */
function place(content: Content = gameContent): WorldState {
  return createWorld(content, 'mage', 3, { modifiers: [{ stat: 'life', kind: 'flat', value: 1e6 }] }, 1, {
    bounds: { width: 1400, height: 1000 },
    start: vec(700, 800),
    endless: false,
  });
}

/** Runs `steps` steps; every event of `type` with its 1-based step number. */
function timeline<T extends WorldEvent['type']>(world: WorldState, content: Content, steps: number, type: T): { step: number; event: Extract<WorldEvent, { type: T }> }[] {
  const out: { step: number; event: Extract<WorldEvent, { type: T }> }[] = [];
  for (let i = 1; i <= steps; i++) {
    for (const e of step(world, idle, content, DT)) if (e.type === type) out.push({ step: i, event: e as Extract<WorldEvent, { type: T }> });
  }
  return out;
}

describe('map mobs (game data)', () => {
  it.each([false, true])('warns before the Executioner strikes (walk away: %s)', walk => {
    const world = place();
    const mob = spawnMob(world, gameContent, { defId: 'executioner' }, vec(700, 720), []);
    const life = world.player.life;
    const warning = step(world, idle, gameContent, DT).find(e => e.type === 'mobCast');
    expect(warning).toMatchObject({ id: mob.id, kind: 'nova' });
    const input = walk ? { ...idle, move: vec(0, 1) } : idle;
    const ticks = Math.round(warning!.duration / DT);
    for (let i = 1; i < ticks; i++) {
      expect(step(world, input, gameContent, DT).some(e => e.type === 'mobAbility')).toBe(false);
    }
    expect(world.player.life).toBe(life);
    const strike = step(world, input, gameContent, DT).find(e => e.type === 'mobAbility');
    expect(strike).toMatchObject({ id: mob.id, radius: warning!.radius, hit: !walk });
    expect(mob.pos).toEqual(vec(700, 720));
  });

  it('heals only living wounded allies in range at resolution, with a five second cooldown', () => {
    const world = place();
    const spawn = (defId: string, x: number) => spawnMob(world, gameContent, { defId }, vec(x, 400), []);
    const priest = spawn('darkPriest', 700);
    priest.life = 5;
    const boss = spawn('necromancer', 600);
    boss.life = 10;
    step(world, idle, gameContent, DT);
    expect(priest.casting).toBeUndefined();
    const ally = spawn('zombie', 800);
    const other = spawn('runner', 900);
    const leaving = spawn('zombie', 650);
    ally.life = leaving.life = 4;
    other.life = other.maxLife - 1;
    for (const m of [ally, leaving, other, boss]) m.stun = 10;
    const casts = timeline(world, gameContent, 60, 'mobCast');
    expect(casts[0]).toMatchObject({ step: 1, event: { kind: 'heal' } });
    expect(ally.life).toBe(4);
    leaving.pos = vec(1100, 400);
    ally.pos = vec(priest.pos.x + 300, priest.pos.y);
    step(world, idle, gameContent, DT);
    expect([ally.life, other.life, leaving.life, priest.life, boss.life]).toEqual([6.4, other.maxLife, 4, 5, 10]);
    ally.pos = vec(800, 400);
    expect(timeline(world, gameContent, 240, 'mobCast').filter(c => c.event.id === priest.id).map(c => c.step)).toEqual([240]);
  });

  it('prevents the heal when the priest dies during wind-up', () => {
    const world = place();
    const priest = spawnMob(world, gameContent, { defId: 'darkPriest' }, vec(700, 500), []);
    const ally = spawnMob(world, gameContent, { defId: 'zombie' }, vec(780, 500), []);
    ally.life = 5;
    step(world, idle, gameContent, DT);
    expect(priest.casting?.kind).toBe('heal');
    priest.life = 0;
    expect(timeline(world, gameContent, 61, 'mobAbility')).toEqual([]);
    expect(ally.life).toBe(5);
  });

  it('locks the charge for 48 ticks, then crosses the hero exactly once unless they sidestep', () => {
    function run(sidestep: boolean) {
      const world = place();
      const mob = spawnMob(world, gameContent, { defId: 'boneBerserker' }, vec(700, 600), []);
      step(world, idle, gameContent, DT);
      expect(mob.casting).toMatchObject({ kind: 'charge', dir: vec(0, 1), chargeDistance: 320, total: 0.8 });
      for (let i = 0; i < 48; i++) step(world, sidestep ? { ...idle, move: vec(1, 0) } : idle, gameContent, DT);
      expect(mob.pos).toEqual(vec(700, 600));
      expect(mob.charge?.dir).toEqual(vec(0, 1));
      const hits = timeline(world, gameContent, 32, 'hit');
      expect(mob.pos).toEqual(vec(700, 920));
      expect(hits).toHaveLength(sidestep ? 0 : 1);
      return hits;
    }
    expect(run(false)).toEqual(run(false));
    run(true);
  });

  it('stops at the arena boundary even with a crowd in the lane', () => {
    const world = place();
    world.player.pos = vec(700, 940);
    const mob = spawnMob(world, gameContent, { defId: 'boneBerserker' }, vec(700, 765), []);
    spawnMob(world, gameContent, { defId: 'zombie' }, vec(705, 780), []);
    step(world, idle, gameContent, DT);
    expect(mob.casting?.chargeDistance).toBe(220);
    timeline(world, gameContent, 70, 'hit');
    expect(mob.pos).toEqual(vec(700, 985));
  });

  it('clips the warning and travel to the first pillar, and cancels on stun', () => {
    const world = place();
    world.obstacles.push({ pos: vec(700, 710), radius: 30 });
    const mob = spawnMob(world, gameContent, { defId: 'boneBerserker' }, vec(700, 600), []);
    step(world, idle, gameContent, DT);
    expect(mob.casting?.chargeDistance).toBe(65);
    expect(timeline(world, gameContent, 55, 'hit')).toEqual([]);
    expect(mob.pos).toEqual(vec(700, 665));
    const other = spawnMob(world, gameContent, { defId: 'boneBerserker' }, vec(700, 970), []);
    step(world, idle, gameContent, DT);
    other.stun = 1;
    expect(timeline(world, gameContent, 1, 'mobCastInterrupted')).toHaveLength(1);
    expect(other.abilityTimers?.boneCharge).toBe(5);
  });

  it('the shieldbearer: armour halves a 9-damage physical hit (map 1 armour 45), elements pass in full', () => {
    const def = gameContent.mobs.shieldbearer!;
    const defences = { armour: def.armour, resistances: def.resistances };
    expect(mitigate({ physical: 9 }, defences, gameContent.combat)).toEqual({ physical: 4.5 });
    expect(mitigate({ fire: 16, cold: 16, lightning: 16 }, defences, gameContent.combat)).toEqual({ fire: 16, cold: 16, lightning: 16 });
    expect(def.abilities).toBeUndefined();
  });

  it('the bone thrower (not a boss) winds up a fan of 3 bones at 1.5 s; it resolves 0.6 s later', () => {
    const world = place();
    const mob = spawnMob(world, gameContent, { defId: 'boneThrower' }, vec(700, 300), []);
    expect(mob.rank).toBeUndefined();
    const casts = timeline(world, gameContent, 130, 'mobCast');
    expect(casts.map((c) => [c.step, c.event.abilityId])).toEqual([[90, 'boneFan']]);
    const fan = world.projectiles.filter((p) => p.abilityId === 'boneFan');
    expect(fan).toHaveLength(3);
    expect(fan.every((p) => p.owner === 'mob' && p.sourceId === 'boneThrower' && p.speed === 220)).toBe(true);
  });

  it('the gravedigger marks the ground under the hero (cast at 2 s, zone 0.4 s later) and it erupts 1 s after that', () => {
    const world = place();
    spawnMob(world, gameContent, { defId: 'gravedigger' }, vec(700, 300), []);
    const spawned: number[] = [];
    const erupted: { step: number; hit: boolean }[] = [];
    let castStep = 0;
    for (let i = 1; i <= 210; i++) {
      for (const e of step(world, idle, gameContent, DT)) {
        if (e.type === 'mobCast' && castStep === 0) castStep = i;
        if (e.type === 'hostileZoneSpawn') {
          spawned.push(i);
          expect(e.pos).toEqual(vec(700, 800));
          expect(e.radius).toBe(55);
        }
        if (e.type === 'hostileZoneErupt') erupted.push({ step: i, hit: e.hit });
      }
    }
    expect(castStep).toBe(120);
    expect(spawned).toEqual([144]);
    // The placement step already counts (updateHostileZones): 60 steps including step 144.
    expect(erupted).toEqual([{ step: 203, hit: true }]);
  });

  it('lands venom without damage, checks occupants each second and expires after three hits', () => {
    const world = place();
    const naga = spawnMob(world, gameContent, { defId: 'naga' }, vec(700, 400), []);
    expect(timeline(world, gameContent, 25, 'hostileZoneSpawn')).toMatchObject([
      { step: 25, event: { abilityId: 'venomSpit', delay: 1, pos: vec(700, 800), radius: 55 } },
    ]);
    naga.life = 0;
    expect(timeline(world, gameContent, 59, 'hit')).toEqual([]);
    expect(world.mobs).toHaveLength(0);
    const zone = world.hostileZones[0]!;
    expect(zone.pulses).toMatchObject({ landed: true, left: 3 });
    const pulse = () => timeline(world, gameContent, 60, 'hostileZoneErupt');
    expect(pulse()).toMatchObject([{ step: 60, event: { zoneId: zone.id, hit: true } }]);
    world.player.pos = vec(800, 800);
    expect(pulse()).toMatchObject([{ step: 60, event: { zoneId: zone.id, hit: false } }]);
    world.player.pos = vec(700, 800);
    expect(pulse()).toMatchObject([{ step: 60, event: { zoneId: zone.id, hit: true } }]);
    expect(world.hostileZones).toEqual([]);
  });

  it('keeps the fiery elite modifier and damage scale on the pool after launch', () => {
    const world = place();
    spawnMob(world, gameContent, { defId: 'naga', rank: 'elite', eliteModifier: 'fiery', damageScale: 2 }, vec(700, 400), []);
    timeline(world, gameContent, 84, 'hostileZoneSpawn');
    expect(world.hostileZones).toMatchObject([{ eliteModifier: 'fiery', damageScale: 2, pulses: { landed: true } }]);
  });

  it('rolls independent overlapping venom hits in placement order with a fixed seed', () => {
    const world = place();
    for (const x of [600, 800]) spawnMob(world, gameContent, { defId: 'naga' }, vec(x, 400), []);
    timeline(world, gameContent, 25, 'hostileZoneSpawn');
    expect(new Set(world.hostileZones.map(z => z.id)).size).toBe(2);
    for (const mob of world.mobs) mob.stun = 10;
    const hits = timeline(world, gameContent, 240, 'hit');
    expect(hits.map(h => [h.step, h.event.amount])).toEqual([
      [119, 6.554354776813955], [119, 5.7955357820462465],
      [179, 6.677780258705781], [179, 5.883013269630586],
      [239, 5.24484334552321], [239, 5.050691337333423],
    ]);
  });

  it('the cultist raises 2 zombies every 6 s, at most 4 of its own alive', () => {
    const world = place();
    const cultist = spawnMob(world, gameContent, { defId: 'cultist' }, vec(700, 300), []);
    const raised = timeline(world, gameContent, 15 * 60, 'mobAbility');
    // Casts at 2 s and 8 s (cooldown from the cast start), each resolving after the 1 s wind-up; at 14 s 4 are alive.
    expect(raised.map((r) => r.step)).toEqual([180, 540]);
    const minions = world.mobs.filter((m) => m.summonerId === cultist.id);
    expect(minions.map((m) => m.defId)).toEqual(['zombie', 'zombie', 'zombie', 'zombie']);
  });

  it("the cultist's zombies give nothing (kills, XP, supports) and crumble when it dies", () => {
    const supports = gameContent.supports!;
    // Every ordinary kill drops a support: a drop beyond the cultist's would come from a zombie.
    const content: Content = { ...gameContent, supports: { ...supports, rules: { ...supports.rules, dropChance: { normal: 1, elite: 1, boss: 1 } } } };
    const world = place(content);
    const cultist = spawnMob(world, content, { defId: 'cultist' }, vec(700, 300), []);
    timeline(world, content, 180, 'mobAbility');
    const minionIds = world.mobs.filter((m) => m.summonerId === cultist.id).map((m) => m.id);
    expect(minionIds).toHaveLength(2);
    expect(world.kills).toBe(0);
    cultist.life = 0;
    const events = step(world, idle, content, DT);
    expect(events.flatMap((e) => (e.type === 'death' ? [e.id] : []))).toEqual([cultist.id, ...minionIds]);
    expect(world.mobs).toEqual([]);
    expect(world.kills).toBe(1);
    expect(world.xpGained).toBe(content.mobs.cultist!.xp);
    expect(world.supportDrops).toHaveLength(1);
  });
});
