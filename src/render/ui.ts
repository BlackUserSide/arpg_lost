import * as Phaser from 'phaser';
import { getApp } from './app';
import { phoneLayout } from '../data/controls';
import { t } from '../i18n';
import { BODY_FONT, HEADING_FONT } from './fonts';

// UI kit: design tokens (docs/design/ui-style.md) and procedurally drawn components.
// Frames are painted once per size/variant onto a canvas texture and reused.

export const UI = {
  bg: 0x120e0e,
  gold: 0xdfad62,
  goldText: '#dfad62',
  goldBrightText: '#ffe4a4',
  ember: 0xff7a2a,
  text: '#fff1d8',
  muted: '#d4bfac',
  danger: '#e06c6c',
  headingFont: HEADING_FONT,
  bodyFont: BODY_FONT,
  size: { display: 44, title: 28, heading: 20, body: 16, small: 14 },
  rarity: { normal: '#c9c4b8', magic: '#7aa2ff', rare: '#ffe4a4', unique: '#e07a2e', legendary: '#ff5fd2' },
} as const;

/**
 * Layout density (docs/design/ui-style.md, "Щільність"): how much chrome a screen can afford.
 * - `phone`: the screen's short side is at most PHONE_MAX_SHORT_SIDE (landscape phones, 320..450 px high, browser
 *   toolbars included). Smallest frames and gaps, text at the style guide minimum, touch targets kept >= TOUCH_MIN.
 * - `compact`: small tablets and small windows (each screen keeps its own threshold for it).
 * - `wide`: desktop.
 */
export type Density = 'phone' | 'compact' | 'wide';

/**
 * Screens whose shorter side is at most this (CSS px) use the phone density: the same threshold as the phone device
 * check (data/controls phoneLayout.maxShortSide), applied to the canvas size, not the device.
 */
export const PHONE_MAX_SHORT_SIDE = phoneLayout.maxShortSide;
/** Smallest touch target (CSS px): buttons drawn smaller still take presses over at least this square. */
export const TOUCH_MIN = 40;

/** Sizes every screen takes from one place, so a density change is one edit (px). */
export interface UiMetrics {
  readonly density: Density;
  /** phone density. */
  readonly phone: boolean;
  /** phone or compact density. */
  readonly compact: boolean;
  /** Screen edge margin and the gap between panels. */
  readonly margin: number;
  readonly gap: number;
  /** Screen title (heading font) and the top bar it sits in. */
  readonly screenTitle: number;
  readonly headerH: number;
  /** Buttons in the top bar (Back, Talents, ...): height and the usual width. */
  readonly headerButtonH: number;
  readonly headerButtonW: number;
  /** A panel's own heading (heading font) and the strip it takes at the panel's top. */
  readonly panelTitle: number;
  readonly panelHeaderH: number;
  /** Inner padding of panels and tooltips. */
  readonly pad: number;
  /** Action buttons (Equip, Take, ...) and square icon buttons (close cross, zoom). */
  readonly buttonH: number;
  readonly iconButton: number;
  /** Text: item / node names, body text, secondary text (never below UI.size.small on a phone). */
  readonly heading: number;
  readonly body: number;
  readonly small: number;
}

const METRICS: Readonly<Record<Density, UiMetrics>> = {
  phone: {
    density: 'phone', phone: true, compact: true,
    margin: 8, gap: 6, screenTitle: 20, headerH: 38, headerButtonH: 32, headerButtonW: 96,
    panelTitle: 16, panelHeaderH: 26, pad: 10, buttonH: 36, iconButton: 32,
    heading: 16, body: UI.size.small, small: UI.size.small,
  },
  compact: {
    density: 'compact', phone: false, compact: true,
    margin: 10, gap: 8, screenTitle: 24, headerH: 44, headerButtonH: 34, headerButtonW: 110,
    panelTitle: 18, panelHeaderH: 30, pad: 14, buttonH: 40, iconButton: 34,
    heading: UI.size.heading - 2, body: UI.size.body, small: UI.size.small,
  },
  wide: {
    density: 'wide', phone: false, compact: false,
    margin: 24, gap: 16, screenTitle: 34, headerH: 64, headerButtonH: 42, headerButtonW: 110,
    panelTitle: 22, panelHeaderH: 40, pad: 16, buttonH: 44, iconButton: 40,
    heading: UI.size.heading, body: UI.size.body, small: UI.size.small,
  },
};

