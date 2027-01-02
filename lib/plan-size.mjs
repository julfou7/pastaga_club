import { dist, radius } from "./physics.mjs";

export const smallestInPlan = 8.5;
const smallestJack = 1.9;

// World radius for both the mesh and its HUD. Only the readability boost is
// negotiable. Two neighbours share the space in proportion to their sizes.
export function drawnRadius(p, scale, least, balls) {
  const real = radius(p.k);
  if (!scale) return real;
  const pixels = Math.max(least * real / radius(0), p.k === 3 ? smallestJack : 0);
  let size = pixels / scale;
  if (least === smallestInPlan && size > real && p.k !== 3 && !p.out && !p.q) {
    for (const other of balls) {
      if (p.id === other.id || other.k === 3 || other.out || other.q) continue;
      size = Math.min(size, dist(p, other) * real / (real + radius(other.k)));
    }
  }
  return Math.max(real, size);
}
