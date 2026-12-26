// « Les 100 défis » : a mène already under way, with one right way to play it. Played from number 100 down to number 1.
// Rules and difficulty: docs/GAMEPLAY.md. The situations are measured before they enter the game: see `challenges`.
import { dist, isShot, legalAim, radius, sweetSpot } from "./physics.mjs";
import { measures } from "./cent-mesures.mjs";
import { automatic, pathBlocked, points, ranking, throwBall } from "./game.mjs";

const me = 0, // player and team: Les Cigales
  them = 1,
  // Everyone plays with the same boules, those of the Milieu, as in a tête-à-tête.
  kit = 1,
  origin = { x: 0, z: 1.05 };
export const first = 100; // the first challenge to play, and how many there are

// Boules on the ground, in centimetres from the jack: to the right, then behind it (in front of it when negative).
const own = (x, z) => [me, x, z],
  opp = (x, z) => [them, x, z];
// Goals.
const gain = (n) => ({ kind: "gain", n, text: n > 1 ? `Marque ${n} points` : "Prends le point" }),
  near = (cm, n = 1) => ({
    kind: "near", cm, n,
    text: n > 1 ? `Arrête ${n} boules à moins de ${cm} cm du but` : `Arrête une boule à moins de ${cm} cm du but`,
  });
// What to play, from the ground as the player finds it. Each one returns the choices that are right (see `choiceOf`).
const roll = () => ["pointe", "roule"],
  lob = () => ["porte"],
  any = () => ["pointe", "roule", "porte"],
  rivals = (g) => ranking(g).filter((p) => p.team === them),
  ours = (g) => ranking(g).filter((p) => p.team === me),
  // Both ways to shoot. The raspaille only counts when nothing lies on its way.
  hit = (g, p) => ["tire:" + p.id, ...(pathBlocked(g, p) ? [] : ["raspe:" + p.id])],
  // The best opposing boule, as long as it is that close to the jack (cm) and better placed than ours.
  shoot = (cm, then) => (g) => {
    const [rival] = rivals(g);
    return rival && rival.d < cm / 100 && !(ours(g)[0]?.d < rival.d) ? hit(g, rival) : then(g);
  },
  // A boule in particular, until it is gone (over 20 cm away), then something else.
  target = (id, then) => (g) => {
    const was = layout(challengeOf(g.cent.n)).find((p) => p.id === id), now = g.balls.find((p) => p.id === id);
    return now && dist(now, was) < 0.2 ? hit(g, now) : then(g);
  };

const pair = (...ids) => (g) => {
  const list = ids.flatMap((id) => target(id, () => [])(g));
  return list.length ? list : roll();
};

