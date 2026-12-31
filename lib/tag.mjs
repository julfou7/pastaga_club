// Where to write « Le point » next to the boule that holds it, without hiding anything useful.
export const tag = { w: 66, h: 22, gap: 9 };

// Shared area between the tag centred on (x, y) and a round obstacle, taken as a square.
const overlap = (x, y, o, w, h) =>
  Math.max(0, Math.min(x + w / 2, o.x + o.r) - Math.max(x - w / 2, o.x - o.r)) *
  Math.max(0, Math.min(y + h / 2, o.y + o.r) - Math.max(y - h / 2, o.y - o.r));

// How far the stem from the boule to (x, y) runs into an obstacle.
function crossing(boule, x, y, o) {
  const dx = x - boule.x,
    dy = y - boule.y,
    t = ((o.x - boule.x) * dx + (o.y - boule.y) * dy) / (dx * dx + dy * dy),
    near = Math.min(1, Math.max(0, t));
  return Math.hypot(o.x - boule.x, o.y - boule.y) < 1
    ? 0 // The boule itself.
    : Math.max(0, o.r - Math.hypot(boule.x + dx * near - o.x, boule.y + dy * near - o.y));
}

/** Whether the label `box` { x, y, w, h }, centred there, and its stem from `from` leave the disc of radius `r` around `spot` in sight. */
export const keepsClear = (spot, r, box, from) => !overlap(box.x, box.y, { ...spot, r }, box.w, box.h) && !crossing(from, box.x, box.y, { ...spot, r });

/**
 * Picks a spot around the boule. `obstacles` are circles on screen: jack, boules, guide, ring.
 * `area` is what the banners leave free. `last` is the spot of the previous frame: it is kept
 * while it is about as good, so that the tag does not jump around while the boules roll. `w` and `h`: its size.
 */
export function placeTag(boule, obstacles, area, last = -1, w = tag.w, h = tag.h) {
  const spots = [];
  for (const far of [0, 26, 52]) {
    const dy = boule.r + tag.gap + h / 2 + far,
      dx = boule.r + tag.gap + w / 2 + far;
    spots.push([0, -dy], [dx, 0], [-dx, 0], [dx, -dy], [-dx, -dy], [0, dy], [dx, dy], [-dx, dy]);
  }
  const cost = ([dx, dy]) => {
    const x = boule.x + dx,
      y = boule.y + dy,
      out =
        Math.max(0, area.left - (x - w / 2), x + w / 2 - area.right) +
        Math.max(0, area.top - (y - h / 2), y + h / 2 - area.bottom);
    // A stem over the guide hides it as surely as the tag does.
    return obstacles.reduce((sum, o) => sum + 10 * overlap(x, y, o, w, h) + 20 * crossing(boule, x, y, o), out * 1000);
  };
  const costs = spots.map(cost),
    least = Math.min(...costs),
    // A slightly better spot is not worth a jump.
    spot = costs[last] <= least + 6 ? last : costs.indexOf(least);
  return { x: boule.x + spots[spot][0], y: boule.y + spots[spot][1], spot };
}

/**
 * Where to write a distance on the line it measures: the number of the rightmost point of `line` where the figure stays on
 * the screen and clear of `covers`, the boxes { left, top, right, bottom } taken by the page. Null when there is none.
 * `last`: the one chosen before. It stays as long as it is clear.
 */
export function keepOnLine(line, w, h, screen, covers, last = null) {
  const clear = 4,
    fits = ({ x, y }) =>
      x - w / 2 >= 6 && x + w / 2 <= screen.w - 6 && y - h / 2 >= 6 && y + h / 2 <= screen.h - 6 &&
      !covers.some((c) => x + w / 2 > c.left - clear && x - w / 2 < c.right + clear && y + h / 2 > c.top - clear && y - h / 2 < c.bottom + clear);
  if (last != null && line[last] && fits(line[last])) return last;
  return line.reduce((best, p, i) => (fits(p) && (best == null || p.x > line[best].x) ? i : best), null);
}

/**
 * A place `a` on a line, brought just enough along it to stay between `low` and `high` on screen. `seen(a)`: where it is
 * on screen, growing with `a`. `ends`: the two ends of the line. It slides evenly with the camera, without a jump.
 */
export function slideIn(seen, a, low, high, ends) {
  const at = seen(a);
  if (at >= low && at <= high) return a;
  const over = at > high;
  let inside = ends[over ? 0 : 1],
    outside = a;
  for (let i = 0; i < 20; i++) {
    const half = (inside + outside) / 2;
    if (over ? seen(half) > high : seen(half) < low) outside = half;
    else inside = half;
  }
  return inside;
}

/**
 * Place of the magnifier on an upright phone `W` wide: in the sky and the scenery, under what the page writes at the top, down to `top`,
 * and over the game: the `things` { x, y, r } it must not hide. `h` high, and `wide` times as wide, it shrinks by a third at most.
 * On the right, or on the left when it is larger there: messages come on the left. Returns { x, y, w, h }.
 */
export function lensPlace(h, wide, W, top, things) {
  const edge = 8,
    gap = 8,
    place = (left) => {
      let high = h;
      // Narrower, it may pass beside one of them.
      for (let i = 0; i < 4; i++) {
        const w = high * wide,
          x = left ? edge : W - edge - w,
          floor = Math.min(...things.filter((p) => p.x + p.r > x - gap && p.x - p.r < x + w + gap).map((p) => p.y - p.r - gap), Infinity);
        if (floor >= top + high) break;
        high = Math.max(h * 0.67, floor - top);
      }
      return { x: Math.round(left ? edge : W - edge - high * wide), y: Math.round(top), w: Math.round(high * wide), h: Math.round(high) };
    },
    [right, left] = [place(false), place(true)];
  return left.h > right.h + 12 ? left : right;
}
