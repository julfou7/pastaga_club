// How someone walks a few steps, from standing to standing, turning included, and what they do while they wait: whole movements made
// with NVIDIA Kimodo (lib/walks.mjs). Fits the length of a trip, and
// tells where each foot is. Seen from the circle, as in lib/sideline.mjs: `yaw` 0 looks away from it, x to the right, z forward.
// Described in docs/MISE-EN-SCENE.md.
import { data, fps, small, steps, still, trips, ways } from "./walks.mjs";

const { PI, sin, cos } = Math,
  clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  mix = (a, b, u) => a + (b - a) * u,
  smooth = (a, b, v) => { const u = clamp((v - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
export const turned = (a) => a - 2 * PI * Math.round(a / (2 * PI));

const width = steps.length,
  unpack = (text) => new Int16Array(Uint8Array.from(atob(text), (c) => c.charCodeAt(0)).buffer),
  numbers = unpack(data),
  quiet = unpack(still);
let begin = 0;
// Lengths are told in legs: this one is that of someone of average height.
export const leg = 0.86;
// How far the ball of the foot is in front of the hips of someone who stands.
const upright = 0.135;
// The columns of one side, 21 each, after the 13 of the body. `fingers` and `index`: where the fingers point, and the side of the index.
const each = 21,
  side = { l: 13, r: 13 + each };
export const channels = { ahead: 0, aside: 1, face: 2, hips: 3, pelvis: 4, chest: 7, head: 10, ...side, foot: 0, pitch: 3, yaw: 4, toes: 5, knee: 6, arm: 9, fore: 12, fingers: 15, index: 18 };
const gaits = trips.map(({ style, long, air }) => {
  const from = begin,
    pictures = (long + 1) / 2,
    read = (i, k) => numbers[(from + i) * width + k] * steps[k];
  begin += pictures;
  // When they have turned to where they go, and when they start to turn back.
  let away = 0,
    back = pictures - 1;
  if (style !== "ramasse") {
    while (Math.abs(read(away, channels.face)) > 0.35) away++;
    while (Math.abs(read(back, channels.face)) > 0.35) back--;
  }
  return { style, from, pictures, long, air, away: 2 * away, back: 2 * back, far: read(pictures - 1, 0) * leg, stood: (read(0, channels.hips) + read(pictures - 1, channels.hips)) / 2 };
});
const walked = gaits.filter((g) => g.style !== "ramasse"),
  stoops = gaits.filter((g) => g.style === "ramasse");
// How far one goes at least, and at most.
export const reaches = [Math.min(...walked.map((g) => g.far)) * 0.8, Math.max(...walked.map((g) => g.far)) * 1.1];

// Between two pictures, along a smooth curve. A foot on the ground does not move at all.
const curve = (a, b, c, d, u) => (b === c ? b : b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a))));
// The columns that change sign in a mirror.
const flips = [1, 2, 5, 6, 8, 9, 11, 12, 13, 17, 19, 22, 25, 28, 31];
// The movement at picture `at`, as a list of numbers. `mirror`: right and left change places.
export function sample({ from, pictures, long }, at, mirror, out = new Float32Array(width)) {
  at = clamp(at, 0, long - 1.001) / 2;
  const i = Math.floor(at),
    u = at - i,
    row = (n) => (from + clamp(n, 0, pictures - 1)) * width,
    [a, b, c, d] = [row(i - 1), row(i), row(i + 1), row(i + 2)];
  for (let k = 0; k < width; k++) {
    const n = !mirror || k < side.l ? k : k < side.r ? k + each : k - each;
    out[k] = curve(numbers[a + n], numbers[b + n], numbers[c + n], numbers[d + n], u) * steps[n];
  }
  if (mirror) for (const k of flips) {
    out[k] = -out[k];
    if (k >= side.l) out[k + each] = -out[k + each];
  }
  return out;
}
// What someone does with their body and arms while standing, at `time` in seconds: of the hips, the place [aside, up, ahead] in legs and
// the turn, then the turns of the chest and of the head from what bears them, then for each side, left first, where the arm, the
// forearm, the fingers and the index point, seen from the chest. Each one, by their `seed`, has their own way. Null when there is none.
let first = 0;
const stills = ways.map(({ does, long }) => ({ does, long, from: (first += long) - long }));
export function gesture(does, time, seed, out = new Float32Array(36)) {
  const list = stills.filter((w) => w.does === does);
  if (!list.length) return null;
  const { from, long } = list[Math.floor(seed * 997) % list.length],
    mirror = Math.floor(seed * 7919) % 2 === 1,
    at = (((time * 10) % long) + long) % long,
    i = Math.floor(at),
    row = (n) => (from + ((n + long) % long)) * 36,
    [a, b, c, d] = [row(i - 1), row(i), row(i + 1), row(i + 2)];
  for (let k = 0; k < 36; k++) {
    const n = !mirror || k < 12 ? k : k < 24 ? k + 12 : k - 12;
    out[k] = curve(quiet[a + n], quiet[b + n], quiet[c + n], quiet[d + n], at - i) * small[n];
    if (mirror && (k < 12 ? [0, 4, 5, 7, 8, 10, 11].includes(k) : k % 3 === 0)) out[k] = -out[k];
  }
  return out;
}
// From the frame of a body to that of the terrain: `left` and `ahead` of someone who looks towards `yaw`.
export const placed = (yaw, left, ahead) => ({ x: -left * cos(yaw) + ahead * sin(yaw), z: left * sin(yaw) + ahead * cos(yaw) });