export const tiers = [
  { name: "Lire la donnée", note: "Où faire tomber ta boule, et avec quel lancer." },
  { name: "Pointer ou tirer", note: "Deux coups possibles, un seul qui vaut le coup." },
  { name: "Attaque placée", note: "Tu tiens la mène : fais-la payer." },
  { name: "Défense", note: "Perdre un point, pas trois." },
  { name: "Jouer contre l’autre", note: "Il lui reste des boules, et il s’en sert." },
  { name: "Terrains hostiles", note: "Ça penche, ça saute, ça freine." },
  { name: "Pièges géométriques", note: "Le chemin direct est fermé." },
  { name: "Moins de boules que l’autre", note: "Compter avant de lancer." },
  { name: "Chirurgie du but", note: "Le but aussi peut bouger." },
  { name: "Légende", note: "Une boule, un score, personne ne respire." },
];
// `d`: metres from the circle to the jack, `x`: how far (m) it lies from the axis. `soil`: seed of the ground.
const LIST = [
  // Lire la donnée
  {
    name: "Le tour de chauffe",
    map: "candou", soil: 11, d: 6.5, boules: 2, b: [], goal: near(50), right: any,
    text: "Personne sur le terrain. Deux boules pour te mettre en main.",
    hints: ["Le but n’est pas l’endroit à viser : ta boule roule encore après sa chute.", "Fais-la tomber un bon pas avant le but, elle finira le chemin toute seule."],
    why: "On vise l’endroit où la boule tombe, jamais le but. Le reste, c’est la roulade.",
  },
  {
    name: "La Ciotat, ça roule",
    map: "finale", soil: 14, d: 6.5, boules: 1, b: [opp(45, 30)], goal: gain(1), right: roll,
    text: "L’adversaire tient le point, à une bonne main du but. Le passage est propre.",
    hints: ["Ici le sol est dur et rapide : la boule file plus loin qu’ailleurs.", "Rien sur le passage : pas besoin de passer par-dessus. Donne court et laisse rouler."],
    why: "Passage propre et sol rapide : une boule qui roule, tombée court, est le coup le plus sûr.",
  },
  {
    name: "Le sol te pousse",
    map: "finale", soil: 12, d: 7, boules: 1, b: [], goal: near(45), right: roll,
    text: "Une seule boule, sur un sol lisse et rapide.",
    hints: ["Regarde où tombe ta boule, puis où elle s’arrête : l’écart est grand ici.", "Porter loin sur un sol dur, ça rebondit. Tombe plus tôt."],
    why: "Plus le sol est rapide, plus la donnée est loin du but.",
  },
  {
    name: "Boule devant, boule d’argent",
    map: "candou", soil: 15, d: 6, boules: 1, b: [own(0, -60), opp(45, 30)], goal: gain(1), right: roll,
    text: "Ta première boule est restée courte, pile dans l’axe. L’adversaire a le point.",
    hints: ["Cette boule devant, elle est à toi. Et si elle te rendait service ?", "Roule droit dessus : poussée, elle avance vers le but."],
    why: "Une boule à soi devant le but n’est pas ratée : en la poussant, on prend le point avec elle.",
  },
  {
    name: "Le champ de mines",
    map: "vague", soil: 16, d: 6.2, boules: 1, b: [opp(50, 20), opp(-52, -14)], goal: gain(1), right: lob,
    text: "Le terrain vague. Regarde bien par terre avant de lancer.",
    hints: ["Compte ce qu’il y a au sol entre toi et le but.", "Ce qui dérange au ras du sol ne dérange pas en l’air."],
    why: "Sur un mauvais sol, la portée passe au-dessus de ce qui dévie les boules.",
  },
  {
    name: "Huit mètres",
    map: "candou", soil: 16, d: 8, boules: 1, b: [], goal: near(55), right: roll,
    text: "Le but s’éloigne. Une boule, un sol rapide.",
    hints: ["Plus la boule tombe loin, plus la main compte.", "À cette distance, tombe tôt et laisse le sol travailler."],
    why: "De loin, une boule qui roule pardonne plus qu’une portée.",
  },
  {
    name: "Porte fermée",
    map: "finale", soil: 19, x: -0.6, d: 6, boules: 1, b: [opp(-4, -70), opp(9, -48), opp(-22, -45), opp(45, 25)], goal: gain(1), right: lob,
    text: "Trois boules adverses ferment le passage. Il te reste une boule.",
    hints: ["Au ras du sol, il n’y a pas de trou assez large.", "Le but n’est pas loin : c’est là que passer par-dessus vaut le coup."],
    why: "Passage bouché et but à 6 m : c’est la place de la portée.",
  },
  {
    name: "La longue",
    map: "port", soil: 18, d: 9.5, boules: 1, b: [], goal: near(80), right: roll,
    text: "Le but est presque à 10 m, et le Vieux-Port est plein de cailloux.",
    hints: ["À cette distance, une portée est un pari.", "Cherche une ligne sans tache grise et laisse rouler."],
    why: "À 10 m, on ne cherche pas l’exploit : on roule, et on arrive dans la zone.",
  },
  {
    name: "Encore plus fermée",
    map: "finale", soil: 13, x: 0.5, d: 6, boules: 1, b: [opp(3, -70), opp(-9, -48), opp(21, -46), opp(48, 32)], goal: gain(1), right: lob,
    text: "Un paquet dans l’axe. L’adversaire a le point derrière.",
    hints: ["Tirer dans le paquet déplace une boule, pas les autres.", "Il reste un seul chemin, et il est en l’air."],
    why: "Un tir n’ouvre qu’une porte sur trois. La portée les passe toutes.",
  },
  {
    name: "Deux sur trois",
    map: "finale", soil: 20, d: 7, boules: 3, b: [], goal: near(40, 2), right: roll,
    text: "Trois boules, et il faut en placer deux. Garde la même donnée.",
    hints: ["Ta première boule a laissé un trou : il te dit où elle est tombée.", "Corrige un peu à chaque fois, ne change pas de lancer."],
    why: "Répéter le même lancer et corriger d’un rien : c’est tout le métier de pointeur.",
  },
  // Pointer ou tirer
  {
    name: "Il t’attend",
    map: "port", soil: 21, d: 7, boules: 1, b: [opp(45, 35)], goal: gain(1), right: roll,
    text: "L’adversaire est seul, à une main et demie du but. Une boule.",
    hints: ["Si tu chasses sa boule, qui a le point ?", "Il y a de la place entre sa boule et le but."],
    why: "Une boule loin du but se reprend en pointant. La tirer ne laisse rien au sol.",
  },
  {
    name: "Collée",
    map: "candou", soil: 22, d: 6.5, boules: 1, b: [opp(6, 2), own(-30, 20)], goal: gain(1), right: shoot(30, roll),
    text: "Sa boule touche presque le but. La tienne n’est pas loin.",
    hints: ["Faire mieux que ça en pointant ? Il ne reste pas la place d’une boule.", "Et si sa boule n’était plus là, à qui serait le point ?"],
    why: "Boule collée et boule à soi derrière : on tire, et le point change de main.",
  },
  {
    name: "À neuf mètres",
    map: "port", soil: 23, d: 9, boules: 1, b: [opp(45, 40), own(-60, 50)], goal: gain(1), right: roll,
    text: "À 9 m, sa boule te nargue. La tienne attend plus loin.",
    hints: ["De si loin, combien de tirs sur dix touchent ?", "Sa boule laisse de la place. Beaucoup de place."],
    why: "À 9 m, un tir est rare. Quand la boule adverse laisse la place, on pointe.",
  },
  {
    name: "D’abord, puis",
    map: "candou", soil: 26, d: 7, boules: 2, b: [opp(5, 1)], goal: gain(1), right: shoot(25, roll),
    text: "Sa boule est collée au but, et tu n’as rien au sol. Deux boules.",
    hints: ["Deux boules, ce sont deux rôles.", "Fais le ménage, puis place-toi."],
    why: "Tirer puis pointer : la première boule ouvre, la seconde marque.",
  },
  {
    name: "Les deux gardiens",
    map: "port", soil: 25, d: 7, boules: 1, b: [opp(30, 20), opp(-32, 18), own(0, 60)], goal: gain(1), right: roll,
    text: "Une boule adverse de chaque côté du but. Une boule.",
    hints: ["Si tu en chasses une, l’autre a encore le point.", "Entre les deux, c’est ouvert."],
    why: "Tirer ne sert que si la boule d’après est à toi. Ici, la seconde gardait le point.",
  },
  {
    name: "Collée à huit mètres",
    map: "candou", soil: 29, d: 8, boules: 2, b: [opp(5, 0), own(-38, -15)], goal: gain(1), right: shoot(30, roll),
    text: "Encore une boule collée, mais plus loin. Deux boules pour t’en sortir.",
    hints: ["Tu as une boule bien placée : elle attend que la voie soit libre.", "Tu as droit à une erreur au tir, pas à deux."],
    why: "Avec deux boules et une déjà placée, on peut tirer deux fois.",
  },
  {
    name: "Sang-froid",
    map: "finale", soil: 24, d: 7, boules: 1, b: [opp(-5, 3), own(-32, 0)], goal: gain(1), right: shoot(30, roll),
    text: "Même histoire, sol dur, une seule boule.",
    hints: ["Ne change pas d’avis parce qu’il ne reste qu’une boule.", "Sur ce sol dur, un tir trop court saute par-dessus."],
    why: "Le bon choix ne change pas avec la pression. Sur un sol dur, on tire plein fer.",
  },
  {
    name: "La forteresse",
    map: "candou", soil: 28, d: 6, boules: 1, x: 0.7, b: [opp(2, -82), opp(-10, -60), opp(20, -59), opp(5, -62), opp(-60, 18)], goal: gain(1), right: lob,
    text: "Quatre boules devant. Celle qui a le point est dans le tas.",
    hints: ["Tire celle qui a le point : la suivante est à peine plus loin.", "Le but est proche, et rien ne le couvre par le haut."],
    why: "Quand toutes les boules adverses se valent, en chasser une ne change rien. On passe par-dessus.",
  },
  {
    name: "Pas celle-là",
    map: "port", soil: 27, d: 7, boules: 1, b: [opp(10, 0), own(9, -45), own(-34, 8)], goal: gain(2), right: shoot(30, roll),
    text: "Sa boule a le point. Une des tiennes est juste devant elle.",
    hints: ["Un tir au ras du sol emporterait ta propre boule.", "Il faut deux points : tes deux boules doivent rester là."],
    why: "Au fer, on passe par-dessus sa propre boule. À la raspaille, on l’emporte.",
  },
  {
    name: "Deux points ou rien",
    map: "port", soil: 30, d: 6.8, boules: 3, b: [opp(6, 6), opp(-55, 40)], goal: gain(2), right: shoot(25, roll),
    text: "Sa boule est collée. Trois boules, et deux points à marquer.",
    hints: ["Combien de points marques-tu si sa boule reste là ?", "Commence par ce qui bloque tout, puis place."],
    why: "Tirer, pointer, pointer : l’ordre compte autant que le geste.",
  },
  // Attaque placée
  {
    name: "Du monde au balcon",
    map: "candou", soil: 31, d: 7, boules: 2, b: [own(12, 3), opp(60, 40)], goal: gain(3), right: roll,
    text: "Tu as déjà le point. Deux boules pour en marquer trois.",
    hints: ["Rien ne te gêne : ne dérange pas ce qui marche.", "Deux boules bien rangées, loin de la tienne."],
    why: "Quand on tient la mène, on ajoute. Tirer viderait le terrain.",
  },
  {
    name: "Trois qui attendent",
    map: "port", soil: 32, d: 7, boules: 1, b: [opp(20, 12), own(-35, 10), own(30, 40), own(-10, -45)], goal: gain(3), right: shoot(40, roll),
    text: "Une boule adverse gâche tout. Trois des tiennes attendent. Une boule.",
    hints: ["Il n’a qu’une boule au sol. Compte les tiennes juste derrière.", "Un point de plus, ou trois d’un coup ?"],
    why: "Une seule boule adverse devant trois des tiennes : le tir attaque, il ne défend pas.",
  },
  {
    name: "La haie",
    map: "candou", soil: 34, d: 6, boules: 1, b: [own(10, 8), opp(0, -72), opp(-17, -69), opp(17, -70)], goal: gain(2), right: lob,
    text: "Tu as le point. Trois boules adverses barrent le passage. Une boule pour le deuxième point.",
    hints: ["Pousser dans la haie, c’est la rapprocher du but.", "Le but est à 6 m, et l’arrivée est libre."],
    why: "Pour ajouter derrière un barrage, la portée évite de tout remuer.",
  },
  {
    name: "Marche sur des œufs",
    map: "candou", soil: 35, d: 7.5, boules: 2, b: [own(-12, 5), opp(45, 30), opp(58, 8), opp(50, 48)], goal: gain(3), right: roll,
    text: "Tu tiens le point. Un paquet adverse attend à droite. Deux points à ajouter.",
    hints: ["Ne va pas réveiller ce paquet.", "Le côté gauche est vide. Une boule qui roule doucement suffit."],
    why: "Ajouter sans toucher le jeu : on reste du côté libre.",
  },
  {
    name: "Le bon ordre",
    map: "finale", soil: 37, d: 6.5, boules: 2, b: [opp(9, 2), own(-30, 20), own(26, -24), opp(-90, 60)], goal: gain(3), right: shoot(30, roll),
    text: "Sa boule tient, les tiennes entourent. Deux boules, trois points.",
    hints: ["Tant que sa boule est là, tes boules au sol ne valent rien.", "Une fois la place libre, il ne manque qu’une boule."],
    why: "On chasse d’abord ce qui bloque. Le reste vaut alors des points.",
  },
  {
    name: "Garnir de loin",
    map: "port", soil: 36, d: 9, boules: 2, b: [own(15, 10), opp(80, 50)], goal: gain(3), right: roll,
    text: "Neuf mètres, tu as le point. Il faut les deux boules.",
    hints: ["De si loin, la précision au centimètre n’existe pas. En as-tu besoin ?", "Sa boule est à presque un mètre : vise la zone, pas le but."],
    why: "Quand la boule adverse est loin, il suffit d’arriver dans la zone. On joue sûr.",
  },
  {
    name: "Le point ne suffit pas",
    map: "port", soil: 33, d: 7, boules: 1, b: [own(-8, 6), opp(30, 15), own(-45, 10), own(20, 50)], goal: gain(3), right: target(3, roll),
    text: "Tu as le point, mais il en faut trois. Une boule.",
    hints: ["Une boule de plus, ça fait deux points. Pas trois.", "Regarde laquelle empêche tes autres boules de compter."],
    why: "On peut tirer en ayant le point : la deuxième boule en cachait deux des tiennes.",
  },
  {
    name: "Fais-la payer",
    map: "port", soil: 39, d: 7, boules: 2, b: [own(5, 10), opp(25, 20), own(-60, 20)], goal: gain(3), right: target(3, roll),
    text: "Tu as le point, une boule adverse au milieu des tiennes. Deux boules, trois points.",
    hints: ["Où est la boule qui coupe ton jeu en deux ?", "Après elle, il ne manque qu’un point."],
    why: "Tirer la deuxième boule, puis ajouter : c’est comme ça qu’une mène devient grosse.",
  },
  {
    name: "Les jumelles",
    map: "candou", soil: 38, d: 6.5, boules: 2, b: [opp(15, 5), opp(-22, 10), own(0, 45), own(40, -30), own(-50, 20)], goal: gain(3), right: pair(2, 3),
    text: "Deux boules adverses, mieux placées que les trois tiennes. Deux boules.",
    hints: ["En chasser une seule ne donne pas le point.", "Il y en a deux, et tu as deux boules."],
    why: "Deux boules à chasser, deux boules en main : on tire deux fois.",
  },
  {
    name: "La grosse mène",
    map: "candou", soil: 40, d: 6.5, boules: 3, b: [opp(5, -2), own(-35, 25), opp(85, 50)], goal: gain(3), right: shoot(30, roll),
    text: "Sa boule est collée. Trois boules, trois points : à toi de tout enchaîner.",
    hints: ["Tout part de sa boule.", "Tire, puis garnis. Ta boule au sol compte déjà."],
    why: "Un tir, puis deux boules bien placées : trois bons choix de suite.",
  },
];
// With what was measured (lib/cent-mesures.mjs, written by scripts/defis.mjs). `odds`: out of 100 tries of an average
// player, how many succeed after each first choice. `model`: boules that succeed, one [throw, x, z] each.
export const challenges = Object.fromEntries(LIST.map((c, i) => [first - i, { ...c, ...measures[first - i], n: first - i }]));
export const open = LIST.length; // how many are ready, from the first one
export const challengeOf = (n) => challenges[n] ?? null;
export const tierOf = (n) => Math.floor((first - n) / 10);
export const isLast = (n) => n % 10 === 1; // of its tier

