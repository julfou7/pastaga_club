import { limits } from "./calls.mjs";
import { goalOf, jack, points, ranking } from "./game.mjs";
import { dist } from "./physics.mjs";

// Une prise par fichier dans public/sons/voix. Aucun tirage au sort.
export const lines = {
  enjeu: "Et voilà le point !",
  reprise: "Il reprend le point.",
  belle: "Ah, celle-là, elle est bien jouée.",
  serre: "Ça se joue à un cheveu.",
  bec: "Elle touche et elle prend le point.",
  biberon: "Collée au bouchon !",
  frappe: "C’est frappé.",
  palet: "Superbe palet !",
  double: "Il en sort plusieurs d’un coup !",
  carreau: "Oh, le carreau !",
  place: "Carreau ! Mais quel carreau !",
  nulle: "Mène nulle.",
  un: "Et un point.",
  seul: "Un point.",
  mene: "Belle mène.",
  grosse: "Oh, la grosse mène !",
  victoire: "Et c’est gagné !",
  fanny: "Treize à zéro ! Fanny !",
};

function outcome({ phase, score, result, goal }) {
  if (phase === "won")
    return score.includes(0) && goalOf(goal) === 13 ? "fanny" : "victoire";
  if (result.n < 1 || result.team < 0) return "nulle";
  if (result.n === 1) return "un";
  return result.n >= 4 ? "grosse" : "mene";
}

function shot(g, tookPoint, decisive) {
  const { last, balls } = g;
  if (last.call === "carreau") {
    // Réserver la réaction la plus vive au carreau qui retourne la situation.
    return tookPoint && decisive ? "place" : "carreau";
  }
  if (last.call === "palet" && tookPoint) return "palet";
  if (last.call === "carambolage") {
    // Chasser deux boules ne signifie pas que les deux sont sorties du terrain.
    const out = last.before.filter((b) =>
      b.k !== 3 && b.player % 2 !== last.actor % 2 && !balls.some((p) => p.id === b.id),
    );
    if (out.length >= 2) return "double";
  }
  if (last.hit !== "hit") return null;
  const chased = last.before.some((b) => {
    if (b.k === 3 || b.player % 2 === last.actor % 2) return false;
    const now = balls.find((p) => p.id === b.id);
    return !now || dist(now, b) > limits.driven;
  });
  return chased ? "frappe" : null;
}

// Une seule observation, après l'arrêt de toutes les boules. Le résultat fait foi,
// même si le bouchon est sorti ou si le dernier coup est spectaculaire.
export function momentOf(g) {
  const { last } = g;
  if (!last || last.k === 3) return null;
  // En solo le résultat note une cible, jamais une mène, même au 20e tir.
  if (g.tir) {
    if (g.phase !== "end" || !(g.result?.points >= 3)) return null;
    if (last.call === "carreau" || last.call === "palet") return last.call;
    return "frappe";
  }
  if (g.result) return outcome(g);
  if (!jack(g)) return null;
  const team = last.actor % 2,
    before = points({ balls: last.before }),
    after = points(g),
    tookPoint = before.team === 1 - team && after.team === team;
  // Le point peut suffire pour gagner, mais le score ne bouge qu'en fin de mène.
  const goal = goalOf(g.goal),
    decisive = g.score[team] + after.n >= goal || g.score[1 - team] + before.n >= goal;
  if (last.aim.style === 2) return shot(g, tookPoint, decisive);

  const order = ranking(g),
    mine = order.find((p) => p.id === last.id),
    rival = order.find((p) => p.team !== team);
  if (!mine) return null;
  if (last.call === "biberon") return "biberon";
  if (tookPoint && mine === order[0] && last.call === "bec") return "bec";
  // La boule jouée doit être la meilleure de son camp, même si elle reste seconde.
  if (rival && mine === order.find((p) => p.team === team) && Math.abs(mine.d - rival.d) < 0.02)
    return "serre";
  if (!tookPoint || mine !== order[0]) return null;
  if (decisive) return "enjeu";
  return mine.d < 0.1 ? "belle" : "reprise";
}

// Une doublette ou une triplette joue douze boules par mène. Laisser de la place
// aux bruits du jeu, surtout quand les ordinateurs enchaînent les coups.
export function createCommentator() {
  let round, count = 0, previous = -Infinity, lastLine, lastResult;
  return (g) => {
    const moment = momentOf(g);
    if (!moment) return null;
    if (g.result && !g.tir) {
      const line = moment === "un" && lastResult === "un" ? "seul" : moment;
      if (line === lastResult && g.phase !== "won") {
        lastResult = null;
        return null;
      }
      lastResult = line;
      return line;
    }
    if (g.round !== round) {
      round = g.round;
      count = 0;
    }
    const strong = ["carreau", "place", "biberon", "double", "enjeu"].includes(moment);
    if (count >= 3 || (!strong && (count >= 2 || g.last.id - previous < 3))) return null;
    if (moment === lastLine && g.last.id - previous < 8) return null;
    count++;
    previous = g.last.id;
    lastLine = moment;
    return moment;
  };
}
