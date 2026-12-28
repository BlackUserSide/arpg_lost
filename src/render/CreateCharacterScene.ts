import * as Phaser from 'phaser';
import { createCharacter, type CreateCharacterError } from '../core/progression/profile';
import { getClass } from '../core/world/world';
import { content } from '../data';
import { profileRules } from '../data/profile';
import { t, type MessageKey } from '../i18n';
import { getApp } from './app';
import { classDescription, className, skillName } from './contentText';
import { BODY_FONT } from './fonts';
import { skillIcon } from './hudIcons';
import { touchControlsOn } from './touchMode';
import { MenuBackdrop, preloadBackdrop } from './menuBackdrop';
import { CLASS_LOOKS, HERO_SETS, loadSprites, MENU_ANIMS, ORIGIN_Y, spriteFrame, textureKey } from './sprites';
import { actionFrameTexture, densityOf, fadeIn, fitText, heading, label, makeButton, makeCard, makeFrame, UI } from './ui';

const SUGGESTED_NAMES: Record<string, readonly string[]> = {
  warrior: ['Borin', 'Hilda', 'Garrick', 'Torvin'],
  ranger: ['Wren', 'Ashe', 'Kestrel', 'Rook'],
  mage: ['Elowen', 'Mordecai', 'Ysolde', 'Zarek'],
};

const ERROR_KEY: Readonly<Record<CreateCharacterError, MessageKey>> = {
  limit: 'create.error.limit',
  'name-length': 'create.error.nameLength',
  'name-chars': 'create.error.nameChars',
  'unknown-class': 'create.error.unknownClass',
};

const errorText = (error: CreateCharacterError): string =>
  t(ERROR_KEY[error], { max: error === 'limit' ? profileRules.maxCharacters : profileRules.nameMaxLength, min: profileRules.nameMinLength });

function pickName(classId: string): string {
  const names = SUGGESTED_NAMES[classId] ?? ['Hero'];
  return names[Math.floor(Math.random() * names.length)] ?? 'Hero';
}

/** Choose a class (previewed by the campfire) and a name. The name field is a DOM input for mobile keyboards. */
export class CreateCharacterScene extends Phaser.Scene {
  private classId = 'warrior';
  private nameInput: HTMLInputElement | undefined;
  private nameEdited = false;
  private errorText = '';
  private backdrop!: MenuBackdrop;
  private root!: Phaser.GameObjects.Container;

  constructor() {
    super('create-character');
  }

  preload(): void {
    loadSprites(this, HERO_SETS, MENU_ANIMS);
    preloadBackdrop(this);
  }

