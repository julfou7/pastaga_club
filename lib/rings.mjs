// The throwing rings of OBTUS, after the real folding and rigid ones. All are 50 cm wide inside, as
// the rules ask: the choice changes nothing to the throws.
// `colors` goes clockwise from the far side: one color for a rigid ring, eight for the hinged
// segments of a folding one. `marks` are the places of the logo, in eighths of a turn.
import { mapOf } from "./maps.mjs";

const [white, blue, crimson, sun, black, brick] =
  ["#f4f3ef", "#1459b8", "#d2222c", "#f5c800", "#1d1d1f", "#b8180f"];
const folding = { fold: true, marks: [0, 4], logo: "old" },
  rigid = { fold: false, marks: [0, 2, 4, 6], logo: "new" };
export const rings = {
  tricolore: {
    ...folding,
    name: "Tricolore, pliant",
    colors: [white, crimson, crimson, crimson, white, blue, blue, blue],
    ink: blue,
  },
  abeille: {
    ...folding,
    name: "Noir et jaune, pliant",
    colors: [sun, black, black, black, sun, black, black, black],
    ink: black,
  },
  pliant: { ...folding, name: "Rouge, pliant", colors: Array(8).fill(brick), ink: white },
  corail: { ...rigid, name: "Corail, rigide", colors: ["#ff5630"], ink: white, logo: "old" },
  jaune: { ...rigid, name: "Jaune, rigide", colors: ["#fbbf08"], ink: black },
  rouge: { ...rigid, name: "Rouge, rigide", colors: ["#e3261f"], ink: white },
  vert: { ...rigid, name: "Vert, rigide", colors: ["#63ba3a"], ink: white },
};
export const inner = 0.25,
  outer = 0.283;
export const isRing = (id) => typeof id === "string" && Object.hasOwn(rings, id);
// Without a choice, each map keeps its own ring.
export const ringOf = (id, map) => (isRing(id) ? id : mapOf(map) === "finale" ? "jaune" : "corail");
// The ring of a mène belongs to the player who throws the jack. A computer has none: it takes the
// one of a teammate, or of anyone.
export function ringFor(g) {
  const has = (p) => isRing(p?.rond),
    opener = g.players[g.startTurn];
  return (
    has(opener)
      ? opener
      : (g.players.find((p, i) => has(p) && i % 2 === g.startTurn % 2) ?? g.players.find(has))
  )?.rond;
}
