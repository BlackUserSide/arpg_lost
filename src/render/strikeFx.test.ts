import type * as Phaser from 'phaser';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { StrikeFx } from './strikeFx';

vi.mock('phaser', () => ({ BlendModes: { ADD: 1 } }));

function setup() {
  const images: { visible: boolean }[] = [];
  function image() {
    const sprite = {
      visible: true,
      setVisible(visible: boolean) { this.visible = visible; return this; },
      setDepth() { return this; },
      setPosition() { return this; },
      setTint() { return this; },
      setRotation() { return this; },
      setDisplaySize() { return this; },
      setAlpha() { return this; },
      setOrigin() { return this; },
      setFlipX() { return this; },
      setBlendMode() { return this; },
    };
    images.push(sprite);
    return sprite;
  }
  const scene = { textures: { exists: () => true }, add: { image } } as unknown as Phaser.Scene;
  const triangles = vi.fn();
  const g = {
    fillTriangle: triangles,
    fillStyle() { return this; },
    fillCircle() { return this; },
    fillEllipse() { return this; },
    lineStyle() { return this; },
    strokeEllipse() { return this; },
    lineBetween() { return this; },
  } as unknown as Phaser.GameObjects.Graphics;
  const fx = new StrikeFx(scene);
  return { fx, triangles, images, draw: (dt: number) => fx.draw(g, g, dt) };
}

afterEach(() => vi.unstubAllGlobals());

describe('combat visuals', () => {
  it('reuses fire and light sprites, clearing them immediately on a room change', () => {
    const { fx, draw, images } = setup();
    fx.blast(20, 40, 80, false);
    draw(0.05);
    const allocated = images.length;
    expect(allocated).toBeGreaterThan(1);
    fx.clear();
    expect(images.every((s) => !s.visible)).toBe(true);
    fx.blast(20, 40, 80, false);
    draw(1);
    expect(images).toHaveLength(allocated);
    draw(0);
    expect(images.every((s) => !s.visible)).toBe(true);
  });

  it('allows hit sparks to expire while a longer death effect is active', () => {
    const { fx, draw, images } = setup();
    fx.hit(5, 5, 0, true, 'cleave', false);
    fx.release(5, 5, 1, false);
    draw(0.4);
    draw(0.4);
    expect(images.some((s) => s.visible)).toBe(true);
    draw(0);
    expect(images.some((s) => s.visible)).toBe(false);
  });

  it('suppresses floating death particles when reduced motion is enabled', () => {
    vi.stubGlobal('window', { matchMedia: () => ({ matches: true }) });
    const { fx, draw, images, triangles } = setup();
    fx.release(0, 0, 1, false);
    draw(0.3);
    draw(0.1);
    expect(images).toHaveLength(0);
    expect(triangles).not.toHaveBeenCalled();
  });
});
