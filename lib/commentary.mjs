import { limits } from "./calls.mjs";
import { callable, opponent, recordings, roasts, serious, several } from "./commentary-lines.mjs";
import { boulesOf, goalOf, goals, jack, laneBlocked, points, ranking, remaining, teams } from "./game.mjs";
import { dist, gap, isShot } from "./physics.mjs";
import { shots, total } from "./tir.mjs";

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

// Points sur 100 à partir desquels une série est belle, ou en dessous desquels elle est ratée.
const series = { good: 50, poor: 20 };
// Le tir de précision note une cible, jamais une mène, même au 20e tir.
function precision(g) {
  const { phase, last, result, tir } = g;
  if (phase !== "end" || !result) return null;
  if (tir.marks?.length === shots)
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
const fine = new Set(["carreau", "place", "palet", "double", "biberon", "bec", "belle", "reprise", "frappe", "tir-reprise", "solo5"]),
  poor = new Set(["trou", "trou-encore", "chien", "casquette", "nari", "dehors", "court", "long", "manque"]);
// Une chance sur n, d'après l'état de la partie.
const odds = { roast: 2, shortRoast: 4, call: 4, role: 2, gang: 9, team: 2, streak: 2, farewell: 2, tension: 2, beaten: 2, hint: 3, roll: 2, broken: 2 };
const comeback = 5, // retard rattrapé par les vainqueurs
  blank = { 13: 7, 7: 4 }; // points du camp d'en face pour se moquer d'un zéro

// Écart à partir duquel Dédé s'ennuie et part au bar, puis celui qui le fait revenir.
const boring = { 13: 5, 7: 4 }, lively = 2;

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
  return !g.tir && !g.defi && g.phase !== "won" && Math.max(...g.score) >= from && leadOf(g) <= lead;
}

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
  if (g.phase !== "play" || g.tir || g.defi || !j || g.last?.k === 3) return [];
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
  if (p.team === team && !theirs && mine >= 2) hints.push("indice-garnir");
  return hints;
}