// Whole millimetres: the last digits of a sine may differ between browsers.
const mm = (v) => Math.round(v * 1000) / 1000;
export function layout({ d, x = 0, b }) {
  const jack = { k: 3, player: me, x, z: mm(Math.sqrt((d + 0.25) ** 2 - x * x)), y: radius(3) };
  return [jack, ...b.map(([player, dx, dz]) => ({ k: kit, player, x: mm(x + dx / 100), z: mm(jack.z + dz / 100), y: radius(kit) }))].map(
    (p, i) => ({ ...p, id: i + 1 }),
  );
}
// `fresh`: passed for the first time, it brings experience. `fails`: tries lost so far, `astray`: those lost on a wrong
// choice. `mirror`: Dédé plays the right boules, to be watched.
export function startCent(name, n, seq = 0, { fresh = false, fails = 0, astray = 0, mirror = false } = {}) {
  const c = challengeOf(n),
    balls = layout(c);
  return {
    id: "cent-" + n + "-" + Math.random().toString(36).slice(2, 10), phase: "play", map: c.map, size: 1, host: me,
    players: [
      { name: mirror ? "Dédé" : name, bot: mirror, kit },
      { name: "Fanny", bot: true, kit },
    ],
    turn: me, startTurn: me, lead: me, call: false, tie: false,
    score: [0, 0], left: [c.boules, c.theirs ?? 0], history: [], round: 1, origin,
    seq: Math.max(seq, balls.length) + 1,
    balls, holes: [], soil: c.soil, last: null, result: null,
    cent: { n, fresh, fails, astray, choices: [], ...(mirror && { mirror, name }) },
  };
}
// The choice behind a throw, whatever the hand did of it: « pointe », « porte », « roule », or « tire » and « raspe » with
// the opposing boule aimed at, or « but » for the jack. Nobody means to shoot their own boules: the marker is just beside.
export function choiceOf(balls, aim) {
  if (!isShot(aim.style)) return { 0: "pointe", 1: "porte", 4: "roule" }[aim.style];
  const [target] = balls.filter((p) => p.k === 3 || p.player === them).map((p) => ({ p, d: dist(p, aim) })).sort((a, b) => a.d - b.d);
  if (!target || target.d > 0.35) return "vide";
  return target.p.k === 3 ? "but" : (aim.style === 2 ? "tire:" : "raspe:") + target.p.id;
}
export const rightOf = (g) => challengeOf(g.cent.n).right(g);
// A first choice that succeeds almost as often as the best one is right too.
const close = 0.85;
function isGood(g, choice) {
  const { odds } = challengeOf(g.cent.n);
  const right = rightOf(g),
    // The raspaille, wherever it does as well as the shot au fer.
    [kind, id] = choice.split(":");
  if (kind === "raspe" && right.includes("tire:" + id) && odds?.[choice] >= close * odds?.["tire:" + id]) return true;
  return right.includes(choice) || (!g.cent.choices.length && odds?.[choice] >= close * bestOdds(g.cent.n));
}
export const bestOdds = (n) => Math.max(...Object.values(challengeOf(n).odds ?? { none: 101 }));
const placed = (g, cm) => ours(g).filter((p) => p.d <= cm / 100).length;
// Where the challenge stands: null while it is open.
export function outcomeOf(g) {
  const { goal } = challengeOf(g.cent.n),
    over = g.phase !== "play";
  if (goal.kind === "near") {
    const done = placed(g, goal.cm);
    return done >= goal.n ? true : over || done + g.left[me] < goal.n ? false : null;
  }
  if (!over) return null;
  const n = (t) => (g.result.team === t ? g.result.n : 0);
  return goal.kind === "gain" ? n(me) >= goal.n : n(them) <= goal.n;
}
export function performCent(g, { action, aim: raw, shoot, mirror = false }, random) {
  if (action === "again" && g.phase !== "play") {
    const { players, cent, seq } = g,
      next = startCent(cent.name ?? players[0].name, cent.n, seq, { ...cent, ...triesOf(g), fresh: cent.fresh && (cent.mirror || !outcomeOf(g)), mirror });
    // The boules and the level of the player stay. Dédé borrows them.
    next.players[0] = { ...players[0], name: next.players[0].name, bot: mirror };
    Object.assign(g, { rond: g.rond, gone: [] }, next);
    return;
  }
  if (g.phase !== "play") throw new Error("Le défi est terminé.");
  if (action === "call") {
    if (shoot && !rivals(g).length) throw new Error("Il n’y a pas de boule à tirer.");
    g.call = shoot === true;
    return;
  }
  if (action !== "throw") throw new Error("Ce n’est pas le moment.");
  if (g.turn === me) {
    const aim = legalAim(g, raw),
      choice = choiceOf(g.balls, { ...aim, style: raw.style });
    if (isShot(raw.style) && !rivals(g).length) throw new Error("Il n’y a pas de boule à tirer.");
    const good = isGood(g, choice),
      // The right throw, on another boule than the right one.
      astray = !good && isShot(raw.style) && rightOf(g).some((c) => c.split(":")[0] === choice.split(":")[0]);
    g.cent = { ...g.cent, choices: [...g.cent.choices, { choice, good, ...(astray && { astray }) }] };
  }
  throwBall(g, raw, random);
  if (g.phase === "play" && outcomeOf(g) !== null) {
    g.result = { ...points(g), reason: "Objectif" };
    g.phase = "end";
  }
}
// Every boule was the right choice, whatever became of it.
export const wise = ({ cent }) => cent.choices.length > 0 && cent.choices.every((c) => c.good);
// Tries lost so far, this one included. Watching Dédé is not a try.
export function triesOf(g) {
  const { fails, astray, mirror } = g.cent,
    lost = !mirror && g.phase !== "play" && !outcomeOf(g);
  return { fails: fails + lost, astray: astray + (lost && !wise(g)) };
}
// The boules of the model, both gauges in the middle.
export const modelAim = ([style, x, z]) => ({ style, x, z, line: 0, error: sweetSpot(kit, style, Math.hypot(x, z)) });
export const botAim = (g) => (g.cent.mirror && g.turn === me ? modelAim(challengeOf(g.cent.n).model[g.cent.choices.length]) : automatic(g));
// The right throw can be watched once the challenge is passed, or after that many tries.
export const patience = 3;
// The clue to give after a lost try, one more each time the choice was wrong. None when the choice was right.
export function hintOf(g) {
  const { hints } = challengeOf(g.cent.n);
  return wise(g) ? null : hints[Math.min(triesOf(g).astray, hints.length) - 1];
}
// How often an average player succeeds after the first boule played, or null when nobody would try that.
export const chanceOf = ({ cent: { n, choices } }) => challengeOf(n).odds?.[choices[0]?.choice] ?? null;

