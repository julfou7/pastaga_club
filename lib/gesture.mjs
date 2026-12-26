// What the player in the ring does while the others watch: which gesture, and where he is in it. Nothing here draws: he is in
// lib/lanceur.js, and the cameras around him in lib/cameras.mjs.
import { isShot } from "./physics.mjs";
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

// The boule goes from the hand to its true path, within this many seconds.
const joined = 0.3;
// Where the boule is seen `t` seconds after it left the hand. `spot`: where the game has it. `gap`: from the place where the
// game throws it to the hand, both at 0.
export function fromHand(spot, gap, t) {
  const k = Math.min(1, Math.max(0, t / joined)),
    left = 1 - k * k * (3 - 2 * k);
  return { ...spot, x: spot.x + gap.x * left, y: spot.y + gap.y * left, z: spot.z + gap.z * left };
}
