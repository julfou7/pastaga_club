import { grit, terrain } from "./ground.mjs";
// Metric units throughout. +z runs from the circle towards the far string.
export const kits = [
  {
    role: "Pointeur",
    model: "Match IT",
    gram: 730,
    mm: 73,
    finish: "Inox strié",
    rebound: 0.145,
    grip: 1.13,
  },
  {
    role: "Milieu",
    model: "Match IT",
    gram: 710,
    mm: 74,
    finish: "Inox lisse",
    rebound: 0.15,
    grip: 1,
  },
  {
    role: "Tireur",
    model: "Match+",
    gram: 690,
    mm: 75,
    finish: "Carbone lisse",
    rebound: 0.11,
    grip: 0.96,
  },
  {
    role: "But",
    model: "Buis",
    gram: 15,
    mm: 30,
    finish: "Rouge",
    rebound: 0.28,
    grip: 1.15,
  },
];
export const types = ["Pointer", "Portée", "Au fer", "Raspaille"];
// Both ways to shoot: "au fer", straight at the boule, and the raspaille, along the ground.
export const isShot = (style) => style >= 2;
// Every difficulty setting of a throw. `sweep`: needle travel time in ms, one way.
// Lists hold one value per role: pointeur, milieu, tireur. This is where roles differ.
// `force`: speed error at the end of the gauge. `sway`: line error (rad) at the end of the line
// gauge. Every throw sets its line first, then its force: two gestures, two chances to miss.
// When pointing, all three hold one value or list for Pointer and one for Portée. A rolling boule is the
// forgiving gesture, with wide greens, but the player has metres of roll to judge, on a ground that turns
// it, and it needs a free lane. A lobbed one clears the boules in front and hardly rolls, but it is the
// hard gesture: its needle is as fast as the one of a shot and its greens are thin. So each is the better choice in its own situation.
// The player aims at the landing spot. `flight`: seconds in the air for a landing 4 m away, and `keep`:
// share of the speed left once the boule has landed. Together they set how far it rolls: Pointer is a
// demi-portée that rolls for a little more than a quarter of the way, Portée lands about nine tenths of the way.
// `green`, `lane`: speed error, one per kind of throw, and distance (m) to the side once stopped,
// allowed by the green zones when pointing.
// `guide`: share of the visible flight drawn by the dashed guide, up to the landing spot.
// `zone`: radius (m) of the soft patch that shows where a pointed boule lands. It has no centre mark:
// the eye has to find the middle, and nothing tells where the boule stops.
// `carry`, `hop`, `settle`: a shot that hits the ground first keeps `carry` of its speed, bounces
// up with `hop` of its fall, then keeps `settle` on the next bounces. A short shot jumps over the
// target instead of sliding into it, and a missed shot usually runs out of the terrain.
// `glide`: share of the ground resistance felt by a boule that a shot has struck: it skids and
// skips over the gravel instead of rolling, so it goes far.
// `spin`: ground resistance of the thrown boule after it strikes. Its backspin holds it back.
// `follow`: speed kept after a direct hit. The lower it is, the easier the carreau.
// `raspaille`: the shot that rolls, a gamble for hard times. Its only asset is a slower needle. Then it
// passes or it breaks: everything on the ground is in its way, and even a perfect gesture often fails.
// `rough`: each `stride` (m), until it strikes, the gravel turns it by up to this angle (rad).
// `trip`: a stone within `brush` (m) of its line throws it up, by `trip` of its speed for a stone of
// 1 cm of radius, and turns it by up to `veer` (rad), away from the stone. `punch`: speed (m/s) at which the ideal
// throw reaches its target. `flight` (s), `height` (m) of the hand and `carry`: a low throw that lands
// early and keeps `carry` of its speed. `leap`: how fast (m/s) it takes off again when it lands,
// for each m/s above the ideal speed, and `skip`: what the next bounces keep of it. Too strong, it
// hops over the boules. `drive`: share of the lost speed that its own roll gives back after it
// strikes: it follows its target instead of taking its place.
// `rescue`: a good force makes up for a part of the line, up to `share` of its error when the force is
// perfect. It fades to nothing at the speed error given for each kind of throw, about the edge of the
// green. The greens leave it out: it is a second chance, not a promise.
// `reach`: how the distance changes both errors, for every throw and every role. They are the ones
// above at `even` (m), and follow the distance to the power `near` before it and `far` beyond, no
// further than `from` and `to`.
// `bots`: the computers, by level. They miss each gauge by up to `point` or `shot`, more or less when the
// needle is faster or slower than the one of Pointer or "au fer", and the spot they aim at by up to `spread` (m, pointeur then the others, at `even`: it follows `reach` too). They think of shooting at a boule closer to
// the jack than `range` (m), and do it with the probability `shoot` of their role. `roll`:
// how often their role prefers the raspaille when nothing is in its way. `misread`: how often they take
// Pointer for Portée, or the other way round, or do not see what blocks a raspaille. `jack`: by how far (m) they miss the distance of the jack, at most. Levels never change rules or physics.
// `jack`: the throw of the jack. It runs on screen `from` a distance `to` another (m from the circle)
// in `sweep` ms, then back. The higher the `curve`, the faster it goes at the end: a long jack is
// harder to stop in time. That is the keyboard. By hand, the jack is pulled back like a slingshot: it
// goes as far as `to` when pulled by `pull.full`, and stays in hand under `pull.rest` (shares of the
// height of the screen, so that the gesture fits under the ring on any device).
// `ground`: the part of luck. `slope`: steepest slope of the terrain (m per m). `stones`: how many,
// `size`: smallest and largest radius (m), `stone`: how high a boule climbs on one, for a radius of 1.
// `hole`: depth of the deepest print of a boule (m). A boule that falls feels `tilt` of these slopes,
// and `gravel`: the most that the loose gravel adds to them.
export const tuning = {
  point: {
    sweep: [1250, 900],
    force: [
      [0.31, 0.38, 0.45],
      [0.86, 0.98, 1.02],
    ],
    sway: [
      [0.38, 0.45, 0.52],
      [0.3, 0.37, 0.5],
    ],
    flight: [0.85, 0.98],
    keep: [0.6, 0.3],
    green: [0.022, 0.018],
    lane: [0.2, 0.15],
    guide: [1, 0.5, 0.25],
    zone: [0.24, 0.32, 0.4],
  },
  shot: {
    sweep: 900,
    force: [0.4, 0.3, 0.22],
    sway: [0.159, 0.115, 0.087],
    guide: [0.2, 0.4, 0.6],
    carry: 0.75,
    hop: 0.24,
    settle: 0.85,
    glide: 0.6,
    spin: 2.2,
    follow: [0.35, 0.35, 0.24],
  },
  raspaille: {
    sweep: 1300,
    force: [1.1, 1, 0.9],
    sway: [0.19, 0.145, 0.115],
    punch: 5.5,
    flight: 0.4,
    height: 0.5,
    carry: 0.85,
    leap: 2.5,
    skip: 0.85,
    drive: 2 / 7,
    stride: 0.3,
    rough: 0.016,
    trip: 0.22,
    brush: 0.01,
    veer: 0.12,
  },
  jack: { sweep: 1500, from: 5, to: 12, curve: 1.6, pull: { rest: 0.05, full: 0.24 } },
  rescue: { share: 0.25, point: [0.022, 0.018], fer: 0.062, raspaille: 0.22 },
  reach: { from: 6, to: 9, even: 8, near: 1.5, far: 3 },
  ground: { slope: 0.045, stones: 140, size: [0.007, 0.018], stone: 0.6, hole: 0.006, tilt: 0.4, gravel: 0.02 },
  bots: {
    apero: { point: 0.17, shot: 0.21, spread: [0.26, 0.33], range: 0.2, shoot: [0, 0.3, 0.6], roll: [0.3, 0.2, 0.1], misread: 0.3, jack: 1.2 },
    club: { point: 0.09, shot: 0.13, spread: [0.14, 0.18], range: 0.3, shoot: [0, 0.54, 0.86], roll: [0.15, 0.1, 0.05], misread: 0.15, jack: 0.7 },
    national: { point: 0.065, shot: 0.1, spread: [0.09, 0.12], range: 0.32, shoot: [0, 0.65, 0.93], roll: [0, 0, 0], misread: 0.06, jack: 0.35 },
  },
};
// Share of the usual error at `len` (m): the closer the target, the steadier the hand, for every throw.
export const strain = (len) => {
  const { from, to, even, near, far } = tuning.reach;
  return (clamp(len, from, to) / even) ** (len < even ? near : far);
};
const errors = (style) => (style === 3 ? tuning.raspaille : tuning.shot);
// Travel time of the needle (ms, one way) for a throw.
export const sweepOf = (style) => (isShot(style) ? errors(style).sweep : tuning.point.sweep[style]);
const forceOf = (style, k, len) =>
  strain(restOf(k, style, len)) * (isShot(style) ? errors(style).force[k] : tuning.point.force[style][k]);
