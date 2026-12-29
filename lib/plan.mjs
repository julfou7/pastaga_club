// What a computer thinks of a throw before it plays: its chances, from its own errors and from the distance. It uses
// the same settings as the throws (`forceOf`, `swayOf`), so that a change of difficulty changes its choices too. It
// knows nothing that a player could not see. The figures were fitted on 25,000 simulated throws (docs/GAMEPLAY.md).
import { clamp, dist, forceOf, isShot, landing, strain, swayOf, sweepOf, tuning } from "./physics.mjs";

// Half of the width of what a shot forgives: `line` in metres at the target, `force` in share of the speed. `top`: the
// share of hits when nothing goes wrong with the hand.
const forgives = { line: 0.063, force: 0.041, top: 0.86 };
// A shot that comes down `back` (m) before its target, to bounce and roll there. The gauge is the one of the landing, and
// the ground decides more: `line` is what it forgives (m at the target), hands included. Fitted on 48,000 throws.
export const short = { back: 2.5, line: 0.11, top: 0.54 };
// How much an error of force counts in the length, by throw: Portée loses its backspin when it is too strong.
const long = { 0: 0.1, 1: 0.65, 4: 0 };
// Mean error of an even draw between -1 and 1.
const usual = 0.58;

// Error of a computer on each gauge: a faster needle is harder to stop.
export const missOf = (skill, style) =>
  isShot(style) ? (skill.shot * sweepOf(2)) / sweepOf(style) : (skill.point * sweepOf(0)) / sweepOf(style);
// Chances to drive away a boule at `len` (m), nothing in the way.
export function hitOdds(skill, k, style, len) {
  const miss = missOf(skill, style),
    { line, force, top } = forgives;
  return top * Math.min(1, line / len / (swayOf(style, k, len) * miss)) * Math.min(1, force / (forceOf(style, k, len) * miss));
}
// The same when it is played short. A ground full of stones takes a part of it away.
export function shortOdds(skill, k, len, stones = tuning.ground.stones) {
  const aside = len * swayOf(2, k, len - short.back) * missOf(skill, 2);
  return short.top * Math.min(1, short.line / aside) * Math.min(1, tuning.ground.stones / stones) ** 0.3;
}
// Chances to stop within `gap` (m) of a jack at `len`. `stones`: how many on the way of the roll. `shut`: a boule is there.
export function placeOdds(skill, k, style, len, gap, { stones = 0, shut = false } = {}) {
  const spot = dist(landing(k, style, { x: 0, z: len })),
    miss = usual * missOf(skill, style) * len,
    aim = usual * skill.spread[k === 0 ? 0 : 1] * strain(len),
    ground = 0.17 * stones,
    far = Math.hypot(aim * (style === 4 ? 1 / tuning.point.roll.share : 1.2), long[style] * miss * forceOf(style, k, spot), ground),
    side = Math.hypot(aim, miss * swayOf(style, k, spot), 0.7 * ground),
    odds = 1 - Math.exp((-0.23 * gap * gap) / (far * side));
  // From afar, a boule in the way is pushed more often than it stops the roll.
  return !shut || style === 1 ? odds : odds * (style === 4 ? 0.3 : clamp(0.4 + 0.1 * (len - 6.4), 0.4, 0.75));
}
// What a computer usually does over a whole game, with a jack at the usual distance: share of its shots that hit, and
// mean gap (m) of its pointed boules. In a game the other boules get in the way, more for those who point last: `crowd`
// makes up for it, by role.
const crowd = [1.5, 1.6, 1.8];
export const usualHits = (skill, k) => hitOdds(skill, k, 2, tuning.reach.even);
export function usualGap(skill, k) {
  const gap = 0.5;
  return crowd[k] * (gap / 2) * Math.sqrt(Math.PI / -Math.log(1 - placeOdds(skill, k, 0, tuning.reach.even, gap)));
}
