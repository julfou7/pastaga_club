import { grit, settle, terrain } from "./ground.mjs";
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
    rebound: 0.36,
    grip: 1.15,
  },
];
export const types = ["Pointer", "Portée", "Au fer", "Raspaille", "Rouler"];
// Both ways to shoot: "au fer", straight at the boule, and the raspaille, along the ground.
export const isShot = (style) => style === 2 || style === 3;
// The ways to point and to shoot, in the order of the buttons and of the keys. « Rouler » comes first there, but its
// number follows the ones of the shots, so that the throws already played keep their meaning.
export const pointing = [4, 0, 1];
export const shootingStyles = [2, 3];
// Its place in the settings of a pointed throw, which hold one value or list for each way.
const way = (style) => (style === 4 ? 2 : style);
// Every difficulty setting of a throw. `sweep`: needle travel time in ms, one way.
// Lists hold one value per role: pointeur, milieu, tireur. This is where roles differ.
// `force`: speed error at the end of the gauge. `sway`: line error (rad) at the end of the line
// gauge. Every throw sets its line first, then its force: two gestures, two chances to miss.
// When pointing, all three hold one value or list for Pointer, one for Portée and one for Rouler. A rolling boule is the
// forgiving gesture, with wide greens, but the player has metres of roll to judge, on a ground that turns
// it, and it needs a free lane. A lobbed one clears the boules in front and hardly rolls, but it is the
// hard gesture: it comes down far, its needle is as fast as the one of a shot and its greens are thin. So each is the better choice in its own situation.
// Rouler is the lowest one, half of it on the ground: every boule, stone and slope of the way turns it. It has
// the safest gauges and the least certain end: the luck is in the ground, not in the hand. It is not the strong throw: it
// only passes Pointer on a swept ground (Julian, 2026-12-25).
// `even`: where each way usually comes down (m) for a jack at 8 m. `force` and `sway` are the errors for that landing.
// `retro`: the backspin of Portée. It holds as long as the force is in the green or too weak: the boule
// brakes `grip` times harder and stops close to its landing spot. A stronger throw loses it bit by bit,
// down to nothing at `slip` (speed error): the boule bounces up with `hop` of its fall, keeps `keep` of
// its speed and runs on, too far.
// `roll`: Rouler leaves the hand at `height` (m), lands at `share` of its way, and keeps `skim` of its speed on its small
// bounces. Its landing spot is close and tells a lot about the stop,
// so its soft patch is a little smaller: `zone` times the usual one.
// The player aims at the landing spot. `flight`: seconds in the air for a landing 4 m away, and `keep`:
// share of the speed left once the boule has landed. Together they set how far it rolls: Pointer is a
// demi-portée that rolls for a little less than a quarter of the way, Portée lands about nine tenths of the way.
// `green`, `lane`: speed error, one per kind of throw, and distance (m) to the side once stopped,
// allowed by the green zones when pointing.
// `zone`: radius (m) of the soft patch that shows where a pointed boule lands, or what a shot aims at.
// The handier the role, the smaller the patch. It has no centre mark:
// the eye has to find the middle, and nothing tells where the boule stops.
// `carry`, `hop`, `settle`: a shot that hits the ground first keeps `carry` of its speed, bounces
// up with `hop` of its fall on average, then keeps `settle` on the next bounces. The faster it falls, the higher it goes, and
// `skid` is the part of the ground: the grain of the gravel makes a bounce higher or lower, by up to `lift` of it, and turns
// it by up to `stray` (rad). A stone of 1.8 cm of radius under it throws it up by `stone` more bounces. So a short shot
// that is straight often hits, but not always. `sure`: the bounce that the green counts on, higher than most, to only promise what holds. A short shot jumps over the
// target instead of sliding into it, and a missed shot usually runs out of the terrain.
// `glide`: share of the ground resistance felt by a boule that a shot has struck: it skids and
// skips over the gravel instead of rolling, so it goes far.
// `spin`: ground resistance of the thrown boule after it strikes. Its backspin holds it back.
// `follow`: speed kept after a direct hit. The lower it is, the easier the carreau.
// `bite`: how well that backspin bites where the boule comes down, after a direct hit. It depends on the grain
// of the gravel under the point of impact (`grit`), so on nothing the player sees. It bites in full up to a
// grain of `hold`, one per role: the softer the boule, the better it holds. On a rougher grain it slips, and the
// boule gets up to `slip` (m/s) back: it stops a little further, a palet instead of a carreau.
// `raspaille`: the shot that rolls, a gamble for hard times. Its only asset is a slower needle. Then it
// passes or it breaks: everything on the ground is in its way, and even a perfect gesture often fails.
// `rough`: each `stride` (m), until it strikes, the gravel turns it by up to this angle (rad).
// `trip`: a stone within `brush` (m) of its line throws it up, by `trip` of its speed for a stone of
// 1 cm of radius, and turns it by up to `veer` (rad), away from the stone. `punch`: speed (m/s) at which the ideal
// throw reaches its target. `flight` (s), `height` (m) of the hand and `carry`: a low throw that lands
// early and keeps `carry` of its speed. `leap`: how fast (m/s) it takes off again when it lands,
// for each m/s above the ideal speed, up to a hop `top` (m) high, and `skip`: what the next bounces keep of it. Too strong, it
// hops over the boules. `drive`: share of the lost speed that its own roll gives back after it
// strikes: it follows its target instead of taking its place.
// `rescue`: a good force makes up for a part of the line, up to `share` of its error when the force is
// perfect. It fades to nothing at the speed error given for each kind of throw, about the edge of the
// green. The greens leave it out: it is a second chance, not a promise.
// `reach`: the further a boule comes down, the harder the throw (Julian, 2026-12-25), for every throw and every role.
// The errors are the ones above at `even` (m, the target of a shot; `point.even` for the landing of a pointed boule), and
// follow the distance to that `power`, between `least` and `most` times the usual one. A single power keeps the step
// from 6 to 8 m comparable to the one from 8 to 10 m when pointing. A shot at less than `even` follows `close` instead: with 0, the
// gauge is as demanding as at `even` (Julian, 2026-12-26: shooting at 6 m was far too easy). A closer target is already easier to hit.
// `bots`: the computers, by level. They miss each gauge by up to `point` or `shot`, more or less when the
// needle is faster or slower than the one of Pointer or "au fer", and the spot they aim at by up to `spread` (m, pointeur
// then the others, at `even`: it follows `reach` too). They work out what each throw is worth from these errors
// (lib/plan.mjs). `misread`: how often they take the second best way to point, or decide to shoot when they should not, or the
// other way round, or do not see what blocks a raspaille. `shoot`: how often their role dares a shot that is worth it.
// `roll`: how often they choose the raspaille when it hits more often than "au fer". `low`: how often they think of Rouler, on a
// smooth ground. `jack`: by how far (m) they miss the distance of the jack, at most. `long`: how far (m) they want it when
// nothing tells otherwise; without it, anywhere. `read`: share of the
// speed and lean of a ground that they allow for when they point, on a map with its own ground. Levels never change rules or physics.
// `jack`: the throw of the jack. Its strength goes `from` a distance `to` another (m from the circle)
// in `sweep` ms, then back. The higher the `curve`, the faster it goes at the end: a long jack is
// harder to stop in time. That is the keyboard. By hand, the jack is pulled back: it
// goes as far as `to` when pulled by `pull.full`, and stays in hand under `pull.rest` (shares of the
// height of the screen, so that the gesture fits under the ring on any device). `shake`: how much the
// hand trembles at full strength, in length (m) and in direction (rad). `keep`: share
// of its speed left once it has landed, then after each of the next bounces. `ground`: what the ground does to
// it, thrown or hit, but never placed by hand. It is light and small, so a grain or a stone that a boule presses into
// the ground throws it off. `grain`: how many times more than a boule the gravel turns its bounces. `lift`: how much the
// height of a bounce changes, up or down. A stone turns it away by up to `veer` (rad), or takes up to
// `drag` of its speed when it is taken full: both are for a stone of 1.8 cm of radius, less for a smaller one.
// `skip`: a stone of 1.8 cm of radius taken full throws it up at this share of its speed.
// `flight`: how long (s) it stays in the air before its first bounce when thrown at 8 m. It then leaves the hand in the line of
// the arm, about 30° up (tests/gesture.test.mjs): longer, it goes up like a balloon.
// `rub`: light and small, a jack that was hit cannot keep a high speed on gravel. On top of its usual brake, it loses `by` (m/s²)
// for each m/s above `from` (m/s). A soft push rolls as before, but a jack touched by a shot goes out less often
// (Julian, 2026-12-26). A thrown jack ignores it.
// `kid`: the child mode (lib/kid.mjs), each pair to point then to shoot. The needle takes `sweep` ms one way. The end of the
// gauge of the line is worth `straight` times the usual one, that of the force `ease` times. `green`: speed error allowed by
// the green of the force when pointing. No green goes further than `widest` from the middle. Aimed at the jack, the boule is sent `short` (m) of it. A touch counts for what lies within `touch` (m). `jack`: where the jack waits to be placed (m from the middle of the circle). `bot`: the computer,
// as in `bots`. It never shoots: nobody chases the boules of a child.
// `ground`: the reference ground, and the part of luck. A map can have its own (`ground` in lib/maps.mjs).
// `speed`: how far a boule rolls, 1.25 for a quarter more. The gauge, its green and the aim ignore it: the
// player has to feel it. `bounce`: how much higher a boule comes back up after a fall, in speed: a hard ground
// gives more of it back. The gauge ignores it too. The jack and a raspaille have their own bounces, and do not
// feel it. `lean`: slope of the whole terrain, across and along (m per m). It stays when
// the teams change ends, so it turns against them. `slope`: steepest slope of its waves (m per m). `stones`: how many,
// `size`: smallest and largest radius (m), `stone`: how high a boule climbs on one, for a radius of 1.
// `hole`: depth of the deepest print of a boule (m). A boule that falls feels `tilt` of these slopes,
// and `gravel`: the most that the loose gravel adds to them. `hop`: a boule that rolls never glides on the ground, see `tumble`.
// Every `stride` (m) the gravel throws it up, by `lift` of its speed at most, and sends it astray: `stray` is the most it
// adds to its speed, at 1 m/s, and it grows with the square of the speed. Both are for the gravel of the reference, and
// a finer one still sends a boule astray. A stone
// takes `give` of the blow it would take if it were set in concrete. From a radius of `big` (m), it takes all of it and stands
// out by `rise` of its radius at least: a boule that is not fast enough stops dead against it. `heaps`, optional: `share` of the stones lie in `count`
// patches of `reach` (m), so that a player sees where not to roll. `zones`, optional: hard, soft or grassy
// areas, see `zonesOf` in lib/ground.mjs. `bank`, optional: a real hollow on one side, see `bankAt` there. The height
// `y` of a boule is always measured from the ground right under it.
export const tuning = {
  point: {
    sweep: [1250, 900, 1250],
    force: [
      [0.31, 0.38, 0.415],
      [0.97, 1.1, 1.14],
      [0.26, 0.32, 0.35],
    ],
    sway: [
      [0.38, 0.45, 0.485],
      [0.35, 0.43, 0.54],
      [0.3, 0.36, 0.39],
    ],
    flight: [0.85, 0.98],
    keep: [0.45, 0.24, 0.6],
    green: [0.022, 0.018, 0.03],
    lane: [0.2, 0.15, 0.2],
    zone: [0.24, 0.32, 0.36],
    even: [6.5, 7.6, 4],
    retro: { grip: 2, slip: 0.06, keep: 0.42, hop: 0.2 },
    roll: { share: 0.5, zone: 0.75, height: 0.4, skim: 0.95 },
  },
  shot: {
    sweep: 900,
    force: [0.48, 0.36, 0.289],
    sway: [0.19, 0.138, 0.1125],
    zone: [0.3, 0.25, 0.2],
    graze: { near: 0.2, finest: 0.8 },
    carry: 0.75,
    hop: 0.18,
    sure: 0.36,
    settle: 0.88,
    skid: { lift: 1.3, stray: 0.03, stone: 1.5 },
    glide: 0.6,
    spin: 2.2,
    follow: [0.35, 0.35, 0.24],
    bite: { hold: [0.16, 0.24, 0.34], slip: 2 },
  },
  raspaille: {
    sweep: 1300,
    force: [1.32, 1.2, 1.08],
    sway: [0.228, 0.174, 0.138],
    punch: 5.5,
    flight: 0.4,
    height: 0.5,
    carry: 0.85,
    leap: 2.5,
    top: 1.5,
    skip: 0.85,
    drive: 2 / 7,
    stride: 0.3,
    rough: 0.022,
    trip: 0.22,
    brush: 0.01,
    veer: 0.12,
  },
  jack: { flight: 0.82, sweep: 1500, from: 3, to: 13, curve: 1.6, pull: { rest: 0.05, full: 0.24 }, shake: { force: 0.8, line: 0.045 }, marks: { stay: 3000, fade: 400 }, keep: [0.55, 0.85], ground: { grain: 3, lift: 0.3, veer: 0.8, drag: 0.2, skip: 0.12, rub: { from: 1, by: 1.8 } } },
  rescue: { share: 0.25, point: [0.022, 0.018, 0.018], fer: 0.062, raspaille: 0.22 },
  reach: { even: 8, power: 1.8, close: 0, least: 0.5, most: 1.35 },
  ground: { speed: 1, bounce: 1, lean: [0, 0], slope: 0.045, stones: 140, size: [0.007, 0.018], stone: 0.6, hole: 0.006, tilt: 0.4, gravel: 0.02, hop: { stride: 0.2, lift: 0.25, stray: 0.013, give: 0.75, big: 0.015, rise: 1.3 } },
  bots: {
    apero: { point: 0.18, shot: 0.21, spread: [0.26, 0.33], shoot: [0, 0.4, 0.65], roll: 0.2, low: 0.6, misread: 0.38, jack: 1.2, read: 0.4 },
    club: { point: 0.09, shot: 0.13, spread: [0.14, 0.18], shoot: [0, 0.8, 0.95], roll: 0.1, low: 0.4, misread: 0.15, jack: 0.7, long: 8.1, read: 0.7 },
    national: { point: 0.07, shot: 0.11, spread: [0.1, 0.135], shoot: [0, 1, 1], roll: 0, low: 0, misread: 0.04, jack: 0.35, long: 8.5, read: 0.9 },
  },
  kid: {
    sweep: [1600, 1400], ease: [0.75, 0.45], straight: [0.25, 0.25], green: 0.032, widest: 0.45, short: 0.08, touch: 0.6, least: 0.5, jack: 7,
    bot: { point: 0.15, shot: 0.3, spread: [0.22, 0.22], shoot: [0, 0, 0], roll: 0, low: 0, misread: 0, jack: 0.5, read: 0.7 },
  },
};
// Share of the usual error for a boule that comes down at `len` (m), when `even` is the usual distance.
export const strain = (len, even = tuning.reach.even, power = tuning.reach.power) => {
  const { least, most } = tuning.reach;
  return clamp(len / even, least, most) ** power;
};
const errors = (style) => (style === 3 ? tuning.raspaille : tuning.shot);
// Travel time of the needle (ms, one way) for a throw.
export const sweepOf = (style) => (isShot(style) ? errors(style).sweep : tuning.point.sweep[way(style)]);
// `len`: where the boule comes down when pointing, or the target of a shot.
const effort = (style, len) => {
  const { even, power, close } = tuning.reach;
  return isShot(style) ? strain(len, even, len < even ? close : power) : strain(len, tuning.point.even[way(style)]);
};
export const forceOf = (style, k, len) =>
  effort(style, len) * (isShot(style) ? errors(style).force[k] : tuning.point.force[way(style)][k]);
