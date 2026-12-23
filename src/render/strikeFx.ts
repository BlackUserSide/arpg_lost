import * as Phaser from 'phaser';
import { softDotTexture } from './fxTextures';
import { canvasTexture, prefersReducedMotion } from './proceduralArt';

type Graphics = Phaser.GameObjects.Graphics;
type Kind = 'cut' | 'impact' | 'critical' | 'release' | 'flame' | 'frost';
interface Pulse {
  kind: Kind;
  x: number;
  y: number;
  age: number;
  duration: number;
  tint: number;
  radius: number;
  angle: number;
  span: number;
}

const TAU = Math.PI * 2;
const GOLD = 0xffb32d;
const IVORY = 0xfff6cc;
const ICE = 0x73eaff;
const FIRE = 0xff6924;
const VIOLET = 0xbd81ff;
const MAX_LIGHTS = 48;
const MAX_PULSES = 64;

// Direction in projected screen space. The facet's tip is at (x,y).
function ray(g: Graphics, x: number, y: number, ux: number, uy: number, length: number, w: number, color: number, alpha: number): void {
  const bx = x - ux * length;
  const by = y - uy * length;
  g.fillStyle(color, alpha).fillTriangle(x, y, bx - uy * w, by + ux * w, bx + uy * w, by - ux * w);
}

function star(g: Graphics, x: number, y: number, r: number, angle: number, tint: number, alpha: number): void {
  for (let i = 0; i < 4; i++) {
    const a = angle + i * Math.PI / 2;
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    const size = i % 2 ? r * 0.56 : r;
    ray(g, x + ux * size, y + uy * size, ux, uy, size, r * 0.16, tint, alpha);
    ray(g, x + ux * size * 0.82, y + uy * size * 0.82, ux, uy, size * 0.82, r * 0.064, 0xffffff, alpha);
  }
}

// A single cached, curved flame silhouette. Its broad base can overlap adjacent flames
// while the split tips remain distinct over dark floors.
function flameTexture(scene: Phaser.Scene): string {
  return canvasTexture(scene, 'fx:lick', 96, 144, (ctx) => {
    const fire = ctx.createLinearGradient(0, 4, 0, 144);
    fire.addColorStop(0, '#ff531700');
    fire.addColorStop(0.26, '#ff511ec9');
    fire.addColorStop(0.57, '#ff7613f2');
    fire.addColorStop(0.79, '#ffba2efe');
    fire.addColorStop(1, '#ff5e0600');
    ctx.fillStyle = fire;
    ctx.beginPath();
    ctx.moveTo(45, 143);
    ctx.bezierCurveTo(4, 137, 2, 91, 22, 62);
    ctx.quadraticCurveTo(17, 86, 34, 86);
    ctx.bezierCurveTo(10, 49, 66, 32, 53, 1);
    ctx.bezierCurveTo(90, 35, 45, 51, 67, 83);
    ctx.quadraticCurveTo(77, 75, 72, 53);
    ctx.bezierCurveTo(99, 88, 95, 136, 45, 143);
    ctx.fill();
    ctx.shadowColor = '#ffdc52';
    ctx.shadowBlur = 9;
    ctx.fillStyle = '#fff6ac';
    ctx.beginPath();
    ctx.moveTo(46, 128);
    ctx.bezierCurveTo(13, 112, 56, 82, 44, 66);
    ctx.bezierCurveTo(67, 82, 44, 103, 66, 93);
    ctx.quadraticCurveTo(74, 113, 46, 128);
    ctx.fill();
  });
}

/** Short-lived effects in world-camera coordinates. The scene supplies the same clock as the actors. */
export class StrikeFx {
  private readonly reduced = prefersReducedMotion();
  private readonly lights: Phaser.GameObjects.Image[] = [];
  private lightCount = 0;
  private readonly flames: Phaser.GameObjects.Image[] = [];
  private flameCount = 0;
  private readonly pulses: Pulse[] = [];
  private count = 0;

  constructor(private readonly scene: Phaser.Scene) {}

  clear(): void {
    this.count = 0;
    this.hideSprites();
  }

  private hideSprites(): void {
    while (this.flameCount > 0) this.flames[--this.flameCount]!.setVisible(false);
    while (this.lightCount > 0) this.lights[--this.lightCount]!.setVisible(false);
  }

