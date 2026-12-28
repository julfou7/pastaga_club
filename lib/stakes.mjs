import { isLaidOut } from "./solo.mjs";
import { limits } from "./calls.mjs";
import { goalOf, isLive, points, ranking, remaining } from "./game.mjs";
import { maps } from "./maps.mjs";
import { dist, isShot } from "./physics.mjs";

// What is at stake, from 0 to 1. The public follows it: next to nothing at 0-0, then more and more
// as a team nears the last point, and most of all when the score is close.
// The last of « Les 100 défis » take place at the end of a game: their score counts.
const isScored = (g) => Boolean(g.cent && Math.max(...g.score));
export function stakes({ score, goal, tir, defi, drill, cent }) {
  // No score to follow: twenty shots alone, or a mène laid out in advance.
  if (tir || defi || drill || (cent && !Math.max(...score))) return 0.3;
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
  if (g.phase !== "play" || g.tir || (isLaidOut(g) && !isScored(g)) || remaining(g, 0) + remaining(g, 1) !== 1) return false;
  const goal = goalOf(g.goal),
    t = g.turn % 2,
    { team, n } = points(g),
    mine = g.score[t] + (team === t ? n : 0);
  return mine < goal && (mine + 1 >= goal || (team === 1 - t && g.score[team] + n >= goal));
}

// The shot that has just taken the point back: it drove an opposing boule away, and the point changed sides. Its team,
// its player and the gap to the jack, or null. A shot that hits without taking the point is not one.
export function retake(g) {
  const { last } = g;
  if (g.phase !== "play" || g.tir || isLaidOut(g) || g.kid || !last || last.k === 3 || !isShot(last.aim.style)) return null;
  const side = last.actor % 2,
    driven = (b) => {
      const now = g.balls.find((p) => p.id === b.id);
      return !now || dist(now, b) > limits.driven;
    };
  if (points({ balls: last.before }).team !== 1 - side || points(g).team !== side) return null;
  if (!last.before.some((b) => b.k !== 3 && b.player % 2 !== side && driven(b))) return null;
  return { team: side, name: g.players[last.actor]?.name ?? "", gap: ranking(g)[0].d, carreau: last.call === "carreau" };
}
// How long a hall celebrates it, in ms. A computer that plays next lets it finish, and the lights come back.
export const cheerTime = 2600;
export const cheerOf = (g) => (maps[g.map]?.indoor && isLive(g) && retake(g) ? cheerTime + 300 : 0);

// What the boards of a hall announce between two throws, as in tennis: the mène that one point is enough to win,
// until its cochonnet is thrown, then the boule that can end the game. Nothing the score does not say already.
export function headline(g) {
  if (g.tir || isLaidOut(g)) return "";
  if (g.phase === "jack" && Math.max(...g.score) === goalOf(g.goal) - 1) return "MÈNE DE MATCH";
  return decisive(g) ? "BALLE DE MATCH" : "";
}
