import test from "node:test";
import assert from "node:assert/strict";
import { decisive, stakes } from "../lib/stakes.mjs";

const at = (a, b, more) => stakes({ score: [a, b], goal: 13, ...more });

test("L'enjeu part de zéro, monte avec la partie et surtout quand le score est serré", () => {
  assert.equal(at(0, 0), 0);
  assert.equal(at(12, 12), 1);
  // Sans score, un tir de précision ou un défi garde un public poli.
  assert.equal(at(0, 0, { tir: {} }), 0.3);
  assert.equal(at(5, 9), at(9, 5));
  for (let n = 1; n < 13; n++) assert.ok(at(n, n) > at(n - 1, n - 1));
  assert.ok(at(1, 0) < 0.12);
  assert.ok(at(12, 11) > at(12, 6) && at(12, 6) > at(12, 2));
  assert.equal(at(6, 6, { goal: 7 }), 1);
  assert.ok(at(13, 12) > 0.9);
});

// Boules at `cm` from the jack: [team, cm]. Team 0 holds the last boule of the mène.
const last = (score, boules, more) => ({
  phase: "play",
  goal: 7,
  turn: 0,
  score,
  left: [1, 0],
  balls: [{ id: 0, k: 3, x: 0, z: 8 }, ...boules.map(([team, cm], i) => ({ id: i + 1, k: 1, player: team, x: 0.05 + cm / 100, z: 8 }))],
  ...more,
});
test("Une boule est décisive quand elle est la dernière et peut finir la partie", () => {
  // Taking the point is enough to win, or the others win if nothing changes.
  assert.equal(decisive(last([6, 0], [[1, 20]])), true);
  assert.equal(decisive(last([0, 5], [[1, 20], [1, 30], [0, 90]])), true);
  assert.equal(decisive(last([5, 0], [[0, 20], [1, 30]])), true);
  // Not at stake yet, already won, or not the last boule.
  assert.equal(decisive(last([5, 5], [[1, 20], [0, 60]])), false);
  assert.equal(decisive(last([6, 6], [[0, 20], [1, 60]])), false);
  assert.equal(decisive(last([6, 6], [[1, 20]], { left: [1, 1] })), false);
  assert.equal(decisive(last([6, 6], [[1, 20]], { left: [2, 0] })), false);
  // Out of a game, or in a longer one.
  assert.equal(decisive(last([6, 6], [[1, 20]], { goal: 13 })), false);
  for (const more of [{ phase: "won" }, { phase: "jack" }, { defi: {} }, { tir: {} }]) assert.equal(decisive(last([6, 6], [[1, 20]], more)), false);
});
test("Une victoire que seul un tir donnerait n’est pas annoncée", () => {
  // Pointing brings 1 point, clearing the boule at 20 cm would bring 3.
  assert.equal(decisive(last([4, 0], [[1, 20], [0, 30], [0, 40], [1, 90]])), false);
});