const swayOf = (style, k, len) =>
  strain(restOf(k, style, len)) * (isShot(style) ? errors(style).sway[k] : tuning.point.sway[style][k]);
export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
export const dist = (a, b = { x: 0, z: 0 }) => Math.hypot(a.x - b.x, a.z - b.z);
export const radius = (k) => kits[k].mm / 2000;
export const gap = (a, b) =>
  Math.max(
    0,
    Math.hypot(a.x - b.x, a.z - b.z, radius(a.k) - radius(b.k)) -
      radius(a.k) -
      radius(b.k),
  );
export function bounds(origin) {
  return {
    left: -2 - origin.x,
    right: 2 - origin.x,
    near: -origin.z,
    far: 15 - origin.z,
  };
}
export function legalAim(g, pos) {
  let b = bounds(g.origin),
    jack = g.phase === "jack";
  let x = clamp(pos.x, b.left + (jack ? 0.09 : 0), b.right - (jack ? 0.09 : 0));
  let z = clamp(pos.z, 1.3, b.far - (jack ? 0.58 : 0));
  if (jack) {
    // Leave room for rolling and measure from the inside edge of a 50 cm circle.
    z = clamp(
      z,
      Math.sqrt(Math.max(0, 6.31 ** 2 - x * x)),
      Math.min(b.far - 0.58, Math.sqrt(10.21 ** 2 - x * x)),
    );
  }
  return { x, z };
}
// Soft ground: increased contact load and striations raise the effective rolling resistance.
const brake = (k) =>
  k === 3
    ? 2.45 * kits[k].grip
    : 1.88 * kits[k].grip * (kits[k].gram / 710) ** 1.25;
