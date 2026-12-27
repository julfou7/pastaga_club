// The jacks a player can bring, only for show: same size, same weight, same rolls. Their paints are in lib/boules.js.
// Only colors that are found at a glance on every ground: bare wood melts into the sand, black looks like a pebble.
// The blue and the orange belong to the teams. Documented in docs/GAMEPLAY.md.
import { mapOf, maps } from "./maps.mjs";

// `paint`: from `jacks` in lib/boules.js. Without it, the jack takes the color of the terrain.
export const jackets = {
  "but-terrain": { name: "Celui du terrain", note: "Rouge, ou jaune au Vieux-Port. Il ne fait pas d’histoires." },
  "but-fluo": { name: "Vert fluo", note: "Même après l’apéro, tu le retrouves.", how: { kind: "games", n: 10 }, paint: "fluo" },
  "but-rose": { name: "Rose fluo", note: "Tes boules lui ont assez fait la bise, il en rougit.", how: { kind: "biberons", n: 15 }, paint: "rose" },
};
export const isJacket = (id) => typeof id === "string" && Object.hasOwn(jackets, id);
// The one of a mène belongs to who opens it. A computer has none: it takes the one of a teammate, or of anyone.
export function jacketOf({ players, startTurn }) {
  const person = (p) => p && !p.bot,
    opener = players[startTurn];
  return (
    person(opener)
      ? opener
      : (players.find((p, i) => person(p) && i % 2 === startTurn % 2) ?? players.find(person))
  )?.but;
}
// The paint of the jack in a game: the one brought for this mène (`g.but`), or the one of the terrain.
export const paintOf = (g) => (isJacket(g.but) && jackets[g.but].paint) || maps[mapOf(g.map)].jack || "rouge";
