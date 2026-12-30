import { familyLook, placements } from "./sponsors.mjs";
import { cupLooks } from "./cup-looks.mjs";
import { players } from "./joueurs.mjs";
import { groups, hides, isLook, newLook, usual } from "./perso.mjs";
import { printOf } from "./shirts.mjs";
import { isLaidOut } from "./solo.mjs";
import { isCup } from "./tournoi.mjs";

// Who is who in the ring (lib/lanceur.js). Only for show: nothing here changes a throw. Documented in docs/GAMEPLAY.md.
// The bodies made in art/lanceur, by the names of their files. In the usual games, each computer of lib/game.mjs has the one
// of its seat. "" is the usual man.
export const people = ["marius", "fanny", "jo", "zezette", "tonton", "nine"];
// Their heights, in cm.
const heights = { "": 172, marius: 169, fanny: 168, jo: 181, zezette: 158, tonton: 185, nine: 172 };

// The body closest to a character (lib/perso.mjs).
export function bodyOf(perso) {
  const { base, age, carrure, peau } = { ...usual, ...perso },
    thin = carrure === "sec" || carrure === "mince";
  if (base === "femme") return age === "ancien" || carrure === "gourmand" ? "zezette" : ["p7", "p8", "p9"].includes(peau) ? "nine" : "fanny";
  if (age === "ancien") return thin ? "tonton" : "marius";
  return carrure === "costaud" ? "jo" : carrure === "gourmand" ? "marius" : "";
}
// Their build and their face, as `shapeOf` of lib/cup-shape.js reads them.
const builds = {
    homme: { sec: -26, mince: -12, moyen: 0, costaud: 0, gourmand: 0 },
    femme: { sec: -26, mince: -13, moyen: 0, costaud: 20, gourmand: 0 },
    // The same bodies for several builds: tonton for the first two men, marius for the others, zezette for every woman.
    homme_ancien: { sec: -22, mince: 0, moyen: -22, costaud: -6, gourmand: 16 },
    femme_ancien: { sec: -34, mince: -22, moyen: -10, costaud: 4, gourmand: 20 },
  },
  heads = {
    ovale: {},
    ronde: { width: 10, jaw: 5, cheek: 0.8, chin: -0.5 },
    carree: { width: 3, jaw: 16, chin: 0.2 },
    longue: { width: -10, jaw: -2, cheek: -0.4, chin: 1 },
    coeur: { width: 3, jaw: -15, cheek: 0.9 },
  },
  noses = { droit: {}, long: { nose: 9 }, large: { nose: 1, bridge: 0.45 }, patate: { nose: 7, bridge: 0.6 }, retrousse: {}, aquilin: {} };
