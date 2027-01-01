// Levels of a player and series of boules they unlock. Everything here is only for show: no level
// and no series changes a throw. Documented in docs/GAMEPLAY.md.
import { levelIn, standingOf } from "./tir.mjs";
import { isLast, outcomeOf } from "./cent.mjs";

// Experience needed for each level, from the first. A normal game brings about 45 (measured with
// computers in every seat): 5 games for level 2, then more and more, 260 in all for the last one.
export const levels = [
  ["Fanny", 0],
  ["Biberon", 220],
  ["Bouliste du dimanche", 600],
  ["Licencié", 1150],
  ["Terreur du gravier", 1950],
  ["As du palet", 3150],
  ["Roi du carreau", 5000],
  ["Maître du Vieux-Port", 7700],
  ["Légende de la pétanque", 11700],
].map(([name, from], i) => ({ n: i + 1, name, from }));
export const mostXp = 1e6; // beyond it, a number sent by a device makes no sense
export const xpOf = (n) => (Number.isInteger(n) && n > 0 ? Math.min(n, mostXp) : 0);
export const levelAt = (xp) => levels.findLast((l) => xp >= l.from) ?? levels[0];
// Beside a name: the number first, since the name of a level alone reads like a nickname (« Fanny »)
// and the end of a long line is cut on a phone. Null without a known level.
export const levelTag = (n) => (levels[n - 1] ? `Niv.\u00a0${n} · ${levels[n - 1].name}` : null);
// Level, next one (null at the top) and share of the way to it.
export function progress(xp) {
  const level = levelAt(xp),
    next = levels[level.n] ?? null;
  return { level, next, share: next ? (xp - level.from) / (next.from - level.from) : 1 };
}

