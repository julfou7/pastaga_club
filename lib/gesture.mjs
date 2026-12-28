// What the player in the ring does: which gesture, where he is in it, and when he lets show what is behind him. Nothing here
// draws: he is in lib/lanceur.js, and the cameras around him in lib/cameras.mjs.
import { profiles } from "./gesture-profiles.mjs";
import { clamp, isShot } from "./physics.mjs";
import { botAim } from "./cent.mjs";

// The gestures of public/lanceur/gestes.bin, in seconds: at 0, the boule leaves the hand. `from` and `to` are their ends.
// `aims`: between these two moments he looks at the game and hardly moves. He stays there for as long as it takes. `calm`:
// between these two, he only breathes, his arms down, and his head stays about `head` metres above the ground.
export const gestures = {
  tire: { from: -6.4, aims: [-3.6, -2.1], calm: [-6.4, -4.6], head: 1.66, to: 5.6 },
  pointe: { from: -7, aims: [-2.8, -1.6], calm: [-7, -3.2], head: 1.09, to: 6.6 },
};
// Crouched to point, standing to shoot.
export const gestureOf = (shoot) => (shoot ? "tire" : "pointe");
export const gestureFor = (move) => gestureOf(isShot(move.aim.style));
// The throw that comes next, when it is known: in the 100 challenges, Dédé shows the right one. Else null.
export const shownAim = (g) => (g.cent?.mirror && g.phase === "play" ? botAim(g) : null);
// What he gets ready for. Everyone else says it before each boule: `g.call`.
export function nextGesture(g) {
  const aim = shownAim(g);
  return gestureOf(aim ? isShot(aim.style) : g.call);
}
// His arm is behind him and comes forward: the boule leaves the hand this long after everyone knows the throw, in ms. That
// time is taken from the pause at the end of the throw: the turns keep their length.
export const lead = 460;
const swing = -lead / 1000;

// Where he is in the gesture `name`, in seconds, `age` ms after he came on screen. `due`: when a computer throws, in ms on
// the same clock, so that its arm is back just in time. A person takes as long as they want: null.
export function waitingAt(name, age, due = null) {
  const { from, aims: [start, end] } = gestures[name];
  if (due !== null) {
    const t = swing + (age - due) / 1000;
    // Later than expected: the arm stays behind, hardly moving.
    return t < swing ? Math.max(from, t) : swing - 0.06 * (1 - Math.cos(3 * (t - swing)));
  }
  const t = from + (0.85 * age) / 1000;
  // To the end of the aim, then back and forth.
  return t < start ? t : start + ((end - start) * (1 - Math.cos((Math.PI * (t - start)) / (end - start)))) / 2;
}

// Nothing asks anything of him yet, `age` ms after he came on screen: before the jack is thrown, he stands in the ring, his
// boules in hand. While one aims, he waits for the throw in the same way, crouched to point. Back and forth, never faster than
// `calmly` seconds of the gesture in a second.
const calmly = 9 / 14;
export function idleAt(age, name = "tire") {
  const [start, end] = gestures[name].calm,
    half = (end - start) / 2;
  return start + half * (1 - Math.cos((calmly * age) / 1000 / half));
}

// The jack leaves the same hand, standing. His arm goes back as one pulls, then forward by the same way once one lets go.
// `power`: the strength, from 0 to 1. Where he is in the gesture `tire`, in seconds: from the arm down to the arm behind him.
export const armAt = (power) => -1.36 + 0.41 * power ** 0.8;
// The swing that follows, for `throwingAt`: it starts at rest at the time `from` of the gesture, where the hand is at the same
// place, and lasts `long` seconds until the jack leaves. The further back the arm, the longer it takes.
export function swingOf(power) {
  const from = -0.095 - 0.6 * (armAt(power) + 1.4);
  return { from, long: 0.1 - from, runs: 0 };
}

