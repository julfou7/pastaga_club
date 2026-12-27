// What the player in the ring does while the others watch: which gesture, and where he is in it. Nothing here draws: he is in
// lib/lanceur.js, and the cameras around him in lib/cameras.mjs.
import { clamp, isShot } from "./physics.mjs";
import { botAim } from "./cent.mjs";

// The gestures of public/lanceur/gestes.bin, in seconds: at 0, the boule leaves the hand. `from` and `to` are their ends.
// `aims`: between these two moments he looks at the game and hardly moves. He stays there for as long as it takes.
export const gestures = {
  tire: { from: -6.4, aims: [-3.6, -2.1], to: 5.6 },
  pointe: { from: -7, aims: [-2.8, -1.6], to: 6.6 },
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

// Before the jack is thrown: he stands in the ring, his boules in hand.
export const idleAt = (age) => gestures.tire.from + 0.9 * (1 - Math.cos(age / 1400));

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

// ---- The boule leaves his hand (#598)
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
// How he makes a throw, filmed by lib/physics.mjs. `lands`: when the boule first touches something, in seconds of the throw.
// `shown`: how long the throw is on screen, in ms. `hand(t)`: where the boule is in his hand at the time `t` of the gesture.
export function releaseOf({ move, frames, duration, shown, lands }, hand) {
  const at = leaves[move.aim.style],
    [before, from, after] = [at - 0.01, at, at + 0.01].map(hand),
    [a, b, c] = frames.slice(0, 3).map((list) => list.find((p) => p.id === move.id)),
    gap = place((k) => from[k] - a[k]),
    // Seconds of the throw in each second on screen, then on screen from one picture of the film to the next.
    rate = (1000 * duration) / shown,
    step = duration / (frames.length - 1) / rate,
    // The speed the boule needs as it leaves, and the one his arm gives in the gesture.
    wanted = place((k) => (4 * b[k] - 3 * a[k] - c[k]) / (2 * step) - (gap[k] * rate) / lands),
    arm = place((k) => (after[k] - before[k]) / 0.02),
    pace = clamp(length(wanted) / length(arm), ...paces),
    push = place((k) => wanted[k] - arm[k] * pace),
    much = Math.min(1, most / length(push));
  return { at, pace, gap, push: place((k) => push[k] * much) };
}
// Where he is in the gesture `t` seconds after the boule left his hand, less than 0 before. His arm comes forward faster and
// faster, up to `pace` at that moment. It always takes as long, from the arm behind him.
export function throwingAt({ at, pace }, t) {
  if (t >= 0) return at + t + (pace - 1) * calms * (1 - Math.exp(-t / calms));
  const u = Math.max(0, 1 - t / swing);
  return t + u * u * ((3 - 2 * u) * at + (pace - 1) * t);
}
// The boule in his hand, `t` seconds after it leaves: less than 0.
export function inHand(spot, { push }, t) {
  const way = t > -slides ? t * (1 + t / slides) ** 2 : 0;
  return { ...spot, ...place((k) => spot[k] + push[k] * way) };
}
// Then in the air, where `spot` is its place for the game. `left`: what is left of its way to the first thing it touches, from 1
// to 0. A steady move added to a fall is still a fall.
export const fromHand = (spot, { gap }, left) => ({ ...spot, ...place((k) => spot[k] + gap[k] * Math.max(0, left)) });