// Series, from the first to the rarest. `maker`: logo engraved on the boule. `named`: engraved with
// the nickname of its owner. `house`: another maker than OBTUS, whose stamp takes the place of its own.
export const series = {
  plage: {
    name: "Boules de plage",
    level: 1,
    finish: "Plastique brillant, rempli d’eau",
    note: "Elles flottent. C’est leur seule qualité.",
  },
  tonton: {
    name: "Le coffre de tonton",
    level: 2,
    finish: "Acier chromé",
    note: "Rangées depuis 1998 entre la glacière et la roue de secours.",
  },
  pape: {
    name: "Les vieilles du papé",
    level: 3,
    finish: "Acier rouillé, ancien logo",
    note: "Elles ont connu trois guerres de clocher et un seul chiffon.",
    maker: "old",
  },
  inox: {
    name: "OBTUS Match Hic",
    level: 4,
    finish: "Inox satiné",
    note: "La boule du licencié. Attention, elle attire les conseils.",
    maker: "now",
    model: "MATCH HIC",
  },
  noire: {
    name: "OBTUS Match++",
    level: 6,
    finish: "Carbone noir satiné",
    note: "Le noir s’use au tir. Celui du regard, jamais.",
    maker: "now",
    model: "MATCH++",
    named: true,
  },
  bronze: {
    name: "OBTUS APX",
    level: 7,
    finish: "Inox or satiné",
    note: "Le prix d’un mois de pastis. Ça se respecte.",
    maker: "now",
    model: "APX",
    named: true,
  },
  or: {
    name: "OBTUS Bonne Mère",
    level: 9,
    finish: "Or poli",
    note: "Bénies face au port. Interdit de les poser par terre.",
    maker: "now",
    model: "BONNE MÈRE",
    named: true,
  },
  // Won another way than with a level: `how`, as in lib/skins.mjs. Drawn in lib/boule-matters.js.
  brosse: { name: "Brossées au tour", finish: "Inox brossé", note: "Brossées à la main. Celle du voisin.", how: { kind: "games", n: 80 }, model: "BROSSÉE" },
  mat: { name: "La nuit noire", finish: "Carbone noir mat", note: "On ne la voit pas arriver. Lui non plus.", how: { kind: "hits", n: 700 }, model: "NUIT" },
  cloutee: { name: "Les cloutées", finish: "Bois et clous de laiton", note: "Du bois et des clous, comme avant l’acier. Le papé en a les larmes aux yeux.", how: { kind: "cent", n: 100 }, exclusive: true, model: "1904" },
  brut: { name: "Sortie de forge", finish: "Acier gris brut", note: "Pas finie. Comme la terrasse de ton beau-frère.", model: "BRUT" },
  fume: { name: "Le bronze fumé", finish: "Bronze passé à la flamme", note: "Fumé au bois de vigne. Ne se mange pas.", how: { kind: "xp", n: 7600 }, model: "FUMÉ" },
  miroir: { name: "Le miroir des Masters", finish: "Chrome miroir", note: "Tu te verras perdre de très près.", how: { kind: "titres", n: 3 }, model: "MASTERS" },
  verre: { name: "Le verre fumé", finish: "Verre soufflé, fumé", note: "Interdit de tirer. Enfin, tu fais ce que tu veux.", how: { kind: "defi", n: 45 }, model: "SOUFFLÉ" },
  meteorite: { name: "Tombée du ciel", finish: "Fer de météorite", note: "Quatre milliards d’années de voyage pour finir trop courte.", how: { kind: "stars", n: 150 }, model: "MÉTÉORITE" },
  nacre: { name: "La nacre", finish: "Nacre polie", note: "Il en a fallu, des moules-frites.", how: { kind: "campagne", n: 22 }, model: "NACRE" },
  berlingot: { name: "Le berlingot", finish: "Sucre cuit de Carpentras", note: "Ne pas lécher avant la fin de la mène.", how: { kind: "contrats", n: 150 }, model: "BERLINGOT" },
  olivier: { name: "Nœud d’olivier", finish: "Bois d’olivier verni", note: "Trois cents ans d’âge. Il a vu passer des mènes plus longues.", how: { kind: "boules", n: 10000 }, model: "OLIVIER" },
  laiton: { name: "Laiton du grenier", finish: "Laiton vieilli", note: "Astiquées une fois, en 1962. Pour un mariage.", how: { kind: "boules", n: 5000 }, model: "LAITON" },
  damas: { name: "Le damas", finish: "Acier damassé", note: "Plié cent fois par le forgeron. Toi, au bout de deux, tu as mal au dos.", how: { kind: "hits", n: 2000 }, model: "DAMAS" },
  marbre: { name: "Marbre de Carrare", finish: "Marbre poli", note: "Michel-Ange en aurait fait un David. Toi, tu en fais un biberon.", how: { kind: "biberons", n: 30 }, model: "CARRARE" },
  glace: { name: "Le glaçon", finish: "Glace", note: "Il en manquait un dans le verre. On le cherche encore.", how: { kind: "games", n: 250 }, model: "GLAÇON" },
  // MS PASTAGA, the rival of OBTUS.
  dimanche: { name: "MS Dimanche", finish: "Inox satiné, ceinture marine", note: "On y va tous les dimanches. On perd surtout ceux-là.", how: { kind: "boules", n: 2500 }, model: "DIMANCHE", house: "ms" },
  tendre: { name: "MS Très Tendre", finish: "Acier tendre martelé", note: "Tendre, saignante ou à point, elle reste sur place.", how: { kind: "carreaux", n: 140 }, model: "TRÈS TENDRE", house: "ms" },
  treize: { name: "MS 13-0", finish: "Carbone tressé, fil rouge", note: "Le score est déjà gravé dessus. Reste à savoir pour qui.", how: { kind: "hits", n: 1400 }, model: "13-0", house: "ms" },
  couture: { name: "MS Haute Couture", finish: "Cuir blanc cousu main", note: "Cousue d’un seul fil. Comme tes excuses, de fil blanc.", how: { kind: "wins", n: 280 }, model: "COUTURE", house: "ms" },
  lave: { name: "Lave de l’Etna", finish: "Lave craquelée", note: "Se pointe avec des gants. Se tire avec des regrets.", how: { kind: "carreaux", n: 50 }, model: "ETNA" },
};
export const isSeries = (id) => typeof id === "string" && Object.hasOwn(series, id);
export const isOpen = (id, xp) => isSeries(id) && series[id].level <= levelAt(xp).n;
// The one the player chose, or the best they have.
export const seriesOf = (id, xp) =>
  isOpen(id, xp) ? id : Object.keys(series).findLast((s) => isOpen(s, xp));
export const unlockedAt = (n) => Object.keys(series).filter((id) => series[id].level === n);
// How a series looks from afar: two of the same tone are taken for one another.
const tones = { plage: "plage", tonton: "steel", inox: "steel", pape: "rust", noire: "black", bronze: "gold", or: "gold", olivier: "wood", brosse: "steel", brut: "steel", miroir: "steel", meteorite: "steel", fume: "rust", verre: "black", nacre: "white", berlingot: "candy", mat: "black", cloutee: "wood", laiton: "gold", damas: "steel", marbre: "white", glace: "white", lave: "black", dimanche: "steel", tendre: "steel", treize: "black", couture: "white" };
// At most five other seats. The fallbacks span more than five distinct tones.
export const freeSeries = (preferred, worn, rare = false) =>
  [preferred, ...(rare ? ["treize", "damas", "fume", "laiton", "cloutee", "nacre"] : ["noire", "inox", "pape", "bronze", "cloutee", "marbre"])].find((id) => !worn.some((other) => tones[other] === tones[id]));
