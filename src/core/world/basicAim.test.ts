import { expect, it } from 'vitest';
import { content } from '../../data';
import { vec } from '../math';
import { createWorld, spawnMob, step } from './world';

it.each(['mage', 'ranger'])('%s snapshots the current target direction on each held shot', (id) => {
  const world = createWorld(content, id, 42);
  const { x, y } = world.player.pos;
  const mob = spawnMob(world, content, { defId: 'zombie' }, vec(x + 250, y), []);
  const input = { move: vec(0, 0), aim: vec(x - 100, y), basicAttack: true, skills: [], basicTargetId: mob.id };
  const fire = () => {
    world.player.actionTimer = 0;
    step(world, input, content, 1 / 60);
    return world.projectiles[world.projectiles.length - 1]?.dir;
  };
  expect(fire()).toEqual(vec(1, 0));
  mob.pos = vec(x, y + 250);
  expect(fire()).toEqual(vec(0, 1));
  expect(world.projectiles[0]?.dir).toEqual(vec(1, 0));
  mob.life = 0;
  expect(fire()?.x).toBe(-1);
});

it.each(['mage', 'ranger'])('%s keeps manual skill facing when both buttons are held', (id) => {
  const world = createWorld(content, id, 42);
  const { x, y } = world.player.pos;
  const mob = spawnMob(world, content, { defId: 'zombie' }, vec(x + 250, y), []);
  const input = { move: vec(0, 0), aim: vec(x, y + 100), basicAttack: true, skills: [true], basicTargetId: mob.id };
  const events = step(world, input, content, 1 / 60);
  expect(events.find((e) => e.type === 'action')).toMatchObject({
    actionId: world.player.actions.skills[0]?.id,
    facing: vec(0, 1),
  });
});
