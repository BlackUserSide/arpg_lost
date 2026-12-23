import * as Phaser from 'phaser';
import type { Vec2 } from '../core/math';
import type { PlayerState, Trap } from '../core/world/state';
import { toScreen } from './iso';
import { prefersReducedMotion } from './proceduralArt';
import type { StrikeFx } from './strikeFx';

type Graphics = Phaser.GameObjects.Graphics;
type Sprite = Phaser.GameObjects.Sprite;
const TAU = 2 * Math.PI;
const GOLD = 0xffb73a;
const LEAF = 0x81f6b0;
const VIOLET = 0xb781ff;
const WHITE = 0xfff6dc;
const BLINK = 0.49;
const CRY = 0.67;
const ECHO = 0.17;

interface Echo {
  sprite: Sprite;
  age: number;
}

function glint(g: Graphics, x: number, y: number, size: number, tint: number, alpha: number): void {
  const w = size * 0.28;
  g.fillStyle(tint, alpha).fillTriangle(x, y - size, x - w, y, x + w, y)
    .fillTriangle(x, y + size, x - w, y, x + w, y);
  g.lineStyle(1, WHITE, alpha).lineBetween(x - size * 0.58, y, x + size * 0.58, y);
}

/** Locomotion and utility skills. All positions are projected before drawing. */
export class HeroFx {
  private readonly reduced = prefersReducedMotion();
  private readonly echoes: Echo[] = [];
  private dash: { id: string; lastX: number; lastY: number } | undefined;
  private blink: { from: Vec2; to: Vec2; age: number } | undefined;
  private cry: { at: Vec2; age: number } | undefined;

  constructor(private readonly scene: Phaser.Scene, private readonly light: Pick<StrikeFx, 'glow'>) {}

  clear(): void {
    this.dash = this.blink = this.cry = undefined;
    for (const e of this.echoes) {
      e.age = ECHO;
      e.sprite.setVisible(false);
    }
  }

  teleport(from: Vec2, to: Vec2): void {
    this.blink = { from, to, age: 0 };
  }

  battleCry(at: Vec2): void {
    this.cry = { at, age: 0 };
  }

  /** Called after StrikeFx.draw resets the shared light pool. */
  draw(ground: Graphics, top: Graphics, hero: Sprite, player: PlayerState, dt: number, time: number): void {
    if (this.blink) {
      const { from, to, age } = this.blink;
      const t = age / BLINK;
      if (Math.hypot(to.x - from.x, to.y - from.y) > 20) this.portal(ground, top, from, t, false);
      this.portal(ground, top, to, t, true);
      this.blink.age += dt;
      if (this.blink.age >= BLINK) this.blink = undefined;
    }
    if (this.cry) {
      this.warWave(ground, top, this.cry.at, this.cry.age / CRY);
      this.cry.age += dt;
      if (this.cry.age >= CRY) this.cry = undefined;
    }
    if (!player.dead) {
      for (const buff of player.buffs) {
        if (buff.id === 'battle_cry' || buff.id === 'roll_haste') {
          this.buff(ground, hero, buff.id === 'battle_cry', Math.min(1, buff.remaining * 3), time);
        }
      }
    }
    this.travel(ground, top, hero, player.dead ? undefined : player.motion, dt, time);
  }