// While one aims, he is in front of the camera, in the ring, and hides nothing that counts (#39). `thin`: how much of him still
// shows when something is behind him. `gone` and `back`: how long he would take to vanish, and to come back whole, in ms: he only
// goes down to `thin`. `spare`: once he lets something show, it must be this far out of him before he is whole again, in points.
// `turns`: how fast he looks at where one aims, in ms. `rises`: how long he takes to stand up or to crouch when one changes the
// throw, `pulls` for his arm to join the finger, `joins` to go into his throw.
export const sheer = { thin: 0.4, gone: 140, back: 260, spare: 9, turns: 170, rises: 520, pulls: 200, joins: 150 };
// Whether he hides the spot { x, y } of the screen, `r` points wide. `outline`: his limbs on that screen, each one a segment,
// { from, to }, its ends { x, y, r }.
export const hides = (outline, { x, y, r }) =>
  outline.some(({ from, to }) => {
    const dx = to.x - from.x,
      dy = to.y - from.y,
      k = clamp(((x - from.x) * dx + (y - from.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    return Math.hypot(x - from.x - k * dx, y - from.y - k * dy) < from.r + (to.r - from.r) * k + r;
  });

// After a shot that hits, `age` ms after he came on screen: his fist first, then he blows on his fingers. `from`: where he
// already was in the gesture `tire`, in seconds.
export const gladAt = (age, from = 1.1) => Math.min(4.75, from + age / 1000);

// Three moments belong to him, whoever plays: the gesture of each one, and when it starts there, in seconds.
export const moments = {
  // The light of a hall comes back as he points his boule at the camera.
  entrance: { gesture: "tire", from: -4.72 },
  // His fist.
  carreau: { gesture: "tire", from: 1.15 },
  // Both fists up. Then, from up close, he blows a kiss to the crowd and winks: the camera goes nearer at `near`.
  victory: { gesture: "gagne", from: 0, near: 1.75 },
};
export const momentAt = (name, age) => gladAt(age, moments[name].from);

// ---- The boule leaves his hand (#41)
// The game throws every boule from the middle of the ring, at the height of a man who stands. His hand is further ahead, and
// close to the ground when he crouches. The boule is seen to leave from there, and to land where and when the game says: in
// between, it falls like any boule, and his arm gives it its speed.

const axes = ["x", "y", "z"],
  place = (f) => Object.fromEntries(axes.map((k) => [k, f(k)])),
  length = (v) => Math.hypot(v.x, v.y, v.z),
  // When it leaves in the gesture, in seconds, for each throw of lib/physics.mjs. A low one leaves sooner: his hand is still
  // low, and goes forward more than up.
  leaves = [0, 0, 0, -0.045, -0.035],
  // How many times faster than in the gesture his arm may go, and how long it takes to calm down after that, in seconds.
  paces = [0.7, 1.8],
  calms = 0.12,
  // At the end, the boule slides along his fingers, within this many seconds: it leaves the way it goes on. The most it may
  // gain on his arm there, in metres per second: 5 cm of his fingers.
  slides = 0.1,
  most = 3.4;
// The part of the way `gap` that is beside the line of the throw, which stops at `end`. His hand is to the right of the middle
// of the ring. A boule is back on that line as soon as it lands. The tiny jack bounces much further: it would be seen to
// turn there, away from the arm. It comes nearer to the line all along, so its way is one straight line from the hand (#110).
function straight(gap, end) {
  const far = Math.hypot(end.x, end.z),
    much = (gap.x * end.z - gap.z * end.x) / far;
  return { x: (much * end.z) / far, y: 0, z: (-much * end.x) / far, far };
}
// How he makes a throw, filmed by lib/physics.mjs. `lands`: when the boule first touches something, in seconds of the throw.
// `shown`: how long the throw is on screen, in ms. `hand(t)`: where the boule is in his hand at the time `t` of the gesture.
export function releaseOf({ move, frames, duration, shown, lands }, hand) {
  const at = leaves[move.aim.style],
    [before, from, after] = [at - 0.01, at, at + 0.01].map(hand),
    [a, b, c] = frames.slice(0, 3).map((list) => list.find((p) => p.id === move.id)),
    whole = place((k) => from[k] - a[k]),
    // The jack goes straight from his hand to where it stops: see `straight`.
    side = move.k === 3 ? straight(whole, frames.at(-1).find((p) => p.id === move.id)) : null,
    gap = side ? place((k) => whole[k] - side[k]) : whole,
    // Seconds of the throw in each second on screen, then on screen from one picture of the film to the next.
    rate = (1000 * duration) / shown,
    step = duration / (frames.length - 1) / rate,
    // The speed the boule needs as it leaves, and the one his arm gives in the gesture.
    goes = place((k) => (4 * b[k] - 3 * a[k] - c[k]) / (2 * step)),
    wanted = place((k) => goes[k] - (gap[k] * rate) / lands - (side ? (side[k] * Math.hypot(goes.x, goes.z)) / side.far : 0)),
    arm = place((k) => (after[k] - before[k]) / 0.02),
    pace = clamp(length(wanted) / length(arm), ...paces),
    push = place((k) => wanted[k] - arm[k] * pace),
    much = Math.min(1, most / length(push));
  return { at, pace, gap, side, push: place((k) => push[k] * much) };
}
// What is heard of him up close (#67): his sole as he starts, his polo and his arm as they go by, then his breath once the boule
// has gone. `t`: when each noise starts, in seconds around that moment. `force`: how much of it, up to 1. He throws the jack with
// the wrist: only his polo is heard.
export function rustlesOf(move) {
  if (move.k === 3) return [{ what: "cloth", t: -0.1, force: 0.6 }];
  // Standing to shoot, he puts all his weight into it.
  const shoots = isShot(move.aim.style);
  return [
    { what: "step", t: swing + 0.03, force: shoots ? 1 : 0.7 },
    { what: "cloth", t: -0.1, force: shoots ? 1 : 0.8 },
    { what: "breath", t: -0.02, force: shoots ? 1 : 0.6 },
  ];
}
// Where he is in the gesture `t` seconds after the boule left his hand, less than 0 before. His arm comes forward faster and
// faster, up to `pace` at that moment, from the time `from` of the gesture and within `long` seconds. `runs`: how fast it
// already goes when it starts: a boule leaves in the middle of a gesture.
export function throwingAt({ at, pace, from = swing, long = -swing, runs = 1 }, t) {
  if (t >= 0) return at + t + (pace - 1) * calms * (1 - Math.exp(-t / calms));
  const u = 1 + t / long;
  if (u <= 0) return from + runs * (t + long);
  return from + (at - from) * u * u * (3 - 2 * u) + long * u * (u - 1) * (runs * (u - 1) + pace * u);
}
// The boule in his hand, `t` seconds after it leaves: less than 0.
export function inHand(spot, { push }, t) {
  const way = t > -slides ? t * (1 + t / slides) ** 2 : 0;
  return { ...spot, ...place((k) => spot[k] + push[k] * way) };
}
// Then in the air, where `spot` is its place for the game. `left`: what is left of its way to the first thing it touches, from 1
// to 0. A steady move added to a fall is still a fall.
export function fromHand(spot, { gap, side }, left) {
  const beside = side ? Math.max(0, 1 - Math.hypot(spot.x, spot.z) / side.far) : 0;
  return { ...spot, ...place((k) => spot[k] + gap[k] * Math.max(0, left) + (side ? side[k] * beside : 0)) };
}

// Prototype opt-in. Une tension de fin de mène, indépendante de la trajectoire.
export function tensionAt(left, score, move, t, profile = profiles.aerien) {
  const { start, end, gap, every } = profile.reaction;
  if (move.k === 3 || !isShot(move.aim.style) || !every || t <= start || t >= end) return 0;
  if (left[move.actor] > 0 || Math.abs(score[0] - score[1]) > gap) return 0;
  const seed = move.id + move.actor + (profile.variant ?? 0) + score[0] + score[1];
  return seed % every ? 0 : (seed % 2 ? -1 : 1) * Math.sin(Math.PI * (t - start) / (end - start)) ** 2;
}

// A short cue on an existing clock, once per preparation, never a new waiting period.
export function breathAt(seq, actor, age, profile = profiles.aerien) {
  const { every, start, end, rise, fall } = profile.ritual;
  const t = age / 1000;
  if (!every || (seq + actor + (profile.variant ?? 0) - 1) % every !== 0 || t <= start || t >= end) return 0;
  return Math.sin(Math.PI / 2 * Math.min(1, (t - start) / rise, (end - t) / fall)) ** 2;
}