function shapeFor({ base, age, carrure, tete, nez }, name) {
  const { width: wide = 0, jaw: square = 0, cheek = 0, chin = 0 } = heads[tete],
    // Faces that are already broad widen half as much: the two would add up to a head out of proportion.
    full = ["marius", "zezette"].includes(name) ? 0.5 : 1,
    width = wide > 0 ? wide * full : wide,
    jaw = square > 0 ? square * full : square,
    { nose = 0, bridge = 0 } = noses[nez];
  return { width, jaw, nose, build: builds[age === "ancien" ? base + "_ancien" : base][carrure], detail: { arch: 0, cheek, chin, bridge, eyes: 0, hem: 0, panel: 0 } };
}
// How someone looks: the only place that turns a character into what lib/lanceur.js draws.
export function figureOf(perso) {
  const look = { ...usual, ...perso },
    name = bodyOf(look),
    colour = (group) => groups[group].options[look[group]].color,
    { coupe, barbe, chapeau, lunettes } = look,
    grown = { petit: 0.965, moyen: 1, grand: 1.03 }[look.taille],
    tenue = Object.fromEntries(["haut", "bas", "bascol", "pieds", "poignet", "ceinture", ...Object.keys(placements)].map((slot) => [
      slot, hides(slot, look[slot]) ? usual[slot] : look[slot],
    ]));
  return {
    name,
    tint: { hair: colour("cheveux"), hat: colour("chapeaucol"), glasses: colour("lunettescol"), bermuda: tenue.bas === "survet" ? "#112542" : colour("bascol"), shoes: colour("piedscol"), peau: colour("peau") },
    look: {
      // What is worn on the head is fitted once for each face: see `fitted` in lib/lanceur.js.
      key: `${look.tete} ${look.nez}`,
      tenue,
      height: Math.max(154, Math.min(188, Math.round(heights[name] * grown))),
      ...shapeFor(look, name),
      coiffe: { coupe, barbe, chapeau, lunettes, cheveux: colour("cheveux"), poils: colour("poils"), chapeaucol: colour("chapeaucol"), lunettescol: colour("lunettescol") },
    },
  };
}
// Kept: whoever draws them expects the same object for the same person, with each picture.
const figures = new Map();
function kept(key, perso) {
  if (!figures.has(key)) figures.set(key, figureOf(perso()));
  return figures.get(key);
}
// How a character looks, in the game and in « Mon joueur » (lib/mirror.js).
export const figureFor = (perso) => kept(JSON.stringify(perso), () => perso);
// A number from 0 to 1 each time, always the same ones for the same name (mulberry32).
function drawsOf(name) {
  let n = [...name].reduce((sum, c) => Math.imul(sum ^ c.codePointAt(0), 16777619), 2166136261);
  return () => {
    n = (n + 0x6d2b79f5) | 0;
    let t = Math.imul(n ^ (n >>> 15), 1 | n);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const usualMan = { name: "", tint: null, look: null },
  plain = (name, tint = null, look = null) => ({ name, tint, look });
// A person looks like their own character in every game, whatever their seat and whoever is around. Someone who brings none
// (a room opened before, someone else on this device) has one drawn from their name: the same everywhere too.
function personFor(p,g) {
  if (isLook(p.perso) && Object.keys(p.perso).length) {
    const look = g.kid || g.players.some(seat=>seat?.kid) ? familyLook(p.perso) : p.perso;
    return figureFor(look);
  }
  const name = p.name.trim().toLowerCase();
  return kept("@" + name, () => newLook(drawsOf(name)));
}
// Who holds the seat `i`: { name, tint, look }. The computer in the place of someone gone plays under its own name. On the
// result, that seat keeps the name of whoever left (`gone`), and how they look with it.
function whoIs(g, i) {
  const p = g.players[i];
  if (!p) return plain(people[i]);
  if (!p.bot || p.gone) return personFor(p,g);
  // Dédé, who shows the right throw of a challenge, is none of the computers.
  if (g.cent?.mirror && !i) return usualMan;
  // The fifty players of the tournament share these bodies.
  const one = isCup(g) && players[p.name];
  return one ? plain(one.body, one.tint ?? null, i % 2 ? (cupLooks[p.name] ?? null) : null) : plain(people[i]);
}
export const personOf = (g, i) => whoIs(g, i).name;
// What `dress` of lib/lanceur.js needs to know of a seat: who, in which colours, and what is printed on the back.
export const dressOf = (g, i) => ({ ...whoIs(g, i), text: printOf(g.players[i]) });
// The polos to print before they are needed.
export const printsOf = (g) => g.players.flatMap((p, i) => (printOf(p) ? [{ team: i % 2, text: printOf(p) }] : []));
// How each one is dressed, whoever plays now first: their hair and hats are fetched before they are needed.
export const guestsOf = (g) => [...new Set([g.turn, ...g.players.keys()])].filter((i) => g.players[i]).map((i) => whoIs(g, i));
// Everyone a game needs, whoever plays now first. In a challenge, the other side may have nothing to throw.
export const personsOf = (g) =>
  [...new Set([g.turn, ...g.players.keys()].filter((i) => g.players[i] && (!isLaidOut(g) || g.left[i])).map((i) => personOf(g, i)))];