// Where the feet of someone who stands there go, by side: the ball of the foot. After a walk, as they put them down: `own`.
export function stance({ x, z, seed, own }, yaw) {
  const out = {};
  for (const s of ["l", "r"]) {
    const way = s === "l" ? 1 : -1,
      { left, ahead, turn } = own?.[s] ?? { left: way * (0.115 + 0.03 * seed), ahead: upright + way * (seed > 0.5 ? 0.025 : -0.025), turn: -way * (0.16 + 0.12 * seed) },
      { x: dx, z: dz } = placed(yaw, left, ahead);
    out[s] = { x: x + dx, z: z + dz, high: 0, yaw: yaw + turn, pitch: 0, toes: 0 };
  }
  return out;
}

// A trip of `p` ({ x, z, yaw, seed, feet }) to `to` ({ x, z, yaw }), or null when that is too close. `luck`, from 0 to 1, chooses
// among those that fit.
export function depart(p, to, luck = 0.5) {
  const [dx, dz] = [to.x - p.x, to.z - p.z],
    far = Math.hypot(dx, dz);
  if (far < reaches[0]) return null;
  const heading = Math.atan2(dx, dz),
    // Shorter steps are quicker ones (`rate`). Whoever stood with their hands behind their back walks that way, when it is far enough.
    fit = (g, i) => Math.abs(Math.log(far / g.far)) + (g.style === "dos" ? (p.pose === "back" && far > 1.9 ? -0.4 : 9) : 0) + 0.1 * Math.abs(((luck * 997 + i * 0.37) % 1)),
    gait = walked.reduce((a, b) => (fit(a, walked.indexOf(a)) < fit(b, walked.indexOf(b)) ? a : b));
  return plan(p, to, gait, heading, turned(p.yaw - heading) > 0, (far / gait.far) * leg);
}
// Bends down and picks something up, on the spot.
export const stoop = (p, luck = 0.5) => plan(p, { x: p.x, z: p.z, yaw: p.yaw }, stoops[0], p.yaw, luck > 0.5, leg);
// `mirror`: on the original, they turn to their right to leave.
function plan(p, to, gait, heading, mirror, scale) {
  const air = mirror ? { l: gait.air.r, r: gait.air.l } : gait.air,
    trip = { gait, mirror, heading, air, scale, from: { x: p.x, z: p.z, yaw: p.yaw }, to: { ...to }, at: 0, rate: fps * (0.97 + 0.08 * p.seed) * Math.min(1.25, Math.max(1, (leg / scale) ** 0.6)), feet: {}, now: new Float32Array(width) },
    first = sample(gait, 0, mirror),
    // How much more they have to turn than on the original.
    more = (trip.more = { start: turned(p.yaw - heading + first[channels.face]), end: 0 }),
    end = sample(gait, gait.long - 1, mirror);
  more.end = turned(to.yaw - heading + end[channels.face]);
  // Both feet stay where they are.
  if (!air.l.length || !air.r.length) {
    for (const s of ["l", "r"]) trip.feet[s] = { stood: { ...p.feet[s] } };
    return trip;
  }
  p.own = {};
  for (const s of ["l", "r"]) {
    const way = s === "l" ? 1 : -1,
      down = onTrip(trip, end, s),
      yaw = to.yaw - more.end,
      [x, z] = [down.x - to.x, down.z - to.z],
      own = (p.own[s] = { left: -x * cos(yaw) + z * sin(yaw), ahead: x * sin(yaw) + z * cos(yaw), turn: clamp(turned(down.yaw - yaw), -0.5, 0.5) });
    // Our shoes and shorts are wide.
    own.left = way * clamp(way * own.left, 0.1, 0.2);
  }
  // The hips above the feet, not behind them.
  const middle = (p.own.l.ahead + p.own.r.ahead) / 2;
  for (const s of ["l", "r"]) {
    const own = p.own[s],
      begun = onTrip(trip, sample(gait, air[s][0][0] - 1, mirror), s),
      down = onTrip(trip, end, s);
    own.ahead = upright + clamp(own.ahead - middle, -0.05, 0.05);
    const stands = stance({ ...to, own: { l: own, r: own } }, to.yaw)[s];
    trip.feet[s] = {
      stood: { ...p.feet[s] },
      start: { x: p.feet[s].x - begun.x, z: p.feet[s].z - begun.z, yaw: turned(p.feet[s].yaw - begun.yaw) },
      end: { x: stands.x - down.x, z: stands.z - down.z, yaw: turned(stands.yaw - down.yaw) },
    };
  }
  return trip;
}
function onTrip({ from, heading, scale }, now, s) {
  const c = side[s],
    { x, z } = placed(heading, now[c] * leg, now[c + 2] * scale);
  return { x: from.x + x, z: from.z + z, high: now[c + 1] * leg, yaw: heading - now[c + 4], pitch: now[c + 3], toes: now[c + 5] };
}
// Goes on with the trip of `p` for `dt` seconds: their place, their feet, and `p.walks`, how much they walk, from 0 to 1. Returns false
// once there.
export function advance(p, dt) {
  const { trip } = p,
    { gait, mirror, from, heading, scale, air, more } = trip;
  trip.at += dt * trip.rate;
  const { at } = trip,
    now = sample(gait, at, mirror, trip.now),
    here = placed(heading, now[channels.aside] * leg, now[channels.ahead] * scale),
    gone = Math.hypot(from.x + here.x - p.x, from.z + here.z - p.z);
  p.x = from.x + here.x;
  p.z = from.z + here.z;
  p.speed = dt ? gone / dt : p.speed;
  p.yaw = turned(heading - now[channels.face] + more.start * (1 - smooth(6, gait.away, at)) + more.end * smooth(gait.back, gait.long - 10, at));
  p.walks = smooth(0, 13, at) * (1 - smooth(gait.long - 14, gait.long - 2, at));
  // The hands leave the pockets, the hips or the back a little later, and go back to them sooner.
  p.swings = smooth(4, 20, at) * (1 - smooth(gait.long - 26, gait.long - 4, at));
  for (const s of ["l", "r"]) {
    const foot = onTrip(trip, now, s),
      { stood, start, end } = trip.feet[s];
    if (!start) {
      p.feet[s] = { ...stood, pitch: Math.max(0, foot.pitch) * p.walks, toes: 0 };
      continue;
    }
    const swing = air[s].find(([i, j]) => at > i && at < j),
      u = swing ? smooth(...swing, at) : 0,
      first = at <= air[s][0][0] ? 1 : swing === air[s][0] ? 1 - u : 0,
      final = at >= air[s].at(-1)[1] ? 1 : swing && swing === air[s].at(-1) ? u : 0;
    foot.x += start.x * first + end.x * final;
    foot.z += start.z * first + end.z * final;
    foot.yaw += start.yaw * first + end.yaw * final;
    if (at <= air[s][0][0]) {
      // The heel comes up first.
      Object.assign(foot, stood, { pitch: foot.pitch * smooth(0, 6, at), toes: foot.toes * smooth(0, 6, at) });
    }
    const flat = 1 - smooth(gait.long - 12, gait.long - 2, at);
    foot.pitch *= flat;
    foot.toes *= flat;
    foot.high *= flat;
    foot.yaw = p.yaw + clamp(turned(foot.yaw - p.yaw), -1.1, 1.1);
    p.feet[s] = foot;
  }
  if (at < gait.long - 1) return true;
  p.speed = p.walks = p.swings = 0;
  for (const s of ["l", "r"]) Object.assign(p.feet[s], { high: 0, pitch: 0, toes: 0 });
  return false;
}
// Standing: whoever has turned puts their feet back under them, one after the other. `may`: whether they may start.
const stepping = 0.5;
export function settle(p, yaw, dt, may) {
  const goal = stance(p, yaw);
  if (!p.shift && may) {
    const off = (s) => Math.hypot(goal[s].x - p.feet[s].x, goal[s].z - p.feet[s].z) / 0.09 + Math.abs(turned(goal[s].yaw - p.feet[s].yaw)) / 0.4,
      s = off("l") > off("r") ? "l" : "r";
    if (off(s) > 1) p.shift = { side: s, at: 0, from: { ...p.feet[s] }, to: goal[s] };
  }
  if (p.shift) {
    const { side: s, from, to } = p.shift,
      at = (p.shift.at += dt / stepping),
      u = smooth(0.12, 1, at),
      high = sin(PI * clamp((at - 0.1) / 0.9, 0, 1));
    p.feet[s] = { x: mix(from.x, to.x, u), z: mix(from.z, to.z, u), yaw: from.yaw + turned(to.yaw - from.yaw) * u, high: 0.045 * high, pitch: 0.35 * sin(PI * clamp(at / 0.7, 0, 1)), toes: 0.12 * high };
    if (at >= 1) {
      p.feet[s] = to;
      p.shift = null;
    }
  }
  // The body goes round with the feet.
  const { l, r } = p.feet,
    middle = l.yaw + turned(r.yaw - l.yaw) / 2,
    aim = middle + clamp(turned(yaw - middle), -0.4, 0.4),
    turn = turned(aim - p.yaw);
  p.yaw = turned(p.yaw + clamp(turn * (1 - Math.exp(-dt / 0.3)), -1.8 * dt, 1.8 * dt));
}
