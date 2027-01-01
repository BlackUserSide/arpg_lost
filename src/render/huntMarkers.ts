import type { Vec2 } from '../core/math';

/** Coordinates are HUD pixels, after projection and zoom. Keep arrows outside the skill cluster. */
export class HuntMarkers {
  private readonly spots: { x: number; y: number; angle: number | null }[] = [];
  private used = 0;
  private top = 0;
  private right = 0;
  private bottom = 0;
  private height = 0;
  private limit = 0;
  private clusterY = 0;
  private touch = false;

  layout(width: number, height: number, top: number, clusterTop?: number, clusterLeft = width): void {
    this.touch = clusterTop !== undefined;
    this.height = height;
    this.top = top;
    this.right = width - 22;
    this.bottom = Math.max(top + 34, height - (this.touch ? 27 : height < 520 ? 130 : 168));
    this.limit = clusterLeft - 23;
    this.clusterY = clusterTop === undefined ? height : clusterTop - 33;
  }

  reset(): void {
    this.used = 0;
  }

  place(x: number, feet: number, lift: number, hero: Vec2) {
    const { top, right, bottom, height, limit, clusterY, touch } = this;
    const y = Math.max(top, feet - lift);
    const edge = x < 22 || x > right || feet < top + 32 || feet > height ||
      y > bottom || (x > limit && y > clusterY);
    const angle = Math.atan2(feet - hero.y, x - hero.x);
    let px = x, py = y;
    if (edge) {
      // Cast from the hero, even when camera bounds have moved it away from centre.
      const cx = Math.max(22, Math.min(right, hero.x));
      const cy = Math.max(top, Math.min(bottom, hero.y));
      const dx = Math.cos(angle), dy = Math.sin(angle);
      const reach = Math.min(dx ? ((dx > 0 ? right : 22) - cx) / dx : Infinity,
        dy ? ((dy > 0 ? bottom : top) - cy) / dy : Infinity);
      px = cx + dx * reach;
      py = cy + dy * reach;
      if (px > limit && py > clusterY) {
        const t = Math.max(dx > 0 ? (limit - cx) / dx : 0, dy > 0 ? (clusterY - cy) / dy : 0);
        px = Math.max(22, Math.min(right, cx + dx * t));
        py = Math.max(top, Math.min(bottom, cy + dy * t));
        if (py > clusterY) px = Math.min(limit, px);
      }
    }
    // Nearby targets can share a bearing. Keep each arrow's true direction as we spread them.
    const spot = this.spots[this.used] ??= { x: 0, y: 0, angle: null };
    spot.angle = edge ? angle : null;
    const side = edge && (px <= 23 || px >= right - 1 || (py > clusterY && px >= limit - 1));
    if (touch && px < 155) py = Math.max(py, 116);
    // Along a side, stack vertically first so a tight pack cannot cover the hero.
    for (let i = 0; i <= 16; i++) {
      const shift = Math.ceil(i / 2) * (i % 2 ? -34 : 34);
      if (side && this.free(px, py + shift, hero)) {
        py += shift;
        break;
      }
      if (this.free(px + shift, py, hero)) {
        px += shift;
        break;
      }
    }
    spot.x = px;
    spot.y = py;
    this.used++;
    return spot;
  }

  private free(x: number, y: number, hero: Vec2) {
    const { top, right, bottom, limit, clusterY, touch } = this;
    if (x < 22 || x > right || y < top || y > bottom || (x > limit && y > clusterY)) return false;
    if (touch && x < 155 && y < 116) return false;
    if (Math.hypot(x - hero.x, y - hero.y + 16) < 40) return false;
    for (let j = 0; j < this.used; j++) {
      const other = this.spots[j]!;
      if (Math.hypot(x - other.x, y - other.y) < 32) return false;
    }
    return true;
  }
}