/** The density for a screen size; `compact`: the calling screen's own small-screen rule (default: narrow or short). */
export function densityOf(width: number, height: number, compact = width < 820 || height < 520): Density {
  if (Math.min(width, height) <= PHONE_MAX_SHORT_SIDE) return 'phone';
  return compact ? 'compact' : 'wide';
}

/** Layout sizes for a screen size (see densityOf). */
export function uiMetrics(width: number, height: number, compact?: boolean): UiMetrics {
  return METRICS[densityOf(width, height, compact)];
}

export type FrameVariant =
  | 'panel'
  | 'card'
  | 'cardHover'
  | 'cardSelected'
  | 'primary'
  | 'primaryHover'
  | 'secondary'
  | 'secondaryHover'
  | 'danger'
  | 'dangerHover';

interface FrameLook {
  top: string;
  bottom: string;
  border: [string, string];
  glow?: string;
  ornaments: boolean;
}

const LOOKS: Record<FrameVariant, FrameLook> = {
  panel: { top: '#392722', bottom: '#120e0e', border: ['#dfad62', '#764429'], ornaments: true },
  card: { top: '#30201d', bottom: '#160f0e', border: ['#b68955', '#604025'], ornaments: false },
  cardHover: { top: '#483024', bottom: '#211513', border: ['#ffe4a4', '#946032'], ornaments: false },
  cardSelected: { top: '#563322', bottom: '#2c1810', border: ['#ffe4a4', '#c47b39'], ornaments: true },
  primary: { top: '#ac4626', bottom: '#581b10', border: ['#ffe4a4', '#ad6227'], ornaments: false },
  primaryHover: { top: '#ce622b', bottom: '#802919', border: ['#fff3c6', '#e59c41'], ornaments: false },
  secondary: { top: '#362420', bottom: '#140f0e', border: ['#dfad72', '#75432a'], ornaments: false },
  secondaryHover: { top: '#553523', bottom: '#261612', border: ['#ffe4a4', '#aa713d'], ornaments: false },
  danger: { top: '#4a1616', bottom: '#220909', border: ['#c0504a', '#5a1a16'], ornaments: false },
  dangerHover: { top: '#6a2020', bottom: '#2e0c0c', border: ['#ff7a6a', '#7a2420'], glow: 'rgba(255,60,40,0.45)', ornaments: false },
};

const FRAME_PAD = 14;

function chamferPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: number): void {
  ctx.beginPath();
  ctx.moveTo(x + c, y);
  ctx.lineTo(x + w - c, y);
  ctx.lineTo(x + w, y + c);
  ctx.lineTo(x + w, y + h - c);
  ctx.lineTo(x + w - c, y + h);
  ctx.lineTo(x + c, y + h);
  ctx.lineTo(x, y + h - c);
  ctx.lineTo(x, y + c);
  ctx.closePath();
}

