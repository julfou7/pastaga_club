import assert from "node:assert/strict";
import test from "node:test";
import { grandView, lowView, playView, readable, resultView } from "../lib/cameras.mjs";
import { anyMap, drawMap, entranceOf, maps, nightOf } from "../lib/maps.mjs";
import { chances } from "../lib/odds.mjs";
import { floorNews } from "../lib/show.js";
import { cheerOf, headline, retake } from "../lib/stakes.mjs";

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

test("the hall celebrates a shot that takes the point back, and no other", () => {
  const boule = (id, player, z) => ({ id, player, k: 0, x: 0, z }),
    cochonnet = { id: 1, player: 0, k: 3, x: 0, z: 8 },
    // The boule of the other team was at 10 cm, mine at 50 cm.
    before = [cochonnet, boule(2, 1, 8.1), boule(3, 0, 8.5)],
    shot = (balls, more = {}, last = {}) =>
      game([2, 1], { map: "masters", phase: "play", turn: 1, size: 1, players: [{ name: "Julian" }, { name: "Fanny" }], balls, last: { id: 4, actor: 0, k: 0, aim: { style: 2 }, before, call: null, ...last }, ...more }),
    taken = [cochonnet, boule(2, 1, 11), boule(3, 0, 8.5), boule(4, 0, 9.5)];
  assert.equal(retake(shot(taken)).team, 0);
  assert.equal(cheerOf(shot(taken)), 2900);
  assert.equal(floorNews(shot(taken)).big, "POINT REPRIS");
  // The carreau keeps its own word on the floor.
  assert.equal(floorNews(shot(taken, {}, { call: "carreau" })).big, "CARREAU !");
  // Touched, but the point stays on the other side.
  assert.equal(retake(shot([cochonnet, boule(2, 1, 8.4), boule(3, 0, 8.5), boule(4, 0, 9.5)])), null);
  // Nothing driven away, a pointed boule, a point already held, another ground, a mène that is over.
  assert.equal(retake(shot([...before, boule(4, 0, 8.02)])), null);
  assert.equal(retake(shot(taken, {}, { aim: { style: 0 } })), null);
  assert.equal(retake(shot(taken, {}, { actor: 0, before: [cochonnet, boule(2, 1, 9), boule(3, 0, 8.5)] })), null);
  assert.equal(cheerOf(shot(taken, { map: "port" })), 0);
  assert.equal(retake(shot(taken, { phase: "end" })), null);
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

test("the words on the floor never show upside down, nor lying on their side", () => {
  const spot = { x: 0.3, z: 8 },
    b = { left: -2, right: 2, near: -0.6, far: 14 };
  for (const narrow of [true, false]) {
    assert.ok(readable(playView(spot, narrow).yaw));
    assert.ok(readable(resultView(spot, narrow).yaw));
    assert.ok(!readable(lowView(spot, b, narrow).yaw), "from behind the jack");
    for (const turned of [false, true])
      for (let id = 0; id < 40; id++) {
        const { yaw } = grandView("masters", id, { x: 0, z: 0 }, spot, narrow, 0, turned),
          across = Math.abs(yaw) > 1.2;
        assert.equal(readable(yaw), !across);
      }
  }
});
