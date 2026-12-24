import { goalOf } from "./game.mjs";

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
