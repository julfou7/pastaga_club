// Boules and rings unlocked by a level, until the first time they are played with: everyone then sees them.
// Going back to older ones says nothing. Only for show. Documented in docs/GAMEPLAY.md.
import { isLaidOut } from "./solo.mjs";
import { levelAt, unlockedAt } from "./collection.mjs";
import { ringsAt } from "./rings.mjs";

// How long the card stays on screen, in ms, unless the player starts a gauge or throws.
export const newsFor = 5000;
// What the levels between two experiences bring. The ids of the boules and of the rings are all different.
export const unlocked = (from, to) => {
  const ids = [];
  for (let n = levelAt(from).n + 1; n <= levelAt(to).n; n++) ids.push(...unlockedAt(n), ...ringsAt(n));
  return ids;
};
// What a player brings to a game. `fresh`: ids never played with yet.
export const newsOf = (fresh, { boules, rond }) => ({
  boulesNew: fresh.includes(boules) || undefined,
  rondNew: fresh.includes(rond) || undefined,
});
// The mène where a new ring is on the ground for the first time takes the place of `true` in `rondNew`.
export function layRing(g, owner) {
  if (owner?.rondNew === true) owner.rondNew = g.round;
}
export const ringNews = (g) => g.players?.findIndex((p) => p?.rondNew && p.rondNew === g.round) ?? -1;
const alone = (g) => g.tir || isLaidOut(g);
// What to show now: the seat, and "rond" or "boules". A ring shows until the first boule of its mène, boules when
// their player is about to throw the first one.
export function newsIn(g) {
  if (alone(g)) return null;
  const owner = ringNews(g);
  if (owner >= 0 && !g.balls.some((b) => b.k !== 3)) return { i: owner, kind: "rond" };
  const p = g.players[g.turn];
  if (g.phase === "play" && !p.bot && p.boulesNew && !g.deeds?.[g.turn]?.boules) return { i: g.turn, kind: "boules" };
  return null;
}
// Ids that the player `i` has now shown to everyone.
export function shownBy(g, i) {
  const p = g?.players[i];
  if (!p || p.bot || alone(g)) return [];
  return [p.boulesNew && g.deeds?.[i]?.boules && p.boules, Number.isInteger(p.rondNew) && p.rond].filter(Boolean);
}