  create(): void {
    this.cameras.main.setBackgroundColor(UI.bg);
    this.classId = CLASS_LOOKS[0]?.classId ?? 'warrior';
    this.nameEdited = false;
    this.errorText = '';
    this.backdrop = new MenuBackdrop(this);
    const input = this.createNameInput();
    input.value = pickName(this.classId);

    input.addEventListener('keydown', (e) => {
      // Typing must not trigger game shortcuts.
      e.stopPropagation();
      if (e.key === 'Enter') this.submit();
    });
    input.addEventListener('keyup', (e) => e.stopPropagation());
    input.addEventListener('input', () => {
      this.nameEdited = true;
      if (this.errorText) {
        this.errorText = '';
        this.build();
      }
    });
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      if (document.activeElement === input) return;
      const look = CLASS_LOOKS[Number(e.key) - 1];
      if (look) this.select(look.classId);
      if (e.key === 'Escape') this.back();
    });

    this.build();
    fadeIn(this);
    const rebuild = (): void => this.build();
    this.scale.on('resize', rebuild);
    window.visualViewport?.addEventListener('resize', rebuild);
    window.visualViewport?.addEventListener('scroll', rebuild);
    this.events.once('shutdown', () => {
      this.scale.off('resize', rebuild);
      window.visualViewport?.removeEventListener('resize', rebuild);
      window.visualViewport?.removeEventListener('scroll', rebuild);
      this.nameInput?.remove();
      this.nameInput = undefined;
    });
  }

  override update(_t: number, dtMs: number): void {
    this.backdrop.update(dtMs / 1000);
  }

  private select(classId: string): void {
    if (classId === this.classId) return;
    this.classId = classId;
    if (this.nameInput && !this.nameEdited) this.nameInput.value = pickName(classId);
    this.errorText = '';
    this.build();
  }

  private build(): void {
    this.root?.destroy();
    this.root = this.add.container(0, 0);
    // The keyboard can pan or shrink the visual viewport without resizing Phaser.
    const { width, height: canvasH } = this.scale;
    const viewport = window.visualViewport;
    const rect = this.game.canvas.getBoundingClientRect();
    const scale = canvasH / (rect.height || canvasH);
    const offset = viewport ? Math.max(0, viewport.offsetTop - rect.top) * scale : 0;
    const height = viewport ? Math.min(canvasH, (viewport.offsetTop + viewport.height - rect.top) * scale) - offset : canvasH;
    this.root.y = offset;
    const split = height < 290;
    const compact = width < 900 || height < 600;
    const phone = densityOf(width, height, compact) === 'phone';
    const touch = touchControlsOn(this.game);
    const short = height < 320;
    const edge = short ? 5 : phone ? 8 : compact ? 12 : 28;
    const panelW = Math.min(compact ? 302 : 402, width * 0.46);
    const panelX = width - panelW / 2 - edge;
    const sceneW = width - panelW - edge * 2;
    const panelH = Math.min(height - edge * 2, compact ? 446 : 624);
    const top = (height - panelH) / 2;
    const bottom = top + panelH;

    this.backdrop.setHero(CLASS_LOOKS.find((l) => l.classId === this.classId)?.sprite);
    this.backdrop.layout(sceneW * 0.68, height * (compact ? 0.51 : 0.54), width, height);
    const side = this.add.graphics();
    side.fillStyle(UI.bg, 0.86).fillRect(sceneW + edge / 2, 0, width - sceneW, height);
    side.lineStyle(1, UI.gold, 0.48).lineBetween(sceneW + edge / 2, 0, sceneW + edge / 2, height);
    this.root.add(side);
    if (!split) {
      this.root.add(heading(this, edge + 5, edge, t('create.title'), phone ? 24 : compact ? 30 : UI.size.display));
      this.buildSkills(sceneW, height, compact);
    }

    const cardX = split ? sceneW / 2 : panelX;
    const headerH = height < 175 ? 0 : short ? 29 : compact ? 35 : 60;
    this.root.add(makeFrame(this, panelX, height / 2, panelW, panelH, 'panel'));
    if (headerH) this.root.add(heading(this, cardX, top + headerH / 2, t('create.chooseClass'), compact ? 20 : 28).setOrigin(0.5));

    const rowW = panelW - (compact ? 22 : 36);
    const left = cardX - rowW / 2;
    const buttonH = phone ? 40 : compact ? 42 : 52;
    const buttonsY = bottom - (short ? 5 : compact ? 9 : 20) - buttonH / 2;
    const inputH = compact ? 40 : 46;
    const inputY = buttonsY - buttonH / 2 - inputH - (short ? 5 : compact ? 9 : 22);
    // The validation message replaces the field caption without moving the keyboard target.
    const captionH = compact ? 38 : 50;
    const gap = short ? 4 : compact ? 5 : 12;
    const cardsBottom = split ? bottom : inputY - captionH;
    const rowH = Math.max(40, Math.floor((cardsBottom - top - headerH - (CLASS_LOOKS.length - 1) * gap) / CLASS_LOOKS.length));
    for (const [i, look] of CLASS_LOOKS.entries()) {
      const y = top + headerH + rowH / 2 + i * (rowH + gap);
      const selected = look.classId === this.classId;
      this.root.add(makeCard(this, cardX, y, rowW, rowH, selected, () => this.select(look.classId)));
      const size = Math.min(rowH - 8, compact ? 64 : 90);
      const portrait = this.add
        .sprite(left + size / 2 + 7, y + size * 0.39, textureKey(look.sprite, 'idle'), spriteFrame(look.sprite, 'idle', 6, 0))
        .setOrigin(0.5, ORIGIN_Y)
        .setScale(size / 82);
      this.root.add(portrait);
      const textX = left + size + 13;
      const detailed = !compact && rowH >= 86;
      const name = label(this, textX, detailed ? y - 24 : y, className(look.classId), compact ? 18 : 22, selected ? UI.goldBrightText : UI.text, true).setOrigin(0, 0.5);
      this.root.add(fitText(name, left + rowW - textX - 44, 25));
      if (detailed) {
        const description = label(this, textX, y - 6, classDescription(look.classId), 15, UI.muted);
        this.root.add(description.setWordWrapWidth(Math.min(215, left + rowW - textX - 16)));
      }
      const markX = left + rowW - 22;
      const markY = detailed ? y - 24 : y;
      const mark = this.add.graphics().setPosition(markX, markY);
      mark.fillStyle(UI.bg).fillCircle(0, 0, 11);
      mark.lineStyle(selected ? 2 : 1, UI.gold, selected ? 1 : 0.48).strokeCircle(0, 0, 11);
      if (selected && touch) mark.lineStyle(2, UI.gold).lineBetween(-5, 0, -1, 4).lineBetween(-1, 4, 6, -4);
      this.root.add(mark);
      if (!touch) this.root.add(label(this, markX, markY, String(i + 1), 14, selected ? UI.goldBrightText : UI.muted, true).setOrigin(0.5));
    }

    const formLeft = panelX - rowW / 2;
    const caption = label(this, formLeft + 2, inputY - captionH / 2, this.errorText || t('create.nameLabel'), compact ? 14 : 17, this.errorText ? '#ff9689' : UI.goldBrightText, true);
    this.root.add(caption.setOrigin(0, 0.5).setWordWrapWidth(rowW - 4));
    this.positionInput(formLeft, offset + inputY, rowW, inputH);
    this.root.add(makeButton(this, panelX + rowW / 4 + 6, buttonsY, rowW / 2 - 6, buttonH, t('create.create'), () => this.submit(), 'primary'));
    this.root.add(makeButton(this, panelX - rowW / 4 - 6, buttonsY, rowW / 2 - 6, buttonH, t('common.back'), () => this.back()));
  }

  /** Use the same class data and action artwork as the combat HUD. */
  private buildSkills(sceneW: number, height: number, compact: boolean): void {
    const skills = getClass(content, this.classId).skills;
    const w = Math.min(sceneW - (compact ? 8 : 24), compact ? 460 : 620);
    const h = compact ? 100 : 146;
    const top = height - h - (compact ? 9 : 28);
    const center = sceneW / 2;
    const stride = (w - 12) / skills.length;
    this.root.add(makeFrame(this, center, top + h / 2, w, h, 'panel'));
    this.root.add(heading(this, center, top + (compact ? 14 : 22), className(this.classId), compact ? 18 : 26).setOrigin(0.5));
    const size = compact ? 34 : 54;
    skills.forEach((skill, i) => {
      const x = center + (i - (skills.length - 1) / 2) * stride;
      const y = top + (compact ? 44 : 73);
      this.root.add(this.add.image(x, y, actionFrameTexture(this, size)));
      this.root.add(this.add.image(x, y, skillIcon(this, skill.id)).setDisplaySize(size - 8, size - 8));
      const name = label(this, x, top + (compact ? 79 : 120), skillName(skill.id), compact ? 14 : 17, UI.text, true).setOrigin(0.5);
      if (compact) {
        name.setWordWrapWidth(stride - 2, true).setAlign('center');
        this.root.add(name);
      } else {
        this.root.add(fitText(name, stride - 6, 42));
      }
    });
  }

  private submit(): void {
    const app = getApp(this);
    const result = createCharacter(app.profile, { name: this.nameInput?.value ?? '', classId: this.classId }, profileRules, Object.keys(content.classes));
    if (!result.ok) {
      this.errorText = errorText(result.error);
      this.build();
      return;
    }
    app.selectedCharacterId = result.character.id;
    app.save();
    app.beta?.events.created(result.character);
    this.back();
  }

  private back(): void {
    this.nameInput?.blur();
    this.scene.start('main-menu');
  }

  private createNameInput(): HTMLInputElement {
    const input = document.createElement('input');
    input.type = 'text';
    input.maxLength = profileRules.nameMaxLength;
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.setAttribute('aria-label', t('create.nameLabel'));
    Object.assign(input.style, {
      position: 'absolute',
      boxSizing: 'border-box',
      background: 'linear-gradient(#100b09, #291911)',
      color: UI.text,
      border: '2px solid #aa7746',
      borderRadius: '7px',
      boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.8)',
      font: `bold 18px ${BODY_FONT}`,
      padding: '0 12px',
      outline: 'none',
      zIndex: '10',
    });
    input.addEventListener('focus', () => (input.style.borderColor = UI.goldBrightText));
    input.addEventListener('blur', () => (input.style.borderColor = '#aa7746'));
    // Inside the game container (not body): in full screen only the shell around it is shown (scale fullscreenTarget).
    // The container blocks text selection and touch gestures for the game: the input opts back in.
    Object.assign(input.style, { userSelect: 'text', webkitUserSelect: 'text', touchAction: 'manipulation' });
    (this.game.canvas.parentElement ?? document.body).appendChild(input);
    this.nameInput = input;
    return input;
  }

  /** Places the DOM input over canvas coordinates (relative to its positioned container). */
  private positionInput(x: number, y: number, w: number, h: number): void {
    if (!this.nameInput) return;
    const rect = this.game.canvas.getBoundingClientRect();
    const host = this.nameInput.offsetParent ?? document.body;
    const hostRect = host.getBoundingClientRect();
    const sx = rect.width / this.scale.width;
    const sy = rect.height / this.scale.height;
    Object.assign(this.nameInput.style, {
      left: `${rect.left - hostRect.left - host.clientLeft + x * sx}px`,
      top: `${rect.top - hostRect.top - host.clientTop + y * sy}px`,
      width: `${w * sx}px`,
      height: `${h * sy}px`,
    });
  }
}
