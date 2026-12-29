// The maps, in the order of the menu. The scenery of each one is in lib/court.js (`sites`).
// `surface` is the ground, for the sounds: see `grounds` in lib/sound.mjs.
// `ground`, optional: how it plays, only where it differs from `tuning.ground` (lib/physics.mjs). A map
// without it plays on the reference ground, like the daily challenge and precision shooting on any map.
// `first`, only where `ground` has changed since: the ground that « Les 100 défis » were tuned on, and keep.
// `jack`, optional: paint of the jack, from `jacks` in lib/boules.js. Red without it.
// `boards`: how far the inner face of the boards around the terrain is from the lines, in metres, measured on
// the meshes of the scenery: tests/planches.test.mjs checks it. A side made of several boards is a list of
// [z where the board ends, distance]. `near` is behind the first circle.
// `televised`: filmed as on television, with the crowd of a final. See docs/MISE-EN-SCENE.md.
// Loose earth laid on the quay: bumps, and stones, most of them in patches to read before rolling.
import { isLaidOut } from "./solo.mjs";
const quay = { slope: 0.06, stones: 220, size: [0.007, 0.021], gravel: 0.03, heaps: { count: 7, reach: 0.5, share: 0.8 } };
const quayBoards = { left: 0.598, right: 0.598, near: 1.128, far: 1.047 };
// Nobody ever made this ground: it leans, it is full of stones, baked hard here and dug up there.
const waste = {
  lean: [0.04, 0], stones: 400, size: [0.01, 0.025], stone: 1, gravel: 0.03,
  zones: {
    hard: { count: 3, reach: [0.75, 1.15], speed: 1.6, spring: 2.2 },
    soft: { count: 3, reach: [0.6, 0.95], speed: 0.6, sink: 0.5 },
    grass: { count: 5, reach: [0.16, 0.24], speed: 0.4, sink: 0.3 },
  },
};
export const maps = {
  port: {
    name: "Le Vieux-Port", note: "La grande finale, au soleil du soir", surface: "gravier", televised: true, ground: quay, boards: quayBoards, jack: "jaune",
  },
  // The same place and the same ground, two hours later. `day`: the menu shows both as one place, with a choice.
  nuit: {
    day: "port",
    name: "Le Vieux-Port, la\u00a0nuit", note: "La grande finale, sous les projecteurs", surface: "gravier", televised: true, ground: quay, boards: quayBoards, jack: "jaune",
  },
  candou: {
    name: "Parc du Candou", note: "Le concours, sous les platanes", surface: "stabilise", boards: { left: 0.595, right: 0.595, near: 1.025, far: 1.035 },
    // Fine sand, packed by a century of contests: it runs far without bouncing, with a few waves left by the roots.
    ground: { speed: 1.3, slope: 0.03, stones: 100, gravel: 0.015 },
    first: { speed: 1.2, slope: 0.03, stones: 100, gravel: 0.015 },
  },
  vague: {
    name: "Le terrain vague", note: "Derrière le lotissement, chacun sa chance", surface: "gravier",
    // Sleepers, boards and kerbs, whatever was lying about: some stand closer than others.
    boards: {
      left: [[3.95, 0.565], [7.37, 0.654], [12.37, 0.56], [99, 0.662]],
      right: [[2.17, 0.65], [4.75, 0.562], [99, 0.655]],
      near: 1.155, far: 1.08,
    },
    // The works dug a hole on one side and left: to play in or to keep away from.
    ground: { ...waste, pit: { x: -0.75, z: 9.5, r: 0.65, drop: 0.09 } },
    first: waste,
  },
  // Once a televised final called « La finale »: games and habits already saved keep that key.
  finale: {
    name: "La Ciotat", note: "Le berceau de la pétanque, sous les platanes", surface: "stabilise", boards: { left: 0.545, right: 0.545, near: 1.105, far: 1.106 },
    // Kept up by the regulars of the place: flat, swept, and rolled so hard that a boule bounces on it. It rolls no further than elsewhere.
    ground: { speed: 1, bounce: 1.75, slope: 0.015, stones: 80, gravel: 0.01 },
    first: { speed: 1.15, bounce: 1.6, slope: 0.015, stones: 80, gravel: 0.01 },
  },
  // Indoors, on a thick bed of crushed gravel laid for the event: it swallows the bounce and slows a boule at once.
  // `indoor`: always the same light, so the menu offers neither day nor night.
  // `intro`: how long the players come in while the hall is dark, in ms.
  masters: { indoor: true, intro: 4800, name: "Pastaga Masters", note: "En salle, sous les projecteurs", surface: "salle", televised: true, ground: { speed: 0.75, bounce: 0.7, slope: 0.015, stones: 40, gravel: 0.03 }, first: {}, boards: { left: 0.71, right: 0.71, near: 1.21, far: 1.21 } },
};
// The time a computer leaves for that entrance before the very first throw of a game, in ms.
export const entranceOf = (g) => (g.round === 1 && !g.last && !g.tir && !isLaidOut(g) && maps[g.map]?.intro) || 0;
export const mapOf = (id) => (Object.hasOwn(maps, id ?? "") ? id : "port");
// The places of the menu, each one once. Some can also be played at night, on a map of their own.
export const places = Object.keys(maps).filter((id) => !maps[id].day);
export const placeOf = (id) => maps[id]?.day ?? id;
export const nightOf = (id) => Object.keys(maps).find((night) => maps[night].day === placeOf(id));
// Choice of the menu that is not a map: one of them is drawn when the game starts.
export const anyMap = "hasard";
const placesBut = (list, out) => list.filter((place) => !out.some((map) => placeOf(map) === place));
export const mapChoiceOf = (id) => (id === anyMap ? id : mapOf(id));
// `out`: maps whose place is left out, such as the one just played.
export const drawMap = (id, random = Math.random, ...out) => {
  if (id !== anyMap) return mapOf(id);
  const open = placesBut(places, out);
  // Every place has the same chance. One with a night draws its moment too, with what is left of the number.
  const at = random() * open.length,
    place = open[Math.floor(at)];
  return (at % 1 >= 0.5 && nightOf(place)) || place;
};
// « Au hasard », once the map is known: the pictures that go by, `map` last. Never the same place twice in a row.
// `from`: the places it was drawn from.
export function reel(map, length = 16, from = places) {
  const others = from.filter((id) => id !== placeOf(map)),
    round = [...others, placeOf(map)],
    strip = Array.from({ length }, (_, i) => round[(i + round.length * length - length) % round.length]);
  return [...strip.slice(0, -1), map];
}
// How long the reel turns, then shows the map, and the longest wait for its scenery, in ms.
export const spin = { turn: 2600, rest: 900, longest: 7000 };
export const mapName = (id) => (id === anyMap ? "Terrain au hasard" : maps[mapOf(id)].name);
