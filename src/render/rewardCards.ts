import * as Phaser from 'phaser';
import type { Item, Rarity } from '../core/items/types';
import type { GrantedRewards } from '../core/run/rewards';
import { itemsData } from '../data/items';
import { t } from '../i18n';
import { getApp } from './app';
import { itemName } from './contentText';
import { softDotTexture } from './fxTextures';
import { itemIcon } from './itemIcons';
import { describeItem, LINE_TONE, rarityLabel } from './itemText';
import { fitText, label, makeButton, makeCard, UI } from './ui';

type Group = Phaser.GameObjects.Container;
type Text = Phaser.GameObjects.Text;
const rank: Record<Rarity, number> = { normal: 0, magic: 1, rare: 2, unique: 3, legendary: 4 };

// Each column owns its pages. Keep the run actions outside both columns.
function pages(root: Group, rows: Group[], w: number, h: number, back?: () => void): void {
  const scene = root.scene;
  const total = rows.reduce((sum, row) => sum + row.height, 0);
  const limit = h - (back || total > h ? 46 : 0);
  const groups: Group[] = [];
  let page = scene.add.container();
  groups.push(page);
  for (const row of rows) {
    if (page.height && page.height + row.height > limit) {
      page = scene.add.container();
      groups.push(page);
    }
    row.y = page.height;
    page.add(row).setSize(w, page.height + row.height);
  }
  root.add(groups);
  groups.forEach((group, i) => group.setVisible(!i).setY((limit - group.height) / 2));
  const y = h - 20;
  const multiple = groups.length > 1;
  if (back) root.add(makeButton(scene, multiple ? -24 : 0, y, Math.min(150, w - (multiple ? 152 : 0)), 40, t('common.back'), back));
  if (!multiple) return;
  let index = 0;
  const counter = label(scene, back ? w / 2 - 74 : 0, y, '', UI.size.small).setOrigin(0.5);
  root.add(counter);
  const turn = (step: number): void => {
    groups[index]!.setVisible(false);
    index = (index + step + groups.length) % groups.length;
    groups[index]!.setVisible(true);
    counter.setText(`${index + 1} / ${groups.length}`);
  };
  turn(0);
  for (const dir of [-1, 1]) root.add(makeButton(scene, dir * (w / 2 - 22), y, 44, 40, dir < 0 ? '‹' : '›', () => turn(dir)));
}

export function textPages(root: Group, lines: Text[], w: number, h: number, back?: () => void): void {
  const rows = lines.map(text => {
    text.setOrigin(0.5, 0).setAlign('center').setWordWrapWidth(w);
    return root.scene.add.container(0, 0, text).setSize(w, text.height + 4);
  });
  pages(root, rows, w, h, back);
}

