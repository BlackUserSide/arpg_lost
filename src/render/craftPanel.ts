import * as Phaser from 'phaser';
import { canCraft, CRAFT_OPS, craftCost, craftCount, ESSENCE_CURRENCY, type CraftCost, type CraftData, type CraftOp } from '../core/items/craft';
import { SALVAGE_CURRENCY } from '../core/items/inventory';
import type { Item } from '../core/items/types';
import type { Profile } from '../core/progression/profile';
import { t, upper } from '../i18n';
import { AFFIX_OPS, costParts, craftEffect, craftReason, CRAFT_OP_NAME, currencyAmount, currencyWord } from './craftText';
import { describeItem, LINE_TONE, rarityLabel } from './itemText';
import { TOUCH_MIN, label, makeButton, makeFrame, UI, uiMetrics } from './ui';

// Crafting tab of the inventory (docs/design/crafting.md): the chosen item with pickable affix lines, the wallet and
// the five operations with cost and, when unavailable, the reason. Core decides availability and cost (canCraft,
// craftCost); this only lays them out. Wide areas get two columns (item | operations), narrow ones stack them.

/** Currency glyphs and their colours (visual only). */
export const CURRENCY_LOOK: Readonly<Record<string, { glyph: string; color: string }>> = {
  [SALVAGE_CURRENCY]: { glyph: '◆', color: '#d9a94a' },
  [ESSENCE_CURRENCY]: { glyph: '✦', color: '#c79bff' },
};
const lookOf = (currency: string): { glyph: string; color: string } => CURRENCY_LOOK[currency] ?? { glyph: '•', color: UI.text };

/** What changed in the last craft, for a one-shot highlight. */
export interface CraftFlash {
  /** Affix positions (in Item.affixes) that are new or rerolled. */
  readonly lines: readonly number[];
  /** Rarity changed: pop the title in its new colour. */
  readonly title: boolean;
  /** What the craft cost, shown beside the wallet. */
  readonly spent: CraftCost;
}

export interface CraftPanelOptions {
  readonly area: { x: number; y: number; w: number; h: number };
  readonly item: Item;
  readonly profile: Profile;
  readonly data: CraftData;
  /** ClassDef.resource.id of the viewing hero, to name resource stats. */
  readonly resourceId: string | undefined;
  /** The picked affix (position in Item.affixes), if any. */
  readonly affixIndex: number | undefined;
  readonly flash: CraftFlash | undefined;
  /** Leaves room for a close button in the top-right corner. */
  readonly closable: boolean;
  onPickAffix(index: number | undefined): void;
  onCraft(op: CraftOp): void;
}

export const CRAFT_TWO_COLUMNS_W = 560;
/** Height a single-column panel needs (item above the five operations), px; shorter areas get an overlay instead. */
export const CRAFT_ONE_COLUMN_H = 560;


/** Phone density (render/ui.ts uiMetrics). */
const isPhone = (scene: Phaser.Scene): boolean => uiMetrics(scene.scale.width, scene.scale.height).phone;

function oneLine(text: Phaser.GameObjects.Text, maxW: number): Phaser.GameObjects.Text {
  if (text.width > maxW && maxW > 0) text.setScale(maxW / text.width, 1);
  return text;
}
const WALLET_H = 26;

