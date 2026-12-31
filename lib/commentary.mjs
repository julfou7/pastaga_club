import { isLaidOut } from "./solo.mjs";
import { isRaspe, limits } from "./calls.mjs";
import { causeOf } from "./cause.mjs";
import { badChoice } from "./choice.mjs";
import { alone as spoken, callable, opponent, recordings, roasts, serious, several, spellings } from "./commentary-lines.mjs";
import { atBlow, lasting, playOf, reveal, ring, whenOf } from "./commentary-live.mjs";
import { changesOf, guessOf, jackHintsOf, jackShotOf, lost, pronosOf, situationsOf, swingOf } from "./commentary-story.mjs";
import {
  boulesOf, forcerOf, goalOf, goals, jack, laneBlocked, memoryOf, points, ranking, remaining, teams, turnTime, votersOf, votesOf, wasForced,
  roleOf,
} from "./game.mjs";
import { faceOf } from "./jacks.mjs";
import { chances as chancesOf, isRated, isTelling } from "./odds.mjs";
import { dist, gap, isShot } from "./physics.mjs";
import { tally } from "./stats.mjs";
import { ringNews } from "./news.mjs";
import { phrases } from "./reactions.mjs";
import { shots, total } from "./tir.mjs";
import { verdictOf } from "./verdict.mjs";

// Toutes les répliques, par nom de fichier dans public/sons/voix.
export const lines = {};
const options = {};
function record(key, takes) {
  options[key] = takes.map((text, i) => {
    const id = `${key}-${i + 1}`;
    lines[id] = text;
    return id;
  });
}
for (const [moment, takes] of Object.entries(recordings)) record(moment, takes);
for (const [name, { bien, mal }] of Object.entries(roasts)) {
  record(`${name}-bien`, bien);
  record(`${name}-mal`, mal);
}
// Deux phrases d'une autre situation comptent aussi les points d'une mène.
options.compte2.push("deux-2");
options.compte3.push("solo3-2");
const idsOf = (list) => new Set(Object.entries(list).flatMap(([key, takes]) => takes.map((n) => `${key}-${n}`)));
const seriousIds = idsOf(serious), severalIds = idsOf(several), opponentIds = idsOf(opponent);
const isSerious = (id) => seriousIds.has(id);
// « Jo le Bar » devient « jo-le-bar ».
const slug = (name) =>
  name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
for (const name of callable) {
  lines[`appel-${slug(name)}-bien`] = `Oh, ${name} !`;
  lines[`appel-${slug(name)}-mal`] = `Aïe, ${name}…`;
}
for (const name of spoken) {
  lines[`prenom-${slug(name)}-bien`] = `${name} !`;
  lines[`prenom-${slug(name)}-mal`] = `${name}…`;
}

// Chaque score possible, sans nom d'équipe puis avec. Une équipe rebaptisée garde le premier.
const numbers = "zéro un deux trois quatre cinq six sept huit neuf dix onze douze treize".split(" "),
  said = (n) => numbers[n][0].toUpperCase() + numbers[n].slice(1),
  recordedTeams = { "Les Cigales": "cigales", "Les Fadas": "fadas" };
for (let high = 1; high <= goals[0]; high++) {
  if (high < goals[0]) lines[`score-${high}-${high}`] = `${said(high)} partout.`;
  for (let low = 0; low < high; low++) {
    const score = `${said(high)} à ${numbers[low]}`;
    lines[`score-${high}-${low}`] = `${score} !`;
    for (const [team, id] of Object.entries(recordedTeams)) {
      const name = team.replace("Les ", ""),
        won = `${score}, victoire des ${name} !`;
      lines[`score-${id}-${high}-${low}`] = high === goals[0] ? won : `${score}, pour les ${name}.`;
      if (high === goals[1]) lines[`score-${id}-${high}-${low}-fin`] = won;
    }
  }
}

function outcome({ phase, score, result, goal, defi, last }) {
  // Le défi ne donne qu'un essai et compte uniquement les points du joueur.
  if (defi && (result.team !== 0 || result.n < 1)) return "defi-zero";
  if (defi && result.n >= defi.most) return "defi-max";
  const target = goalOf(goal);
  if (phase === "won") {
    if (score.includes(0) && target === 13) return "fanny";
    if (last.call === "carreau" && result.reason === "Mesure" &&
        last.actor % 2 === result.team && points({ balls: last.before }).team !== result.team)
      return "balle-match";
    if (score.includes(target - 1)) return "victoire";
    return target === 7 ? "sept" : "treize";
  }
  if (result.reason === "But nul") return result.n > 0 ? "but-nul-points" : "but-nul";
  if (result.n < 1 || result.team < 0) return "nulle";
  if (score[0] === score[1]) return target === 13 && score[0] === 12 ? "douze-partout" : "egalite";
  if (score[result.team] === target - 1) return target === 7 ? "six" : "douze";
  return [null, "un", "deux", "trois", "quatre"][result.n] ?? "grosse";
}

function shot({ last, balls }, tookPoint, stillBehind) {
  switch (last.call) {
    case "palet":
    case "casquette":
    case "contre":
    case "trou":
    case "chien":
      return last.call;
  }
  if (last.hit !== "hit") return null;
  const chased = last.before.filter((b) => {
    if (b.k === 3 || b.player % 2 === last.actor % 2) return false;
    const now = balls.find((p) => p.id === b.id);
    return !now || dist(now, b) > limits.driven;
  });
  if (!chased.length) return null;
  if (chased.length === 2) return "double";
  if (tookPoint) return "tir-reprise";
  return stillBehind ? "reste" : "frappe";
}

// Un tir réussi, d'après ce que le choc montre : une boule d'en face chassée. Sans dire à qui est le point.
const strikes = new Set(["carreau", "palet", "contre", "double", "frappe"]);
export function strikeOf(g) {
  const { last, tir, result } = g;
  if (!last || last.k === 3 || !isShot(last.aim.style)) return null;
  // Au tir de précision, la boule sort du cercle à partir de 3 points. Le bouchon a sa propre phrase.
  if (tir && (!(result?.points >= 3) || last.before.find((b) => b.id === tir.target)?.k === 3)) return null;
  const seen = last.call === "carreau" ? "carreau" : tir ? (last.call ?? "frappe") : shot(g, false, false);
  return strikes.has(seen) ? seen : null;
}

// Un tir qui mérite un compliment : son équipe a le point, et la mène n'y perd rien. Un but nul n'en mérite pas sans points.
const crowned = new Set(["carreau", "palet"]);
function isEarned(g) {
  const v = verdictOf(g);
  return !v || (!v.worse && v.now > 0);
}
// Une boule d'en face touchée, qui n'a bougé que de quelques centimètres.
const nudged = ({ last, balls }) =>
  last.hit === "hit" && !last.call && last.before.some((b) => {
    const now = b.k !== 3 && b.player % 2 !== last.actor % 2 && balls.find((p) => p.id === b.id);
    return now && dist(now, b) >= limits.casquette && dist(now, b) <= limits.driven;
  });

// Points sur 100 à partir desquels une série est belle, ou en dessous desquels elle est ratée.
const series = { good: 50, poor: 20 };
// Le tir de précision note une cible, jamais une mène, même au 20e tir.
function precision(g) {
  const { phase, last, result, tir } = g;
  if (phase !== "end" || !result) return null;
  // The end of a level is not the end of a series.
  if (!tir.level && tir.marks?.length === shots)
    return total(g) >= series.good ? "tir-fin-haut" : total(g) < series.poor ? "tir-fin-bas" : "tir-fin";
  if (!result.points && last.call === "trou") return "trou";
  if (!(result.points >= 3)) return null;
  if (result.points === 3) return "solo3";
  if (last.before.find((b) => b.id === tir.target)?.k === 3) return "solo-but";
  if (last.call === "carreau" || last.call === "palet") return last.call;
  return "solo5";
}

// Après l'arrêt de toutes les boules, le verdict prime toujours sur le geste.
export function momentOf(g) {
  const { last } = g;
  if (!last || last.k === 3) return null;
  if (g.tir) return precision(g);
  // Un défi se joue sur un coup : c’est lui que Dédé raconte, pas la marque.
  if (g.result && !g.cent) return outcome(g);
  const j = jack(g);
  if (!j) return null;
  const team = last.actor % 2,
    prev = { balls: last.before },
    before = points(prev),
    after = points(g),
    tookPoint = before.team === 1 - team && after.team === team,
    stillBehind = before.team === 1 - team && after.team === before.team,
    winning = (p) => p.n > 0 && g.score[p.team] + p.n >= goalOf(g.goal),
    saved = before.team === 1 - team && winning(before) && !(stillBehind && winning(after)),
    chance = after.team === team && winning(after) && !(before.team === team && winning(before));
  const shooting = isShot(last.aim.style);
  if (shooting && last.call === "carreau")
    return tookPoint && (saved || chance) ? "place" : "carreau";
  if (last.call === "biberon") return "biberon";
  if (chance && last.before.length > 1) return "gagne";
  if (saved) return "defense";
  const oldJack = jack(prev);
  if (oldJack && dist(j, oldJack) >= 0.35) return "bouchon";
  if (shooting) return shot(g, tookPoint, stillBehind);

  if (last.call === "nari") return "nari";
  const order = ranking(g),
    mine = order.find((p) => p.id === last.id),
    rival = order.find((p) => p.team !== team);
  if (!mine) return last.call === "dehors" ? "dehors" : null;
  if (last.before.length === 1 && mine.d < 0.18 &&
      remaining(g, 0) + remaining(g, 1) === 2 * boulesOf(g) - 1) return "entame";
  if (tookPoint && mine === order[0] && last.call === "bec") return "bec";
  // Un point ajouté doit vraiment compter et le camp doit déjà avoir eu le point.
  if (before.team === team && after.team === team && after.n === before.n + 1 &&
      order.indexOf(mine) < after.n) {
    return after.n === 2 ? "rajout2" : after.n === 3 ? "rajout3" : "rajout";
  }
  if (!rival || mine !== order.find((p) => p.team === team)) return null;
  const margin = mine.d - rival.d;
  if (Math.abs(margin) < 0.02) return "serre";
  if (tookPoint) return mine.d < 0.1 ? "belle" : "reprise";
  if (!stillBehind || mine.d > 0.75) return null;
  if (margin < 0.1) return "manque";
  // Court ou long par rapport au rond, seulement dans l'axe du bouchon.
  if (Math.abs(mine.x - j.x) > 0.22) return null;
  const depth = dist(mine) - dist(j);
  return depth < -0.2 ? "court" : depth > 0.2 ? "long" : null;
}

// Le genre de raté d'une boule, ou null si elle a servi. Au point, il faut finir à plus de 50 cm sans avoir le point.
const astray = 0.5;
export function slipOf(g) {
  const { last, balls } = g;
  // Un tir dans le vide qui prend quand même le point a servi.
  if (isShot(last.aim.style)) return (!last.hit || last.call === "trou") && !verdictOf(g)?.took ? "trou" : null;
  const mine = balls.find((b) => b.id === last.id),
    j = jack(g);
  if (!mine) return "dehors";
  if (!j || dist(mine, j) <= astray || points(g).team === last.actor % 2) return null;
  const depth = dist(mine) - dist(j);
  return depth < -0.2 ? "court" : depth > 0.2 ? "long" : "écart";
}

