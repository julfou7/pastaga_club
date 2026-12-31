// The summary of a finished game, to send to friends: score, players, best throw, worst boule and a
// jibe from Dédé. The picture is drawn by lib/postcard.js. Documented in docs/GAMEPLAY.md.
import { calls } from "./calls.mjs";
import { fannyOf } from "./fanny.mjs";
import { fmtGap, formatName, goalOf, isDuel, sideName, stageOf } from "./game.mjs";
import { isCup } from "./tournoi.mjs";
import { mapOf, maps } from "./maps.mjs";
import { gap, isShot } from "./physics.mjs";

// From the least to the most remarkable. Below them, a pointed boule counts by its gap to the jack.
const best = ["palet", "biberon", "carambolage", "carreau"],
  worst = ["casquette", "trou", "dehors", "nari", "chien"];
// A pointed boule stopped farther than this is worth a mention when nothing worse happened, in metres.
const poor = 0.5;

// Keeps the best and the worst throw of the game in `g.peaks`, as the game goes. `g.last.call` is known.
// A throw played for a person who was absent or out of time is not theirs: it is left out by the caller.
export function peak(g, { actor, id, aim }, { end }) {
  if (!g.peaks) return; // A game started before this existed.
  const { call } = g.last,
    thrown = end.find((p) => p.id === id),
    jack = end.find((p) => p.k === 3),
    d = !isShot(aim.style) && thrown && jack ? gap(thrown, jack) : null,
    { name, bot } = g.players[actor],
    one = { id, name, bot: !!bot, round: g.round, call: call ?? null, d };
  const high = best.indexOf(call),
    low = worst.indexOf(call);
  // At the same rank, the closest boule, or the latest shot.
  if (high >= 0 || (d !== null && low < 0)) {
    const now = g.peaks.best;
    if (!now || high > now.rank || (high === now.rank && (d === null || d < now.d)))
      g.peaks.best = { ...one, rank: high };
  }
  if (low >= 0 || (d !== null && d > poor)) {
    const now = g.peaks.worst;
    if (!now || low > now.rank || (low === now.rank && (d === null || d > now.d)))
      g.peaks.worst = { ...one, rank: low };
  }
}

// What Dédé writes on the picture. Read, never spoken: these lines have no recording.
// They fit one player or a team, and say nothing of the gender of anyone.
const jibes = {
  fanny: [
    "Zéro point. Même mon chat, il en aurait mis un.",
    "Fanny attend derrière la buvette. On y va, et on fait pas d’histoires.",
    "Zéro. Au moins, pour retenir le score, c’est facile.",
  ],
  remontee: [
    "Quelle remontée ! En face, ça commandait déjà à boire.",
    "Le champagne était au frais. Mais pour l’autre camp.",
  ],
  ordis: [
    "Les ordis ont gagné. Et eux, ils boivent même pas.",
    "Perdre contre une machine… Même le grille-pain, il rigole.",
  ],
  serre: [
    "Un point d’écart. Ça va se rejouer au comptoir jusqu’à minuit.",
    "À un point près, c’était l’inverse. C’est ça qui fait mal.",
  ],
  large: [
    "À ce niveau d’écart, c’est plus une partie, c’est une visite guidée.",
    "En face, heureusement que le pastis était bon.",
  ],
  partie: [
    "J’ai vu pire. Mais il faisait nuit.",
    "Belle partie. Surtout les pauses.",
    "J’ai tout mesuré. Le talent, j’ai pas trouvé.",
  ],
  chien: ["{nom} a tiré son propre camp. En face, on offre la tournée."],
  nari: [
    "{nom}, ta boule a appelé. Elle est bien arrivée.",
    "{nom}, pour aller la chercher, prends le bus.",
  ],
  dehors: ["Soixante mètres carrés de terrain, {nom}. C’était pas assez."],
  trou: [
    "{nom} a tiré les moustiques. Ils vont bien.",
    "{nom}, la boule d’en face te remercie pour le courant d’air.",
  ],
  casquette: ["{nom} a touché. La boule a cru qu’on frappait à la porte."],
  loin: ["{nom}, y avait un bouchon. Petit, rond. T’as pas dû le voir."],
};
// Deficit made up by the winners, and lead of an easy win, by winning score.
const comeback = { 13: 5, 7: 4 },
  easy = { 13: 8, 7: 5 };

