import * as Phaser from 'phaser';
import { canActivateAltar, timeLeft } from '../core/run/run';
import type { MapsData, RunState } from '../core/run/types';
import type { Content } from '../core/world/content';
import { getMob, type MobState } from '../core/world/world';
import { t } from '../i18n';
import { mobName } from './contentText';
import { formatCountdown, formatElapsed, phaseLabel, runInfoLine, urgentFrom } from './runText';
import { runOutcome, speedTier, templeProgress } from '../core/run/rewards';
import { touchControlsOn } from './touchMode';
import { frameTexture, densityOf, fitText, label, makeButton, pinToScreen, UI } from './ui';

// Map run HUD (docs/design/maps.md): the countdown (always visible, flashes on time warnings), the line under it
// (map, room, wave / door / altar), the boss life bar, and the "awaken the altar" action button (tap or F).
// Render-only: reads core run state every frame, sends nothing but the button press.

const DEPTH = 10005;
const TIMER_COLOR = UI.goldBrightText;
const URGENT_COLOR = '#ff6a4a';
const FLASH_TIME = 1.2;
const BOSS_FILL = 0xc0281e;
const BOSS_LAG = 0xffe0c0;
/** How fast the trailing "recent damage" part of the boss bar catches up (1/s, exponential). */
const BOSS_LAG_RATE = 3;
/** Phase thresholds on the boss bar: gold notch ahead, dim once passed. */
const PHASE_MARK = 0xffd36a;
const PHASE_MARK_PASSED = 0x6a5a3a;
/** Immune roar (phase change pause): the bar pulses between these. */
const BOSS_IMMUNE = [0x7a4ac8, 0xb08aff] as const;