// Les moqueries de fin de mène passent avant le simple décompte.
function teasing(g, moment, happens) {
  const { result, score, history = [] } = g,
    goal = goalOf(g.goal),
    { team, reason } = result;
  if (g.defi || team < 0 || !result.n) return moment;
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

// Le fichier qui annonce la marque, ou null quand la phrase la donne déjà.
function scoreLine(g, moment, happens) {
  if (g.defi || moment === "fanny" || moment === "douze-partout") return null;
  const [a, b] = g.score,
    high = Math.max(a, b),
    low = Math.min(a, b);
  if (!high) return null;
  const team = recordedTeams[teams[a > b ? 0 : 1]];
  if (a === b || !team || g.size === 1 || !happens("team", odds.team)) return `score-${high}-${low}`;
  const won = g.phase === "won" && high !== goals[0] ? "-fin" : "";
  return `score-${team}-${high}-${low}${won}`;
}

// Rend les fichiers à enchaîner après un lancer, ou null quand Dédé se tait.
export function createCommentator() {
  const orders = {}, queues = {}, recent = [], told = new Set();
  let seed, previous = -Infinity, streak = 0, lastMoment, joked = false, tone, hinted;
  let duel = false, alone = false; // un contre un, puis sans adversaire du tout
  const missed = new Set(); // les joueurs dont le dernier tir n'a rien touché
  const shotsOf = new Map(); // le dernier tir de chacun : « bien » ou « mal »
  const gags = {}; // où en est chaque gag à épisodes
  let latest = {}, takes = 0; // le lancer d'avant, et le nombre de reprises d'affilée

  // Un ordre différent à chaque partie. Une phrase ne revient qu'après toutes les autres.
  const order = (key) =>
    (orders[key] ??= options[key]
      .filter((id) => !(duel && severalIds.has(id)) && !(alone && opponentIds.has(id)))
      .map((id) => [draw(seed, id), id])
      .sort((x, y) => x[0] - y[0])
      .map(([, id]) => id));
  const queue = (key) => (queues[key]?.length ? queues[key] : (queues[key] = [...order(key)]));
  // La prochaine phrase du ton voulu, sinon la prochaine tout court.
  const candidate = (key) => queue(key).find((id) => isSerious(id) === tone) ?? queue(key)[0];
  const advance = (key, id) => (queues[key] = queue(key).filter((other) => other !== id));
  // Une vanne à un prénom ou une phrase du Pastaga Gang ne se dit qu'une fois par partie.
  const once = (key) => order(key).find((id) => !told.has(id));

  // Selon le joueur : une vanne à son nom, une remarque sur son rôle, ou son prénom puis la réplique.
  function personal(g, moment, happens) {
    const player = g.players?.[g.last.actor],
      mood = fine.has(moment) ? "bien" : poor.has(moment) ? "mal" : null;
    if (!mood || !player) return {};
    const name = [slug(player.name), slug(player.name).split("-")[0]].find(
      (n) => roasts[n] || lines[`appel-${n}-${mood}`],
    );
    const relaxed = !isTense(g);
    if (relaxed && name && roasts[name]) {
      const id = once(`${name}-${mood}`),
        rarely = roasts[name][mood].length < 5;
      if (id && happens("roast", rarely ? odds.shortRoast : odds.roast)) return { instead: id };
    }
    if (relaxed && happens("gang", odds.gang) && once(`gang-${mood}`)) return { instead: once(`gang-${mood}`) };
    if (relaxed && !g.tir && g.size > 1 && mood === "mal" && happens("role", odds.role)) {
      const role =
        moment === "trou" && player.kit === 0
          ? "pointeur-tire"
          : ["court", "long", "manque", "nari"].includes(moment) && player.kit === 2
            ? "tireur-pointe"
            : null;
      if (role && once(role)) return { instead: once(role) };
    }
    const call = `appel-${name}-${mood}`;
    return lines[call] && happens("call", odds.call) ? { call } : {};
  }

  // Une blague qui répond au coup d'avant. Elle a besoin de la mémoire de toute la partie.
  function followUp(g, moment, before, happens) {
    if (isTense(g)) return null;
    const { last } = g,
      shooting = isShot(last.aim.style),
      hit = shooting && fine.has(moment),
      failed = moment === "trou" || moment === "trou-encore",
      follows = before.id === last.id - 1 && before.moment === moment;
    if (failed && before.shot === "bien" && once("suite-retombe")) return once("suite-retombe");
    if (hit && before.shot === "mal" && once("suite-rattrape")) return once("suite-rattrape");
    // La même phrase qui revient exprès, dans l'ordre, dès que quelqu'un rate deux fois de suite.
    const step = gags.trou ?? 0;
    if (failed && step < options["gag-trou"].length && (step || moment === "trou-encore") && happens("broken", odds.broken)) {
      gags.trou = step + 1;
      return options["gag-trou"][step];
    }
    if (last.aim.style === 3 && (hit || failed) && happens("roll", odds.roll)) {
      const id = once(hit ? "raspe-bien" : "raspe-mal");
      if (id) return id;
    }
    if (follows && ["court", "long", "dehors"].includes(moment)) return once(`suite-${moment}`) ?? null;
    return takes >= 3 ? (once("suite-reprise") ?? null) : null;
  }

  // Le feuilleton du pastis, d'une mène à l'autre, quand la partie est à sens unique.
  function pastis(g) {
    const step = gags.pastis ?? 0,
      lead = leadOf(g);
    if (g.defi) return null;
    if (g.phase === "won") return step > 1 && !gags.back ? "gag-pastis-fin-1" : null;
    if (step && !gags.back && lead <= lively) {
      gags.back = true;
      return "gag-pastis-retour-1";
    }
    if (gags.back || lead < boring[goalOf(g.goal)] || step >= options["gag-pastis"].length) return null;
    gags.pastis = step + 1;
    return options["gag-pastis"][step];
  }

  // Un indice pour un joueur, jamais pour un ordi, au plus une fois par mène.
  function hint(g) {
    if (g.round === hinted || !g.players?.[g.turn] || g.players[g.turn].bot) return null;
    const keys = hintsOf(g).filter(once);
    if (!keys.length || draw(seed, g.last.id, "hint") % odds.hint) return null;
    return once(keys[draw(seed, g.last.id, "which") % keys.length]);
  }

  function react(g) {
    seed ??= draw(JSON.stringify(g.soil ?? g.players ?? null));
    duel = g.size === 1;
    alone = Boolean(g.tir || g.defi);
    const { last } = g;
    if (!last) return null;
    const happens = (what, n) => draw(seed, last.id, what) % n === 0;
    if (last.k === 3) {
      const opening = g.round === 1 && g.phase === "play" && !g.tir && !g.defi;
      if (!opening) return null;
      const keys = welcomes(g).filter((key) => order(key).length);
      return [candidate(keys[draw(seed, "accueil") % keys.length])];
    }
    let moment = momentOf(g);
    if (isShot(last.aim.style)) {
      const again = missed.has(last.actor);
      if (last.call === "trou") missed.add(last.actor);
      else missed.delete(last.actor);
      if (moment === "trou" && again) moment = "trou-encore";
    }
    const before = { ...latest, shot: shotsOf.get(last.actor) };
    latest = { id: last.id, moment };
    takes = ["reprise", "belle", "bec", "tir-reprise"].includes(moment)
      ? (before.id === last.id - 1 ? takes : 0) + 1
      : 0;
    if (isShot(last.aim.style))
      shotsOf.set(last.actor, last.call === "trou" ? "mal" : fine.has(moment) ? "bien" : null);
    if (!moment) return null;
    const verdict = g.result && !g.tir,
      final = verdict || moment.startsWith("tir-fin"),
      tense = isTense(g);
    // Sérieux quand c'est serré, moqueur quand c'est plié. Entre les deux, on alterne.
    tone = tense || (joked && (g.tir || g.defi || leadOf(g) < runaway));
    const linked = final || (last.id - previous <= 1 && streak >= 3) ? null : followUp(g, moment, before, happens);
    if (!linked && moment === "trou" && lastMoment === "trou" && last.id - previous < 5) return null;
    // Deux numéros de séquence par tir en solo (mise en place et lancer).
    const adjacent = last.id - previous <= (g.tir ? 2 : 1);
    if (!final && !linked && adjacent && (!highlights.has(moment) || streak >= 2)) return null;

    // Si une formule précise vient de passer, le constat plus général reste vrai.
    let key = verdict ? teasing(g, moment, happens) : moment;
    // À un contre un, certaines moqueries n'ont aucune phrase au singulier.
    if (!order(key).length) key = moment;
    if (recent.includes(candidate(key))) {
      if (g.tir && g.result.points === 5) key = "solo5";
      else if (key === "tir-reprise" || key === "reste") key = "frappe";
      else if (key === "quatre") key = "grosse";
      else if (key === "rajout2" || key === "rajout3") key = "rajout";
      else if (key === "place") key = "carreau";
      else if (verdict) key = moment;
    }
    const { instead, call } = linked ? { instead: linked } : final ? {} : personal(g, moment, happens),
      id = instead ?? candidate(key);
    if ((!final && recent.includes(id)) || id === recent.at(-1)) return null;
    if (!instead) advance(key, id);
    joked = !isSerious(id);
    told.add(id);
    lastMoment = moment;
    recent.push(id);
    if (recent.length > 4) recent.shift();
    previous = last.id;
    streak = adjacent ? streak + 1 : 1;
    const said = [call, id, verdict && scoreLine(g, moment, happens)];
    const episode = verdict ? pastis(g) : null;
    if (episode) said.push(episode);
    else if (verdict && g.phase === "won" && !g.defi && happens("farewell", odds.farewell))
      said.push(candidate("gang-fin"));
    if (!episode && verdict && tense && moment !== "douze-partout" && once("tension") && happens("tension", odds.tension)) {
      said.push(once("tension"));
      told.add(once("tension"));
    }
    return said.filter(Boolean);
  }

  return (g) => {
    const said = react(g);
    if (!g.last || said?.length > 1 || (!said && g.last.id - previous <= 1)) return said;
    const id = hint(g);
    if (!id) return said;
    told.add(id);
    hinted = g.round;
    if (!said) streak = 1;
    previous = g.last.id;
    return [...(said ?? []), id];
  };
}