// Une boule dont personne ne dirait « ratée » : un tir qui chasse une boule d'en face ou prend le point, sans aggraver la
// mène ; une boule pointée à 50 cm au plus si son équipe a le point, à 30 cm sinon.
const neat = 0.3;
function isClean(g, strike) {
  const { last, balls } = g,
    v = verdictOf(g);
  if (v) return !v.worse && (Boolean(strike) || v.took);
  const mine = balls.find((b) => b.id === last.id),
    j = jack(g);
  return Boolean(mine && j) && gap(mine, j) <= (points(g).team === last.actor % 2 ? astray : neat);
}

// Pour chaque genre de raté, les phrases « cause- » qui disent vrai selon la cause trouvée.
const causes = {
  court: { donnee: [1], force: [2], lent: [3], caillou: [4], passage: [5], mou: [6] },
  long: { donnee: [1], force: [2], rapide: [3], pente: [5] },
  écart: { caillou: [1], ligne: [2], pente: [3] },
  trou: { devant: [1], dessus: [2], ligne: [3] },
};
// Un tir au fer qui effleure : la boule visée a bougé, sans partir.
const grazed = ({ last, balls, tir }) =>
  !tir && last.aim.style === 2 && last.hit === "hit" && !last.call && last.before.every((b) => {
    const now = balls.find((p) => p.id === b.id);
    return now && dist(now, b) <= limits.driven;
  });

// Les constats qui laissent leur place à un indice.
const plain = new Set(["reprise", "rajout", "rajout2"]);
const highlights = new Set(["carreau", "place", "biberon", "double", "gagne", "defense", "bec", "palet", "live-perdu"]);
// Ce qui permet de féliciter ou de chambrer celui qui vient de jouer.
const fine = new Set(["carreau", "place", "palet", "double", "biberon", "bec", "belle", "reprise", "frappe", "tir-reprise", "solo5"]),
  poor = new Set(["trou", "trou-encore", "chien", "casquette", "nari", "dehors", "court", "long", "manque"]);
// Une chance sur n, d'après l'état de la partie.
// Les phrases sur une sacoche (« plage- »), selon celle du joueur.
const bagLines = { "sac-valisette": [7, 8], "sac-chaussette": [9, 10, 11] };
const odds = { roast: 2, shortRoast: 4, call: 4, role: 2, gang: 9, team: 2, streak: 2, farewell: 2, tension: 2, beaten: 2, broken: 2,
  vary: 2, beach: 2, figures: 2, average: 3, remark: 2, notebook: 3, aside: 2, chatter: 4, lastBoule: 2, reply: 2, profile: 2, name: 2, cause: 2, praise: 6, boast: 2 };
// Un tir qui aggrave la mène ou laisse le point en face : ce qu'on voit au choc, sans un compliment.
const sober = { frappe: [4, 5], "cri-tir": [2, 3, 4], double: [2], reste: [1, 2] },
  // Le même, boules arrêtées : ni bravo, ni raté complet.
  mild = ["reste-1", "reste-2", "cri-rate-5", "cri-rate-8"],
  lucky = { chien: [1, 3, 4] };
// Le jugement d'un tir, boules arrêtées. La chance : il n'a chassé personne, et il prend le point.
const luck = ["emoji-chatte-1", "emoji-chatte-3", "apres-13"],
  judged = new Set(["tir-reprise", "reste"]);
// Un cri à la place d'une phrase entière, selon le geste. La suite se dit boules arrêtées.
const cries = {
  frappe: "cri-tir", belle: "cri-beau", reprise: "cri-beau", bec: "cri-beau",
  trou: "cri-rate", dehors: "cri-rate", court: "cri-rate", long: "cri-rate", nari: "cri-rate",
  manque: "cri-cote", chien: "cri-chien",
};
// Une chance sur n aussi : un cri, la suite du coup après une phrase entière, la situation, un pari.
const chances = { cry: 2, follow: 3, change: 8, situation: 6, bet: 8, doom: 4, judge: 2 };
// Une chance sur n, à chaque vote d'une équipe. Le premier désaccord de la partie se remarque toujours.
const polls = { "vote-tir": 4, "vote-desaccord": 2, "vote-accord-tir": 3, "vote-accord-point": 6, "vote-sais-pas": 2, "vote-personne": 1 },
  pollSpacing = 5; // numéros de lancer entre deux de ces phrases. Le tir forcé, lui, se commente toujours.
const idle = { from: 2, every: 6 }; // lancers avant la première histoire, puis entre deux
const pronos = { most: 3, every: 2 }; // phrases sur les chances de gagner dans une partie, sans la fin, et mènes entre deux
const comeback = 5, // retard rattrapé par les vainqueurs
  blank = { 13: 7, 7: 4 }; // points du camp d'en face pour se moquer d'un zéro

// Écart à partir duquel Dédé s'ennuie et part au bar, puis celui qui le fait revenir.
const boring = { 13: 5, 7: 4 }, lively = 2;

// Ce qu'il faut avoir vu avant de sortir un chiffre ou de juger quelqu'un.
const spacing = 4, // lancers entre deux statistiques
  hailing = 20, // numéros de lancer entre deux phrases qui disent un prénom, quel que soit le joueur
  warning = 15, // et entre deux fois la même mise en garde
  buckets = [10, 20, 30, 40, 50, 60], // moyennes enregistrées, en cm
  known = { boules: 40, shots: 15, form: 3 }; // boules, tirs et parties de suite avant de parler du profil
// La moyenne enregistrée la plus proche, en cm, si « à peu près » reste vrai.
const bucketOf = (cm) => buckets.find((b) => Math.abs(b - cm) <= Math.max(2, b * 0.12));
const ratio = (a, b) => (b ? a / b : 0),
  mean = (list) => ratio(list.reduce((a, b) => a + b, 0), list.length);
const sameSide = (a, b) => a.length === b.length && [...a].sort().join("|") === [...b].sort().join("|");
// Les mots du chat que Dédé reconnaît.
const words = [
  ["chatte", /\b(chatte|chatt?eu[xr]|cocu|moule|chance|chanceu[xs])/],
  ["rire", /\b(mdr+|ptdr+|lol|x+d+|(ah|ha){2,}h?|haha|hihi)\b|😂|🤣/],
  ["sante", /\b(sante|pastis|apero|ricard|tchin|biere|pastaga)\b/],
  ["sieste", /\b(dors|dodo|depeche|long|lent|grouille)\b/],
  ["bravo", /\b(bravo|bien joue|gg|joli|magnifique|propre)\b/],
];

// Le même nombre sur tous les appareils : en réseau, tout le monde entend la même phrase.
function draw(...what) {
  let h = 2166136261;
  for (const c of what.join("|")) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return (h ^ (h >>> 13)) >>> 0;
}

// Une fin de partie serrée : les blagues laissent la place au jeu.
const close = { 13: { from: 10, lead: 3 }, 7: { from: 5, lead: 2 } },
  runaway = 6; // écart à partir duquel Dédé ne fait plus que plaisanter
const leadOf = (g) => Math.abs(g.score[0] - g.score[1]);
function isTense(g) {
  const { from, lead } = close[goalOf(g.goal)];
  return !g.tir && !isLaidOut(g) && g.phase !== "won" && Math.max(...g.score) >= from && leadOf(g) <= lead;
}

// Les phrases qui parlent d'une partie en treize ne se disent que là.
const inThirteen = new Set(["temps-mort-6", "supporter-5"]);
const suits = (g, id) => !inThirteen.has(id) || goalOf(g.goal) === 13;

// Une place peut rester vide quand on joue sans ordis.
const isNamed = (g) => !!g.players?.every((p) => !p || p.name);

// Les camps tenus uniquement par des ordis, et ceux où il n'y a que des joueurs.
function sides({ players = [] }) {
  const camp = (team) => players.filter((p, i) => p && i % 2 === team);
  return [0, 1].map((team) => ({
    people: camp(team).length > 0 && camp(team).every((p) => !p.bot),
    computers: camp(team).length > 0 && camp(team).every((p) => p.bot),
  }));
}

// Les mots d'accueil qui conviennent à cette partie.
function welcomes(g) {
  const camps = sides(g),
    keys = ["accueil"];
  if (g.size === 1) keys.push("accueil-duel");
  if (camps.some((c) => c.computers) && camps.some((c) => c.people)) keys.push("accueil-ordis");
  else if (g.size > 1 && camps.every((c) => !c.computers)) keys.push("accueil-amis");
  return keys;
}

// Ce qu'un vieux du village verrait avant le prochain lancer. Toujours vrai, jamais affiché ailleurs.
export function hintsOf(g) {
  const j = jack(g);
  if (g.phase !== "play" || g.tir || isLaidOut(g) || !j || g.last?.k === 3) return [];
  const team = g.turn % 2,
    p = points(g),
    order = ranking(g),
    behind = p.team === 1 - team,
    mine = remaining(g, team),
    theirs = remaining(g, 1 - team),
    hints = [];
  if (behind && p.n >= 2 && gap(order[0], order[1]) < 0.1) hints.push("indice-double");
  // Bouchon sorti : les boules qui restent en main valent un point chacune, si l'autre camp n'en a plus.
  if (behind && !theirs && mine >= 2) hints.push("indice-but");
  if (laneBlocked(g)) hints.push("indice-devant");
  else if (behind && order.some((b) => {
    const past = (b.x * j.x + b.z * j.z) / dist(j) - dist(j),
      aside = Math.abs(b.x * j.z - b.z * j.x) / dist(j);
    return past > 0.05 && past < 0.25 && aside < 0.08;
  })) hints.push("indice-appui");
  hints.push(...jackHintsOf(g));
  if (p.team === team && !theirs && mine >= 2) hints.push("indice-garnir");
  return hints;
}

// Les moqueries de fin de mène passent avant le simple décompte.
function teasing(g, moment, happens) {
  const { result, score, history = [] } = g,
    goal = goalOf(g.goal),
    { team, reason } = result;
  if (isLaidOut(g) || team < 0 || !result.n) return moment;
  if (g.phase === "won") {
    if (moment === "fanny" || moment === "balle-match") return moment;
    const camps = sides(g);
    if (camps[team].computers && camps[1 - team].people)
      return g.level === "apero" ? "defaite-apero" : "defaite";
    const run = [0, 0];
    for (const mene of history) {
      if (mene.n > 0) run[mene.team] += mene.n;
      if (run[1 - team] - run[team] >= comeback) return "remontee";
    }
    if (camps[team].people && camps[1 - team].computers && happens("beaten", odds.beaten)) return "bat-ordis";
    return moment;
  }
  if (reason === "But nul" || ["douze", "six", "douze-partout", "egalite"].includes(moment)) return moment;
  if (isTense(g) || !happens("streak", odds.streak)) return moment;
  if (!score[1 - team] && score[team] >= blank[goal]) return "zero";
  const last = history.slice(-3);
  if (last.length === 3 && last.every((mene) => mene.n > 0 && mene.team === team)) return "serie";
  return moment;
}