/** Draws the panel into `parent`. */
export function buildCraftPanel(scene: Phaser.Scene, parent: Phaser.GameObjects.Container, o: CraftPanelOptions): void {
  const { area } = o;
  const metrics = uiMetrics(scene.scale.width, scene.scale.height);
  const pad = Math.min(metrics.pad, 14);
  parent.add(makeFrame(scene, area.x + area.w / 2, area.y + area.h / 2, area.w, area.h, 'panel'));
  const columns = area.w >= CRAFT_TWO_COLUMNS_W || area.h < CRAFT_ONE_COLUMN_H;
  let itemBox: Box;
  let opsBox: Box;
  if (columns) {
    const leftW = Math.floor((area.w - pad * 3) * 0.46);
    itemBox = { x: area.x + pad, y: area.y + pad, w: leftW, h: area.h - pad * 2 };
    opsBox = { x: itemBox.x + leftW + pad, y: area.y + pad - 4, w: area.w - pad * 3 - leftW, h: area.h - pad * 2 + 4 };
    parent.add(scene.add.rectangle(opsBox.x - pad / 2, area.y + area.h / 2, 1, area.h - pad * 4, UI.gold, 0.4));
  } else {
    const opsH = WALLET_H + CRAFT_OPS.length * 56;
    opsBox = { x: area.x + pad, y: area.y + area.h - pad - opsH, w: area.w - pad * 2, h: opsH };
    itemBox = { x: area.x + pad, y: area.y + pad, w: area.w - pad * 2, h: opsBox.y - 10 - area.y - pad };
    parent.add(scene.add.rectangle(area.x + area.w / 2, opsBox.y - 5, area.w * 0.8, 1, UI.gold, 0.4));
  }
  buildItem(scene, parent, o, itemBox);
  buildOps(scene, parent, o, opsBox);
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

function buildItem(scene: Phaser.Scene, parent: Phaser.GameObjects.Container, o: CraftPanelOptions, box: Box): void {
  const { item } = o;
  const tooltip = describeItem(item, o.data.items, o.resourceId);
  const color = UI.rarity[tooltip.rarity];
  const cx = box.x + box.w / 2;
  const parts: Phaser.GameObjects.GameObject[] = [];
  let y = box.y;
  const titleW = box.w - (o.closable && box.w > o.area.w / 2 ? 64 : 0);
  const title = oneLine(label(scene, cx, y, tooltip.title, isPhone(scene) ? 16 : UI.size.heading, color, true).setOrigin(0.5, 0), titleW);
  parts.push(title);
  y += title.height + 2;
  if (tooltip.subtitle) {
    parts.push(oneLine(label(scene, cx, y, tooltip.subtitle, UI.size.small, color).setOrigin(0.5, 0), box.w));
    y += 18;
  }
  // Uniques and legendaries are never crafted (the operations column says why): their fixed lines are shown as plain
  // text instead of pickable affixes, without the craft counter.
  const fixedLines = tooltip.lines.filter((l) => l.kind === 'unique' || l.kind === 'effect' || l.kind === 'cost');
  const isUnique = item.unique !== undefined;
  if (isUnique) {
    parts.push(oneLine(label(scene, cx, y, upper(rarityLabel(tooltip.rarity)), UI.size.small, UI.muted).setOrigin(0.5, 0), box.w));
    y += 22;
  } else {
    const count = craftCount(item);
    parts.push(oneLine(label(scene, cx, y, `${upper(rarityLabel(tooltip.rarity))}  ·  ${t('craft.count', { count })}`, UI.size.small, UI.muted).setOrigin(0.5, 0), box.w));
    y += 19;
    parts.push(oneLine(label(scene, cx, y, t('craft.growth'), UI.size.small, UI.muted).setOrigin(0.5, 0), box.w));
    y += 20;
  }
  for (const line of isUnique ? fixedLines : []) {
    const text = label(scene, box.x + 8, y + 3, line.text, UI.size.small, LINE_TONE[line.kind] ?? UI.text, line.kind !== 'cost').setWordWrapWidth(box.w - 16);
    parts.push(text);
    y += text.height + 6;
  }

  const affixLines = tooltip.lines.filter((l) => l.kind === 'affix');
  const flashes: Phaser.GameObjects.Rectangle[] = [];
  if (affixLines.length === 0 && !isUnique) {
    parts.push(label(scene, cx, y + 4, t('craft.noAffixes'), UI.size.small, UI.muted).setOrigin(0.5, 0));
    y += 28;
  }
  // A short landscape screen can fit six full touch targets in three pairs.
  const paired = y + affixLines.length * (TOUCH_MIN + 3) > box.y + box.h;
  const columns = paired ? 2 : 1;
  const width = paired ? (box.w - 4) / 2 : box.w;
  const showDetail = !paired && y + affixLines.length * 47 + 48 <= box.y + box.h;
  const pitch = showDetail ? 47 : TOUCH_MIN + 3;
  for (const [position, line] of affixLines.entries()) {
    const index = line.affixIndex ?? -1;
    const selected = index === o.affixIndex;
    const left = box.x + (position % columns) * (width + 4);
    const top = y + Math.floor(position / columns) * pitch;
    const h = pitch - 3;
    const changed = o.flash?.lines.includes(index);
    const caption = (selected ? '◆ ' : changed ? '✦ ' : '') + line.text;
    const text = label(scene, left + 6, top, caption, UI.size.small, selected || changed ? UI.goldBrightText : UI.text, true);
    if (paired) text.setWordWrapWidth(width - 12);
    if (text.height > h) text.setWordWrapWidth(null);
    oneLine(text, width - 12);
    const detail = line.detail && showDetail ? oneLine(label(scene, left + 6, top + 22, line.detail, UI.size.small, UI.muted), width - 12) : undefined;
    text.setY(top + (detail ? 3 : (h - text.height) / 2));
    const hit = scene.add.rectangle(left + width / 2, top + h / 2, width, h, selected ? UI.gold : UI.bg, selected ? 0.25 : 0.58)
      .setInteractive({ useHandCursor: true });
    hit.setStrokeStyle(selected ? 2 : 1, UI.gold, selected || changed ? 1 : 0.4);
    // Only a press that started on the line counts (a release left over from a button tap must not pick).
    let pressed = false;
    hit.on('pointerdown', () => (pressed = true)).on('pointerup', () => {
      if (pressed) o.onPickAffix(selected ? undefined : index);
      pressed = false;
    });
    hit.on('pointerout', () => (pressed = false));
    if (!selected) hit.on('pointerover', () => hit.setFillStyle(UI.gold, 0.15)).on('pointerout', () => hit.setFillStyle(UI.bg, 0.58));
    parts.push(hit, text);
    if (detail) parts.push(detail);
    if (changed) {
      const glow = scene.add.rectangle(hit.x, hit.y, width, h, UI.ember, 0.45);
      parts.push(glow);
      flashes.push(glow);
    }
  }
  y += Math.ceil(affixLines.length / columns) * pitch;
  if (affixLines.length > 0 && o.affixIndex === undefined && y + 22 <= box.y + box.h) {
    const hint = oneLine(label(scene, cx, y + 2, t('craft.affixHint'), UI.size.small, UI.goldText).setOrigin(0.5, 0), box.w);
    parts.push(hint);
    y += 18;
  }
  const meta = tooltip.lines.find((l) => l.kind === 'meta');
  if (meta && y + 24 <= box.y + box.h) {
    y += 4;
    parts.push(oneLine(label(scene, cx, y, meta.text, UI.size.small, UI.muted).setOrigin(0.5, 0), box.w));
    y += 19;
  }

  // Only read-only unique descriptions may scale. Keep interactive affixes at full size.
  const body = scene.add.container(0, 0, parts);
  if (isUnique && y > box.y + box.h) {
    const s = box.h / (y - box.y);
    body.setScale(s).setPosition(cx * (1 - s), box.y * (1 - s));
  }
  parent.add(body);

  if (o.flash?.title) {
    title.setAlpha(0.45);
    scene.tweens.add({ targets: title, alpha: 1, duration: 420 });
  }
  if (flashes.length > 0) scene.tweens.add({ targets: flashes, alpha: 0, duration: 900, ease: 'Quad.easeOut' });
}

function buildOps(scene: Phaser.Scene, parent: Phaser.GameObjects.Container, o: CraftPanelOptions, box: Box): void {
  const wallet = o.profile.currency;
  // Wallet: shards and essence, always both (essence shows 0 until it has a source).
  const walletY = box.y + 4;
  const walletW = box.w - (o.closable && box.y < o.area.y + 40 ? 40 : 0);
  // Keep each debit beside its new balance, including on narrow overlays.
  [SALVAGE_CURRENCY, ESSENCE_CURRENCY].forEach((currency, i) => {
    const look = lookOf(currency);
    const amount = wallet[currency] ?? 0;
    const spent = o.flash?.spent[currency];
    const value = spent ? currencyAmount(currency, amount) + '  (−' + currencyAmount(currency, spent) + ')' : currencyWord(currency, amount);
    const balance = label(scene, box.x + i * walletW / 2, walletY, look.glyph + ' ' + value, UI.size.small, look.color, true);
    parent.add(oneLine(balance, walletW / 2 - 4));
  });

  const top = box.y + WALLET_H;
  const notCraftable = canCraft(o.profile, o.item, 'upgradeRarity', {}, o.data);
  if (notCraftable === 'notCraftable' || notCraftable === 'unknownBase') {
    parent.add(
      label(scene, box.x + box.w / 2, top + (box.h - WALLET_H) / 2, craftReason(notCraftable, 'upgradeRarity', {}, wallet), UI.size.small, UI.muted)
        .setOrigin(0.5)
        .setAlign('center')
        .setWordWrapWidth(box.w - 20),
    );
    return;
  }

  const rowH = Math.min(62, Math.floor((box.h - WALLET_H) / CRAFT_OPS.length));
  const buttonW = Math.min(160, Math.max(126, Math.round(box.w * 0.39)));
  const buttonH = Math.min(isPhone(scene) ? 36 : 44, rowH - 8);
  const textX = box.x + buttonW + 10;
  const textW = box.x + box.w - textX;
  CRAFT_OPS.forEach((op, i) => {
    const rowY = top + i * rowH;
    if (i > 0) parent.add(scene.add.rectangle(box.x + box.w / 2, rowY, box.w, 1, UI.gold, 0.3));
    const args = AFFIX_OPS.has(op) && o.affixIndex !== undefined ? { index: o.affixIndex } : {};
    const cost = craftCost(o.item, op, o.data.crafting);
    const error = canCraft(o.profile, o.item, op, args, o.data);
    const button = makeButton(scene, box.x + buttonW / 2, rowY + rowH / 2, buttonW, buttonH, t(CRAFT_OP_NAME[op]), () => {
      if (!error) o.onCraft(op);
    }, error ? 'secondary' : 'primary');
    if (error) {
      button.setAlpha(0.8);
      button.getAt(0).disableInteractive();
    }
    parent.add(button);

    // Explain the blocking condition instead of promising an impossible outcome.
    const description = error === 'badIndex' && !o.item.affixes.length ? t('craft.noAffixes')
      : error ? craftReason(error, op, cost, wallet) : craftEffect(op, o.item);
    const color = !error ? UI.text : error === 'badIndex' ? UI.goldBrightText : UI.danger;
    const effect = label(scene, textX, 0, description, UI.size.small, color).setWordWrapWidth(textW);
    if (effect.height + 20 > rowH) effect.setWordWrapWidth(null);
    oneLine(effect, textW);
    const topY = rowY + (rowH - effect.height - 18) / 2;
    parent.add(effect.setY(topY));
    const y = topY + effect.height;
    let cx = textX;
    const costLine: Phaser.GameObjects.Text[] = [];
    for (const part of costParts(cost)) {
      const look = lookOf(part.currency);
      const short = (wallet[part.currency] ?? 0) < part.amount;
      const text = label(scene, cx, y, `${look.glyph} ${currencyAmount(part.currency, part.amount)}`, UI.size.small, short ? UI.danger : look.color, true);
      costLine.push(text);
      cx += text.width + 12;
    }
    if (costLine.length === 0) costLine.push(label(scene, cx, y, t('common.free'), UI.size.small, UI.text, true));
    const scale = Math.min(1, textW / Math.max(1, cx - textX - 12));
    for (const price of costLine) parent.add(price.setX(textX + (price.x - textX) * scale).setScale(scale, 1));
  });
}
