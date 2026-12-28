// The ground of a game: a gentle slope, stones and the holes of the earlier boules. This is where
// luck comes from. Nothing is drawn at random during a throw: the ground is drawn once, for the
// whole game, and everything follows from it. So the server, every player and a reloaded page see
// the same throw, and the same gesture on the same ground always gives the same result.
// Settings: `tuning.ground` in lib/physics.mjs. Rules: docs/GAMEPLAY.md.
import { holeShape } from "./holes.mjs";
import { maps, mapOf } from "./maps.mjs";

const width = 4,
  length = 15, // terrain, in metres
  beyond = 99; // past the end of any board
const tau = 2 * Math.PI;
// Integers only, so that every browser draws the same numbers.
function mix(a) {
  a = Math.imul(a ^ (a >>> 15), 1 | a);
  a = (a + Math.imul(a ^ (a >>> 7), 61 | a)) ^ a;
  return (a ^ (a >>> 14)) >>> 0;
}
function generator(seed) {
  let a = seed | 0;
  return () => mix((a = (a + 0x6d2b79f5) | 0)) / 4294967296;
}
const mm = (v) => Math.round(v * 1000) / 1000;

// Seed of a new ground. It is never 0: a game without a seed is played on a flat, bare ground.
export const newSoil = (random = Math.random) => 1 + Math.floor(random() * 2147483646);
// What the ground of a map changes to the reference, or nothing. The daily challenge is the same for
// everyone, whatever the map. « Les 100 défis » were tuned on the grounds of 26 December 2026 and keep them (`first`).
// One of them may change its own (`g.cent.ground`).
const own = (g) => {
  if (g.defi) return undefined;
  const { ground: today, first } = maps[mapOf(g.map)],
    ground = g.cent && first ? first : today;
  return g.cent?.ground ? { ...ground, ...g.cent.ground } : ground;
};
// Ground of a game, seen from the circle. The teams change ends after each mène, the ground stays. It
// carries the settings of its map, so that a throw read later is still played on the same ground.
export const soilOf = (g) =>
  g.soil ? { seed: g.soil, side: g.round % 2 ? 1 : -1, ...(own(g) && { set: own(g) }) } : undefined;
// The boards around the terrain, seen from the circle, where the scenery shows them. The scenery turns round
// with the teams, so what was on the left is then on the right, and the far end is behind the circle.
export function boardsOf(g) {
  const { boards } = maps[mapOf(g.map)];
  if (!boards) return undefined;
  const { left, right, near, far } = boards;
  if (g.tir || g.round % 2) return { left, right, near, far };
  const turned = (side) =>
    typeof side === "number" ? side : side.map(([, off], i) => [i ? length - side[i - 1][0] : beyond, off]).reverse();
  return { left: turned(right), right: turned(left), near: far, far: near };
}
// Every setting of a ground: the reference, and what its map changes.
export const settle = (soil, reference) => (soil?.set ? { ...reference, ...soil.set } : reference);
// A ground in a few words, from its settings. It says what one sees and feels, never what to play. An
// ordinary speed is left out when there is something else to say.
export function feelOf({ speed, bounce, lean, slope, stones, zones, bank }) {
  const [side, long] = lean.map(Math.abs),
    words = [
      speed < 0.95 ? "lent" : speed <= 1.1 ? "" : speed <= 1.3 ? "rapide" : "très rapide",
      bounce > 1.25 ? "dur" : bounce < 0.8 ? "souple" : "",
      bank ? "une vraie pente d'un côté" : "",
      bank || Math.max(side, long) < 0.01 ? "" : side >= long ? "penché sur le côté" : "penché dans la longueur",
      slope < 0.025 ? "bien plat" : slope > 0.05 ? "bosselé" : "",
      zones ? "dur par endroits, mou à d'autres" : "",
    ].filter(Boolean),
    rough = stones < 40 ? "presque sans cailloux" : stones < 110 ? "peu de cailloux" : stones <= 200 ? "quelques cailloux" : "plein de cailloux",
    text = [...(words.length ? words : ["ni lent ni rapide"]), rough].join(", ");
  return text[0].toUpperCase() + text.slice(1);
}

// From the frame of the throwing circle to the terrain, and back.
const across = (x, { side }, origin) => side * (origin.x + x),
  along = (z, { side }, origin) => (side > 0 ? origin.z + z : length - origin.z - z);

