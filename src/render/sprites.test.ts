import type Phaser from 'phaser';
import { expect, it } from 'vitest';
import { HERO_SETS, loadSprites, MENU_ANIMS, spritesLoaded, textureKey, unloadSprites } from './sprites';

it('reuses menu poses and releases combat sheets between runs', () => {
  const keys = new Set<string>();
  const add = (key: string) => keys.add(key);
  const scene = {
    textures: { exists: (key: string) => keys.has(key), remove: (key: string) => keys.delete(key) },
    load: { atlas: add, spritesheet: add },
  } as unknown as Phaser.Scene;
  const poses = new Set(HERO_SETS.flatMap((set) => ['idle', 'sit'].map((anim) => textureKey(set, anim))));
  loadSprites(scene, HERO_SETS, MENU_ANIMS);
  expect(keys).toEqual(poses);
  expect(loadSprites(scene, HERO_SETS, MENU_ANIMS)).toBe(0);

  for (const hero of ['knight', 'mage', 'mage']) {
    unloadSprites(scene, [hero]);
    expect(loadSprites(scene, [hero])).toBeGreaterThan(0);
    expect(spritesLoaded(scene, hero)).toBe(true);
    expect(loadSprites(scene, [hero])).toBe(0);
    unloadSprites(scene, HERO_SETS, MENU_ANIMS);
    expect(keys.size).toBe(2);
    loadSprites(scene, HERO_SETS, MENU_ANIMS);
    expect(keys).toEqual(poses);
  }
});
