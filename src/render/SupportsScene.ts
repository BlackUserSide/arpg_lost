import * as Phaser from 'phaser';
import { SALVAGE_CURRENCY } from '../core/items/inventory';
import { heroMechanics } from '../core/progression/hero';
import { findCharacter, type CharacterRecord } from '../core/progression/profile';
import {
  salvageSupport,
  socketedSupports,
  socketCandidates,
  socketSupport,
  supportInSlot,
  supportSalvageValue,
  unsocketSupport,
  validateSockets,
  type SupportOwner,
} from '../core/supports/tab';
import type { SupportData, SupportDef, SupportItem } from '../core/supports/types';
import { actionCost, classSkillProgress, deriveFromMechanics, getClass, type ActionSet } from '../core/world/world';
import type { ActionDef, ClassDef } from '../core/world/content';
import { content } from '../data';
import { itemsData } from '../data/items';
import { passiveTree } from '../data/passives';
import { getApp, type App } from './app';
import { skillIcon } from './hudIcons';
import { getLocale, t } from '../i18n';
import { skillName, supportDescription, supportName } from './contentText';
import { num, shardsWord } from './passiveText';
import { formatCost, resourceText } from './resourceText';
import { supportIcon, tierColor } from './supportIcons';
import {
  compatibleSkillNames,
  costMultiplierText,
  describeSupportBonus,
  describeSupportTier,
  salvageSupportError,
  socketError,
  supportGroupLabel,
  supportTitle,
  tierLabel,
} from './supportText';
import { actionFrameTexture, confirmDialog, fadeIn, fitText, frameTexture, heading, label, makeButton, makeCard, makeFrame, TOUCH_MIN, UI, uiMetrics } from './ui';
import { scrollDetails } from './scrollDetails';

// Skill modifiers screen (docs/design/skill-modifiers.md): the hero's supports tab and the 3 class skills with their
// slots. Select-then-act so it works by touch: tap a support, then a compatible slot (incompatible slots are
// disabled); tap a skill for its details. Hover only previews (desktop). Every rule is a core call (socketSupport,
// unsocketSupport, salvageSupport); this file only draws, forwards intents and saves.

export interface SupportsSceneData {
  characterId: string;
  /** Hub screen to return to. */
  returnTo?: 'main-menu' | 'inventory';
}

type Selection = { kind: 'support'; id: string } | { kind: 'skill'; id: string } | undefined;

/** Display order of the groups in the tab. */
const GROUP_ORDER: Record<SupportDef['group'], number> = { melee: 0, projectile: 1, spell: 2, general: 3 };
const TARGET = 0xffd07a;
const AFFIX_TEXT = '#8fb3ff';
/** Shortest details panel under the grid (px); below this the details open over the grid. */
const DETAILS_MIN_H = 190;
/** Room kept under the grid for the short hint when the details open over it (px). */
const SHORT_HINT_H = 46;

/** A support item with its def (unknown defs are dropped by the save loader, but stay safe here). */
interface Owned {
  item: SupportItem;
  def: SupportDef;
}

export class SupportsScene extends Phaser.Scene {
  private app!: App;
  private characterId = '';
  private returnTo: 'main-menu' | 'inventory' = 'main-menu';
  private selection: Selection;
  private hover: Selection;
  private message = '';
  /** Message tone: errors in red, confirmations in gold. */
  private messageTone: 'error' | 'info' = 'error';
  /** Slot that just received a support (pulses once after the rebuild). */
  private justSocketed: string | undefined;
  private root!: Phaser.GameObjects.Container;
  private details!: Phaser.GameObjects.Container;
  private detailsArea = { x: 0, y: 0, w: 0, h: 0, overlay: false };
  private compact = false;

  constructor() {
    super('supports');
  }

  init(data: Partial<SupportsSceneData>): void {
    if (data.characterId) this.characterId = data.characterId;
    this.returnTo = data.returnTo ?? 'main-menu';
    this.selection = undefined;
    this.hover = undefined;
    this.message = '';
    this.justSocketed = undefined;
  }

  create(): void {
    this.app = getApp(this);
    this.cameras.main.setBackgroundColor(UI.bg);
    const character = this.character;
    const data = this.supportData;
    if (character && data && validateSockets(character, getClass(content, character.classId), data).length > 0) this.app.save();
    this.build();
    fadeIn(this);
    const rebuild = (): void => this.build();
    this.scale.on('resize', rebuild);
    this.input.keyboard?.on('keydown-ESC', () => {
      if (this.selection) {
        this.selection = undefined;
        this.message = '';
        this.build();
      } else this.back();
    });
    this.events.once('shutdown', () => this.scale.off('resize', rebuild));
  }