const G = 9.81,
  dt = 1 / 360,
  // Speed gained in one step on a slope of 1. A full sphere that rolls keeps 5/7 of its weight.
  rolling = (5 / 7) * G * dt;
function specs(k, style, len) {
  if (style === 3) return lowSpecs(k, len);
  const grip = kits[k].grip,
    isJack = k === 3;
  // The jack and "au fer" are timed on their target, a pointed boule on its landing spot.
  const T =
    isJack || style === 2
      ? (isJack ? 1.12 : 0.91) * Math.sqrt(clamp(len / 8, 0.5, 1.65))
      : tuning.point.flight[style] * Math.sqrt(clamp(len / 4, 0.4, 2.5));
  const n = Math.round(T / dt),
    t = n * dt,
    h = isJack ? 0.82 : 0.87;
  const drop = h - radius(k),
    vy = (0.5 * G * t * t - drop) / t;
  const loss = (isJack ? 0.37 : [...tuning.point.keep, tuning.shot.carry][style]) / Math.sqrt(grip);
  const decel = brake(k);
  // Pointing and "au fer" aim at the first impact. Only the jack is sent to where it stops, which
  // inverts the range on an unobstructed piste.
  let air = t,
    mult = 1,
    impact = G * t - vy;
  for (let bounce = 0; bounce < 5; bounce++) {
    mult *= bounce === 0 ? loss : 0.72;
    impact *= kits[k].rebound;
    if (impact < 0.29) break;
    air += mult * Math.ceil((2 * impact) / G / dt - 1e-8) * dt;
  }
  const roll = (mult * mult) / (2 * decel);
  const v =
    !isJack
      ? len / t
      : (2 * len) / (air + Math.sqrt(air * air + 4 * roll * len));
  // Where the boule stops on a flat, bare ground: the flight, the small bounces, then the roll.
  return { v, vy, h, loss, decel, t, rest: isJack ? len : v * air + roll * v * v };
}
// How far (m) a boule stops when it is thrown to land at `len`, on a flat, bare ground. A shot is
// measured to its target.
export const restOf = (k, style, len) => (isShot(style) ? len : specs(k, style, len).rest);
// The landing spot that makes a boule stop at `target`, on a flat, bare ground. The computers know it.
// A person has to work it out: the game never shows it.
export function landing(k, style, target) {
  let lo = 0,
    hi = 1;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (restOf(k, style, mid * dist(target)) < dist(target)) lo = mid;
    else hi = mid;
  }
  return { x: target.x * hi, z: target.z * hi };
}
// Raspaille: the speed that brings the boule to its target at `punch`, on an unobstructed piste.
function lowSpecs(k, len) {
  const { punch, flight, height: h, carry } = tuning.raspaille,
    t = Math.round(flight / dt) * dt,
    loss = carry / Math.sqrt(kits[k].grip),
    decel = brake(k);
  // (loss v)² = punch² + 2 decel (len - v t)
  const v =
    (Math.sqrt((decel * t) ** 2 + loss ** 2 * (punch ** 2 + 2 * decel * len)) - decel * t) / loss ** 2;
  return { v, vy: (0.5 * G * t * t - h + radius(k)) / t, h, loss, decel, t };
}
// The power needle represents release effort, not a pre-compensated distance.
// E = m v² / 2. At a given needle position all three sets receive the same horizontal energy.
export function sweetSpot(k, style, len) {
  if (k === 3 || k === 1) return 0;
  return (
    ((specs(k, style, len).v / specs(1, style, len).v) *
      Math.sqrt(kits[k].gram / 710) -
      1) /
    forceOf(style, k, len)
  );
}
// Green zone [lo, hi] of each gauge when pointing at the landing spot `len` away. It tells that the
// boule does what the player meant, not that the spot was well chosen. The same margin on the ground for every
// role, so it looks narrower for a hand that is less steady.
export function pointWindow(k, style, len) {
  const ideal = sweetSpot(k, style, len),
    half = tuning.point.green[style] / forceOf(style, k, len),
    line = Math.atan2(tuning.point.lane[style], restOf(k, style, len)) / swayOf(style, k, len);
  return { line: [-line, line], force: [ideal - half, ideal + half] };
}
// How at ease a role is with a throw: 0 at ease, 1 average, 2 out of its role.
export const unease = (k, style) => (isShot(style) ? 2 - k : k);
// How far a gauge can be from its best spot, on the side of `sign`, while `test` holds.
export function edge(sign, test) {
  if (!test(0)) return 0;
  // Step out first: much shorter shots can reach the target again on the bounce.
  let inside = 0,
    outside = sign * 0.03;
  while (Math.abs(outside) < 1.5 && test(outside)) {
    inside = outside;
    outside += sign * 0.03;
  }
  for (let i = 0; i < 4; i++) {
    const mid = (inside + outside) / 2;
    if (test(mid)) inside = mid;
    else outside = mid;
  }
  return inside;
}
// The same margin on both sides of the line, set by the side that fails first: aimed at the edge of
// a boule, a shot soon misses it on that side.
export function lineMargin(test) {
  const line = Math.min(edge(1, test), 0 - edge(-1, test));
  return [-line, line];
}
// How a shot aimed at `aim` meets the boule nearest to it: `side`, how far (m) the boule lies to the
// right of the line, `ahead`, how far beyond the spot aimed at, and `thin`, 0 when full and 1 when the
// two only brush. Null without a boule there.
export const reach = 0.3;
export function contactOf(aim, k, balls) {
  const near = balls
    .filter((p) => dist(p, aim) < reach)
    .sort((a, b) => dist(a, aim) - dist(b, aim))[0];
  if (!near) return null;
  const side = (near.x * aim.z - near.z * aim.x) / dist(aim);
  const ahead = (near.x * aim.x + near.z * aim.z) / dist(aim) - dist(aim);
  return { side, ahead, thin: Math.abs(side) / (radius(k) + radius(near.k)) };
}
// Gauge range [lo, hi] that drives a lone boule for a shot aimed at `len` away, for each step of the
// shot. The boule lies `side` metres to the right of the line, and `ahead` metres beyond the spot aimed
// at: the further it is, the narrower the range, down to nothing.
export function shotWindow(k, len, style = 2, side = 0, ahead = 0) {
  const lies = { x: side, z: len + ahead };
  const ideal = sweetSpot(k, style, len);
  function clears(line, error) {
    const target = simulate({
      actor: 0,
      k,
      id: 1,
      origin: { x: 0, z: 1.05 },
      before: [{ id: 0, k: 1, player: 1, ...lies }],
      aim: { x: 0, z: len, style, line, error },
      strict: true,
    }).end.find((p) => p.id === 0);
    return !target || dist(target, lies) > 0.2;
  }
  return {
    line: lineMargin((d) => clears(d, ideal)),
    // Up close, a raspaille can be so easy to dose that its green reaches the end of the gauge.
    force: [-1, 1].map((sign) => clamp(ideal + edge(sign, (d) => clears(0, ideal + d)), -1, 1)),
  };
}
// Share of the line error that is left once the force is set.
function leftOff({ style, error }, k, len) {
  const { share, point, fer, raspaille } = tuning.rescue,
    off = Math.abs(error - sweetSpot(k, style, len)) * forceOf(style, k, len);
  return 1 - share * Math.max(0, 1 - off / [...point, fer, raspaille][style]);
}
// Where the throw is heading once its line error is applied.
export function onLine(aim, k) {
  if (k === 3 || !aim.line) return aim;
  const len = dist(aim),
    angle = Math.atan2(aim.x, aim.z) + aim.line * swayOf(aim.style, k, len);
  return { ...aim, x: len * Math.sin(angle), z: len * Math.cos(angle) };
}
// Share of the flight on screen that the dashed guide draws. The jack is always shown in full.
export const guideShare = (k, style) =>
  k === 3 ? 1 : tuning[isShot(style) ? "shot" : "point"].guide[k];
