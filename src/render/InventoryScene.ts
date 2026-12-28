import * as Phaser from 'phaser';
import { applyCraft, ESSENCE_CURRENCY, type CraftData, type CraftOp } from '../core/items/craft';
import { equippedWeapon, levelTooLow, requiredHeroLevel } from '../core/items/equipment';
import { claimOverflow, equipFromStash, fillStashFromOverflow, salvageFromStash, SALVAGE_CURRENCY, unequipToStash, type InventoryError } from '../core/items/inventory';
import type { EquipSlot, Item } from '../core/items/types';
import { heroMechanics, heroModifiers } from '../core/progression/hero';
import { critStats, leechStats } from '../core/world/passiveEffects';
import { levelModifiers, xpToNextLevel } from '../core/progression/levels';
import { findCharacter, type CharacterRecord } from '../core/progression/profile';
import { createRng } from '../core/rng';
import { computeStat } from '../core/stats/modifiers';
import type { StatId } from '../core/stats/types';
import { deriveStat, getClass, type StatSource } from '../core/world/world';
import { content } from '../data';
import { craftingRules } from '../data/crafting';
import { itemsData } from '../data/items';
import { passiveTree } from '../data/passives';
import { formatNumber, t, upper, type MessageKey } from '../i18n';
import { getApp, type App } from './app';
import { itemIcon, legendaryGlow, slotIcon } from './itemIcons';
import { className, itemName } from './contentText';
import { buildCraftPanel, CRAFT_ONE_COLUMN_H, CRAFT_TWO_COLUMNS_W, CURRENCY_LOOK, type CraftFlash } from './craftPanel';
import { AFFIX_OPS, changedAffixes, currencyWord } from './craftText';
import { describeItem, LINE_TONE, rarityLabel } from './itemText';
import { resourceText } from './resourceText';
import { damageTypeText, num } from './statText';
import type { PassiveTreeSceneData } from './PassiveTreeScene';
import type { SupportsSceneData } from './SupportsScene';
import { CLASS_LOOKS, loadSprites, ORIGIN_Y, spriteFrame, textureKey } from './sprites';
import { confirmDialog, fadeIn, fitText, heading, label, makeButton, makeCard, makeFrame, showToast, TOUCH_MIN, UI, uiMetrics } from './ui';

// Paper doll (8 slots) + shared stash + item details. Select-then-act controls so it works by touch;
// double click / double tap equips or unequips directly. The Craft tab (hub only: this scene is never opened during a
// run) swaps the details for the crafting panel; the doll and the stash then only pick the item to craft. The Mail tab
// (header button, shown while the stash overflow holds items) lists the uniques that did not fit a full stash; each is
// claimed into the stash once there is room.

// Temporary UI switch. Craft rules, materials, salvage and save data stay active.
const SHOW_CRAFT_TAB = true;
const CRAFT_DATA: CraftData = { items: itemsData, crafting: craftingRules };
/** Below this shrink factor the item tooltip drops its tier detail lines instead of shrinking further. */
const TOOLTIP_DETAIL_MIN_SCALE = 0.8;
/** Phones: narrowest item details column beside the stash (px); narrower screens show the details over the stash. */
const PHONE_DETAILS_MIN_W = 260;
/** Element colours of the resistances in the phone stats block. */
const RESIST_COLORS = { fire: '#ff8a4a', cold: '#8fc8ff', lightning: '#f3e070' } as const;

export type InventoryTab = 'items' | 'craft' | 'mail';

type Selection = { where: 'stash'; id: string } | { where: 'overflow'; id: string } | { where: 'equip'; slot: EquipSlot } | undefined;

const DOLL: ReadonlyArray<{ slot: EquipSlot; col: number; row: number; name: MessageKey }> = [
  { slot: 'weapon', col: 0, row: 0, name: 'inv.slot.weapon' },
  { slot: 'helmet', col: 1, row: 0, name: 'inv.slot.helmet' },
  { slot: 'amulet', col: 2, row: 0, name: 'inv.slot.amulet' },
  { slot: 'gloves', col: 0, row: 1, name: 'inv.slot.gloves' },
  { slot: 'armour', col: 1, row: 1, name: 'inv.slot.armour' },
  { slot: 'ring1', col: 2, row: 1, name: 'inv.slot.ring' },
  { slot: 'boots', col: 1, row: 2, name: 'inv.slot.boots' },
  { slot: 'ring2', col: 2, row: 2, name: 'inv.slot.ring' },
];

const ERROR_KEY: Readonly<Record<InventoryError, MessageKey>> = {
  'wrong-slot': 'inv.error.wrongSlot',
  level: 'inv.error.level',
  'weapon-type': 'inv.error.weaponType',
  'unique-duplicate': 'inv.error.uniqueDuplicate',
  'unknown-base': 'inv.error.unknownBase',
  'stash-full': 'inv.error.stashFull',
  'no-item': 'inv.error.noItem',
  'no-character': 'inv.error.noCharacter',
};

/** Attribute rows; the resource row (null) is named after the class's own resource. */
const STAT_ROWS: ReadonlyArray<[StatId, MessageKey | null, 'int' | 'pct' | 'dec']> = [
  ['life', 'inv.stat.life', 'int'],
  ['energyShield', 'inv.stat.energyShield', 'int'],
  ['resource', null, 'int'],
  ['armour', 'inv.stat.armour', 'int'],
  ['fireResistance', 'inv.stat.fireResistance', 'pct'],
  ['coldResistance', 'inv.stat.coldResistance', 'pct'],
  ['lightningResistance', 'inv.stat.lightningResistance', 'pct'],
  ['lifeRegen', 'inv.stat.lifeRegen', 'dec'],
];

function levelLine(character: CharacterRecord): string {
  const next = xpToNextLevel(character.level, content.progression);
  return Number.isFinite(next) ? t('inv.levelLine', { level: character.level, xp: Math.floor(character.xp), next }) : t('common.level', { level: character.level });
}

function sameSelection(a: Selection, b: Selection): boolean {
  if (!a || !b || a.where !== b.where) return false;
  return a.where === 'equip' ? a.slot === (b as { slot: EquipSlot }).slot : a.id === (b as { id: string }).id;
}

export class InventoryScene extends Phaser.Scene {
  private app!: App;
  private characterId = '';
  private selection: Selection;
  private hover: Selection;
  private message = '';
  private lastClick = { key: '', time: 0 };
  private root!: Phaser.GameObjects.Container;
  private details!: Phaser.GameObjects.Container;
  private detailsArea = { x: 0, y: 0, w: 0, h: 0, overlay: false };
  private heroSprite: { sprite: Phaser.GameObjects.Sprite; set: string } | undefined;
  private elapsed = 0;
  private tab: InventoryTab = 'items';
  /** Phone density (render/ui.ts uiMetrics): tighter item details. */
  private phone = false;
  /** Craft tab: the affix picked on the selected item (position in Item.affixes). */
  private craftAffix: number | undefined;
  /** Craft tab: highlight of the last craft, shown once on the next build. */
  private craftFlash: CraftFlash | undefined;

