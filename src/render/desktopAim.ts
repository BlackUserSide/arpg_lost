import type { Vec2 } from '../core/math';
import { desktopAim } from '../data/controls';
import type { AimTarget, ScreenRect } from './touchAim';

interface Body {
  readonly sprite: Vec2 & { readonly visible: boolean };
  readonly scale: number;
}

/** Pick against the drawn body. The simulation resolves its ID again when firing. */
export function desktopTarget(
  mobs: readonly (AimTarget & { id: number })[],
  actors: ReadonlyMap<number, Body>,
  cursor: Vec2,
  view: ScreenRect,
  zoom: number,
  bodyHeight: number,
  previous?: number,
): number | undefined {
  let hovered: number | undefined;
  let retained: number | undefined;
  let nearest: number | undefined;
  let bestCenter = Infinity;
  let bestEdge = Infinity;
  for (const mob of mobs) {
    const actor = actors.get(mob.id);
    if (mob.life <= 0 || !actor?.sprite.visible) continue;
    const x = actor.sprite.x;
    const y = actor.sprite.y - bodyHeight * actor.scale * 0.5;
    const dx = Math.max(view.x - x, 0, x - view.x - view.width);
    const dy = Math.max(view.y - y, 0, y - view.y - view.height);
    if (dx * dx + dy * dy > mob.radius ** 2) continue;
    const distance = Math.hypot(cursor.x - x, cursor.y - y);
    const edge = (distance - mob.radius) * zoom;
    if (edge <= 0 && distance < bestCenter) {
      hovered = mob.id;
      bestCenter = distance;
    }
    if (mob.id === previous && edge <= desktopAim.retainPx) retained = mob.id;
    if (edge <= desktopAim.acquirePx && edge < bestEdge) {
      nearest = mob.id;
      bestEdge = edge;
    }
  }
  return hovered ?? retained ?? nearest;
}
