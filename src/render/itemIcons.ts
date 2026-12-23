import type * as Phaser from 'phaser';
import type { BaseDef, Rarity } from '../core/items/types';
import { UI } from './ui';

// Procedural item icons: a metal-toned glyph per item type on a tile tinted by rarity. Cached per base+rarity.
// Uniques and legendaries get a framed tile in their rarity colour; legendaries also a pulsing glow (legendaryGlow).

export const ITEM_ICON_SIZE = 64;

type Glyph = 'sword' | 'crossbow' | 'wand' | 'helmet' | 'armour' | 'gloves' | 'boots' | 'ring' | 'amulet';

function glyphOf(base: BaseDef): Glyph {
  if (base.weapon) return base.weapon.type;
  return base.slot as Glyph;
}

/** Accent colour by defence type, so armour / ES / hybrid read differently at a glance. */
function accentOf(base: BaseDef): string {
  if (base.weapon?.type === 'wand') return '#b58cff';
  if (base.armour && base.energyShield) return '#d9b26a';
  if (base.energyShield) return '#8fd3ff';
  if (base.slot === 'ring' || base.slot === 'amulet') return '#f3d58a';
  return '#c9c2b4';
}

export function itemIcon(scene: Phaser.Scene, base: BaseDef, rarity: Rarity, preview = false): string {
  const key = `item:${base.id}:${rarity}:${preview}`;
  if (scene.textures.exists(key)) return key;
  const s = preview ? ITEM_ICON_SIZE * 3 : ITEM_ICON_SIZE;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = s;
  const ctx = canvas.getContext('2d')!;
  const tint = UI.rarity[rarity];
  const bg = ctx.createRadialGradient(s / 2, s * 0.45, 4, s / 2, s / 2, s * 0.72);
  bg.addColorStop(0, withAlpha(tint, rarity === 'normal' ? 0.12 : 0.32));
  bg.addColorStop(1, 'rgba(9,18,23,0)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, s, s);

  ctx.save();
  ctx.translate(s / 2, s / 2);
  ctx.scale(s / ITEM_ICON_SIZE, s / ITEM_ICON_SIZE);
  const accent = accentOf(base);
  ctx.strokeStyle = accent;
  ctx.fillStyle = accent;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(0,0,0,0.9)';
  ctx.shadowBlur = 2;
  drawGlyph(ctx, glyphOf(base));
  ctx.restore();
  if (!preview && (rarity === 'unique' || rarity === 'legendary')) drawUniqueFrame(ctx, s, tint);

  scene.textures.addCanvas(key, canvas);
  return key;
}

/** Double border with corner notches in the rarity colour: a unique reads apart from a rare at a glance. */
function drawUniqueFrame(ctx: CanvasRenderingContext2D, s: number, tint: string): void {
  ctx.save();
  ctx.strokeStyle = tint;
  ctx.shadowColor = tint;
  ctx.shadowBlur = 6;
  ctx.lineWidth = 3;
  ctx.strokeRect(2.5, 2.5, s - 5, s - 5);
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 1;
  ctx.strokeRect(7.5, 7.5, s - 15, s - 15);
  ctx.globalAlpha = 1;
  ctx.fillStyle = tint;
  const c = 9;
  for (const [x, y, dx, dy] of [[0, 0, 1, 1], [s, 0, -1, 1], [0, s, 1, -1], [s, s, -1, -1]] as const) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + c * dx, y);
    ctx.lineTo(x, y + c * dy);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** Soft ring texture (rarity colour) drawn round a legendary's icon; pulsed by legendaryGlow. */
function glowTexture(scene: Phaser.Scene, tint: string): string {
  const key = `item:glow:${tint}`;
  if (scene.textures.exists(key)) return key;
  const s = ITEM_ICON_SIZE + GLOW_PAD * 2;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = s;
  const ctx = canvas.getContext('2d')!;
  ctx.strokeStyle = tint;
  ctx.shadowColor = tint;
  ctx.lineWidth = 4;
  for (const blur of [16, 8]) {
    ctx.shadowBlur = blur;
    ctx.strokeRect(GLOW_PAD, GLOW_PAD, ITEM_ICON_SIZE, ITEM_ICON_SIZE);
  }
  scene.textures.addCanvas(key, canvas);
  return key;
}

const GLOW_PAD = 14;
const GLOW_PULSE_MS = 900;

/**
 * A pulsing glow border round a legendary's icon of display size `size` at (x, y). The caller adds it to its
 * container (under or over the icon); the tween dies with the object.
 */
export function legendaryGlow(scene: Phaser.Scene, x: number, y: number, size: number): Phaser.GameObjects.Image {
  const scale = size / ITEM_ICON_SIZE;
  const glow = scene.add.image(x, y, glowTexture(scene, UI.rarity.legendary)).setScale(scale).setBlendMode('ADD').setAlpha(0.35);
  const tween = scene.tweens.add({ targets: glow, alpha: 1, scale: scale * 1.04, duration: GLOW_PULSE_MS, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  glow.once('destroy', () => tween.remove());
  return glow;
}

/** Reuse the item silhouettes for empty sockets, without the rarity wash. */
export function slotIcon(scene: Phaser.Scene, glyph: Glyph): string {
  const key = 'socket:' + glyph;
  if (scene.textures.exists(key)) return key;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = ITEM_ICON_SIZE;
  const ctx = canvas.getContext('2d')!;
  ctx.translate(32, 32);
  ctx.fillStyle = '#edc68b';
  drawGlyph(ctx, glyph);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = '#cd9e67';
  ctx.resetTransform();
  ctx.fillRect(0, 0, ITEM_ICON_SIZE, ITEM_ICON_SIZE);
  scene.textures.addCanvas(key, canvas);
  return key;
}

function drawGlyph(ctx: CanvasRenderingContext2D, glyph: Glyph): void {
  const metal = String(ctx.fillStyle);
  const dark = '#18262e', steel = '#637c89', edge = '#fff2cd', brass = '#d49b4d';
  const paint = (d: string, color: string, rim = false): void => {
    const shape = new Path2D(d);
    if (rim) {
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#050e15';
      ctx.stroke(shape);
    }
    ctx.fillStyle = color;
    ctx.fill(shape);
  };
  switch (glyph) {
    case 'sword':
      ctx.rotate(0.74);
      paint('M0 -31L6 -19V10H-6V-19Z', metal, true);
      paint('M0 -29L5 -18V8H0Z', steel);
      paint('M-6 -19L0 -31L-4 -17V6H-6Z', edge);
      paint('M-3 10H3V27H-3Z', '#99532d', true);
      paint('M-15 5L0 9L15 5L12 13H-12ZM0 22L5 27L0 31L-5 27Z', brass, true);
      paint('M-4 9L0 5L4 9L0 13Z', edge);
      break;
    case 'crossbow':
      ctx.rotate(0.55);
      paint('M-24 4L0 15L24 4L0 18Z', metal);
      paint('M-5 -12H5L3 25H-4Z', '#bd7642', true);
      paint('M-26 7Q-18 -22 0 -13Q18 -22 26 7Q12 -9 0 -5Q-12 -9 -26 7', steel, true);
      paint('M-6 -17L0 -27L6 -17H2V8H-2V-17Z', edge);
      paint('M-6 8H6V12H-6Z', brass);
      break;
    case 'wand':
      ctx.rotate(0.68);
      paint('M-4 -7H4L2 29H-2Z', brass, true);
      paint('M-14 -22L0 -7L14 -22L9 -6L0 0L-9 -6Z', edge, true);
      paint('M0 -30L9 -18L0 -9L-9 -18Z', metal, true);
      paint('M0 -30L-9 -18L0 -15Z', '#eedfff');
      break;
    case 'helmet':
      paint('M-20 15V-3Q-18 -23 0 -23Q20 -22 20 -3V15L6 23H-6Z', metal, true);
      paint('M0 -22Q20 -19 20 -1V15L6 23H0Z', steel);
      paint('M-18 -5L0 -1L18 -5L15 4L0 8L-15 4Z', dark);
      paint('M-4 -24H4L2 18H-2Z', brass);
      paint('M-14 7L-7 10V19L-14 15ZM14 7L7 10V19L14 15Z', dark);
      break;
    case 'armour':
      paint('M-23 -15L-9 -23Q0 -10 9 -23L23 -15L14 2L16 21L0 25L-16 21L-14 2Z', metal, true);
      paint('M0 -14L16 -21L12 3L14 20L0 24Z', steel);
      paint('M-26 -7L-21 -20L-9 -23L-15 -6L-22 -2ZM26 -7L21 -20L9 -23L15 -6L22 -2Z', metal, true);
      paint('M-14 1L0 9L14 1L13 8L0 14L-13 8ZM-15 14L0 19L15 14V19L0 24L-15 19Z', dark);
      paint('M0 -10L5 -3L0 5L-5 -3ZM-16 12L0 16L16 12V16L0 20L-16 16Z', brass);
      break;
    case 'gloves':
      ctx.rotate(0.35);
      paint('M-12 9L-24 -8L-19 -12L-12 -6V-21H-6V-10H-4V-25H2V-10H4V-22H10V-9H12V-17H18V0L11 10Z', metal, true);
      paint('M-12 0L1 -5L15 -1L11 9H-9Z', steel);
      paint('M-13 7H13L16 23H-16Z', metal, true);
      paint('M-15 15H15V20H-15Z', brass);
      break;
    case 'boots':
      ctx.rotate(-0.17);
      paint('M-17 -23H6L2 3L11 11L22 14V22H-16Z', steel, true);
      paint('M-16 -19H-3L-7 6L-15 12ZM3 7L11 11L6 17H-6Z', metal);
      paint('M-20 -24H9V-16H-20ZM-16 0L4 -5V1L-16 6ZM-17 17H23V22H-17Z', brass, true);
      break;
    case 'ring':
      ctx.beginPath();
      ctx.arc(0, 5, 15, 0, Math.PI * 2);
      ctx.lineWidth = 6;
      ctx.strokeStyle = brass;
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.strokeStyle = edge;
      ctx.stroke();
      paint('M0 -25L12 -14L0 -3L-12 -14Z', metal, true);
      paint('M0 -21L8 -14L0 -7L-8 -14Z', '#39b7a4');
      paint('M0 -21V-14H-8Z', edge);
      break;
    case 'amulet':
      paint('M-23 -23Q0 12 23 -23Q0 20 -23 -23', brass);
      paint('M0 -7L15 8L0 26L-15 8Z', metal, true);
      paint('M0 -2L10 8L0 21L-10 8Z', '#93394a');
      paint('M0 -2V9H-10Z', '#ff9885');
      break;
  }
}

function withAlpha(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}