// Computers show how well they play, unless a person of the game has boules that look the same.
export const seriesOfBots = { apero: "tonton", club: "inox", national: "noire" };
// Series of the player `i` in a game. A game started before the series, or the obstacles of
// precision shooting, keep the usual look: black for the Tireur, stainless steel for the others.
export function seriesFor(g, i, kit) {
  const p = g.players[i];
  if (isSeries(p?.boules)) return p.boules;
  return isComputer(p) ? seriesOfTeam(g, i % 2, kit) : usual(kit);
}
const usual = (kit) => (kit === 2 ? "noire" : "inox");
// A computer in the place of someone who left keeps the boules of that person.
const isComputer = (p) => !!p?.bot && !p.standIn;
// Series of the computers of a team: never the tone of a person of the game, nor of the computers across, so that the
// boules tell who threw them. The team with fewer people chooses first.
function seriesOfTeam(g, team, kit) {
  const people = [0, 1].map((t) => g.players.filter((p, i) => i % 2 === t && !isComputer(p))),
    worn = people.flat().map((p) => (isSeries(p.boules) ? p.boules : usual(p.kit))),
    pick = (kit, taken) => {
      const list = [seriesOfBots[g.level] ?? usual(kit), "noire", "inox", "pape", "bronze", "plage", "tonton", "or"];
      return list.find((id) => !taken.some((other) => tones[other] === tones[id])) ?? list.find((id) => !taken.includes(id));
    },
    first = people[0].length < people[1].length ? 0 : 1,
    across = g.players.find((p, i) => i % 2 === first && isComputer(p));
  return team === first || !across ? pick(kit, worn) : pick(kit, [...worn, pick(across.kit, worn)]);
}

// Experience. Only what a person threw counts: `g.deeds` leaves out the computer in their place.
export const gains = {
  boule: 1,
  win: { 13: 20, 7: 10 },
  calls: { carreau: 5, biberon: 3, palet: 2, carambolage: 2, contre: 2, bec: 2 },
  // For a whole series, plus 1 every 5 points. Little for the series itself: twenty careless shots
  // must not be the quickest way up.
  tir: { series: 2, every: 5 },
  campagne: { level: 5, stage: 10 }, // a level of precision shooting, or the last one of its stage
  defi: { try: 10, point: 3 },
  cent: { one: 5, tier: 10 }, // one of « Les 100 défis », or the last one of its ten
};
// Lines of what a finished game brings to the player `i`: [text, experience].
export function earned(g, i) {
  // Training brings nothing: it would be the quickest way up.
  if (g.drill) return [];
  if (g.tir?.level) {
    // Only the first time: a level can be played again as often as one likes.
    const level = levelIn(g);
    if (!g.tir.fresh || !standingOf(g).passed) return [];
    return [[`Niveau ${level.n} réussi`, level.last ? gains.campagne.stage : gains.campagne.level]];
  }
  if (g.tir) {
    const points = g.tir.marks.reduce((n, p) => n + p, 0);
    return lines([
      ["Série terminée", gains.tir.series],
      [`${points} points au tir`, Math.floor(points / gains.tir.every)],
    ]);
  }
  if (g.cent) {
    const { no: n, fresh, mirror } = g.cent;
    if (mirror || !fresh || !outcomeOf(g)) return [];
    return [[`Défi n° ${n} réussi`, isLast(n) ? gains.cent.tier : gains.cent.one]];
  }
  if (g.defi) {
    const n = g.result?.team === i % 2 ? g.result.n : 0;
    return lines([
      ["Défi du jour", gains.defi.try],
      [`${n} point${n > 1 ? "s" : ""} au défi`, n * gains.defi.point],
    ]);
  }
  const { boules = 0, calls = {} } = g.deeds?.[i] ?? {};
  if (!boules) return [];
  const great = Object.entries(calls).filter(([id]) => gains.calls[id]);
  const count = great.reduce((n, [, x]) => n + x, 0);
  return lines([
    [`${boules} boule${boules > 1 ? "s" : ""} jouée${boules > 1 ? "s" : ""}`, boules * gains.boule],
    ["Victoire", g.lead === i % 2 ? (gains.win[g.goal] ?? gains.win[13]) : 0],
    [
      count > 1 ? `${count} beaux coups` : "Un beau coup",
      great.reduce((n, [id, x]) => n + x * gains.calls[id], 0),
    ],
  ]);
}
const lines = (list) => list.filter(([, n]) => n > 0);
export const sum = (list) => list.reduce((n, [, x]) => n + x, 0);
