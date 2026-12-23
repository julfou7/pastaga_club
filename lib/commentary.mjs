import { limits } from "./calls.mjs";
import { callable, recordings, roasts } from "./commentary-lines.mjs";
import { boulesOf, goalOf, goals, jack, points, ranking, remaining, teams } from "./game.mjs";
import { dist, isShot } from "./physics.mjs";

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
  if (defi && result.team !== 0) return null;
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

// Le tir de précision note une cible, jamais une mène, même au 20e tir.
function precision({ phase, last, result, tir }) {
  if (phase !== "end" || !(result?.points >= 3)) return null;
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
  if (g.result) return outcome(g);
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

const highlights = new Set(["carreau", "place", "biberon", "double", "gagne", "defense", "bec", "palet"]);
// Ce qui permet de féliciter ou de chambrer celui qui vient de jouer.
const fine = new Set(["carreau", "place", "palet", "double", "biberon", "bec", "belle", "reprise", "frappe", "tir-reprise"]),
  poor = new Set(["trou", "trou-encore", "chien", "casquette", "nari", "dehors", "court", "long", "manque"]);
// Une chance sur n, d'après l'état de la partie.
const odds = { roast: 2, shortRoast: 4, call: 4, role: 2, gang: 9, team: 2, streak: 2, farewell: 2 };
const comeback = 5, // retard rattrapé par les vainqueurs
  blank = { 13: 7, 7: 4 }; // points du camp d'en face pour se moquer d'un zéro

// Le même nombre sur tous les appareils : en réseau, tout le monde entend la même phrase.
function draw(...what) {
  let h = 2166136261;
  for (const c of what.join("|")) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return (h ^ (h >>> 13)) >>> 0;
}

// Les moqueries de fin de mène passent avant le simple décompte.
function teasing(g, moment, happens) {
  const { result, score, history = [], players = [] } = g,
    goal = goalOf(g.goal),
    { team, reason } = result;
  if (g.defi || team < 0 || !result.n) return moment;
  if (g.phase === "won") {
    if (moment === "fanny" || moment === "balle-match") return moment;
    const people = players.filter((p, i) => p && i % 2 !== team && !p.bot),
      computers = players.length && players.every((p, i) => i % 2 !== team || p?.bot);
    if (computers && people.length === players.length / 2)
      return g.level === "apero" ? "defaite-apero" : "defaite";
    const run = [0, 0];
    for (const mene of history) {
      if (mene.n > 0) run[mene.team] += mene.n;
      if (run[1 - team] - run[team] >= comeback) return "remontee";
    }
    return moment;
  }
  if (reason === "But nul" || ["douze", "six", "douze-partout", "egalite"].includes(moment)) return moment;
  if (!happens("streak", odds.streak)) return moment;
  if (!score[1 - team] && score[team] >= blank[goal]) return "zero";
  const last = history.slice(-3);
  if (last.length === 3 && last.every((mene) => mene.n > 0 && mene.team === team)) return "serie";
  return moment;
}

// Le fichier qui annonce la marque, ou null quand la phrase la donne déjà.
function scoreLine(g, moment, happens) {
  if (g.defi || moment === "fanny" || moment === "douze-partout") return null;
  const [a, b] = g.score,
    high = Math.max(a, b),
    low = Math.min(a, b);
  if (!high) return null;
  const team = recordedTeams[teams[a > b ? 0 : 1]];
  if (a === b || !team || !happens("team", odds.team)) return `score-${high}-${low}`;
  const won = g.phase === "won" && high !== goals[0] ? "-fin" : "";
  return `score-${team}-${high}-${low}${won}`;
}

// Rend les fichiers à enchaîner après un lancer, ou null quand Gronk se tait.
export function createCommentator() {
  const orders = {}, turns = new Map(), recent = [], told = new Set();
  let seed, previous = -Infinity, streak = 0, lastMoment;
  const missed = new Set(); // les joueurs dont le dernier tir n'a rien touché

  // Un ordre différent à chaque partie. Une phrase ne revient qu'après toutes les autres.
  const order = (key) =>
    (orders[key] ??= options[key]
      .map((id) => [draw(seed, id), id])
      .sort((x, y) => x[0] - y[0])
      .map(([, id]) => id));
  const candidate = (key) => order(key)[(turns.get(key) ?? 0) % options[key].length];
  const advance = (key) => turns.set(key, (turns.get(key) ?? 0) + 1);
  // Une vanne à un prénom ou une phrase du Pastaga Gang ne se dit qu'une fois par partie.
  const once = (key) => order(key).find((id) => !told.has(id));

  // Selon le joueur : une vanne à son nom, une remarque sur son rôle, ou son prénom puis la réplique.
  function personal(g, moment, happens) {
    const player = g.players?.[g.last.actor],
      mood = fine.has(moment) ? "bien" : poor.has(moment) ? "mal" : null;
    if (!mood || !player || g.tir) return {};
    const name = [slug(player.name), slug(player.name).split("-")[0]].find(
      (n) => roasts[n] || lines[`appel-${n}-${mood}`],
    );
    if (name && roasts[name]) {
      const id = once(`${name}-${mood}`),
        rarely = roasts[name][mood].length < 5;
      if (id && happens("roast", rarely ? odds.shortRoast : odds.roast)) return { instead: id };
    }
    if (happens("gang", odds.gang) && once(`gang-${mood}`)) return { instead: once(`gang-${mood}`) };
    if (g.size > 1 && mood === "mal" && happens("role", odds.role)) {
      const role =
        moment === "trou" && player.kit === 0
          ? "pointeur-tire"
          : ["court", "long", "manque", "nari"].includes(moment) && player.kit === 2
            ? "tireur-pointe"
            : null;
      if (role && once(role)) return { instead: once(role) };
    }
    const call = `appel-${name}-${mood}`;
    return lines[call] && happens("call", odds.call) ? { before: call } : {};
  }

  return (g) => {
    seed ??= draw(JSON.stringify(g.soil ?? g.players ?? null));
    const { last } = g;
    if (!last) return null;
    const happens = (what, n) => draw(seed, last.id, what) % n === 0;
    if (last.k === 3) {
      const opening = g.round === 1 && g.phase === "play" && !g.tir && !g.defi;
      return opening ? [candidate("accueil")] : null;
    }
    let moment = momentOf(g);
    if (isShot(last.aim.style)) {
      const again = missed.has(last.actor);
      if (last.call === "trou") missed.add(last.actor);
      else missed.delete(last.actor);
      if (moment === "trou" && again) moment = "trou-encore";
    }
    if (!moment) return null;
    const verdict = g.result && !g.tir;
    if (moment === "trou" && lastMoment === "trou" && last.id - previous < 5) return null;
    // Deux numéros de séquence par tir en solo (mise en place et lancer).
    const adjacent = last.id - previous <= (g.tir ? 2 : 1);
    if (!verdict && adjacent && (!highlights.has(moment) || streak >= 2)) return null;

    // Si une formule précise vient de passer, le constat plus général reste vrai.
    let key = verdict ? teasing(g, moment, happens) : moment;
    if (recent.includes(candidate(key))) {
      if (g.tir && g.result.points === 5) key = "solo5";
      else if (key === "tir-reprise" || key === "reste") key = "frappe";
      else if (key === "quatre") key = "grosse";
      else if (key === "rajout2" || key === "rajout3") key = "rajout";
      else if (key === "place") key = "carreau";
      else if (verdict) key = moment;
    }
    const { instead, before } = verdict ? {} : personal(g, moment, happens),
      id = instead ?? candidate(key);
    if ((!verdict && recent.includes(id)) || id === recent.at(-1)) return null;
    if (!instead) advance(key);
    told.add(id);
    lastMoment = moment;
    recent.push(id);
    if (recent.length > 4) recent.shift();
    previous = last.id;
    streak = adjacent ? streak + 1 : 1;
    const said = [before, id, verdict && scoreLine(g, moment, happens)];
    if (verdict && g.phase === "won" && !g.defi && happens("farewell", odds.farewell))
      said.push(candidate("gang-fin"));
    return said.filter(Boolean);
  };
}