export const swayOf = (style, k, len) =>
  effort(style, len) * (isShot(style) ? errors(style).sway[k] : tuning.point.sway[way(style)][k]);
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
// Soft ground: increased contact load and striations raise the effective rolling resistance. The jack
// is fifty times lighter: it hardly sinks, so it rolls longer than any boule.
const brake = (k) =>
  k === 3
    ? 1.2 * kits[k].grip
    : 1.88 * kits[k].grip * (kits[k].gram / 710) ** 1.25;
const G = 9.81,
  dt = 1 / 360,
  // Speed gained in one step on a slope of 1. A full sphere that rolls keeps 5/7 of its weight.
  rolling = (5 / 7) * G * dt;
// Speed of Rouler for a landing at `len`: the one that then rolls the rest of the way, so that the landing is at `share`
// of it, whatever the boule.
function swift(k, len) {
  const { share, skim } = tuning.point.roll;
  return Math.sqrt(2 * brake(k) * len * (1 / share - 1) * kits[k].grip) / (tuning.point.keep[2] * skim);
}
function specs(k, style, len) {
  if (style === 3) return lowSpecs(k, len);
  const grip = kits[k].grip,
    isJack = k === 3,
    rolled = style === 4 && !isJack;
  // The jack and "au fer" are timed on their target, a pointed boule on its landing spot.
  const T =
    isJack || style === 2
      ? (isJack ? tuning.jack.flight : 0.91) * Math.sqrt(clamp(len / 8, 0.5, 1.65))
      : rolled
        ? len / swift(k, len)
        : tuning.point.flight[style] * Math.sqrt(clamp(len / 4, 0.4, 2.5));
  const n = Math.round(T / dt),
    t = n * dt,
    h = isJack ? 0.82 : rolled ? tuning.point.roll.height : 0.87;
  const drop = h - radius(k),
    vy = (0.5 * G * t * t - drop) / t;
  const loss = (isJack ? tuning.jack.keep[0] : (style === 2 ? tuning.shot.carry : tuning.point.keep[way(style)])) / Math.sqrt(grip);
  const decel = brake(k) * (style === 1 && !isJack ? tuning.point.retro.grip : 1);
  // Pointing and "au fer" aim at the first impact. Only the jack is sent to where it stops, which
  // inverts the range on an unobstructed piste.
  let air = t,
    mult = 1,
    impact = G * t - vy;
  for (let bounce = 0; bounce < 5; bounce++) {
    mult *= bounce === 0 ? loss : isJack ? tuning.jack.keep[1] : rolled ? tuning.point.roll.skim : 0.72;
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
// Rouler is the exception: its boules roll so differently that the best spot of the Pointeur would leave the gauge up
// close. It is always in the middle.
export function sweetSpot(k, style, len) {
  if (k === 3 || k === 1 || style === 4) return 0;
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
    half = tuning.point.green[way(style)] / forceOf(style, k, len),
    line = Math.atan2(tuning.point.lane[way(style)], restOf(k, style, len)) / swayOf(style, k, len);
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
// The same margin on both sides of the line, set by the side that fails first.
export function lineMargin(test) {
  const line = Math.min(edge(1, test), 0 - edge(-1, test));
  return [-line, line];
}
// How far (m) to the side of its middle the marker takes a boule, 0 for full. Null when no boule is there.
export function sideOf(aim, boules) {
  const near = boules
    .filter((p) => p.k !== 3 && dist(p, aim) < tuning.shot.graze.near)
    .sort((a, b) => dist(a, aim) - dist(b, aim))[0];
  return near ? Math.abs(near.x * aim.z - near.z * aim.x) / dist(aim) : null;
}
// Gauge range [lo, hi] that drives a lone boule at `len` away, taken `side` (m) off its middle, for each
// step of the shot. The finer the touch, the thinner the green. Past the `finest` one (share of
// both radii) it stays the same, and a marker too short or too long changes nothing: placing it well is for the eye.
export function shotWindow(k, len, style = 2, side = 0) {
  const ideal = sweetSpot(k, style, len);
  const { graze } = tuning.shot;
  const lies = { x: Math.min(side, graze.finest * (radius(k) + radius(1))), z: len };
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
  return 1 - share * Math.max(0, 1 - off / (isShot(style) ? (style === 3 ? raspaille : fer) : point[way(style)]));
}
// `speed`: that of the ground, 1 for the reference.
function body(p, speed = 1) {
  return {
    ...p,
    r: radius(p.k),
    mass: kits[p.k].gram / 1000,
    y: radius(p.k),
    vx: 0,
    vz: 0,
    vy: 0,
    decel: brake(p.k) / speed,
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
// How far the boards stand from the lines (m), when the throw does not tell (`move.boards`, see `boardsOf` in
// lib/ground.mjs): a throw kept from before, or a test. A side made of several boards is a list of
// [z where the board ends, distance], with z on the terrain.
const strip = { left: 0.5, right: 0.5, near: 0.4, far: 0.43 };
const faceAt = (side, z) => (typeof side === "number" ? side : side.find(([end]) => z < end)[1]);
// Where the centre of a boule stops against the boards, at its place along the terrain.
function room(p, b, boards) {
  const z = p.z - b.near;
  return {
    left: b.left - faceAt(boards.left, z) + p.r,
    right: b.right + faceAt(boards.right, z) - p.r,
    near: b.near - boards.near + p.r,
    far: b.far + boards.far - p.r,
  };
}
// A boule that left the terrain is null, but it stays in sight, between the line and the boards around
// it, until the end of the mène. It never comes back over the line, and touches nothing in the game.
// `struck(p, v)`, optional, is told when it reaches the boards, and how fast.
function runOut(p, b, boards, struck) {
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
  const from = room(p, b, boards);
  p.x += p.vx * dt;
  p.z += p.vz * dt;
  let { left, right, near, far } = room(p, b, boards);
  // Rolling along a board, it meets the end of the next one, which stands closer to the line.
  if ((left > from.left && p.x < left - 0.01) || (right < from.right && p.x > right + 0.01)) {
    struck?.(p, Math.abs(p.vz));
    p.z -= p.vz * dt;
    p.vz *= -0.25;
    ({ left, right } = room(p, b, boards));
  }
  // The boards give back too little speed to reach the line again.
  for (const [at, to, lo, hi] of [["x", "vx", left, right], ["z", "vz", near, far]]) {
    const inside = clamp(p[at], lo, hi);
    if (inside === p[at]) continue;
    struck?.(p, Math.abs(p[to]));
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
// A throw is followed for 8 s at most. A boule sent very high can still be in the air by then: past the
// lines, it can only come down outside, so it is null like any other.
function settleOutside(balls, b, boards) {
  const late = balls.filter((p) => !p.out && (p.x < b.left || p.x > b.right || p.z < b.near || p.z > b.far));
  if (!late.length) return;
  for (const p of late) Object.assign(p, { out: true, y: p.r, vx: 0, vz: 0 });
  // Long enough for a boule on the line to be all outside.
  const lost = balls.filter((p) => p.out);
  for (let t = 0; t < 0.5; t += dt) {
    spread(lost, balls);
    for (const p of lost) runOut(p, b, boards);
  }
}
// Longest wait (s) for a null boule once the others have stopped.
const linger = 2;
const nulls = (list) =>
  list.filter((p) => p.out).map(({ id, k, player, x, y, z }) => ({ id, k, player, x, y, z, out: true }));
const film = (list) => [...snap(list), ...nulls(list)];
export function simulate(move, record = false) {
  const { before, actor, k, aim, origin, id, soil, holes = [], gone = [], boards = strip } = move,
    b = bounds(origin),
    land = terrain(soil, origin, holes, tuning.ground),
    { speed: pace, bounce } = settle(soil, tuning.ground);
  const length = dist(aim),
    { v, vy, h, loss, decel } = specs(k, aim.style, length);
  const jack = k === 3,
    // Placed by hand, the jack stops right there. Thrown, it meets the ground like the rest.
    exact = jack && !move.rolls;
  // Same effort gives less speed to the heavier ball. The line was set before the force, which can
  // make up for a part of it, except when `strict` measures the greens.
  const offLine = !aim.line || jack
    ? 0
    : aim.line * swayOf(aim.style, k, length) * (move.strict ? 1 : leftOff(aim, k, length));
  const speed = jack
    ? v
    : (aim.style === 4 ? v : specs(1, aim.style, length).v * Math.sqrt(710 / kits[k].gram)) *
      // From afar the end of the gauge would send the boule backwards.
      Math.max(0.1, 1 + aim.error * forceOf(aim.style, k, length));
  const angle = Math.atan2(aim.x, aim.z) + offLine;
  const thrown = {
    ...body({ k, id, player: actor, x: 0, z: 0 }),
    vy,
    y: h,
    vx: speed * Math.sin(angle),
    vz: speed * Math.cos(angle),
    loss,
    decel: exact ? decel : decel / pace,
    bounces: 0,
    active: true,
  };
  if (!jack && aim.style === 1) {
    // Too strong a throw loses the backspin, and bounces on. A weak one keeps it: it stays short.
    const { green, retro } = tuning.point,
      off = (aim.error - sweetSpot(k, 1, length)) * forceOf(1, k, length),
      lost = clamp((off - green[1]) / (retro.slip - green[1]), 0, 1),
      { rebound, grip } = kits[k];
    thrown.loss += lost * (retro.keep / Math.sqrt(grip) - loss);
    thrown.decel /= 1 + lost * (retro.grip - 1);
    thrown.hop = rebound + lost * (retro.hop - rebound);
  }
  if (!jack && aim.style === 4) thrown.settle = tuning.point.roll.skim;
  if (!jack && aim.style === 2) {
    thrown.hop = move.strict ? tuning.shot.sure : tuning.shot.hop;
    thrown.settle = tuning.shot.settle;
  }
  if (!jack && aim.style === 3) {
    const { leap, top } = tuning.raspaille;
    thrown.leap = Math.min(leap * Math.max(0, speed - v), Math.sqrt(2 * G * top));
  }
  // Whoever throws sees that the ground lies lower or higher over there: the boule still falls where it is aimed.
  const relief = exact ? null : land?.relief;
  if (relief && !jack && aim.style !== 3) {
    const air = (vy + Math.sqrt(vy * vy + 2 * G * (h - radius(k)))) / G;
    thrown.vy += relief(aim.x, aim.z) / air;
  }
  // `y` is counted from the ground under each boule. Two boules that meet in the slope are compared from the same level.
  const levelOf = (p) => (relief ? relief(p.x, p.z) : 0),
    grounded = (p) => p.y <= p.r + 1e-7 && p.vy <= 0,
    // How fast a boule that rolls goes up or down with the ground (m/s).
    climb = (p) => (relief ? (relief(p.x + p.vx * dt, p.z + p.vz * dt) - relief(p.x, p.z)) / dt : 0);
  // Moves a boule out of another one. The ground is not at the same height there.
  function shove(p, by, x, y, z) {
    const from = levelOf(p),
      rests = grounded(p);
    p.x += by * x;
    p.z += by * z;
    p.y = Math.max(p.r, p.y + by * y + from - levelOf(p));
    if (relief && rests && p.y < p.r + 1e-4) p.y = p.r;
  }
  // The greens are measured on a smooth ground: the risks of a raspaille are for the player to judge.
  const risky = aim.style === 3 && !jack && !move.strict;
  let ridden = 0;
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
    if (s && s.stone !== p.tripped) {
      p.tripped = s.stone;
      // From -1 to 1: how far the stone lies to the right of the line. Straight on it, it only jumps.
      turn -= (veer * (s.x * p.vz - s.z * p.vx)) / v / (s.r + brush);
      p.vy = Math.max(p.vy, (trip * v * s.r) / 0.01);
    }
    if (turn) [p.vx, p.vz] = [p.vx + turn * p.vz, p.vz - turn * p.vx];
  }
  // Speed that the shooting boule gets back when its backspin slips on a grain of this size.
  function slipOf(grain) {
    const { hold, slip } = tuning.shot.bite;
    return (slip * Math.max(0, grain - hold[k])) / (1 - hold[k]);
  }
  // A boule that rolls, whatever sent it there, except a raspaille on its way. It never glides: the gravel makes it hop, a little, and the faster the
  // more. Then come the stones it runs into.
  function tumble(p) {
    const { stone, gravel, hop } = settle(soil, tuning.ground),
      v = Math.hypot(p.vx, p.vz),
      s = land.stoneAt(p.x, p.z, tuning.raspaille.brush);
    p.ridden = (p.ridden ?? 0) + v * dt;
    if (p.ridden >= hop.stride) {
      p.ridden -= hop.stride;
      const loose = gravel / tuning.ground.gravel,
        stray = hop.stray * Math.sqrt(loose) * v * v;
      p.vy = hop.lift * v * Math.abs(grit(p.x, p.z, soil, origin)) * loose;
      p.vx += stray * grit(p.x + 1, p.z, soil, origin);
      p.vz += stray * grit(p.x, p.z + 1, soil, origin);
    }
    if (s && s.stone !== p.tripped) {
      p.tripped = s.stone;
      // What stands out of the ground is a step, `h` high. The boule meets it at the point where both touch: the blow goes
      // through its centre, backwards and upwards, and all the more upwards as the step is low.
      // A big one stands out more, and does not yield.
      const big = s.r >= hop.big,
        h = Math.min((big ? Math.max(stone, hop.rise) : stone) * s.r, 0.8 * p.r),
        up = (p.r - h) / p.r,
        back = Math.sqrt(1 - up * up),
        d = Math.hypot(s.x, s.z) || 1,
        x = s.x / d,
        z = s.z / d,
        into = p.vx * x + p.vz * z;
      if (into > 0) {
        // The boule does not bounce off the stone. Around a small one, the ground yields: `give` of a stone set in concrete.
        const blow = (big ? 1 : hop.give) * into * back;
        p.vx -= blow * back * x;
        p.vz -= blow * back * z;
        p.vy = Math.max(p.vy, blow * up);
        // Too slow to climb the step, it stops dead. A sphere that rolls holds 7/5 of the energy of its speed. Taken on the
        // side, the step is easier to pass.
        if (0.7 * (p.vx ** 2 + p.vz ** 2) + p.vy ** 2 / 2 < G * h * (into / v) ** 2) p.vx = p.vz = p.vy = 0;
        // Kept apart from contacts used by the rules, holes and cameras.
        if (record) rocks.push({ type: "rock", t: step * dt, x: p.x, z: p.z, r: s.r, blow, stopped: !p.vx && !p.vz && !p.vy });
      }
    }
    if (p.vy > 0) p.aloft = 0;
  }
  // A stone under the jack.
  function knock(p) {
    if (p.k !== 3) return tumble(p);
    const { brush } = tuning.raspaille,
      s = land.stoneAt(p.x, p.z, brush);
    if (!s || s.stone === p.tripped) return;
    p.tripped = s.stone;
    const { veer, drag, skip = 0 } = tuning.jack.ground,
      v = Math.hypot(p.vx, p.vz),
      big = s.r / 0.018,
      // From -1 to 1: how far the stone lies to the right of the line.
      side = clamp((s.x * p.vz - s.z * p.vx) / v / (s.r + brush), -1, 1),
      turn = -veer * big * side,
      keep = 1 - drag * big * (1 - Math.abs(side));
    p.vy = Math.max(p.vy, skip * big * (1 - Math.abs(side)) * v);
    [p.vx, p.vz] = [keep * (p.vx + turn * p.vz), keep * (p.vz - turn * p.vx)];
  }
  let balls = before.map((p) => body(p, pace));
  balls.push(thrown);
  // The boules already null. They change nothing for the others.
  balls.push(...gone.map((p) => ({ ...body(p, pace), out: true })));
  const rocks = record ? [] : null,
    frames = [],
    sounds = [],
    contacts = [];
  let firstHit = null,
    firstDrop = null;
  if (record) frames.push(film(balls));
  let step = 0,
    tail = 0;
  // A boule against the boards, heard but without any effect on the game.
  const board = (p, v) => v > 0.5 && sounds.push({ t: step * dt, type: "board", x: p.x, z: p.z, v, k: p.k });
  for (; step < 360 * 8; step++) {
    let moving = false;
    const lost = balls.filter((p) => p.out);
    spread(lost, balls);
    for (const p of lost) runOut(p, b, boards, board);
    for (const p of balls) {
      if (p.out || !p.active) continue;
      moving = true;
      let bump = [0, 0];
      const from = relief && relief(p.x, p.z);
      let rise = 0;
      const airborne = p.y > p.r + 0.0000001 || p.vy > 0;
      if (airborne) {
        if (p.aloft !== undefined) p.aloft += dt;
        p.y += p.vy * dt - (G * dt * dt) / 2;
        p.vy -= G * dt;
      } else {
        if (land && !(exact && p === thrown)) {
          const [gx, gz] = land.slope(p.x, p.z);
          p.vx -= rolling * gx;
          p.vz -= rolling * gz;
        }
        let v0 = Math.hypot(p.vx, p.vz);
        const area = land?.zone && !(exact && p === thrown) ? land.zone(p.x, p.z).pace : 1,
          rub = p.k === 3 && p !== thrown ? tuning.jack.ground.rub.by * Math.max(0, v0 - tuning.jack.ground.rub.from) : 0,
          ratio = v0 > 0.005 ? Math.max(0, 1 - ((p.decel / area + rub) * dt) / v0) : 0;
        p.vx *= ratio;
        p.vz *= ratio;
        if (!ratio) {
          p.active = false;
          continue;
        }
        if (risky && p === thrown && !p.spent) jolt(p);
        else if (land && !(exact && p === thrown)) knock(p);
      }
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      if (airborne) {
        // Beyond the boards it can only come down out of the terrain: it drops at their foot.
        const { left, right, near, far } = room(p, b, boards),
          x = clamp(p.x, left, right),
          z = clamp(p.z, near, far);
        // Above the boards, there is nothing to hit.
        if (p.y < 0.35 && (x !== p.x || z !== p.z)) board(p, Math.hypot(x !== p.x ? p.vx : 0, z !== p.z ? p.vz : 0));
        if (x !== p.x) [p.x, p.vx] = [x, 0];
        if (z !== p.z) [p.z, p.vz] = [z, 0];
        // The ground goes down or up under a boule that flies. `rise`: how fast, so that it lands on a slope and not on a step.
        if (relief) {
          const change = relief(p.x, p.z) - from;
          p.y -= change;
          rise = change / dt;
        }
      }
      if (airborne && p.y <= p.r + 1e-8) {
        p.vy = Math.min(0, p.vy - rise);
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
        let lift = 1;
        if (land && !(exact && p === thrown)) {
          const [gx, gz, up] = land.kick(p.x, p.z, p.k === 3 ? tuning.jack.ground.grain : 1);
          bump = [p.vy * gx, p.vy * gz];
          if (p.k === 3) lift += tuning.jack.ground.lift * up;
          if (aim.style === 2 && p === thrown && !p.spent) {
            const { lift: most, stray, stone } = tuning.shot.skid,
              s = land.stoneAt(p.x, p.z, tuning.raspaille.brush),
              turn = stray * grit(p.x + 1, p.z, soil, origin);
            lift += most * up + (s ? (stone * s.r) / 0.018 : 0);
            bump[0] += turn * p.vz;
            bump[1] -= turn * p.vx;
          }
        }
        const fall = -p.vy;
        p.y = p.r;
        // A raspaille skims the ground. Thrown too hard, it takes off again.
        p.vy =
          p.leap === undefined
            ? Math.abs(p.vy) * (p.bounces === 0 && p.hop ? p.hop : kits[p.k].rebound) * lift
            : p.bounces === 0
              ? p.leap
              : -p.vy * tuning.raspaille.skip;
        let retain = p.bounces === 0 ? p.loss : p.leap === undefined ? (p.settle ?? (p.k === 3 ? tuning.jack.keep[1] : 0.72)) : 1;
        const { sink, spring } =
          land?.zone && !(exact && p === thrown) ? land.zone(p.x, p.z) : { sink: 0, spring: 1 };
        // Loose earth swallows the bounce, hard ground gives more of it back.
        const firm = p.k === 3 || p.leap !== undefined ? 1 : bounce * spring;
        p.vy *= firm * (1 - sink);
        // From there, a boule goes on with small bounces: the lower they are, the less they slow it.
        if (firm > 1) p.lively = true;
        if (p.lively && p.bounces > 1) retain = 1 - (1 - retain) * clamp((fall - 0.29) / 0.58, 0, 1);
        retain *= 1 - sink;
        // A hop on the way: the ground takes back on landing what it could not take in the air.
        if (p.aloft !== undefined) {
          const v = Math.hypot(p.vx, p.vz);
          retain = v > 0.005 ? Math.max(0, 1 - (p.decel * p.aloft) / v) : 0;
          p.aloft = undefined;
        }
        if (p.vy < 0.29) p.vy = 0;
        else {
          p.vy += rise;
          // Going down with the slope, it has left the ground all the same.
          if (p.vy <= 0) p.y += 1e-6;
        }
        p.bounces++;
        p.vx = p.vx * retain + bump[0];
        p.vz = p.vz * retain + bump[1];
        // The backspin did not bite: the boule runs on.
        if (p.slip) {
          const v = Math.hypot(p.vx, p.vz) || 1;
          p.vx += (p.slip * p.vx) / v;
          p.vz += (p.slip * p.vz) / v;
          p.slip = 0;
        }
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
        if (relief && x * x + z * z < rr * rr) y += levelOf(q) - levelOf(p);
        const d2 = x * x + y * y + z * z;
        if (d2 >= rr * rr) continue;
        let d = Math.max(1e-7, Math.sqrt(d2));
        x /= d;
        y /= d;
        z /= d;
        // On the ground, a boule follows the slope: it goes up or down although its `vy` is zero.
        const rests = [p, q].filter((s) => relief && grounded(s)),
          idle = rests.map((s) => s.vy);
        for (const s of rests) s.vy = climb(s);
        let u = (q.vx - p.vx) * x + (q.vy - p.vy) * y + (q.vz - p.vz) * z;
        const ap = q.mass / (q.mass + p.mass),
          aq = 1 - ap;
        // Project overlapped spheres apart in inverse proportion to mass.
        const push = rr - d + 0.000001;
        shove(p, -ap * push, x, y, z);
        shove(q, aq * push, x, y, z);
        if (u >= -0.00001) {
          rests.forEach((s, n) => (s.vy = idle[n]));
          continue;
        }
        const wood = p.k === 3 || q.k === 3;
        const angle = record && !wood && u < -0.1
          ? Math.acos(Math.min(1, -u / Math.hypot(q.vx - p.vx, q.vy - p.vy, q.vz - p.vz))) * 180 / Math.PI
          : undefined;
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
            ...(angle !== undefined && { angle }),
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
            q.slip = slipOf(Math.abs(grit(q.x, q.z, soil, origin)));
            q.hop = q.settle = undefined;
          }
        }
        for (const s of [p, q]) {
          if (s.y > s.r + 0.00001) continue;
          // Compared with the ground, which goes up or down under it.
          const lift = s.vy - climb(s);
          if (lift < 0) {
            // Impact with compacted gravel dissipates energy even during a carreau.
            const factor = 1 / (1 + Math.min(9, -lift) * 0.053);
            s.vx *= factor;
            s.vz *= factor;
            s.vy = 0;
          } else if (relief && rests.includes(s)) {
            // Pushed along the slope, it goes on rolling. Lifted, it leaves the ground.
            if (lift < 0.05) s.vy = 0;
            else if (s.vy <= 0) s.y += 1e-6;
          }
        }
      }
    }
    // 120 pictures a second, one per refresh of a fast screen. All 360 for a slow motion ("fine").
    if (record && (record === "fine" || step % 3 === 2)) frames.push(film(balls));
  }
  settleOutside(balls, b, boards);
  let end = snap(balls);
  if (record) frames.push(film(balls));
  return {
    end,
    // The null boules, where they rest.
    gone: nulls(balls),
    frames,
    ...(record && { rocks }),
    firstHit,
    sounds,
    contacts,
    firstDrop,
    out: !!thrown.out,
    duration: step * dt,
  };
}
// The landing spot again, once a computer has allowed for the speed and the lean of the ground: neither
// its waves, nor its stones, nor its zones. `share`: how much of it it reads, from 0 to 1. On
// the reference ground there is nothing to allow for.
export function reread(soil, origin, k, style, target, share) {
  const spot = landing(k, style, target);
  if (!soil?.set) return spot;
  const bare = { ...soil, set: { ...soil.set, slope: 0, stones: 0, gravel: 0, zones: undefined } },
    best = { ...spot },
    // A step of the landing spot of Rouler moves its stop several times further.
    // In a slope, a boule slides past any spot that is halfway down: smaller steps, and the best of them.
    { bank } = soil.set,
    step = (style === 4 ? tuning.point.roll.share : 1) * (bank ? 0.6 : 1);
  let kept = null;
  for (let i = 0; i < (bank ? 9 : 6); i++) {
    const error = sweetSpot(k, style, dist(best)),
      end = simulate({ before: [], actor: 0, k, aim: { ...best, style, error }, origin, id: 0, soil: bare }).end[0];
    if (!end) break;
    if (bank && !(kept?.off <= dist(end, target))) kept = { ...best, off: dist(end, target) };
    best.x += step * (target.x - end.x);
    best.z += step * (target.z - end.z);
  }
  const { x, z } = bank ? (kept ?? spot) : best;
  return { x: spot.x + share * (x - spot.x), z: spot.z + share * (z - spot.z) };
}