/** Returns a texture key for a frame of this size and look (cached). */
export function frameTexture(scene: Phaser.Scene, width: number, height: number, variant: FrameVariant): string {
  const w = Math.max(8, Math.round(width));
  const h = Math.max(8, Math.round(height));
  const key = `frame:${variant}:${w}x${h}`;
  if (scene.textures.exists(key)) return key;

  const look = LOOKS[variant];
  const canvas = document.createElement('canvas');
  canvas.width = w + FRAME_PAD * 2;
  canvas.height = h + FRAME_PAD * 2;
  const ctx = canvas.getContext('2d')!;
  const x = FRAME_PAD;
  const y = FRAME_PAD;
  const c = Math.min(12, h / 4, w / 4);

  // Drop shadow or glow, using the outer dark rim as the casting shape.
  ctx.save();
  ctx.shadowColor = look.glow ?? 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = look.glow ? 14 : 8;
  ctx.shadowOffsetY = look.glow ? 0 : 3;
  chamferPath(ctx, x, y, w, h, c);
  ctx.fillStyle = '#060507';
  ctx.fill();
  ctx.restore();

  // Body: vertical gradient + faint stone speckle.
  const body = ctx.createLinearGradient(0, y, 0, y + h);
  body.addColorStop(0, look.top);
  body.addColorStop(1, look.bottom);
  chamferPath(ctx, x + 2, y + 2, w - 4, h - 4, c - 1);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.save();
  ctx.clip();
  // 32-bit LCG via Math.imul: plain float multiplication loses precision and degenerates.
  let seed = (Math.imul(w, 73856093) ^ Math.imul(h, 19349663)) | 0;
  const rand = (): number => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
  for (let i = 0; i < (w * h) / 40; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.12)';
    ctx.fillRect(x + rand() * w, y + rand() * h, 1 + rand() * 2, 1);
  }
  // Soft top sheen.
  const sheen = ctx.createLinearGradient(0, y, 0, y + Math.min(h, 40));
  sheen.addColorStop(0, 'rgba(255,230,180,0.10)');
  sheen.addColorStop(1, 'rgba(255,230,180,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(x, y, w, Math.min(h, 40));
  ctx.restore();

  // Metallic rim: bright top, dark bottom; dark inner line for depth.
  const rim = ctx.createLinearGradient(0, y, 0, y + h);
  rim.addColorStop(0, look.border[0]);
  rim.addColorStop(0.42, look.border[1]);
  rim.addColorStop(0.78, '#47281c');
  rim.addColorStop(1, look.border[0]);
  chamferPath(ctx, x + 1, y + 1, w - 2, h - 2, c);
  ctx.lineWidth = 2;
  ctx.strokeStyle = rim;
  ctx.stroke();
  chamferPath(ctx, x + 4, y + 4, w - 8, h - 8, Math.max(1, c - 2));
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(244,187,110,0.24)';
  ctx.stroke();

  if (look.ornaments && w > 60 && h > 30) {
    const d = 4;
    ctx.fillStyle = look.border[0];
    for (const [ox, oy] of [
      [x + w / 2, y + 1],
      [x + w / 2, y + h - 1],
    ] as const) {
      ctx.beginPath();
      ctx.moveTo(ox, oy - d);
      ctx.lineTo(ox + d, oy);
      ctx.lineTo(ox, oy + d);
      ctx.lineTo(ox - d, oy);
      ctx.closePath();
      ctx.fill();
    }
  }

  scene.textures.addCanvas(key, canvas);
  return key;
}

export function makeFrame(scene: Phaser.Scene, x: number, y: number, w: number, h: number, variant: FrameVariant): Phaser.GameObjects.Image {
  return scene.add.image(x, y, frameTexture(scene, w, h, variant));
}

export function heading(scene: Phaser.Scene, x: number, y: number, text: string, size: number = UI.size.title): Phaser.GameObjects.Text {
  const t = scene.add.text(x, y, text, {
    fontFamily: UI.headingFont,
    fontStyle: 'bold',
    fontSize: `${size}px`,
    color: UI.goldBrightText,
    stroke: '#140d0b',
    strokeThickness: Math.max(2, Math.round(size / 20)),
  });
  t.setShadow(0, 0, 'rgba(0,0,0,0.55)', Math.round(size / 8), false, true);
  const gradient = t.context.createLinearGradient(0, 0, 0, t.height);
  gradient.addColorStop(0.15, '#fff9e9');
  gradient.addColorStop(0.55, '#ffe8bd');
  gradient.addColorStop(1, '#c79155');
  t.setFill(gradient);
  return t;
}

