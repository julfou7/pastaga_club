// Holes left in the ground by the boules that fall. They are only seen: they never change a throw.
// The state of the game keeps them, so that everyone sees the same ground, even after a reload.

// Slowest fall that marks the ground, in m/s. Below, the boule is only settling.
const faint = 1.5;
const round = (n) => Math.round(n * 1000) / 1000;

// Holes dug by the impacts of a throw (`sounds` of `simulate`). The jack is too light to dig.
export const holesOf = (sounds, id) =>
  sounds
    .filter((s) => s.type === "ground" && s.k !== 3 && s.v >= faint)
    .map((s) => ({ id, x: round(s.x), z: round(s.z), v: round(s.v), vx: round(s.vx), vz: round(s.vz) }));

// Shape of a hole. `r`: half of its width, in metres. `depth`, 0 to 1: how marked it is.
// `stretch`: length over width. A lobbed boule drops from above and leaves a round print. A shot
// comes in fast and low, and scrapes the ground forwards, along `heading` (rad, from x towards z).
export function holeShape({ v, vx = 0, vz = 0 }) {
  const slant = Math.hypot(vx, vz) / v;
  return {
    r: 0.03 + 0.006 * v,
    depth: 0.75 * Math.min(1, (v / 8) ** 1.2),
    stretch: 1 + Math.min(2.2, 3.2 * Math.max(0, slant - 0.85) ** 2),
    heading: Math.atan2(vz, vx),
  };
}
