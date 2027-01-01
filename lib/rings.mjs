// The throwing rings of OBTUS, after the real folding and rigid ones, and those of its rival MS PASTAGA (`logo: "ms"`). All are 50 cm wide inside, as
// the rules ask: the choice changes nothing to the throws.
// `colors` goes clockwise from the far side: one color for a rigid ring, eight for the hinged
// segments of a folding one. `marks` are the places of the logo, in eighths of a turn. `level`: the
// one that unlocks it, chosen so that every level brings boules, a ring or both.
import { levelAt } from "./collection.mjs";
import { colours } from "./ms-pastaga.mjs";

const [white, blue, crimson, sun, black, brick] =
  ["#f4f3ef", "#1459b8", "#d2222c", "#f5c800", "#1d1d1f", "#b8180f"];
const folding = { fold: true, marks: [0, 4], logo: "old" },
  rigid = { fold: false, marks: [0, 2, 4, 6], logo: "new" };
const cream = "#fff0c9",
  gift = (kind, n, shape = rigid) => ({ ...shape, how: { kind, n }, exclusive: true });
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
  // Won with the contracts of the bar: lib/contracts.mjs.
  zinc: { ...rigid, name: "Le zinc", note: "Découpé dans le comptoir. Le patron cherche encore qui.", how: { kind: "contrats", n: 10 }, colors: ["#c3ccd3"], ink: black },
  ardoise: {
    ...folding,
    name: "L’ardoise",
    note: "Ton compte est écrit dessus. Ne marche pas dedans.",
    how: { kind: "contrats", n: 40 },
    colors: ["#2b3238", "#2b3238", "#2b3238", cream, "#2b3238", "#2b3238", "#2b3238", cream],
    ink: white,
  },
  marine: { ...rigid, logo: "ms", name: "MS Pastaga, rigide", note: "Enfin un rond qui n’est pas OBTUS. Le patron d’OBTUS boude.", how: { kind: "boules", n: 1200 }, colors: [colours.marine], ink: colours.blanc },
  damier: {
    ...folding,
    logo: "ms",
    name: "MS Pastaga, pliant",
    note: "Les blancs commencent. Donc toi, tu attends.",
    how: { kind: "games", n: 165 },
    colors: [colours.blanc, colours.marine, colours.blanc, colours.marine, colours.blanc, colours.marine, colours.blanc, colours.marine],
    ink: colours.marine,
  },
  // Gifts, never for sale: lib/gifts.mjs.
  menthe: { ...gift("defi", 3), name: "Menthe à l’eau", note: "Bien fraîche, avec une paille.", colors: ["#12b886"], ink: white },
  solaire: {
    ...gift("situations", 7, folding),
    name: "Cadran solaire",
    note: "Il indique midi, donc l’heure de l’apéro.",
    colors: ["#ffb300", cream, cream, cream, cream, cream, cream, cream],
    ink: black,
  },
  cible: {
    ...gift("campagne", 8, folding),
    name: "La cible",
    note: "Cette fois, c’est toi qui es dedans.",
    colors: [crimson, white, crimson, white, crimson, white, crimson, white],
    ink: black,
  },
  lavande: { ...gift("cent", 20), name: "Lavande", note: "Éloigne les mites et les mauvais pointeurs.", colors: ["#8e6bd8"], ink: white },
  finaliste: {
    ...gift("finales", 1, folding),
    name: "Finaliste",
    note: "Le sable du Masters est encore collé dessus.",
    colors: ["#e9b032", "#0e2a5c", "#0e2a5c", "#0e2a5c", "#e9b032", "#0e2a5c", "#0e2a5c", "#0e2a5c"],
    ink: "#0e2a5c",
  },
  laurier: {
    ...gift("stars", 200, folding),
    name: "Couronne de laurier",
    note: "César avait la même, en moins adroit.",
    colors: ["#e9b032", "#2f7d3b", "#2f7d3b", "#2f7d3b", "#2f7d3b", "#2f7d3b", "#2f7d3b", "#2f7d3b"],
    ink: white,
  },
};
export const inner = 0.25,
  outer = 0.283;
export const isRing = (id) => typeof id === "string" && Object.hasOwn(rings, id);
export const isRingOpen = (id, xp) => isRing(id) && rings[id].level <= levelAt(xp).n;
// The one the player chose, or the ring everyone starts with.
export const ringWith = (id, xp) => (isRingOpen(id, xp) ? id : "corail");
export const ringsAt = (n) => Object.keys(rings).filter((id) => rings[id].level === n);
// A game where nobody brought a ring takes the first one.
export const ringOf = (id) => (isRing(id) ? id : "corail");
// The ring of a mène belongs to the player who throws the jack. A computer without its own takes the
// one of a teammate, or of anyone.
export function ringOwner(g) {
  const has = (p) => isRing(p?.rond),
    opener = g.players[g.startTurn];
  if ((g.multiCast || g.players.some((p) => p?.cast)) && opener && !opener.bot) return opener;
  return (
    has(opener)
      ? opener
      : (g.players.find((p, i) => has(p) && i % 2 === g.startTurn % 2) ?? g.players.find(has))
  );
}
