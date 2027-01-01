import { familyLook, placements } from "./sponsors.mjs";
import { cupLooks } from "./cup-looks.mjs";
import { dressed } from "./tenues.mjs";
import { players } from "./joueurs.mjs";
import { apart, eyesOf, groups, hides, isLook, newLook, usual } from "./perso.mjs";
import { marksFor } from "./marks.mjs";
import { backOf } from "./flocage.mjs";
import { printOf } from "./shirts.mjs";
import { isLaidOut } from "./solo.mjs";
import { isCup } from "./tournoi.mjs";
import { motionOf } from "./gesture-profiles.mjs";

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
    rectangle: {},
    losange: {},
  },
  noses = { droit: {}, long: { nose: 9 }, large: { nose: 1, bridge: 0.45 }, patate: { nose: 7, bridge: 0.6 }, retrousse: {}, aquilin: {}, busque: {}, epate: {}, trompette: {} };
// What comes from lib/traits.js: how much of each feature an option asks for.
const features = {
    tete: { rectangle: { rectangle: 1.25 }, losange: { losange: 0.95 } },
    menton: { fin: { menton_fin: 1.4 }, large: { menton_large: 1.25 }, fendu: { menton_fendu: 1.4 }, galoche: { menton_galoche: 1.4 } },
    nez: { retrousse: { nez_retrousse: 1.3 }, aquilin: { nez_aquilin: 1.4 }, busque: { nez_busque: 1 }, epate: { nez_epate: 1.4 }, trompette: { nez_trompette: 1.3 } },
    yeux: { ronds: { yeux_ronds: 0.5 }, tombants: { yeux_tombants: 1.4 }, plisses: { yeux_plisses: 1 }, brides: { yeux_brides: 1.6 }, enfonces: { yeux_enfonces: 1.4 } },
    sourcils: { fins: { sourcils_epaisseur: -0.45 }, arques: { sourcils_arques: 1.4 }, epais: { sourcils_epaisseur: 0.6 }, mono: { sourcils_joints: 1, sourcils_epaisseur: 0.35 }, broussaille: { sourcils_epaisseur: 0.35 } },
    bouche: { fine: { bouche_fine: 1.4 }, pleine: { bouche_pleine: 1.4 }, large: { bouche_large: 1.3 }, coin: { bouche_coin: 1.4 } },
    oreilles: { petites: { oreilles_petites: 1.2 }, longues: { oreilles_grandes: 1.4 }, grandes: { oreilles_decollees: 1 } },
    humeur: { ronchon: { ronchon: 0.7 }, malin: { malin: 1 }, doute: { doute: 0.75 } },
  },
  // Each end of a setting: a feature, and how much of it at 10.
  ends = {
    machoire: ["machoire_moins", "machoire_plus"], pommettes: ["pommettes_moins", "pommettes_plus"], mentonlong: ["menton_moins", "menton_plus"], bajoues: [null, "bajoues"],
    nezlong: ["nezlong_moins", "nezlong_plus"], nezlarge: [["nezlarge_moins", 0.7], "nezlarge_plus"], nezpointe: ["nezpointe_moins", "nezpointe_plus"],
    oeiltaille: ["oeil_moins", "oeil_plus"], oeilecart: ["oeilecart_moins", "oeilecart_plus"], oeilpente: ["oeilpente_moins", "oeilpente_plus"],
    sourcilhaut: ["sourcil_moins", "sourcil_plus"], sourcilepais: [["sourcils_epaisseur", -0.5], ["sourcils_epaisseur", 0.8]],
    bouchelarge: ["bouchelarge_moins", "bouchelarge_plus"], levres: ["levres_moins", "levres_plus"],
    oreilletaille: ["oreille_moins", "oreille_plus"], oreilleecart: ["ecart_moins", "ecart_plus"], oreillelobe: ["lobe_moins", "lobe_plus"],
  },
  // What the face says at rest, see `calm` in lib/lanceur.js.
  moods = { concentre: { sourire: 0, sourcils: -0.35, plisse: 0.9 }, ronchon: { sourire: 0, sourcils: -0.6, plisse: 0.6 }, malin: { sourire: 0.45, sourcils: 0.1, plisse: 0.9 }, doute: { sourire: 0, sourcils: 0.1, plisse: 0.5 } };
