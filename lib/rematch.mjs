import { planFor } from "./game.mjs";

// After an online game, everyone says whether they play again, and everyone sees the answers.
// `g.answers` holds, by seat, `true` for a yes, and `false` for someone who left. A game that has not
// received any answer yet has none.
export const answerOf = (g, i) => g.answers?.[i] ?? null;
// How long a refusal stays on screen before the menu, in ms.
export const refusalFor = 5000;
export function answer(g, i, yes) {
  g.answers ??= g.players.map(() => null);
  g.answers[i] = yes;
}
// Seats that the question is for: the people, and those who left once the game was over.
export const asked = (g) => g.players.flatMap((p, i) => (p && (!p.bot || answerOf(g, i) === false) ? [i] : []));
const people = (g) => asked(g).filter((i) => answerOf(g, i) !== false);
// Someone left, and nobody remains to play against: back to the menu.
export const isRefused = (g) => people(g).length < 2 && asked(g).length > people(g).length;
// Seats still to answer, about the return game or a role a teammate proposes for it. Nobody waits for a player who is cut off.
export const waitedFor = (g, away) => people(g).filter((i) => !away?.[i] && (!answerOf(g, i) || planFor(g, i)));
// Two people at least, unless the player had only computers around.
export function isAgreed(g, away) {
  const here = people(g).filter((i) => !away?.[i]);
  return g.phase === "won" && !isRefused(g) && here.length >= Math.min(2, people(g).length) && here.length > 0 && !waitedFor(g, away).length;
}
