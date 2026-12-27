// Who is who in the ring (lib/lanceur.js). Each computer of lib/game.mjs is always the same person, made in art/lanceur: the
// names are those of the files. Only for show: nothing here changes a throw. Documented in docs/GAMEPLAY.md.
export const people = ["marius", "fanny", "jo", "zezette", "tonton", "nine"];
// The one who holds the seat `i`: a name of `people`, or "" for the usual man. He is whoever plays from the first seat. In
// the others, a person looks like the computer whose place they have, since it is not there: nobody has the head of someone
// else of the game, and every device sees the same ones.
export function personOf(g, i) {
  const p = g.players[i];
  // The computer in the place of someone gone plays under its own name. On the result, that seat keeps the name of whoever
  // left (`gone`), and their head with it.
  return i || (p?.bot && !p.gone) ? people[i] : "";
}
// Everyone a game needs, whoever plays now first.
export const personsOf = (g) => [...new Set([g.turn, ...g.players.keys()].filter((i) => g.players[i]).map((i) => personOf(g, i)))];