  constructor() {
    super('inventory');
  }

  init(data: { characterId?: string; tab?: InventoryTab }): void {
    if (data.characterId) this.characterId = data.characterId;
    this.tab = data.tab === 'craft' && !SHOW_CRAFT_TAB ? 'items' : data.tab ?? 'items';
    this.selection = undefined;
    this.hover = undefined;
    this.message = '';
    this.craftAffix = undefined;
    this.craftFlash = undefined;
  }

  preload(): void {
    this.app = getApp(this);
    const classId = this.character?.classId;
    const look = CLASS_LOOKS.find((l) => l.classId === classId);
    if (look) loadSprites(this, [look.sprite], ['idle']);
  }

  create(): void {
    this.cameras.main.setBackgroundColor(UI.bg);
    // Mail items take any stash room freed since they arrived (oldest first).
    const moved = fillStashFromOverflow(this.app.profile, itemsData);
    if (moved.length > 0) this.app.save();
    this.build();
    fadeIn(this);
    if (moved.length > 0) showToast(this, t('inv.mailMoved', { count: moved.length }));
    const rebuild = (): void => this.build();
    this.scale.on('resize', rebuild);
    this.input.keyboard?.on('keydown-ESC', () => this.back());
    this.events.once('shutdown', () => this.scale.off('resize', rebuild));
  }

  override update(_t: number, dtMs: number): void {
    this.elapsed += dtMs / 1000;
    if (this.heroSprite) this.heroSprite.sprite.setFrame(spriteFrame(this.heroSprite.set, 'idle', 6, this.elapsed));
  }

  private get character(): CharacterRecord | undefined {
    return findCharacter(this.app.profile, this.characterId);
  }

