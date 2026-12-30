// The fifty players of the tournament (lib/tournoi.mjs): computers with a level, a role, a way to play and a look of
// their own. All invented. Documented in docs/GAMEPLAY.md.
// One line each: name, stars (1 to 4), role ("p" points, "t" shoots), what people say, way to play, then look.
// Way to play, all optional:
//   taste: how much they like each way to point, 1 without it { 0: Pointer, 1: Portée, 4: Rouler }. `tasteLate`,
//     `tasteAhead` and `tasteBehind`: the same near the end, when they lead and when they trail.
//   rasp: share of their shots played short of the boule, as a raspaille. keen: they shoot at any opposing boule closer to the jack than
//   that (m), worth it or not. dares: share of the good shots they dare. misread: see `tuning.bots`. long: where they want
//   the jack (m). early, late: their error is multiplied by it at the start and at the end of a game. streaky: a great
//   boule or a poor one, never between. steady: a little more precise than their level. plus: precision added so that this way to play is worth its stars, measured.
// Look: whose body and head they have (lib/people.mjs), and the colours of `tint` in lib/lanceur.js. No blue nor orange: they
// are those of the teams.
import { tuning } from "./physics.mjs";

const rows = [
  ["Zézette", 2, "p", "Fait tout rouler", { taste: { 4: 1.8 } }, "zezette"],
  ["Mamie Simone", 1, "p", "Roule tout doucement, cochonnet tout près", { taste: { 4: 1.8 }, long: 6.8 }, "zezette", { hair: "#e4e0d8", bermuda: "#8d7aa8", shoes: "#f2ede4", glasses: "#a8433f" }],
  ["Papi Gaston", 1, "p", "Roule, et s’endort en fin de partie", { taste: { 4: 1.6 }, late: 1.35, plus: 0.35 }, "marius", { glasses: "#6b4a2e", hair: "#e9e5dc", hat: "#7a6a4f", bermuda: "#c9bfa5" }],
  ["Le Facteur", 3, "p", "Roule de loin, il aime les longues distances", { taste: { 4: 1.6 }, long: 9.3, plus: 0.4 }, "tonton", { hair: "#4d3a2c", hat: "#2e4a3a", bermuda: "#3f4a3c" }],
  ["Suzette", 2, "p", "Roule au début, porte quand ça se corse", { taste: { 4: 1.5 }, tasteLate: { 1: 2 } }, "fanny", { hair: "#c79a55", hat: "#f2b8c6", bermuda: "#d9c6b0" }],
  ["Marius", 3, "p", "Pointe toujours pareil, presque jamais une erreur", { taste: { 0: 1.3 }, misread: 0.03 }, "marius"],
  ["Le Notaire", 3, "p", "Tout est calculé, aucun risque", { misread: 0.02 }, "tonton", { hair: "#d8d5cf", hat: "#f1efe8", bermuda: "#2c2c31", shoes: "#6b4426" }],
  ["Ginette", 1, "p", "Pointe droit devant, même quand c’est bouché", { taste: { 0: 2.5 }, plus: -0.15 }, "zezette", { hair: "#7a4a2c", bermuda: "#4f7d5a", shoes: "#e8d27a", glasses: "#c9a640" }],
  ["Riton", 2, "p", "Commence mal, finit très fort", { early: 1.4, late: 0.75 }, "jo", { hair: "#8a5a34", bermuda: "#6d6a45", shoes: "#d9d4c7" }],
  ["Raymonde", 2, "p", "Démarre comme une fusée, puis se fatigue", { early: 0.75, late: 1.3, plus: -0.1 }, "zezette", { hair: "#3a2a26", bermuda: "#a63d5f", shoes: "#2f2f33", glasses: "#2b2b30" }],
  ["Le Curé", 4, "p", "Plus c’est serré, plus il est calme", { late: 0.75, plus: -0.2 }, "marius", { hair: "#8f8a84", hat: "#17171a", bermuda: "#4a4a50", shoes: "#29292d" }],
  ["Bébert", 1, "p", "Tremble dès que le score monte", { late: 1.5, plus: 0.2 }, "jo", { hat: "#e8dcc0", hair: "#b98a4e", bermuda: "#a89468", shoes: "#c74b45" }],
  ["Fanny", 4, "p", "Porte une boule sur deux", { taste: { 1: 1.4 }, plus: 0.9 }, "fanny"],
  ["La Cigogne", 3, "p", "Porte presque tout, très haut", { taste: { 1: 5 }, plus: 0.9 }, "nine", { hair: "#2d2725", band: "#f4f1ea", bermuda: "#d8d2c4", shoes: "#c2272d" }],
  ["Josiane", 2, "p", "Porte de près, roule de loin", { taste: { 1: 1.6, 4: 1.3 }, plus: 0.35 }, "zezette", { hair: "#d9b26a", bermuda: "#5c3f7a", shoes: "#e9e4da", glasses: "#7a3fa0" }],
  ["Nénette", 1, "p", "Change d’idée à chaque boule", { misread: 0.45, plus: 0.5 }, "fanny", { hair: "#8e2f2a", hat: "#8fd0b0", bermuda: "#f3d36b" }],
  ["Balthazar", 3, "p", "Le coup que personne n’attend", { misread: 0.35, streaky: true, plus: 0.6 }, "tonton", { hair: "#1f1b1a", hat: "#8a3fa0", bermuda: "#c8a13a", shoes: "#8a3fa0" }],
  ["La Fourmi", 4, "p", "Régulière, toujours à la même distance", { misread: 0.04, steady: true, plus: -0.15 }, "nine", { hair: "#3a2a22", band: "#c2272d", bermuda: "#3a3a3f" }],
  ["Fernand", 2, "p", "Une boule superbe, une boule perdue", { streaky: true }, "marius", { hair: "#9a948c", hat: "#5c2430", bermuda: "#7f8f6a", shoes: "#3f3a36" }],
  ["Odette", 4, "p", "Cochonnet au plus loin, elle y est chez elle", { long: 9.4 }, "zezette", { hair: "#b9b6b2", bermuda: "#2f5a50", shoes: "#f0e9dc", glasses: "#d9d4ca" }],
  ["La Tortue", 2, "p", "Cochonnet à 6 m, tout au ras du sol", { taste: { 4: 1.5 }, long: 6.8, steady: true }, "zezette", { hat: "#7b8f3f", hair: "#c9c6bd", bermuda: "#7b8f3f", shoes: "#4a5a2c", glasses: "#3f6b3a" }],
  ["Titin", 1, "p", "Pointe fort au début, puis plus rien", { early: 0.8, late: 1.35 }, "tonton", { hair: "#5a3d28", hat: "#d23c4b", bermuda: "#b7ad97" }],
  ["Monsieur Paul", 4, "p", "Sait tout faire et choisit bien", { misread: 0.02, plus: -0.2 }, "marius", { hair: "#dcd8cf", hat: "#efe8d8", bermuda: "#d9cfb8", shoes: "#f2eee4" }],
  ["Loulou", 3, "p", "Porte quand il mène, roule quand il est mené", { tasteAhead: { 1: 2 }, tasteBehind: { 4: 1.8 }, plus: 0.35 }, "jo", { peau: "#9c6a48", glasses: "#2b2b30", hair: "#6b2f22", bermuda: "#42523f", shoes: "#ece7dc" }],
  ["Marinette", 2, "p", "Pointe et refuse tous les risques", { taste: { 0: 1.6 }, misread: 0.05 }, "fanny", { glasses: "#5a2430", hair: "#2c221e", hat: "#f4f1ea", bermuda: "#7a2f3a" }],
  ["Tonton Jo", 1, "t", "La raspaille plutôt que le fer", { rasp: 0.6, misread: 0.25, plus: 0.25 }, "tonton"],
  ["Jo le Bar", 3, "t", "Tire sur tout ce qui approche", { keen: 0.75, plus: 0.65 }, "jo"],
  ["Nine", 4, "t", "Tir au fer propre et sec", { steady: true, plus: -0.3 }, "nine"],
  ["Toine", 1, "t", "Tire souvent, touche parfois", { keen: 0.6, plus: 0.35 }, "marius", { hair: "#b8b2a8", hat: "#3f6b4a", bermuda: "#8a7f6a" }],
  ["Mireille", 3, "t", "Choisit bien ses tirs", { misread: 0.03, plus: 0.25 }, "fanny", { hair: "#5a3a2a", hat: "#3a3a40", bermuda: "#cfc7b8" }],
  ["Féfé", 4, "t", "Le champion de tir de la campagne", { keen: 0.6, plus: 0.5 }, "jo", { peau: "#85573b", hair: "#1a1614", bermuda: "#c2272d", shoes: "#f4f1ea" }],
  ["Gégé la Gâchette", 2, "t", "Tire avant de réfléchir", { keen: 0.85, misread: 0.2, plus: 0.5 }, "tonton", { hair: "#7c4a26", hat: "#2a2a2e", bermuda: "#8c8a5a" }],
  ["La Foudre", 4, "t", "Carreaux ou catastrophes", { keen: 0.7, streaky: true, plus: 0.55 }, "nine", { hair: "#d8c27a", band: "#f2d21f", bermuda: "#5a5a62", shoes: "#f2d21f" }],
  ["Le Boucher", 3, "t", "Raspaille puissante, sans finesse", { rasp: 0.7, keen: 0.7, plus: 0.9 }, "jo", { hair: "#4a2c1c", bermuda: "#f0ece2", shoes: "#8f1f26" }],
  ["Lulu la Frappe", 2, "t", "Tire fort, rate en fin de partie", { late: 1.4, keen: 0.6, plus: 0.75 }, "fanny", { hair: "#e0c07a", hat: "#c2272d", bermuda: "#33333a" }],
  ["Momo", 2, "t", "Attend la dernière boule pour tirer", { dares: 0.5, plus: -0.05 }, "jo", { peau: "#a8764f", hair: "#4a4440", bermuda: "#8a7350", shoes: "#5a4632" }],
  ["Paulette", 3, "t", "Tir militaire, aucune fantaisie", { misread: 0.02, steady: true, plus: -0.2 }, "zezette", { hair: "#8a8783", bermuda: "#5a5f3f", shoes: "#3a3a30", glasses: "#4a4f38" }],
  ["Le Cow-boy", 2, "t", "Un tir superbe, un tir au bar", { streaky: true, keen: 0.8, plus: 0.55 }, "tonton", { hair: "#6a4326", hat: "#8a5f38", bermuda: "#a5845a", shoes: "#5a3820" }],
  ["Tatie Colette", 1, "t", "Préfère pointer, tire en dernier recours", { dares: 0.35 }, "zezette", { hair: "#c98aa0", bermuda: "#8f8a3a", shoes: "#f0b9c6", glasses: "#d86f93" }],
  ["Le Minot", 1, "t", "Fonceur, il apprend", { keen: 0.7, misread: 0.3, plus: 0.45 }, "tonton", { hair: "#3a2a1e", hat: "#7fc05a", bermuda: "#2f2f34", shoes: "#7fc05a" }],
  ["La Comtesse", 3, "t", "Ne tire que si c’est beau à voir", { dares: 0.6, misread: 0.04, plus: 0.05 }, "fanny", { hair: "#b8b2aa", hat: "#5a2f5f", bermuda: "#e9e2d2" }],
  ["Nanar", 1, "t", "À la raspe, et de bonne humeur", { rasp: 0.8 }, "marius", { peau: "#b5785a", hair: "#cfcac0", hat: "#b5423f", bermuda: "#a59a4a", shoes: "#6f5a42" }],
  ["Coco", 2, "t", "Chauffe doucement, brûlant à la fin", { early: 1.4, late: 0.75, plus: -0.15 }, "nine", { hair: "#2e2019", band: "#7fc0a5", bermuda: "#8a5a3a", shoes: "#f0ece2" }],
  ["Le Plombier", 2, "t", "Porte au point, tire de temps en temps", { taste: { 1: 2 }, dares: 0.6 }, "marius", { hair: "#6e5a48", hat: "#8d8f94", bermuda: "#5f6468", shoes: "#8a5a34" }],
  ["Rosalie", 4, "t", "Meilleure quand la partie se joue", { late: 0.75, plus: -0.35 }, "nine", { hair: "#7a2a2a", band: "#e08aa5", bermuda: "#efe9dc", shoes: "#e08aa5" }],
  ["Marcello", 3, "t", "Fer, raspaille ou portée, au feeling", { rasp: 0.35, misread: 0.3, taste: { 1: 1.4 }, plus: 0.5 }, "tonton", { peau: "#a9744f", hair: "#241c18", hat: "#f3efe4", bermuda: "#efe7d4", shoes: "#a8743f" }],
  ["L’Huissier", 4, "t", "Ne laisse jamais le point tranquille", { keen: 0.75, misread: 0.05, plus: 0.6 }, "tonton", { hair: "#8b8885", hat: "#3a3a3f", bermuda: "#4a4a50", shoes: "#232326" }],
  ["Dylan du Camping", 1, "t", "Tire de loin, pour la photo", { keen: 0.9, streaky: true, long: 9.3, plus: 0.45 }, "jo", { hair: "#d1a75a", bermuda: "#5fae7a", shoes: "#f3d36b" }],
  ["Yvonne", 3, "t", "Redoutable au début, moins après", { early: 0.75, late: 1.25, plus: 0.05 }, "fanny", { hair: "#9a5a34", hat: "#d8c27a", bermuda: "#4a5a3f" }],
  ["Capitaine Roger", 4, "t", "Cochonnet au loin, puis il nettoie", { long: 9.4, keen: 0.6, plus: 0.5 }, "marius", { hair: "#efeae0", hat: "#f4f1ea", bermuda: "#e8e2d2", shoes: "#f4f1ea" }],
];
export const players = Object.fromEntries(
  rows.map(([name, stars, role, note, way, body, tint]) => [name, { name, stars, role: role === "p" ? 0 : 2, note, way, body, tint }]),
);
export const playersOf = (stars, role) => rows.filter((r) => r[1] === stars && r[2] === (role ? "t" : "p")).map(([name]) => name);

