// The throwing rings of OBTUS, after the real folding and rigid ones. All are 50 cm wide inside, as
// the rules ask: the choice changes nothing to the throws.
// `colors` goes clockwise from the far side: one color for a rigid ring, eight for the hinged
// segments of a folding one. `marks` are the places of the logo, in eighths of a turn. `level`: the
// one that unlocks it, chosen so that every level brings boules, a ring or both.
import { levelAt } from "./collection.mjs";
import { mapOf } from "./maps.mjs";

const [white, blue, crimson, sun, black, brick] =
  ["#f4f3ef", "#1459b8", "#d2222c", "#f5c800", "#1d1d1f", "#b8180f"];
const folding = { fold: true, marks: [0, 4], logo: "old" },
  rigid = { fold: false, marks: [0, 2, 4, 6], logo: "new" };
export const rings = {
  corail: { ...rigid, name: "Corail, rigide", level: 1, colors: ["#ff5630"], ink: white, logo: "old" },
  jaune: { ...rigid, name: "Jaune, rigide", level: 2, colors: ["#fbbf08"], ink: black },
  vert: { ...rigid, name: "Vert, rigide", level: 3, colors: ["#63ba3a"], ink: white },
  rouge: { ...rigid, name: "Rouge, rigide", level: 4, colors: ["#e3261f"], ink: white },
  pliant: { ...folding, name: "Rouge, pliant", level: 5, colors: Array(8).fill(brick), ink: white },
  abeille: {
    ...folding,
    name: "Noir et jaune, pliant",
    level: 7,
    colors: [sun, black, black, black, sun, black, black, black],
    ink: black,
  },
  tricolore: {
    ...folding,
    name: "Tricolore, pliant",
    level: 8,
    colors: [white, crimson, crimson, crimson, white, blue, blue, blue],
    ink: blue,
  },
};
export const inner = 0.25,
  outer = 0.283;
export const isRing = (id) => typeof id === "string" && Object.hasOwn(rings, id);
export const isRingOpen = (id, xp) => isRing(id) && rings[id].level <= levelAt(xp).n;
// The one the player chose, or the ring everyone starts with.
export const ringWith = (id, xp) => (isRingOpen(id, xp) ? id : "corail");
export const ringsAt = (n) => Object.keys(rings).filter((id) => rings[id].level === n);
// A game where nobody brought a ring takes the one of the map.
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