export function label(scene: Phaser.Scene, x: number, y: number, text: string, size: number = UI.size.body, color: string = UI.text, bold = false): Phaser.GameObjects.Text {
  return scene.add.text(x, y, text, { fontFamily: UI.bodyFont, fontStyle: bold ? 'bold' : 'normal', fontSize: `${size}px`, color });
}

export type ButtonStyle = 'primary' | 'secondary' | 'danger' | 'link';

/** Horizontal room a button keeps around its caption. */
const BUTTON_TEXT_PAD = 16;
/** Never shrink captions below this (phone readability) or below this share of their size. */
const MIN_FIT_SIZE = 10;
const MIN_FIT_SCALE = 0.6;

/**
 * Makes a one-line text fit `maxW`: shrinks the font (translations run up to ~30% longer than the Ukrainian / English
 * layout was made for), and as a last resort wraps to two centred lines if `maxH` has room for them.
 */
export function fitText(text: Phaser.GameObjects.Text, maxW: number, maxH = Number.POSITIVE_INFINITY): Phaser.GameObjects.Text {
  if (text.width <= maxW || maxW <= 0) return text;
  const start = parseFloat(String(text.style.fontSize)) || UI.size.body;
  const min = Math.max(MIN_FIT_SIZE, Math.floor(start * MIN_FIT_SCALE));
  // Width grows about linearly with the size: one estimate, then step down for rounding and stroke.
  let size = Math.max(min, Math.floor((start * maxW) / text.width));
  text.setFontSize(size);
  while (text.width > maxW && size > min) text.setFontSize(--size);
  if (text.width > maxW && maxH >= text.height * 2) text.setWordWrapWidth(maxW).setAlign('center');
  return text;
}

/**
 * Fires onClick only for a press that started on this object. A bare pointer-up (e.g. a menu
 * appearing under a resting cursor right after an attack click) must not activate it.
 */
function onPress(target: Phaser.GameObjects.GameObject, onClick: () => void): void {
  let pressed = false;
  target
    .on('pointerdown', () => (pressed = true))
    .on('pointerout', () => (pressed = false))
    .on('pointerup', () => {
      if (!pressed) return;
      pressed = false;
      getApp(target.scene).audio.play('click');
      onClick();
    });
}

/** The frame's own rectangle, grown to at least TOUCH_MIN on each side (small phone buttons stay easy to hit). */
const frameHitArea = (w: number, h: number): Phaser.Types.Input.InputConfiguration => {
  const hw = Math.max(w, TOUCH_MIN);
  const hh = Math.max(h, TOUCH_MIN);
  return {
    useHandCursor: true,
    hitArea: new Phaser.Geom.Rectangle(FRAME_PAD - (hw - w) / 2, FRAME_PAD - (hh - h) / 2, hw, hh),
    hitAreaCallback: Phaser.Geom.Rectangle.Contains,
  };
};

