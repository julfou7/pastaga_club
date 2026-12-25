import { goalOf } from "./game.mjs";

// Share of the mènes that bring 1, 2, 3... points, for each size of team. Measured on 589 games in 13
// between computers of the same level, 6,876 mènes with a winner.
const brings = {
  1: [0.552, 0.336, 0.112],
  2: [0.518, 0.292, 0.13, 0.048, 0.009, 0.003],
  3: [0.484, 0.282, 0.155, 0.059, 0.018, 0.002],
};
// Both teams start equal, as if each had already won that many mènes. Then the mènes of the game count too.
const equal = 4;

// The chances of each team to win the game, from the score and the mènes already won: never from the boules on the
// ground, so that they say nothing of what to play. They only change between two mènes.
export function chances(g) {
  const goal = goalOf(g.goal),
    shares = brings[g.size] ?? brings[2],
    won = [0, 0];
  for (const { team, n } of g.history ?? []) if (n > 0) won[team]++;
  const p = (won[0] + equal) / (won[0] + won[1] + 2 * equal),
    known = new Map();
  const wins = (a, b) => {
    if (a >= goal) return 1;
    if (b >= goal) return 0;
    const key = a * 100 + b;
    if (!known.has(key)) known.set(key, shares.reduce((sum, share, i) => sum + share * (p * wins(a + i + 1, b) + (1 - p) * wins(a, b + i + 1)), 0));
    return known.get(key);
  };
  const first = wins(...g.score);
  return [first, 1 - first];
}