function traitsFor(look) {
  const out = {},
    add = (name, much) => (out[name] = Math.round(((out[name] ?? 0) + much) * 100) / 100);
  for (const group in features) for (const [name, much] of Object.entries(features[group][look[group]] ?? {})) add(name, much);
  for (const id in ends) {
    const one = look[id] && ends[id][look[id] < 0 ? 0 : 1];
    if (one) add(...(Array.isArray(one) ? [one[0], (one[1] * Math.abs(look[id])) / 10] : [one, Math.abs(look[id]) / 10]));
  }
  // A choice and its setting both at their end stop there.
  for (const name in out) out[name] = Math.max(-0.6, Math.min(1.8, out[name]));
  return Object.keys(out).length ? out : null;
}
// The body that the settings add to its build: metres, and always within what a body and its clothes can take.
const frameFor = ({ corpulence = 0, ventre = 0, epaules = 0 }, build) => {
  const total = Math.max(Math.min(-26, build), Math.min(20, build + (corpulence < 0 ? 1.4 : 1.6) * corpulence)),
    // A round build already has some of the belly.
    belly = ventre * 0.01 * (1 - 0.35 * Math.max(0, total / 20));
  return { build: total, ...(belly && { belly }), ...(epaules && { shoulders: epaules * 0.0022 }) };
};
// The skin between the shades of the menu.
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
function skinFor({ teint = 0, soleil = 0 }, colour) {
  if (!teint && !soleil) return colour;
  const to = teint < 0 ? [252, 232, 220] : [48, 27, 18],
    much = (Math.abs(teint) / 10) * (teint < 0 ? 0.5 : 0.4),
    warm = soleil < 0 ? [1.02, 0.94, 0.97] : [1.0, 0.985, 0.84],
    k = Math.abs(soleil) / 10;
  return "#" + hex(colour).map((v, i) => Math.max(0, Math.min(255, Math.round((v + (to[i] - v) * much) * (1 + (warm[i] - 1) * k)))).toString(16).padStart(2, "0")).join("");
}
const irisFor = ({ regard }) => regard === usual.regard ? null : eyesOf(regard);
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
// `name`: what they are called, for who has it printed.
export function figureOf(perso, called = "") {
  const look = apart({ ...usual, ...perso }),
    name = bodyOf(look),
    colour = (group) => groups[group].options[look[group]].color,
    { coupe, barbe, moustache, chapeau, lunettes } = look,
    shape = shapeFor(look, name),
    traits = traitsFor(look),
    iris = irisFor(look),
    marks = marksFor(look),
    mood = moods[look.humeur],
    grown = { petit: 0.965, moyen: 1, grand: 1.03 }[look.taille],
    // The size chosen first, always within the same bounds, then what the setting adds.
    usualTall = Math.max(154, Math.min(188, heights[name] * grown)),
    tenue = Object.fromEntries(["haut", "porthaut", "bas", "bascol", "pieds", "piedscol", "chaussettes", "chausscol", "poignet", "poignetcote", "ceinture", "cou", "boucle", "bouclecote", "bague", ...Object.keys(placements)].map((slot) => [
      slot, hides(slot, look[slot]) ? usual[slot] : look[slot],
    ]));
  // What is printed on the top (lib/flocage.mjs), only what there is.
  for (const slot of ["numero", "role", "ecusson"]) if (look[slot] !== "aucun") tenue[slot] = look[slot];
  if (look.nomdos === "prenom" && called.trim()) tenue.nom = called.trim();
  return {
    name,
    tint: { hair: colour("cheveux"), hat: colour("chapeaucol"), glasses: colour("lunettescol"), bermuda: tenue.bas === "survet" ? "#112542" : colour("bascol"), shoes: colour("piedscol"), peau: skinFor(look, colour("peau")) },
    look: {
      // What is worn on the head is fitted once for each face: see `fitted` in lib/lanceur.js.
      key: `${look.tete} ${look.nez} ${traits ? JSON.stringify(traits) : ""}`,
      tenue,
      height: Math.max(152, Math.min(193, Math.round(usualTall * (1 + 0.004 * (look.stature ?? 0))))),
      ...shape,
      ...frameFor(look, shape.build),
      // How long their legs and arms are, and how they hold themselves: lib/allure.js.
      ...(look.jambes && { legs: 1 + 0.009 * look.jambes }),
      ...(look.bras && { arms: 1 + 0.008 * look.bras }),
      ...(look.posture !== usual.posture && { posture: look.posture }),
      ...(traits && { traits }),
      ...(iris && { iris }),
      ...(marks && { marks }),
      ...(mood && { mood }),
      ...(["broussaille", "encoche", "mono"].includes(look.sourcils) && { brow: look.sourcils }),
      coiffe: { coupe, barbe, moustache, chapeau, lunettes, port: look.port, ...(look.meche !== usual.meche && { meche: look.meche, mechecol: colour("mechecol") }), ...(look.cheveux === "decolore" && { racines: "#4a3322" }), cheveux: colour("cheveux"), poils: colour("poils"), moustachecol: colour("moustachecol") ?? colour("poils"), blancs: (look.blancs ?? 0) / 10, poilsblancs: (look.poilsblancs ?? 0) / 10, chapeaucol: colour("chapeaucol"), lunettescol: colour("lunettescol") },
    },
  };
}
// Kept: whoever draws them expects the same object for the same person, with each picture.
const figures = new Map();
function kept(key, perso, called) {
  if (!figures.has(key)) figures.set(key, figureOf(perso(), called));
  return figures.get(key);
}
// How a character looks, in the game and in « Mon joueur » (lib/mirror.js).
export const figureFor = (perso, called = "") => kept(JSON.stringify(perso) + (perso?.nomdos === "prenom" ? called : ""), () => perso, called);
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
// A child (`kid`, set by the adult when they sit down, lib/kid.mjs) has the only body of a child, made in art/lanceur/enfant.py.
// It comes from the seat and from nothing else: no character of an adult leads to it, whatever a device sends, and it is
// not in `people` nor in the menu. Everyone sees the same one, drawn for the whole game.
const kids = [
  { coupe: "epis", cheveux: "#8a5a34", poils: "#a87a52" },
  { coupe: "queue", cheveux: "#5a3826", poils: "#7a5640" },
  { coupe: "boucles", cheveux: "#241812", poils: "#2f2018", peau: "#80502f" },
  { coupe: "court", cheveux: "#c79a5b", poils: "#b98f5e", chapeau: "casquette", chapeaucol: "#efe6cf" },
].map(({ peau, ...coiffe }, i) => ({
  name: "enfant",
  tint: { hair: coiffe.cheveux, bermuda: "#3f5f86", shoes: "#ffffff", ...(peau && { peau }) },
  look: {
    key: `enfant ${i}`,
    tenue: Object.fromEntries(["haut", "bas", "bascol", "pieds", "poignet", "ceinture", ...Object.keys(placements)].map((slot) => [slot, ["poignet", "ceinture"].includes(slot) ? "aucun" : usual[slot]])),
    height: 132,
    traits: { sourcils_epaisseur: -0.35 },
    iris: ["#5b3720", "#5b3720"],
    mood: { sourire: 0.55, sourcils: 0.6, plisse: 0.35 },
    coiffe,
  },
}));
const kidOf = (g, i) => kids[Math.floor(drawsOf(`${g.id ?? ""} ${i}`)() * kids.length)];
// The six of the usual games: their own head and body, and the clothes they also have in a tournament.
const regulars = Object.fromEntries(["Marius", "Fanny", "Jo le Bar", "Zézette", "Tonton Jo", "Nine"].map((called, i) => [people[i], { key: called, tenue: dressed[called] }]));
const usualMan = { name: "", tint: null, look: null },
  plain = (name, tint = null, look = null) => ({ name, tint, look });
