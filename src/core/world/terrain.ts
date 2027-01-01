import { add, distance, dot, normalize, scale, sub, vec, type Vec2 } from '../math';
import { clampToArena, type Obstacle, type WorldState } from './state';

/** First contact along a unit ray, with the obstacle expanded by the moving body's radius. */
function contact(pos: Vec2, dir: Vec2, radius: number, obstacle: Obstacle): number {
  const offset = sub(obstacle.pos, pos);
  const along = dot(offset, dir);
  if (along <= 0) return Infinity;
  const across = offset.x * dir.y - offset.y * dir.x;
  const chordSq = (obstacle.radius + radius) ** 2 - across ** 2;
  return chordSq > 0 ? along - Math.sqrt(chordSq) : Infinity;
}

export function travelDistance(world: WorldState, pos: Vec2, radius: number, dir: Vec2, range: number): number {
  let limit = range;
  for (const axis of ['x', 'y'] as const) {
    if (!dir[axis]) continue;
    const end = axis === 'x' ? world.bounds.width : world.bounds.height;
    const wall = dir[axis] > 0 ? end - radius : radius;
    limit = Math.min(limit, (wall - pos[axis]) / dir[axis]);
  }
  for (const obstacle of world.obstacles) limit = Math.min(limit, contact(pos, dir, radius, obstacle));
  return Math.max(0, limit);
}

export function movementEnd(world: WorldState, pos: Vec2, radius: number, dir: Vec2, range: number): Vec2 {
  const travel = world.solidTerrain ? travelDistance(world, pos, radius, dir, range) : range;
  return clampToArena(add(pos, scale(dir, travel)), radius, world);
}

export function clearShot(world: WorldState, from: Vec2, to: Vec2): boolean {
  if (!world.solidTerrain) return true;
  const dir = normalize(sub(to, from));
  const range = distance(from, to);
  return !world.obstacles.some(o => distance(from, o.pos) < o.radius || contact(from, dir, 0, o) < range);
}

/**
 * The temple has one isolated circular ruin. If the straight approach is blocked, follow
 * the nearer tangent of the expanded circle until the target is reachable. Break ties
 * consistently even when a pursuer and target are diametrically opposite.
 */
export function detour(world: WorldState, body: { pos: Vec2; radius: number }, target: Vec2, gap: number): Vec2 | undefined {
  if (!world.solidTerrain) return;
  const dir = normalize(sub(target, body.pos));
  for (const obstacle of world.obstacles) {
    if (contact(body.pos, dir, body.radius, obstacle) >= gap && clearShot(world, body.pos, target)) continue;
    const offset = sub(obstacle.pos, body.pos);
    const inward = normalize(offset);
    const side = inward.x * dir.y - inward.y * dir.x >= 0 ? 1 : -1;
    const sine = Math.min(1, (obstacle.radius + body.radius) / distance(body.pos, obstacle.pos));
    const tangent = vec(-inward.y * side, inward.x * side);
    return add(scale(inward, Math.sqrt(1 - sine * sine)), scale(tangent, sine));
  }
}
