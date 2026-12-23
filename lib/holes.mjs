// Holes left in the ground by the boules that fall. They are only seen: they never change a throw.
// The state of the game keeps them, so that everyone sees the same ground, even after a reload.

// Slowest fall that marks the ground, in m/s. Below, the boule is only settling.
const faint = 1.5;
const round = (n) => Math.round(n * 1000) / 1000;

// Holes dug by the impacts of a throw (`sounds` of `simulate`). The jack is too light to dig.
export const holesOf = (sounds, id) =>
  sounds
    .filter((s) => s.type === "ground" && s.k !== 3 && s.v >= faint)
    .map((s) => ({ id, x: round(s.x), z: round(s.z), v: round(s.v) }));

// Size (m, up to the rim) and depth (0 to 1) of a hole, from the speed of the fall.
export const holeShape = (v) => ({
  r: 0.03 + 0.006 * v,
  depth: Math.min(1, (v / 8) ** 1.5),
});
