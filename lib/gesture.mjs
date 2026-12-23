// The throwing gesture: pull back, then release. The boule leaves the opposite way.
// Everything here is visible on screen: the arrow shows the exact throw, tremor included.
import { clamp, legalAim, sweetSpot, tuning } from "./physics.mjs";

const { hand } = tuning;
const role = (table, k) => (k === 3 ? 0 : table[k]);
const kind = (style) => (style === 2 ? "shot" : "point");

// Finger travel, in px, for the longest throw. Short screens keep room below the finger.
export const reach = (height) => clamp(height * 0.32, 130, 300);
// Pull (dx, dy) in px, dy > 0 towards the player. Returns { turn, power }, or null when the
// finger is too close to its start: releasing there cancels the throw.
export function pull(dx, dy, height, style = 0) {
  const range = reach(height),
    length = Math.hypot(dx, dy);
  if (dy <= 0 || length < hand.dead) return null;
  return {
    turn: -Math.atan2(dx, dy) * hand.gain[kind(style)],
    power: clamp((length - hand.dead) / (range - hand.dead), 0, 1),
  };
}
// Tremor of the hand after `ms` of holding: smaller in one's role, growing once the arm tires.
export function tremor(k, style, ms) {
  const size = role(hand.tremor[kind(style)], k),
    tired = 1 + clamp((ms - hand.tires) / 3000, 0, 1.5),
    t = ms / 1000;
  return {
    turn: size * tired * (0.7 * Math.sin(5.3 * t) + 0.3 * Math.sin(12.1 * t + 1)),
    length: 2 * size * tired * (0.7 * Math.sin(4.1 * t + 2) + 0.3 * Math.sin(9.7 * t)),
  };
}
// Point aimed at, in metres. A longer pull throws farther, in proportion.
export function target(g, { turn, power }, k, style, ms = 0) {
  const shake = tremor(k, style, ms),
    angle = turn + shake.turn;
  let length = hand.near + power * (hand.far - hand.near);
  if (style === 2) {
    // Nearest boule along the line of the shot, whatever its team: the eye does not choose.
    const seen = (g.balls ?? [])
      .filter((p) => p.k !== 3 && Math.abs(p.x * Math.cos(angle) - p.z * Math.sin(angle)) < 0.2)
      .map((p) => Math.hypot(p.x, p.z) - length)
      .sort((a, b) => Math.abs(a) - Math.abs(b))[0];
    // The pull fades out with the gap, so that the arrow never jumps.
    if (Math.abs(seen) < hand.eye.reach)
      length += seen * hand.eye.hold[k] * Math.min(1, 2 * (1 - Math.abs(seen) / hand.eye.reach));
  }
  length *= 1 + shake.length;
  return legalAim(g, { x: length * Math.sin(angle), z: length * Math.cos(angle) });
}
// The pull that aims at a point: where the keyboard starts from.
export const pullFor = ({ x, z }) => ({
  turn: Math.atan2(x, z),
  power: clamp((Math.hypot(x, z) - hand.near) / (hand.far - hand.near), 0, 1),
});
// Throw sent to the game. The effort matches the distance, so the arrow never lies.
export const release = (aim, k, style) => ({
  x: aim.x,
  z: aim.z,
  style,
  line: 0,
  error: k === 3 ? 0 : sweetSpot(k, style, Math.hypot(aim.x, aim.z)),
});
// Share of the distance covered by the arrow. The rest is up to the player's eye.
export const arrowShare = (k, style) => (k === 3 ? 1 : hand.arrow[kind(style)][k]);