export function makeButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  text: string,
  onClick: () => void,
  style: ButtonStyle = 'secondary',
): Phaser.GameObjects.Container {
  if (style === 'link') {
    const t = label(scene, 0, 0, text, UI.size.small, UI.goldText).setOrigin(0.5);
    const hit = scene.add.rectangle(0, 0, Math.max(w, t.width + 6, TOUCH_MIN), Math.max(h, TOUCH_MIN), 0x000000, 0.001);
    const link = scene.add.container(x, y, [hit, t]);
    hit.setInteractive({ useHandCursor: true })
      .on('pointerover', () => t.setColor(UI.goldBrightText))
      .on('pointerout', () => t.setColor(UI.goldText));
    onPress(hit, onClick);
    return link;
  }
  const normal = frameTexture(scene, w, h, style);
  const hover = frameTexture(scene, w, h, `${style}Hover`);
  const bg = scene.add.image(0, 0, normal);
  // Captions scale with the button, but never below the style guide minimum (small phone buttons).
  const size = Math.round(Math.min(Math.max(h * 0.42, UI.size.small), UI.size.heading + 4));
  const t = scene.add
    .text(0, 0, text, {
      fontFamily: UI.bodyFont,
      fontStyle: 'bold',
      fontSize: `${size}px`,
      color: UI.text,
      stroke: '#120a04',
      strokeThickness: style === 'primary' ? 3 : 0,
    })
    .setOrigin(0.5);
  fitText(t, w - BUTTON_TEXT_PAD, h - 6);
  const button = scene.add.container(x, y, [bg, t]);
  const tweenTo = (scale: number): void => {
    scene.tweens.add({ targets: button, scale, duration: 120, ease: 'Quad.easeOut' });
  };
  bg.setInteractive(frameHitArea(w, h))
    .on('pointerover', () => {
      bg.setTexture(hover);
      tweenTo(1.04);
    })
    .on('pointerout', () => {
      bg.setTexture(normal);
      tweenTo(1);
    })
    .on('pointerdown', () => tweenTo(0.96))
    .on('pointerup', () => tweenTo(1.04));
  onPress(bg, onClick);
  return button;
}

/** Clickable card frame that swaps looks on hover/selection. */
export function makeCard(scene: Phaser.Scene, x: number, y: number, w: number, h: number, selected: boolean, onClick: () => void): Phaser.GameObjects.Image {
  const normal = frameTexture(scene, w, h, selected ? 'cardSelected' : 'card');
  const hover = frameTexture(scene, w, h, selected ? 'cardSelected' : 'cardHover');
  const card = scene.add.image(x, y, normal);
  card
    .setInteractive(frameHitArea(w, h))
    .on('pointerover', () => card.setTexture(hover))
    .on('pointerout', () => card.setTexture(normal));
  onPress(card, onClick);
  return card;
}

/**
 * Modal confirmation above everything (`depth`: above overlays that sit higher than menus). Pinned to the screen, so it
 * also works over a scrolled game camera.
 */
export function confirmDialog(scene: Phaser.Scene, message: string, confirmLabel: string, onConfirm: () => void, cancelLabel = t('common.cancel'), depth = 1000): void {
  const { width, height } = scene.scale;
  const m = uiMetrics(width, height);
  const shade = scene.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.7).setInteractive();
  const w = Math.min(440, width - 32);
  const text = label(scene, width / 2, 0, message, m.phone ? UI.size.body : UI.size.body + 2).setOrigin(0.5).setWordWrapWidth(w - 48).setAlign('center');
  // The panel grows with the message (longer translations wrap to more lines).
  const buttonH = m.phone ? 40 : 46;
  const textTop = m.phone ? 16 : 24;
  const panelH = Math.min(height - 16, Math.max(m.phone ? 120 : 180, text.height + textTop + buttonH + (m.phone ? 40 : 62)));
  const top = height / 2 - panelH / 2;
  text.setY(top + textTop + text.height / 2);
  const panel = makeFrame(scene, width / 2, height / 2, w, panelH, 'panel');
  const parts: Phaser.GameObjects.GameObject[] = [];
  const close = (): void => parts.forEach((p) => p.destroy());
  const buttonY = top + panelH - buttonH / 2 - (m.phone ? 14 : 23);
  const buttonW = Math.min(150, (w - 48) / 2);
  const yes = makeButton(scene, width / 2 - buttonW / 2 - 15, buttonY, buttonW, buttonH, confirmLabel, () => {
    close();
    onConfirm();
  }, 'danger');
  const no = makeButton(scene, width / 2 + buttonW / 2 + 15, buttonY, buttonW, buttonH, cancelLabel, close);
  parts.push(shade, panel, text, yes, no);
  // Keep the confirmation above the rebuilt menu and block taps across the entire new viewport.
  const relayout = (): void => {
    close();
    confirmDialog(scene, message, confirmLabel, onConfirm, cancelLabel, depth);
  };
  scene.scale.once('resize', relayout);
  shade.once('destroy', () => scene.scale.off('resize', relayout));
  // The message is created before the panel (its height sizes the panel): lift it and the buttons above the panel.
  for (const p of [shade, panel]) pinToScreen(p, depth);
  for (const p of [text, yes, no]) pinToScreen(p, depth + 1);
  for (const p of [panel, text, yes, no]) p.setAlpha(0);
  scene.tweens.add({ targets: [panel, text, yes, no], alpha: 1, duration: 160 });
}

