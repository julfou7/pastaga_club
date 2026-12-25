import assert from "node:assert/strict";
import test from "node:test";
import { anyMap, drawMap, entranceOf, maps, nightOf } from "../lib/maps.mjs";
import { chances } from "../lib/odds.mjs";
import { floorNews } from "../lib/show.js";
import { headline } from "../lib/stakes.mjs";

test("one against one, the floor shows the names of the players, not of the teams", () => {
  const players = ["Julian", "Fanny", "Marius", "Nine"].map((name) => ({ name })),
    end = { phase: "end", round: 2, result: { team: 0, n: 1 } };
  assert.deepEqual(floorNews(game([3, 1], { ...end, size: 1, players: players.slice(0, 2) })).names, ["JULIAN", "FANNY"]);
  assert.deepEqual(floorNews(game([3, 1], { ...end, players })).names, ["LES CIGALES", "LES FADAS"]);
});

const game = (score, more = {}) => ({ goal: 13, size: 2, score, history: [], ...more });

test("indoors, the light never changes: no night to choose or to draw", () => {
  assert.equal(maps.masters.indoor, true);
  assert.equal(nightOf("masters"), undefined);
  const drawn = Array.from({ length: 200 }, (_, i) => drawMap(anyMap, () => (i + 0.5) / 200));
  assert.ok(drawn.includes("masters"));
  assert.ok(drawn.every((map) => Object.hasOwn(maps, map)));
});

test("a computer waits for the entrance, only before the first throw of a game", () => {
  assert.equal(entranceOf({ map: "masters", round: 1 }), 4800);
  assert.equal(entranceOf({ map: "masters", round: 1, last: {} }), 0);
  assert.equal(entranceOf({ map: "masters", round: 2 }), 0);
  assert.equal(entranceOf({ map: "masters", round: 1, tir: {} }), 0);
  assert.equal(entranceOf({ map: "port", round: 1 }), 0);
});

test("the chances to win follow the score", () => {
  for (const size of [1, 2, 3]) {
    const [a, b] = chances(game([0, 0], { size }));
    assert.ok(Math.abs(a - 0.5) < 1e-9 && Math.abs(a + b - 1) < 1e-9);
  }
  let last = 0;
  for (let n = 0; n <= 13; n++) {
    const [a] = chances(game([n, 6]));
    assert.ok(a > last, `${n} to 6`);
    last = a;
  }
  assert.equal(last, 1);
  assert.deepEqual(chances(game([4, 13])), [0, 1]);
  // The other side of the same score.
  assert.ok(Math.abs(chances(game([9, 5]))[0] - chances(game([5, 9]))[1]) < 1e-9);
});

test("the mènes already won count too, and the boules on the ground never do", () => {
  const history = Array.from({ length: 6 }, () => ({ team: 0, n: 1 }));
  assert.ok(chances(game([6, 6], { history }))[0] > 0.5);
  assert.deepEqual(chances(game([6, 6], { boules: [{ team: 0 }], phase: "play" })), chances(game([6, 6])));
});

test("the boards announce the mène that can end the game", () => {
  assert.equal(headline(game([12, 3], { phase: "jack" })), "MÈNE DE MATCH");
  assert.equal(headline(game([11, 3], { phase: "jack" })), "");
  assert.equal(headline(game([12, 3], { phase: "jack", tir: {} })), "");
});
