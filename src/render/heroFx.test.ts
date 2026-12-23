import type * as Phaser from 'phaser';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PlayerState, Trap } from '../core/world/state';
import { HeroFx } from './heroFx';

vi.mock('phaser', () => ({ TintModes: { SCREEN: 0 } }));
afterEach(() => vi.unstubAllGlobals());

function setup() {
  const echo = {
    setTexture: vi.fn().mockReturnThis(),
    setPosition: vi.fn().mockReturnThis(),
    setOrigin: vi.fn().mockReturnThis(),
    setDepth: vi.fn().mockReturnThis(),
    setTint: vi.fn().mockReturnThis(),
    setTintMode: vi.fn().mockReturnThis(),
    setAlpha: vi.fn().mockReturnThis(),
    setScale: vi.fn().mockReturnThis(),
    setVisible: vi.fn().mockReturnThis(),
  };
  const scene = { add: { sprite: vi.fn(() => echo) } };
  const draw = {
    lineStyle: vi.fn().mockReturnThis(),
    lineBetween: vi.fn().mockReturnThis(),
    fillStyle: vi.fn().mockReturnThis(),
    fillTriangle: vi.fn().mockReturnThis(),
    fillEllipse: vi.fn().mockReturnThis(),
    strokeEllipse: vi.fn().mockReturnThis(),
  };
  const g = draw as unknown as Phaser.GameObjects.Graphics;
  const light = { glow: vi.fn() };
  const hero = { x: 0, y: 0, texture: { key: 'ranger' }, frame: { name: 'roll' } };
  const fx = new HeroFx(scene as unknown as Phaser.Scene, light);
  const frame = (state: object = {}, dt = 1 / 60) =>
    fx.draw(g, g, hero as Phaser.GameObjects.Sprite, { buffs: [], ...state } as unknown as PlayerState, dt, 0);
  return { fx, draw, echo, hero, g, frame, light };
}

describe('hero skill effects', () => {
  const roll = { motion: { actionId: 'roll', dir: { x: 1, y: 0 } } };

  it('samples the real path and drops all pending effects on room change', () => {
    const { frame, hero, echo, fx, draw } = setup();
    frame(roll);
    hero.x = 1;
    frame(roll);
    expect(echo.setPosition).toHaveBeenCalledTimes(1);
    hero.x = 25;
    frame(roll);
    expect(echo.setPosition).toHaveBeenLastCalledWith(25, 0);
    fx.teleport({ x: 25, y: 0 }, { x: 86, y: 50 });
    fx.battleCry({ x: 86, y: 50 });
    fx.clear();
    frame();
    expect(echo.setVisible).toHaveBeenLastCalledWith(false);
    expect(draw.strokeEllipse).not.toHaveBeenCalled();
  });

  it('only lights armed traps and uses the effective trigger radius', () => {
    const { fx, draw, g, light } = setup();
    const trap = { pos: { x: 0, y: 0 }, triggerRadius: 56, armTimer: 0.5 };
    fx.trap(g, trap as Trap, 0);
    expect(draw.strokeEllipse).toHaveBeenCalledWith(0, 0, 112, 56);
    expect(light.glow).not.toHaveBeenCalled();
    trap.armTimer = 0;
    fx.trap(g, trap as Trap, 1);
    expect(light.glow).toHaveBeenCalledOnce();
  });

  it('shows the teleport endpoints without moving trails in reduced motion mode', () => {
    vi.stubGlobal('window', { matchMedia: () => ({ matches: true }) });
    const { frame, fx, echo, draw } = setup();
    fx.teleport({ x: 10, y: 0 }, { x: 120, y: 30 });
    frame(roll, 0.6);
    expect(draw.fillEllipse.mock.calls.map(([x, y]) => [x, y])).toEqual([[10, 0], [120, 30]]);
    expect(echo.setVisible).not.toHaveBeenCalled();
    frame();
    expect(draw.fillEllipse).toHaveBeenCalledTimes(2);
  });
});