// The players of a side. A seat may stay empty: three or five people can play.
const crew = (players, t) => players.filter((p, i) => p && i % 2 === t);

// What kind of game it was. Also read by lib/final.mjs.
export function moodOf({ score, lead, goal, history = [], players }) {
  const last = goalOf(goal),
    lost = score[1 - lead],
    side = (t) => crew(players, t);
  if (!lost) return "fanny";
  const run = [0, 0];
  for (const { team, n } of history) {
    if (n > 0) run[team] += n;
    if (run[1 - lead] - run[lead] >= comeback[last]) return "remontee";
  }
  if (side(lead).every((p) => p.bot) && side(1 - lead).every((p) => !p.bot)) return "ordis";
  if (last - lost === 1) return "serre";
  return last - lost >= easy[last] ? "large" : "partie";
}
// The same line on every device of a game: drawn from its id, not at random.
export const pick = (list, key) => list[[...key].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7) % list.length];

function jibeOf(g) {
  const mood = moodOf(g),
    { worst } = g.peaks ?? {},
    lines = [...jibes[mood]];
  // A Fanny says it all. Otherwise, the worst boule is as good a target as the score.
  if (mood !== "fanny" && worst && !worst.bot)
    lines.push(...jibes[worst.call ?? "loin"].map((line) => line.replace("{nom}", worst.name)));
  return pick(lines, String(g.id ?? ""));
}

// `title`: what happened. `who`: whose throw it was.
function said(one) {
  if (!one) return null;
  const name = one.call && calls[one.call][0].replace(/\s!$/, ""),
    far = one.d !== null && fmtGap(one.d);
  return {
    title: !name ? `À ${far} du bouchon` : one.call === "nari" ? `Nari, à ${far}` : `${name} !`,
    who: `${one.name}${one.bot ? " (ordi)" : ""}, mène ${one.round}`,
  };
}

// Everything written on the picture, or null when the game is not over. Precision shooting and the daily
// challenge have their own results.
export function recapOf(g, now = new Date()) {
  if (g.phase !== "won" || g.tir || g.defi) return null;
  const duel = isDuel(g),
    { best, worst } = g.peaks ?? {};
  return {
    map: mapOf(g.map),
    title: sideName(g, g.lead) + (duel ? " gagne !" : " gagnent !"),
    about: [
      isCup(g) ? stageOf(g) : `${formatName(g)} en ${goalOf(g.goal)}`,
      maps[mapOf(g.map)].name,
      now.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }),
    ].join(" · "),
    lead: g.lead,
    fanny: g.score.includes(0),
    // Who is on the picture of the Fanny, which takes the place of the two throws.
    cast: fannyOf(g),
    sides: [0, 1].map((t) => ({
      name: sideName(g, t),
      score: g.score[t],
      // One against one, the name is already the one of the side.
      players: duel ? [] : crew(g.players, t).map((p) => p.name),
    })),
    best: said(best),
    // The same boule cannot be both.
    worst: said(worst?.id === best?.id ? null : worst),
    jibe: jibeOf(g),
  };
}
// The same in words, for those who cannot see the picture.
export const inWords = ({ title, about, sides: [a, b], fanny, best, worst, jibe }) =>
  [
    title,
    `${a.name} ${a.score}, ${b.name} ${b.score}.`,
    about + ".",
    fanny && "Dessin : Fanny, une ânesse vue de dos, reçoit le baiser des perdants.",
    !fanny && best && `Le plus beau coup : ${best.title.replace(/\s!$/, "")}, ${best.who}.`,
    !fanny && worst && `La pire boule : ${worst.title.replace(/\s!$/, "")}, ${worst.who}.`,
    `Dédé la Mesure : « ${jibe} »`,
  ].filter(Boolean).join(" ");