// Ces phrases donnent déjà le nombre de points de la mène, sauf « Allez, ça marque ! ».
const counted = new Set(["un", "deux", "trois", "quatre"].flatMap((key) => options[key]).filter((id) => id !== "deux-1"));
// Celles-ci s'entendent avant le nombre : l'événement d'abord, ou un début de phrase qui l'appelle.
const beforeCount = new Set(["deux-1", ...options.grosse, ...options["but-nul-points"]]);
// La situation qui compte les points de la mène, ou null quand c'est déjà dit ou qu'il n'y a rien à compter.
function countKey({ result }, moment, id) {
  const key = `compte${result.n}`;
  return result.team < 0 || moment === "defi-zero" || counted.has(id) || !options[key] ? null : key;
}

// Le fichier qui annonce la marque, ou null quand la phrase la donne déjà.
function scoreLine(g, moment, happens) {
  if (isLaidOut(g) || moment === "fanny" || moment === "douze-partout") return null;
  const [a, b] = g.score,
    high = Math.max(a, b),
    low = Math.min(a, b);
  if (!high) return null;
  const team = recordedTeams[teams[a > b ? 0 : 1]];
  if (a === b || !team || g.size === 1 || !happens("team", odds.team)) return `score-${high}-${low}`;
  const won = g.phase === "won" && high !== goals[0] ? "-fin" : "";
  return `score-${team}-${high}-${low}${won}`;
}