// World coordinates of the flight, up to the landing spot. The roll is never shown, except for a
// raspaille: it lands so early that only its line, up to the target, can guide the eye.
export function trajectory(a, k) {
  const len = dist(a);
  if (a.style === 3)
    return Array.from({ length: 37 }, (_, i) => [(a.x * i) / 36, radius(k), (a.z * i) / 36]);
  const { v, vy, h, t } = specs(k, a.style, len);
  const pts = [];
  for (let i = 0; i <= 36; i++) {
    const u = (i * t) / 36,
      d = (v * u) / len;
    pts.push([
      a.x * d,
      Math.max(radius(k), h + vy * u - (G * u * u) / 2),
      a.z * d,
    ]);
  }
  return pts;
}
function body(p) {
  return {
    ...p,
    r: radius(p.k),
    mass: kits[p.k].gram / 1000,
    y: radius(p.k),
    vx: 0,
    vz: 0,
    vy: 0,
    decel: brake(p.k),
    active: false,
    bounces: 2,
  };
}
function snap(list) {
  return list
    .filter((p) => !p.out)
    .map((p) => ({
      id: p.id,
      k: p.k,
      player: p.player,
      x: p.x,
      y: p.y,
      z: p.z,
    }));
}
// How far the boards stand from the lines (m): on the sides, behind the circle and at the far end.
const strip = { side: 0.5, near: 0.4, far: 0.43 };
// A boule that left the terrain is null, but it stays in sight, between the line and the boards around
// it, until the end of the mène. It never comes back over the line, and touches nothing in the game.
function runOut(p, b) {
  // The line it is out of, and which way is outside.
  const [beyond, axis, sign] = [
      [b.left - p.x, "x", -1],
      [p.x - b.right, "x", 1],
      [b.near - p.z, "z", -1],
      [p.z - b.far, "z", 1],
    ].reduce((a, c) => (c[0] > a[0] ? c : a)),
    speed = axis === "x" ? "vx" : "vz";
  // Barely out, it rolls on until all of it is past the line, so that nobody takes it for a good one.
  const over = beyond >= p.r + 0.01;
  if (!over) p[speed] = sign * Math.max(sign * p[speed], 0.15);
  // The gravel is looser out there: it slows down sooner, and nobody waits for it.
  const v = Math.hypot(p.vx, p.vz),
    slow = over ? (v > 0.005 ? Math.max(0, 1 - (1.8 * p.decel * dt) / v) : 0) : 1;
  p.vx *= slow;
  p.vz *= slow;
  p.x += p.vx * dt;
  p.z += p.vz * dt;
  // The boards give back too little speed to reach the line again.
  for (const [at, to, lo, hi] of [
    ["x", "vx", b.left - strip.side + p.r, b.right + strip.side - p.r],
    ["z", "vz", b.near - strip.near + p.r, b.far + strip.far - p.r],
  ]) {
    const inside = clamp(p[at], lo, hi);
    if (inside === p[at]) continue;
    p[at] = inside;
    p[to] = clamp(-0.25 * p[to], -0.8, 0.8);
  }
  p.y = p.r;
}
// Null boules make room for each other, and for a good one on the line, instead of overlapping on
// screen. The good one feels nothing.
function spread(list, balls) {
  for (const p of list)
    for (const q of balls) {
      const d = Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z),
        lack = p.r + q.r - d;
      if (q.out || lack <= 0 || d < 1e-6) continue;
      p.x += (lack * (p.x - q.x)) / d;
      p.z += (lack * (p.z - q.z)) / d;
    }
  for (let i = 0; i < list.length; i++)
    for (let j = i + 1; j < list.length; j++) {
      const p = list[i],
        q = list[j],
        d = dist(p, q),
        lack = p.r + q.r - d;
      if (lack <= 0) continue;
      const x = d > 1e-6 ? (q.x - p.x) / d : 1,
        z = d > 1e-6 ? (q.z - p.z) / d : 0,
        u = (q.vx - p.vx) * x + (q.vz - p.vz) * z;
      p.x -= (lack / 2) * x;
      p.z -= (lack / 2) * z;
      q.x += (lack / 2) * x;
      q.z += (lack / 2) * z;
      if (u >= 0) continue;
      p.vx += 0.6 * u * x;
      p.vz += 0.6 * u * z;
      q.vx -= 0.6 * u * x;
      q.vz -= 0.6 * u * z;
    }
}
// Longest wait (s) for a null boule once the others have stopped.
const linger = 2;
const nulls = (list) =>
  list.filter((p) => p.out).map(({ id, k, player, x, y, z }) => ({ id, k, player, x, y, z, out: true }));
