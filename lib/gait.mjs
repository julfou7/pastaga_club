// How someone walks a few steps: recorded on a person (lib/walks.mjs), from standing to standing. Fits the length of a trip, and
// tells where each foot is. Seen from the circle, as in lib/sideline.mjs: `yaw` 0 looks away from it, x to the right, z forward.
// Described in docs/MISE-EN-SCENE.md.
import { data, fps, steps, trips } from "./walks.mjs";

const { PI, sin, cos } = Math,
  clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  mix = (a, b, u) => a + (b - a) * u,
  smooth = (a, b, v) => { const u = clamp((v - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
export const turned = (a) => a - 2 * PI * Math.round(a / (2 * PI));

const width = steps.length,
  bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0)),
  numbers = new Int16Array(bytes.buffer);
let begin = 0;
// Lengths are told in legs: this one is that of someone of average height.
export const leg = 0.86;
const gaits = trips.map(({ long, air }) => {
  const from = begin;
  begin += long;
  return { from, long, air, far: numbers[(from + long - 1) * width] * steps[0] * leg };
});
// How far one goes at least, and at most.
export const reaches = [gaits[0].far * 0.8, gaits.at(-1).far * 1.25];
// The columns of one side, 15 each, after the 12 of the body.
const side = { l: 12, r: 27 };
export const channels = { along: 0, aside: 1, hips: 2, pelvis: 3, chest: 6, head: 9, ...side, foot: 0, pitch: 3, yaw: 4, toes: 5, knee: 6, arm: 9, fore: 12 };
// How high the hips are when standing.
export const stood = numbers[2] * steps[2];

// The columns that change sign in a mirror.
const flips = [1, 4, 5, 7, 8, 10, 11, 12, 16, 18, 21, 24];
// The recording at picture `at`, as a list of numbers. `mirror`: the other foot goes first.
export function sample({ from, long }, at, mirror, out = new Float32Array(width)) {
  at = clamp(at, 0, long - 1.001);
  const i = Math.floor(at),
    u = at - i,
    read = (k) => mix(numbers[(from + i) * width + k], numbers[(from + i + 1) * width + k], u) * steps[k];
  for (let k = 0; k < width; k++) out[k] = read(!mirror || k < 12 ? k : k < 27 ? k + 15 : k - 15);
  if (mirror) for (const k of flips) {
    out[k] = -out[k];
    if (k >= 12) out[k + 15] = -out[k + 15];
  }
  return out;
}
// From the frame of a body to that of the terrain: `left` and `ahead` of someone who looks towards `yaw`.
export const placed = (yaw, left, ahead) => ({ x: -left * cos(yaw) + ahead * sin(yaw), z: left * sin(yaw) + ahead * cos(yaw) });

// Where the feet of someone who stands there go, by side: the ball of the foot.
export function stance({ x, z, seed }, yaw) {
  const out = {};
  for (const s of ["l", "r"]) {
    const way = s === "l" ? 1 : -1,
      { x: dx, z: dz } = placed(yaw, way * (0.115 + 0.03 * seed), 0.1 + way * (seed > 0.5 ? 0.025 : -0.025));
    out[s] = { x: x + dx, z: z + dz, high: 0, yaw: yaw - way * (0.16 + 0.12 * seed), pitch: 0, toes: 0 };
  }
  return out;
}

// A trip of `p` ({ x, z, yaw, seed, feet }) to `to` ({ x, z, yaw }), or null when that is too close.
export function depart(p, to) {
  const [dx, dz] = [to.x - p.x, to.z - p.z],
    far = Math.hypot(dx, dz);
  if (far < reaches[0]) return null;
  const heading = Math.atan2(dx, dz),
    gait = gaits.reduce((a, b) => (Math.abs(Math.log(far / a.far)) < Math.abs(Math.log(far / b.far)) ? a : b)),
    // The foot on the side where one goes leaves first.
    mirror = cos(turned(p.yaw - PI / 2 - heading)) < 0,
    air = mirror ? { l: gait.air.r, r: gait.air.l } : gait.air,
    ends = stance({ ...to, seed: p.seed }, to.yaw),
    last = Math.max(air.l.at(-1)[1], air.r.at(-1)[1]),
    trip = { gait, mirror, heading, air, far, scale: (far / gait.far) * leg, from: { x: p.x, z: p.z, yaw: p.yaw }, to: { ...to }, at: 0, rate: fps * (0.96 + 0.1 * p.seed), feet: {}, now: new Float32Array(width) };
  for (const s of ["l", "r"]) {
    const [a] = air[s][0],
      b = air[s].at(-1)[1],
      start = onTrip(trip, sample(gait, a - 1, mirror), s),
      end = onTrip(trip, sample(gait, b, mirror), s),
      way = turned(to.yaw - heading),
      // Whoever turns at the end puts the first foot halfway, and the last one where it must be.
      yaw = b === last ? ends[s].yaw : heading + 0.6 * way + turned(ends[s].yaw - to.yaw);
    trip.feet[s] = {
      stood: { ...p.feet[s] },
      start: { x: p.feet[s].x - start.x, z: p.feet[s].z - start.z, yaw: turned(p.feet[s].yaw - start.yaw) },
      end: { x: ends[s].x - end.x, z: ends[s].z - end.z, yaw: turned(yaw - end.yaw) },
    };
  }
  // When the body turns to where it goes, then to where it looks once there.
  const swings = [...air.l, ...air.r].sort((a, b) => a[0] - b[0]);
  // Whoever stands sideways has one foot further back than on the recording: the body waits for it.
  const slow = swings[0] === air.l[0] ? "r" : "l",
    late = trip.feet[slow].start;
  trip.lag = { along: 0.7 * Math.min(0, late.x * sin(heading) + late.z * cos(heading)), until: air[slow][0] };
  // And the first step is a little shorter.
  const near = placed(heading, 0, 0.8 * trip.lag.along);
  trip.feet[slow === "l" ? "r" : "l"].first = near;
  trip.turns = [[2, swings[1][0] + 4], [swings.at(-2)[0] + 3, last + 5]];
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
    { gait, mirror, from, heading, scale, air, to } = trip;
  trip.at += dt * trip.rate;
  const { at } = trip,
    now = sample(gait, at, mirror, trip.now),
    lag = trip.lag.along * smooth(0, 14, at) * (1 - smooth(...trip.lag.until, at)),
    here = placed(heading, 0, now[0] * scale + lag),
    [[a, b], [c, d]] = trip.turns,
    gone = Math.hypot(from.x + here.x - p.x, from.z + here.z - p.z);
  p.x = from.x + here.x;
  p.z = from.z + here.z;
  p.speed = dt ? gone / dt : p.speed;
  p.yaw = turned(from.yaw + turned(heading - from.yaw) * smooth(a, b, at) + turned(to.yaw - heading) * smooth(c, d, at));
  p.walks = smooth(0, 9, at) * (1 - smooth(gait.long - 16, gait.long - 2, at));
  // The arms stop swinging as soon as the body turns round.
  p.swings = p.walks * (1 - smooth(c - 4, d - 6, at));
  for (const s of ["l", "r"]) {
    const foot = onTrip(trip, now, s),
      { start, end, first: short } = trip.feet[s],
      swing = air[s].find(([i, j]) => at > i && at < j),
      one = air[s].length === 1,
      [i, j] = swing ?? [0, 0],
      u = swing ? smooth(i, j, at) : 0,
      first = at <= air[s][0][0] ? 1 : swing === air[s][0] ? 1 - u : 0,
      final = at >= air[s].at(-1)[1] ? 1 : swing === air[s].at(-1) ? u : 0;
    foot.x += start.x * first + end.x * final;
    foot.z += start.z * first + end.z * final;
    if (short && at > air[s][0][0]) {
      const v = at < air[s][1][0] ? smooth(...air[s][0], at) : 1 - smooth(...air[s][1], at);
      foot.x += short.x * v;
      foot.z += short.z * v;
    }
    // On the ground, a foot keeps its way until the body has turned too far: it then turns on its toes.
    if (swing || one || first || final) foot.yaw += start.yaw * first + end.yaw * final;
    if (at <= air[s][0][0]) Object.assign(foot, trip.feet[s].stood);
    foot.yaw = p.yaw + clamp(turned(foot.yaw - p.yaw), -0.8, 0.8);
    p.feet[s] = foot;
  }
  if (at < gait.long - 1) return true;
  p.speed = p.walks = p.swings = 0;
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
