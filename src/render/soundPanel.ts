import type * as Phaser from 'phaser';
import { t } from '../i18n';
import { getApp } from './app';
import { channels, readLevels } from './audio';
import { makeButton } from './ui';
import './soundPanel.css';

export function soundButton(scene: Phaser.Scene, x: number, y: number, size: number): Phaser.GameObjects.Container {
  const button = makeButton(scene, x, y, size, size, '', () => openSound(scene));
  const icon = scene.add.graphics();
  icon.fillStyle(0xffdfa1).beginPath().moveTo(-10, -3).lineTo(-6, -3).lineTo(-1, -8)
    .lineTo(-1, 8).lineTo(-6, 3).lineTo(-10, 3).closePath().fillPath();
  for (const r of [5, 9]) icon.lineStyle(1.8, 0xffdfa1).beginPath().arc(0, 0, r, -0.84, 0.84).strokePath();
  return button.add(icon);
}

// Native sliders support keyboard, touch and accessibility in the fullscreen shell too.
function openSound(scene: Phaser.Scene): void {
  if (document.querySelector('.sound-panel')) return;
  const app = getApp(scene);
  const levels = readLevels(app.settings);
  const dialog = document.createElement('dialog');
  dialog.className = 'game-dialog sound-panel';
  dialog.setAttribute('aria-label', t('sound.title'));
  const title = document.createElement('h2');
  title.tabIndex = -1;
  title.autofocus = true;
  title.textContent = t('sound.title');
  dialog.append(title);
  for (const key of channels) {
    const row = document.createElement('label');
    const name = document.createElement('span');
    name.textContent = t(`sound.${key}`);
    const value = document.createElement('output');
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '0';
    slider.max = '100';
    slider.value = String(levels[key]);
    slider.setAttribute('aria-label', name.textContent);
    const paint = (): void => {
      value.value = slider.value + '%';
      slider.style.setProperty('--volume', value.value);
    };
    paint();
    slider.oninput = () => {
      levels[key] = slider.valueAsNumber;
      app.audio.applyLevels(levels);
      paint();
    };
    slider.onchange = () => {
      app.setAudio(levels);
      if (key === 'effects' || key === 'master') app.audio.play('steel', 0.65);
    };
    row.append(name, slider, value);
    dialog.append(row);
  }
  app.beta?.settings(scene, dialog);
  const back = document.createElement('button');
  back.textContent = t('common.back');
  back.onclick = () => dialog.close();
  dialog.append(back);
  dialog.onkeydown = (event) => event.stopPropagation();
  dialog.onkeyup = (event) => event.stopPropagation();
  const cleanup = (): void => {
    scene.events.off('shutdown', cleanup);
    dialog.remove();
    if (scene.input) scene.input.enabled = true;
  };
  dialog.onclose = cleanup;
  scene.events.once('shutdown', cleanup);
  (document.getElementById('shell') ?? document.body).append(dialog);
  scene.input.enabled = false;
  dialog.showModal();
}