const film = (list) => [...snap(list), ...nulls(list)];
export function simulate(move, record = false) {
  const { before, actor, k, aim, origin, id, soil, holes = [], gone = [] } = move,
    b = bounds(origin),
    land = terrain(soil, origin, holes, tuning.ground);
  const length = dist(aim),
    { v, vy, h, loss, decel } = specs(k, aim.style, length);
  const jack = k === 3;
  // Same effort gives less speed to the heavier ball. The line was set before the force, which can
  // make up for a part of it, except when `strict` measures the greens.
  const offLine = !aim.line || jack
    ? 0
    : aim.line * swayOf(aim.style, k, length) * (move.strict ? 1 : leftOff(aim, k, length));
  const speed = jack
    ? v
    : specs(1, aim.style, length).v *
      // From afar the end of the gauge would send the boule backwards.
      Math.max(0.1, 1 + aim.error * forceOf(aim.style, k, length)) *
      Math.sqrt(710 / kits[k].gram);
  const angle = Math.atan2(aim.x, aim.z) + offLine;
  const thrown = {
    ...body({ k, id, player: actor, x: 0, z: 0 }),
    vy,
    y: h,
    vx: speed * Math.sin(angle),
    vz: speed * Math.cos(angle),
    loss,
    decel,
    bounces: 0,
    active: true,
  };
  if (!jack && aim.style === 2) {
    thrown.hop = tuning.shot.hop;
    thrown.settle = tuning.shot.settle;
  }
  if (!jack && aim.style === 3) thrown.leap = tuning.raspaille.leap * Math.max(0, speed - v);
  // The greens are measured on a smooth ground: the risks of a raspaille are for the player to judge.
  const risky = aim.style === 3 && !jack && !move.strict;
  let ridden = 0,
    tripped = null;
  // The ground against a fast boule: gravel at each stride, and the stones it runs into.
  function jolt(p) {
    const { stride, rough, trip, brush, veer } = tuning.raspaille,
      v = Math.hypot(p.vx, p.vz);
    let turn = 0;
    ridden += v * dt;
    if (ridden >= stride) {
      ridden -= stride;
      turn = rough * grit(p.x, p.z, soil, origin);
    }
    const s = land?.stoneAt(p.x, p.z, brush);
    if (s && s.stone !== tripped) {
      tripped = s.stone;
      // From -1 to 1: how far the stone lies to the right of the line. Straight on it, it only jumps.
      turn -= (veer * (s.x * p.vz - s.z * p.vx)) / v / (s.r + brush);
      p.vy = Math.max(p.vy, (trip * v * s.r) / 0.01);
    }
    if (turn) [p.vx, p.vz] = [p.vx + turn * p.vz, p.vz - turn * p.vx];
  }
  let balls = before.map(body);
  balls.push(thrown);
  // The boules already null. They change nothing for the others.
  balls.push(...gone.map((p) => ({ ...body(p), out: true })));
  const frames = [],
    sounds = [],
    contacts = [];
  let firstHit = null,
    firstDrop = null;
  if (record) frames.push(film(balls));
  let step = 0,
    tail = 0;
  for (; step < 360 * 8; step++) {
    let moving = false;
    const lost = balls.filter((p) => p.out);
    spread(lost, balls);
    for (const p of lost) runOut(p, b);
    for (const p of balls) {
      if (p.out || !p.active) continue;
      moving = true;
      let bump = [0, 0];
      const airborne = p.y > p.r + 0.0000001 || p.vy > 0;
      if (airborne) {
        p.y += p.vy * dt - (G * dt * dt) / 2;
        p.vy -= G * dt;
      } else {
        // The jack always stops where it was aimed. Once hit, it follows the ground too.
        if (land && !(jack && p === thrown)) {
          const [gx, gz] = land.slope(p.x, p.z);
          p.vx -= rolling * gx;
          p.vz -= rolling * gz;
        }
        let v0 = Math.hypot(p.vx, p.vz);
        const ratio = v0 > 0.005 ? Math.max(0, 1 - (p.decel * dt) / v0) : 0;
        p.vx *= ratio;
        p.vz *= ratio;
        if (!ratio) {
          p.active = false;
          continue;
        }
        if (risky && p === thrown && !p.spent) jolt(p);
      }
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      if (airborne) {
        // Beyond the boards it can only come down out of the terrain: it drops at their foot.
        const x = clamp(p.x, b.left - strip.side + p.r, b.right + strip.side - p.r),
          z = clamp(p.z, b.near - strip.near + p.r, b.far + strip.far - p.r);
        if (x !== p.x) [p.x, p.vx] = [x, 0];
        if (z !== p.z) [p.z, p.vz] = [z, 0];
      }
      if (airborne && p.y <= p.r + 1e-8) {
        if (!p.bounces && !firstDrop)
          firstDrop = { x: p.x, z: p.z, t: step * dt };
        if (p.vy < -0.95)
          sounds.push({
            t: step * dt,
            type: "ground",
            x: p.x,
            z: p.z,
            v: -p.vy,
            vx: p.vx,
            vz: p.vz,
            k: p.k,
            a: Math.min(1, -p.vy / 5),
          });
        if (land && !(jack && p === thrown)) {
          const [gx, gz] = land.kick(p.x, p.z);
          bump = [p.vy * gx, p.vy * gz];
        }
        p.y = p.r;
        // A raspaille skims the ground. Thrown too hard, it takes off again.
        p.vy =
          p.leap === undefined
            ? Math.abs(p.vy) * (p.bounces === 0 && p.hop ? p.hop : kits[p.k].rebound)
            : p.bounces === 0
              ? p.leap
              : -p.vy * tuning.raspaille.skip;
        if (p.vy < 0.29) p.vy = 0;
        const retain = p.bounces === 0 ? p.loss : p.leap === undefined ? (p.settle ?? 0.72) : 1;
        p.bounces++;
        p.vx = p.vx * retain + bump[0];
        p.vz = p.vz * retain + bump[1];
      }
      // 2027 rules, art. 9 and 19: null as soon as the point resting on the ground is outside.
      if (
        p.y <= p.r + 1e-7 &&
        (p.x < b.left || p.x > b.right || p.z < b.near || p.z > b.far)
      )
        p.out = true;
    }
    // Once the others have stopped, a boule that left rolls on until it rests, or for `linger` at most.
    if (!moving && (tail++ >= linger / dt || !lost.some((p) => Math.hypot(p.vx, p.vz) > 0))) break;
    for (let i = 0; i < balls.length; i++) {
      const p = balls[i];
      if (p.out) continue;
      for (let j = i + 1; j < balls.length; j++) {
        const q = balls[j];
        if (q.out || (!p.active && !q.active)) continue;
        let x = q.x - p.x,
          y = q.y - p.y,
          z = q.z - p.z,
          rr = p.r + q.r;
        const d2 = x * x + y * y + z * z;
        if (d2 >= rr * rr) continue;
        let d = Math.max(1e-7, Math.sqrt(d2));
        x /= d;
        y /= d;
        z /= d;
        let u = (q.vx - p.vx) * x + (q.vy - p.vy) * y + (q.vz - p.vz) * z;
        const ap = q.mass / (q.mass + p.mass),
          aq = 1 - ap;
        // Project overlapped spheres apart in inverse proportion to mass.
        const push = rr - d + 0.000001;
        p.x -= ap * push * x;
        p.z -= ap * push * z;
        p.y = Math.max(p.r, p.y - ap * push * y);
        q.x += aq * push * x;
        q.z += aq * push * z;
        q.y = Math.max(q.r, q.y + aq * push * y);
        if (u >= -0.00001) continue;
        const wood = p.k === 3 || q.k === 3;
        let restitution = wood ? 0.42 : p.k === 2 || q.k === 2 ? 0.52 : 0.67;
        const { vx, vz } = q;
        let impulse = -(1 + restitution) * u;
        p.vx -= impulse * ap * x;
        p.vy -= impulse * ap * y;
        p.vz -= impulse * ap * z;
        q.vx += impulse * aq * x;
        q.vy += impulse * aq * y;
        q.vz += impulse * aq * z;
        p.active = q.active = true;
        if (-u > 0.1) {
          contacts.push([p.id, q.id]);
          sounds.push({
            t: step * dt,
            type: wood ? "jack" : "hit",
            x: p.x,
            z: p.z,
            v: -u,
            a: Math.min(1, -u / 3 + 0.18),
          });
          if (!firstHit) firstHit = wood ? "jack" : "hit";
          if (!wood && q === thrown && isShot(aim.style) && !p.struck) {
            p.struck = true;
            p.decel *= tuning.shot.glide;
            if (aim.style === 2) q.decel *= tuning.shot.spin;
            else {
              // It still rolls forward: no backspin holds it back.
              q.vx += tuning.raspaille.drive * (vx - q.vx);
              q.vz += tuning.raspaille.drive * (vz - q.vz);
              q.leap = undefined;
              q.spent = true;
            }
          }
          if (!wood && q === thrown && aim.style === 2 && q.bounces === 0) {
            q.loss = tuning.shot.follow[k];
            q.hop = q.settle = undefined;
          }
        }
        for (const s of [p, q]) {
          if (s.y <= s.r + 0.00001 && s.vy < 0) {
            // Impact with compacted gravel dissipates energy even during a carreau.
            const factor = 1 / (1 + Math.min(9, -s.vy) * 0.053);
            s.vx *= factor;
            s.vz *= factor;
            s.vy = 0;
          }
        }
      }
    }
    // 120 pictures a second, one per refresh of a fast screen.
    if (record && step % 3 === 2) frames.push(film(balls));
  }
  let end = snap(balls);
  if (record) frames.push(film(balls));
  return {
    end,
    // The null boules, where they rest.
    gone: nulls(balls),
    frames,
    firstHit,
    sounds,
    contacts,
    firstDrop,
    out: !!thrown.out,
    duration: step * dt,
  };
}
