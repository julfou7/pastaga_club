// Ce que Dédé remarque entre deux lancers : ce que le coup change, la situation, le tir au bouchon.
// Rien ici ne parle ni ne retient quoi que ce soit : lib/commentary.mjs choisit la phrase et le moment.
// Les numéros sont ceux des phrases de lib/commentary-lines.mjs. Voir docs/GAMEPLAY.md.
import { boulesOf, jack, laneBlocked, points, ranking, remaining } from "./game.mjs";
import { dist, isShot } from "./physics.mjs";
import { verdictOf } from "./verdict.mjs";

const glued = 0.12, // une boule qu'il faut tirer
  loose = 0.5, // une boule qui se reprend en pointant
  reach = 9.5, // au-delà, personne ne tire le bouchon
  meant = 0.12, // la cible d'un tir au bouchon est à cette distance de lui, au plus
  doubt = 0.2, // une boule d'en face si près de la cible pouvait être visée
  hugged = 0.2; // un bouchon « collé » à une boule

// Phrases « apres » : ce que le dernier lancer a changé. `strike` : il a chassé une boule d'en face.
export function changesOf(g, { strike, missedBefore }) {
  const { last } = g,
    j = jack(g),
    was = { balls: last.before };
  if (g.phase !== "play" || !j || !jack(was)) return [];
  const team = last.actor % 2,
    before = points(was),
    after = points(g),
    order = ranking(g),
    mine = order.find((p) => p.id === last.id),
    took = before.team === 1 - team && after.team === team,
    theirs = remaining(g, 1 - team),
    ours = remaining(g, team),
    facing = g.turn % 2 !== team,
    pointed = !isShot(last.aim.style),
    worse = Boolean(verdictOf(g)?.worse),
    found = [];
  if (strike === "carreau" && !worse) found.push(9);
  // Deux boules pour reprendre le point, ce n'est pas cher.
  if (strike && missedBefore && !took) found.push(8);
  if (strike && after.team === 1 - team && !facing) found.push(5);
  if (took && before.n >= 2) found.push(10);
  if (took && facing && pointed && mine?.d < glued) found.push(2, 11);
  if (took && ours && ours >= theirs) found.push(7);
  if (took && facing) found.push(1);
  if (took && mine?.d > 0.35) found.push(13);
  if (strike && !worse && theirs + ours > 0) found.push(6);
  if (pointed && mine) {
    const depth = dist(mine) - dist(j),
      aside = Math.abs(mine.x * j.z - mine.z * j.x) / dist(j);
    // Elle bouche le passage, et c'est elle qui l'a fermé.
    if (after.team !== team && laneBlocked(g) && !laneBlocked({ ...g, balls: g.balls.filter((b) => b.id !== last.id) }))
      found.push(12);
    if (after.team === team && mine === order[0] && depth < -0.05 && depth > -0.6 && aside < 0.1) found.push(3);
    if (after.team !== team && depth > 0.3 && aside < 0.4) found.push(4);
    if (after.team !== team && mine.d < 0.35 && mine === order.find((p) => p.team === team) && ours + theirs > 2) found.push(14);
  }
  return found;
}

// Phrases « avant » : ce que le prochain joueur a devant lui.
export function situationsOf(g) {
  const j = jack(g);
  if (g.phase !== "play" || !j) return [];
  const team = g.turn % 2,
    { team: holder, n } = points(g),
    behind = holder === 1 - team,
    mine = remaining(g, team),
    theirs = remaining(g, 1 - team),
    left = mine + theirs,
    length = dist(j),
    rival = behind ? ranking(g)[0].d : null,
    found = [];
  if (left === 1) found.push(4);
  if (mine === 1 && !theirs && behind) found.push(6);
  if (mine === 1 && theirs === 1) found.push(3);
  if (mine >= 2 && !theirs && holder === team) found.push(5);
  if (behind && n === 3) found.push(13);
  if (behind && n === 2) found.push(12);
  if (mine === 3 && theirs === 2) found.push(1);
  if (Math.max(mine, theirs) === 2 && Math.min(mine, theirs) === 1) found.push(2);
  if (behind && rival < glued) found.push(10);
  if (behind && rival > loose) found.push(11);
  // La distance se dit au début de la mène, tant qu'elle est nouvelle.
  if (left >= 2 * boulesOf(g) - 2) {
    if (Math.abs(length - 10) < 0.35) found.push(7);
    if (length > 9) found.push(9);
    if (length < 6.9) found.push(8);
  }
  if (behind && rival >= 0.2 && rival <= 0.45 && left > 1 && length < 9) found.push(14);
  return found;
}

// Ce qu'il parierait sur le prochain lancer, ou null si rien n'est clair.
export function guessOf(g) {
  const j = jack(g),
    { team } = points(g);
  if (g.phase !== "play" || !j || team !== 1 - (g.turn % 2)) return null;
  const rival = ranking(g)[0].d;
  return rival < 0.2 && dist(j) < 9 ? "tire" : rival > loose ? "pointe" : null;
}

// Un tir au bouchon peut sauver la mène, sans donner de points en face. Rend les indices qui conviennent.
export function jackHintsOf(g) {
  const j = jack(g),
    team = g.turn % 2,
    { team: holder, n } = points(g),
    mine = remaining(g, team),
    theirs = remaining(g, 1 - team);
  // La dernière boule de l'équipe : si l'autre camp en a encore, chacune lui vaudrait un point.
  if (!j || holder !== 1 - team || n < 2 || dist(j) > reach || (mine === 1 && theirs)) return [];
  return [n >= 3 && "indice-petit", mine === 1 && "indice-sauver"].filter(Boolean);
}

