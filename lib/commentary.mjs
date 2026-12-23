import { limits } from "./calls.mjs";
import { recordings } from "./commentary-lines.mjs";
import { boulesOf, goalOf, jack, points, ranking, remaining } from "./game.mjs";
import { dist, isShot } from "./physics.mjs";

// Intercaler les prises des deux voix pour une même situation.
export const lines = {};
const options = {};
for (const [moment, roles] of Object.entries(recordings)) {
  const ids = [];
  for (let i = 0; i < Math.max(...Object.values(roles).map((takes) => takes.length)); i++) {
    for (const [role, takes] of Object.entries(roles)) {
      if (!takes[i]) continue;
      const id = `${role}-${moment}-${i + 1}`;
      lines[id] = takes[i];
      ids.push(id);
    }
  }
  options[moment] = ids;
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

export function createCommentator() {
  const next = new Map(), recent = [];
  let previous = -Infinity, streak = 0, lastMoment;
  function indexOf(key) {
    if (next.has(key)) return next.get(key);
    // Le consultant peut réagir au premier beau coup dès la première mène.
    if (highlights.has(key) && key !== "carreau") {
      const analyst = options[key].findIndex((id) => id.startsWith("terrain-"));
      if (analyst >= 0 && !recent.at(-1)?.startsWith("terrain-")) return analyst;
    }
    return 0;
  }
  return (g) => {
    const moment = momentOf(g);
    if (!moment) return null;
    const verdict = g.result && !g.tir;
    if (moment === "trou" && lastMoment === "trou" && g.last.id - previous < 5) return null;
    // Deux numéros de séquence par tir en solo (mise en place et lancer).
    const adjacent = g.last.id - previous <= (g.tir ? 2 : 1);
    if (!verdict && adjacent && (!highlights.has(moment) || streak >= 2)) return null;

    // Tourner parmi les seules formulations exactes. Même historique, même voix
    // en réseau. Une réplique isolée ne doit pas revenir en boucle.
    // Si une formule précise vient de passer, le constat plus général reste vrai.
    let key = moment;
    const candidate = () => options[key][indexOf(key)];
    if (recent.includes(candidate())) {
      if (g.tir && g.result.points === 5) key = "solo5";
      else if (moment === "tir-reprise" || moment === "reste") key = "frappe";
      else if (moment === "quatre") key = "grosse";
      else if (moment === "rajout2" || moment === "rajout3") key = "rajout";
      else if (moment === "place") key = "carreau";
    }
    // Une seule victoire par partie. Varier selon le format, même en cas de 7-6.
    const id = key === "victoire" && goalOf(g.goal) === 7 ? options.victoire[1] : candidate();
    if ((!verdict && recent.includes(id)) || id === recent.at(-1)) return null;
    next.set(key, (indexOf(key) + 1) % options[key].length);
    lastMoment = moment;
    recent.push(id);
    if (recent.length > 4) recent.shift();
    previous = g.last.id;
    streak = adjacent ? streak + 1 : 1;
    return id;
  };
}