// A person looks like their own character in every game, whatever their seat and whoever is around. Someone who brings none
// (a room opened before, someone else on this device) has one drawn from their name: the same everywhere too.
function personFor(p,g) {
  return withMotion(faceFor(p,g), motionOf(p));
}
// The same with the gestures of whoever has them, still one object for the same person.
const moving = new WeakMap();
function withMotion(figure, motion) {
  if (!motion) return figure;
  if (!moving.has(figure)) moving.set(figure, new Map());
  const made = moving.get(figure);
  if (!made.has(motion)) made.set(motion, { ...figure, look: { ...figure.look, motion } });
  return made.get(motion);
}
function faceFor(p,g) {
  if (isLook(p.perso) && Object.keys(p.perso).length) {
    const look = g.kid || g.players.some(seat=>seat?.kid) ? familyLook(p.perso) : p.perso;
    return figureFor(look, p.name);
  }
  const name = p.name.trim().toLowerCase();
  return kept("@" + name, () => newLook(drawsOf(name), false));
}
// Who holds the seat `i`: { name, tint, look }. The computer in the place of someone gone plays under its own name. On the
// result, that seat keeps the name of whoever left (`gone`), and how they look with it.
function whoIs(g, i) {
  const p = g.players[i];
  if (!p) return plain(people[i], null, regulars[people[i]]);
  if (p.kid || p.gone === "kid") return kidOf(g, i);
  if (!p.bot || p.gone) return personFor(p,g);
  // Dédé, who shows the right throw of a challenge, is none of the computers.
  if (g.cent?.mirror && !i) return usualMan;
  // The fifty players of the tournament share these bodies.
  if (p.cast && !p.standIn && Object.hasOwn(players, p.name)) {
    const { body, tint } = players[p.name];
    return plain(body, tint ?? null, cupLooks[p.name]);
  }
  const one = isCup(g) && players[p.name];
  return one ? plain(one.body, one.tint ?? null, i % 2 ? (cupLooks[p.name] ?? null) : null) : plain(people[i], null, regulars[people[i]]);
}
export const personOf = (g, i) => whoIs(g, i).name;
// What `dress` of lib/lanceur.js needs to know of a seat: who, in which colours, and what is printed on the back.
export const dressOf = (g, i) => ({ ...whoIs(g, i), text: printOf(g.players[i]) });
// The polos to print before they are needed.
export const printsOf = (g) => g.players.flatMap((p, i) => {
  if (!p) return [];
  // " ": a plain back, for the words of lib/flocage.mjs.
  const text = backOf(whoIs(g, i).look?.tenue, printOf(p)) ? " " : printOf(p);
  return text ? [{ team: i % 2, text }] : [];
});
// How each one is dressed, whoever plays now first: their hair and hats are fetched before they are needed.
export const guestsOf = (g) => [...new Set([g.turn, ...g.players.keys()])].filter((i) => g.players[i]).map((i) => whoIs(g, i));
// Everyone a game needs, whoever plays now first. In a challenge, the other side may have nothing to throw.
export const personsOf = (g) =>
  [...new Set([g.turn, ...g.players.keys()].filter((i) => g.players[i] && (!isLaidOut(g) || g.left[i])).map((i) => personOf(g, i)))];