// `bank`: one side of the terrain is dug, for real: the only relief that has a height. The rest only pushes the boules.
// It goes down from `top` to `foot` (m from the middle, on the left of the first circle) by `drop` (m), then comes
// softly back up to the foot of the boards, like any ditch. `round`: how wide the edges of the slope are. It fades within `fade` (m) of `ends`, along the terrain.
// Height at a spot of the terrain, 0 or less, then how it rises along x and along z.
export function bankAt({ top, foot, drop, round, ends, fade }, X, Z) {
  if (X >= top || Z <= ends[0] || Z >= ends[1]) return [0, 0, 0];
  const wide = top - foot,
    steep = 1 / (wide - round),
    u = Math.min(wide, top - X),
    // The slope sets in evenly, stays the same, and goes away evenly.
    [deep, tilt] =
      u < round ? [(steep * u * u) / 2 / round, (steep * u) / round]
      : u <= wide - round ? [steep * (u - round / 2), steep]
      : [1 - (steep * (wide - u) ** 2) / 2 / round, (steep * (wide - u)) / round],
    // From the foot to 60 cm past the line, where the boards stand.
    far = width / 2 + 0.6 + foot,
    v = Math.max(0, foot - X) / far,
    low = drop * Math.max(0, deep - v * v),
    side = v < 1 ? drop * (tilt - (2 * v) / far) : 0,
    ease = (d) => (d >= fade ? [1, 0] : [(d / fade) ** 2 * (3 - (2 * d) / fade), (6 * (d / fade) * (1 - d / fade)) / fade]),
    [a, da] = ease(Z - ends[0]),
    [b, db] = ease(ends[1] - Z);
  return [-low * a * b, side * a * b, -low * (da * b - a * db)];
}
// Height of the ground at a spot of the frame of the circle, measured from the circle. Null where all of it is level.
export function reliefOf(soil, origin, reference) {
  const bank = soil && settle(soil, reference).bank;
  if (!bank) return null;
  const at = (x, z) => bankAt(bank, across(x, soil, origin), along(z, soil, origin))[0],
    level = at(0, 0);
  // `level`: how much lower than the rest of the terrain the circle lies.
  return Object.assign((x, z) => at(x, z) - level, { level });
}

const cell = 0.5,
  columns = width / cell + 2; // stones are sorted in squares, with a margin around the terrain
const at = (x, z) => Math.floor((x + width / 2) / cell) + 1 + columns * (Math.floor(z / cell) + 1);
// The last grounds used. The server plays several games.
const known = new Map();
function drawn(seed, { stones, size, heaps }) {
  const key = [seed, stones, size, heaps && Object.values(heaps)].join();
  if (known.has(key)) return known.get(key);
  const random = generator(seed);
  // Long waves, from 6 to 14 m, add up to the slope. `share`: their part of the steepest slope.
  const waves = Array.from({ length: 3 }, () => {
    const turn = random() * tau,
      k = tau / (6 + 8 * random());
    return { x: k * Math.cos(turn), z: k * Math.sin(turn), phase: random() * tau, share: (0.4 + 0.6 * random()) / 3 };
  });
  const list = Array.from({ length: stones }, () => ({
    x: mm((random() - 0.5) * width),
    z: mm(random() * length),
    r: mm(size[0] + (size[1] - size[0]) * random() ** 2), // most of them are small
    turn: mm(random() * tau),
  }));
  // Patches where the ground is worn, on the way to the jack from both ends.
  const spots = Array.from({ length: heaps?.count ?? 0 }, () => [
    (random() - 0.5) * (width - 1),
    4 + random() * (length - 7),
  ]);
  if (heaps) {
    list.slice(0, Math.round(heaps.share * stones)).forEach((s, i) => {
      const [x, z] = spots[i % spots.length],
        away = heaps.reach * Math.sqrt(random()),
        turn = random() * tau;
      s.x = mm(Math.max(-width / 2, Math.min(width / 2, x + away * Math.cos(turn))));
      s.z = mm(z + away * Math.sin(turn));
    });
  }
  const squares = new Map();
  for (const s of list)
    for (const key of new Set([-1, 1].flatMap((i) => [-1, 1].map((j) => at(s.x + 0.12 * i, s.z + 0.12 * j)))))
      squares.set(key, [...(squares.get(key) ?? []), s]);
  if (known.size >= 8) known.delete(known.keys().next().value);
  const ground = { waves, list, squares, spots };
  known.set(key, ground);
  return ground;
}

