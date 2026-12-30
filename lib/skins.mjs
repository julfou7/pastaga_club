// Everything a player can wear for show: boules, engravings, throwing rings, and what the other files add. One shape
// for all, one way to earn them. Nothing here changes a throw. Documented in docs/GAMEPLAY.md.
//   id: { slot, name, note, how: { kind, n }, exclusive, soon }
// `how`: what earns it, nothing for what everyone has. `exclusive`: never for sale. `soon`: not drawn on the boules
// yet, hidden from the players.
import { levelAt, levels, series } from "./collection.mjs";
import { bags } from "./bags.mjs";
import { jackets } from "./jacks.mjs";
import { rings } from "./rings.mjs";
import { shirts } from "./shirts.mjs";

const plural = (one, many = one + "s") => (n) => `${n.toLocaleString("fr-FR")} ${n > 1 ? many : one}`;
// Where each number comes from (`numbersOf`), and how a condition reads: `tag` on a small picture, `text` in full.
export const kinds = {
  level: { tag: (n) => `Niv. ${n}`, text: (n) => `Niveau ${n} : ${levels[n - 1].name}` },
  xp: { tag: (n) => `${n.toLocaleString("fr-FR")} pts`, text: (n) => `${n.toLocaleString("fr-FR")} points d’expérience` },
  wins: { tag: plural("victoire"), text: (n) => `${plural("victoire")(n)} en multi` },
  games: { tag: plural("partie"), text: (n) => `${plural("partie finie", "parties finies")(n)} en multi` },
  boules: { tag: plural("boule"), text: (n) => `${plural("boule jouée", "boules jouées")(n)} en multi` },
  hits: { tag: plural("tir"), text: (n) => `${plural("tir réussi", "tirs réussis")(n)} en multi` },
  carreaux: { tag: plural("carreau", "carreaux"), text: (n) => `${plural("carreau", "carreaux")(n)} en multi` },
  biberons: { tag: plural("biberon"), text: (n) => `${plural("biberon")(n)} en multi` },
  given: { tag: (n) => `${plural("Fanny", "Fannys")(n)}`, text: (n) => `${plural("Fanny donnée", "Fannys données")(n)} en multi` },
  taken: { tag: (n) => `${plural("Fanny", "Fannys")(n)}`, text: (n) => `${plural("Fanny reçue", "Fannys reçues")(n)} en multi` },
  campagne: { tag: (n) => `Tir ${n}`, text: (n) => `Niveau ${n} de la campagne de tir` },
  cent: { tag: plural("défi"), text: (n) => `${plural("réussi", "réussis")(n)} aux 100 défis` },
  stars: { tag: plural("étoile"), text: (n) => `${plural("étoile")(n)} aux 100 défis` },
  defi: { tag: (n) => `${plural("jour")(n)}`, text: (n) => `Défi du jour fini ${n} fois` },
  situations: { tag: plural("situation"), text: (n) => `${plural("situation marquée", "situations marquées")(n)} au défi du jour` },
  finales: { tag: plural("finale"), text: (n) => (n === 1 ? "Jouer une finale du tournoi à deux" : `${plural("finale jouée", "finales jouées")(n)} au tournoi à deux`) },
  titres: { tag: plural("tournoi"), text: (n) => (n === 1 ? "Gagner un tournoi à deux" : `${plural("tournoi gagné", "tournois gagnés")(n)} à deux`) },
  contrats: { tag: plural("contrat"), text: (n) => `${plural("contrat du bar rempli", "contrats du bar remplis")(n)}` },
  // Never owned: nothing is for sale.
  shop: { tag: () => "Bientôt", text: () => "Bientôt" },
};

const steps = (slot, list) =>
  Object.fromEntries(list.map(([id, name, kind, n, more]) => [id, { slot, name, ...(kind && { how: { kind, n } }), soon: true, ...more }]));
