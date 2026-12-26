import type Phaser from 'phaser';
import { t } from '../i18n';
import { saveSettings, type TutorialStage } from '../save/settingsStore';
import type { App } from './app';
import { fitText, label, makeButton, makeFrame, pinToScreen, UI } from './ui';

export function setStage(app: App, tutorial: TutorialStage): void {
  app.settings = { ...app.settings, tutorial };
  saveSettings(app.platform.storage, app.settings);
}

export function guideDialog(scene: Phaser.Scene, message: string, action: string, proceed: () => void, skip?: () => void): Phaser.GameObjects.Container {
  const { width, height } = scene.scale;
  const w = Math.min(490, width - 32);
  const h = Math.min(218, height - 16);
  const root = scene.add.container(width / 2, height / 2);
  const body = label(scene, 0, -4, message, UI.size.body).setOrigin(0.5).setAlign('center').setWordWrapWidth(w - 46);
  root.add([
    scene.add.rectangle(0, 0, width, height, 0x000000, 0.66).setInteractive(),
    makeFrame(scene, 0, 0, w, h, 'panel'),
    label(scene, 0, 29 - h / 2, t('guide.title'), UI.size.body, UI.goldBrightText, true).setOrigin(0.5),
    fitText(body, w - 40, h - 122),
  ]);
  const bw = (w - 52) / 2;
  const y = h / 2 - 40;
  if (skip) root.add(makeButton(scene, -w / 4, y, bw, 44, t('guide.skip'), skip));
  root.add(makeButton(scene, skip ? w / 4 : 0, y, bw, 44, action, proceed, 'primary'));
  return pinToScreen(root, 15000);
}

export type Lesson = 'move' | 'attack' | 'skill' | 'dodge' | 'door';

export function combatHint(scene: Phaser.Scene, lesson: Lesson | 'rage', touch: boolean, key: string, skip: () => void): Phaser.GameObjects.Container {
  const { width, height } = scene.scale;
  const w = Math.min(width - 24, 470);
  const root = scene.add.container(width / 2, height < 400 ? 86 : 114);
  const message = lesson === 'door' || lesson === 'rage' ? t(`guide.${lesson}`) : t(`guide.${lesson}.${touch ? 'touch' : 'keys'}`, { key });
  const skipWidth = 112;
  const textWidth = w - skipWidth - 30;
  const text = label(scene, -skipWidth / 2, 0, message, UI.size.small, UI.goldBrightText, true).setOrigin(0.5).setWordWrapWidth(textWidth).setAlign('center');
  root.add([makeFrame(scene, 0, 0, w, 56, 'panel'), fitText(text, textWidth, 42),
    makeButton(scene, (w - skipWidth) / 2 - 8, 0, skipWidth, 40, t('guide.skip'), skip)]);
  return pinToScreen(root, 15000);
}
