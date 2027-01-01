import { add, vec } from '../core/math';
import type { TempleLayout } from '../core/run/types';

// Translate the design's hero-relative coordinates into positive world bounds.
const entry = vec(300, 1000);
const at = (x: number, y: number) => add(entry, vec(x, y));

export const templeLayout: TempleLayout = {
  template: {
    id: 'sunkenRuins',
    kind: 'boss',
    width: 3400,
    height: 2000,
    entry,
    spawnPoints: [],
    obstacles: [{ pos: at(1400, 0), radius: 120 }],
    altar: at(2550, 0),
    bossSpawn: at(2770, 0),
  },
  eliteSites: [at(550, 0), at(1450, -550), at(1450, 550)],
  sideSites: [at(1050, -650), at(1900, -600), at(1050, 650), at(1900, 600)],
  offsets: [
    vec(0, 0), vec(-60, -60), vec(0, -60), vec(60, -60),
    vec(-60, 0), vec(60, 0), vec(-60, 60), vec(0, 60), vec(60, 60), vec(0, 120),
  ],
  alertRadius: 200,
  markCounts: [2, 3, 3, 4],
  shardCap: 6,
  shardsPerPopulation: 8,
  // Reference for the existing 40% and 20% chest tiers. Never ends a run.
  speedReferenceSeconds: 300,
};
