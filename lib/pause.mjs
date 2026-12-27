// Between two mènes: how long the result stays, and who is ready to go on. Online, the next mène waits for every person
// who is there. `g.keen` holds the seats of those who asked for it, absent until someone does.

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
