// The wind on the terrains, and the dust that a boule raises. Only for the eyes: nothing here moves a boule,
// and lib/physics.mjs never reads this file.

// Air of each map. `dust`: its colour, close to the ground but paler. `loose`: how much of it a boule
// raises, from 0 to 1. `every`: seconds between two gusts, on average. `haze`: how thick the dust of a gust is.
// `litter`: what the wind carries along the ground, with its colours and its size (length and width, m).
const leaves = { count: 8, colors: ["#a9742f", "#8b5a27", "#b9943f", "#7f8538"], size: [0.16, 0.14] };
export const airs = {
  // Loose earth laid on the quay, open to the sea wind.
  port: { dust: "#fbead0", loose: 0.8, every: 40, haze: 1 },
  nuit: { dust: "#e9dcc6", loose: 0.8, every: 40, haze: 0.8 },
  // Fine sand, but the plane trees stop most of the wind.
  candou: { dust: "#f7e8cd", loose: 0.9, every: 55, haze: 0.9, litter: leaves },
  // Dry earth, with nothing around to stop the wind.
  vague: { dust: "#f8e4c4", loose: 1, every: 35, haze: 1.25, litter: { count: 10, colors: ["#ecd396", "#dcbd78", "#f5e4b4"], size: [0.24, 0.03] } },
  // Rolled and swept.
  finale: { dust: "#f8eedb", loose: 0.55, every: 55, haze: 0.95, litter: leaves },
  // No wind in a hall: the first gust would come after thirty years.
  masters: { dust: "#f3ead8", loose: 0.6, every: 1e9, haze: 0 },
};
// The zones of a ground (lib/ground.mjs): baked hard, dug up and damp, or under grass.
const zones = { hard: { loose: 0.35 }, soft: { loose: 0.8, dust: "#a98560" }, grass: { loose: 0.15 } };

export const lasts = 7; // a gust, in seconds
const chance = (n, k) => {
  const v = Math.sin(n * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
// The gust at a time in seconds: its number, its age (s) and its force, from 0 to 1. It rises and falls
// gently, and the time between two gusts changes. The same time always gives the same gust.
export function gustAt(time, every) {
  const n = Math.floor(time / every),
    age = time - every * n - chance(n, 1) * (every - lasts);
  if (age <= 0 || age >= lasts) return { n, age: 0, force: 0 };
  return { n, age, force: (0.65 + 0.35 * chance(n, 2)) * Math.sin((Math.PI * age) / lasts) ** 1.5 };
}
// A shot « au fer » that meets the ground before any boule: it digs in at full speed, and raises a plume.
// `s`: the sound of the landing. `style`: gesture of the throw. `sounds`: what this throw has already hit.
export const digs = (s, style, sounds) => s.type === "ground" && s.k !== 3 && style === 2 && !sounds.length;
// What a landing raises: `amount`, 0 to 1, and its colour. `s` is a "ground" sound of `simulate`. `plume`: see `digs`.
// A hard blow between two boules ("hit") shakes the ground under them too. A light one raises nothing.
export function raisedBy(s, map, zone, plume) {
  const air = airs[map],
    { loose = 1, dust = air.dust } = zones[zone] ?? {};
  // Under 1 m/s, the boule is only settling. The jack weighs next to nothing.
  const fall = plume ? 1 : s.type === "hit" ? 0.8 * Math.min(1, Math.max(0, (s.v - 4) / 5)) : Math.min(1, Math.max(0, (s.v - 1) / 6)) ** 0.7;
  return { amount: fall * air.loose * loose * (s.k === 3 ? 0.3 : 1), dust };
}