// How precise they are, by stars, from Apéro (0) through Club (1) and National (2) to `master` (3): see `tuning.bots`. All of
// them play at National or above (Julian, 2026-12-29: the tournament was far too easy). Measured so that every round is harder
// than the one before, and the final clearly harder than a game against National.
const precision = { 1: 2.15, 2: 2.3, 3: 2.4, 4: 2.55 };
// For the tournament alone: as precise as a very good player, never perfect. A few go a little further (`plus`), to make up for a way to play that costs points.
const master = { point: 0.045, shot: 0.06, spread: [0.06, 0.075], shoot: [0, 1, 1], roll: 0.45, low: 0, misread: 0.02, jack: 0.25, long: 8.5, read: 0.95 };
const lerp = (a, b, t) => a + (b - a) * t;
function between(a, b, t) {
  const mixed = {};
  for (const key of Object.keys(b)) {
    // An Apéro wants the jack anywhere: around 8 m.
    const from = a[key] ?? 8;
    mixed[key] = Array.isArray(from) ? from.map((n, i) => lerp(n, b[key][i], t)) : lerp(from, b[key], t);
  }
  return mixed;
}
const shaken = (skill, much) =>
  much === 1 ? skill : { ...skill, point: skill.point * much, shot: skill.shot * much, spread: skill.spread.map((n) => n * much) };