/** Short non-blocking notice near the top of the screen: fades in, stays a moment, fades out and is destroyed. */
export function showToast(scene: Phaser.Scene, message: string, y = 56, depth = 900): void {
  const { width } = scene.scale;
  const maxW = Math.min(460, width - 32);
  const text = label(scene, 0, 0, message, UI.size.small, UI.goldBrightText, true).setOrigin(0.5).setWordWrapWidth(maxW - 32).setAlign('center');
  const w = Math.min(maxW, text.width + 40);
  const h = text.height + 22;
  const toast = scene.add.container(width / 2, y + h / 2, [makeFrame(scene, 0, 0, w, h, 'panel'), text]);
  pinToScreen(toast, depth);
  const recentre = (): void => void toast.setX(scene.scale.width / 2);
  scene.scale.on('resize', recentre);
  toast.once('destroy', () => scene.scale.off('resize', recentre));
  toast.setAlpha(0);
  scene.tweens.add({ targets: toast, alpha: 1, duration: 200, ease: 'Quad.easeOut' });
  scene.tweens.add({ targets: toast, alpha: 0, delay: 2600, duration: 250, onComplete: () => toast.destroy() });
}

/** Framed avatar from a loaded texture, or an initial letter. */
export function makeAvatar(scene: Phaser.Scene, x: number, y: number, size: number, textureKey: string | undefined, name: string): Phaser.GameObjects.Container {
  const frame = makeFrame(scene, 0, 0, size + 8, size + 8, 'card');
  const parts: Phaser.GameObjects.GameObject[] = [frame];
  if (textureKey && scene.textures.exists(textureKey)) parts.push(scene.add.image(0, 0, textureKey).setDisplaySize(size, size));
  else parts.push(heading(scene, 0, 1, (name[0] ?? '?').toUpperCase(), Math.round(size * 0.6)).setOrigin(0.5));
  return scene.add.container(x, y, parts);
}

/** Standard screen entrance. */
export function fadeIn(scene: Phaser.Scene): void {
  scene.cameras.main.fadeIn(250, 10, 9, 12);
}

/**
 * Pins an object to the screen (scroll factor 0), including container children: Phaser hit-tests
 * children with their own scroll factor, so a pinned container with world-space children would draw
 * correctly but miss clicks whenever the camera has scrolled.
 */
export function pinToScreen<T extends Phaser.GameObjects.GameObject>(obj: T, depth?: number): T {
  const pin = (o: Phaser.GameObjects.GameObject): void => {
    (o as unknown as Phaser.GameObjects.Components.ScrollFactor).setScrollFactor?.(0);
    if (o instanceof Phaser.GameObjects.Container) o.list.forEach(pin);
  };
  pin(obj);
  if (depth !== undefined) (obj as unknown as Phaser.GameObjects.Components.Depth).setDepth(depth);
  return obj;
}

/** Procedural icons for square icon buttons (gold line art like the full screen toggle). */
export type IconName = 'pause' | 'talents';

const ICON_GOLD = 0xffe4a4;
const ICON_GOLD_HOVER = 0xfff0c0;