// Stones to draw, in the frame of the circle.
export function stonesOf(soil, origin, set) {
  if (!soil) return [];
  return drawn(soil.seed, settle(soil, set)).list.map(({ x, z, r, turn }) => ({
    x: soil.side * x - origin.x,
    z: (soil.side > 0 ? z : length - z) - origin.z,
    r,
    turn: turn + (soil.side > 0 ? 0 : Math.PI),
  }));
}

// Patches of stones to draw, in the frame of the circle. `r`: half of their width.
export function heapsOf(soil, origin, set) {
  if (!soil) return [];
  const all = settle(soil, set);
  return drawn(soil.seed, all).spots.map(([x, z]) => ({
    x: soil.side * x - origin.x,
    z: (soil.side > 0 ? z : length - z) - origin.z,
    r: all.heaps.reach,
  }));
}

// Zones where the boules roll differently: `hard`, `soft` and `grass`. Each kind has its `count`, its
// `reach` (smallest and largest radius, m) and the `speed` of the ground in its middle. They have their
// own draw, so a map without zones keeps the ground it had. No two overlap.
const areas = new Map();
function zonesOf(seed, zones) {
  if (!zones) return [];
  const key = seed + JSON.stringify(zones);
  if (areas.has(key)) return areas.get(key);
  const random = generator(seed ^ 0x5bd1e995),
    list = [];
  for (const [kind, { count, reach, speed, sink = 0, spring = 1 }] of Object.entries(zones))
    for (let i = 0; i < count; i++)
      // A few tries, then this one is left out: the ground is full.
      for (let t = 0; t < 30; t++) {
        const r = mm(reach[0] + (reach[1] - reach[0]) * random()),
          x = mm((random() - 0.5) * (width - 0.8)),
          z = mm(2.2 + random() * (length - 4.4));
        if (list.some((q) => Math.hypot(q.x - x, q.z - z) < 1.15 * (q.r + r))) continue;
        list.push({ kind, x, z, r, speed, sink, spring, turns: [mm(random() * tau), mm(random() * tau)] });
        break;
      }
  if (areas.size >= 8) areas.delete(areas.keys().next().value);
  areas.set(key, list);
  return list;
}
// How much a spot of the terrain belongs to a zone, from 0 to 1. The edge is uneven, and 30 % of the
// radius wide. What is drawn (lib/court.js) and what a boule feels both come from here.
export function within({ x, z, r, turns }, X, Z) {
  const dx = X - x,
    dz = Z - z,
    d = Math.hypot(dx, dz);
  if (d > 1.3 * r) return 0;
  const a = Math.atan2(dz, dx),
    edge = r * (1 + 0.16 * Math.sin(3 * a + turns[0]) + 0.09 * Math.sin(7 * a + turns[1]));
  return Math.min(1, Math.max(0, (edge - d) / (0.3 * r)));
}
// Zones to draw, in the frame of the terrain, which does not move when the teams change ends.
export const zonesToDraw = (soil, set) => (soil ? zonesOf(soil.seed, settle(soil, set).zones) : []);
// Kind of the zone at a spot of the frame of the circle, if any.
export const zoneAt = (soil, origin, set, x, z) =>
  zonesToDraw(soil, set).find((area) => within(area, across(x, soil, origin), along(z, soil, origin)) > 0.5)?.kind;

