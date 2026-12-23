import type * as Phaser from 'phaser';

// Procedural skill icons: a glowing glyph on a tinted, framed tile. Painted once per action and cached.

type Glyph = 'slash' | 'arc' | 'shield' | 'horn' | 'arrow' | 'arrows' | 'burst' | 'swirl' | 'star' | 'orb' | 'flake';

interface IconSpec {
  glyph: Glyph;
  color: string;
}

const ICONS: Record<string, IconSpec> = {
  warrior_strike: { glyph: 'slash', color: '#d8d2c4' },
  cleave: { glyph: 'arc', color: '#ffa04a' },
  shield_charge: { glyph: 'shield', color: '#d8d2c4' },
  battle_cry: { glyph: 'horn', color: '#ff6a3a' },
  ranger_bolt: { glyph: 'arrow', color: '#d8d2c4' },
  volley: { glyph: 'arrows', color: '#e8e2cf' },
  explosive_trap: { glyph: 'burst', color: '#ff7a2a' },
  roll: { glyph: 'swirl', color: '#8fe38a' },
  wand_bolt: { glyph: 'star', color: '#c4a0ff' },
  fireball: { glyph: 'orb', color: '#ff7a2a' },
  frost_nova: { glyph: 'flake', color: '#8fd3ff' },
  teleport: { glyph: 'swirl', color: '#b58cff' },
};

export const ICON_SIZE = 64;

export function skillIcon(scene: Phaser.Scene, actionId: string): string {
  const key = `icon:${actionId}`;
  if (scene.textures.exists(key)) return key;
  const spec = ICONS[actionId] ?? { glyph: 'star', color: '#d9a94a' };
  const s = ICON_SIZE;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = s;
  const ctx = canvas.getContext('2d')!;

  ctx.save();
  ctx.translate(s / 2, s / 2);
  ctx.strokeStyle = spec.color;
  ctx.fillStyle = spec.color;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowColor = spec.color;
  ctx.shadowBlur = 3;
  drawGlyph(ctx, spec.glyph);
  ctx.restore();

  scene.textures.addCanvas(key, canvas);
  return key;
}

function drawGlyph(ctx: CanvasRenderingContext2D, glyph: Glyph): void {
  const line = (x1: number, y1: number, x2: number, y2: number): void => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };
  const arrow = (x: number, y: number, angle: number, len: number): void => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    line(-len / 2, 0, len / 2, 0);
    ctx.beginPath();
    ctx.moveTo(len / 2 - 8, -6);
    ctx.lineTo(len / 2, 0);
    ctx.lineTo(len / 2 - 8, 6);
    ctx.stroke();
    ctx.restore();
  };
  switch (glyph) {
    case 'slash':
    case 'arc':
    case 'shield':
    case 'horn':
      drawSteel(ctx, glyph);
      break;
    case 'arrow':
      arrow(0, 0, -Math.PI / 4, 40);
      break;
    case 'arrows':
      for (const a of [-0.45, 0, 0.45]) arrow(Math.sin(a) * 6, 0, -Math.PI / 2 + a, 34);
      break;
    case 'burst':
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        line(Math.cos(a) * 7, Math.sin(a) * 7, Math.cos(a) * (i % 2 ? 14 : 20), Math.sin(a) * (i % 2 ? 14 : 20));
      }
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'swirl':
      ctx.beginPath();
      for (let t = 0; t < Math.PI * 3.2; t += 0.15) {
        const r = 3 + t * 2.2;
        const x = Math.cos(t) * r;
        const y = Math.sin(t) * r;
        if (t === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      break;
    case 'star':
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 7 : 18;
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      break;
    case 'orb': {
      ctx.beginPath();
      ctx.moveTo(-20, 16);
      ctx.quadraticCurveTo(-4, 8, 2, -2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(6, -6, 11, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'flake':
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const x = Math.cos(a) * 20;
        const y = Math.sin(a) * 20;
        line(0, 0, x, y);
        ctx.lineWidth = 3;
        line(x * 0.6, y * 0.6, x * 0.6 + Math.cos(a + 0.8) * 6, y * 0.6 + Math.sin(a + 0.8) * 6);
        line(x * 0.6, y * 0.6, x * 0.6 + Math.cos(a - 0.8) * 6, y * 0.6 + Math.sin(a - 0.8) * 6);
        ctx.lineWidth = 5;
      }
      break;
  }
}

function drawSteel(c: CanvasRenderingContext2D, glyph: 'slash' | 'arc' | 'shield' | 'horn'): void {
  const light = '#f5f2e4', mid = '#a8bec7', shade = '#567188';
  c.shadowBlur = 0;
  c.scale(1.16, 1.16);
  const paint = (d: string, color: string): void => {
    c.fillStyle = color;
    c.fill(new Path2D(d));
  };
  switch (glyph) {
    case 'slash':
      c.rotate(0.73);
      paint('M0 -25L6 -14L4 9H-4L-6 -14Z', light);
      paint('M0 -23L5 -14L3 8H0Z', mid);
      paint('M0 -14L1 7H-1Z', shade);
      paint('M-2 10H2V22H-2Z', '#ae6335');
      paint('M-12 5L-3 8L0 5L3 8L12 5L10 11H-10ZM0 18L4 21L0 25L-4 21Z', '#efbb6c');
      break;
    case 'arc':
      paint('M-19 14Q-6 -13 19 -12Q-6 -21 -19 14M-19 8Q-10 -15 10 -17Q-15 -16 -19 8', mid);
      paint('M-17 19Q-4 -4 20 -9Q-1 -11 -17 19ZM-12 -8L-8 -20L-7 -9L3 -5L-7 -5L-10 3L-11 -5L-18 -6Z', light);
      break;
    case 'shield':
      paint('M-22 -8L-5 -10V-6ZM-25 0L-6 -3V1ZM-20 6L-7 4V8Z', mid);
      paint('M-12 -12L3 -18L18 -12Q18 10 3 19Q-12 10 -12 -12Z', light);
      paint('M-9 -10L3 -14L15 -10Q15 7 3 15Q-9 7 -9 -10Z', shade);
      paint('M3 -14L15 -10Q15 7 3 15Z', mid);
      paint('M3 -17L5 -3L11 0L5 2L3 17L1 2L-5 0L1 -3Z', light);
      break;
    case 'horn':
      paint('M-21 -5Q-9 3 3 -15L20 4Q-3 23 -21 -5Z', mid);
      paint('M-20 -4Q-2 11 11 -7L18 4Q-4 19 -20 -4Z', shade);
      paint('M-21 -9L-16 -6L-19 0L-24 -4ZM-9 -2L-5 -3L-2 11L-6 10Z', light);
      c.beginPath();
      c.ellipse(11, -6, 7, 15, -0.65, 0, 2 * Math.PI);
      c.fillStyle = '#162631';
      c.fill();
      c.strokeStyle = light;
      c.lineWidth = 2;
      c.stroke();
  }
}
