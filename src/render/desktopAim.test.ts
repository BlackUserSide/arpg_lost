import { describe, expect, it } from 'vitest';
import { desktopTarget } from './desktopAim';

function setup() {
  const mobs = [1, 2].map((id) => ({ id, pos: { x: 0, y: 0 }, radius: 10, life: 1 }));
  const first = { x: 100, y: 130, visible: true };
  const second = { x: 200, y: 130, visible: true };
  const actors = new Map([[1, { sprite: first, scale: 1 }], [2, { sprite: second, scale: 1 }]]);
  const view = { x: 0, y: 0, width: 300, height: 200 };
  const pick = (x: number, previous?: number, zoom = 1) =>
    desktopTarget(mobs, actors, { x, y: 100 }, view, zoom, 60, previous);
  return { pick, first, second, mobs };
}

describe('desktop basic aim', () => {
  it('measures both thresholds in screen pixels from the body edge', () => {
    const { pick } = setup();
    expect(pick(60)).toBe(1);
    expect(pick(59)).toBeUndefined();
    expect(pick(40, 1)).toBe(1);
    expect(pick(39, 1)).toBeUndefined();
    expect(pick(75, undefined, 2)).toBe(1);
    expect(pick(74, undefined, 2)).toBeUndefined();
  });

  it('retains a moving target over a closer candidate until direct hover', () => {
    const { pick, first, second } = setup();
    const lock = pick(100);
    first.x = 45;
    second.x = 115;
    expect(pick(100)).toBe(2);
    expect(pick(100, lock)).toBe(1);
    second.x = 110;
    expect(pick(100, lock)).toBe(2);
  });

  it('accounts for boss size and drops hidden, offscreen and dead targets', () => {
    const { pick, first, mobs } = setup();
    mobs[0]!.radius = 40;
    expect(pick(30)).toBe(1);
    first.visible = false;
    expect(pick(30, 1)).toBeUndefined();
    first.visible = true;
    first.x = -41;
    expect(pick(30, 1)).toBeUndefined();
    first.x = 100;
    mobs[0]!.life = 0;
    expect(pick(30, 1)).toBeUndefined();
  });
});
