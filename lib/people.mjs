import { cupLooks } from "./cup-looks.mjs";
import { players } from "./joueurs.mjs";
import { groups, isLook, newLook, usual } from "./perso.mjs";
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
// How someone looks: the only place that turns a character into what lib/lanceur.js draws.
function figureOf(perso) {
  const look = { ...usual, ...perso },
    name = bodyOf(look),
    colour = (group) => groups[group].options[look[group]].color,
    { coupe, barbe, chapeau, lunettes } = look,
    grown = { petit: 0.965, moyen: 1, grand: 1.03 }[look.taille];
  return {
    name,
    tint: { hair: colour("cheveux"), hat: colour("chapeaucol"), glasses: colour("lunettescol"), bermuda: colour("bascol"), shoes: colour("piedscol"), peau: colour("peau") },
    look: {
      height: Math.max(154, Math.min(188, Math.round(heights[name] * grown))),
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
// How a character looks, in the game and in « Mon perso » (lib/mirror.js).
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
function personFor(p) {
  if (isLook(p.perso) && Object.keys(p.perso).length) return figureFor(p.perso);
  const name = p.name.trim().toLowerCase();
  return kept("@" + name, () => newLook(drawsOf(name)));
}
// Who holds the seat `i`: { name, tint, look }. The computer in the place of someone gone plays under its own name. On the
// result, that seat keeps the name of whoever left (`gone`), and how they look with it.
function whoIs(g, i) {
  const p = g.players[i];
  if (!p) return plain(people[i]);
  if (!p.bot || p.gone) return personFor(p);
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