  glow(x: number, y: number, w: number, h: number, color: number, alpha: number, angle = 0): void {
    if (this.lightCount >= MAX_LIGHTS || alpha < 0.02) return;
    const light = this.lights[this.lightCount++] ?? this.newLight();
    light.setVisible(true).setPosition(x, y).setDisplaySize(w, h).setRotation(angle)
      .setTint(color).setAlpha(this.reduced ? alpha * 0.38 : alpha);
  }

  private newLight(): Phaser.GameObjects.Image {
    const light = this.scene.add.image(0, 0, softDotTexture(this.scene)).setDepth(3999)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.lights.push(light);
    return light;
  }

  private flame(x: number, y: number, width: number, height: number, angle: number, alpha: number, front: boolean): void {
    if (this.flameCount >= 40 || height < 2) return;
    const f = this.flames[this.flameCount++] ?? this.newFlame();
    f.setVisible(true).setPosition(x, y).setRotation(angle).setDisplaySize(width, height)
      .setAlpha(alpha).setFlipX(this.flameCount % 2 === 0).setDepth(front ? 3998 : -990);
  }

  private newFlame(): Phaser.GameObjects.Image {
    const sprite = this.scene.add.image(0, 0, flameTexture(this.scene)).setOrigin(0.5, 0.81);
    this.flames.push(sprite);
    return sprite;
  }

  private start(kind: Kind, x: number, y: number, duration: number, tint: number, radius: number, angle = 0, span = 0): void {
    if (this.count >= MAX_PULSES) return;
    const p = this.pulses[this.count] ??= { kind, x, y, age: 0, duration, tint, radius, angle, span };
    this.count++;
    p.kind = kind;
    p.x = x;
    p.y = y;
    p.age = 0;
    p.duration = duration;
    p.tint = tint;
    p.radius = radius;
    p.angle = angle;
    p.span = span;
  }

  cut(x: number, y: number, radius: number, direction: number, degrees: number): void {
    // Project a world-space sector onto a 2:1 ellipse. Do not rotate an already flattened arc.
    this.start('cut', x, y, degrees > 90 ? 0.29 : 0.22, GOLD, radius,
      direction + Math.PI / 4, Math.min(360, degrees) * Math.PI / 180);
  }

  blast(x: number, y: number, radius: number, cold: boolean): void {
    this.start(cold ? 'frost' : 'flame', x, y, cold ? 0.54 : 0.42, cold ? ICE : FIRE, radius);
  }

  hit(x: number, y: number, angle: number, crit: boolean, action: string, cold: boolean): void {
    const tint = crit ? GOLD : cold || action === 'frost_nova' ? ICE : action === 'wand_bolt' ? VIOLET
      : action === 'fireball' || action === 'explosive_trap' ? FIRE : 0xffce72;
    this.start(crit ? 'critical' : 'impact', x, y, crit ? 0.34 : 0.22, tint, crit ? 39 : 22, angle);
  }

  release(x: number, y: number, scale: number, frozen: boolean, set = ''): void {
    if (this.reduced) return;
    const caster = set === 'cultist' || set === 'necromancer';
    const tint = frozen ? ICE : caster ? VIOLET : 0x89ffcf;
    this.start('release', x, y, caster ? 0.95 : 0.78, tint, scale * 36);
  }

  draw(ground: Graphics, top: Graphics, dt: number): void {
    this.hideSprites();
    for (let i = this.count - 1; i >= 0; i--) {
      const p = this.pulses[i]!;
      const t = p.age / p.duration;
      if (t >= 1) {
        this.pulses[i] = this.pulses[--this.count]!;
        this.pulses[this.count] = p;
        continue;
      }
      if (p.kind === 'cut') this.drawCut(top, p, t);
      else if (p.kind === 'release') this.drawRelease(ground, top, p, t);
      else if (p.kind === 'flame' || p.kind === 'frost') this.drawBlast(ground, top, p, t);
      else this.drawHit(top, p, t);
      p.age += dt;
    }
  }

