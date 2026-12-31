// The workshop of the boules: what a boule is made of and what is cut into it, in five places. Only for show: nothing
// here changes a throw. What each one looks like: lib/gravure.js. Documented in docs/GAMEPLAY.md.
// The matter is a series of lib/collection.mjs, the rest is `work`:
//   { stries, poincon, nom, texte, repere, creux, mention, usure, chiffon }, every part optional
// From a device to a game goes the same thing with `parties` in place of `usure` and `chiffon`: see `partiesOf`.
// The first of each list is what a boule has before anything is asked for. `how`: what earns it, as in lib/skins.mjs.

import { series } from "./collection.mjs";

const from = (kind, n) => ({ kind, n });
export const stries = {
  lisse: { name: "D’origine", note: "Comme elle est sortie de l’usine. Ou presque." },
  anneau: { name: "Un anneau fin", note: "Sobre. Comme toi avant midi." },
  double: { name: "Double sillon", note: "Un pour la prise, un pour la frime." },
  meridiens: { name: "Quartiers d’orange", note: "Douze quartiers. Se mange entre deux mènes." },
  fer: { name: "Au fer", note: "Des croix partout, pour qui tire sans toucher terre.", how: from("fers", 5) },
  vagues: { name: "Vagues", note: "La mer est à trois rues. Elle, elle y est déjà.", how: from("defi", 10) },
  croix: { name: "Croix, quatre faces", note: "Quatre faces, et toujours la mauvaise.", how: from("contrats", 32) },
  chevrons: { name: "Chevrons", note: "Sergent-chef du boulodrome.", how: from("campagne", 7) },
  quadrillage: { name: "Quadrillage serré", note: "Accroche au gravier comme papé à son tour de jeu.", how: from("hits", 250) },
  spirale: { name: "Spirale", note: "La regarder tourner donne déjà le tournis à l’adversaire.", how: from("cent", 30) },
};
export const poincons = {
  trait: { name: "D’origine", note: "La marque, et rien d’autre à prouver." },
  filet: { name: "Double filet", note: "La même, en costume." },
  soleil: { name: "Soleil", note: "Il brille même quand tu joues.", how: from("defi", 18) },
  cigale: { name: "Cigale", note: "Elle a chanté tout l’été. Elle pointe depuis.", how: from("candou", 20) },
  rose: { name: "Rose des vents", note: "Tu as gagné partout. Le mistral aussi.", how: from("partout", 3) },
  blason: { name: "Blason frappé", note: "Noblesse de gravier, depuis hier.", how: from("wins", 115) },
  epique: { name: "L’ÉPIQUE", note: "Le journal en parlera. Page 14.", how: from("contrats", 235) },
};
// `most`: letters that fit.
export const noms = {
  aucun: { name: "Sans nom", note: "Ni vue ni connue, surtout si elle est courte." },
  initiales: { name: "Trois initiales", note: "Pour la retrouver au fond du coffre.", most: 3 },
  droit: { name: "Capitales droites", note: "Huit lettres, bien droites. Elles, au moins.", most: 8, how: from("wins", 1) },
  arc: { name: "En arc, avec le poids", note: "Façon usine. Le poids est celui de la boule, pas le tien.", most: 8, how: from("poids", 25) },
  complet: { name: "Nom entier et poids", note: "Gravé pour de bon. Plus moyen de dire que c’était la boule d’un autre.", most: 16, how: from("wins", 50) },
};
export const reperes = {
  aucun: { name: "Sans repère", note: "Trois boules pareilles. Bonne chance." },
  points: { name: "Points", note: "Un, deux, trois. Jusque-là, ça va." },
  traits: { name: "Traits", note: "Comme sur l’ardoise du bar." },
  romains: { name: "Chiffres romains", note: "Jules César pointait déjà court." },
  losanges: { name: "Losanges", note: "Pour qui a tout son temps.", how: from("defi", 12) },
};
// The hollow of the letters. No blue nor orange: those are the teams.
export const creux = {
  nu: { name: "Métal nu", dot: "#8b8f95" },
  noir: { name: "Noirci", ink: "#08080a" },
  or: { name: "Doré", ink: "#ffcb45", how: from("exploits", 3) },
};
// The places of the workshop beside the matter, in the order they are chosen in. The ids of lib/skins.mjs: « stries-croix ».
export const places = { stries, poincon: poincons, nom: noms, creux, repere: reperes };
export const usualOf = (slot) => Object.keys(places[slot])[0];
const known = (slot, key) => typeof key === "string" && Object.hasOwn(places[slot], key);
// What a player may have written on a boule: the letters of a nickname (lib/friends.mjs), one at least.
export const lettersOf = (text, most = 16) => {
  if (typeof text !== "string") return "";
  const clean = text.normalize("NFC").replace(/[^\p{Script=Latin}\d '’_.-]/gu, "").replace(/\s+/g, " ").trimStart().slice(0, most);
  return /[\p{Script=Latin}\d]/u.test(clean) ? clean : "";
};
// Only what is known of a `work`, from a device: null when nothing is engraved and nothing is worn.
export function workFrom(raw) {
  if (!raw || typeof raw !== "object") return null;
  const parties = partiesFrom(raw.parties),
    cut = cutFrom(raw);
  return parties ? { ...cut, parties } : cut;
}
function cutFrom(raw) {
  const work = Object.fromEntries(Object.keys(places).filter((slot) => known(slot, raw[slot]) && raw[slot] !== usualOf(slot)).map((slot) => [slot, raw[slot]]));
  // The hollow alone still shows in the maker's stamp.
  if (!Object.keys(work).length) return null;
  const text = work.nom && lettersOf(raw.texte, noms[work.nom].most).trim();
  return text ? { ...work, texte: text } : work;
}
// What the player chose in the workshop, as kept on the device: { stries, poincon, nom, creux, repere, initiales, surnom }.
// `owns(slot, key)`: what is not theirs is left out. Without letters of their own, their nickname is engraved.
export function workOf(choice, owns = () => true) {
  const raw = choice && typeof choice === "object" ? choice : {},
    mine = Object.fromEntries(Object.keys(places).filter((slot) => known(slot, raw[slot]) && owns(slot, raw[slot])).map((slot) => [slot, raw[slot]]));
  return workFrom({ ...mine, texte: mine.nom === "initiales" ? raw.initiales : raw.surnom });
}
// A triplette is a matter and a weight, « fume-1 ». The device keeps for each one the games finished with it, and how
// many there were when it was last wiped: { "fume-1": [games, wiped] }. Both only grow: the highest wins.
const most = 9999;
const whole = (n, top) => (Number.isInteger(n) && n > 0 ? Math.min(n, top) : 0);
export function setsOf(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  return Object.fromEntries(
    Object.entries(raw).flatMap(([id, pair]) => {
      const [, set, kit] = /^([a-z]{1,20})-([012])$/.exec(id) ?? [],
        games = Array.isArray(pair) ? whole(pair[0], most) : 0;
      return kit && Object.hasOwn(series, set) && games ? [[id, [games, whole(pair[1], games)]]] : [];
    }),
  );
}
export function joinSets(a, b) {
  const one = setsOf(a),
    two = setsOf(b);
  return Object.fromEntries([...new Set([...Object.keys(one), ...Object.keys(two)])].map((id) => [id, [0, 1].map((i) => Math.max(one[id]?.[i] ?? 0, two[id]?.[i] ?? 0))]));
}
// Does `a` know of a game or of a wipe that `b` does not?
export function isUsedMore(a, b) {
  const known = setsOf(b);
  return Object.entries(setsOf(a)).some(([id, pair]) => pair.some((n, i) => n > (known[id]?.[i] ?? 0)));
}
export const withSetGame = (sets, set, kit) => {
  const id = `${set}-${kit}`,
    [games, wiped] = setsOf(sets)[id] ?? [0, 0];
  return setsOf({ ...setsOf(sets), [id]: [games + 1, wiped] });
};
export const wiped = (sets, set, kit) => {
  const now = setsOf(sets),
    id = `${set}-${kit}`;
  return now[id] ? { ...now, [id]: [now[id][0], now[id][0]] } : now;
};
// How worn a set is, from the games played with it: 0 new, 1 at its most, where a name can still be read.
const old = 150;
export const wearOf = (games) => Math.min(1, Math.max(0, games) / old) ** 0.6;
export const ages = [[0, "Sortie d’usine"], [8, "Bien en main"], [40, "Elle a du vécu"], [old, "Boule de légende"]];
export const ageOf = (games) => ages.findLast(([from]) => games >= from)[1];
// Along the gauge, where each age takes the same room.
export function gaugeOf(games) {
  const at = ages.findLastIndex(([from]) => games >= from);
  return at === ages.length - 1 ? 1 : (at + (games - ages[at][0]) / (ages[at + 1][0] - ages[at][0])) / (ages.length - 1);
}
// Games before the shine of a wipe is gone.
export const shine = 10;
// What the others need to draw the set, for its three weights since the role may change until the game starts:
// [games, games since the last wipe], no further than what shows.
export function partiesOf(sets, set) {
  const now = setsOf(sets);
  return partiesFrom([0, 1, 2].map((kit) => {
    const [games, last] = now[`${set}-${kit}`] ?? [0, 0];
    return [Math.min(games, old), Math.min(games - last, shine)];
  }));
}
function partiesFrom(raw) {
  if (!Array.isArray(raw) || raw.length !== 3) return null;
  const list = raw.map((pair) => (Array.isArray(pair) ? [whole(pair[0], old), whole(pair[1], shine)] : [0, 0]));
  return list.some(([games]) => games) ? list : null;
}
// The boule to draw, for one weight: undefined when it is as it left the factory.
export function drawnFor(work, kit) {
  if (!work) return undefined;
  const { parties, ...cut } = work,
    [games, since] = parties?.[kit] ?? [0, 0];
  if (games) Object.assign(cut, { usure: Math.round(100 * wearOf(games)) / 100, chiffon: Math.round(100 - (100 * since) / shine) / 100 });
  return Object.keys(cut).length ? cut : undefined;
}
// Is there something to cut, or is it the boule of the factory, only worn?
export const isEngraved = (work) => !!work && Object.keys(places).some((slot) => work[slot] && work[slot] !== usualOf(slot));