/** Draws `icon` centred at (0, 0) into `g`, sized for a `size` px button. */
export function drawIcon(g: Phaser.GameObjects.Graphics, icon: IconName, size: number, color: number = ICON_GOLD): void {
  g.clear();
  const s = size * 0.3;
  if (icon === 'pause') {
    // Two upright bars.
    const w = Math.max(3, size * 0.12);
    g.fillStyle(color, 1);
    g.fillRect(-s * 0.55 - w / 2, -s, w, s * 2);
    g.fillRect(s * 0.55 - w / 2, -s, w, s * 2);
    return;
  }
  // Talents: a small passive tree, a root node joined to two branches and a crowning notable.
  const r = Math.max(2.5, size * 0.07);
  const nodes = [
    { x: 0, y: s * 0.95 },
    { x: -s * 0.8, y: s * 0.05 },
    { x: s * 0.8, y: s * 0.05 },
    { x: 0, y: -s * 0.85 },
  ] as const;
  g.lineStyle(Math.max(1.5, size * 0.05), color, 0.85);
  for (const [a, b] of [[0, 1], [0, 2], [1, 3], [2, 3]] as const) g.lineBetween(nodes[a].x, nodes[a].y, nodes[b].x, nodes[b].y);
  g.fillStyle(color, 1);
  for (let i = 0; i < 3; i++) g.fillCircle(nodes[i]!.x, nodes[i]!.y, r);
  // The notable on top as a diamond.
  const top = nodes[3];
  const d = r * 1.7;
  g.fillTriangle(top.x, top.y - d, top.x + d, top.y, top.x - d, top.y).fillTriangle(top.x, top.y + d, top.x + d, top.y, top.x - d, top.y);
}

/** Square secondary button with a procedural icon instead of a caption (hit area at least TOUCH_MIN). */
export function makeIconButton(scene: Phaser.Scene, x: number, y: number, size: number, icon: IconName, onClick: () => void): Phaser.GameObjects.Container {
  const button = makeButton(scene, x, y, size, size, '', onClick);
  const g = scene.add.graphics();
  button.add(g);
  const bg = button.list[0] as Phaser.GameObjects.Image;
  drawIcon(g, icon, size);
  bg.on('pointerover', () => drawIcon(g, icon, size, ICON_GOLD_HOVER)).on('pointerout', () => drawIcon(g, icon, size));
  return button;
}

/** Round bronze settings for combat actions. Same padding as rectangular frames for input. */
export function actionFrameTexture(scene: Phaser.Scene, size: number, variant: 'secondary' | 'secondaryHover' | 'danger' = 'secondary'): string {
  const key = `action:${variant}:${size}`;
  if (scene.textures.exists(key)) return key;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size + 2 * FRAME_PAD;
  const ctx = canvas.getContext('2d')!;
  const r = size / 2;
  const look = LOOKS[variant];
  ctx.translate(r + FRAME_PAD, r + FRAME_PAD);
  const rim = ctx.createLinearGradient(0, -r, 0, r);
  rim.addColorStop(0, look.border[0]);
  rim.addColorStop(0.45, look.border[1]);
  rim.addColorStop(0.8, '#3c2014');
  rim.addColorStop(1, look.border[0]);
  const body = ctx.createRadialGradient(0, -r / 3, 0, 0, 0, r);
  body.addColorStop(0, look.top);
  body.addColorStop(1, look.bottom);
  ctx.shadowColor = '#000';
  ctx.shadowBlur = 6;
  ctx.beginPath();
  ctx.arc(0, 0, r - 1, 0, Math.PI * 2);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 3;
  ctx.strokeStyle = rim;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r - 4, 0, Math.PI * 2);
  ctx.lineWidth = 1;
  ctx.strokeStyle = look.border[1];
  ctx.stroke();
  scene.textures.addCanvas(key, canvas);
  return key;
}
