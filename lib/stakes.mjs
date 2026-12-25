import { goalOf, points, remaining } from "./game.mjs";

// What is at stake, from 0 to 1. The public follows it: next to nothing at 0-0, then more and more
// as a team nears the last point, and most of all when the score is close.
export function stakes({ score, goal, tir, defi }) {
  // No score to follow: twenty shots alone, or the situation of the day.
  if (tir || defi) return 0.3;
  const last = goalOf(goal),
    ahead = Math.max(...score),
    gap = ahead - Math.min(...score),
    // From 1 at a tie down to 0 when half the points of a game separate the teams.
    close = Math.max(0, 1 - gap / (last / 2));
  return Math.min(1, ahead / (last - 1)) * (0.45 + 0.55 * close);
}

// True when the next boule can end the game: the last one of the mène, when the other team wins if
// nothing changes, or when taking the point is enough to win. The score on screen says as much. A win
// that only a shot could bring does not count, and neither does one already in hand: the game never
// hints at what to play.
export function decisive(g) {
  if (g.phase !== "play" || g.tir || g.defi || remaining(g, 0) + remaining(g, 1) !== 1) return false;
  const goal = goalOf(g.goal),
    t = g.turn % 2,
    { team, n } = points(g),
    mine = g.score[t] + (team === t ? n : 0);
  return mine < goal && (mine + 1 >= goal || (team === 1 - t && g.score[team] + n >= goal));
}

// What the boards of a hall announce between two throws, as in tennis: the mène that one point is enough to win,
// until its cochonnet is thrown, then the boule that can end the game. Nothing the score does not say already.
export function headline(g) {
  if (g.tir || g.defi) return "";
  if (g.phase === "jack" && Math.max(...g.score) === goalOf(g.goal) - 1) return "MÈNE DE MATCH";
  return decisive(g) ? "BALLE DE MATCH" : "";
}
