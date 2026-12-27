// The throw of the jack. The player pulls back and lets go: the further the pull, the stronger the
// throw. On the keyboard, the strength rises, faster and faster, and comes back. An arrow shows the
// strength, never the place where the jack will land: that is for the player to judge. FIPJP rules 2027, art. 7 and 8:
// one attempt for each team, then the first one places it by hand. See docs/GAMEPLAY.md.
import { bounds, clamp, dist, tuning } from "./physics.mjs";
import { tracing } from "./circle.mjs";
import { isKid } from "./kid.mjs";

const rim = 0.25; // distances are measured from the edge of the circle, in metres
export const range = [6, 10];
export const backstop = 0.5; // to the line at the far end
const heading = 8.25; // the direction is aimed at this distance (z)

// Where the jack is after a share `at` (0 to 1) of its run, from the edge of the circle.
export const runAt = (at) => {
  const { from, to, curve } = tuning.jack;
  return from + (to - from) * at ** curve;
};
// Distance given by a pull of `dx`, `dy` points (y grows downwards) on a screen of this height, or null
// when the jack stays in hand: back near the start, or not pulled backwards.
export function pullAt(dx, dy, height) {
  const { from, to, pull } = tuning.jack,
    rest = pull.rest * height;
  if (dy < rest) return null;
  const share = (Math.hypot(dx, dy) - rest) / (pull.full * height - rest);
  return from + (to - from) * clamp(share, 0, 1);
}
// Strength of a throw of `d` metres, from 0 to 1.
export const powerOf = (d) => clamp((d - tuning.jack.from) / (tuning.jack.to - tuning.jack.from), 0, 1);
// The hand sways, more and more as it forces: what a throw of `d` metres becomes at the time `now`
// (ms), and how far it turns (rad). Slow waves only, so that it looks like a breath and never shivers.
// The arrow shows this very sway, so letting go at the right moment is a skill, not luck.
export function tremble(d, now) {
  const { from, to, shake } = tuning.jack,
    much = powerOf(d) ** 1.5,
    wave = (hertz, phase) => Math.sin((now / 1000) * 2 * Math.PI * hertz + phase);
  return {
    d: clamp(d + shake.force * much * (0.65 * wave(0.7, 0) + 0.35 * wave(1.1, 1)), from, to),
    turn: shake.line * much * (0.65 * wave(0.45, 2) + 0.35 * wave(0.8, 0)),
  };
}
// Where a jack thrown towards `aim` with a strength of `d` metres lands at the time `now`.
export function landing(aim, d, now) {
  const real = tremble(d, now),
    angle = Math.atan2(aim.x, aim.z) + real.turn,
    far = real.d + rim;
  return { x: far * Math.sin(angle), z: far * Math.cos(angle) };
}
// The same direction, `d` metres from the edge of the circle.
export function spotAt(aim, d) {
  const share = (d + rim) / dist(aim);
  return { x: aim.x * share, z: aim.z * share };
}
// Keeps the direction of a spot, within the terrain at the usual distance.
export function headTo(g, { x, z }) {
  const b = bounds(g.origin);
  return { x: clamp((x * heading) / Math.max(1, z), b.left + 0.09, b.right - 0.09), z: heading };
}
// A throw may miss, so it is only kept within what the gesture can do.
export function thrownAt({ x, z }) {
  const spot = { x: clamp(x, -4, 4), z: clamp(z, 1.3, 15) };
  return spotAt(spot, clamp(dist(spot) - rim, tuning.jack.from, tuning.jack.to));
}
// Throws already missed in this mène. Absent from a game started before the rule existed.
export const missesOf = (g) => g.misses ?? 0;
// Both teams missed: the first one places the jack by hand. A child always does, so that it never misses.
export const placing = (g) => g.phase === "jack" && (missesOf(g) > 1 || isKid(g));
export const throwing = (g) => g.phase === "jack" && !placing(g) && !tracing(g);

// How visible the marks of the zone are, from 1 to 0, once the player has had them in sight for `ms`: a look at the
// distances, then the eye does the rest.
export const marksAt = (ms) => clamp(1 - (ms - tuning.jack.marks.stay) / tuning.jack.marks.fade, 0, 1);

// Why a jack that stopped at `spot` is not valid, or null. No spot: it left the terrain.
export function faultOf(g, spot) {
  if (!spot) return "sorti";
  const d = dist(spot) - rim;
  if (d < range[0]) return "court";
  if (d > range[1]) return "long";
  return spot.z > bounds(g.origin).far - backstop ? "fond" : null;
}
export const faults = {
  court: ["Trop court !", "Il faut au moins 6 m."],
  long: ["Trop long !", "Il faut 10 m au plus."],
  fond: ["Trop au fond !", "Il faut 50 cm avant la ligne."],
  sorti: ["Bouchon sorti !", "Il a quitté le terrain."],
};