  private portal(ground: Graphics, top: Graphics, p: Vec2, t: number, arrival: boolean): void {
    const { x, y } = p;
    const fade = 1 - t * t;
    const k = this.reduced ? 0.5 : t;
    const r = arrival ? 18 + 25 * (1 - (1 - k) ** 4) : 39 * (1 - k * k);
    const tint = arrival ? 0x87deff : VIOLET;
    const spin = (arrival ? 1 : -1) * k * 2.2;
    ground.fillStyle(0x4a2588, 0.5 * fade).fillEllipse(x, y, 2 * r, r);
    ground.lineStyle(3.4, 0x8949ed, fade).strokeEllipse(x, y, 2 * r, r);
    ground.lineStyle(1.4, 0xe3d5ff, fade).strokeEllipse(x, y, r * 1.96, r * 0.98)
      .strokeEllipse(x, y, r * 1.55, r * 0.775);
    this.light.glow(x, y - 32, r * 2.9, 156, VIOLET, fade * 0.66);
    this.light.glow(x, y - 25, 28, 153, tint, fade * 0.8);
    for (let i = 0; i < 12; i++) {
      const a = spin + TAU * i / 12;
      const u = Math.cos(a), v = Math.sin(a) / 2;
      const px = x + u * r, py = y + v * r;
      ground.lineStyle(2, tint, fade).lineBetween(px, py, x + u * r * 0.8, y + v * r * 0.8);
      if (this.reduced) continue;
      const layer = v < 0 ? ground : top;
      const phase = (k + i * 0.387) % 1;
      const h = (arrival ? 1 - phase : phase) * 98;
      const alpha = fade * Math.sin(Math.PI * phase);
      layer.fillStyle(tint, alpha * 0.6).fillTriangle(px - 3, py, px + 3, py, px, py - h);
      glint(layer, px, py - h, 4 + (i % 3) * 2, tint, alpha);
    }
  }

  private warWave(ground: Graphics, top: Graphics, at: Vec2, t: number): void {
    const { x, y } = at;
    const fade = (1 - t) ** 2;
    const r = this.reduced ? 46 : 22 + 118 * (1 - fade);
    ground.lineStyle(7 * fade, 0xe66012, fade * 0.65).strokeEllipse(x, y, 2 * r, r);
    ground.lineStyle(2, WHITE, fade).strokeEllipse(x, y, 2 * r, r);
    this.light.glow(x, y - 31, 119, 123, GOLD, 0.68 * fade);
    if (this.reduced) return;
    for (let i = 0; i < 20; i++) {
      const a = TAU * i / 20;
      const u = Math.cos(a), v = Math.sin(a) / 2;
      const len = i % 5 === 0 ? 35 : 15;
      ground.fillStyle(GOLD, fade).fillTriangle(x + r * u, y + r * v,
        x + (r - len) * u + 10 * v, y + (r - len) * v - 2.5 * u,
        x + (r - len) * u - 10 * v, y + (r - len) * v + 2.5 * u);
      if (i % 2) glint(top, x + u * (26 + t * 39), y - 29 - t * (76 + i * 2) + v * 40, 7, GOLD, 1 - t);
    }
    // Rising twin chevrons above the warrior announce the damage buff.
    for (let i = 0; i < 2; i++) {
      const cy = y - 70 - i * 10 - t * 24;
      for (const side of [-1, 1]) {
        top.lineStyle(6, 0x793210, 1 - t).lineBetween(x, cy, x + side * 14, cy + 8);
        top.lineStyle(3, GOLD, 1 - t).lineBetween(x, cy, x + side * 14, cy + 8);
      }
    }
  }

  private buff(g: Graphics, hero: Sprite, war: boolean, alpha: number, time: number): void {
    const tint = war ? GOLD : LEAF;
    for (let i = 0; i < 3; i++) {
      const a = i * TAU / 3 + (this.reduced ? 0 : time * (war ? 1.7 : 3));
      const x = hero.x + Math.cos(a) * 24;
      const y = hero.y + Math.sin(a) * 12;
      glint(g, x, y, 5, tint, alpha);
      this.light.glow(x, y, 25, 17, tint, 0.36 * alpha);
    }
  }

  private echo(hero: Sprite, tint: number): void {
    let e = this.echoes.find((item) => item.age >= ECHO);
    if (!e) {
      if (this.echoes.length >= 6) return;
      e = { sprite: this.scene.add.sprite(0, 0, hero.texture.key), age: 0 };
      this.echoes.push(e);
    }
    e.age = 0;
    e.sprite.setTexture(hero.texture.key, hero.frame.name).setOrigin(hero.originX, hero.originY)
      .setScale(hero.scaleX, hero.scaleY).setPosition(hero.x, hero.y).setDepth(hero.depth - 1)
      .setTint(tint).setTintMode(Phaser.TintModes.SCREEN).setAlpha(0.43).setVisible(true);
  }