  private get character(): CharacterRecord | undefined {
    return findCharacter(this.app.profile, this.characterId);
  }

  /** Support rules and defs (Content.supports). */
  private get supportData(): SupportData | undefined {
    return content.supports;
  }

  private owned(character: CharacterRecord, data: SupportData): Owned[] {
    const list: Owned[] = [];
    for (const item of character.supports) {
      const def = data.supports[item.defId];
      if (def) list.push({ item, def });
    }
    // Alphabetical in the current language within a group.
    const locale = getLocale();
    const names = new Map(list.map((o) => [o.def.id, supportName(o.def.id)]));
    return list.sort(
      (a, b) =>
        GROUP_ORDER[a.def.group] - GROUP_ORDER[b.def.group] ||
        (names.get(a.def.id) ?? '').localeCompare(names.get(b.def.id) ?? '', locale) ||
        b.item.tier - a.item.tier ||
        a.item.id.localeCompare(b.item.id),
    );
  }

  /** Effective skills without and with the socketed supports (passives and skill levels in both): for costs. */
  private skillSets(character: CharacterRecord, classDef: ClassDef): { base: ActionSet; current: ActionSet; mechanics: ReturnType<typeof heroMechanics> } {
    const mechanics = heroMechanics(character, passiveTree, itemsData);
    const skillProgress = content.skillLevels ? classSkillProgress(classDef, character.skills, content.skillLevels.rules) : {};
    const base = deriveFromMechanics(content, classDef, { mechanics, skillProgress, supports: {} }).actions;
    const current = deriveFromMechanics(content, classDef, { mechanics, skillProgress, supports: socketedSupports(character) }).actions;
    return { base, current, mechanics };
  }

  private build(): void {
    // The target slots pulse forever: stop those tweens with the objects they animate.
    this.tweens.killAll();
    this.hover = undefined;
    this.root?.destroy();
    this.details?.destroy();
    this.root = this.add.container(0, 0);
    const character = this.character;
    const data = this.supportData;
    if (!character || !data) {
      this.back();
      return;
    }
    const classDef = getClass(content, character.classId);
    const { width, height } = this.scale;
    const metrics = uiMetrics(width, height, width < 1100 || height < 600);
    const compact = metrics.compact;
    const phone = metrics.phone;
    this.compact = compact;
    // Phones: the same slim header as the inventory (the panels below keep this screen's own sizes).
    const m = phone ? metrics.margin : compact ? 10 : 24;
    const titleH = phone ? metrics.headerH : compact ? 44 : 64;

    const title = heading(this, m + 4, compact ? 6 : 12, t('supports.title'), phone ? metrics.screenTitle : compact ? 24 : 34);
    this.root.add(title);
    const shards = this.app.profile.currency[SALVAGE_CURRENCY] ?? 0;
    const summary = label(this, title.x + title.width + 14, title.y + title.height - (phone ? 18 : compact ? 20 : 26), t('supports.header', { name: character.name, shards: shardsWord(shards) }), UI.size.small, UI.goldBrightText);
    const backW = phone ? 84 : 110;
    this.root.add(fitText(summary, width - m - backW - summary.x - 10, titleH - 4));
    this.root.add(makeButton(this, width - m - backW / 2, titleH / 2 + (compact ? 0 : 4), backW, phone ? metrics.headerButtonH : compact ? 36 : 42, t('common.back'), () => this.back()));

    const top = titleH + (compact ? 0 : 6);
    const avail = height - top - m;
    const gap = compact ? 8 : 16;

    const skillsW = Math.round(compact ? Phaser.Math.Clamp(width * 0.4, 270, 360) : 430);

    // Right: the tab grid, details under it (or over it when there is no room).
    const rightX = m + skillsW + gap;
    const rightW = width - m - rightX;
    const tight = phone && avail < 300 && rightW < 350;
    const cellGap = tight ? 0 : phone ? 2 : compact ? 4 : 6;
    const gridPadding = phone ? 16 : 28;
    const cols = rightW >= 468 ? 10 : rightW >= 350 ? 8 : 6;
    const rows = Math.ceil(data.rules.tabSize / cols);
    const shortGrid = tight && character.supports.length > 0 && avail < rows * TOUCH_MIN + 34;
    const headerH = shortGrid ? 22 : tight ? 26 : compact ? 30 : 40;
    const footer = shortGrid ? 4 : tight ? 8 : 18;
    // As wide as the column allows, but the whole grid stays on screen (short landscape phones), with room under it
    // for the two-line hint when the details have to open over the grid.
    const gridHeight = (c: number): number => headerH + rows * (c + cellGap) - cellGap + footer;
    let cell = Math.floor(Math.min(compact ? 48 : 72, (rightW - gridPadding - (cols - 1) * cellGap) / cols));
    if (avail - gridHeight(cell) - gap < DETAILS_MIN_H) cell = Math.min(cell, Math.floor((avail - SHORT_HINT_H - headerH - footer + cellGap) / rows - cellGap));
    if (character.supports.length) cell = Math.max(TOUCH_MIN - cellGap, cell);
    const gridH = gridHeight(cell);
    // Keep the full touch grid and use the skills heading for instructions on short phones.
    const hintAboveSkills = phone && avail - gridH < SHORT_HINT_H;
    this.buildSkills(character, classDef, data, m, top, skillsW, avail, hintAboveSkills);
    this.buildTab(character, data, rightX, top, rightW, gridH, cols, cell, cellGap, headerH);

    const detailsTop = top + gridH + gap;
    const detailsH = avail - gridH - gap;
    this.detailsArea = detailsH >= DETAILS_MIN_H ? { x: rightX, y: detailsTop, w: rightW, h: detailsH, overlay: false } : { x: rightX, y: top, w: rightW, h: avail, overlay: true };
    if (this.detailsArea.overlay && !this.selection) {
      const hint = character.supports.length === 0 ? t('supports.hintEmptyShort') : t('supports.hintShort');
      const text = this.message || hint;
      const color = this.message ? this.messageColor() : UI.muted;
      const x = hintAboveSkills ? m + skillsW / 2 : rightX + rightW / 2;
      const y = hintAboveSkills ? top + 4 : top + gridH + (tight ? 2 : 10);
      this.root.add(label(this, x, y, text, UI.size.small, color).setOrigin(0.5, 0).setAlign('center').setWordWrapWidth((hintAboveSkills ? skillsW : rightW) - 20));
    }
    this.buildDetails();
  }