// `flat`: light, body and shadow of the drawing that stands for the boule until it is made.
const boules = steps("boules", [
  ["fanny", "La Fanny", "taken", 1, { flat: ["#ffd3e2", "#f27ba5", "#a83663"], note: "Offertes à ceux qui ont perdu 13 à 0. Avec nos compliments." }],
  ["olive", "Olives de Nyons", "wins", 5, { flat: ["#c3cf7a", "#7c8a2e", "#3d4712"], note: "Dénoyautées à la main. Ça roule tout seul." }],
  ["pain", "Miche du fournil", "wins", 10, { flat: ["#f6d9a4", "#c98b45", "#6b3d15"], note: "Bien cuite. Se partage, sauf le point." }],
  ["olivier", "Nœud d’olivier", "boules", 500, { flat: ["#ecc88e", "#a8733a", "#4f2d10"], note: "Trois cents ans d’âge. Il a vu passer des mènes plus longues." }],
  ["melon", "Melon de Cavaillon", "wins", 25, { flat: ["#e6efb0", "#a9bf62", "#5c7430"], note: "Se choisit au poids, à l’odeur et au pédoncule." }],
  ["jaune-frais", "Le petit jaune", "biberons", 25, { flat: ["#fffbd6", "#f2dc72", "#b08f1f"], note: "Un volume de boule, cinq volumes d’eau." }],
  ["boulet", "Boulet du château d’If", "hits", 100, { flat: ["#7d8187", "#33373d", "#0d0f12"], note: "La politesse, c’est de prévenir avant de tirer." }],
  ["savon", "Savon de Marseille", "given", 5, { flat: ["#f6f3cf", "#c9c985", "#7f8243"], note: "Pour passer un savon à l’adversaire. 72 % d’huile, 28 % de mauvaise foi." }],
  ["nougat", "Nougat de Montélimar", "carreaux", 25, { flat: ["#fffdf6", "#f1e4cb", "#b79a72"], note: "Dur dehors, dur dedans. Comme un tireur." }],
  // Gifts of the daily challenge and of the campaigns: lib/gifts.mjs.
  ["nappe", "La nappe du dimanche", "defi", 7, { exclusive: true, flat: ["#fff6ee", "#e8766d", "#a3241d"], note: "La tache de rosé n’est pas comprise." }],
  ["midi", "Midi pile", "defi", 30, { exclusive: true, flat: ["#fff9c9", "#ffc21a", "#d07a00"], note: "À cette heure-là, il n’y a que les mouches et toi." }],
  ["cabossee", "Les cabossées", "campagne", 16, { exclusive: true, flat: ["#dfe3e6", "#8f979e", "#3f454b"], note: "Chaque bosse a son histoire. Elles sont toutes fausses." }],
  ["carreau", "Carreau de Provence", "campagne", 24, { exclusive: true, flat: ["#fffaf0", "#5b93c9", "#1d4a80"], note: "Tu en faisais déjà. Maintenant tu en joues." }],
  ["galet", "Galet de la plage", "cent", 50, { exclusive: true, flat: ["#f3efe6", "#b9b3a6", "#6d685e"], note: "Ramassé à la main, poli par la mer. Et par toi." }],
  ["cloutee", "Les cloutées", "cent", 100, { exclusive: true, flat: ["#e8c88f", "#9b6b34", "#3f2810"], note: "Du bois et des clous, comme avant l’acier. Le papé en a les larmes aux yeux." }],
  ["facettes", "Boule à facettes", "wins", 100, { flat: ["#ffffff", "#aebdd6", "#4a4f7c"], note: "Samedi soir, 23 h, au boulodrome." }],
]);
const motifs = steps("motif", [
  ["motif-aucun", "Sans gravure"],
  ["motif-etoile", "Étoile"],
  ["motif-soleil", "Soleil", "level", 2],
  ["motif-cigale", "Cigale", "wins", 3],
  ["motif-coeur", "Cœur", "taken", 1],
  ["motif-eclair", "Éclair", "carreaux", 10],
  ["motif-cible", "Cible", "hits", 50],
  ["motif-poisson", "Sardine", "wins", 15],
  ["motif-ancre", "Ancre", "level", 5],
  ["motif-raisin", "Grappe", "games", 30],
  ["motif-couronne", "Couronne", "wins", 30],
  ["motif-nom", "Ton nom", "wins", 50, { note: "Gravé pour de bon. Plus moyen de dire que c’était la boule d’un autre." }],
]);
const encres = steps("encre", [
  ["encre-creux", "Métal nu", null, 0, { ink: "#1f242c" }],
  ["encre-blanc", "Blanc", null, 0, { ink: "#ffffff" }],
  ["encre-jaune", "Jaune", "level", 2, { ink: "#ffd21f" }],
  ["encre-vert", "Vert", "level", 3, { ink: "#4fc13c" }],
  ["encre-violet", "Lavande", "wins", 10, { ink: "#a583f0" }],
  ["encre-rose", "Rose", "taken", 3, { ink: "#ff7eb2" }],
  ["encre-rouge", "Rouge", "hits", 75, { ink: "#dd1f2d" }],
  ["encre-or", "Or", "wins", 75, { ink: "#e9b032" }],
]);
// `lines`: heights of the grooves, from the middle (0) to the pole (1).
const stries = steps("stries", [
  ["stries-lisse", "Lisse", null, 0, { lines: [] }],
  ["stries-une", "Une strie", null, 0, { lines: [0.55] }],
  ["stries-deux", "Deux stries", "level", 2, { lines: [0.48, 0.62] }],
  ["stries-trois", "Trois stries", "level", 4, { lines: [0.42, 0.55, 0.68] }],
  ["stries-double", "Des deux côtés", "games", 15, { lines: [-0.55, 0.55] }],
  ["stries-serrees", "Le vinyle", "boules", 300, { lines: [-0.72, -0.6, -0.48, 0.48, 0.6, 0.72] }],
  ["stries-vagues", "Vagues", "wins", 20, { lines: [-0.55, 0.55], wave: true }],
  ["stries-tresse", "Tresse", "carreaux", 40, { lines: [0.55], wave: true, cross: true }],
]);
const worn = (slot, list) =>
  Object.fromEntries(
    Object.entries(list).map(([id, { name, note, level, how, exclusive, soon }]) => [
      id,
      { slot, name, note, how: how ?? (level > 1 ? { kind: "level", n: level } : undefined), exclusive, soon },
    ]),
  );