// What a player likes to do on the ground: rolling asks to think of it at all.
const liking = (skill, taste) => (taste ? { ...skill, taste, low: taste[4] ? 1 : skill.low } : skill);
const known = new Map();
// The settings of a player, in the shape of `tuning.bots`, with `taste`, `rasp` and `keen`. They are what the player counts on
// when choosing; `moodOf` gives those of one boule.
export function skillFor(name) {
  if (known.has(name)) return known.get(name);
  const { stars, role, way } = players[name],
    { apero, club, national } = tuning.bots,
    level = precision[stars] + (way.plus ?? 0);
  let skill = level <= 1 ? between(apero, club, level) : level <= 2 ? between(club, national, level - 1) : between(national, master, level - 2);
  skill = shaken(liking(skill, way.taste), way.steady ? 0.92 : 1);
  if (way.rasp) Object.assign(skill, { rasp: true, roll: way.rasp });
  if (way.keen) skill.keen = way.keen;
  if (way.misread !== undefined) skill.misread = way.misread;
  if (way.long) skill.long = way.long;
  if (role) skill.shoot = [1, 1, way.dares ?? 1];
  known.set(name, skill);
  return skill;
}
// The same for the boule about to be thrown: `mine` and `theirs`, the score, and `goal`, the points that win.
export function moodOf(name, { mine, theirs, goal }, random) {
  const { way } = players[name],
    skill = skillFor(name),
    most = Math.max(mine, theirs),
    late = most >= goal - 4,
    early = most <= (goal > 7 ? 4 : 2);
  let much = late && way.late ? way.late : early && way.early ? way.early : 1;
  if (way.streaky) much *= random() < 0.5 ? 0.6 : 1.45;
  const taste = (late && way.tasteLate) || (mine > theirs && way.tasteAhead) || (mine < theirs && way.tasteBehind);
  return shaken(liking(skill, taste), much);
}
