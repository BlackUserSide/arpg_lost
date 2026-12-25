import Phaser from 'phaser';
import { UI } from './ui';

/** Clip long descriptions while keeping actions outside the scrolling region. */
export function scrollDetails(
  parent: Phaser.GameObjects.Container, body: Phaser.GameObjects.Container,
  x: number, y: number, width: number, height: number, overflow: number,
): void {
  const scene = parent.scene;
  const hit = scene.add.zone(x, y, width, height).setOrigin(0).setInteractive();
  const thumbH = height * height / (height + overflow);
  const thumb = scene.add.rectangle(x + width - 3, y, 3, thumbH, UI.gold).setOrigin(0);
  parent.add([hit, thumb]);
  const start = body.y;
  const scroll = (delta: number): void => {
    const offset = Phaser.Math.Clamp(start - body.y + delta, 0, overflow);
    body.y = start - offset;
    for (const part of body.list) {
      if (part instanceof Phaser.GameObjects.Text) {
        const top = body.y + part.y;
        const from = Math.max(0, y - top);
        const to = Math.min(part.height, y + height - top);
        part.setVisible(to > from);
        if (to > from) part.setCrop(0, from, part.width, to - from);
      } else if (part instanceof Phaser.GameObjects.Image || part instanceof Phaser.GameObjects.Rectangle) {
        const center = body.y + part.y;
        part.setVisible(center - part.displayHeight / 2 >= y && center + part.displayHeight / 2 <= y + height);
      }
    }
    thumb.y = y + offset * (height - thumbH) / overflow;
  };
  scroll(0);
  hit.on('wheel', (_p: Phaser.Input.Pointer, _dx: number, dy: number) => scroll(dy));
  hit.on('pointermove', (p: Phaser.Input.Pointer) => {
    if (p.isDown && hit.getBounds().contains(p.downX, p.downY)) scroll(p.prevPosition.y - p.y);
  });
}
