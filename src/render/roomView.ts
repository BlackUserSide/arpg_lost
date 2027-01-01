import * as Phaser from 'phaser';
import { vec, type Vec2 } from '../core/math';
import type { RoomTemplate, TempleLayout } from '../core/run/types';
import { UI } from './ui';
import type { EnvironmentLook, SlabLook } from '../data/environments';
import { softDotTexture } from './fxTextures';
import { css, decorRandom, makeCanvas, prefersReducedMotion } from './proceduralArt';
import { CryptDecor } from './cryptDecor';
import { RuinsDecor } from './ruinsDecor';
import { toScreen } from './iso';

// One room of a map run on screen: floor tiles sized to the room, back walls and a front ledge, round pillars (core
// obstacles), the exit door (closed / open) and, in the boss room, the altar with its summoning circle. Everything is
// styled by the zone's environment (src/data/environments.ts).
// Render-only: positions and sizes come from the room template (src/data/maps.ts), states from core run state.

const TILE_WORLD = 68;
const TILE_SCALE = TILE_WORLD * Math.SQRT2 / 192;
const ART_SCALE = 320 / 400;
const BANNER = 0;
const WEATHERED = 1;
const NICHES = 2;
const PIER = 3;
const COLUMN = 4;
const BROKEN_COLUMN = 5;
const GATE = 6;
const OPEN_GATE = 7;
const LOW_WALL = 12;
const STEPPED_WALL = 13;
const ARCH = 14;
const STUMP = 15;
const RUINED_ARCH = 16;
const RUBBLE = 17;
const DEBRIS = 18;
const FOUNDATION = 19;
// Both zone sheets share indices, with distinct props for the surrounding terrain.
const STAIRS = 20;
const TOMB = 20;
const SHRINE = 21;
const OUTCROP = 22;
const FALLEN_COLUMN = 23;
const CHAINS = 23;
/** Floor tile frame size, texture px. */
const TILE_W = 192;
const TILE_H = 96;

const FLOOR_DEPTH = -100000;
const VOID_DEPTH = -99000;
const WALL_DEPTH = -90000;
/** Above the darkness overlay (depth 5000): glows that must read from across the room. */
const GLOW_DEPTH = 5001;
/** Under actors, above the floor: rings on the ground. */
const GROUND_DEPTH = -1500;

/** Back wall height, screen px. */
const WALL_H = 118;
/** World units of darkness drawn beyond each edge (hides floor tiles that overhang the room). */
const VOID_BAND = 600;
/** Screen px the ground beyond the room reaches past what the camera can show (camera shake). */
const GROUND_MARGIN = 96;
/** Pillar shaft height above its base, screen px. */
const PILLAR_H = 150;

const DOOR_GLOW = 0xffb44a;
const ALTAR_READY = 0xb77bff;
const ALTAR_SUMMON = 0xff4a3a;
/** Glows drawn with plain alpha (light floors) are this much fainter than additive ones. */
const NORMAL_GLOW_ALPHA = 0.6;

/** Slab tile variants generated per environment (two rows of eight); the last one is the gold-inlaid slab. */
const SLAB_VARIANTS = 16;
const GOLD_VARIANT = SLAB_VARIANTS - 1;

export type AltarLook = 'locked' | 'ready' | 'summoning' | 'spent';

export interface RoomFrame {
  /** Hero position on screen (feet). */
  readonly hero: Vec2;
  readonly doorOpen: boolean;
  readonly altar: AltarLook;
  /** The hero stands close enough to wake the altar. */
  readonly altarInRange: boolean;
  /** 0..1 while the boss is being summoned; negative otherwise. */
  readonly summon: number;
}

interface Pillar {
  readonly sprite: Phaser.GameObjects.Image;
  readonly x: number;
  readonly y: number;
  readonly r: number;
}

/** Graphics point lists want Vector2s (allocated at build time only). */
const pts = (list: readonly Vec2[]): Phaser.Math.Vector2[] => list.map((p) => new Phaser.Math.Vector2(p.x, p.y));

const lerpColor = (a: number, b: number, k: number): number => {
  const c = Phaser.Display.Color.Interpolate.ColorWithColor(Phaser.Display.Color.IntegerToColor(a), Phaser.Display.Color.IntegerToColor(b), 100, Math.round(k * 100));
  return Phaser.Display.Color.GetColor(c.r, c.g, c.b);
};

const tileHash = (i: number, j: number): number => (i * 73856093) ^ (j * 19349663);

const ALTAR_W = 116;
const ALTAR_H = 96;
const ALTAR_BASE = 78;

/** A stepped stone altar with a rune-cut top; the crystal above it is a separate tinted image. */
function altarTexture(scene: Phaser.Scene, env: EnvironmentLook): string {
  const key = `room:altar:${env.id}`;
  if (scene.textures.exists(key)) return key;
  const look = env.altar;
  const canvas = document.createElement('canvas');
  canvas.width = ALTAR_W;
  canvas.height = ALTAR_H;
  const ctx = canvas.getContext('2d')!;
  const cx = ALTAR_W / 2;
  const slab = (y: number, rx: number, ry: number, h: number, top: string, side: string): void => {
    ctx.fillStyle = side;
    ctx.beginPath();
    ctx.moveTo(cx - rx, y - h);
    ctx.lineTo(cx, y - h + ry);
    ctx.lineTo(cx + rx, y - h);
    ctx.lineTo(cx + rx, y);
    ctx.lineTo(cx, y + ry);
    ctx.lineTo(cx - rx, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = top;
    ctx.beginPath();
    ctx.moveTo(cx, y - h - ry);
    ctx.lineTo(cx + rx, y - h);
    ctx.lineTo(cx, y - h + ry);
    ctx.lineTo(cx - rx, y - h);
    ctx.closePath();
    ctx.fill();
  };
  const [s0, s1, s2] = look.steps;
  if (s0) slab(ALTAR_BASE, 56, 22, 12, s0[0], s0[1]);
  if (s1) slab(ALTAR_BASE - 14, 40, 16, 12, s1[0], s1[1]);
  if (s2) slab(ALTAR_BASE - 28, 24, 10, 22, s2[0], s2[1]);
  // Runes on the front faces.
  ctx.strokeStyle = look.runes;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 14, ALTAR_BASE - 40);
  ctx.lineTo(cx - 8, ALTAR_BASE - 30);
  ctx.lineTo(cx - 14, ALTAR_BASE - 22);
  ctx.moveTo(cx + 14, ALTAR_BASE - 40);
  ctx.lineTo(cx + 8, ALTAR_BASE - 30);
  ctx.lineTo(cx + 14, ALTAR_BASE - 22);
  ctx.stroke();
  scene.textures.addCanvas(key, canvas);
  return key;
}