export function rewardCards(root: Group, rewards: GrantedRewards, resource: string, w: number, h: number,
  animate: boolean, celebrate: () => void): () => void {
  const scene = root.scene;
  const list = scene.add.container();
  root.add(list);
  const ordered = [...rewards.items].sort((a, b) => rank[b.rarity] - rank[a.rarity]);
  const rowH = Math.min(94, Math.max(66, Math.floor((h < ordered.length * 66 ? h - 46 : h) / ordered.length)));
  const visible = rowH * ordered.length <= h ? ordered.length : Math.max(1, Math.floor((h - 46) / rowH));
  const rows: Group[] = [];
  const pending: Phaser.Tweens.Tween[] = [];
  const flashes: Phaser.GameObjects.GameObject[] = [];
  const finish = (): void => {
    for (const tween of pending) tween.remove();
    pending.length = 0;
    for (const flash of flashes) flash.destroy();
    flashes.length = 0;
    rows.forEach(row => row.setAlpha(1).setScale(1));
  };
  root.once('destroy', () => pending.forEach(tween => tween.remove()));
  const detail = (item: Item, destination: string): void => {
    finish();
    const info = describeItem(item, itemsData, resource);
    const panel = scene.add.container();
    root.add(panel);
    list.setVisible(false);
    const lines = [label(scene, 0, 0, info.title, UI.size.body, UI.rarity[item.rarity], true)];
    if (info.subtitle) lines.push(label(scene, 0, 0, info.subtitle, UI.size.small, UI.muted));
    lines.push(label(scene, 0, 0, `${rarityLabel(item.rarity)} · ${destination}`, UI.size.small, UI.goldText));
    for (const line of info.lines) lines.push(label(scene, 0, 0, line.text, UI.size.small, LINE_TONE[line.kind]));
    textPages(panel, lines, w, h, () => {
      panel.destroy();
      list.setVisible(true);
    });
  };
  ordered.forEach((item, i) => {
    const destination = rewards.salvagedIds.includes(item.id) ? t('run.salvaged') :
      rewards.overflowIds.includes(item.id) ? t('run.mailed') : t('inv.stash');
    const color = UI.rarity[item.rarity];
    const tint = Phaser.Display.Color.HexStringToColor(color).color;
    const row = scene.add.container().setSize(w, rowH);
    rows.push(row);
    const y = (rowH - 5) / 2;
    const base = itemsData.bases[item.baseId];
    const icon = Math.min(56, rowH - 22);
    const x = -w / 2 + 14 + icon / 2;
    row.add(makeCard(scene, 0, y, w, rowH - 5, false, () => detail(item, destination)));
    row.add(scene.add.rectangle(0, y, w - 18, rowH - 12, tint, rank[item.rarity] * 0.025));
    row.add(scene.add.rectangle(-w / 2 + 6, y, 3, rowH - 27, tint));
    if (base) row.add(scene.add.image(x, y, itemIcon(scene, base, item.rarity)).setDisplaySize(icon, icon));
    const left = x + icon / 2 + 9;
    const space = w / 2 - left - 12;
    const title = label(scene, left, y - 18, itemName(item), UI.size.body, color, true).setOrigin(0, 0.5);
    fitText(title, space, 20);
    while (title.width > space && title.text.length > 2) title.setText(title.text.slice(0, -2) + '…');
    row.add(title);
    row.add(label(scene, left, y + 1, `${rarityLabel(item.rarity)} · ${t('common.level', { level: item.level })}`, UI.size.small, UI.text).setOrigin(0, 0.5));
    row.add(label(scene, left, y + 18, destination, UI.size.small, UI.muted).setOrigin(0, 0.5));
    if (!animate || i >= visible) return;
    row.setAlpha(0.2).setScale(0.97);
    const power = rank[item.rarity];
    const glow = scene.add.image(x, y, softDotTexture(scene)).setTint(tint).setDisplaySize(icon * 2, icon).setAlpha(0);
    row.add(glow);
    flashes.push(glow);
    pending.push(scene.tweens.add({
      targets: row, alpha: 1, scale: 1, duration: 180, delay: (visible - i - 1) * Math.min(190, 1150 / visible),
      onStart: () => {
        if (power) pending.push(scene.tweens.add({ targets: glow, alpha: { from: 0.7, to: 0 }, duration: 250 + power * 100 }));
        if (power === 2 || power === 3) {
          const sparks = scene.add.particles(x, y, softDotTexture(scene), {
            emitting: false, tint, speed: { min: 32, max: 90 }, lifespan: 420,
            scale: { start: 0.18, end: 0 }, blendMode: Phaser.BlendModes.ADD,
          });
          row.add(sparks);
          flashes.push(sparks);
          sparks.explode(power * 5);
        }
        if (i === 0 && item.rarity === 'legendary') celebrate();
        else if (i === 0 && rank[item.rarity] >= 2) getApp(scene).audio.play('reward', 0.65, item.rarity === 'unique' ? 1.18 : 1);
      },
    }));
  });
  pages(list, rows, w, h);
  return finish;
}