  private drawCut(g: Graphics, p: Pulse, t: number): void {
    const fade = 1 - t * t;
    const sweep = this.reduced ? 1 : Math.min(1, 0.38 + t * 1.65);
    const tail = this.reduced ? 0 : Math.max(0, t * 1.46 - 0.46);
    const steps = Math.ceil(12 * p.span);
    const start = p.angle - p.span / 2;
    const cy = p.y - 29;
    // Three nested, tapered bands with a white cutting edge.
    for (let band = 0; band < 3; band++) {
      const width = (band === 0 ? 0.31 : band === 1 ? 0.14 : 0.041) * fade;
      const color = band === 0 ? 0xf57c15 : band === 1 ? GOLD : IVORY;
      g.fillStyle(color, fade * (band === 0 ? 0.38 : band === 1 ? 0.82 : 1));
      let ox = 0, oy = 0, ix = 0, iy = 0;
      for (let j = 0; j <= steps; j++) {
        const f = j / steps;
        const u = tail + (sweep - tail) * f;
        const a = start + p.span * u;
        const dx = Math.cos(a) * p.radius;
        const dy = Math.sin(a) * p.radius * 0.5;
        const z = cy + 13 * (u - 0.5);
        const r = 1 - width * Math.sin(Math.PI * f) * (0.47 + f);
        const x = p.x + dx, y = z + dy;
        const bx = p.x + dx * r, by = z + dy * r;
        if (j) {
          g.fillTriangle(ox, oy, x, y, bx, by);
          g.fillTriangle(ox, oy, bx, by, ix, iy);
        }
        ox = x; oy = y; ix = bx; iy = by;
      }
    }
    const a = start + p.span * sweep;
    const x = p.x + Math.cos(a) * p.radius;
    const y = cy + Math.sin(a) * p.radius * 0.5 + 13 * (sweep - 0.5);
    this.glow(x, y, 64, 64, GOLD, 0.68 * fade);
    if (!this.reduced) star(g, x, y, 12 * fade, a, GOLD, fade);
  }

  private drawHit(g: Graphics, p: Pulse, t: number): void {
    const crit = p.kind === 'critical';
    const fade = (1 - t) ** 2;
    const r = p.radius;
    this.glow(p.x, p.y, r * 3.2, r * 2.4, p.tint, fade * 0.95);
    if (!this.reduced) {
      const count = crit ? 11 : 6;
      for (let i = 0; i < count; i++) {
        const a = p.angle + (crit ? i * 2.4 : (i - 2.5) * 0.52);
        const ux = Math.cos(a), uy = Math.sin(a);
        const d = r * (0.24 + 1.8 * (1 - fade)) * (0.51 + 0.49 * Math.abs(Math.cos(43 * i)));
        const x = p.x + ux * d, y = p.y + uy * d * 0.77 - 19 * t + 32 * t * t;
        ray(g, x, y, ux, uy, 15 * (1 - t), 1.9 * (1 - t), p.tint, 1 - t);
        g.fillStyle(IVORY, 1 - t).fillCircle(x, y, 1.32 * (1 - t));
      }
    }
    const size = r * (1 - t) * (this.reduced ? 0.52 : 1);
    if (crit) star(g, p.x, p.y, size * 0.69, p.angle + 0.42, 0xff7a17, fade);
    star(g, p.x, p.y, size, p.angle - 0.55, p.tint, 1 - t);
  }

