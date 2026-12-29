import { cupLooks } from "./cup-looks.mjs";
import { players } from "./joueurs.mjs";
import { printOf } from "./shirts.mjs";
import { isLaidOut } from "./solo.mjs";
import { isCup } from "./tournoi.mjs";

// Who is who in the ring (lib/lanceur.js). Each computer of lib/game.mjs is always the same person, made in art/lanceur: the
// names are those of the files. Only for show: nothing here changes a throw. Documented in docs/GAMEPLAY.md.
export const people = ["marius", "fanny", "jo", "zezette", "tonton", "nine"];
// The one who holds the seat `i`: a name of `people`, or "" for the usual man. He is whoever plays from the first seat. In
// the others, a person looks like the computer whose place they have, since it is not there: nobody has the head of someone
// else of the game, and every device sees the same ones.
export function personOf(g, i) {
  const p = g.players[i];
  if (isCup(g)) return cupBody(g, i);
  // The computer in the place of someone gone plays under its own name. On the result, that seat keeps the name of whoever
  // left (`gone`), and their head with it. Dédé, who shows the right throw of a challenge, is none of the computers.
  return i || (p?.bot && !p.gone && !g.cent?.mirror) ? people[i] : "";
}
// In a tournament, the fifty players of lib/joueurs.mjs share these bodies. The teammate then takes the first one that no
// opponent of the round has.
function cupBody(g, i) {
  if (!i) return "";
  const body = (p) => p?.bot && players[p.name]?.body,
    taken = [1, 3].map((n) => body(g.players[n]));
  return i % 2 ? (taken[(i - 1) / 2] ?? people[i]) : ["jo", "tonton", "marius"].find((name) => !taken.includes(name));
}
// What `dress` of lib/lanceur.js needs to know of a seat: who, in which colours, and what is printed on the back.
export const dressOf = (g, i) => ({
  name: personOf(g, i),
  look: isCup(g) && i % 2 && g.players[i]?.bot ? cupLooks[g.players[i].name] ?? null : null,
  tint: (isCup(g) && g.players[i]?.bot && players[g.players[i].name]?.tint) || null,
  text: printOf(g.players[i]),
});
// The polos to print before they are needed.
export const printsOf = (g) => g.players.flatMap((p, i) => (printOf(p) ? [{ team: i % 2, text: printOf(p) }] : []));
// Everyone a game needs, whoever plays now first. In a challenge, the other side may have nothing to throw.
export const personsOf = (g) =>
  [...new Set([g.turn, ...g.players.keys()].filter((i) => g.players[i] && (!isLaidOut(g) || g.left[i])).map((i) => personOf(g, i)))];