  private build(): void {
    this.root?.destroy();
    this.details?.destroy();
    // Rebuilt cells no longer emit pointerout for the old hover target.
    this.hover = undefined;
    this.heroSprite = undefined;
    this.root = this.add.container(0, 0);
    const character = this.character;
    if (!character) {
      this.back();
      return;
    }
    const { width, height } = this.scale;
    const M = uiMetrics(width, height, width < 1100 || height < 680);
    const compact = M.compact;
    const phone = M.phone;
    this.phone = phone;
    const m = M.margin;
    const titleH = phone ? Math.max(TOUCH_MIN, M.headerH) : compact ? 40 : 64;
    const look = CLASS_LOOKS.find((l) => l.classId === character.classId);
    const overflow = this.app.profile.stash.overflow;
    // The last mail item was claimed: back to the stash.
    if (this.tab === 'mail' && overflow.length === 0) {
      this.tab = 'items';
      if (this.selection?.where === 'overflow') this.selection = undefined;
    }

    // Header buttons from the right: Back, Talents, Supports, then Mail while the overflow has items.
    const headerY = titleH / 2 + (compact ? 0 : 4);
    const headerBtnH = M.headerButtonH;
    const [backW, talentsW, supportsW] = phone ? [84, 96, 116] : [110, 110, 130];
    const headerGap = 10;
    const mailW = overflow.length > 0 ? (phone ? 100 : compact ? 112 : 136) : 0;
    const supportsLeft = width - m - backW - talentsW - supportsW - headerGap * 2;
    const buttonsLeft = supportsLeft - (mailW > 0 ? mailW + 8 : 0);
    const title = heading(this, m + 4, phone ? 6 : compact ? 4 : 12, compact ? character.name : t('inv.title', { name: character.name, class: className(character.classId) }), phone ? M.screenTitle : compact ? 24 : 34);
    // Hide the name on phones if it would crowd the header actions.
    const titleRoom = buttonsLeft - 8 - title.x;
    const picking = phone && this.tab === 'craft' && !this.selection && titleRoom >= 230;
    if (picking) {
      const prompt = label(this, title.x, headerY, t('craft.pickItem'), UI.size.small, UI.goldBrightText).setOrigin(0, 0.5);
      this.root.add(fitText(prompt, titleRoom, titleH));
    }
    if (!phone) fitText(title, titleRoom);
    this.root.add(title.setVisible(!picking && title.width <= titleRoom));
    // Only show the level when it fits between the title and actions.
    const levelX = title.x + title.width + 16;
    const levelRoom = buttonsLeft - 8 - levelX;
    const level = label(this, levelX, title.y + title.height - (phone ? 18 : compact ? 20 : 26), levelLine(character), UI.size.small, UI.goldBrightText);
    if (!phone) fitText(level, levelRoom);
    this.root.add(level.setVisible(!picking && level.width <= levelRoom));
    const backX = width - m - backW / 2;
    const talentsX = backX - backW / 2 - headerGap - talentsW / 2;
    this.root.add(makeButton(this, backX, headerY, backW, headerBtnH, t('common.back'), () => this.back()));
    this.root.add(
      makeButton(this, talentsX, headerY, talentsW, headerBtnH, t('menu.talents'), () => {
        const data: PassiveTreeSceneData = { characterId: character.id, returnTo: 'inventory' };
        this.scene.start('passive-tree', data);
      }),
    );
    this.root.add(
      makeButton(this, supportsLeft + supportsW / 2, headerY, supportsW, headerBtnH, t('menu.supports'), () => {
        const data: SupportsSceneData = { characterId: character.id, returnTo: 'inventory' };
        this.scene.start('supports', data);
      }),
    );
    const mailTab = this.tab === 'mail';
    if (mailW > 0) {
      this.root.add(makeButton(this, buttonsLeft + mailW / 2, headerY, mailW, headerBtnH, t('inv.mail', { count: overflow.length }), () => this.setTab('mail'), mailTab ? 'primary' : 'secondary'));
      // Unclaimed mail: an ember pip on the button's corner while another tab is open.
      if (!mailTab) this.root.add(this.add.circle(buttonsLeft + mailW - 7, headerY - headerBtnH / 2 + 7, 5, UI.ember).setStrokeStyle(1.5, 0x120a04));
    }

    const top = titleH + (compact ? 0 : 6);
    const avail = height - top - m;
    const rules = itemsData.rules;
    const cols = 6;
    const rows = Math.ceil(rules.stashSize / cols);
    const headerH = SHOW_CRAFT_TAB && compact ? TOUCH_MIN + 2 : phone ? (mailTab ? TOUCH_MIN + 2 : 34) : compact ? 38 : 54;
    const sGap = phone && (SHOW_CRAFT_TAB || mailTab) ? 2 : compact ? 4 : 6;
    const panelGap = phone ? 6 : compact ? 8 : 16;
    const gap = phone ? 6 : compact ? 8 : 14;
    const stashInset = phone ? 12 : 14;
    // Allow a full caption per column, including German gloves and Ukrainian armour.
    const slotPitch = 80;
    const dollW = compact ? slotPitch * 3 + 12 : 344;
    const cellMax = phone ? 50 : 58;
    let sCellMax = phone ? 44 : compact ? 48 : 70;

    // Four slots on each side of the hero on desktop, three columns on smaller displays.
    // Leave room for five full touch rows before reserving space for tabs or a footer.
    const minGridH = rows * (TOUCH_MIN + sGap) - sGap;
    const tabsOverGear = phone && avail < headerH + minGridH + 4;
    const gridTop = top + (tabsOverGear ? headerH + 4 : phone ? 10 : compact ? 14 : headerH);
    const cell = tabsOverGear ? Math.floor((top + avail - gridTop) / 3) - gap - 14
      : compact ? Math.floor(Math.min(cellMax, (avail - 40) / 3 - 14))
      : Math.min(70, Math.floor((avail - 330) / 4) - 20);
    const minStash = cols * TOUCH_MIN + (cols - 1) * sGap + stashInset * 2;
    const remaining = width - 2 * m - dollW - panelGap - minStash;
    const stacked = compact && SHOW_CRAFT_TAB && remaining < 0 && avail >= 530;
    const dollH = stacked ? 3 * (cell + gap + 14) + 20 : avail;
    const stashTop = stacked ? top + dollH + panelGap : top;
    const stashH = top + avail - stashTop;
    const centered = phone && remaining < PHONE_DETAILS_MIN_W + panelGap;
    const inset = centered ? Math.max(0, Math.floor(remaining / 2)) : 0;
    const dollX = stacked ? width / 2 : m + inset + dollW / 2;
    this.root.add(makeFrame(this, dollX, top + dollH / 2, dollW, dollH, 'panel'));
    const heroY = gridTop + 2 * (cell + 20);
    if (!compact) {
      this.root.add(heading(this, dollX, top + headerH / 2, t('inv.gear'), 26).setOrigin(0.5));
      this.root.add(this.sunSeal(dollX, heroY - 10, 76));
      this.root.add(this.add.ellipse(dollX, heroY + 59, 126, 22, 0x090504, 0.8).setStrokeStyle(1, UI.gold, 0.48));
    }
    for (const [i, d] of DOLL.entries()) {
      const x = dollX + (compact ? (d.col - 1) * slotPitch : (i % 2 ? 1 : -1) * 118);
      const y = gridTop + cell / 2 + (compact ? d.row * (cell + gap + 14) : Math.floor(i / 2) * (cell + 20));
      this.buildSlot(character, d.slot, t(d.name), x, y, cell);
    }
    if (look && !phone) {
      // Compact windows reserve the bottom-left grid cell for the miniature.
      const sprite = this.add
        .sprite(compact ? dollX - slotPitch : dollX, compact ? gridTop + cell + 2 * (cell + gap + 14) : heroY + 51, textureKey(look.sprite, 'idle'), spriteFrame(look.sprite, 'idle', 6, 0))
        .setOrigin(0.5, ORIGIN_Y)
        .setScale(compact ? cell / 72 : 1.58);
      sprite.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
      this.heroSprite = { sprite, set: look.sprite };
      this.root.add(sprite);
    }
    if (!compact) this.buildStats(character, dollX - dollW / 2 + 18, gridTop + 4 * (cell + 20) + 6, dollW - 36);
    else {
      // Compact screens: a condensed stats block under the slots, as many of the key rows as fit.
      const statsTop = gridTop + 3 * (cell + gap + 14) - 2;
      this.buildCompactStats(character, dollX - dollW / 2 + 12, statsTop, dollW - 24, top + dollH - 8 - statsTop);
    }

    // Stash.
    // Keep a separate preview whenever six touch targets and the preview can coexist.
    const fitCell = Math.floor((width - 2 * m - dollW - 2 * panelGap - 2 * stashInset - 5 * sGap - (phone ? PHONE_DETAILS_MIN_W : 280)) / cols);
    if (centered) sCellMax = TOUCH_MIN;
    else if (fitCell >= TOUCH_MIN) sCellMax = Math.min(sCellMax, fitCell);
    const gridOffset = tabsOverGear ? 4 : headerH;
    const footerRoom = stashH - gridOffset - rows * (TOUCH_MIN + sGap);
    const footer = footerRoom >= 48 ? 48 : footerRoom >= 28 ? 28 : 16;
    const sCell = Math.max(TOUCH_MIN, Math.floor(Math.min(sCellMax, (stashH - gridOffset - footer) / rows - sGap)));
    const stashW = cols * sCell + (cols - 1) * sGap + stashInset * 2;
    const stashX = stacked ? width / 2 : dollX + dollW / 2 + panelGap + stashW / 2;
    this.root.add(makeFrame(this, stashX, stashTop + stashH / 2, stashW, stashH, 'panel'));
    const items = this.app.profile.stash.items;
    // Tabs: Stash (equip / salvage) and Craft; the tab row doubles as the stash header.
    const headerWidth = tabsOverGear ? dollW : stashW;
    const headerLeft = (tabsOverGear ? dollX : stashX) - headerWidth / 2;
    // Keep the full phone tab width over gear too, including room for the active caption stroke.
    const tabW = phone ? 88 : Math.min(compact ? 100 : 124, Math.floor((headerWidth - 92) / 2));
    const tabH = phone ? 28 : compact ? 32 : 36;
    const tabY = stashTop + headerH / 2 + 1;
    const tabsLeft = headerLeft + (phone ? 10 : 12);
    if (!SHOW_CRAFT_TAB && !mailTab) {
      this.root.add(heading(this, tabsLeft + 4, tabY, t('inv.stash'), compact ? 19 : 26).setOrigin(0, 0.5));
    } else {
      const tabs: InventoryTab[] = SHOW_CRAFT_TAB ? ['items', 'craft'] : ['items'];
      tabs.forEach((tab, i) => {
        const caption = tab === 'items' ? t('inv.stash') : t('inv.tab.craft');
        this.root.add(makeButton(this, tabsLeft + tabW / 2 + i * (tabW + 6), tabY, tabW, tabH, caption, () => this.setTab(tab), this.tab === tab ? 'primary' : 'secondary'));
      });
    }
    const wallet = this.app.profile.currency;
    const headerText = this.tab === 'mail'
      ? t('inv.mail', { count: overflow.length }) + '/' + rules.overflow.size
      : items.length + ' / ' + rules.stashSize + (footer === 16 && !SHOW_CRAFT_TAB ? '  ◆ ' + (wallet[SALVAGE_CURRENCY] ?? 0) : '');
    const headerRight = headerLeft + headerWidth - stashInset;
    const countGap = tabsOverGear ? 4 : 10;
    const headerRoom = headerRight - (tabsLeft + (SHOW_CRAFT_TAB ? tabW * 2 + 6 : tabW) + countGap);
    const info = fitText(label(this, headerRight, tabY, headerText, UI.size.small, UI.muted).setOrigin(1, 0.5), headerRoom);
    this.root.add(info.setVisible(info.width <= headerRoom));
    // The mail tab shows the overflow in the same grid (it holds fewer items than the stash).
    const mail = this.tab === 'mail';
    // Enough cells for every waiting item (an older save may hold more than the cap), within the stash grid.
    const cells = mail ? Math.min(Math.max(overflow.length, rules.overflow.size), rules.stashSize) : rules.stashSize;
    const shown = mail ? overflow : items;
    for (let i = 0; i < cells; i++) {
      const x = stashX - stashW / 2 + stashInset + sCell / 2 + (i % cols) * (sCell + sGap);
      const y = stashTop + gridOffset + sCell / 2 + Math.floor(i / cols) * (sCell + sGap);
      const item = shown[i];
      if (item) this.buildStashCell(item, x, y, sCell, mail ? 'overflow' : 'stash');
      else this.root.add(this.add.rectangle(x, y, sCell, sCell, 0x0b0808, 0.8).setStrokeStyle(1, 0x65432b));
    }
    if (!mail) {
      const gridBottom = stashTop + gridOffset + rows * (sCell + sGap) - sGap;
      const room = top + avail - gridBottom;
      const left = stashX - stashW / 2 + stashInset;
      const span = stashW - 2 * stashInset;
      if (room >= 48) {
        this.root.add(this.add.rectangle(left, gridBottom + 10, span, 3, 0x65432b).setOrigin(0));
        this.root.add(this.add.rectangle(left, gridBottom + 10, span * items.length / rules.stashSize, 3, UI.gold).setOrigin(0));
      }
      if (room > 124 && items.length && (this.tab !== 'craft' || stacked)) {
        this.root.add(label(this, stashX, gridBottom + (room - 34) / 2, t(this.tab === 'craft' ? 'craft.pickItem' : 'inv.emptyHint'), 16, UI.muted)
          .setOrigin(0.5).setAlign('center').setWordWrapWidth(span));
      }
      if (room >= 28) [SALVAGE_CURRENCY, ESSENCE_CURRENCY].forEach((currency, i) => {
        const look = CURRENCY_LOOK[currency]!;
        const value = currencyWord(currency, wallet[currency] ?? 0);
        const amount = label(this, left + span * i, gridBottom + (room > 104 ? room - 34 : room / 2 + 4), look.glyph + '  ' + value, compact ? 14 : 16, look.color, true).setOrigin(i, 0.5);
        this.root.add(fitText(amount, span / 2 - 4));
      });
    }
    if (mail) {
      // What the mail is (and how full the stash is), under its grid.
      const hintTop = stashTop + gridOffset + Math.ceil(cells / cols) * (sCell + sGap) + (phone ? 0 : 4);
      const hintRoom = top + avail - (phone ? 5 : 10) - hintTop;
      const hint = label(this, stashX, hintTop, t('inv.mailHint', { stash: items.length, size: rules.stashSize }), UI.size.small, UI.muted)
        .setOrigin(0.5, 0)
        .setAlign('center')
        .setWordWrapWidth(stashW - 28);
      if (hint.height > hintRoom && hintRoom > 0) hint.setScale(Math.max(0.8, hintRoom / hint.height));
      this.root.add(hint.setVisible(hint.displayHeight <= hintRoom));
    }

    // Details: own column on wide screens, overlay on narrow ones.
    const detailsLeft = stashX + stashW / 2 + panelGap;
    const spare = width - m - detailsLeft;
    // The crafting panel needs more room than an item tooltip: on narrow screens it covers the whole content area.
    this.detailsArea =
      (this.tab === 'craft' ? spare >= CRAFT_TWO_COLUMNS_W || (spare >= 330 && avail >= CRAFT_ONE_COLUMN_H) : spare >= (phone ? PHONE_DETAILS_MIN_W : 280))
        ? { x: detailsLeft, y: top, w: spare, h: avail, overlay: false }
        : { x: m, y: top, w: width - m * 2, h: avail, overlay: true };
    this.buildDetails();
  }

