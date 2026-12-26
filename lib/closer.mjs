// The closer look: the wheel, or two fingers, enlarge a part of the picture. The camera does not move, so nothing
// shows that the usual view did not have, and nobody ends up in the ground or lost in the scenery.
// A part is { x, y, w }: its left and top edges and its width, as shares of the whole picture. Its height is the same
// share as its width.
import { clamp } from "./physics.mjs";

export const most = 5; // how many times larger at most
export const whole = { x: 0, y: 0, w: 1 };
export const isWhole = (part) => part.w === 1;

// The part once enlarged `times` more around the point `px`, `py` of a screen of `W` by `H`, which keeps under it
// the same spot of the ground, then dragged by `dx`, `dy` points. Almost the whole picture is the whole picture.
export function closer(part, times, px, py, W, H, dx = 0, dy = 0) {
  const w = clamp(part.w / times, 1 / most, 1);
  if (w > 0.97) return whole;
  const edge = (from, at, moved) => clamp(from + at * (part.w - w) - moved * w, 0, 1 - w);
  return { x: edge(part.x, px / W, dx / W), y: edge(part.y, py / H, dy / H), w };
}

// The part on its way to `goal`, `dt` seconds later. The spot under the mouse stays there all along.
export function towards(part, goal, dt) {
  const u = 1 - Math.exp(-14 * dt),
    next = Object.fromEntries(Object.keys(goal).map((k) => [k, part[k] + (goal[k] - part[k]) * u]));
  return Object.keys(goal).every((k) => Math.abs(goal[k] - next[k]) < 0.0008) ? goal : next;
}

// How many times larger one event of the wheel makes the picture. Two fingers on a touchpad arrive as a wheel with
// Ctrl, in much smaller steps.
export function wheelTimes({ deltaY, deltaMode, ctrlKey }) {
  const points = deltaY * (deltaMode === 1 ? 33 : deltaMode === 2 ? 400 : 1);
  return Math.exp(-clamp(points * (ctrlKey && Math.abs(points) < 50 ? 0.01 : 0.002), -0.35, 0.35));
}

// Two fingers on the screen: the point between them, and how far apart they are.
export function gripOf([a, b]) {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, apart: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)) };
}

// A finger that has been placing the marker for this long, in ms, keeps it: a second one is a stray finger, or the palm.
// Before, it was the first of the two fingers.
export const holdsFor = 250;
