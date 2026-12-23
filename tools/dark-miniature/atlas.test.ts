import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import manifest from '../../src/render/sprites.json';

interface Rect { x: number; y: number; w: number; h: number }
interface Frame { frame: Rect; spriteSourceSize: Rect; sourceSize: { w: number; h: number } }
interface Atlas { frames: Record<string, Frame>; meta: { image: string; size: { w: number; h: number } } }

const path = (name: string) => join('public/assets/sprites', name);
const layouts: Record<string, { frameSize: number }> = manifest.layouts;

describe('animated sprite atlases', () => {
  for (const [role, clips] of Object.entries(manifest.characters)) {
    it(role + ' has every direction and frame at its original anchor', async () => {
      const baseSize = layouts[role]?.frameSize ?? manifest.frameSize;
      for (const [name, clip] of Object.entries(clips)) {
        const size = baseSize * (name === 'sit' ? manifest.sitScale : 1);
        const atlas: Atlas = JSON.parse(readFileSync(path(clip.atlas), 'utf8'));
        const { width, height } = await sharp(path(clip.file)).metadata();
        expect(atlas.meta.image).toBe(clip.file);
        expect(atlas.meta.size).toEqual({ w: width, h: height });
        const count = clip.frames * ('rows' in clip && Array.isArray(clip.rows) ? clip.rows.length : 8);
        expect(Object.keys(atlas.frames)).toHaveLength(count);
        const poses = new Set<string>();
        for (let i = 0; i < count; i++) {
          const frame = atlas.frames[i];
          if (!frame) throw Error(clip.atlas + ' missing ' + i);
          const { frame: packed, spriteSourceSize: trim, sourceSize: source } = frame;
          if (source.w !== size || source.h !== size || trim.w !== packed.w || trim.h !== packed.h ||
              packed.w <= 0 || packed.h <= 0 || packed.x < 0 || packed.y < 0 ||
              packed.x + packed.w > width || packed.y + packed.h > height ||
              trim.x < 0 || trim.y < 0 || trim.x + trim.w > size || trim.y + trim.h > size) {
            throw Error(clip.atlas + ' invalid frame ' + i);
          }
          poses.add(JSON.stringify(frame));
          if ((i + 1) % clip.frames === 0) {
            expect(poses.size, clip.file + ' row ' + Math.floor(i / clip.frames)).toBeGreaterThan(1);
            poses.clear();
          }
        }
      }
    });
  }
});