  private drawRelease(ground: Graphics, g: Graphics, p: Pulse, t: number): void {
    const fade = Math.sin(Math.PI * t);
    const r = p.radius;
    const caster = p.tint === VIOLET;
    const ice = p.tint === ICE;
    const u = Math.max(0, (t - 0.13) / 0.87);
    // The body keeps its own baked pose. Launch fragments as it falls, with one smaller bounce.
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4 + p.x;
      const d = r * (0.29 + (1 - (1 - u) ** 2) * (0.86 + 0.48 * Math.cos(i)));
      const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d * 0.48;
      ground.fillStyle(0x684434, fade * 0.22).fillCircle(x, y, r * 0.21 * fade);
      if (caster || u === 0) continue;
      const air = Math.min(1, u / 0.64);
      const bounce = Math.max(0, Math.min(1, (u - 0.64) / 0.24));
      const height = r * ((1 - air) * 0.64 + air * (1 - air) * (1.5 + i * 0.32) + bounce * (1 - bounce) * 0.66);
      const angle = a + 8 * air + bounce * 1.5;
      const dx = Math.cos(angle), dy = Math.sin(angle);
      const w = r * (0.088 + (i % 3) * 0.031);
      const alpha = Math.min(1, u * 14, (1 - u) * 4);
      const py = y - height;
      ground.fillStyle(0x22182b, alpha * 0.42).fillEllipse(x, y, w * 2, w * 0.72);
      if (ice) {
        ray(g, x + w * dx, py + w * dy, dx, dy, w * 2.8, w * 0.7, ICE, alpha);
        ray(g, x + w * dx, py + w * dy, dx, dy, w * 2.1, w * 0.31, 0xe2fdff, alpha);
      } else {
        const ax = x - w * dx, ay = py - w * dy, bx = x + w * dx, by = py + w * dy;
        g.lineStyle(3.8, 0x4a3229, alpha).lineBetween(ax, ay, bx, by);
        g.lineStyle(1.9, 0xf6dfaa, alpha).lineBetween(ax, ay, bx, by);
        g.fillStyle(IVORY, alpha).fillCircle(ax, ay, 1.7).fillCircle(bx, by, 1.7);
      }
    }
    // The wisps peel away from the body. Spellcasters leave a larger violet spiral.
    const count = caster ? 10 : 4;
    for (let i = 0; i < count; i++) {
      const a = i * 2.4 + t * (caster ? 6 : 2);
      const x = p.x + r * Math.cos(a) * (0.67 - t * 0.42);
      const y = p.y - r * (0.36 + t * (1.41 + (i % 3) * 0.43) + Math.sin(a) * 0.27);
      if (caster) star(g, x, y, 6 * fade, a, VIOLET, fade);
      else ray(g, x, y, 0, -1, 9 * fade, 2.1 * fade, p.tint, fade);
      if (i % 2 === 0) this.glow(x, y, 21, 29, p.tint, fade * 0.57);
    }
    if (caster) this.glow(p.x, p.y - r * (0.68 + t), r * 1.36, r * 2.4, VIOLET, fade * 0.59);
  }

  private drawBlast(ground: Graphics, g: Graphics, p: Pulse, t: number): void {
    const ice = p.kind === 'frost';
    const front = this.reduced ? 1 : 1 - (1 - t) ** 5;
    const fade = 1 - t;
    const r = p.radius;
    const rim = r * (0.34 + front * 0.66);
    ground.lineStyle(2.5 * fade, p.tint, 0.9 * fade).strokeEllipse(p.x, p.y, 2 * rim, rim);
    ground.lineStyle(1, 0xffffff, fade * 0.74).strokeEllipse(p.x, p.y, 2 * rim - 6, rim - 3);
    this.glow(p.x, p.y - 7, r * 2.4, r * 1.31, p.tint, 0.62 * fade);
    if (this.reduced) return;
    if (!ice) {
      this.drawFlames(ground, g, p, t, rim);
      return;
    }
    for (let i = 0; i < 18; i++) {
      const a = TAU * i / 18 + p.x;
      const ux = Math.cos(a), uy = Math.sin(a);
      const k = 0.71 + 0.24 * Math.sin(17 * i);
      const x = p.x + ux * rim * k, y = p.y + uy * rim * 0.5 * k;
      const h = 0.29 * r * k * fade * Math.min(1, 0.35 + 7 * t);
      const w = h * 0.21;
      const tipX = x + h * ux * 0.52;
      const tipY = y - h;
      const layer = uy < 0 ? ground : g;
      layer.fillStyle(0x3186d8, fade * 0.82).fillTriangle(x - w, y, tipX, tipY, x + w, y + 2);
      layer.fillStyle(ICE, fade).fillTriangle(x - w, y, tipX, tipY, x + w * 0.19, y + 3);
      layer.lineStyle(1.6, 0xffffff, fade).lineBetween(x - w * 0.24, y, tipX, tipY);
      const sparkY = y - r * (0.12 + t * k * 0.71);
      if (i % 3 === 0) star(g, x, sparkY, 7 * fade, a, ICE, fade);
      else g.fillStyle(ICE, fade).fillCircle(x, sparkY, 2 * fade);
    }
  }

  private drawFlames(ground: Graphics, top: Graphics, p: Pulse, t: number, rim: number): void {
    const r = p.radius;
    const fade = 1 - t;
    const heat = Math.min(1, t * 9 + 0.36) * fade;
    ground.fillStyle(0xe2340b, 0.41 * fade).fillEllipse(p.x, p.y, rim * 1.88, rim * 0.94);
    this.glow(p.x, p.y - r * 0.29, 1.6 * r, 1.4 * r, 0xff9220, heat);
    // Separate the near and far sides, so a creature inside the blast remains visible.
    for (let i = 0; i < 13; i++) {
      const a = TAU * i / 13 + p.x;
      const ux = Math.cos(a), uy = Math.sin(a);
      const k = 0.64 + 0.31 * Math.sin(i * 11 + t * 4);
      const x = p.x + ux * rim * k * 0.9;
      const y = p.y + uy * rim * k * 0.45 - r * t * t * 0.65;
      const w = r * (0.38 + k * 0.25) * heat;
      const h = r * (0.34 + 0.87 * k) * heat;
      this.flame(x, y, w, h, ux * 0.37 + 0.28 * Math.sin(13 * t + i), fade, uy > 0);
      const sx = x + r * t * ux * 0.54;
      const sy = y - r * (0.23 + t * k * 0.91);
      ray(top, sx, sy, ux * 0.55, -0.93, 14 * fade, 1.65 * fade, GOLD, fade);
      top.fillStyle(IVORY, fade).fillCircle(sx, sy, 1.8 * fade);
    }
  }

  /** Draw at the interpolated collision point. Trails extend only along the previous flight path. */
  shot(g: Graphics, x: number, y: number, dx: number, dy: number, radius: number, action: string, cold: boolean, time: number): void {
    const length = Math.hypot(dx, dy);
    if (length < 0.0001) return;
    const ux = dx / length, uy = dy / length;
    const angle = Math.atan2(uy, ux);
    if (action === 'ranger_bolt' || action === 'volley') {
      const shaft = 31;
      const bx = x - ux * shaft, by = y - uy * shaft;
      if (!this.reduced) {
        this.glow(bx, by, 83, 10, GOLD, 0.45, angle);
        ray(g, bx - ux * 34, by - uy * 34, -ux, -uy, 36, 1.54, IVORY, 0.48);
      }
      g.lineStyle(4, 0x422011, 0.94).lineBetween(x, y, bx, by);
      g.lineStyle(1.7, 0xffd887, 1).lineBetween(x, y, bx, by);
      for (const s of [-1, 1]) {
        g.fillStyle(0xffb536, 1).fillTriangle(bx, by, bx + ux * 11, by + uy * 11,
          bx - uy * 4 * s - ux * 3, by + ux * 4 * s - uy * 3);
      }
      ray(g, x + ux * 4, y + uy * 4, ux, uy, 12, 5, 0x522f21, 1);
      ray(g, x + ux * 3, y + uy * 3, ux, uy, 10, 3.6, 0xfff4ce, 1);
      return;
    }
    const wand = action === 'wand_bolt';
    const color = cold ? ICE : wand ? VIOLET : FIRE;
    const r = radius * (wand ? 1.06 : 1.28);
    const trail = this.reduced ? 2.1 * r : 6 * r;
    this.glow(x - ux * r, y - uy * r, 8 * r, 5 * r, color, 0.92, angle);
    if (!cold && !wand && !this.reduced) {
      this.flame(x, y, r * 2.48, trail * 1.24, angle - Math.PI / 2, 1, true);
    } else {
      ray(g, x - ux * trail, y - uy * trail, -ux, -uy, trail, r, color, 0.63);
    }
    if (!this.reduced) {
      for (let i = 0; i < 8; i++) {
        const t = (i / 8 + time * 2.4) % 1;
        const d = t * trail;
        const drift = r * Math.sin(i * 4.1 + 7 * t) * (0.74 + t);
        const px = x - ux * d - uy * drift, py = y - uy * d + ux * drift;
        g.fillStyle(i % 2 ? color : IVORY, 1 - t).fillCircle(px, py, r * 0.33 * (1 - t));
      }
    }
    g.fillStyle(color, 1).fillCircle(x, y, r);
    g.fillStyle(wand || cold ? 0xe4faff : 0xffcf3e, 1).fillCircle(x + ux * 0.15 * r, y + uy * 0.15 * r, r * 0.72);
    star(g, x, y, 1.46 * r, this.reduced ? angle : time * 4, 0xffffff, 1);
  }
}
