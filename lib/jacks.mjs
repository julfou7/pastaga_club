// The jacks a player can bring, only for show: same size, same weight, same rolls. How they are painted is in
// lib/jack-skin.js. Documented in docs/GAMEPLAY.md.
// A jack must be found at a glance on every ground. `coat`: its own color, `dull`: the terrains where that color was
// measured harder to see than the one of the terrain, which then takes its place under the same drawing. Without a
// `coat`, it always has the color of the terrain. The plain blue and the plain orange belong to the teams.
// `twin`: the same jack in another color, won with the first one and offered under it in the menu.
import { mapOf, maps } from "./maps.mjs";

const from = (kind, n) => ({ kind, n });
// Colors of the terrains (`jack` in lib/maps.mjs).
export const coats = { rouge: ["#e8330c", "#8f1c06"], jaune: ["#fff000", "#a88a00"] };
export const jackets = {
  "but-terrain": { name: "Le tout pourri", note: "Le chien l’a mâché, la tondeuse l’a fini. Il roule encore.", motif: "pourri" },
  "but-decathlong": { name: "DÉCATHLONG premier prix", note: "Vendu par trois. Tu as déjà perdu les deux autres.", how: from("level", 3), motif: "decathlong", coat: ["#d8ff1a", "#7d9a06"] },
  "but-obtus": { name: "OBTUS réglementaire", note: "Rond, propre, en règle. Rien à voir avec son propriétaire.", how: from("games", 15), motif: "bague", tint: "Jaune", coat: coats.jaune },
  "but-obtus-rouge": { name: "OBTUS réglementaire", note: "Rond, propre, en règle. Rien à voir avec son propriétaire.", twin: "but-obtus", motif: "bague", tint: "Rouge", coat: coats.rouge },
  "but-cochonnou": { name: "COCHONNOU", note: "Le bon point, depuis 13-0. Ne pas trancher.", how: from("games", 30), motif: "cochonnou" },
  "but-oranginette": { name: "ORANGINETTE", note: "Bien secouer avant de lancer. Ton bras le fait déjà.", how: from("level", 5), motif: "oranginette" },
  "but-fanny": { name: "La Fanny", note: "13-0. On ne dira pas dans quel sens.", how: from("taken", 3), motif: "fanny", coat: ["#a62bff", "#4d0b85"] },
  "but-fluo": { name: "Vert fluo", note: "Même après l’apéro, tu le retrouves.", how: from("games", 60), motif: "logo", coat: ["#4dff1f", "#1c8a0c"] },
  "but-epique": { name: "L’ÉPIQUE", note: "Ton point fait la une. Ta mène, les faits divers.", how: from("level", 7), motif: "epique" },
  "but-ricarreau": { name: "RICARREAU", note: "Un volume de tir, cinq volumes de chance.", how: from("carreaux", 15), motif: "ricarreau", grown: true },
  "but-rose": { name: "Rose fluo", note: "Tes boules lui ont assez fait la bise, il en rougit.", how: from("biberons", 20), motif: "logo", coat: ["#ff2a93", "#9c0b52"] },
  "but-tricolore": { name: "Tricolore", note: "La Marseillaise se chante avant la mène, pas pendant.", how: from("wins", 50), motif: "tricolore", coat: ["#f7f6f1", "#9aa0ab"], dull: ["candou", "finale", "masters"] },
  "but-marbre": { name: "Le marbré", note: "Chacun est unique. Ta main tremblait, on a gardé.", how: from("hits", 300), motif: "marbre", coat: ["#ff1f8f", "#7a12e0"] },
  "but-coq": { name: "Le coq", note: "Il chante même quand vous perdez.", how: from("wins", 100), motif: "coq", coat: ["#00c46a", "#046b3a"] },
};
// A jack and its twins, the first one first. Empty when it has a single color.
export const tintsOf = (id) => {
  const first = jackets[id].twin ?? id,
    twins = Object.keys(jackets).filter((other) => jackets[other].twin === first);
  return twins.length ? [first, ...twins] : [];
};
export const isJacket = (id) => typeof id === "string" && Object.hasOwn(jackets, id);
// The one of a mène belongs to who opens it. A computer has none: it takes the one of a teammate, or of anyone.
// Seat of its owner, -1 between computers.
export function bringerOf({ players, startTurn }) {
  const person = (p) => !!p && !p.bot;
  if (person(players[startTurn])) return startTurn;
  const mate = players.findIndex((p, i) => person(p) && i % 2 === startTurn % 2);
  return mate >= 0 ? mate : players.findIndex(person);
}
// `grown`: a drink, even invented, stays out of a game where a child plays.
export function jacketOf({ players, startTurn }) {
  const id = players[bringerOf({ players, startTurn })]?.but;
  return jackets[id]?.grown && players.some((p) => p?.kid) ? undefined : id;
}
// What the jack of a game looks like: the one brought for this mène (`g.but`), and its color on this terrain. `key`
// names its picture in public/boules.
export function faceOf({ map, but }) {
  const id = isJacket(but) ? but : "but-terrain",
    { name, motif, coat, dull = [] } = jackets[id],
    place = mapOf(map),
    own = coat && !dull.includes(place),
    paint = maps[place].jack ?? "rouge",
    [base, deep] = own ? coat : coats[paint];
  return { key: own ? id : `${id}-${paint}`, name, motif, base, deep, own: !!own, red: base === coats.rouge[0] };
}
// Every look it can have, for the pictures and the menu.
export const facesOf = (id) => [...new Map(Object.keys(maps).map((map) => faceOf({ map, but: id })).map((face) => [face.key, face])).values()];