  /** Low contrast so the same crest can sit behind a hero or an item. */
  private sunSeal(x: number, y: number, radius: number): Phaser.GameObjects.Graphics {
    const seal = this.add.graphics().setPosition(x, y);
    seal.fillStyle(0x8b3919, 0.18).fillCircle(0, 0, radius);
    seal.lineStyle(1, UI.gold, 0.4).strokeCircle(0, 0, radius);
    seal.lineStyle(1, UI.gold, 0.24).strokeCircle(0, 0, radius * 0.9);
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6;
      const u = Math.cos(angle), v = Math.sin(angle);
      const r = radius * (i % 3 === 0 ? 1.05 : 0.83);
      const a = radius * 0.55, b = radius * 0.1;
      seal.fillStyle(UI.gold, 0.24).fillTriangle(a * u - b * v, a * v + b * u, a * u + b * v, a * v - b * u, r * u, r * v);
    }
    seal.lineStyle(2, UI.gold, 0.36).strokeCircle(0, 0, radius * 0.5);
    return seal;
  }

  private buildSlot(character: CharacterRecord, slot: EquipSlot, name: string, x: number, y: number, size: number): void {
    const item = character.equipment[slot];
    const selected = this.selection?.where === 'equip' && this.selection.slot === slot;
    const card = makeCard(this, x, y, size, size, selected, () => this.clickEquip(slot));
    card.on('pointerover', () => this.setHover({ where: 'equip', slot })).on('pointerout', () => this.setHover(undefined));
    this.root.add(card);
    const base = item && itemsData.bases[item.baseId];
    if (item && base) {
      if (item.rarity === 'legendary') this.root.add(legendaryGlow(this, x, y, size - 12));
      this.root.add(this.add.image(x, y, itemIcon(this, base, item.rarity)).setDisplaySize(size - 12, size - 12));
      this.markItem(item, x, y, size, selected);
    } else {
      const glyph = slot === 'weapon' ? getClass(content, character.classId).weaponType : slot === 'ring1' || slot === 'ring2' ? 'ring' : slot;
      this.root.add(this.add.image(x, y, slotIcon(this, glyph)).setDisplaySize(size * 0.76, size * 0.76).setAlpha(0.42));
    }
    this.root.add(label(this, x, y + size / 2 + 2, name, UI.size.small, item ? UI.text : UI.muted).setOrigin(0.5, 0));
  }

  private buildStashCell(item: Item, x: number, y: number, size: number, where: 'stash' | 'overflow'): void {
    const selected = this.selection?.where === where && this.selection.id === item.id;
    const card = makeCard(this, x, y, size, size, selected, () => (where === 'stash' ? this.clickStash(item.id) : this.clickOverflow(item.id)));
    card.on('pointerover', () => this.setHover({ where, id: item.id })).on('pointerout', () => this.setHover(undefined));
    this.root.add(card);
    const base = itemsData.bases[item.baseId];
    // Items above the hero's level are dimmed and show the required level.
    const tooHigh = levelTooLow(item, this.character?.level ?? 1, itemsData);
    if (base && item.rarity === 'legendary') this.root.add(legendaryGlow(this, x, y, size - 10));
    if (base) this.root.add(this.add.image(x, y, itemIcon(this, base, item.rarity)).setDisplaySize(size - 10, size - 10).setAlpha(tooHigh ? 0.4 : 1));
    if (tooHigh) this.root.add(label(this, x - size / 2 + 4, y + size / 2 - (this.phone ? 21 : 16), String(requiredHeroLevel(item, itemsData)), this.phone ? UI.size.small : 11, UI.danger, true).setStroke('#000', 3));
    this.markItem(item, x, y, size, selected);
  }

  private markItem(item: Item, x: number, y: number, size: number, selected: boolean): void {
    if (selected) {
      const mark = this.add.graphics().setPosition(x, y);
      const r = size / 2 - 1;
      mark.lineStyle(2, 0xffe4a4);
      for (const dx of [-1, 1]) for (const dy of [-1, 1]) {
        mark.lineBetween(dx * r, dy * (r - 10), dx * r, dy * (r - 4));
        mark.lineBetween(dx * r, dy * (r - 4), dx * (r - 4), dy * r);
        mark.lineBetween(dx * (r - 4), dy * r, dx * (r - 10), dy * r);
      }
      this.root.add(mark);
    }
    const color = Phaser.Display.Color.HexStringToColor(UI.rarity[item.rarity]).color;
    const gem = this.add.graphics().setPosition(x + size / 2 - 7, y + size / 2 - 7);
    gem.fillStyle(UI.bg).fillCircle(0, 0, 6);
    gem.fillStyle(color).fillTriangle(-4, 0, 0, -5, 4, 0).fillTriangle(-4, 0, 0, 5, 4, 0);
    gem.fillStyle(0xffffff, 0.58).fillTriangle(-4, 0, 0, -5, 0, 0);
    this.root.add(gem);
  }

  /**
   * Phones: the key stats in one column of label / value rows (life, resource, weapon damage, armour, the three
   * resistances in their element colours, crit, attack speed, then the rest), as many as fit in `h` px.
   */
  private buildCompactStats(character: CharacterRecord, x: number, y: number, w: number, h: number): void {
    const s = this.heroStats(character);
    const rowH = 18;
    const rows = Math.floor(h / rowH);
    if (rows <= 0) return;
    this.root.add(this.add.rectangle(x + w / 2, y, w, 1, 0x885635));
    const pick: Array<[string, string | Array<[string, string]>]> = [
      [t('inv.stat.life'), s.life],
      ...(s.energyShield !== '0' ? [[t('inv.stat.energyShield'), s.energyShield] as [string, string]] : []),
      [s.resourceName, s.resource],
      [t('inv.stat.weapon'), s.weapon],
      [t('inv.stat.armour'), s.armour],
      [t('inv.stat.resistances'), s.resists],
      [t('inv.stat.critChance'), s.crit],
      [t('inv.stat.attacksPerSecond'), s.attacksPerSecond],
      [t('inv.stat.movementSpeed'), s.movementSpeed],
      [t('inv.stat.lifeRegen'), s.lifeRegen],
    ];
    pick.slice(0, rows).forEach(([name, value], i) => {
      const rowY = y + 4 + i * rowH;
      let valueW = 0;
      if (typeof value === 'string') {
        const v = label(this, x + w, rowY, value, UI.size.small, UI.text, true).setOrigin(1, 0);
        this.root.add(v);
        valueW = v.width;
      } else {
        // Coloured parts right to left (resistances: fire / cold / lightning).
        let right = x + w;
        for (let p = value.length - 1; p >= 0; p--) {
          const [text, color] = value[p]!;
          const v = label(this, right, rowY, text, UI.size.small, color, true).setOrigin(1, 0);
          this.root.add(v);
          right -= v.width + 5;
        }
        valueW = x + w - right;
      }
      const caption = label(this, x, rowY, name, UI.size.small, UI.muted);
      const room = w - valueW - 6;
      this.root.add(this.phone ? caption.setVisible(caption.width <= room) : fitText(caption, Math.max(20, room), rowH));
    });
  }

  /** Display strings of the hero's derived stats (core computes them; this only formats). */
  private heroStats(character: CharacterRecord): {
    life: string;
    energyShield: string;
    resourceName: string;
    resource: string;
    armour: string;
    resists: Array<[string, string]>;
    weapon: string;
    attacksPerSecond: string;
    crit: string;
    movementSpeed: string;
    lifeRegen: string;
  } {
    const classDef = getClass(content, character.classId);
    const levelMods = levelModifiers(character.level, content.progression, character.classId);
    const mods = [...heroModifiers(character, itemsData, passiveTree), ...levelMods];
    const mechanics = heroMechanics(character, passiveTree, itemsData);
    const source: StatSource = { baseStats: classDef.baseStats, modifiers: mods, levelModifiers: levelMods, mechanics };
    const weapon = equippedWeapon(character.equipment, itemsData, classDef.weapon);
    const int = (stat: StatId): string => String(Math.round(deriveStat(source, stat)));
    const pct = (stat: StatId): string => `${Math.round(deriveStat(source, stat) * 100)}%`;
    const crit = critStats(mechanics, {
      critChance: computeStat(weapon.critChance, mods, 'critChance', ['attack']),
      critMultiplier: computeStat(content.combat.critMultiplierBase, mods, 'critMultiplier', ['attack']),
    });
    return {
      life: int('life'),
      energyShield: int('energyShield'),
      resourceName: resourceText(classDef.resource.id),
      resource: int('resource'),
      armour: int('armour'),
      resists: [
        [pct('fireResistance'), RESIST_COLORS.fire],
        [pct('coldResistance'), RESIST_COLORS.cold],
        [pct('lightningResistance'), RESIST_COLORS.lightning],
      ],
      weapon: Object.entries(weapon.damage)
        .map(([type, r]) => `${num(r.min)}–${num(r.max)} ${damageTypeText(type, 'short')}`)
        .join(t('list.separator')),
      attacksPerSecond: formatNumber(computeStat(weapon.attacksPerSecond, mods, 'attackSpeed', ['attack']), 2),
      crit: `${formatNumber(crit.critChance * 100, 1)}% ×${formatNumber(crit.critMultiplier, 2)}`,
      movementSpeed: int('movementSpeed'),
      lifeRegen: formatNumber(deriveStat(source, 'lifeRegen'), 1),
    };
  }

  private buildStats(character: CharacterRecord, x: number, y: number, w: number): void {
    const classDef = getClass(content, character.classId);
    const levelMods = levelModifiers(character.level, content.progression, character.classId);
    const mods = [...heroModifiers(character, itemsData, passiveTree), ...levelMods];
    const mechanics = heroMechanics(character, passiveTree, itemsData);
    // Keystones (Blood Magic, Crystal Shell, ...) change derived stats; core owns that math.
    const source: StatSource = { baseStats: classDef.baseStats, modifiers: mods, levelModifiers: levelMods, mechanics };
    const weapon = equippedWeapon(character.equipment, itemsData, classDef.weapon);
    this.root.add(heading(this, x, y, t('inv.attributes'), 18));
    const fmt = (v: number, kind: 'int' | 'pct' | 'dec'): string => (kind === 'pct' ? `${Math.round(v * 100)}%` : kind === 'dec' ? formatNumber(v, 1) : String(Math.round(v)));
    const rows: Array<[string, string]> = STAT_ROWS.map(([stat, key, kind]) => [key ? t(key) : resourceText(classDef.resource.id), fmt(deriveStat(source, stat), kind)]);
    const dmg = Object.entries(weapon.damage)
      .map(([type, r]) => `${num(r.min)}–${num(r.max)} ${damageTypeText(type, 'short')}`)
      .join(t('list.separator'));
    rows.push([t('inv.stat.weapon'), dmg]);
    rows.push([t('inv.stat.attacksPerSecond'), formatNumber(computeStat(weapon.attacksPerSecond, mods, 'attackSpeed', ['attack']), 2)]);
    const crit = critStats(mechanics, {
      critChance: computeStat(weapon.critChance, mods, 'critChance', ['attack']),
      critMultiplier: computeStat(content.combat.critMultiplierBase, mods, 'critMultiplier', ['attack']),
    });
    rows.push([t('inv.stat.critChance'), `${formatNumber(crit.critChance * 100, 1)}% ×${formatNumber(crit.critMultiplier, 2)}`]);
    rows.push([t('inv.stat.movementSpeed'), String(Math.round(deriveStat(source, 'movementSpeed')))]);
    // Keystone-only stats: shown only when they differ from the default.
    const leech = leechStats(mechanics);
    if (leech) {
      const cap = Number.isFinite(leech.maxPerSecond) ? t('inv.stat.leechCap', { pct: fmt(leech.maxPerSecond, 'pct') }) : '';
      rows.push([t('inv.stat.lifeLeech'), `${fmt(leech.fraction, 'pct')}${cap}`]);
    }
    const taken = computeStat(1, mods, 'damageTaken');
    if (taken !== 1) rows.push([t('inv.stat.damageTaken'), `×${formatNumber(taken, 2)}`]);
    const rowH = Math.min(24, Math.floor((this.scale.height - y - 60) / rows.length));
    rows.forEach(([name, value], i) => {
      const rowY = y + 30 + i * rowH;
      if (i % 2 === 0) this.root.add(this.add.rectangle(x + w / 2, rowY + rowH / 2, w + 12, rowH, UI.gold, 0.1));
      const valueLabel = fitText(label(this, x + w, rowY, value, UI.size.small, UI.text, true).setOrigin(1, 0), w * 0.58, rowH);
      this.root.add(fitText(label(this, x, rowY, name, UI.size.small, UI.muted), w - valueLabel.width - 8, rowH));
      this.root.add(valueLabel);
    });
  }

  private setHover(hover: Selection): void {
    this.hover = hover;
    // On wide screens hovering previews an item; overlays only follow taps. The crafting panel stays on the selection.
    if (!this.detailsArea.overlay && this.tab !== 'craft') this.buildDetails();
  }

  private setTab(tab: InventoryTab): void {
    if (tab === this.tab || (tab === 'craft' && !SHOW_CRAFT_TAB)) return;
    // Leave the crafting selection behind so a second tap cannot equip it.
    if (tab === 'mail' || this.tab === 'mail' || this.tab === 'craft') this.selection = undefined;
    this.tab = tab;
    this.message = '';
    this.craftAffix = undefined;
    this.craftFlash = undefined;
    this.build();
  }

  private buildCraftDetails(): void {
    const area = this.detailsArea;
    const item = this.itemFor(this.selection);
    if (!item) {
      if (!area.overlay) {
        this.details.add(makeFrame(this, area.x + area.w / 2, area.y + area.h / 2, area.w, area.h, 'panel'));
        this.details.add(
          label(this, area.x + area.w / 2, area.y + area.h / 2, t('craft.pickItem'), UI.size.small, UI.muted)
            .setOrigin(0.5)
            .setAlign('center')
            .setWordWrapWidth(area.w - 32),
        );
      }
      return;
    }
    // Block clicks through the gaps between controls to the stash underneath.
    if (area.overlay) this.details.add(this.add.rectangle(area.x, area.y, area.w, area.h, 0, 0).setOrigin(0).setInteractive());
    const owner = this.character;
    const flash = this.craftFlash;
    this.craftFlash = undefined;
    buildCraftPanel(this, this.details, {
      area,
      item,
      profile: this.app.profile,
      data: CRAFT_DATA,
      resourceId: owner ? getClass(content, owner.classId).resource.id : undefined,
      affixIndex: this.craftAffix !== undefined && this.craftAffix < item.affixes.length ? this.craftAffix : undefined,
      flash,
      closable: area.overlay,
      onPickAffix: (index) => {
        this.craftAffix = index;
        this.buildDetails();
      },
      onCraft: (op) => this.craft(item, op),
    });
    if (area.overlay) {
      this.details.add(
        makeButton(this, area.x + area.w - 20, area.y + 20, 30, 30, '✕', () => {
          this.selection = undefined;
          this.craftAffix = undefined;
          this.build();
        }),
      );
    }
  }

  private craft(item: Item, op: CraftOp): void {
    const index = AFFIX_OPS.has(op) ? this.craftAffix : undefined;
    // Same seeding as other client-side rolls (arena rewards): a fresh seed per craft.
    const rng = createRng((Math.random() * 2 ** 32) >>> 0);
    const result = applyCraft(this.app.profile, item.id, op, index === undefined ? {} : { index }, rng, CRAFT_DATA);
    if (!result.ok) {
      // The button is disabled when canCraft fails, so this only happens if the profile changed underneath.
      this.buildDetails();
      return;
    }
    this.app.save();
    this.app.audio.play('craft');
    const crafted = result.item;
    const lines = op === 'rerollAffix' || op === 'rerollValues' ? (index === undefined ? [] : [index]) : changedAffixes(item.affixes, crafted.affixes);
    this.craftFlash = { lines, title: crafted.rarity !== item.rarity, spent: result.cost };
    // A rerolled affix stays picked (same kind keeps its place); removing or adding affixes shifts the positions.
    if (op !== 'rerollAffix' && op !== 'rerollValues') this.craftAffix = undefined;
    this.build();
  }

  private itemFor(sel: Selection): Item | undefined {
    if (!sel) return undefined;
    if (sel.where === 'stash') return this.app.profile.stash.items.find((i) => i.id === sel.id);
    if (sel.where === 'overflow') return this.app.profile.stash.overflow.find((i) => i.id === sel.id);
    return this.character?.equipment[sel.slot];
  }

  private buildDetails(): void {
    this.details?.destroy();
    this.details = this.add.container(0, 0).setDepth(50);
    if (this.tab === 'craft') {
      this.buildCraftDetails();
      return;
    }
    const area = this.detailsArea;
    const shown = (!area.overlay && this.hover && this.itemFor(this.hover) ? this.hover : this.selection) as Selection;
    const item = this.itemFor(shown);
    if (!item) {
      if (!area.overlay) {
        this.details.add(makeFrame(this, area.x + area.w / 2, area.y + area.h / 2, area.w, area.h, 'panel'));
        const cx = area.x + area.w / 2;
        const cy = area.y + area.h / 2;
        const empty = this.tab === 'items' && !this.app.profile.stash.items.length && !Object.values(this.character?.equipment ?? {}).some(Boolean);
        const title = empty ? t('inv.emptyStash') : this.tab === 'mail' ? t('inv.mail', { count: this.app.profile.stash.overflow.length }) : t('inv.stash');
        const hint = this.message || (this.tab === 'mail' ? t('inv.clickToSelect') : empty ? t('inv.findGear') : t('inv.emptyHint'));
        this.details.add(this.sunSeal(cx, cy - area.h * 0.14, Math.min(area.w * 0.23, area.h * 0.17, 92)));
        this.details.add(fitText(heading(this, cx, cy + area.h * 0.12, title, this.phone ? 19 : 26).setOrigin(0.5), area.w - 24));
        this.details.add(label(this, cx, cy + area.h * 0.12 + (this.phone ? 18 : 26), hint, this.phone ? 14 : 16, UI.muted)
          .setOrigin(0.5, 0).setAlign('center').setWordWrapWidth(area.w - 24));
      }
      return;
    }
    const owner = this.character;
    const tooltip = describeItem(item, itemsData, owner ? getClass(content, owner.classId).resource.id : undefined);
    const phone = this.phone;
    const pad = phone ? 10 : 16;
    const x = area.x + pad;
    let y = area.y + pad;
    const w = area.w - pad * 2;
    // Overlays keep their top right corner for the close cross.
    const split = area.overlay && area.w >= 490;
    const titleW = split ? Math.floor(w * 0.39) : w - (area.overlay ? 62 : 0);
    const titleX = split ? x + titleW / 2 : area.x + area.w / 2;
    const linesX = split ? x + titleW + 18 : x;
    const linesW = split ? w - titleW - 52 : w;
    const buttonH = 40;
    const parts: Phaser.GameObjects.GameObject[] = [];
    const color = tooltip.rarity === 'unique' ? '#ffad65' : UI.rarity[tooltip.rarity];
    const base = itemsData.bases[item.baseId];
    if (base && !phone && (split || area.h >= 570)) {
      const size = split ? Math.max(40, Math.min(112, area.h - 162)) : Math.min(142, Math.floor(area.h * 0.2));
      parts.push(this.sunSeal(titleX, y + size / 2, size * 0.48));
      parts.push(this.add.image(titleX, y + size / 2, itemIcon(this, base, item.rarity, true)).setDisplaySize(size, size));
      y += size + 12;
    }
    const title = (phone
      ? label(this, titleX, y, tooltip.title, 16, color, true)
      : heading(this, titleX, y, tooltip.title, 27).setFill(color)
    ).setOrigin(0.5, 0);
    if (phone) title.setWordWrapWidth(titleW).setAlign('center');
    else fitText(title, titleW);
    parts.push(title);
    y += Math.max(title.height, phone ? 20 : 26);
    if (tooltip.subtitle) {
      const subtitle = label(this, titleX, y, tooltip.subtitle, UI.size.small, color).setOrigin(0.5, 0);
      parts.push(phone ? subtitle.setWordWrapWidth(titleW) : fitText(subtitle, titleW));
      y += phone ? subtitle.height + 1 : 20;
    }
    parts.push(label(this, titleX, y, upper(rarityLabel(tooltip.rarity)), phone ? UI.size.small : 12, color).setOrigin(0.5, 0));
    y += phone ? 19 : 22;
    const buttonsY = area.y + area.h - pad - buttonH / 2 - (phone ? 0 : 2);
    const message = this.message ? label(this, area.x + area.w / 2, buttonsY - buttonH / 2 - 5, this.message, UI.size.small, UI.danger).setOrigin(0.5, 1) : undefined;
    if (phone) message?.setWordWrapWidth(w).setAlign('center');
    else if (message) fitText(message, w);
    const textBottom = buttonsY - buttonH / 2 - (phone ? 6 : 10) - (message ? message.height + 5 : 0);

    // Share the space beside long affix lists with base stats and level requirements.
    const lines = split && phone ? tooltip.lines.filter(line => line.kind !== 'meta' && line.kind !== 'base') : tooltip.lines;
    if (split && phone) {
      for (const line of tooltip.lines) {
        if (line.kind !== 'base' && line.kind !== 'meta') continue;
        const warning = line.kind === 'meta' && levelTooLow(item, owner?.level ?? 1, itemsData);
        const stat = label(this, titleX, y, line.text, UI.size.small, warning ? UI.danger : LINE_TONE[line.kind])
          .setOrigin(0.5, 0).setAlign('center').setWordWrapWidth(titleW);
        parts.push(stat);
        y += stat.height + 1;
      }
      const size = Math.min(112, textBottom - y - 8);
      if (base && size >= TOUCH_MIN) {
        for (const part of parts) {
          if (part instanceof Phaser.GameObjects.Text) part.y += size + 8;
        }
        const cy = area.y + pad + size / 2;
        parts.push(this.sunSeal(titleX, cy, size * 0.48));
        parts.push(this.add.image(titleX, cy, itemIcon(this, base, item.rarity, true)).setDisplaySize(size, size));
      }
    }
    if (split) y = area.y + pad;
    const linesTop = y;
    const headerParts = parts.length;
    const layoutLines = (details: boolean): void => {
      let lastKind = '';
      for (const line of lines) {
        if (lastKind && line.kind !== lastKind) {
          parts.push(this.add.rectangle(linesX + linesW / 2, y + (phone ? 1 : 4), linesW * 0.85, 1, 0x885635));
          y += phone ? 3 : 10;
        }
        lastKind = line.kind;
        const tooHigh = line.kind === 'meta' && levelTooLow(item, this.character?.level ?? 1, itemsData);
        const tone = tooHigh ? UI.danger : line.kind === 'meta' ? UI.muted : (LINE_TONE[line.kind] ?? UI.text);
        const bold = line.kind === 'affix' || line.kind === 'unique' || line.kind === 'effect';
        const text = label(this, linesX, y, line.text, phone ? UI.size.small : line.kind === 'meta' ? 13 : 16, tone, bold).setWordWrapWidth(linesW);
        parts.push(text);
        y += text.height + (phone && !details ? 0 : 1);
        if (line.detail && details) {
          parts.push(label(this, linesX + 8, y, line.detail, phone ? UI.size.small : 12, UI.muted));
          y += phone ? 19 : 15;
        }
        if (!phone) y += 6;
      }
    };
    layoutLines(true);
    // Too long to stay readable when shrunk (uniques on a phone): drop the tier detail lines first. Phones drop them
    // before shrinking at all (text already at the style guide minimum).
    if (y > textBottom && (textBottom - area.y) / (y - area.y) < (phone ? 1 : TOOLTIP_DETAIL_MIN_SCALE)) {
      for (const o of parts.splice(headerParts)) o.destroy();
      y = linesTop;
      layoutLines(false);
    }

    // Actions (only for the selected item, not a hover preview).
    const isSelected = sameSelection(shown, this.selection);
    if (phone && isSelected && !area.overlay && y > textBottom) {
      message?.destroy();
      for (const part of parts) part.destroy();
      const margin = this.scale.height - area.y - area.h;
      this.detailsArea = { ...area, x: margin, w: this.scale.width - 2 * margin, overlay: true };
      this.buildDetails();
      return;
    }
    const body = this.add.container(0, 0, parts.splice(0));
    if (!phone && y > textBottom && y > area.y) {
      const s = Math.max(0.6, (textBottom - area.y) / (y - area.y));
      body.setScale(s).setPosition((area.x + area.w / 2) * (1 - s), area.y * (1 - s));
    }
    parts.push(body);
    if (message) parts.push(message);
    if (isSelected && this.selection?.where === 'stash') {
      const id = this.selection.id;
      const bw = (w - 10) * (phone ? 0.45 : 0.5);
      parts.push(makeButton(this, x + bw / 2, buttonsY, bw, buttonH, t('inv.equip'), () => this.equip(id), 'primary'));
      parts.push(makeButton(this, x + (w + bw + 10) / 2, buttonsY, w - bw - 10, buttonH, t('inv.salvage', { value: itemsData.rules.salvage[item.rarity] }), () => this.salvage(item), 'danger'));
    } else if (isSelected && this.selection?.where === 'overflow') {
      const id = this.selection.id;
      parts.push(makeButton(this, area.x + area.w / 2, buttonsY, Math.min(200, w), buttonH, t('inv.claim'), () => this.claim(id), 'primary'));
    } else if (isSelected && this.selection?.where === 'equip') {
      const slot = this.selection.slot;
      parts.push(makeButton(this, area.x + area.w / 2, buttonsY, Math.min(200, w), buttonH, t('inv.unequip'), () => this.unequip(slot)));
    } else {
      parts.push(label(this, area.x + area.w / 2, buttonsY, t('inv.clickToSelect'), phone ? UI.size.small : 12, UI.muted).setOrigin(0.5));
    }

    const panelH = area.overlay ? Math.min(area.h, buttonsY - area.y + (phone ? buttonH / 2 + pad : 34)) : area.h;
    const frame = makeFrame(this, area.x + area.w / 2, area.y + panelH / 2, area.w, panelH, 'panel');
    this.details.add(frame);
    if (area.overlay) {
      frame.setInteractive();
      const close = makeButton(this, area.x + area.w - 24, area.y + 24, 36, 36, '✕', () => {
        this.selection = undefined;
        this.message = '';
        this.build();
      });
      parts.push(close);
    }
    this.details.add(parts);
  }

  private isDoubleClick(key: string): boolean {
    const now = this.elapsed;
    const double = this.lastClick.key === key && now - this.lastClick.time < 0.35;
    this.lastClick = { key, time: now };
    return double;
  }

  /** Craft tab: picking an item never equips; a new item drops the picked affix. */
  private pickForCraft(selection: Selection): void {
    if (!sameSelection(selection, this.selection)) this.craftAffix = undefined;
    this.selection = selection;
    this.build();
  }

  private clickStash(id: string): void {
    this.message = '';
    if (this.tab === 'craft') {
      this.pickForCraft({ where: 'stash', id });
      return;
    }
    if (this.isDoubleClick(`s:${id}`)) {
      this.equip(id);
      return;
    }
    this.selection = { where: 'stash', id };
    this.build();
  }

  /** Mail tab: select, or double click / tap to claim at once. */
  private clickOverflow(id: string): void {
    this.message = '';
    if (this.isDoubleClick(`o:${id}`)) {
      this.claim(id);
      return;
    }
    this.selection = { where: 'overflow', id };
    this.build();
  }

  private clickEquip(slot: EquipSlot): void {
    this.message = '';
    if (!this.character?.equipment[slot]) {
      this.selection = undefined;
      this.build();
      return;
    }
    if (this.tab === 'craft') {
      this.pickForCraft({ where: 'equip', slot });
      return;
    }
    if (this.isDoubleClick(`e:${slot}`)) {
      this.unequip(slot);
      return;
    }
    this.selection = { where: 'equip', slot };
    this.build();
  }

  private equip(itemId: string): void {
    const character = this.character;
    if (!character) return;
    const classDef = getClass(content, character.classId);
    const error = equipFromStash(this.app.profile, character.id, itemId, classDef.weaponType, itemsData);
    this.afterChange(error);
  }

  private unequip(slot: EquipSlot): void {
    const error = unequipToStash(this.app.profile, this.characterId, slot, itemsData);
    this.afterChange(error);
  }

  private claim(itemId: string): void {
    this.afterChange(claimOverflow(this.app.profile, itemId, itemsData));
  }

  private salvage(item: Item): void {
    const run = (): void => {
      salvageFromStash(this.app.profile, item.id, itemsData);
      this.afterChange(null);
    };
    // Valuable items ask first.
    if (item.rarity === 'normal' || item.rarity === 'magic') run();
    else confirmDialog(this, t('inv.salvageConfirm', { name: itemName(item) }), t('inv.salvageButton'), run);
  }

  private afterChange(error: InventoryError | null): void {
    if (error) {
      this.message = t(ERROR_KEY[error]);
    } else {
      this.message = '';
      this.selection = undefined;
      this.app.audio.play('coin', 0.7, 0.8);
      this.app.save();
    }
    this.build();
  }

  private back(): void {
    if (this.tab === 'craft' && this.character) {
      this.setTab('items');
      return;
    }
    this.scene.start('main-menu');
  }
}
