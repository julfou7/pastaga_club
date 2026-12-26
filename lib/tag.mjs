// Where to write « Le point » next to the boule that holds it, without hiding anything useful.
export const tag = { w: 66, h: 22, gap: 9 };

// Shared area between the tag centred on (x, y) and a round obstacle, taken as a square.
const overlap = (x, y, o, w) =>
  Math.max(0, Math.min(x + w / 2, o.x + o.r) - Math.max(x - w / 2, o.x - o.r)) *
  Math.max(0, Math.min(y + tag.h / 2, o.y + o.r) - Math.max(y - tag.h / 2, o.y - o.r));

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

/**
 * Picks a spot around the boule. `obstacles` are circles on screen: jack, boules, guide, ring.
 * `area` is what the banners leave free. `last` is the spot of the previous frame: it is kept
 * while it is about as good, so that the tag does not jump around while the boules roll. `w`: its width.
 */
export function placeTag(boule, obstacles, area, last = -1, w = tag.w) {
  const spots = [];
  for (const far of [0, 26, 52]) {
    const dy = boule.r + tag.gap + tag.h / 2 + far,
      dx = boule.r + tag.gap + w / 2 + far;
    spots.push([0, -dy], [dx, 0], [-dx, 0], [dx, -dy], [-dx, -dy], [0, dy], [dx, dy], [-dx, dy]);
  }
  const cost = ([dx, dy]) => {
    const x = boule.x + dx,
      y = boule.y + dy,
      out =
        Math.max(0, area.left - (x - w / 2), x + w / 2 - area.right) +
        Math.max(0, area.top - (y - tag.h / 2), y + tag.h / 2 - area.bottom);
    // A stem over the guide hides it as surely as the tag does.
    return obstacles.reduce((sum, o) => sum + 10 * overlap(x, y, o, w) + 20 * crossing(boule, x, y, o), out * 1000);
  };
  const costs = spots.map(cost),
    least = Math.min(...costs),
    // A slightly better spot is not worth a jump.
    spot = costs[last] <= least + 6 ? last : costs.indexOf(least);
  return { x: boule.x + spots[spot][0], y: boule.y + spots[spot][1], spot };
}

/**
 * Where to write a distance on the line it measures: the rightmost point of `line` where the figure stays on the
 * screen and clear of `covers`, the boxes { left, top, right, bottom } taken by the page. Null when there is none.
 */
export function placeOnLine(line, w, h, screen, covers) {
  const clear = 4,
    fits = ({ x, y }) =>
      x - w / 2 >= 6 && x + w / 2 <= screen.w - 6 && y - h / 2 >= 6 && y + h / 2 <= screen.h - 6 &&
      !covers.some((c) => x + w / 2 > c.left - clear && x - w / 2 < c.right + clear && y + h / 2 > c.top - clear && y - h / 2 < c.bottom + clear);
  return line.reduce((best, p) => (fits(p) && (!best || p.x > best.x) ? p : best), null);
}

/**
 * Height and top of the magnifier on an upright phone of height `H`: `h` high at mid-height, but never lower than
 * `floor`, where the page starts to write. It goes up to the level of the jack, then shrinks by a quarter at most.
 */
export function lensPlace(h, H, floor) {
  const top = Math.round(H * 0.43),
    y = Math.round(Math.min(H * 0.5, Math.max(top, floor - h)));
  return { h: Math.round(Math.max(h * 0.75, Math.min(h, floor - y))), y };
}
