// Ce qu'un tir change dans la mène. Un tir se juge sur le point et sur la marque au sol, pas seulement sur
// la boule qui reste : une boule partie peut laisser le point à une autre, placée en seconde.
// Rien ici ne choisit une phrase. Voir docs/GAMEPLAY.md, « Juger un tir ».
import { points, ranking } from "./game.mjs";
import { dist, isShot } from "./physics.mjs";

// Les points d'une équipe au sol : négatifs quand c'est l'autre qui les tient.
export const signed = ({ team, n }, mine) => (n > 0 && team >= 0 ? (team === mine ? n : -n) : 0);

// Le jugement du dernier tir, ou null si ce n'en est pas un, ou au tir de précision, qui note une cible.
export function verdictOf(g) {
  const { last, result } = g;
  if (!last || last.k === 3 || g.tir || !isShot(last.aim.style)) return null;
  const team = last.actor % 2,
    was = signed(points({ balls: last.before }), team),
    // Bouchon dehors : les points sont ceux que donne la règle.
    now = signed(result?.reason === "But nul" ? result : points(g), team),
    took = was <= 0 && now > 0,
    first = ranking(g)[0];
  return {
    was,
    now,
    took, // l'équipe prend le point qu'elle n'avait pas
    behind: now < 0, // le point est en face après le tir
    better: now > was,
    worse: now < was, // moins de points pour elle, ou plus en face
    // Le point vient d'une boule déjà là, qui n'a pas bougé.
    second: took && Boolean(first) && last.before.some((b) => b.id === first.id && dist(b, first) < 0.02),
  };
}