export class RunHud {
  private readonly sun: Phaser.GameObjects.Graphics;
  private readonly strip: Phaser.GameObjects.Image;
  private readonly timer: Phaser.GameObjects.Text;
  private readonly info: Phaser.GameObjects.Text;
  private readonly bossBar: Phaser.GameObjects.Graphics;
  private readonly bossName: Phaser.GameObjects.Text;
  private awaken: Phaser.GameObjects.Container | undefined;
  private compact = false;
  private touchClusterTop: number | undefined;
  private width = 0;
  private height = 0;
  private infoMaxW = 0;
  private bossRect = { x: 0, y: 0, w: 0, h: 0 };
  private shownSecond = -1;
  /** The info line is rebuilt only when what it says changes: room, phase or waves spawned (-1: rebuild). */
  private shownRoom = -1;
  private shownPhase = '';
  private shownWaves = -1;
  private shownAlive = -1;
  private shownBonus = -1;
  /** Seconds left from which the timer is urgent (computed once). */
  private readonly urgentAt: number;
  private shownUrgent = false;
  private shownBossDef = '';
  private flash = 0;
  private bossLag = 1;
  private time = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly maps: MapsData,
    private readonly onAwaken: () => void,
    /** Mob defs: the boss bar marks the boss's phase thresholds (MobDef.abilities.phases). */
    private readonly content: Content,
  ) {
    this.strip = pinToScreen(scene.add.image(0, 0, '__WHITE'), DEPTH - 1);
    this.sun = pinToScreen(scene.add.graphics(), DEPTH);
    this.timer = pinToScreen(
      scene.add.text(0, 0, '', { fontFamily: UI.bodyFont, fontStyle: 'bold', fontSize: '40px', color: TIMER_COLOR, stroke: '#000', strokeThickness: 2 }).setOrigin(0.5),
      DEPTH,
    );
    this.info = pinToScreen(label(scene, 0, 0, '', UI.size.small, UI.text, true).setOrigin(0.5, 0), DEPTH);
    this.info.setStroke('#000', 2);
    this.bossBar = pinToScreen(scene.add.graphics(), DEPTH);
    this.bossName = pinToScreen(label(scene, 0, 0, '', 12, UI.text, true).setOrigin(0.5), DEPTH + 1);
    this.bossName.setStroke('#000', 3);
    this.urgentAt = urgentFrom(maps);
  }

  /**
   * `rightReserved`: screen width taken by the buttons in the top right corner; the centre column stays clear of it.
   * `touchClusterTop`: touch layout, top edge of the skill button cluster in the bottom right (the altar button goes
   * above it); absent in the desktop layout. `top`: px the HUD starts below the screen top (safe area, or under the
   * corner buttons on narrow screens).
   */
  layout(width: number, height: number, rightReserved: number, touchClusterTop?: number, top = 0, barLeft?: number, huntLeft?: number): void {
    this.width = width;
    this.height = height;
    this.touchClusterTop = touchClusterTop;
    const compact = width < 820 || height < 520;
    this.compact = compact;
    const phone = densityOf(width, height, compact) === 'phone';
    const touch = touchClusterTop !== undefined;
    const margin = (phone ? 2 : compact ? 6 : 14) + top;
    // Centred origin: the warning pulse grows the timer both ways instead of into the info line under it.
    this.timer.setFontSize(phone ? 24 : compact ? 30 : 42);
    if (this.timer.text === '') this.timer.setText('0:00');
    this.timer.setPosition(width / 2, margin + this.timer.height / 2);
    this.infoMaxW = Math.max(160, 2 * (width - rightReserved - width / 2) - 24);
    const infoY = margin + (phone ? (touch ? 30 : 27) : compact ? 34 : 48);
    this.info.setOrigin(0.5, 0).setPosition(width / 2, infoY);
    const right = width - rightReserved - 10;
    const left = barLeft === undefined ? huntLeft ?? 10 : barLeft + (compact ? 231 : 275);
    const stripW = Math.min(410, right - left);
    const horizontal = stripW >= 250 && (barLeft !== undefined || touchClusterTop === undefined || huntLeft !== undefined);
    this.strip.setVisible(horizontal);
    this.sun.clear();
    if (horizontal) {
      const cx = Phaser.Math.Clamp(width / 2, left + stripW / 2, right - stripW / 2);
      const cy = top + (compact ? 30 : 36);
      const x = cx - stripW / 2;
      this.strip.setTexture(frameTexture(this.scene, stripW, 42, 'secondary')).setPosition(cx, cy);
      const short = stripW < 340;
      this.timer.setFontSize(compact ? 21 : 24).setPosition(x + (short ? 39 : 71), cy);
      const infoLeft = short ? 78 : 112;
      this.infoMaxW = stripW - infoLeft - 13;
      this.info.setPosition(x + infoLeft + this.infoMaxW / 2, cy - (compact ? 10 : 11));
      if (touch || huntLeft !== undefined) this.info.setOrigin(0.5).setY(cy);
      this.sun.setPosition(x + 23, cy).setVisible(!short).lineStyle(1, UI.gold).strokeCircle(0, 0, 7);
      this.sun.fillStyle(UI.gold).fillCircle(0, 0, 4);
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6;
        const r = i % 3 === 0 ? 15 : 11;
        this.sun.lineBetween(8 * Math.cos(a), 8 * Math.sin(a), r * Math.cos(a), r * Math.sin(a));
      }
      this.sun.lineBetween(83, -11, 83, 11);
    }
    // Centre both lines inside the strip without shrinking translated text below 14 px.
    if (touch) this.info.setWordWrapWidth(this.infoMaxW).setAlign('center');
    this.shownRoom = -1;
    const barW = Math.min(compact ? 300 : 460, this.infoMaxW);
    const barH = compact && !touch ? 14 : 18;
    const barCenter = horizontal && (touch || huntLeft !== undefined) ? this.strip.x : width / 2;
    const infoGap = phone ? (touch ? 23 : 18) : compact ? 22 : 26;
    const barY = horizontal ? top + (compact ? 57 : 65) : infoY + (huntLeft !== undefined ? 42 : infoGap);
    this.bossRect = { x: barCenter - barW / 2, y: barY, w: barW, h: barH };
    this.bossName.setPosition(barCenter, this.bossRect.y + barH / 2).setFontSize(touch ? UI.size.small : compact ? 11 : 12);
    this.placeAwaken();
  }

  /** Lowest screen y the HUD uses at the top (things below it, e.g. the points banner, start here). */
  bottom(): number {
    return this.bossRect.y + this.bossRect.h;
  }

  /** A time warning fired: the timer flashes. */
  warn(): void {
    this.flash = FLASH_TIME;
  }

  /** `bossReady`: the boss can appear (its sprites are loaded); until then the awaken button shows dimmed. */
  update(run: RunState, dt: number, bossReady = true): void {
    this.time += dt;
    if (run.temple) {
      const second = Math.floor(run.elapsed + 1e-6);
      if (second !== this.shownSecond) this.timer.setText(formatElapsed(run.elapsed));
      this.shownSecond = second;
      const alive = run.temple.remainingIds.length;
      const bonus = speedTier(runOutcome(run, this.maps).timeLeftFraction, this.maps.rewards)?.extraItems ?? 0;
      if (this.shownRoom < 0 || alive !== this.shownAlive || bonus !== this.shownBonus || run.phase !== this.shownPhase) {
        this.shownRoom = run.room;
        this.shownAlive = alive;
        this.shownBonus = bonus;
        this.shownPhase = run.phase;
        const { remainingMarks, shards } = templeProgress(run.temple);
        const goal = remainingMarks ? t('hunt.locked', { marks: remainingMarks }) : run.phase === 'boss' ? t('hunt.boss') : phaseLabel(run);
        const loot = t('hunt.loot', { shards, cap: run.temple.layout.shardCap, bonus });
        this.info.setText([goal, loot]).setAlign('center').setFontSize(UI.size.small);
      }
    } else this.updateCountdown(run, dt);
    this.drawBossBar(run, dt);

    const showAwaken = canActivateAltar(run, this.maps);
    if (showAwaken !== (this.awaken !== undefined)) {
      if (showAwaken) this.createAwaken();
      else {
        this.awaken?.destroy();
        this.awaken = undefined;
      }
    }
    if (this.awaken) this.awaken.setAlpha(bossReady ? 0.85 + 0.15 * Math.sin(this.time * 5) : 0.4);
  }

  private updateCountdown(run: RunState, dt: number): void {
    const left = timeLeft(run, this.maps);
    const second = Math.ceil(left - 1e-6);
    const urgent = left <= this.urgentAt + 1e-6;
    if (second !== this.shownSecond || urgent !== this.shownUrgent) {
      this.shownSecond = second;
      this.shownUrgent = urgent;
      this.timer.setText(formatCountdown(left)).setColor(urgent ? URGENT_COLOR : TIMER_COLOR);
    }
    this.flash = Math.max(0, this.flash - dt);
    // Flash on a warning; in the last 10 seconds the timer beats every second.
    const beat = left <= 10 && run.status === 'active' ? Math.max(0, 1 - (Math.ceil(left) - left) * 4) : 0;
    const flash = this.flash > 0 ? Math.abs(Math.sin((this.flash / FLASH_TIME) * Math.PI * 4)) : 0;
    // Phones: a smaller pulse, so the timer never grows into the info line under it.
    this.timer.setScale(1 + (this.compact ? 0.12 : 0.2) * flash + (this.compact ? 0.06 : 0.1) * beat);
    this.timer.setAlpha(flash > 0 ? 0.6 + 0.4 * (1 - flash) : 1);

    if ((run.mission?.duration && Math.floor(run.elapsed) !== Math.floor(run.elapsed - dt)) || run.room !== this.shownRoom || run.phase !== this.shownPhase || run.wavesSpawned !== this.shownWaves) {
      this.shownRoom = run.room;
      this.shownPhase = run.phase;
      this.shownWaves = run.wavesSpawned;
      this.info.setText(runInfoLine(run)).setFontSize(this.compact ? 14 : 16);
      if (this.touchClusterTop === undefined) fitText(this.info, this.infoMaxW);
    }
  }

  private boss(run: RunState): MobState | undefined {
    if (run.bossId === null) return undefined;
    const mobs = run.world.mobs;
    for (let i = 0; i < mobs.length; i++) if (mobs[i]!.id === run.bossId) return mobs[i];
    return undefined;
  }

  private drawBossBar(run: RunState, dt: number): void {
    const g = this.bossBar.clear();
    const boss = this.boss(run);
    if (!boss) {
      this.bossName.setVisible(false);
      this.bossLag = 1;
      return;
    }
    if (boss.defId !== this.shownBossDef) {
      this.shownBossDef = boss.defId;
      this.bossName.setText(mobName(boss.defId));
    }
    this.bossName.setVisible(true);
    const frac = Phaser.Math.Clamp(boss.life / boss.maxLife, 0, 1);
    this.bossLag = frac >= this.bossLag ? frac : this.bossLag + (frac - this.bossLag) * (1 - Math.exp(-BOSS_LAG_RATE * dt));
    const { x, y, w, h } = this.bossRect;
    g.fillStyle(0x000000, 0.75).fillRect(x - 3, y - 3, w + 6, h + 6);
    g.lineStyle(2, 0xc89a3a, 1).strokeRect(x - 3, y - 3, w + 6, h + 6);
    g.fillStyle(0x2a0a08, 1).fillRect(x, y, w, h);
    g.fillStyle(BOSS_LAG, 0.75).fillRect(x, y, w * this.bossLag, h);
    // Immune during a phase change roar: the bar pulses violet.
    const immune = boss.phaseTransition !== undefined;
    g.fillStyle(immune ? BOSS_IMMUNE[Math.floor(this.time * 10) % 2]! : BOSS_FILL, 1).fillRect(x, y, w * frac, h);
    g.fillStyle(0xff8a6a, 0.45).fillRect(x, y, w * frac, Math.max(2, h / 4));
    // Quarter ticks.
    g.fillStyle(0x000000, 0.45);
    for (let i = 1; i < 4; i++) g.fillRect(x + (w * i) / 4, y, 1, h);
    // Phase thresholds: a notch through the bar with small pointers above and below.
    const phases = getMob(this.content, boss.defId).abilities?.phases ?? [];
    for (let i = 0; i < phases.length; i++) {
      const passed = (boss.phase ?? 1) > i + 1;
      const px = Math.round(x + w * phases[i]!.lifeBelow);
      const color = passed ? PHASE_MARK_PASSED : PHASE_MARK;
      g.fillStyle(0x000000, 0.8).fillRect(px - 2, y - 2, 4, h + 4);
      g.fillStyle(color, 1).fillRect(px - 1, y - 2, 2, h + 4);
      g.fillTriangle(px - 4, y - 7, px + 4, y - 7, px, y - 2);
      g.fillTriangle(px - 4, y + h + 7, px + 4, y + h + 7, px, y + h + 2);
    }
  }

  /** Bottom right, above the resource orb: under the right thumb on phones, clear of the hero in the centre. */
  private awakenRect(): { x: number; y: number; w: number; h: number } {
    const compact = this.compact;
    const phone = densityOf(this.width, this.height, compact) === 'phone';
    const w = phone ? 170 : compact ? 190 : 250;
    const h = phone && this.touchClusterTop === undefined ? 38 : compact ? 40 : 48;
    const margin = phone ? 8 : compact ? 12 : 22;
    // Touch layout: just above the skill buttons.
    if (this.touchClusterTop !== undefined) return { x: this.width - margin - w / 2, y: this.touchClusterTop - (phone ? 10 : compact ? 12 : 18) - h / 2, w, h };
    const orbTop = this.height - margin - (compact ? 38 : 54) * 2 - 12;
    return { x: this.width - margin - w / 2, y: orbTop - (compact ? 18 : 26) - h / 2, w, h };
  }

  private createAwaken(): void {
    const r = this.awakenRect();
    // Touch controls have no F key: the caption only names it with the desktop controls.
    const caption = touchControlsOn(this.scene.game) ? t('run.awaken') : t('run.awakenKey');
    this.awaken = pinToScreen(makeButton(this.scene, r.x, r.y, r.w, r.h, caption, this.onAwaken, 'primary'), DEPTH + 5);
  }

  private placeAwaken(): void {
    if (!this.awaken) return;
    this.awaken.destroy();
    this.createAwaken();
  }
}