  private travel(ground: Graphics, top: Graphics, hero: Sprite, motion: PlayerState['motion'], dt: number, time: number): void {
    for (const e of this.echoes) {
      if (e.age >= ECHO) continue;
      e.age += dt;
      e.sprite.setVisible(e.age < ECHO).setAlpha(0.43 * Math.max(0, 1 - e.age / ECHO));
    }
    if (!motion || (motion.actionId !== 'roll' && motion.actionId !== 'shield_charge')) {
      this.dash = undefined;
      return;
    }
    const charge = motion.actionId === 'shield_charge';
    const tint = charge ? GOLD : LEAF;
    const { x, y } = hero;
    const d = toScreen(motion.dir);
    const length = Math.hypot(d.x, d.y) || 1;
    const u = d.x / length, v = d.y / length;
    this.light.glow(x + u * 19, y - 28 + v * 19, 84, 78, tint, 0.54);
    if (this.reduced) return;
    // Sample poses by distance, not frame count. Early stops against walls leave no trail beyond the player.
    if (!this.dash || this.dash.id !== motion.actionId || Math.hypot(x - this.dash.lastX, y - this.dash.lastY) >= 22) {
      this.echo(hero, tint);
      this.dash = { id: motion.actionId, lastX: x, lastY: y };
    }
    for (let i = -2; i <= 2; i++) {
      const off = i * 9;
      const bx = x - v * off, by = y - 25 + u * off;
      const distance = 51 + 16 * Math.sin(time * 32 + i * 9);
      ground.fillStyle(tint, 0.72).fillTriangle(bx + v * 2, by - u * 2, bx - v * 2, by + u * 2,
        bx - u * distance, by - v * distance);
      glint(ground, bx - u * distance, by - v * distance, 3, tint, 0.94);
    }
    if (!charge) return;
    // A short curved shield edge travels with the leading side of the charge.
    const a = Math.atan2(v, u);
    for (let i = 0; i < 12; i++) {
      const start = a + (i - 6) * 0.18;
      const end = start + 0.18;
      const sx = x + 35 * Math.cos(start), sy = y - 30 + 35 * Math.sin(start);
      const ex = x + 35 * Math.cos(end), ey = y - 30 + 35 * Math.sin(end);
      const alpha = Math.sin((i + 0.5) * Math.PI / 12);
      top.lineStyle(7, GOLD, 0.62 * alpha).lineBetween(sx, sy, ex, ey);
      top.lineStyle(2, WHITE, alpha).lineBetween(sx, sy, ex, ey);
    }
  }

  trap(g: Graphics, trap: Trap, time: number): void {
    const { x, y } = toScreen(trap.pos);
    const armed = trap.armTimer <= 0;
    const pulse = this.reduced ? 0.8 : 0.7 + 0.3 * Math.sin(time * 10);
    const tint = armed ? 0xff8b29 : 0xa8aeb8;
    const r = trap.triggerRadius;
    g.lineStyle(1.5, tint, armed ? pulse * 0.67 : 0.34).strokeEllipse(x, y, r * 2, r);
    g.fillStyle(0x271820, 0.94).fillEllipse(x, y + 1, 33, 17);
    g.lineStyle(2, 0xb8834c, 1).strokeEllipse(x, y - 1, 29, 14);
    for (let i = 0; i < 8; i++) {
      const a = i * TAU / 8;
      const u = Math.cos(a), v = Math.sin(a) / 2;
      const reach = armed ? 22 : 10;
      g.fillStyle(tint, 1).fillTriangle(x + u * reach, y + v * reach - 3,
        x + u * 13 - v * 7, y + v * 13 + u * 1.75, x + u * 13 + v * 7, y + v * 13 - u * 1.75);
    }
    g.fillStyle(tint, 1).fillEllipse(x, y - 3, 12, 7);
    if (armed) {
      this.light.glow(x, y - 3, 51, 32, tint, 0.77 * pulse);
      glint(g, x, y - 4, 6, WHITE, 1);
    }
  }
}