// Rend `say(g)`, les fichiers à enchaîner après un lancer, ou null quand Dédé se tait. En jeu,
// `say.live(g)` rend les mêmes répliques placées dans le temps, et `say.reply` répond au chat.
// `past` : les parties d'avant (memoryOf). `heard` : les fichiers déjà entendus sur cet appareil, du
// plus ancien au plus récent, seulement hors ligne. `me` et `stats` : le joueur et son carnet privé.
export function createCommentator({ past = [], heard, me = -1, stats } = {}) {
  const ages = new Map((heard ?? []).map((id, i) => [id, i + 1]));
  const asides = [], // le dernier lancer où il a parlé pendant que la boule roulait
    log = {}; // les tirs et les écarts de chacun, dans l'ordre
  let counted = -Infinity, replied = -Infinity, met = false, own = false, whole = false, lastReply;
  const orders = {}, queues = {}, recent = [], told = new Set();
  let seed, previous = -Infinity, streak = 0, lastMoment, joked = false, tone, hinted;
  let duel = false, alone = false; // un contre un, puis sans adversaire du tout
  let called = false; // « Oh, Ludo ! » ou « Aïe, Ludo… » déjà dit : une fois par partie suffit
  let hailed = -Infinity; // le dernier lancer où un prénom a été dit
  const slips = [[], []]; // les boules ratées d'affilée par chaque équipe, dans la mène
  const warned = new Map(); // le lancer où chaque mise en garde a servi
  const missed = new Set(); // les joueurs dont le dernier tir n'a rien touché
  const shotsOf = new Map(); // le dernier tir de chacun : « bien » ou « mal »
  const mocked = new Map(); // les moqueries de raspaille, et le lancer où chacune a servi
  const scolded = new Set(); // les moqueries sur un mauvais choix, une fois chacune par partie
  const dressed = new Set(); // les joueurs dont les boules neuves ou de plage ont eu leur phrase
  const gags = {}; // où en est chaque gag à épisodes
  // Les fils de la partie : ce que chacun répète, et le pari en cours.
  const threads = {};
  // Les chances de gagner après chaque mène, l'équipe qu'il a donnée perdue, et ce qu'il en a déjà dit.
  const path = [];
  let doomed = null, foretold = 0, foreseen = -Infinity;
  let bet = null, wrong = 0, idled = -Infinity;
  const waited = new Set(); // ce que cet appareil a entendu sur les stats de l'attente
  let poll = {}, argued = false; // ce qu'il a remarqué du vote en cours, et s'il a déjà vu un désaccord
  let polled = -Infinity; // le dernier vote dont il a parlé
  let latest = {}, takes = 0; // le lancer d'avant, et le nombre de reprises d'affilée

  // Un ordre différent à chaque partie. Une phrase ne revient qu'après toutes les autres.
  const order = (key) =>
    (orders[key] ??= options[key]
      .filter((id) => !(duel && severalIds.has(id)) && !(alone && opponentIds.has(id)))
      .map((id) => [ages.get(id) ?? 0, draw(seed, id), id])
      // Ce que cet appareil n'a jamais entendu d'abord, puis le plus ancien.
      .sort((x, y) => x[0] - y[0] || x[1] - y[1])
      .map(([, , id]) => id));
  const queue = (key) => (queues[key]?.length ? queues[key] : (queues[key] = [...order(key)]));
  // La prochaine phrase du ton voulu, sinon la prochaine tout court.
  const candidate = (key) => {
    const list = queue(key),
      fresh = list.filter((id) => !ages.has(id) && !told.has(id));
    return (
      fresh.find((id) => isSerious(id) === tone) ??
      (ages.size ? fresh[0] : null) ??
      list.find((id) => isSerious(id) === tone) ??
      list[0]
    );
  };
  // La même, sans compliment pour un tir qui n'en mérite pas, ni « En face, ils disent merci » s'il prend le point.
  const fairly = (g, key) => {
    const v = verdictOf(g),
      takes = !isEarned(g) ? sober[key] : v?.took ? lucky[key] : null,
      fits = takes && queue(key).filter((id) => takes.includes(Number(id.match(/\d+$/)[0])));
    return fits ? (fits.find((id) => !recent.includes(id)) ?? fits[0] ?? `${key}-${takes[0]}`) : candidate(key);
  };
  const advance = (key, id) => (queues[key] = queue(key).filter((other) => other !== id));
  // Une vanne à un prénom ou une phrase du Pastaga Gang ne se dit qu'une fois par partie.
  const once = (key) => order(key).find((id) => !told.has(id));
  // Une vanne à un prénom. « Le petit truc rouge » ne se dit pas quand le cochonnet a une autre couleur.
  const roastOf = (g, name, mood) =>
    order(`${name}-${mood}`).find((id) => !told.has(id) && (id !== "bastien-mal-2" || faceOf(g).red));
  // La même chose, parmi les phrases vraies à cet instant : `takes` donne leurs numéros.
  const among = (key, takes) => order(key).find((id) => !told.has(id) && takes.includes(Number(id.match(/\d+$/)[0])));

  const nameOf = (player, mood) =>
    player && [slug(player.name), slug(player.name).split("-")[0]].map((n) => spellings[n] ?? n).find((n) => roasts[n] || lines[`appel-${n}-${mood}`] || lines[`prenom-${n}-${mood}`]);
  const callOf = (g, i, mood) => {
    const id = `appel-${nameOf(g.players?.[i], mood)}-${mood}`;
    return lines[id] ? id : null;
  };
  const mayHail = (g) => g.last.id - hailed >= hailing;
  // « Oh, Ludo ! » devant une phrase qui ne dit pas de qui elle parle, de temps en temps seulement.
  // Seulement après une boule que ce joueur a jouée lui-même, jamais quand l'ordi joue à sa place.
  function callTo(g, i, mood) {
    const id = !called && !g.last.standIn && mayHail(g) ? callOf(g, i, mood) : null;
    if (id) {
      called = true;
      hailed = g.last.id;
    }
    return id;
  }

  // Son prénom, puis une phrase que tous partagent, chacune une fois par partie, ou la réplique du moment.
  function address(g, mood) {
    const { last } = g,
      who = `prenom-${nameOf(g.players[last.actor], mood)}-${mood}`;
    if (!mayHail(g) || !lines[who]) return null;
    hailed = last.id;
    const id = order(`nom-${mood}`).find((id) => !told.has(id) &&
      // Le bouchon n'attend rien d'un tir, et tous les terrains n'ont pas de platanes.
      (id !== "nom-mal-2" || !isShot(last.aim.style)) && (id !== "nom-bien-10" || ["candou", "finale"].includes(g.map)));
    return draw(seed, last.id, "named") % 2 && id ? { call: who, instead: id } : { call: who };
  }

  // Selon le joueur : une vanne à son nom, une remarque sur son rôle, ou son prénom puis la réplique.
  function personal(g, moment, happens) {
    const player = g.players?.[g.last.actor],
      verdict = verdictOf(g),
      // Ni reproche pour un tir qui prend le point, ni compliment pour un tir qui n'en mérite pas.
      mood = fine.has(moment) && isEarned(g) ? "bien" : poor.has(moment) && !verdict?.took ? "mal" : null;
    if (!mood || !player || g.last.standIn) return {};
    const name = nameOf(player, mood);
    const relaxed = !isTense(g);
    // Une fois sur deux, avant les vannes écrites pour lui : elles commencent souvent par « Oh, Ludo ! ».
    const varied = relaxed && happens("vary", odds.vary) && happens("call", roasts[name] ? 1 : odds.call / 2) ? address(g, mood) : null;
    if (varied) return varied;
    if (relaxed && name && roasts[name] && mayHail(g)) {
      const id = roastOf(g, name, mood),
        rarely = roasts[name][mood].length < 5;
      if (id && happens("roast", rarely ? odds.shortRoast : odds.roast)) {
        hailed = g.last.id;
        return { instead: id };
      }
    }
    if (relaxed && happens("gang", odds.gang) && once(`gang-${mood}`)) return { instead: once(`gang-${mood}`) };
    if (relaxed && !g.tir && g.size > 1 && mood === "mal" && happens("role", odds.role)) {
      const role =
        moment === "trou" && roleOf(player) === 0
          ? "pointeur-tire"
          : ["court", "long", "manque", "nari"].includes(moment) && roleOf(player) === 2
            ? "tireur-pointe"
            : null;
      if (role && once(role)) return { instead: once(role) };
    }
    return happens("call", odds.call * 2) ? { call: callTo(g, g.last.actor, mood) } : {};
  }

  // Les boules ratées d'affilée par l'équipe qui vient de jouer, dans cette mène.
  function slip(g) {
    const { last } = g,
      team = last.actor % 2,
      kind = g.tir || isLaidOut(g) ? null : slipOf(g);
    slips[team] = kind ? [...slips[team], { kind, actor: last.actor, cause: causeOf(g) }] : [];
    return slips[team];
  }
  // À la deuxième ratée de suite, Dédé ne laisse pas passer : ce qui se répète, sinon la forme du bras.
  function insist(g, run) {
    const [a, b] = run.slice(-2),
      same = a.kind === b.kind,
      alike = run.every(({ actor }) => actor === b.actor),
      keys = [
        same && { court: "suite-court", long: "suite-long", dehors: "suite-dehors", trou: a.actor === b.actor && "trou-encore" }[b.kind],
        "forme-bas",
      ].filter(Boolean),
      both = (kind, cause) => same && b.kind === kind && (!cause || (a.cause === cause && b.cause === cause)),
      // Ce qui se répète, d'abord. « Deux de suite » ne se dit qu'à la deuxième.
      again = [
        both("court", "donnee") && "meme-erreur-1",
        both("long", "donnee") && "meme-erreur-2",
        same && alike && "meme-erreur-3",
        [a.kind, b.kind].sort().join() === "court,long" && "meme-erreur-4",
        both("court") && "meme-erreur-5",
        ...(run.length === 2 ? ["deux-ratees-1", "deux-ratees-2", "deux-ratees-3", both("trou") && "deux-ratees-4", "deux-ratees-5"] : []),
      ].filter(Boolean).sort((x, y) => draw(seed, g.last.id, x) - draw(seed, g.last.id, y));
    const ids = [...again.slice(0, 2), ...keys.flatMap(order), ...again.slice(2)]
      // « Le bras est resté à la maison » ne vise qu'un joueur. Les pigeons, n'importe qui.
      .filter((id) => !id.startsWith("forme-bas") || alike || id === "forme-bas-3");
    const usual = b.kind === "trou" ? candidate("trou") : lines[`${b.kind}-1`] ? candidate(b.kind) : null,
      fresh = ids.find((id) => !told.has(id));
    // À la troisième, tout a pu être dit : la phrase la moins proche plutôt que le silence.
    return fresh ?? (usual && !recent.includes(usual) ? usual : (ids.find((id) => !recent.includes(id)) ?? usual));
  }
  // Un tir vient de rater et la même équipe rejoue : la prochaine ne pardonne pas.
  function warn(g) {
    const { last } = g,
      team = last.actor % 2;
    if (g.phase !== "play" || g.turn % 2 !== team || slips[team].length !== 1 || slips[team][0].kind !== "trou") return null;
    if (points(g).team === team) return null;
    const final = remaining(g, team) === 1 && !remaining(g, 1 - team),
      id = [final && "live-derniere-2", ...["tension-2", isTense(g) && "tension-1", ...order("garde-tir")]
        .sort((x, y) => draw(seed, last.id, x) - draw(seed, last.id, y))]
        .find((id) => id && !(last.id - warned.get(id) < warning));
    if (!id) return null;
    warned.set(id, last.id);
    told.add(id);
    return id;
  }

  // Pourquoi c'est raté, ou pourquoi ça a marché. `before` : les ratés d'avant, dans la mène.
  function explain(g, moment, run, before, happens) {
    const { last } = g,
      say = (key, takes, n) => (takes?.length && happens("cause", n) ? among(key, takes) : null);
    if (g.tir || isLaidOut(g) || g.result) return null;
    if (run.length) {
      const { kind, cause } = run.at(-1),
        takes = causes[kind]?.[cause];
      // Trop fort, la portée perd son effet rétro.
      return say(`cause-${{ écart: "cote", trou: "tir" }[kind] ?? kind}`, takes && kind === "long" && cause === "force" && last.aim.style === 1 ? [4] : takes, odds.cause);
    }
    if (grazed(g) && !verdictOf(g)?.took) return say("cause-tir", [4], odds.cause);
    if (isShot(last.aim.style) || !["reprise", "belle"].includes(moment) || !Number.isFinite(dist(last.aim))) return null;
    const [first, second] = before;
    if (first?.kind === "court" && !second && first.actor === last.actor) return say("bien-vu", [2], odds.cause);
    if (last.aim.style === 1 && laneBlocked({ ...g, balls: last.before, turn: last.actor }, 0)) return say("bien-vu", [4], odds.cause);
    return last.aim.style === 4 ? null : say("bien-vu", [1, 3], odds.praise);
  }

  // Une blague qui répond au coup d'avant. Elle a besoin de la mémoire de toute la partie.
  function followUp(g, moment, before, happens) {
    if (isTense(g)) return null;
    const { last } = g,
      shooting = isShot(last.aim.style),
      verdict = verdictOf(g),
      hit = shooting && fine.has(moment) && isEarned(g),
      failed = (moment === "trou" || moment === "trou-encore") && !verdict?.took,
      follows = before.id === last.id - 1 && before.moment === moment;
    if (failed && before.shot === "bien" && once("suite-retombe")) return once("suite-retombe");
    if (hit && before.shot === "mal" && once("suite-rattrape")) return once("suite-rattrape");
    // La même phrase qui revient exprès, dans l'ordre, dès que quelqu'un rate deux fois de suite.
    const step = gags.trou ?? 0;
    if (failed && step < options["gag-trou"].length && (step || moment === "trou-encore") && happens("broken", odds.broken)) {
      gags.trou = step + 1;
      return options["gag-trou"][step];
    }
    if (follows && ["court", "long", "dehors"].includes(moment)) return once(`suite-${moment}`) ?? null;
    return takes >= 3 ? (once("suite-reprise") ?? null) : null;
  }

  // Le feuilleton du pastis, d'une mène à l'autre, quand la partie est à sens unique.
  function pastis(g) {
    const step = gags.pastis ?? 0,
      lead = leadOf(g);
    if (isLaidOut(g)) return null;
    if (g.phase === "won") return step > 1 && !gags.back ? "gag-pastis-fin-1" : null;
    if (step && !gags.back && lead <= lively) {
      gags.back = true;
      return "gag-pastis-retour-1";
    }
    if (gags.back || lead < boring[goalOf(g.goal)] || step >= options["gag-pastis"].length) return null;
    gags.pastis = step + 1;
    return options["gag-pastis"][step];
  }

  // Ce qu'il dit des chances de gagner, quand une mène ou la partie finit. Le sol du Pastaga Masters les affiche.
  function forecast(g) {
    path.push(chancesOf(g)[0]);
    const over = g.phase === "won";
    if (!over && (!isTelling(g) || foretold >= pronos.most || g.round - foreseen < pronos.every)) return null;
    const late = Math.max(...g.score) >= goalOf(g.goal) * 0.6,
      found = pronosOf(path, { doomed, late, floor: g.map === "masters", joked: options["prono-sol"].some((id) => told.has(id)), winner: over ? g.result.team : -1 });
    for (const [key, takes] of found) {
      // Une blague sur le chiffre seul laisse sa place quand la fin est serrée.
      if (key === "prono-sol" && isTense(g)) continue;
      const id = among(key, takes);
      if (!id) continue;
      if (key === "prono-bas") doomed = { id, team: path.at(-1) < 0.5 ? 0 : 1 };
      told.add(id);
      foretold++;
      foreseen = g.round;
      return id;
    }
    return null;
  }

  // Un indice pour un joueur, jamais pour un ordi, au plus une fois par mène.
  function hint(g) {
    if (g.round === hinted || !g.players?.[g.turn] || g.players[g.turn].bot) return null;
    const keys = hintsOf(g).filter(once);
    if (!keys.length) return null;
    return once(keys[draw(seed, g.last.id, "which") % keys.length]);
  }

  // Chaque raspaille se fait chambrer, touchée ou ratée, un tir qui tombe bien avant sa boule (`isRaspe`). Seule la fin de la partie passe avant.
  function mock(g) {
    const { last } = g;
    if (!isRaspe(last) || g.phase === "won") return null;
    const missed = !last.hit || last.call === "trou",
      v = verdictOf(g),
      raspes = mocked.size,
      fits = (id) =>
        // « Avec le point » si le tir le prend, « ça compte », « ça marche », « efficace » si la mène y gagne.
        (id !== "raspe-bien-4" || v?.took) &&
        (!["raspe-bien-1", "raspe-bien-6", "raspe-bien-11", "raspe-bien-15"].includes(id) || v?.better) &&
        // « Jamais quitté le sol », « au ras du sol » : elle vole d'abord.
        !["raspe-bien-12", "raspe-mal-13"].includes(id) &&
        // « Encore » à partir de la deuxième raspaille, « le carreau, c'était trop demander » sans carreau.
        (!["raspe-bien-14", "raspe-mal-14"].includes(id) || raspes > 0) && (id !== "raspe-bien-3" || last.call !== "carreau"),
      own = order(missed ? "raspe-mal" : "raspe-bien").filter(fits),
      // Un raté a aussi les moqueries des tirs dans le vide, pour ne pas tourner sur trois phrases.
      spare = missed ? order("trou").filter((id) => !isSerious(id)) : [],
      pool = own.flatMap((id, i) => [id, spare[i]]).concat(spare.slice(own.length)).filter(Boolean),
      // La moins récente d'abord : aucune ne revient avant toutes les autres.
      id = pool.reduce((a, b) => ((mocked.get(b) ?? 0) < (mocked.get(a) ?? 0) ? b : a)),
      mood = missed || last.call === "chien" ? !v?.took && "mal" : isEarned(g) && "bien",
      call = mood && mocked.has(id) ? callTo(g, last.actor, mood) : null;
    mocked.set(id, last.id);
    told.add(id);
    return [call, id].filter(Boolean);
  }

  // Un mauvais choix flagrant, réussi ou raté. Sans phrase qui convienne, il se tait.
  function scold(g, moment) {
    const { last } = g,
      deeds = g.deeds?.[last.actor];
    // Une boule jouée par l'ordi à la place d'un joueur n'est pas son choix.
    if (g.phase === "won" || wasForced(g) || !deeds || deeds.boules === (log[last.actor]?.boules ?? 0)) return null;
    if (highlights.has(moment) || (last.id - previous <= 1 && streak >= 2)) return null;
    const choice = badChoice(g);
    if (!choice || (choice !== "roule" && isTense(g))) return null;
    const role = roleOf(g.players[last.actor]),
      lucky = points(g).team === last.actor % 2,
      keys = {
        pointe: lucky ? ["choix-chance", "emoji-chatte"] : ["choix-tirer", role === 2 && "tireur-pointe", "profil-pointe"],
        tire: [lucky ? "choix-chance" : "choix-pointer", role === 0 && "pointeur-tire", "profil-tire"],
        // « Faudra passer par-dessus » : seulement si la boule gêne encore.
        roule: ["choix-plomber", g.phase === "play" && laneBlocked(g) && "indice-devant"],
      }[choice],
      id = keys.filter(Boolean).flatMap(order)
        // « Moi, je trouve ça beau » répond au chat. « On a compris » suppose un tir raté.
        .filter((id) => id !== "emoji-chatte-2" && (id !== "pointeur-tire-1" || last.call === "trou"))
        // « Le bouchon a eu pitié » : pas d'un tir. « Toujours pointer » : c'est le carnet qui le sait.
        .filter((id) => (id !== "choix-chance-4" || choice === "pointe") && !["profil-pointe-2", "profil-tire-2"].includes(id))
        .find((id) => !scolded.has(id) && !recent.includes(id));
    if (!id) return null;
    scolded.add(id);
    told.add(id);
    if (id.startsWith("indice-")) hinted = g.round;
    return [id];
  }

  function begin(g) {
    seed ??= draw(JSON.stringify(g.soil ?? g.players ?? null));
    duel = g.size === 1;
    alone = Boolean(g.tir || isLaidOut(g));
  }
  // Au choc d'un tir réussi, quand aucune autre phrase ne le dit à cet instant.
  function strike(g, key) {
    if (!key) return null;
    if (key !== "carreau" && recent.includes(candidate(key))) key = "frappe";
    if (key === "frappe" && !alone && draw(seed, g.last.id, "cry") % chances.cry === 0) key = "cri-tir";
    const id = fairly(g, key);
    advance(key, id);
    told.add(id);
    recent.push(id);
    if (recent.length > 4) recent.shift();
    if (previous !== g.last.id) streak = g.last.id - previous <= (g.tir ? 2 : 1) ? streak + 1 : 1;
    previous = g.last.id;
    return id;
  }

  function react(g, play) {
    begin(g);
    const { last } = g;
    if (!last) return null;
    const happens = (what, n) => draw(seed, last.id, what) % n === 0;
    if (last.fault) return once(`jet-${last.fault}`) ? [once(`jet-${last.fault}`)] : null;
    // Avant la première boule, ce que valent les équipes.
    const rated = !alone && isRated(g);
    if (rated && !path.length && !g.result) path.push(chancesOf(g)[0]);
    const prono = rated && g.result && last.k !== 3 ? forecast(g) : null;
    if (last.k === 3) {
      slips.forEach((_, team) => (slips[team] = []));
      // Un rond gagné avec un niveau, à sa première mène.
      const ring = ringNews(g) >= 0 && once("rond-neuf");
      const opening = g.round === 1 && g.phase === "play" && !g.tir && !isLaidOut(g);
      if (opening) whole = true;
      if (ring) {
        told.add(ring);
        return [ring];
      }
      if (!opening) return null;
      const before = remember(g);
      if (before) return before;
      const keys = welcomes(g).filter((key) => order(key).length);
      return [candidate(keys[draw(seed, "accueil") % keys.length])];
    }
    let moment = momentOf(g);
    // Vu pendant la roulade : elle avait le point, elle est allée trop loin.
    if (play?.lost && !g.result && (!moment || poor.has(moment) || moment === "serre")) moment = "live-perdu";
    if (isShot(last.aim.style)) {
      const again = missed.has(last.actor);
      if (last.call === "trou") missed.add(last.actor);
      else missed.delete(last.actor);
      if (moment === "trou" && again) moment = "trou-encore";
    }
    // Le tir qui suit un tir raté par la même équipe s'annonce.
    const retry = isShot(last.aim.style) && slips[last.actor % 2].at(-1)?.kind === "trou",
      earlier = slips[last.actor % 2],
      run = slip(g),
      repeated = run.length >= 2 && !g.result;
    // Trop loin pour avoir sa réplique, mais c'est la deuxième : il en parle quand même.
    if (repeated) {
      moment ??= run.at(-1).kind;
      // « Elle l'a plus » vaut une remarque, sauf si le rythme ou une redite la ferait taire.
      const muted = (last.id - previous <= 1 && streak >= 2) || recent.includes(candidate("live-perdu"));
      if (moment === "live-perdu" && muted) moment = run.at(-1).kind;
    }
    // La cause se dit dans le même rythme que le reste, même pour une boule trop loin pour avoir sa réplique.
    const why = repeated || (last.id - previous <= 1 && streak >= 2) ? null : explain(g, moment, run, earlier, happens);
    if (why) moment ??= run.at(-1)?.kind ?? "cause-tir";
    const before = { ...latest, shot: shotsOf.get(last.actor) };
    latest = { id: last.id, moment, retry };
    takes = ["reprise", "belle", "bec", "tir-reprise"].includes(moment)
      ? (before.id === last.id - 1 ? takes : 0) + 1
      : 0;
    if (isShot(last.aim.style))
      shotsOf.set(last.actor, last.call === "trou" && !verdictOf(g)?.took ? "mal" : fine.has(moment) && isEarned(g) ? "bien" : null);
    const rolling = mock(g),
      tease = rolling ?? scold(g, moment);
    Object.assign(latest, { tease, rolling: Boolean(rolling) });
    const verdict = g.result && !g.tir;
    if (tease && !verdict && !moment?.startsWith("tir-fin")) {
      joked = true;
      lastMoment = moment;
      recent.push(tease.at(-1));
      if (recent.length > 4) recent.shift();
      streak = last.id - previous <= (g.tir ? 2 : 1) ? streak + 1 : 1;
      previous = last.id;
      return tease;
    }
    if (!moment) return null;
    const final = verdict || moment.startsWith("tir-fin"),
      tense = isTense(g);
    // Sérieux quand c'est serré, moqueur quand c'est plié. Entre les deux, on alterne.
    tone = tense || (joked && (g.tir || isLaidOut(g) || leadOf(g) < runaway));
    const linked = final || (last.id - previous <= 1 && streak >= 3 && !repeated) ? null
      : followUp(g, moment, before, happens) ?? (repeated && moment !== "live-perdu" ? insist(g, run) : null) ?? (!moment || highlights.has(moment) ? null : why);
    if (!linked && !options[moment]) return null;
    if (!linked && moment === "trou" && lastMoment === "trou" && last.id - previous < 5) return null;
    // Deux numéros de séquence par tir en solo (mise en place et lancer).
    const adjacent = last.id - previous <= (g.tir ? 2 : 1);
    if (!final && !linked && adjacent && (!highlights.has(moment) || streak >= 2)) return null;

    // Si une formule précise vient de passer, le constat plus général reste vrai.
    let key = verdict ? teasing(g, moment, happens) : moment;
    // À un contre un, certaines moqueries n'ont aucune phrase au singulier.
    if (!linked && !order(key).length) key = moment;
    if (!linked && recent.includes(candidate(key))) {
      // La frappe est déjà partie au choc : le jugement ne la répète pas.
      if (play && judged.has(key)) return null;
      if (g.tir && g.result.points === 5) key = "solo5";
      else if (key === "tir-reprise" || key === "reste") key = "frappe";
      else if (key === "quatre") key = "grosse";
      else if (key === "rajout2" || key === "rajout3") key = "rajout";
      else if (key === "place") key = "carreau";
      else if (verdict) key = moment;
    }
    const { instead, call } = linked ? { instead: linked } : final ? {} : personal(g, moment, happens);
    // « Joliiii ! » : pendant le lancer, une fois sur deux, le cri suffit.
    if (play && !instead && !call && !final && !alone && cries[key] && happens("cry", chances.cry) &&
        !recent.includes(candidate(cries[key]))) key = cries[key];
    const id = instead ?? fairly(g, key);
    if ((!final && recent.includes(id)) || id === recent.at(-1)) return null;
    if (!instead) advance(key, id);
    joked = !isSerious(id);
    told.add(id);
    lastMoment = moment;
    recent.push(id);
    if (recent.length > 4) recent.shift();
    previous = last.id;
    streak = adjacent ? streak + 1 : 1;
    // Le nombre de points de la mène se dit toujours, puis la marque.
    const tallied = verdict && countKey(g, moment, id),
      sum = tallied ? candidate(tallied) : null;
    if (sum) advance(tallied, sum);
    const result = beforeCount.has(id) ? [id, sum] : [sum, id];
    const said = [...(tease ?? []), call, ...result, verdict && scoreLine(g, moment, happens)];
    const sure = prono?.startsWith("prono-juste") && !happens("boast", odds.boast), // un pronostic tenu laisse souvent sa place
      episode = verdict && (!prono || sure) ? pastis(g) : null,
      souvenir = verdict && g.phase === "won" && !isLaidOut(g) ? settle(g) : null;
    const swing = verdict && !alone && g.phase === "end" ? among("fil-ecart", swingOf(g.history ?? [])) : null;
    if (swing) told.add(swing);
    if (prono && !sure) said.push(prono);
    else if (episode) said.push(episode);
    else if (swing) said.push(swing);
    else if (souvenir) said.push(souvenir);
    else if (sure) said.push(prono);
    else if (verdict && g.phase === "won" && !isLaidOut(g) && happens("farewell", odds.farewell))
      said.push(candidate("gang-fin"));
    if (!prono && !episode && !swing && verdict && tense && moment !== "douze-partout" && once("tension") && happens("tension", odds.tension)) {
      said.push(once("tension"));
      told.add(once("tension"));
    }
    return said.filter(Boolean);
  }

  // Les parties d'avant, celles de ce salon ou de cet appareil.
  const history = (g) => (g.past?.length ? g.past : past);
  // Le camp de l'adversaire d'hier est-il celui d'aujourd'hui, et de quel côté ?
  function rematch(g, last) {
    const now = memoryOf(g).who;
    for (const swap of [0, 1]) if ([0, 1].every((t) => sameSide(now[t], last.who[t ^ swap]))) return { swap };
    return null;
  }
  const people = (g) => g.players.flatMap((p, i) => (!p || p.bot ? [] : [i]));
  // Au premier bouchon : la revanche, ou la partie d'avant de celui qui le lance.
  function remember(g) {
    if (!isNamed(g)) return null;
    const last = history(g).at(-1),
      humans = people(g);
    if (last) {
      const again = rematch(g, last),
        // Le souvenir vise celui qui lance le bouchon, sans son prénom : personne n'a encore joué de boule.
        thrower = !g.last.standIn && humans.includes(g.last.actor) && g.players[g.last.actor],
        side = thrower ? last.who.findIndex((names) => names.includes(thrower.name)) : -1;
      met = Boolean(again);
      // Contre les ordis, une revanche ne se dit qu'après une défaite.
      const mine = last.who.findIndex((names) => names.includes(g.players[humans[0]]?.name));
      if (again && (humans.length > 1 || mine !== last.lead)) return [candidate("revanche")];
      if (side >= 0) return [candidate(side === last.lead ? "hier-gagne" : last.score[side] ? "hier-perdu" : "hier-fanny")];
    }
    return null;
  }
  // À la fin : la revanche prise ou ratée, ou une série contre les ordis.
  function settle(g) {
    const last = history(g).at(-1);
    if (!last || !isNamed(g)) return null;
    const [i, other] = people(g),
      again = rematch(g, last);
    if (again && (g.lead ^ again.swap) !== last.lead) return candidate("revanche-prise");
    if (i != null && other == null) {
      const side = last.who.findIndex((names) => names.includes(g.players[i].name));
      if (side < 0 || (side === last.lead) !== (i % 2 === g.lead)) return null;
      return candidate(i % 2 === g.lead ? "serie-gagne" : "serie-perd");
    }
    return again ? candidate("revanche-ratee") : null;
  }

  // Compte les lancers de tout le monde, ordis compris. Un joueur remplacé par l'ordi n'y gagne rien.
  function count(g) {
    const { last } = g,
      mine = (log[last.actor] ??= { shots: [], points: [], boules: 0 }),
      deeds = g.deeds?.[last.actor];
    if (last.k === 3 || g.tir || isLaidOut(g) || !deeds) return false;
    const person = !g.players[last.actor].bot;
    if (person && deeds.boules === mine.boules) return false;
    mine.boules = deeds.boules;
    const one = {};
    tally(one, last, { end: g.balls });
    if (one.shots) mine.shots.push(one.hits ? 1 : 0);
    else if (one.points) mine.points.push(one.gap / 10);
    else return false;
    return person;
  }
  // Une statistique vraie sur celui qui vient de jouer, ou null.
  function figures(g) {
    if (!count(g) || g.last.id - counted < spacing) return null;
    const { last, deeds } = g,
      happens = (what, n) => draw(seed, last.id, what) % n === 0,
      { shots: tries = 0, hits = 0, points: laid = 0, gap: sum = 0 } = deeds[last.actor],
      mine = log[last.actor],
      verdict = verdictOf(g),
      say = (mood, key, ...ids) => {
        const call = mood && !ids[0]?.startsWith("carnet") && happens("name", odds.name) ? callTo(g, last.actor, mood) : null;
        for (const id of ids) told.add(id);
        if (key) told.add(key);
        counted = last.id;
        return [call, ...ids, key].filter(Boolean);
      };
    if (isShot(last.aim.style)) {
      // Il s'améliore ou il baisse : ses trois derniers tirs contre ceux d'avant.
      if (mine.shots.length === tries && tries >= 6) {
        const now = mean(mine.shots.slice(-3)), then = mean(mine.shots.slice(0, -3));
        if (now > 0.6 && then < 0.4 && last.hit && mine.shots.at(-1) && isEarned(g) && once("tir-mieux")) return say("bien", once("tir-mieux"));
        if (now < 0.4 && then > 0.6 && !mine.shots.at(-1) && !verdict.took && once("tir-moins")) return say("mal", once("tir-moins"));
      }
      const rate = ratio(hits, tries),
        rivals = Object.entries(log).filter(([i, one]) => Number(i) !== last.actor && one.shots.length >= 3);
      if (whole && tries >= 4 && mine.shots.at(-1) && isEarned(g) && rate >= 0.5 && rivals.length && once("meilleur-tir") &&
          rivals.every(([, one]) => mean(one.shots) < rate)) return say("bien", once("meilleur-tir"));
      const exact = `tir-${hits}-${tries}-1`;
      if (!lines[exact] || told.has(exact) || (tries < 3 && !happens("figures", odds.figures))) return null;
      // Le chiffre est toujours vrai. L'avis et le prénom ne contredisent pas le tir qui vient de se jouer.
      const good = mine.shots.at(-1) ? isEarned(g) : verdict.took,
        mood = rate >= 0.5 ? (good ? "bien" : null) : good ? null : "mal",
        form = tries < 3 ? null : rate >= 0.75 && good ? "forme-haut" : rate <= 0.25 && !good ? "forme-bas" : null,
        remark = form && !isTense(g) && happens("remark", odds.remark) ? once(form) : null,
        intro = happens("notebook", odds.notebook) ? once("carnet") : null;
      return say(mood, remark, ...[intro, exact].filter(Boolean));
    }
    if (mine.points.length === laid && laid >= 6) {
      const now = mean(mine.points.slice(-3)), then = mean(mine.points.slice(0, -3));
      // Un seul avis par joueur : pas « ça se règle » puis « ça s'écarte » deux boules plus tard.
      const key = mine.judged ? null : now < then * 0.6 ? "point-mieux" : now > then * 1.7 && now > 40 ? "point-moins" : null;
      if (key && once(key)) {
        mine.judged = true;
        return say(key === "point-mieux" ? "bien" : "mal", once(key));
      }
    }
    if (laid < 4 || !happens("average", odds.average)) return null;
    const average = sum / laid / 10,
      rivals = Object.entries(log).filter(([i, one]) => Number(i) !== last.actor && one.points.length >= 4);
    if (whole && rivals.length && once("meilleur-point") && rivals.every(([, one]) => mean(one.points) > average))
      return say("bien", once("meilleur-point"));
    const close = bucketOf(average),
      id = close && `moyenne-${close}-1`;
    return id && !told.has(id) ? say(close <= 30 ? "bien" : "mal", null, id) : null;
  }

  // Le carnet du joueur, privé : seul son appareil le dit, après la phrase que tout le monde entend.
  function profile(g) {
    const { last } = g;
    if (!stats || own || g.tir || isLaidOut(g) || last.actor !== me || last.standIn) return null;
    const { boules, shots: tries, hits, form } = stats,
      run = form.match(/(V+|D+)$/)?.[0] ?? "",
      pick = (key) => {
        const id = options[key][draw(seed, key) % options[key].length];
        if (scolded.has(`${key}-1`)) return null;
        own = true;
        told.add(id);
        // Sans prénom : cette phrase est privée, elle ne doit pas décaler celles que tout le monde entend.
        return [id];
      };
    if (last.k === 3) {
      if (g.round > 1 || last.fault || met || run.length < known.form) return null;
      return run[0] === "V" ? pick("profil-victoires") : pick("profil-defaites");
    }
    if (g.result || !isShot(last.aim.style) || boules < known.boules || draw(seed, last.id, "profile") % odds.profile) return null;
    const missed = last.call === "trou",
      taste = ratio(tries, boules), rate = ratio(hits, tries);
    if (missed && taste < 0.12) return pick("profil-pointe");
    if (taste > 0.5) return pick("profil-tire");
    if (tries < known.shots) return null;
    if (missed && rate < 0.25) return pick("profil-tir-bas");
    return rate > 0.6 ? pick("profil-tir-haut") : null;
  }

  // Ce qu'il lâche pendant que la boule roule, s'il a le temps de finir. `until` : la prochaine phrase.
  function aside(g, play, until) {
    const { last } = g,
      happens = (what, n) => draw(seed, last.id, what) % n === 0,
      recent = asides.at(-1) ?? -Infinity;
    if (last.k === 3 || g.tir || play.lost) return null;
    let key, at;
    // Une annonce ne déborde jamais sur la phrase suivante : au choc, la voix est libre.
    const fits = (id, at) => at + lasting[id] <= Math.min(until, play.over);
    if (g.left?.every((n) => !n) && !isLaidOut(g) && happens("lastBoule", odds.lastBoule)) [key, at] = ["live-derniere", 0.05];
    else if (latest.retry) [key, at] = ["live-tir", 0];
    else if (last.id - recent < 3) return null;
    else if (isShot(last.aim.style)) {
      if (happens("aside", 5)) [key, at] = ["live-tir", 0];
    } else if (happens("chatter", until === Infinity ? odds.aside : odds.chatter)) {
      at = play.drop + 0.25;
      key = play.depth === "court" ? "live-avance" : play.depth === "long" ? "live-freine" : "live-vient";
      // Elle va finir tout près : il la suit jusqu'au bout.
      const j = jack(g), mine = g.balls.find((b) => b.id === last.id);
      if (key === "live-vient" && j && mine && gap(mine, j) < 0.15 && points(g).team === last.actor % 2 && happens("follow", chances.follow)) {
        const id = queue("live-belle").find((id) => fits(id, Math.max(at, play.stop - lasting[id])));
        if (id) {
          advance("live-belle", id);
          asides.push(last.id);
          return { id, at: Math.max(at, play.stop - lasting[id]) };
        }
      }
    }
    if (!key) return null;
    const id = [candidate(key), ...queue(key)].find((id) => fits(id, at));
    if (!id) return null;
    advance(key, id);
    asides.push(last.id);
    return { id, at };
  }

  // Ce qui revient chez un joueur depuis le début de la partie, ordis compris.
  function follow(g, strike) {
    const { last } = g,
      one = (threads[last.actor] ??= { touched: 0, wasted: 0, near: 0, row: 0, thrown: 0, shots: 0, spotless: true, failed: false, praised: false }),
      missed = Boolean(slipOf(g)),
      // « Depuis le début » : seulement si Dédé a vu toutes ses boules, sans l'ordi à sa place ni jeu rouvert en route.
      played = (g.players[last.actor].bot ? g.botDeeds : g.deeds)?.[last.actor];
    one.thrown++;
    if (!isClean(g, strike)) one.spotless = false;
    if (isShot(last.aim.style)) {
      const streak = one.row;
      one.shots++;
      one.row = strike ? one.row + 1 : 0;
      // Une boule partie qui a servi n'a rien à se reprocher : seules comptent celles qui n'ont rien changé.
      const wasted = strike && !verdictOf(g).better;
      if (crowned.has(strike) || crowned.has(last.feat)) one.touched = one.wasted = 0;
      else if (strike) {
        one.touched++;
        if (wasted) one.wasted++;
      }
      if (missed && last.call === "trou" && streak >= 3 && streak === one.shots - 1 && played?.shots === one.shots && once("fil-touche-fin")) return once("fil-touche-fin");
      const step = one.wasted - 2; // deux touchées pour rien, puis trois, puis quatre
      if (wasted && one.wasted >= 2 && step < 3 && (!step || told.has(`fil-touche-${step}`))) {
        const id = among("fil-touche", [step + 1]);
        if (id) return id;
      }
    } else {
      const j = jack(g), mine = g.balls.find((b) => b.id === last.id);
      one.near = j && mine && gap(mine, j) < 0.3 ? one.near + 1 : 0;
      const id = one.near >= 3 ? among("fil-pointe", one.near === 3 ? [1] : [2]) : null;
      if (id) return id;
    }
    if (missed) {
      const jinxed = one.praised && !one.failed;
      one.failed = true;
      return jinxed ? once("fil-propre-fin") : null;
    }
    // Pas une ratée depuis le début : il faut l'avoir vu jouer.
    if (!one.spotless || one.praised || one.thrown < 6 || played?.boules !== one.thrown) return null;
    const id = once("fil-propre");
    if (id) one.praised = true;
    return id;
  }
  // Il a parié sur ce lancer : il fanfaronne, ou il ravale sa casquette.
  function settleBet(g) {
    const { last } = g,
      mine = bet;
    bet = null;
    if (!mine || mine.id !== last.id - 1 || last.k === 3) return null;
    const shot = isShot(last.aim.style),
      right = mine.on === "rate" ? Boolean(slipOf(g)) : (mine.on === "tire") === shot;
    if (right) return once("pari-gagne");
    if (mine.on !== "rate") return once("pari-perdu");
    return among("pari-tort", [++wrong]);
  }
  function wager(g, happens) {
    if (isTense(g) || !happens("bet", chances.bet)) return null;
    const guess = guessOf(g),
      // Il vient d'en rater une, la suivante aussi, sûrement.
      weak = slips[g.turn % 2].at(-1)?.actor === g.turn,
      on = weak && among("pari-tort", [wrong + 1]) && happens("doom", wrong ? 2 : chances.doom) ? "rate" : guess;
    if (!on) return null;
    // Le pari sur un raté se refait : c'est tout l'intérêt. Les autres, une fois par partie.
    const id = on === "rate" ? "pari-rate-1" : once(`pari-${on}`);
    if (id) bet = { id: g.last.id, on };
    return id;
  }
  // Ce que le tir change, quand la phrase du choc ne le dit pas ou dit le contraire. `sure` : à dire à chaque fois.
  function judge(g, moment, said) {
    const v = verdictOf(g),
      strike = strikeOf(g);
    if (!v || g.result || alone || ["gagne", "defense", "place"].includes(moment) || (said && judged.has(moment))) return null;
    const own = crowned.has(strike),
      again = g.phase === "play" && g.turn % 2 === g.last.actor % 2,
      // « Faut recommencer » suppose que la même équipe rejoue.
      half = [...mild, again && "apres-5"].filter(Boolean).sort((a, b) => draw(seed, g.last.id, a) - draw(seed, g.last.id, b)),
      [pool, sure] =
        !strike && v.behind && nudged(g) ? [!said && half, true]
        : !strike ? [v.took && [...luck].sort((a, b) => draw(seed, a) - draw(seed, b)), true]
        : v.worse ? [v.now < 0 && (v.was < 0 ? half : order("cri-rate").slice(0, 6)), true]
        : v.took ? [(!own || v.second) && !judged.has(moment) && order("tir-reprise")]
        : [v.behind && half, true],
      id = pool && (pool.find((id) => !told.has(id) && !recent.includes(id)) ?? pool.find((id) => !recent.includes(id)));
    if (!id || (!sure && draw(seed, g.last.id, "judge") % chances.judge)) return null;
    return { id, sure };
  }
  function note(id) {
    told.add(id);
    recent.push(id);
    if (recent.length > 4) recent.shift();
    return id;
  }
  // Boules arrêtées, quand rien d'autre n'est prévu : une seule phrase, de la plus liée au coup à la plus générale.
  function narrate(g, short) {
    const { last } = g,
      happens = (what, n) => draw(seed, last.id, what) % n === 0,
      strike = strikeOf(g),
      thread = follow(g, strike),
      won = settleBet(g);
    // `settled` : il vient de dire à qui est le point.
    return (settled) => {
      const id = won ?? thread ??
        (!settled && happens("change", short ? chances.follow : chances.change) ? among("apres", changesOf(g, { strike, missedBefore: latest.retry })) : null) ??
        wager(g, happens) ??
        (happens("situation", chances.situation) ? among("avant", situationsOf(g)) : null);
      if (id) told.add(id);
      return id;
    };
  }

  // Des boules gagnées avec un niveau, la première fois qu'on les lance.
  function unveil(g) {
    const { last } = g,
      p = g.players[last.actor];
    if (alone || last.k === 3 || last.standIn || p.bot || !p.boulesNew || dressed.has(last.actor)) return null;
    dressed.add(last.actor);
    const keys = [`neuves-${p.boules}`, "neuves"].filter(once);
    if (!keys.length) return null;
    const id = once(keys[draw(seed, last.id, "neuves") % keys.length]);
    told.add(id);
    return [callTo(g, last.actor, "bien"), id].filter(Boolean);
  }
  // Un joueur de niveau 1 et ses boules de plage : une vanne par partie, jamais à un enfant ni dans une fin serrée.
  // Sa sacoche se voit au bord du terrain : Dédé ne parle que de celle qui y est. La chaussette, qui se gagne plus tard, a
  // ses phrases à tout niveau.
  function beach(g, play) {
    const { last } = g,
      p = g.players[last.actor],
      deeds = g.deeds?.[last.actor],
      beginner = p.boules === "plage" && p.level === 1;
    if (alone || last.k === 3 || last.standIn || p.bot || p.kid || (!beginner && p.sac !== "sac-chaussette")) return null;
    if (dressed.has(last.actor) || isTense(g) || draw(seed, last.id, "beach") % odds.beach) return null;
    const untouched = deeds?.boules === 1 && play.touch == null,
      // « Jamais touché personne », « jamais tiré » : seulement si rien ici ne dit le contraire.
      id = among("plage", [...(beginner ? [1, 2, 3, 4, untouched && 5, !deeds?.shots && !isShot(last.aim.style) && 6, 12] : []), ...(bagLines[p.sac] ?? [])]);
    if (!id) return null;
    dressed.add(last.actor);
    told.add(id);
    return id;
  }

  function hinting(g, said) {
    if (!g.last || said?.length > 1 || (!said && g.last.id - previous <= 1)) return null;
    const id = hint(g);
    if (!id) return null;
    told.add(id);
    hinted = g.round;
    if (!said) streak = 1;
    previous = g.last.id;
    return id;
  }
  // Il avait pris la main contre l'avis d'un coéquipier : touché ou raté, Dédé y revient.
  function settleForced(g) {
    const { last } = g;
    if (!wasForced(g) || g.result || jackShotOf(g)) return null;
    // Ni bravo pour un tir qui n'en mérite pas, ni reproche pour un tir qui prend le point.
    const v = verdictOf(g),
      key = strikeOf(g) ? isEarned(g) && "force-bien" : (!last.hit || ["trou", "chien"].includes(last.call)) && !v.took && "force-mal";
    if (!key) return null;
    // « Il a eu raison » suppose que la mène y gagne. Sinon, il l'a mise, et c'est tout.
    const id = key === "force-mal" || v.better ? candidate(key) : "force-bien-1";
    advance(key, id);
    return id;
  }
  // Un tir au bouchon a ses propres phrases, au moment du choc ou du raté. Le résultat de la mène suit.
  function petit(g, play) {
    const shot = jackShotOf(g);
    if (!shot) return null;
    const { key, takes } = shot,
      id = among(key, takes) ?? order(key).find((id) => takes.includes(Number(id.match(/\d+$/)[0])));
    if (!id) return null;
    told.add(id);
    const part = key !== "petit-rate" && draw(seed, g.last.id, "part") % 2 === 0 ? once("petit-part") : null;
    if (part) told.add(part);
    return { ids: [part, id].filter(Boolean), at: key === "petit-rate" ? (play.passed ?? play.over) : play.jack == null ? play.over : play.jack + ring, patience: 0, strong: true, mood: "high" };
  }
  function say(g) {
    const said = react(g),
      id = hinting(g, said);
    return id ? [...(said ?? []), id] : said;
  }
  // Les répliques d'un lancer, chacune à sa seconde. `strong` coupe la phrase en cours, `patience`
  // dit combien de secondes une phrase peut attendre son tour avant de ne plus avoir de sens. `hush` : la phrase
  // en cours se tait ce nombre de secondes plus tôt, au choc.
  say.live = (g, play = playOf(g)) => {
    const { last } = g,
      cues = [],
      said = react(g, play),
      { moment } = latest,
      tease = latest.id === last.id && latest.tease,
      rest = tease ? said.slice(tease.length) : said,
      verdict = Boolean(g.result);
    let main = Infinity;
    // Le tir réussi se dit au choc, même si le reste (la mène, les points, la gagne) attend son tour.
    // Un contre ou un carambolage trop loin du choc : la frappe d'abord, la suite à son instant.
    const blow = play.touch ?? play.jack ?? play.over,
      shot = last.k !== 3 && isShot(last.aim.style),
      sudden = (key) => whenOf(g, key, play) - blow <= ring + 0.2,
      // Une réaction au choc d'un tir : le silence commence au choc.
      hushed = (at) => (shot && at > blow && at - blow <= ring + 0.2 ? { hush: at - blow } : {}),
      covered = tease ? latest.rolling : said && !g.result && atBlow.has(moment) && sudden(moment),
      seen = strikeOf(g),
      key = seen && !sudden(seen) ? "frappe" : seen,
      hit = covered ? null : strike(g, key),
      struck = hit ? whenOf(g, key, play) : Infinity;
    if (hit) cues.push({ ids: [hit], at: struck, patience: 0, strong: true, ...hushed(struck), mood: "high" });
    if (tease) {
      // Pendant que la boule roule encore. Le résultat de la mène attend son tour.
      // Un mauvais choix se juge une fois la boule arrêtée.
      const { rolling } = latest;
      main = rolling
        ? whenOf(g, last.hit && last.call !== "trou" ? "frappe" : "trou", play)
        : play.over + 0.1;
      cues.push({ ids: tease, at: main, strong: rolling, patience: rolling ? 0 : 2, ...(rolling && hushed(main)), mood: "normal" });
      if (rest.length) cues.push({ ids: rest, at: play.over + reveal, patience: 5, mood: "normal" });
    } else if (said && last.k === 3) {
      // Le bouchon dehors se voit à sa sortie, le reste à son arrêt.
      const at = last.fault === "sorti" ? (play.exit ?? play.over) : play.stop;
      cues.push({ ids: said, at, patience: 2, mood: "calm" });
    }
    else if (said && moment === "live-perdu") {
      // Certaines phrases racontent la passe : elles commencent quand la boule a encore le point.
      const { from, to } = play.lost,
        ahead = { "live-perdu-1": 1.5, "live-perdu-4": 1, "live-perdu-5": 0.9 }[said.at(-1)] ?? 0;
      main = Math.max(from, to - ahead);
      cues.push({ ids: said, at: main, patience: 0.8, strong: true, mood: "high" });
    } else if (said) {
      const high = highlights.has(moment),
        // Une phrase sur un geste tombe à son instant ou se tait. Après le choc, elle suit la première.
        strong = !g.result && !hit && (high || atBlow.has(moment) || moment.startsWith("trou"));
      main = verdict && !g.tir ? play.over + reveal : whenOf(g, moment, play);
      cues.push({ ids: said, at: main, strong, ...(strong && hushed(main)), patience: g.result ? 4 : hit ? 3 : strong ? 0 : 0.3, mood: high || g.phase === "won" ? "high" : "normal" });
    }
    // Le carreau qu'on attendait : la phrase remplace celle du choc.
    const awaited = !alone && threads[last.actor]?.touched >= 3 && strikeOf(g) === "carreau" ? once("fil-carreau") : null;
    if (awaited)
      for (const cue of cues) {
        const i = cue.ids.findIndex((id) => id.startsWith("carreau-"));
        if (i < 0) continue;
        cue.ids = [awaited];
        told.add(awaited);
      }
    const jackShot = alone || last.k === 3 ? null : petit(g, play);
    if (jackShot) {
      const kept = cues.filter(({ ids }) => verdict && ids === (tease ? rest : said));
      cues.splice(0, cues.length, { ...jackShot, ...hushed(jackShot.at) }, ...kept);
      main = jackShot.at;
    }
    // Un mauvais choix parle déjà de chance, ou de ce qu'il fallait faire.
    const judgement = jackShot || (tease && !latest.rolling) ? null : judge(g, moment, said && !tease),
      ruled = judgement?.sure || (said && !tease && judged.has(moment));
    let landed = Math.max(play.touch == null ? 0 : play.touch + ring, play.settled + 0.1);
    if (judgement?.sure) cues.push({ ids: [note(judgement.id)], at: landed, patience: 3, mood: "normal" });
    const story = alone || last.k === 3 ? null : narrate(g, !said || cues.some(({ ids }) => ids.at(-1).startsWith("cri-")));
    const extra = tease ? null : aside(g, play, Math.min(main, struck, shot ? blow : Infinity));
    if (extra) {
      // Ce qu'il pense du coup attend la fin de cette annonce.
      const free = Math.max(landed, extra.at + lasting[extra.id]);
      for (const cue of cues) if (cue.at === landed) cue.at = free;
      landed = free;
      cues.unshift({ ids: [extra.id], at: extra.at, patience: 0.4, mood: "low" });
    }
    const forced = settleForced(g);
    if (forced) {
      count(g);
      cues.push({ ids: [forced], at: play.over + 0.3, patience: 3, mood: "normal" });
      return cues;
    }
    const figured = figures(g),
      scolding = tease && !latest.rolling,
      // Un reproche se suffit : pas de compliment ni d'indice derrière.
      caution = verdict ? null : warn(g),
      after = verdict || scolding || caution ? null : figured ?? profile(g);
    const brandNew = unveil(g);
    if (brandNew) cues.push({ ids: brandNew, at: play.over + 0.2, patience: 4, mood: "normal" });
    else if (caution) cues.push({ ids: [caution], at: play.over + 0.2, patience: 3, mood: "calm" });
    else if (after) cues.push({ ids: after, at: play.over, patience: 2.5, mood: "calm" });
    else if (!scolding) {
      const id = hinting(g, said);
      // Ce qui aide à comprendre passe avant le simple constat du point pris.
      if (id && !hit && !verdict && plain.has(moment)) cues.splice(cues.findIndex(({ ids }) => ids === said), 1);
      if (id) cues.push({ ids: [id], at: play.over + 0.3, patience: 2, mood: "calm" });
      else if (judgement && !ruled) cues.push({ ids: [note(judgement.id)], at: landed, patience: 3, mood: "normal" });
      else if (story && !verdict) {
        const told = beach(g, play) ?? story(ruled);
        if (told) cues.push({ ids: [told], at: play.over + 0.4, patience: 2, mood: "calm" });
      }
    }
    return cues;
  };
  // Une équipe en ligne se décide entre tirer et pointer. Seule l'équipe reçoit les votes : ses phrases ne touchent à
  // rien de ce que tout le monde entend. Le tir forcé, lui, se voit et se commente partout.
  say.vote = (g, away) => {
    if (g.phase !== "play") return null;
    begin(g);
    if (poll.seq !== g.seq) poll = { seq: g.seq, seen: new Set() };
    const by = votesOf(g),
      // « Je sais pas » n'est ni d'un côté ni de l'autre.
      answers = Object.values(by).filter((shoot) => shoot !== null),
      unsure = Object.values(by).length - answers.length,
      voters = votersOf(g, away),
      everyone = voters.every((i) => i in by),
      forcer = forcerOf(g),
      agreed = !answers.includes(!answers[0]),
      key = forcer >= 0 ? "force-tir"
        // Avant que l'autre réponde : après, c'est son choix qui compte.
        : !answers.length ? (!unsure ? null : everyone ? "vote-personne" : unsure === 1 ? "vote-sais-pas" : null)
        : !agreed ? "vote-desaccord"
        : answers[0] && g.call ? (unsure || answers.length < 2 ? null : "vote-accord-tir")
        : everyone ? (answers[0] || unsure ? null : "vote-accord-point")
        : answers[0] ? "vote-tir" : null;
    if (!key || poll.seen.has(key)) return null;
    poll.seen.add(key);
    if (key === "force-tir") {
      const id = candidate(key);
      advance(key, id);
      return [id];
    }
    const first = key === "vote-desaccord" && !argued;
    if (first) argued = true;
    else if (g.seq - polled < pollSpacing || draw(seed, g.seq, key) % polls[key]) return null;
    // Jamais deux fois la même dans une partie.
    // À trois, « l'autre » ne serait pas seul à réfléchir.
    const id = key === "vote-sais-pas" && voters.length > 2 ? among(key, [1]) : once(key);
    if (!id) return null;
    told.add(id);
    polled = g.seq;
    return [id];
  };
  // La présentation du terrain, avant le premier bouchon.
  say.welcome = (g) => {
    begin(g);
    if (alone || g.round > 1 || g.last || !options[`terrain-${g.map}`]) return null;
    return [candidate(`terrain-${g.map}`)];
  };
  // Un temps mort : personne ne joue depuis un moment, il raconte. Jamais dans une fin serrée.
  say.idle = (g) => {
    const { last } = g;
    if (alone || !last || g.phase !== "play" || isTense(g) || last.id - idled < idle.every || last.id < idle.from) return null;
    const far = dist(jack(g)) >= 9.6,
      // « On a une minute », « il l'a mis à dix » : seulement si c'est vrai ici.
      id = order("temps-mort").find((id) => !told.has(id) && (id !== "temps-mort-3" || turnTime(g) === 60) && (id !== "temps-mort-17" || far) && suits(g, id));
    if (!id) return null;
    told.add(id);
    idled = last.id;
    return [id];
  };
  // La stat affichée pendant qu'un autre joueur se prépare (lib/onair.mjs), ou null si aucune phrase ne lui convient. Celui
  // qui joue ne l'entend pas : rien ici ne change ce que tout le monde entend.
  say.figure = (g, stat) => {
    begin(g);
    if (alone || isTense(g)) return null;
    const free = (id) => lines[id] && !told.has(id) && !waited.has(id),
      pick = (key, takes) => order(key).find((id) => free(id) && (!takes || takes.includes(Number(id.match(/\d+$/)[0])))),
      average = (gap) => [`moyenne-${bucketOf(gap * 100)}-1`].find(free),
      run = stat.form?.match(/(V+|D+)$/)?.[0] ?? "",
      // « Méfiance », « ça va piquer » : seulement d'un adversaire.
      takes = stat.me != null && stat.seat % 2 === stat.me % 2 ? [2] : null,
      low = Math.min(...(stat.path ?? []).slice(-1).flatMap((p) => [p, 1 - p])),
      exact = {
        shots: () => [`tir-${stat.hits}-${stat.shots}-1`].find(free),
        gap: () => average(stat.gap),
        usualGap: () => average(stat.gap),
        usualShots: () => (stat.rate > 0.6 ? pick("profil-tir-haut", takes) : stat.rate < 0.25 ? pick("profil-tir-bas") : null),
        form: () => run.length >= known.form && (run[0] === "V" ? pick("profil-victoires", takes) : pick("profil-defaites")),
        // « Y a plus de favori » suppose qu'il y en avait un. Rien « par terre » : le sol ne montre rien ici.
        chances: () => (low >= 0.45 && pick("prono-moitie", [1])) || (low <= lost && pick("prono-bas", [3, 4])) || pick("prono-sol", [2, 3, 4]),
      }[stat.kind]?.(),
      id = exact || pick("carnet");
    if (!id) return null;
    waited.add(id);
    return [id];
  };
  // Une phrase entendue pendant l'attente ne revient pas après un lancer. La mémoire commune, elle, ne change pas.
  const live = say.live;
  say.live = (g, play) => live(g, play).filter(({ ids }) => !waited.has(ids.at(-1))).map((cue) => ({ ...cue, ids: cue.ids.filter((id) => !waited.has(id)) }));
  // Les fichiers qu'un tir peut demander moins d'une seconde après le départ de la boule. Le jeu les
  // charge pendant que le joueur vise.
  say.ready = (g) => {
    begin(g);
    // Quelques moqueries de raspaille dépendent du coup : au-delà, il en reste toujours une qui convient.
    const fresh = (key) => order(key).toSorted((a, b) => (mocked.get(a) ?? 0) - (mocked.get(b) ?? 0)).slice(0, 7);
    const ids = new Set([...fresh("raspe-bien"), ...fresh("raspe-mal")]),
      { players = [], turn } = g,
      was = tone;
    for (tone of [true, false])
      for (const key of [...atBlow, ...judged, "trou", "trou-encore"]) if (order(key).length) ids.add(candidate(key));
    tone = was;
    // Les phrases sans compliment, pour un tir qui laisse le point en face.
    if (!g.tir) for (const [key, takes] of Object.entries(sober)) if (!alone || key !== "cri-tir") for (const n of takes) ids.add(`${key}-${n}`);
    for (const mood of ["bien", "mal"]) {
      const name = nameOf(players[turn], mood);
      ids.add(callOf(g, turn, mood)).add(once(`gang-${mood}`));
      if (lines[`prenom-${name}-${mood}`]) {
        ids.add(`prenom-${name}-${mood}`);
        for (const id of order(`nom-${mood}`).filter((id) => !told.has(id)).slice(0, 2)) ids.add(id);
      }
      if (roasts[name]) ids.add(roastOf(g, name, mood));
    }
    for (const key of ["suite-retombe", "suite-rattrape"]) ids.add(once(key));
    for (const id of order("forme-bas")) ids.add(id);
    ids.add(options["gag-trou"][gags.trou ?? 0]);
    if (!alone) for (const key of ["cri-tir", "cri-rate"]) ids.add(candidate(key));
    if (!alone && hintsOf(g).some((key) => ["indice-but", "indice-petit", "indice-sauver"].includes(key)))
      for (const key of ["petit-part", "petit-dehors", "petit-bouge", "petit-rate"]) for (const id of order(key)) ids.add(id);
    return [...ids].filter(Boolean);
  };
  // Une réponse au chat : `what` est une réaction ({ id }) ou un message ({ text }). Une fois par
  // lancer au plus, et pas à chaque fois. Tous les appareils tirent la même réponse.
  say.reply = (g, seat, what) => {
    const { last } = g;
    if (!last || last.k === 3 || last.id - replied < 3) return null;
    seed ??= draw(JSON.stringify(g.soil ?? g.players ?? null));
    if (draw(seed, last.id, seat, "reply") % odds.reply) return null;
    const plain = what.text?.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase(),
      topic = what.id ?? words.find(([, test]) => test.test(plain))?.[0] ?? "chat",
      { moment } = latest,
      bad = poor.has(moment) || moment === "live-perdu" || ["trou", "dehors", "nari", "chien"].includes(last.call),
      good = !bad && (fine.has(moment) || highlights.has(moment) || g.result?.n > 0);
    const key = {
      chatte: bad ? "chat" : "emoji-chatte",
      rire: "emoji-rire",
      doigt: "emoji-doigt",
      sante: "emoji-sante",
      sieste: "emoji-sieste",
      pouce: bad ? "emoji-ironie" : good ? "emoji-bravo" : "chat",
      bravo: bad ? "emoji-ironie" : good ? "emoji-bravo" : "chat",
      aie: bad ? "emoji-aie" : "chat",
      enerve: "chat",
      muet: "chat",
      chat: "chat",
    }[topic];
    // Une phrase toute faite sur la tactique ne s’adresse pas à lui, et ne chambre personne.
    if (!key || (topic === "chat" && phrases.includes(what.text))) return null;
    let id = candidate(key);
    // « Et ça rigole, en plus ! » suit un raté. « Moi, je trouve ça beau » suit un beau coup.
    if (key === "emoji-rire") id = !bad ? "emoji-rire-2" : lastReply === "emoji-rire-1" ? "emoji-rire-3" : "emoji-rire-1";
    // « Ça pointe moins bien » : seulement après un raté.
    if (id === "chat-4" && !bad) id = queue(key).find((other) => other !== id) ?? "chat-1";
    if (key === "emoji-chatte" && !good) id = "emoji-chatte-1";
    if (id === lastReply) return null;
    advance(key, id);
    lastReply = id;
    replied = last.id;
    return [id];
  };
  // Il répond à quelqu'un du public : une moquerie (« pique »), une fois sur deux, ou des excuses (« pardon »).
  say.supporter = (g, what) => {
    seed ??= draw(JSON.stringify(g.soil ?? g.players ?? null));
    if (draw(seed, g.last.id, "supporter") % odds.reply) return null;
    const id = order(what === "pardon" ? "supporter-pardon" : "supporter").find((id) => !told.has(id) && suits(g, id));
    if (!id) return null;
    told.add(id);
    return [id];
  };
  return say;
}