// Progress: how many challenges are passed, one by one, and the ones where every choice was right (`stars`), as 25
// hexadecimal digits: the first bit is number 100.
export const passedOf = (n) => (Number.isInteger(n) && n > 0 ? Math.min(n, first) : 0);
export const nextOf = (passed) => first - passed;
export const rankOf = (passed) => (passed ? first + 1 - passed : null);
export const rankText = (rank) => (rank === 1 ? "1er" : rank + "e");
const digits = first / 4;
export const starsOf = (value) => (typeof value === "string" && new RegExp(`^[0-9a-f]{${digits}}$`).test(value) ? value : "0".repeat(digits));
export const joinStars = (a, b) => [...starsOf(a)].map((d, i) => (parseInt(d, 16) | parseInt(starsOf(b)[i], 16)).toString(16)).join("");
export const hasStar = (stars, n) => Boolean(parseInt(starsOf(stars)[Math.floor((first - n) / 4)], 16) & (8 >> ((first - n) % 4)));
export const withStar = (stars, n) => {
  const i = first - n;
  return joinStars(stars, [..."0".repeat(digits)].map((d, k) => (k === Math.floor(i / 4) ? (8 >> (i % 4)).toString(16) : d)).join(""));
};
export const countStars = (stars) => [...starsOf(stars)].reduce((n, d) => n + ((parseInt(d, 16).toString(2).match(/1/g) ?? []).length), 0);