// Le dernier lancer visait-il le bouchon, et qu'a-t-il donné ? null si ce n'était pas un tir au bouchon.
// Dans le doute, null : tirer une boule proche du bouchon, ce n'est pas tirer le bouchon.
// `key` : la situation dans les phrases, `takes` : celles qui sont vraies.
export function jackShotOf(g) {
  const { last, result } = g;
  if (!last || last.k === 3 || g.tir || !isShot(last.aim.style)) return null;
  const was = jack({ balls: last.before }),
    near = (b) => dist(last.aim, b);
  if (!was || near(was) > meant || last.hit === "hit") return null;
  if (last.before.some((b) => b.k !== 3 && b.player % 2 !== last.actor % 2 && near(b) <= doubt)) return null;
  const now = jack(g),
    team = last.actor % 2,
    before = points({ balls: last.before }),
    losing = before.team === 1 - team,
    moved = now ? dist(now, was) : Infinity;
  if (moved < 0.01) return { key: "petit-rate", takes: [1, 2, 3, 4] };
  if (result?.reason === "But nul") {
    const saved = losing && result.team !== 1 - team;
    return { key: "petit-dehors", takes: [1, 3, 4, saved && 2, saved && !result.n && 5].filter(Boolean) };
  }
  if (!now) return null;
  const took = losing && points(g).team === team;
  if (moved < 0.15) return { key: "petit-bouge", takes: took ? [] : [1] };
  // Reprendre le point ne suffit pas : le bouchon peut s'arrêter à 3 m d'une boule qui était déjà là.
  const best = ranking(g)[0],
    stuck = took && best.d <= hugged && last.before.some((b) => b.id === best.id);
  return { key: "petit-bouge", takes: took ? (stuck ? [3] : []) : losing && points(g).team === 1 - team ? [2, 4] : [2] };
}

// Une remontée, vue à la fin d'une mène. `history` compte la mène qui vient de finir.
export function swingOf(history) {
  const run = [0, 0],
    leads = history.map(({ team, n }) => {
      if (n > 0) run[team] += n;
      return run[0] - run[1];
    }),
    now = leads.at(-1) ?? 0,
    then = leads.at(-2) ?? 0;
  if (!then || now === then) return [];
  const side = Math.sign(then),
    worst = Math.max(0, ...leads.map((lead) => lead * side)), // le plus grand retard rattrapé
    left = now * side;
  if (left >= then * side || worst < 4) return [];
  if (left < 0) return [3];
  if (left === 0) return worst >= 5 ? [4] : [];
  return left === 1 ? [2] : left <= worst / 2 ? [1] : [];
}

// Ce que Dédé pense des chances de gagner, à la fin d'une mène ou de la partie : des couples [phrases, numéros vrais ici],
// du plus fort au plus banal. `path` : les chances de la première équipe avant la partie, puis après chaque mène.
// Une seule mène ne suffit pas pour donner une équipe perdue. `doomed` : l'équipe qu'il a donnée perdue, et la phrase qu'il a dite. `late` : la fin approche. `floor` : le chiffre
// est écrit sur le sol. `joked` : il a déjà eu son mot sur ce chiffre.
export const lost = 0.05; // en dessous, il donne l'équipe perdue
export function pronosOf(path, { doomed, winner = -1, late, floor, joked } = {}) {
  const now = path.at(-1),
    then = path.at(-2),
    of = (p, team) => (team ? 1 - p : p),
    said = (n) => doomed?.id === `prono-bas-${n}`,
    found = [];
  if (then === undefined) return found;
  if (winner >= 0) {
    const worst = Math.min(...path.slice(0, -1).map((p) => of(p, winner)));
    if (doomed?.team === winner || worst <= 0.1) found.push(["prono-exploit", [1, said(2) && doomed.team === winner && 2, floor && 3]]);
    else if (doomed) found.push(["prono-juste", [said(2) && 1, 2]]);
  } else {
    for (const team of [0, 1]) {
      const was = path.slice(0, -1).map((p) => of(p, team)),
        chance = of(now, team);
      if (Math.min(...was) <= 0.15 && was.at(-1) < 0.35 && chance >= 0.35)
        found.push(["prono-remonte", [1, said(2) && doomed.team === team && 2, 3]]);
      if (Math.max(...was) >= 0.7 && was.at(-1) >= 0.5 && chance < 0.5)
        found.push(["prono-bascule", [1, 2, 3]], ["prono-sol", [floor && 6]]);
    }
    const low = Math.min(now, 1 - now),
      weak = now < 0.5 ? 0 : 1,
      one = low < 0.015; // ce que le sol arrondit à 1 %
    if (low <= lost && !doomed && path.length > 2) found.push(["prono-bas", [one && 1, 2, 3, 4]]);
    else if (low <= lost && doomed?.team === weak) found.push(["prono-rappel", [said(2) && 1, said(1) && one && 2, said(4) && 3]]);
    if (Math.abs(now - then) >= 0.25) found.push(["prono-choc", [1, 2]]);
    if (late && Math.abs(now - 0.5) <= 0.05) found.push(["prono-moitie", [1, 2]]);
    if (floor) found.push(["prono-sol", [...(joked ? [] : [1, 2, 3, 4]), one && 5]]);
  }
  return found.map(([key, takes]) => [key, takes.filter(Boolean)]).filter(([, takes]) => takes.length);
}