/** White faceted crystal (tinted per altar state). */
function crystalTexture(scene: Phaser.Scene): string {
  const key = 'room:crystal';
  if (scene.textures.exists(key)) return key;
  const canvas = document.createElement('canvas');
  canvas.width = 28;
  canvas.height = 44;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(27, 18);
  ctx.lineTo(14, 44);
  ctx.lineTo(1, 18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(27, 18);
  ctx.lineTo(14, 44);
  ctx.closePath();
  ctx.fill();
  scene.textures.addCanvas(key, canvas);
  return key;
}

/** Point of a floor tile frame at tile-local world fractions (u along world x, v along world y), texture px. */
const tilePoint = (ox: number, oy: number, u: number, v: number): Vec2 => vec(ox + TILE_W / 2 + (u - v) * (TILE_W / 2), oy + (u + v) * (TILE_H / 2));

/** A tuft of grass blades rising from (x, y) on a tile canvas. */
function grassTuft(ctx: CanvasRenderingContext2D, rand: () => number, look: SlabLook, x: number, y: number, size: number): void {
  const blades = 4 + Math.floor(rand() * 5);
  ctx.lineCap = 'round';
  for (let b = 0; b < blades; b++) {
    const color = look.grass[Math.floor(rand() * look.grass.length)] ?? 0x6f8f3a;
    const bx = x + (rand() - 0.5) * size * 1.4;
    const len = size * (0.6 + rand() * 0.8);
    const lean = (rand() - 0.5) * size;
    ctx.strokeStyle = css(color, 0.95);
    ctx.lineWidth = 1.6 + rand();
    ctx.beginPath();
    ctx.moveTo(bx, y);
    ctx.quadraticCurveTo(bx + lean * 0.3, y - len * 0.6, bx + lean, y - len);
    ctx.stroke();
  }
}

/**
 * Weathered flagstones for each zone. SLAB_VARIANTS frames of TILE_W × TILE_H in one canvas texture.
 * Variants: one whole slab, 2 × 2 or 1 × 2 slabs, a missing slab grown over, a cracked slab and a gold-inlaid one.
 */
function slabTileTexture(scene: Phaser.Scene, env: EnvironmentLook, look: SlabLook): string {
  const key = `room:slabs:${env.id}`;
  if (scene.textures.exists(key)) return key;
  const cols = 8;
  const canvas = document.createElement('canvas');
  canvas.width = TILE_W * cols;
  canvas.height = TILE_H * Math.ceil(SLAB_VARIANTS / cols);
  const ctx = canvas.getContext('2d')!;
  for (let n = 0; n < SLAB_VARIANTS; n++) {
    const ox = (n % cols) * TILE_W;
    const oy = Math.floor(n / cols) * TILE_H;
    const rand = decorRandom(0x9e3779b9 ^ (n * 2654435761));
    ctx.save();
    ctx.beginPath();
    const diamond = [tilePoint(ox, oy, 0, 0), tilePoint(ox, oy, 1, 0), tilePoint(ox, oy, 1, 1), tilePoint(ox, oy, 0, 1)];
    diamond.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = css(look.mortar);
    ctx.fillRect(ox, oy, TILE_W, TILE_H);
    // Layout of slabs in tile fractions [u0, v0, u1, v1].
    // Mostly whole flagstones (they read calmer under a crowd), some halves and quarters, two grown-over gaps.
    const quarters: [number, number, number, number][] = [[0, 0, 0.5, 0.5], [0.5, 0, 1, 0.5], [0, 0.5, 0.5, 1], [0.5, 0.5, 1, 1]];
    const missing = look.grass.length && (n === 12 || n === 13) ? n - 11 : -1;
    let cells: [number, number, number, number][];
    if (n < 7 || n === 14 || n === GOLD_VARIANT) cells = [[0, 0, 1, 1]];
    else if (n < 9) cells = [[0, 0, 0.5, 1], [0.5, 0, 1, 1]];
    else if (n === 9) cells = [[0, 0, 1, 0.5], [0, 0.5, 1, 1]];
    else if (n < 12) cells = quarters;
    else cells = quarters.filter((_, i) => i !== missing);
    if (missing >= 0) {
      const c = tilePoint(ox, oy, 0.25 + 0.5 * (missing % 2), 0.25 + 0.5 * Math.floor(missing / 2));
      for (let i = 0; i < 84; i++) {
        const x = c.x + (rand() - 0.5) * 88;
        const y = c.y + (rand() - 0.5) * 42;
        ctx.fillStyle = css(i % 3 ? look.grass[i % look.grass.length]! : look.shade, 0.53);
        ctx.beginPath();
        ctx.ellipse(x, y, 3 + rand() * 7, 2 + rand() * 4, 0, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
    const gap = 0.012;
    const tufts: Vec2[] = [];
    for (const [u0, v0, u1, v1] of cells) {
      const j = (): number => (rand() - 0.5) * 0.02;
      const corners = [
        tilePoint(ox, oy, u0 + gap + j(), v0 + gap + j()),
        tilePoint(ox, oy, u1 - gap + j(), v0 + gap + j()),
        tilePoint(ox, oy, u1 - gap + j(), v1 - gap + j()),
        tilePoint(ox, oy, u0 + gap + j(), v1 - gap + j()),
      ];
      // Chamfer the corners, occasionally knocking a larger chip off one side.
      const rim = corners.flatMap((p, i) => [3, 1].map(offset => {
        const q = corners[(i + offset) % 4]!;
        const t = 0.02 + rand() * (rand() < 0.15 ? 0.17 : 0.048);
        return vec(p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t);
      }));
      const path = (dy: number): void => {
        ctx.beginPath();
        rim.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y + dy) : ctx.lineTo(p.x, p.y + dy)));
        ctx.closePath();
      };
      // Thickness: the slab's lower faces show under its top.
      ctx.fillStyle = css(look.shade);
      path(3);
      ctx.fill();
      const stone = look.stones[Math.floor(rand() * look.stones.length)] ?? 0xe2d5b6;
      const face = ctx.createLinearGradient(0, corners[0]!.y, 0, corners[2]!.y);
      face.addColorStop(0, css(lerpColor(stone, look.highlight, 0.17)));
      face.addColorStop(0.47, css(stone));
      face.addColorStop(1, css(lerpColor(stone, look.shade, 0.19)));
      ctx.fillStyle = face;
      path(0);
      ctx.fill();
      // Weathering inside the slab: soft blotches and speckle.
      ctx.save();
      path(0);
      ctx.clip();
      const c = tilePoint(ox, oy, (u0 + u1) / 2, (v0 + v1) / 2);
      const span = (u1 - u0 + v1 - v0) * TILE_W * 0.25;
      for (let b = 0; b < 9; b++) {
        const bx = c.x + (rand() - 0.5) * span * 1.4;
        const by = c.y + (rand() - 0.5) * span * 0.7;
        const br = span * (0.25 + rand() * 0.4);
        const g = ctx.createRadialGradient(bx, by, 0, bx, by, br);
        const dark = rand() < 0.6;
        g.addColorStop(0, dark ? css(look.crack, 0.16) : css(look.highlight, 0.3));
        g.addColorStop(1, dark ? css(look.crack, 0) : css(look.highlight, 0));
        ctx.fillStyle = g;
        ctx.fillRect(bx - br, by - br, br * 2, br * 2);
      }
      for (let s = 0; s < 205; s++) {
        ctx.fillStyle = rand() < 0.5 ? css(look.crack, 0.24) : css(look.highlight, 0.29);
        ctx.fillRect(c.x + (rand() - 0.5) * span * 2, c.y + (rand() - 0.5) * span, 1 + rand() * 2, 1 + rand());
      }
      // Moss creeping in from an edge, now and then.
      if (look.grass.length && rand() < 0.3) {
        const e = corners[Math.floor(rand() * 4)]!;
        const g = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, span * 0.6);
        g.addColorStop(0, css(look.grass[0] ?? 0x6f8f3a, 0.45));
        g.addColorStop(1, css(look.grass[0] ?? 0x6f8f3a, 0));
        ctx.fillStyle = g;
        ctx.fillRect(e.x - span, e.y - span, span * 2, span * 2);
      }
      // Cracks.
      if (n === 14 || rand() < 0.12) {
        const lines = n === 14 ? 2 : 1;
        for (let k = 0; k < lines; k++) {
          // From an edge towards the far side, wandering a little.
          const from = corners[Math.floor(rand() * 4)]!;
          let x = from.x + (c.x - from.x) * 0.15;
          let y = from.y + (c.y - from.y) * 0.15;
          const dx = (c.x - from.x) / 3;
          const dy = (c.y - from.y) / 3;
          ctx.strokeStyle = css(look.crack, 0.5);
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(x, y);
          for (let s = 0; s < 4; s++) {
            x += dx + (rand() - 0.5) * span * 0.15;
            y += dy + (rand() - 0.5) * span * 0.08;
            ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      }
      ctx.restore();
      // Lit upper edges, shaded lower edges.
      ctx.lineWidth = 2.3;
      for (let i = 0; i < rim.length; i++) {
        const a = rim[i]!;
        const b = rim[(i + 1) % rim.length]!;
        ctx.strokeStyle = css(a.y + b.y < c.y * 2 ? look.highlight : look.shade, 0.57);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      if (rand() < 0.45) tufts.push(corners[Math.floor(rand() * 4)]!);
    }
    if (n === GOLD_VARIANT) {
      // Bronze sun inlay.
      const c = tilePoint(ox, oy, 0.5, 0.5);
      ctx.strokeStyle = css(look.shade, 0.6);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y + 1, 34, 17, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = css(look.gold, 0.85);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, 34, 17, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = css(look.gold, 0.9);
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, 10, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 3;
      for (let r = 0; r < 8; r++) {
        const ang = (r * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(c.x + Math.cos(ang) * 15, c.y + Math.sin(ang) * 7.5);
        const tip = r % 2 ? 28 : 44;
        ctx.lineTo(c.x + Math.cos(ang) * tip, c.y + Math.sin(ang) * tip / 2);
        ctx.stroke();
      }
    }
    // Grass in the joints, and over a missing slab.
    if (missing >= 0) tufts.push(tilePoint(ox, oy, 0.25 + 0.5 * (missing % 2), 0.25 + 0.5 * Math.floor(missing / 2)));
    if (rand() < 0.6) tufts.push(tilePoint(ox, oy, rand() < 0.5 ? 0 : 1, rand()));
    if (look.grass.length) for (const t of tufts) grassTuft(ctx, rand, look, t.x, t.y, 9);
    ctx.restore();
  }
  const texture = scene.textures.addCanvas(key, canvas)!;
  for (let n = 0; n < SLAB_VARIANTS; n++) texture.add(n, 0, (n % cols) * TILE_W, Math.floor(n / cols) * TILE_H, TILE_W, TILE_H);
  return key;
}

/** Whole-slab frames a cut edge tile is made from. */
const PARTIAL_VARIANTS = 4;

/**
 * Frame `frame` of floor texture `texture` cut to the part of its cell inside the room (tile-local world fractions
 * `fu` along x, `fv` along y): the room's last row / column when its size is not a whole number of tiles.
 */
function partialTileTexture(scene: Phaser.Scene, texture: string, frame: number, fu: number, fv: number): string {
  const ku = Math.round(fu * 100);
  const kv = Math.round(fv * 100);
  const key = `room:part:${texture}:${frame}:${ku}:${kv}`;
  if (scene.textures.exists(key)) return key;
  const { canvas, ctx } = makeCanvas(TILE_W, TILE_H);
  const corners = [tilePoint(0, 0, 0, 0), tilePoint(0, 0, ku / 100, 0), tilePoint(0, 0, ku / 100, kv / 100), tilePoint(0, 0, 0, kv / 100)];
  ctx.beginPath();
  corners.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.clip();
  const source = scene.textures.get(texture);
  const f = source.get(frame);
  ctx.drawImage(source.getSourceImage() as CanvasImageSource, f.cutX, f.cutY, f.cutWidth, f.cutHeight, 0, 0, TILE_W, TILE_H);
  scene.textures.addCanvas(key, canvas);
  return key;
}

export class RoomView {
  private objects: Phaser.GameObjects.GameObject[] = [];
  private pillars: Pillar[] = [];
  private flames: Phaser.GameObjects.Image[] = [];
  private door: { sprite: Phaser.GameObjects.Image; glow: Phaser.GameObjects.Image; x: number; y: number; open: boolean } | undefined;
  private altar: { stone: Phaser.GameObjects.Image; crystal: Phaser.GameObjects.Image; glow: Phaser.GameObjects.Image; x: number; y: number } | undefined;
  private hunt = false;
  private bossSpawn: Vec2 | undefined;
  /** Rings on the floor (door pass zone, altar reach); drawn above the darkness so they read from afar. */
  private readonly rings: Phaser.GameObjects.Graphics;
  /** Summoning circle on the floor. */
  private readonly circle: Phaser.GameObjects.Graphics;
  private doorRadius = 0;
  private altarRadius = 0;
  private time = 0;
  private bounds = { x: 0, y: 0, width: 0, height: 0 };
  private env!: EnvironmentLook;
  /** Alpha factor of door / altar glows (plain-alpha glows on light floors are fainter). */
  private glowAlpha = 1;

  /** Open-air environments: the land beyond the room, floor props and sun rays. */
  private readonly decor: RuinsDecor;
  /** Dungeon environments: the bedrock beyond the room, props, lights, fog and wisps. */
  private readonly cryptDecor: CryptDecor;

  constructor(private readonly scene: Phaser.Scene) {
    this.rings = scene.add.graphics().setDepth(GLOW_DEPTH);
    this.circle = scene.add.graphics().setDepth(GROUND_DEPTH);
    this.decor = new RuinsDecor(scene);
    this.cryptDecor = new CryptDecor(scene);
  }

  /** Replaces whatever room was shown with template `t`, in the look of environment `env`. */
  build(t: RoomTemplate, doorRadius: number, altarRadius: number, env: EnvironmentLook, temple?: TempleLayout): void {
    this.clear();
    this.env = env;
    this.hunt = !!temple;
    this.doorRadius = doorRadius;
    this.altarRadius = altarRadius;
    const blend = env.light.glowBlend === 'add' ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL;
    this.glowAlpha = env.light.glowBlend === 'add' ? 1 : NORMAL_GLOW_ALPHA;
    this.buildFloor(t.width, t.height);
    if (import.meta.env.DEV && temple) this.buildHuntPaths(temple);
    this.buildOutskirts(t.width, t.height);
    this.buildWalls(t.width, t.height);
    this.decor.build(t, env);
    this.cryptDecor.build(t, env);
    for (const o of t.obstacles ?? []) {
      // Ruins: about half the columns are broken off at a height picked by their position.
      const h = Math.abs(tileHash(Math.round(o.pos.x), Math.round(o.pos.y)));
      const broken = env.masonry.broken && h % 3 !== 0;
      const s = toScreen(o.pos);
      const shadow = this.scene.add.image(s.x + 7, s.y + 6, softDotTexture(this.scene))
        .setDisplaySize(o.radius * 3.8, o.radius * 1.96).setTint(env.masonry.shadow).setAlpha(0.76).setDepth(GROUND_DEPTH);
      const sprite = this.scenery(s.x, s.y, broken ? BROKEN_COLUMN : COLUMN)
        .setScale(ART_SCALE * o.radius / 50, ART_SCALE).setDepth(s.y);
      this.objects.push(shadow, sprite);
      this.pillars.push({ sprite, x: s.x, y: s.y, r: o.radius });
    }
    if (t.kind === 'combat') {
      const s = toScreen(t.exit);
      const sprite = this.scenery(s.x, s.y, GATE).setDepth(s.y);
      const glow = this.scene.add.image(s.x, s.y - 50, softDotTexture(this.scene)).setTint(DOOR_GLOW).setBlendMode(blend).setScale(3.4, 4).setDepth(GLOW_DEPTH).setAlpha(0);
      this.objects.push(sprite, glow);
      this.door = { sprite, glow, x: s.x, y: s.y, open: false };
    } else {
      const s = toScreen(t.altar);
      const stone = this.scene.add.image(s.x, s.y, altarTexture(this.scene, env)).setOrigin(0.5, ALTAR_BASE / ALTAR_H).setDepth(s.y);
      const crystal = this.scene.add.image(s.x, s.y - 70, crystalTexture(this.scene)).setDepth(s.y + 1);
      const glow = this.scene.add.image(s.x, s.y - 66, softDotTexture(this.scene)).setTint(ALTAR_READY).setBlendMode(blend).setScale(2.4).setDepth(GLOW_DEPTH);
      this.objects.push(stone, crystal, glow);
      this.altar = { stone, crystal, glow, x: s.x, y: s.y };
      this.bossSpawn = toScreen(t.bossSpawn);
    }
    const left = toScreen(vec(0, t.height)).x;
    const right = toScreen(vec(t.width, 0)).x;
    const bottom = toScreen(vec(t.width, t.height)).y;
    this.bounds = { x: left - 200, y: -WALL_H - 160, width: right - left + 400, height: bottom + WALL_H + 360 };
  }

  /** Camera bounds of the room, screen px. */
  cameraBounds(): { x: number; y: number; width: number; height: number } {
    return this.bounds;
  }

  /**
   * Fits the ground beyond the room to what the camera can show (`viewW` x `viewH`: the view in world px, the screen
   * size divided by the camera zoom). A bounded camera stays inside its bounds while the view fits in them; a view
   * larger than the bounds overhangs them (Phaser aligns it to the bounds' top-left), so the bounds grow by that
   * overhang on every side, plus a margin for camera shake. Call after build and whenever the screen size or zoom
   * changes.
   */
  fitView(viewW: number, viewH: number): void {
    const b = this.bounds;
    const mx = Math.max(0, viewW - b.width) + GROUND_MARGIN;
    const my = Math.max(0, viewH - b.height) + GROUND_MARGIN;
    const area = { x: b.x - mx, y: b.y - my, width: b.width + 2 * mx, height: b.height + 2 * my };
    this.decor.fitGround(area);
    this.cryptDecor.fitGround(area);
  }

  /** Screen position of the door (its threshold), if the room has one. */
  doorScreen(): Vec2 | undefined {
    return this.door ? vec(this.door.x, this.door.y) : undefined;
  }

  /** The door swings open: a flash and the glowing passage. */
  openDoor(): void {
    const door = this.door;
    if (!door || door.open) return;
    door.open = true;
    door.sprite.setFrame(OPEN_GATE);
    const flash = this.scene.add.image(door.x, door.y - 50, softDotTexture(this.scene)).setTint(0xfff0c0).setBlendMode(Phaser.BlendModes.ADD).setScale(2).setDepth(GLOW_DEPTH);
    this.scene.tweens.add({ targets: flash, scale: 9, alpha: 0, duration: 650, ease: 'Cubic.easeOut', onComplete: () => flash.destroy() });
  }

  /** The boss rises: a burst over the summoning circle. */
  bossRises(): void {
    const at = this.bossSpawn;
    if (!at) return;
    const burst = this.scene.add.image(at.x, at.y - 30, softDotTexture(this.scene)).setTint(ALTAR_SUMMON).setBlendMode(Phaser.BlendModes.ADD).setScale(2).setDepth(GLOW_DEPTH);
    this.scene.tweens.add({ targets: burst, scale: 14, alpha: 0, duration: 800, ease: 'Cubic.easeOut', onComplete: () => burst.destroy() });
    const ring = this.scene.add.ellipse(at.x, at.y, 60, 30).setStrokeStyle(5, ALTAR_SUMMON, 1).setDepth(GLOW_DEPTH);
    this.scene.tweens.add({ targets: ring, scaleX: 8, scaleY: 8, alpha: 0, duration: 700, ease: 'Cubic.easeOut', onComplete: () => ring.destroy() });
  }

  update(dt: number, f: RoomFrame): void {
    this.time += dt;
    this.decor.update(dt);
    for (const flame of this.flames) {
      const phase = this.time * 5 + flame.x;
      flame.setAlpha(0.34 + 0.035 * Math.sin(phase) + 0.024 * Math.sin(2.7 * phase));
    }
    this.cryptDecor.update(dt);
    const rings = this.rings.clear();
    const door = this.door;
    if (door) {
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 4);
      door.glow.setAlpha(door.open ? (0.35 + 0.25 * pulse) * this.glowAlpha : 0);
      if (door.open) {
        this.ringShadow(door.x, door.y, this.doorRadius, 3);
        rings.lineStyle(3, DOOR_GLOW, 0.45 + 0.4 * pulse).strokeEllipse(door.x, door.y, this.doorRadius * 2, this.doorRadius);
        rings.lineStyle(1, 0xfff0c0, 0.3 * pulse).strokeEllipse(door.x, door.y, this.doorRadius * 2.6, this.doorRadius * 1.3);
      }
    }
    const altar = this.altar;
    if (altar) {
      if (this.hunt) {
        const behind = Math.abs(f.hero.x - altar.x) < 58 && f.hero.y <= altar.y + 1 && f.hero.y > altar.y - 110;
        altar.stone.setAlpha(behind ? 0.35 : 1);
        altar.crystal.setAlpha(behind ? 0.5 : 1);
      }
      const ready = f.altar === 'ready';
      const color = f.altar === 'locked' ? UI.ember : f.altar === 'summoning' ? ALTAR_SUMMON : ALTAR_READY;
      if (f.altar === 'locked') {
        const x = altar.x, y = altar.y - 116;
        rings.lineStyle(5, UI.bg).strokeCircle(x, y, 7);
        rings.lineStyle(2, UI.gold).strokeCircle(x, y, 7);
        rings.fillStyle(UI.bg).fillRect(x - 11, y, 22, 16);
        rings.lineStyle(2, UI.gold).strokeRect(x - 11, y, 22, 16);
        rings.fillStyle(UI.ember).fillCircle(x, y + 7, 3);
      }
      const pulse = 0.5 + 0.5 * Math.sin(this.time * (f.altar === 'summoning' ? 12 : 3));
      altar.crystal.setTint(f.altar === 'spent' ? this.env.altar.spent : color).setY(altar.y - 72 - (f.altar === 'spent' ? 0 : 4 * Math.sin(this.time * 2)));
      altar.glow.setTint(color).setAlpha(f.altar === 'spent' ? 0 : ((f.altarInRange ? 0.7 : 0.4) + 0.3 * pulse) * this.glowAlpha);
      if (ready) {
        // Reach of the altar: the prompt appears inside this ring.
        const width = f.altarInRange ? 3 : 2;
        this.ringShadow(altar.x, altar.y, this.altarRadius, width);
        rings.lineStyle(width, ALTAR_READY, (f.altarInRange ? 0.75 : 0.35) + 0.2 * pulse).strokeEllipse(altar.x, altar.y, this.altarRadius * 2, this.altarRadius);
      }
    }
    this.drawSummoning(f.summon);
    // A pillar between the camera and the hero turns see-through.
    for (const p of this.pillars) {
      const behind = f.hero.y < p.y && f.hero.y > p.y - PILLAR_H - 20 && Math.abs(f.hero.x - p.x) < p.r + 24;
      p.sprite.setAlpha(behind ? 0.45 : 1);
    }
  }

  /** Light floors: a dark band under a ground ring of world radius `r` so its colour reads on pale stone. */
  private ringShadow(x: number, y: number, r: number, width: number): void {
    const shadow = this.env.light.ringShadow;
    if (!shadow) return;
    this.rings.lineStyle(width + 4, shadow.color, shadow.alpha).strokeEllipse(x, y, r * 2, r);
  }

  /** Rune circle growing at the boss spawn while the altar summons (progress 0..1). */
  private drawSummoning(progress: number): void {
    const g = this.circle.clear();
    const at = this.bossSpawn;
    if (!at || progress < 0) return;
    const r = 40 + 90 * Math.min(1, progress * 1.4);
    const spin = this.time * 2.2;
    g.fillStyle(ALTAR_SUMMON, 0.12 + 0.2 * progress).fillEllipse(at.x, at.y, r * 2, r);
    g.lineStyle(3, ALTAR_SUMMON, 0.5 + 0.5 * progress).strokeEllipse(at.x, at.y, r * 2, r);
    g.lineStyle(2, 0xffb0a0, 0.6).strokeEllipse(at.x, at.y, r * 1.4, r * 0.7);
    // Rune spokes.
    for (let i = 0; i < 6; i++) {
      const a = spin + (i * Math.PI) / 3;
      g.lineBetween(at.x + Math.cos(a) * r * 0.7, at.y + Math.sin(a) * r * 0.35, at.x + Math.cos(a) * r, at.y + Math.sin(a) * r * 0.5);
    }
  }

  /** Inlaid routes and distinct, walkable landmark floors. Only the central ruin is solid. */
  private buildHuntPaths({ template, eliteSites, sideSites }: TempleLayout): void {
    const [court, columns, pool] = eliteSites;
    const [nw, ne, sw, se] = sideSites;
    const ruin = template.obstacles?.[0];
    if (!court || !columns || !pool || !nw || !ne || !sw || !se || !ruin) return;
    const fork = vec(template.entry.x + 950, template.entry.y);
    const join = vec(template.entry.x + 2000, template.entry.y);
    const g = this.scene.add.graphics().setDepth(FLOOR_DEPTH + 1);
    this.objects.push(g);
    for (const route of [[template.entry, court, fork], [fork, nw, columns, ne, join], [fork, sw, pool, se, join], [join, template.altar]]) {
      const path = pts(route.map(toScreen));
      g.lineStyle(46, UI.bg, 0.22).strokePoints(path, false);
      g.lineStyle(34, this.env.floor.mortar, 0.46).strokePoints(path, false);
      g.lineStyle(28, UI.gold, 0.32).strokePoints(path, false);
      g.lineStyle(21, UI.bg, 0.45).strokePoints(path, false);
      g.lineStyle(2, UI.gold, 0.68).strokePoints(path, false);
    }
    for (const site of [court, fork, join, pool, ruin.pos]) {
      const { x, y } = toScreen(site);
      const r = site === pool ? 175 : site === ruin.pos ? ruin.radius : site === court ? 125 : 55;
      g.fillStyle(site === pool ? this.env.masonry.ledge : UI.bg, 0.55).fillEllipse(x, y, r * 2, r);
      for (const size of [r, r - 16]) {
        g.lineStyle(7, UI.bg, 0.8).strokeEllipse(x, y, size * 2, size);
        g.lineStyle(2, UI.gold, 0.9).strokeEllipse(x, y, size * 2, size);
      }
      for (let i = 0; i < 16; i++) {
        const a = i * Math.PI / 8;
        g.fillStyle(UI.gold).fillEllipse(x + (r - 8) * Math.cos(a), y + (r - 8) * Math.sin(a) / 2, 6, 3);
      }
    }
    for (const side of [-1, 1]) {
      for (const dx of [-180, 0, 180]) {
        const { x, y } = toScreen(vec(columns.x + dx, columns.y + side * 175));
        this.objects.push(this.scenery(x, y, STUMP).setScale(ART_SCALE * 0.55).setDepth(GROUND_DEPTH));
      }
    }
  }

  private buildFloor(width: number, height: number): void {
    const floor = this.env.floor;
    const texture = slabTileTexture(this.scene, this.env, floor);
    const base = this.scene.add.graphics().setDepth(FLOOR_DEPTH - 0.5);
    base.fillStyle(floor.mortar).fillPoints(pts([toScreen(vec(0, 0)), toScreen(vec(width, 0)),
      toScreen(vec(width, height)), toScreen(vec(0, height))]), true);
    this.objects.push(base);
    const cols = Math.ceil(width / TILE_WORLD);
    const rows = Math.ceil(height / TILE_WORLD);
    const landOutside = this.env.outside !== undefined || this.env.bedrock !== undefined;
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const hash = tileHash(i, j);
        const frame = Math.abs(hash) % floor.goldEvery === 0 ? GOLD_VARIANT : Math.abs(hash >> 3) % GOLD_VARIANT;
        const p = toScreen(vec((i + 0.5) * TILE_WORLD, (j + 0.5) * TILE_WORLD));
        // Land beyond the room (sand, bedrock): nothing covers it, so the last row / column of tiles is cut at the edge.
        const fu = Math.min(1, width / TILE_WORLD - i);
        const fv = Math.min(1, height / TILE_WORLD - j);
        if (landOutside && (fu < 1 || fv < 1)) {
          const part = partialTileTexture(this.scene, texture, Math.abs(hash >> 3) % PARTIAL_VARIANTS, fu, fv);
          this.objects.push(this.scene.add.image(p.x, p.y, part).setScale(TILE_SCALE).setDepth(FLOOR_DEPTH));
          continue;
        }
        this.objects.push(this.scene.add.image(p.x, p.y, texture, frame).setScale(TILE_SCALE).setDepth(FLOOR_DEPTH));
      }
    }
    if (landOutside) return;
    // Tiles overhang the room edges by up to a tile: darkness over everything outside.
    const v = VOID_BAND;
    const g = this.scene.add.graphics().setDepth(VOID_DEPTH).fillStyle(this.env.light.background, 1);
    const quad = (a: Vec2, b: Vec2, c: Vec2, d: Vec2): void => {
      g.fillPoints(pts([a, b, c, d].map((p) => toScreen(p))), true);
    };
    quad(vec(-v, -v), vec(width + v, -v), vec(width + v, 0), vec(-v, 0));
    quad(vec(-v, -v), vec(0, -v), vec(0, height + v), vec(-v, height + v));
    quad(vec(width, -v), vec(width + v, -v), vec(width + v, height + v), vec(width, height + v));
    quad(vec(-v, height), vec(width + v, height), vec(width + v, height + v), vec(-v, height + v));
    this.objects.push(g);
  }

  /** Clusters beyond the playable diamond. Distances use world units, sprite sizes use screen px. */
  private buildOutskirts(width: number, height: number): void {
    const crypt = this.env.id === 'crypt';
    const dot = softDotTexture(this.scene);
    const depth = FLOOR_DEPTH - 1.35;
    const place = (x: number, y: number, frame: number, size: number, flip = false): void => {
      const p = toScreen(vec(x, y));
      const z = depth + p.y * 0.0001;
      const shade = this.scene.add.image(p.x + 8, p.y + 6, dot)
        .setTint(this.env.masonry.shadow).setAlpha(0.82).setDepth(z - 0.01)
        .setDisplaySize(size * 284, size * 106).setRotation(flip ? -0.464 : 0.464);
      const prop = this.scenery(p.x, p.y, frame).setScale(ART_SCALE * size).setFlipX(flip)
        .setTint(crypt ? 0xcac3ed : 0xb09a87).setDepth(z).setAlpha(0.91);
      this.objects.push(shade, prop);
      // A low veil softens where each prop sinks into the sand or cavern mist.
      const haze = this.scene.add.image(p.x, p.y + 9, dot).setDepth(z + 0.001)
        .setDisplaySize(280 * size, 82 * size).setRotation(flip ? -0.464 : 0.464)
        .setTint(this.env.outside?.sandLight ?? 0x58659b).setAlpha(crypt ? 0.23 : 0.39);
      this.objects.push(haze);
      if (!crypt) return;
      const glow = (dx: number, dy: number): void => {
        const flame = this.scene.add.image(p.x + dx * size, p.y + dy * size, dot)
          .setScale(1.45 * size).setTint(this.env.masonry.fire).setDepth(GLOW_DEPTH)
          .setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.22);
        this.objects.push(flame);
      };
      if (frame === SHRINE) glow(-6, -73);
      if (frame === CHAINS) {
        glow(-72, -115 + (flip ? 36 : -36));
        glow(72, -115 + (flip ? -36 : 36));
      }
    };

    // A raised sanctuary above the rear breach, with its approach facing the room.
    const approach = width * 0.22;
    place(approach, -342, SHRINE, 0.96);
    place(approach, -207, crypt ? TOMB : STAIRS, 0.92);
    place(approach + 149, -353, OUTCROP, 0.88);
    place(approach - 119, -271, OUTCROP, 0.62, true);
    place(-351, height * 0.57, crypt ? CHAINS : FALLEN_COLUMN, 0.93, true);
    place(-346, height * 0.57 + 134, OUTCROP, 0.95);
    place(-244, height * 0.57 - 112, OUTCROP, 0.69, true);

    // Near the camera use low silhouettes, with the taller ruins set farther back.
    place(width * 0.27, height + 204, crypt ? TOMB : FALLEN_COLUMN, 0.81);
    place(width * 0.27 - 122, height + 188, OUTCROP, 0.72);
    place(width * 0.71, height + 302, crypt ? CHAINS : STAIRS, 0.88);
    place(width + 213, height * 0.52, crypt ? TOMB : FALLEN_COLUMN, 0.86, true);
    place(width + 242, height * 0.52 + 145, OUTCROP, 0.74, true);
    place(width * 0.77, -233, crypt ? CHAINS : FALLEN_COLUMN, 1);
    place(width * 0.77 - 127, -257, OUTCROP, 0.83);
    place(-214, height + 26, crypt ? TOMB : BROKEN_COLUMN, 0.82, true);
  }

  /** Each back wall and the opposite foundation share the same 2:1 projection. */
  private buildWalls(width: number, height: number): void {
    const look = this.env.masonry;
    const right = toScreen(vec(width, 0));
    const left = toScreen(vec(0, height));
    const dot = softDotTexture(this.scene);
    const outside = FLOOR_DEPTH - 1;
    const ground = this.scene.add.graphics().setDepth(WALL_DEPTH);
    this.objects.push(ground);

    const shade = (p: Vec2, w: number, h: number, flip: boolean, depth: number): void => {
      this.objects.push(this.scene.add.image(p.x, p.y, dot).setDisplaySize(w, h)
        .setTint(look.shadow).setAlpha(0.8).setRotation(flip ? -0.464 : 0.464).setDepth(depth));
    };
    const lamp = (p: Vec2, flip: boolean): void => {
      const scale = 0.83;
      const pier = this.scenery(p.x, p.y, PIER).setFlipX(flip).setScale(ART_SCALE * scale)
        .setTint(0xe6dbcf).setDepth(WALL_DEPTH + 2);
      const halo = this.scene.add.image(p.x, p.y - 145 * scale, dot).setTint(look.fire).setDepth(GLOW_DEPTH)
        .setScale(1.85).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.34);
      const spill = this.scene.add.image(p.x, p.y, dot).setScale(3.2, 1.75).setDepth(WALL_DEPTH + 0.5)
        .setBlendMode(Phaser.BlendModes.ADD).setTint(look.fire).setAlpha(0.22);
      this.objects.push(pier, halo, spill);
      if (!prefersReducedMotion()) this.flames.push(halo);
    };

    const side = (end: Vec2, front: Vec2): void => {
      const count = Math.max(2, Math.round(Math.abs(end.x) / 200));
      const dx = end.x / count;
      const dy = end.y / count;
      const scale = Math.abs(dx) / 200;
      const flip = dx < 0;
      const sign = Math.sign(dx);
      const tint = flip ? 0xb7b6c7 : 0xd4c9bd;
      const plan = flip
        ? (count === 4 ? [NICHES, LOW_WALL, WEATHERED, STEPPED_WALL] : [BANNER, LOW_WALL, ARCH])
        : (count === 4 ? [NICHES, STEPPED_WALL, LOW_WALL, WEATHERED] : [STEPPED_WALL, LOW_WALL, ARCH, NICHES, WEATHERED]);
      const torchJoint = flip ? 1 : Math.min(count - 1, 3);
      // Positive inset advances towards the room along the perpendicular world axis.
      const at = (bay: number, inset = 0): Vec2 => vec(dx * bay - sign * inset, dy * bay + inset / 2);
      const piece = (p: Vec2, frame: number, size: number, depth: number, color: number): Phaser.GameObjects.Image => {
        const sprite = this.scenery(p.x, p.y, frame).setFlipX(flip)
          .setScale(ART_SCALE * size).setDepth(depth).setTint(color);
        this.objects.push(sprite);
        return sprite;
      };

      // Carry a few courses of the paving out through the breaches. Missing stones
      // let the sand or rock show through, especially at the far edge.
      const paving = slabTileTexture(this.scene, this.env, this.env.floor);
      const rand = decorRandom(Math.round(end.x) ^ 0x5766);
      const span = TILE_WORLD * Math.SQRT1_2;
      const length = Math.min(count, 2.36) * Math.abs(dx);
      for (let row = 0; row < 4; row++) {
        for (let u = 2.5 * span; u < length; u += span) {
          if (rand() < 0.05 + 0.057 * row * row) continue;
          const p = at(u / Math.abs(dx), -(row + 0.5) * span);
          const frame = Math.floor(rand() * GOLD_VARIANT);
          const stone = lerpColor(look.ledge, look.edge, rand());
          const tileTint = lerpColor(stone, 0xffffff, 0.46);
          this.objects.push(this.scene.add.image(p.x, p.y, paving, frame)
            .setScale(TILE_SCALE).setTint(tileTint).setDepth(outside - 0.7).setAlpha(0.59 - row * 0.14));
        }
      }
      const far = at(flip ? 1.13 : 1.48, flip ? -109 : -129);
      shade(far, 338, 109, flip, outside - 0.1);
      if (flip) {
        for (const offset of [-66, 66]) {
          shade(vec(far.x + offset, far.y - offset / 2 + 7), 107, 52, flip, outside - 0.1);
        }
        piece(far, RUINED_ARCH, 0.93, outside, 0x938a96).setAlpha(0.88);
      }
      const fall = at(flip ? 1.54 : 1.29, -59);
      shade(fall, 217, 78, flip, outside);
      piece(fall, RUBBLE, flip ? 0.69 : 0.81, outside + 0.1, 0x998d86);
      piece(at(1.31, -31), DEBRIS, 1.05, outside + 0.1, 0xafa89d);

      for (let i = 0; i < count; i++) {
        const frame = plan[i % plan.length]!;
        const mid = at(i + 0.5);
        const joint = at(i + 1);
        const low = frame === LOW_WALL || frame === STEPPED_WALL;
        // Shorter shadows where a collapse lets light reach the floor.
        for (let band = 0; band < 10; band++) {
          const h = 6 + band * (low ? 2.5 : 5);
          ground.fillStyle(look.shadow, 0.091 - band * 0.008).fillPoints(pts([
            at(i), joint, at(i + 1, h), at(i, h),
          ]), true);
        }
        shade(at(i + 0.5, 12), 305 * scale, low ? 63 : 92, flip, WALL_DEPTH);
        piece(mid, frame, scale, WALL_DEPTH + 1, tint);
        if (i + 1 === torchJoint) {
          lamp(joint, flip);
        } else {
          const collapsed = i + 1 === count || frame === STEPPED_WALL;
          shade(joint, 138, 55, flip, WALL_DEPTH);
          piece(joint, collapsed ? RUBBLE : STUMP, collapsed ? 0.54 : 0.86, WALL_DEPTH + 2, tint);
        }
        piece(at(i + 0.5, 9), DEBRIS, scale, WALL_DEPTH + 3, tint);

        // Expose the footing below the near edge, with fallen blocks extending onto the ground.
        const lip = vec(front.x + mid.x, front.y + mid.y);
        shade(vec(lip.x, lip.y + 24), 320 * scale, 58, flip, outside);
        piece(lip, FOUNDATION, scale, WALL_DEPTH, flip ? 0xc2b9b5 : 0xa29695);
        if (i % 2 === (flip ? 1 : 0)) {
          const foot = vec(lip.x - dx * 0.21, lip.y - dy * 0.21 + 35);
          shade(foot, 118, 42, flip, outside);
          piece(foot, RUBBLE, 0.47, outside + 0.1, 0xa29695);
        }
      }
    };
    side(right, left);
    side(left, right);
    this.objects.push(this.scenery(0, 0, STUMP).setDepth(WALL_DEPTH + 2).setTint(0xb4aaa7));
  }

  private scenery(x: number, y: number, frame: number): Phaser.GameObjects.Image {
    return this.scene.add.image(x, y, this.env.masonry.sheet, frame).setOrigin(0.5, 220 / 320).setScale(ART_SCALE);
  }

  clear(): void {
    for (const o of this.objects) o.destroy();
    this.objects = [];
    this.pillars = [];
    this.flames = [];
    this.door = undefined;
    this.altar = undefined;
    this.bossSpawn = undefined;
    this.rings.clear();
    this.circle.clear();
    this.decor.clear();
    this.cryptDecor.clear();
  }
}