  // ---- Skills -----------------------------------------------------------------------------------------

  private buildSkills(character: CharacterRecord, classDef: ClassDef, data: SupportData, x: number, y: number, w: number, h: number, hintAboveSkills: boolean): void {
    const compact = this.compact;
    this.root.add(makeFrame(this, x + w / 2, y + h / 2, w, h, 'panel'));
    const headerH = hintAboveSkills ? 38 : compact ? 30 : 42;
    if (!hintAboveSkills || this.selection) this.root.add(heading(this, x + w / 2, y + headerH / 2, t('supports.skills'), compact ? 19 : 25).setOrigin(0.5));
    const resource = resourceText(classDef.resource.id);
    const { base, current, mechanics } = this.skillSets(character, classDef);
    const skills = classDef.skills;
    const rowGap = compact ? 6 : 10;
    const rowH = Math.floor((h - headerH - 12 - rowGap * (skills.length - 1)) / Math.max(1, skills.length));
    const slots = data.rules.slotsPerSkill;
    const slotS = Math.floor(Math.min(compact ? 44 : 62, rowH - (compact ? 14 : 22), (w - 24) * 0.2));
    const slotGap = compact ? 6 : 10;
    const selected = this.selectedSupport(character);

    skills.forEach((skill, i) => {
      const rowY = y + headerH + 4 + i * (rowH + rowGap);
      const cy = rowY + rowH / 2;
      const rowW = w - 20;
      const isSkillSelected = this.selection?.kind === 'skill' && this.selection.id === skill.id;
      const card = makeCard(this, x + w / 2, cy, rowW, rowH, isSkillSelected, () => this.clickSkill(skill.id));
      card.on('pointerover', () => this.setHover({ kind: 'skill', id: skill.id })).on('pointerout', () => this.setHover(undefined));
      this.root.add(card);
      const spacious = !compact && rowH >= 160;
      const iconS = Math.min(rowH - 16, compact ? 35 : 56);
      const skillY = spacious ? rowY + 41 : cy;
      const slotY = spacious ? rowY + rowH - 44 : cy;
      const left = x + 10 + 10;
      const iconX = left + iconS / 2 + (compact ? 0 : 5);
      this.root.add(this.add.image(iconX, skillY, actionFrameTexture(this, iconS)));
      this.root.add(this.add.image(iconX, skillY, skillIcon(this, skill.id)).setDisplaySize(iconS - 7, iconS - 7));
      const textX = left + iconS + (compact ? 5 : 18);
      const slotsLeft = x + w - 10 - 10 - slots * slotS - (slots - 1) * slotGap;
      const textW = (spacious ? x + w - 20 : slotsLeft) - textX - 6;
      // Text block (name, cost, socketed supports) stacked and centred in the row, so lines never overlap whatever
      // the language: a long name first drops to the small size (may wrap), then to one shrunk line if still too tall.
      const room = rowH - 10;
      const name = label(this, textX, 0, skillName(skill.id), compact ? UI.size.body : UI.size.heading, UI.goldBrightText, true).setWordWrapWidth(textW);
      if (name.height > (compact ? 24 : 28)) name.setFontSize(UI.size.small);
      // One long word cannot wrap (German compounds): shrink it so it never runs under the slots.
      if (name.width > textW) fitText(name.setWordWrapWidth(null), textW);
      const baseAction = base.skills[i] ?? skill;
      const action = current.skills[i] ?? skill;
      const cost = label(this, textX, 0, this.costLine(baseAction, action, mechanics, resource), UI.size.small, UI.muted).setWordWrapWidth(textW);
      if (cost.width > textW) fitText(cost.setWordWrapWidth(null), textW);
      // Socketed supports by name, when the row has room for a line.
      const names = Array.from({ length: slots }, (_, s) => supportInSlot(character, skill.id, s)).flatMap((item) => (item && data.supports[item.defId] ? [supportTitle(data.supports[item.defId]!, item.tier)] : []));
      let socketed: Phaser.GameObjects.Text | undefined =
        names.length > 0 && rowH >= 96 ? label(this, spacious ? left + 4 : textX, 0, names.join('  ·  '), UI.size.small, UI.goldText).setWordWrapWidth(spacious ? slotsLeft - left - 16 : textW) : undefined;
      const gapY = 2;
      const blockH = (): number => name.height + gapY + cost.height + (socketed ? gapY + 2 + socketed.height : 0);
      if (socketed && (spacious ? socketed.height > slotS : blockH() > room)) {
        socketed.destroy();
        socketed = undefined;
      }
      if (blockH() > room) fitText(name.setWordWrapWidth(null), textW);
      let ty = skillY - (spacious ? name.height + gapY + cost.height : blockH()) / 2;
      name.setY(ty);
      ty += name.height + gapY;
      cost.setY(ty);
      ty += cost.height + gapY + 2;
      if (spacious) {
        const ruleY = slotY - slotS / 2 - 7;
        this.root.add(this.add.rectangle(x + w / 2, ruleY, rowW - 30, 1, UI.gold, 0.4));
        if (!socketed) {
          const matches = socketCandidates(character, skill, data);
          const valid = selected && matches.some(item => item.id === selected.id);
          const hint = selected ? t(valid ? 'supports.accepts' : 'supports.rejects') : t('supports.matches', { count: matches.length });
          this.root.add(label(this, left + 4, slotY, hint, 15, valid ? UI.goldBrightText : UI.muted, !!valid)
            .setOrigin(0, 0.5).setWordWrapWidth(slotsLeft - left - 16));
        }
      }
      socketed?.setY(spacious ? slotY - socketed.height / 2 : ty);
      this.root.add([name, cost, ...(socketed ? [socketed] : [])]);

      for (let s = 0; s < slots; s++) {
        const sx = slotsLeft + slotS / 2 + s * (slotS + slotGap);
        this.buildSlot(character, classDef, data, skill, s, sx, slotY, slotS, selected);
      }
    });
  }

