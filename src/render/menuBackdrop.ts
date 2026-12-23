import * as Phaser from 'phaser';
import { softDotTexture, sparkTexture } from './fxTextures';
import { ORIGIN_Y, SIT_SCALE, SPRITE_SETS, spriteFrame, textureKey } from './sprites';

const HERO_ROW = 4;
const INTRO = 'wayfinder-intro';
const CAMP = 'wayfinder-camp';

export function preloadBackdrop(scene: Phaser.Scene): void {
  if (!scene.textures.exists(INTRO)) scene.load.image(INTRO, 'assets/wayfinder-intro.webp');
  if (!scene.textures.exists(CAMP)) scene.load.image(CAMP, 'assets/wayfinder.webp');
}

export class MenuBackdrop {
  private readonly camp: Phaser.GameObjects.Image;
  private readonly shade: Phaser.GameObjects.Graphics;
  private readonly shadow: Phaser.GameObjects.Ellipse;
  private readonly glow: Phaser.GameObjects.Image;
  private readonly flames: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly embers: Phaser.GameObjects.Particles.ParticleEmitter;
  private hero: Phaser.GameObjects.Sprite | undefined;
  private heroSet = '';
  private heroAnim = 'idle';
  private heroScale = 1;
  private time = 0;
  private fireX = 0;
  private fireY = 0;

  constructor(private readonly scene: Phaser.Scene) {
    this.camp = scene.add.image(0, 0, CAMP).setOrigin(0.794, 0.68).setDepth(-100);
    this.shadow = scene.add.ellipse(0, 0, 42, 13, 0x241308, 0.46).setDepth(-47);
    this.shade = scene.add.graphics().setDepth(-90);
    this.glow = scene.add.image(0, 0, softDotTexture(scene)).setTint(0xff7a2a).setBlendMode(Phaser.BlendModes.ADD).setDepth(-60);
    this.flames = scene.add.particles(0, 0, softDotTexture(scene), {
      x: { min: -12, max: 12 },
      speedY: { min: -70, max: -120 },
      speedX: { min: -10, max: 10 },
      scale: { start: 0.55, end: 0.05 },
      alpha: { start: 0.9, end: 0 },
      color: [0xfff0a0, 0xffa030, 0xff5a1a, 0x8a1a08],
      lifespan: { min: 450, max: 850 },
      frequency: 22,
      blendMode: Phaser.BlendModes.ADD,
    });
    this.embers = scene.add.particles(0, 0, sparkTexture(scene), {
      x: { min: -16, max: 16 },
      speedY: { min: -50, max: -130 },
      speedX: { min: -35, max: 35 },
      scale: { start: 0.8, end: 0 },
      alpha: { start: 1, end: 0 },
      tint: 0xffb347,
      lifespan: { min: 1400, max: 2600 },
      frequency: 140,
      blendMode: Phaser.BlendModes.ADD,
    });
    this.flames.setDepth(-50);
    this.embers.setDepth(-40);
  }

  /** Places the fire at (x, y) in screen coordinates and rebuilds the darkness overlay. */
  layout(x: number, y: number, width: number, height: number): void {
    this.fireX = x;
    this.fireY = y;
    const scale = Math.max(y / (this.camp.height * 0.68), (height - y) / (this.camp.height * 0.32), x / (this.camp.width * 0.794));
    this.camp.setPosition(x, y).setScale(scale);
    // Fade the cropped edge into the roster column. Keep the campfire anchored on resize.
    const edge = x + this.camp.displayWidth * 0.206;
    this.shade.clear();
    this.shade.fillGradientStyle(0x100b09, 0x100b09, 0x100b09, 0x100b09, 0.7, 0.7, 0, 0);
    this.shade.fillRect(0, 0, width, 98);
    if (edge < width) {
      const fade = this.camp.displayWidth * 0.13;
      this.shade.fillGradientStyle(0x120e0e, 0x120e0e, 0x120e0e, 0x120e0e, 0, 1, 0, 1);
      this.shade.fillRect(edge - fade, 0, fade, height);
    }
    this.heroScale = Math.min(2.5, Math.max(1, height / 320));
    this.glow.setPosition(x, y - 16);
    this.flames.setPosition(x, y - 8).setScale(this.heroScale * 0.35);
    this.embers.setPosition(x, y - 12);
    this.shadow.setPosition(x - 74 * this.heroScale, y + 23 * this.heroScale).setScale(this.heroScale);
    this.hero?.setPosition(x - 78 * this.heroScale, y + 21 * this.heroScale).setScale(this.displayScale);
  }

  private get displayScale(): number {
    return this.heroScale / (this.heroAnim === 'sit' ? SIT_SCALE : 1);
  }

  /** Shows a character sprite resting by the fire (or nothing). */
  setHero(set: string | undefined): void {
    this.shadow.setVisible(!!set);
    this.camp.setTexture(set ? CAMP : INTRO);
    if (set === this.heroSet) return;
    this.heroSet = set ?? '';
    this.hero?.destroy();
    this.hero = undefined;
    if (!set) return;
    // Sitting pose when baked for this set; standing idle otherwise. Both share the feet origin.
    this.heroAnim = SPRITE_SETS[set]?.sit ? 'sit' : 'idle';
    this.hero = this.scene.add
      .sprite(this.fireX - 78 * this.heroScale, this.fireY + 21 * this.heroScale, textureKey(set, this.heroAnim), spriteFrame(set, this.heroAnim, HERO_ROW, 0))
      .setOrigin(0.5, ORIGIN_Y)
      .setScale(this.displayScale)
      .setDepth(-45);
    this.hero.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.hero.setTint(0xffdfb9, 0xfff1d5, 0xca9a83, 0xffcc8b);
    this.hero.setAlpha(0);
    this.scene.tweens.add({ targets: this.hero, alpha: 1, duration: 300 });
  }

  update(dt: number): void {
    this.time += dt;
    const flicker = 0.45 + 0.1 * Math.sin(this.time * 11) + 0.07 * Math.sin(this.time * 23.7) + 0.05 * Math.sin(this.time * 5.3);
    this.glow.setAlpha(flicker * 0.45).setScale(4 + flicker * 2);
    // Hero faces the fire and breathes with the slow sitting loop.
    if (this.hero) this.hero.setFrame(spriteFrame(this.heroSet, this.heroAnim, HERO_ROW, this.time));
  }
}
