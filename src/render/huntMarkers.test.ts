import { describe, expect, it } from 'vitest';
import { vec } from '../core/math';
import { content } from '../data';
import { mapsData } from '../data/maps';
import { templeLayout } from '../data/temple';
import { createTempleRun } from '../core/run/temple';
import { HuntMarkers } from './huntMarkers';
import { tapAim } from './touchAim';

describe('open temple guidance', () => {
  const hero = vec(284, 152);
  const cues = new HuntMarkers();
  cues.layout(568, 264, 87, 108, 356);
  const place = (x: number, y: number) => cues.place(x, y, 80, hero);

  it('tracks a moving body and releases its previous slot on the next frame', () => {
    cues.reset();
    expect(place(250, 190)).toEqual({ x: 250, y: 110, angle: null });
    cues.reset();
    expect(place(245, 197)).toEqual({ x: 245, y: 117, angle: null });
  });

  it('separates four coincident bearings without entering the phone controls', () => {
    for (let i = 0; i < 64; i++) {
      cues.reset();
      const a = i * Math.PI / 32;
      const spots = Array.from({ length: 4 }, () => place(hero.x + 900 * Math.cos(a), hero.y + 900 * Math.sin(a)));
      for (const spot of spots) {
        expect(spot.x).toBeGreaterThanOrEqual(22);
        expect(spot.x).toBeLessThanOrEqual(333);
        expect(spot.y).toBeGreaterThanOrEqual(87);
        expect(spot.y).toBeLessThanOrEqual(237);
        expect(Math.cos(spot.angle! - a)).toBeCloseTo(1);
        expect(Math.hypot(spot.x - hero.x, spot.y - hero.y + 16)).toBeGreaterThanOrEqual(40);
        for (const other of spots) if (other !== spot) expect(Math.hypot(spot.x - other.x, spot.y - other.y)).toBeGreaterThanOrEqual(32);
      }
    }
  });

  it('prefers an active target only when visible and within tap range', () => {
    const run = createTempleRun(content, mapsData, templeLayout, 'ranger', 1, {}, 1);
    const { player, mobs } = run.world;
    const sleeper = mobs[0]!, active = mobs[1]!;
    sleeper.pos = vec(400, 1000);
    active.pos = vec(520, 1000);
    active.sleeping = false;
    const aim = (visible: boolean) => tapAim(player.actions.basicAttack.delivery, player, mobs, undefined,
      { autoAimRadius: 400 }, mob => mob !== active || visible, run);
    expect(aim(true)).toEqual(active.pos);
    expect(aim(false)).toEqual(sleeper.pos);
    active.pos = vec(1500, 1000);
    expect(aim(true)).toEqual(sleeper.pos);
  });
});