  /** "Mana: 20 → 29": cost before and after the socketed supports (rounded, see formatCost). */
  private costLine(baseAction: ActionDef, action: ActionDef, mechanics: ReturnType<typeof heroMechanics>, resourceName: string): string {
    const before = actionCost(mechanics, baseAction.resourceCost);
    const after = actionCost(mechanics, action.resourceCost);
    const pool = after.pool === 'life' ? t('supports.lifePool') : resourceName;
    if (after.amount <= 0) return t('supports.costFree', { pool });
    const a = formatCost(before.amount);
    const b = formatCost(after.amount);
    return a === b && Math.abs(before.amount - after.amount) < 1e-9 ? t('supports.cost', { pool, value: b }) : t('supports.costChange', { pool, before: a, after: b });
  }

  private selectedSupport(character: CharacterRecord): SupportItem | undefined {
    const sel = this.selection;
    return sel?.kind === 'support' ? character.supports.find((s) => s.id === sel.id) : undefined;
  }

  /** Whether socketing `supportId` into the slot would succeed: core decides, on a throwaway copy of the tab. */
  private canSocket(character: CharacterRecord, classDef: ClassDef, data: SupportData, supportId: string, skillId: string, slot: number): boolean {
    const probe: SupportOwner = { supports: character.supports.map((s) => (s.socket ? { ...s, socket: { ...s.socket } } : { id: s.id, defId: s.defId, tier: s.tier })) };
    return socketSupport(probe, supportId, skillId, slot, classDef, data) === null;
  }

