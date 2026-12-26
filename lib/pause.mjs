// Between two mènes: what the result tells, and who is ready to go on. Online, the next mène waits for every person
// who is there. `g.keen` holds the seats of those who asked for it, absent until someone does.
import { ranking } from "./game.mjs";

// The result stays at least this long, in ms.
export const leastPause = 3000;
// Once a first player is ready, the others have this long, in ms.
export const patience = 30000;
export const isKeen = (g, i) => !!g.keen?.includes(i);
export function ready(g, i) {
  if (!isKeen(g, i)) g.keen = [...(g.keen ?? []), i];
}
// Seats still to answer. Nobody waits for a computer, nor for a player who is cut off.
export const lateFor = (g, away) => g.players.flatMap((p, i) => (p && !p.bot && !away?.[i] && !isKeen(g, i) ? [i] : []));
// The players whose boules score in this mène, most points first: [{ i, n }]. When the jack is out, the points are the
// boules left to play.
export function scorersOf(g) {
  const { team, n, reason } = g.result,
    counts = g.players.map(() => 0);
  if (n > 0 && reason === "But nul") g.left.forEach((left, i) => i % 2 === team && (counts[i] = left));
  else if (n > 0) for (const { player } of ranking(g).slice(0, n)) counts[player]++;
  return counts.map((n, i) => ({ i, n })).filter((one) => one.n).sort((a, b) => b.n - a.n);
}