// Other files add theirs here, under ids that nothing else uses.
export const skins = Object.fromEntries(
  Object.entries({ ...worn("boules", series), ...boules, ...motifs, ...encres, ...stries, ...worn("rond", rings), ...worn("but", jackets), ...worn("sac", bags), ...worn("maillot", shirts) }).map(([id, one]) => [id, { id, ...one }]),
);
export const slots = [
  ["boules", "Boules"],
  ["motif", "Gravure"],
  ["encre", "Couleur"],
  ["stries", "Stries"],
  ["rond", "Rond"],
  ["but", "Cochonnet"],
  ["sac", "Sacoche"],
  ["maillot", "Maillot"],
];
export const inSlot = (slot, all = false) => Object.values(skins).filter((s) => s.slot === slot && (all || !s.soon));

// What the player did so far, whatever the source: experience, figures of the online games, campaigns, daily challenge.
export const numbersOf = ({ xp = 0, stats = {}, campagne = 0, cent = 0, stars = 0, defi = 0, situations = 0, contrats = 0 } = {}) => ({
  ...Object.fromEntries(["wins", "games", "boules", "hits", "carreaux", "biberons", "given", "taken", "finales", "titres"].map((key) => [key, stats[key] ?? 0])),
  level: levelAt(xp).n,
  xp,
  campagne,
  cent,
  stars,
  defi,
  situations,
  contrats,
});
const reached = ({ how }, numbers) => !how || (how.kind !== "shop" && (numbers[how.kind] ?? 0) >= how.n);
// `kept`: ids earned once. They stay, even if the figures go back to zero or a condition changes.
export const isOwned = (item, numbers, kept = []) => reached(item, numbers) || kept.includes(item.id);
export const goalOf = ({ how }, numbers) => {
  if (!how) return null;
  const { kind, n } = how,
    now = Math.min(numbers[kind] ?? 0, n);
  return { tag: kinds[kind].tag(n), text: kinds[kind].text(n), now, n, share: n ? now / n : 0 };
};
// What is worn in a slot: the choice when it is owned, or else `usual`.
export const wornIn = (slot, id, { numbers, kept }, usual) =>
  typeof id === "string" && Object.hasOwn(skins, id) && skins[id].slot === slot && !skins[id].soon && isOwned(skins[id], numbers, kept) ? id : usual;
// Ids sent by a device or read from the account. One list is never taken from the other: both are joined.
export const keptOf = (raw) =>
  Array.isArray(raw) ? [...new Set(raw.filter((id) => typeof id === "string" && /^[a-z\d:-]{1,40}$/.test(id)))].slice(0, 400) : [];
export const joinKept = (a, b) => keptOf([...keptOf(a), ...keptOf(b)]);
export const isRicher = (a, b) => keptOf(a).some((id) => !keptOf(b).includes(id));
export const keptWith = (kept, numbers, list = Object.values(skins)) => [
  ...new Set([...kept, ...list.filter((s) => s.how && !s.soon && reached(s, numbers)).map((s) => s.id)]),
];

// « Plus que 2 carreaux », « Plus qu’une victoire ».
const women = ["wins", "games", "boules", "stars", "situations", "finales"];
export const leftText = ({ item, left }) => (left.startsWith("1 ") ? `Plus qu’un${women.includes(item.how.kind) ? "e" : ""} ${left.slice(2)}` : `Plus que ${left}`);
// What is almost won, the closest first: { item, share, left }. One line for what bears the same name in several
// places, as a sponsor. Neither gifts, that the menus keep secret, nor what losing brings. `xp`: for the way to a level.
const chasing = {
  xp: (n, xp) => `${(n - xp).toLocaleString("fr-FR")} points d’expérience`,
  level: (n, xp) => `${(levels[n - 1].from - xp).toLocaleString("fr-FR")} points d’expérience`,
  campagne: (n, _, now) => plural("niveau de tir", "niveaux de tir")(n - now),
  cent: (n, _, now) => `${plural("défi")(n - now)} sur 100`,
  defi: (n, _, now) => plural("défi du jour", "défis du jour")(n - now),
};
export function nearest({ numbers, kept }, xp = 0, list = Object.values(skins)) {
  const names = new Set(),
    ways = new Set();
  return list
    .filter((item) => item.how && !item.soon && !item.exclusive && !["shop", "taken"].includes(item.how.kind) && !isOwned(item, numbers, kept))
    .map((item) => {
      const { kind, n } = item.how,
        now = Math.min(numbers[kind] ?? 0, n);
      return {
        item,
        share: kind === "level" ? Math.min(1, xp / levels[n - 1].from) : now / n,
        left: chasing[kind]?.(n, xp, now) ?? kinds[kind].tag(n - now),
      };
    })
    .sort((a, b) => b.share - a.share)
    .filter(({ item }) => !names.has(item.name) && names.add(item.name))
    // One of each way to win first, so that the same count does not fill the list.
    .map((one) => ({ one, again: ways.has(one.item.how.kind) || !ways.add(one.item.how.kind) }))
    .sort((a, b) => a.again - b.again)
    .map(({ one }) => one);
}