  private buildSlot(character: CharacterRecord, classDef: ClassDef, data: SupportData, skill: ActionDef, slot: number, x: number, y: number, size: number, selected: SupportItem | undefined): void {
    const item = supportInSlot(character, skill.id, slot);
    const def = item ? data.supports[item.defId] : undefined;
    const key = `${skill.id}#${slot}`;
    const holdsSelected = selected !== undefined && item?.id === selected.id;
    // With a support picked: compatible slots invite a tap, the rest are disabled.
    const target = selected !== undefined && !holdsSelected && this.canSocket(character, classDef, data, selected.id, skill.id, slot);
    const disabled = selected !== undefined && !holdsSelected && !target;
    const parts: Phaser.GameObjects.GameObject[] = [];
    if (disabled) {
      // Consume taps here instead of selecting the skill card underneath.
      parts.push(this.add.image(x, y, frameTexture(this, size, size, 'card')).setAlpha(0.35), this.add.zone(x, y, size, size).setInteractive());
    } else {
      const card = makeCard(this, x, y, size, size, holdsSelected || (this.selection?.kind === 'support' && item?.id === this.selection.id), () => this.clickSlot(skill.id, slot));
      if (item) card.on('pointerover', () => this.setHover({ kind: 'support', id: item.id })).on('pointerout', () => this.setHover(undefined));
      parts.push(card);
    }
    if (item && def) {
      parts.push(this.add.image(x, y, supportIcon(this, def, item.tier)).setDisplaySize(size - 4, size - 4).setAlpha(disabled ? 0.35 : 1));
    } else {
      const socket = this.add.graphics().setPosition(x, y);
      socket.fillStyle(0x100b08, 0.9).fillCircle(0, 0, size * 0.33);
      socket.lineStyle(1.5, target ? TARGET : 0xba8556).strokeCircle(0, 0, size * 0.31);
      socket.lineStyle(2, target ? TARGET : 0xffda97);
      socket.lineBetween(-size * 0.12, 0, size * 0.12, 0).lineBetween(0, -size * 0.12, 0, size * 0.12);
      parts.push(socket.setAlpha(disabled ? 0.22 : target ? 1 : 0.65));
    }
    if (target) {
      // Pulsing amber outline on every slot the picked support can go into.
      const ring = this.add.circle(x, y, size * 0.39, TARGET, 0.1).setStrokeStyle(2, TARGET);
      this.tweens.add({ targets: ring, alpha: 0.64, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      parts.push(ring);
    }
    this.root.add(parts);
    if (this.justSocketed === key) {
      this.justSocketed = undefined;
      const flash = this.add.rectangle(x, y, size, size, 0xfff0c0, 0.6).setBlendMode(Phaser.BlendModes.ADD);
      this.root.add(flash);
      this.tweens.add({ targets: flash, alpha: 0, scale: 1.3, duration: 380, ease: 'Quad.easeOut', onComplete: () => flash.destroy() });
    }
  }

  // ---- Tab --------------------------------------------------------------------------------------------

  private buildTab(character: CharacterRecord, data: SupportData, x: number, y: number, w: number, h: number, cols: number, cell: number, cellGap: number, headerH: number): void {
    this.root.add(makeFrame(this, x + w / 2, y + h / 2, w, h, 'panel'));
    const owned = this.owned(character, data);
    this.root.add(heading(this, x + 16, y + headerH / 2, t('supports.tab'), this.compact ? 19 : 25).setOrigin(0, 0.5));
    this.root.add(label(this, x + w - 14, y + (this.compact ? 6 : 11), `${character.supports.length}/${data.rules.tabSize}`, UI.size.small, UI.muted).setOrigin(1, 0));
    const gridW = cols * cell + (cols - 1) * cellGap;
    const left = x + (w - gridW) / 2;
    for (let i = 0; i < data.rules.tabSize; i++) {
      const cx = left + cell / 2 + (i % cols) * (cell + cellGap);
      const cy = y + headerH + cell / 2 + Math.floor(i / cols) * (cell + cellGap);
      const entry = owned[i];
      if (!entry) {
        this.root.add(this.add.rectangle(cx, cy, cell, cell, 0x0b0808, 0.8).setStrokeStyle(1, 0x65432b));
        continue;
      }
      const { item, def } = entry;
      const isSelected = this.selection?.kind === 'support' && this.selection.id === item.id;
      const card = makeCard(this, cx, cy, cell, cell, isSelected, () => this.clickSupport(item.id));
      card.on('pointerover', () => this.setHover({ kind: 'support', id: item.id })).on('pointerout', () => this.setHover(undefined));
      this.root.add(card);
      this.root.add(this.add.image(cx, cy, supportIcon(this, def, item.tier)).setDisplaySize(cell - 4, cell - 4).setAlpha(item.socket ? 0.55 : 1));
      if (isSelected) this.root.add(this.add.rectangle(cx, cy, cell - 4, cell - 4).setStrokeStyle(2, TARGET));
      if (item.socket) {
        // Socketed: the skill's icon as a badge in the corner.
        const b = Math.max(14, Math.round(cell * 0.36));
        const bx = cx + cell / 2 - b / 2 - 2;
        const by = cy - cell / 2 + b / 2 + 2;
        this.root.add(this.add.rectangle(bx, by, b + 2, b + 2, 0x000000, 0.9).setStrokeStyle(1, UI.gold));
        this.root.add(this.add.image(bx, by, skillIcon(this, item.socket.skillId)).setDisplaySize(b, b));
      }
    }
  }

  // ---- Details ----------------------------------------------------------------------------------------

  private setHover(hover: Selection): void {
    this.hover = hover;
    // On wide screens hovering previews; overlays only follow taps.
    if (!this.detailsArea.overlay && !this.selection) this.buildDetails();
  }

  private buildDetails(): void {
    this.details?.destroy();
    this.details = this.add.container(0, 0).setDepth(50);
    const character = this.character;
    const data = this.supportData;
    if (!character || !data) return;
    const area = this.detailsArea;
    const shown = this.selection ?? (!area.overlay ? this.hover : undefined);
    const isSelected = shown !== undefined && this.selection !== undefined && shown.kind === this.selection.kind && shown.id === this.selection.id;
    if (!shown) {
      if (!area.overlay) {
        this.details.add(makeFrame(this, area.x + area.w / 2, area.y + area.h / 2, area.w, area.h, 'panel'));
        const empty = character.supports.length === 0;
        const hint = empty ? t('supports.hintEmpty') : t('supports.hint');
        const text = label(this, area.x + area.w / 2, area.y + area.h / 2, this.message || hint, UI.size.small, this.message ? this.messageColor() : UI.muted)
          .setOrigin(0.5)
          .setAlign('center')
          .setWordWrapWidth(area.w - 40);
        this.details.add(text);
      }
      return;
    }
    const classDef = getClass(content, character.classId);
    const pad = this.compact ? 10 : 16;
    // Text block in a container at the panel's top-left, so a long one can be scaled down to fit as a whole.
    const body = this.add.container(area.x, area.y);
    const x = pad;
    const w = area.w - pad * 2 - (area.overlay ? 34 : 0);
    let y = pad;
    const add = (text: string, size: number, color: string, bold = false, indent = 0): void => {
      const t = label(this, x + indent, y, text, size, color, bold).setWordWrapWidth(w - indent);
      body.add(t);
      y += t.height + (this.compact ? 1 : 3);
    };
    const rule = (): void => {
      body.add(this.add.rectangle(area.w / 2, y + 3, area.w * 0.8, 1, 0x885635));
      y += this.compact ? 6 : 9;
    };
    const header = (iconKey: string, title: string, titleColor: string, subtitle: string): void => {
      const iconS = this.compact ? 40 : 52;
      body.add(this.add.image(x + iconS / 2, y + iconS / 2, iconKey).setDisplaySize(iconS, iconS));
      const tx = x + iconS + 10;
      const textW = w - iconS - 10;
      const name = label(this, tx, y, title, this.compact ? 17 : 22, titleColor, true).setWordWrapWidth(textW);
      const meta = label(this, tx, y + name.height + 1, subtitle, UI.size.small, UI.muted).setWordWrapWidth(textW);
      body.add([name, meta]);
      y += Math.max(iconS, name.height + meta.height + 1) + 6;
    };

    const buttons: Phaser.GameObjects.GameObject[] = [];
    let selectedItem: SupportItem | undefined;
    if (shown.kind === 'support') {
      const item = character.supports.find((s) => s.id === shown.id);
      const def = item ? data.supports[item.defId] : undefined;
      if (!item || !def) return;
      header(supportIcon(this, def, item.tier), supportTitle(def, item.tier), tierColor(item.tier), t('supports.groupTier', { group: supportGroupLabel(def.group), tier: tierLabel(item.tier), max: tierLabel(def.tiers.length) }));
      add(supportDescription(def.id), UI.size.small, UI.text);
      rule();
      const tier = def.tiers[Math.min(def.tiers.length, Math.max(1, item.tier)) - 1];
      if (tier) {
        const { lines, variants } = describeSupportTier(tier, classDef.resource.id);
        for (const l of lines) add(l, UI.size.small, AFFIX_TEXT, true);
        for (const v of variants) add(v, UI.size.small, UI.muted);
      }
      add(costMultiplierText(def.resourceCostMultiplier), UI.size.small, UI.goldBrightText, true);
      rule();
      const fits = compatibleSkillNames(def, classDef);
      if (fits.length > 0) add(t('supports.fits', { skills: fits.join(t('list.separator')) }), UI.size.small, UI.text);
      else add(t('supports.fitsNone'), UI.size.small, UI.danger, true);
      if (item.socket) {
        add(t('supports.socketedIn', { skill: skillName(item.socket.skillId), slot: item.socket.slot + 1 }), UI.size.small, UI.goldBrightText);
      } else if (isSelected && fits.length > 0 && !this.message) {
        add(t('supports.tapSlot'), UI.size.small, UI.muted);
      }
      if (isSelected) selectedItem = item;
    } else {
      const index = classDef.skills.findIndex((s) => s.id === shown.id);
      const skill = classDef.skills[index];
      if (!skill) return;
      const { base, current, mechanics } = this.skillSets(character, classDef);
      const action = current.skills[index] ?? skill;
      header(skillIcon(this, skill.id), skillName(skill.id), UI.goldBrightText, t('common.level', { level: character.skills[skill.id]?.level ?? 1 }));
      add(t('supports.costLine', { line: this.costLine(base.skills[index] ?? skill, action, mechanics, resourceText(classDef.resource.id)) }), UI.size.small, UI.text, true);
      if (action.cooldown > 0) add(t('supports.cooldown', { seconds: num(action.cooldown) }), UI.size.small, UI.text);
      rule();
      const socketed = character.supports.filter((s) => s.socket?.skillId === skill.id).sort((a, b) => (a.socket?.slot ?? 0) - (b.socket?.slot ?? 0));
      if (socketed.length === 0) add(t('supports.slotsEmpty'), UI.size.small, UI.muted);
      for (const s of socketed) {
        const def = data.supports[s.defId];
        if (!def) continue;
        add(`◆ ${supportTitle(def, s.tier)}  ·  ×${num(def.resourceCostMultiplier)}`, UI.size.small, tierColor(s.tier), true);
        const tier = def.tiers[Math.min(def.tiers.length, Math.max(1, s.tier)) - 1];
        for (const l of tier ? describeSupportBonus(tier.bonus, classDef.resource.id) : []) add(l, UI.size.small, AFFIX_TEXT, false, 12);
      }
    }

    const buttonsY = area.y + area.h - pad - 22;
    let bottom = buttonsY - 30;
    if (this.message) {
      const msg = label(this, area.x + area.w / 2, buttonsY - 30, this.message, UI.size.small, this.messageColor()).setOrigin(0.5, 1).setAlign('center').setWordWrapWidth(area.w - 32);
      buttons.push(msg);
      bottom = buttonsY - 34 - msg.height;
    }
    if (selectedItem) this.supportButtons(buttons, selectedItem, data, area, pad);
    else if (!isSelected && !area.overlay) buttons.push(label(this, area.x + area.w / 2, buttonsY, t('supports.clickToSelect'), UI.size.small, UI.muted).setOrigin(0.5));
    if (area.overlay) {
      buttons.push(
        makeButton(this, area.x + area.w - 22, area.y + 22, 34, 34, '✕', () => {
          this.selection = undefined;
          this.message = '';
          this.build();
        }),
      );
    }
    const room = bottom - area.y;
    if (!area.overlay && y > room) body.setScale(room / y).setX(area.x + (area.w - pad) * (1 - room / y) / 2);
    const frame = makeFrame(this, area.x + area.w / 2, area.y + area.h / 2, area.w, area.h, 'panel');
    if (area.overlay) frame.setInteractive();
    this.details.add(frame);
    this.details.add(body);
    if (area.overlay && y > room) scrollDetails(this.details, body, area.x + pad, area.y + pad, area.w - pad * 2, room - pad, y - room);
    this.details.add(buttons);
  }

  private supportButtons(parts: Phaser.GameObjects.GameObject[], item: SupportItem, data: SupportData, area: { x: number; y: number; w: number; h: number }, pad: number): void {
    const buttonsY = area.y + area.h - pad - 22;
    const w = area.w - pad * 2;
    const bw = (w - 10) / 2;
    const bx = area.x + pad;
    const value = supportSalvageValue(item, data);
    if (item.socket) {
      parts.push(makeButton(this, bx + bw / 2, buttonsY, bw, 42, t('supports.unsocket'), () => this.unsocket(item.id), 'primary'));
      const salvage = makeButton(this, bx + bw * 1.5 + 10, buttonsY, bw, 42, t('supports.salvage', { value }), () => undefined, 'danger');
      disableButton(salvage);
      parts.push(salvage);
    } else {
      parts.push(makeButton(this, bx + bw / 2, buttonsY, bw, 42, t('common.cancel'), () => this.clickSupport(item.id)));
      parts.push(makeButton(this, bx + bw * 1.5 + 10, buttonsY, bw, 42, t('supports.salvage', { value }), () => this.salvage(item), 'danger'));
    }
  }

  private messageColor(): string {
    return this.messageTone === 'error' ? UI.danger : UI.goldBrightText;
  }

  // ---- Intents ----------------------------------------------------------------------------------------

  private clickSupport(id: string): void {
    this.message = '';
    this.selection = this.selection?.kind === 'support' && this.selection.id === id ? undefined : { kind: 'support', id };
    this.build();
  }

  private clickSkill(id: string): void {
    this.message = '';
    this.selection = this.selection?.kind === 'skill' && this.selection.id === id ? undefined : { kind: 'skill', id };
    this.build();
  }

  /**
   * A slot tap: with a support picked, socket it there (core checks the rules); otherwise pick the support in the
   * slot (to see it or take it out), or show the skill for an empty slot.
   */
  private clickSlot(skillId: string, slot: number): void {
    const character = this.character;
    const data = this.supportData;
    if (!character || !data) return;
    const picked = this.selectedSupport(character);
    const inSlot = supportInSlot(character, skillId, slot);
    if (picked && inSlot?.id !== picked.id) {
      const error = socketSupport(character, picked.id, skillId, slot, getClass(content, character.classId), data);
      if (error) {
        this.message = socketError(error);
        this.messageTone = 'error';
      } else {
        this.message = '';
        this.selection = undefined;
        this.justSocketed = `${skillId}#${slot}`;
        this.app.save();
      }
      this.build();
      return;
    }
    if (inSlot) this.clickSupport(inSlot.id);
    else this.clickSkill(skillId);
  }

  private unsocket(id: string): void {
    const character = this.character;
    if (!character) return;
    unsocketSupport(character, id);
    this.app.save();
    this.message = '';
    this.build();
  }

  private salvage(item: SupportItem): void {
    const character = this.character;
    const data = this.supportData;
    if (!character || !data) return;
    const run = (): void => {
      const result = salvageSupport(this.app.profile, character, item.id, data);
      if ('error' in result) {
        this.message = salvageSupportError(result.error);
        this.messageTone = 'error';
      } else {
        this.selection = undefined;
        this.message = t('supports.salvaged', { shards: shardsWord(result.shards) });
        this.messageTone = 'info';
        this.app.save();
      }
      this.build();
    };
    // Higher tiers ask first.
    const def = data.supports[item.defId];
    if (item.tier <= 1 || !def) run();
    else confirmDialog(this, t('supports.salvageConfirm', { name: supportTitle(def, item.tier) }), t('supports.salvageButton'), run);
  }

  private back(): void {
    this.scene.start(this.returnTo, { characterId: this.characterId });
  }
}

/** A button that reads as unavailable and ignores input. */
function disableButton(button: Phaser.GameObjects.Container): void {
  button.setAlpha(0.4);
  (button.list[0] as Phaser.GameObjects.Image | undefined)?.disableInteractive();
}