// What the gravel does to a raspaille, too fast to follow the ground: at a spot of the frame of the
// circle, from -1 (left) to 1 (right), mostly near 0. One centimetre further, it is another draw. It
// needs no soil: gravel is everywhere, even where the ground is flat and bare.
export function grit(x, z, soil = { seed: 1, side: 1 }, origin) {
  const a = mix((soil.seed ^ Math.imul(Math.floor(across(x, soil, origin) * 100), 0x9e3779b1)) | 0),
    b = mix((a ^ Math.imul(Math.floor(along(z, soil, origin) * 100), 0x85ebca6b)) | 0);
  return ((b & 0xffff) + (b >>> 16)) / 65535 - 1;
}
// What a boule feels, at a spot of the frame of the circle. Null on a flat, bare ground.
// `slope`: rise of the ground (m per m) along x and z, under a boule that rolls.
// `kick`: the same under a boule that falls. It also meets the gravel, `rough` times harder, never twice
// the same. The third number, from -1 to 1 and mostly near 0, is for the height of its bounce.
// `relief`: height of the ground, see `reliefOf`, or null.
// `pace`: how far a boule rolls there, compared with the rest of the terrain. `sink`: share of its bounce
// and of its speed that a boule loses when it lands there. `spring`: how much higher it bounces there.
export function terrain(soil, origin, holes, reference) {
  if (!soil) return null;
  const set = settle(soil, reference);
  const { seed, side } = soil,
    { waves, squares } = drawn(seed, set);
  const prints = holes.map((p) => {
    const { r, depth, stretch, heading } = holeShape(p),
      ahead = r * (stretch - 1),
      cos = Math.cos(heading),
      sin = Math.sin(heading);
    return { x: p.x + ahead * cos, z: p.z + ahead * sin, cos, sin, long: r * stretch, wide: r, deep: set.hole * depth };
  });
  function slope(x, z) {
    const X = across(x, soil, origin),
      Z = along(z, soil, origin);
    // The whole terrain leans, then come the waves.
    let [gx, gz] = set.lean;
    // `fold`: from there on (m), it leans another way.
    if (set.fold) {
      const share = Math.min(1, Math.max(0, Z - set.fold.at + 0.5));
      gx += share * (set.fold.lean[0] - gx);
      gz += share * (set.fold.lean[1] - gz);
    }
    if (set.bank) {
      const [, dx, dz] = bankAt(set.bank, X, Z);
      gx += dx;
      gz += dz;
    }
    for (const w of waves) {
      const s = (set.slope * w.share * Math.cos(w.x * X + w.z * Z + w.phase)) / Math.hypot(w.x, w.z);
      gx += s * w.x;
      gz += s * w.z;
    }
    // A stone half buried: a smooth bump, wider than the stone because the boule is round.
    for (const s of squares.get(at(X, Z)) ?? []) {
      const dx = X - s.x,
        dz = Z - s.z,
        d = dx * dx + dz * dz,
        reach = (0.018 + s.r) ** 2;
      if (d > 5 * reach) continue;
      const bump = (-2 * set.stone * s.r * Math.exp(-d / reach)) / reach;
      gx += bump * dx;
      gz += bump * dz;
    }
    gx *= side;
    gz *= side;
    // Only the deepest hole counts: several throws on one spot do not dig a well.
    let deepest = 0,
      hx = 0,
      hz = 0;
    for (const p of prints) {
      const dx = x - p.x,
        dz = z - p.z,
        u = (dx * p.cos + dz * p.sin) / p.long,
        w = (dz * p.cos - dx * p.sin) / p.wide,
        d = u * u + w * w;
      if (d > 5) continue;
      const deep = p.deep * Math.exp(-d);
      if (deep <= deepest) continue;
      deepest = deep;
      hx = 2 * deep * ((u * p.cos) / p.long - (w * p.sin) / p.wide);
      hz = 2 * deep * ((u * p.sin) / p.long + (w * p.cos) / p.wide);
    }
    return [gx + hx, gz + hz];
  }
  const areas = zonesOf(seed, set.zones);
  function zone(x, z) {
    const X = across(x, soil, origin),
      Z = along(z, soil, origin);
    let pace = 1,
      sink = 0,
      spring = 1;
    for (const area of areas) {
      const share = within(area, X, Z);
      if (!share) continue;
      pace += share * (area.speed - 1);
      sink += share * area.sink;
      spring += share * (area.spring - 1);
    }
    return { pace, sink, spring };
  }
  // Stone under a fast boule: its radius, and where it lies from it, in the frame of the circle.
  function stoneAt(x, z, margin) {
    const X = across(x, soil, origin),
      Z = along(z, soil, origin);
    const s = (squares.get(at(X, Z)) ?? []).find((s) => (X - s.x) ** 2 + (Z - s.z) ** 2 < (s.r + margin) ** 2);
    return s && { r: s.r, x: side * (s.x - X), z: side * (s.z - Z), stone: s };
  }
  function kick(x, z, rough = 1) {
    const [gx, gz] = slope(x, z);
    // Each square centimetre of gravel sends the boule its own way.
    const a = mix((seed ^ Math.imul(Math.floor(across(x, soil, origin) * 100), 0x9e3779b1)) | 0),
      b = mix((a ^ Math.imul(Math.floor(along(z, soil, origin) * 100), 0x85ebca6b)) | 0),
      grain = (n) => ((n & 0xffff) + (n >>> 16)) / 65535 - 1; // from -1 to 1, mostly near 0
    const c = mix((b + 0x6d2b79f5) | 0),
      loose = rough * set.gravel;
    return [set.tilt * gx + loose * grain(b), set.tilt * gz + loose * grain(c), grain(mix((c + 0x6d2b79f5) | 0))];
  }
  return { slope, kick, stoneAt, zone: areas.length ? zone : null, relief: reliefOf(soil, origin, reference) };
}
