import { describe, expect, it } from 'vitest';
import { content } from '../../data';
import { computeDamage } from '../combat/damage';
import { xpToNextLevel } from '../progression/levels';
import { createWorld, grantBonusXp, playerStat, setLoadoutModifiers } from './world';

describe('warrior progression', () => {
  it.each([
    [1, 120, 60, 0],
    [10, 183, 105, 0],
    [11, 190, 110, 2],
    [15, 218, 130, 10],
    [16, 225, 135, 15.5],
    [20, 253, 155, 37.5],
    [40, 393, 255, 147.5],
  ] as const)('rebuilds level %i from the saved level alone', (level, life, armour, damage) => {
    const p = createWorld(content, 'warrior', 1, { level }).player;
    expect(p.life).toBe(life);
    expect(playerStat(content.classes['warrior']!, p, 'armour')).toBe(armour);
    for (const action of [p.actions.basicAttack, ...p.actions.skills.slice(0, 2)]) {
      expect(computeDamage({ physical: 10 }, p.modifiers, action.tags)).toEqual({ physical: 10 + damage });
    }
    expect(computeDamage({ physical: 10 }, p.modifiers, ['attack'])).toEqual({ physical: 10 });
  });

  it('updates melee damage during a run and applies growth only once after gear changes', () => {
    const world = createWorld(content, 'warrior', 1, { level: 10 });
    grantBonusXp(world, content, xpToNextLevel(10, content.progression), []);
    const p = world.player;
    expect(p.life).toBe(190);
    expect(computeDamage({}, p.modifiers, ['melee'])).toEqual({ physical: 2 });
    setLoadoutModifiers(world, content, [{ stat: 'life', kind: 'flat', value: 10 }]);
    expect(p.life).toBe(200);
    setLoadoutModifiers(world, content, []);
    expect(p.modifiers).toEqual(createWorld(content, 'warrior', 1, { level: 11 }).player.modifiers);
  });

  it.each(['mage', 'ranger'])('preserves the original growth for %s', classId => {
    const p = createWorld(content, classId, 1, { level: 40 }).player;
    expect(p.levelModifiers).toEqual([{ stat: 'life', kind: 'flat', value: 156 }]);
  });
});
