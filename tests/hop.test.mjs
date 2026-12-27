import test from "node:test";
import assert from "node:assert/strict";
import { createHop, hop } from "../lib/hop.mjs";

const game = (z = 8, more = {}) => ({ id: "g", seq: 1, turn: 0, last: { id: "but" }, balls: [{ id: "but", k: 3, x: 0, z }], ...more });
const lasts = hop.times * hop.beat + hop.fade;

test("Au début de mon tour, la flèche fait trois bonds puis disparaît", () => {
  const show = createHop(),
    g = game(),
    ups = [];
  for (let now = 1000; now < 1000 + hop.times * hop.beat; now += 20) ups.push(show(g, { now, mine: true }).up);
  const tops = ups.filter((u, i) => i && u > ups[i - 1] && u >= (ups[i + 1] ?? 0));
  assert.equal(tops.length, 3);
  assert.equal(show(g, { now: 1000 + lasts, mine: true }), null);
  assert.equal(show(g, { now: 60000, mine: true }), null);
  assert.ok(show(game(8, { seq: 2 }), { now: 61000, mine: true }), "elle revient au tour suivant");
});

test("Au tour des autres, pas de flèche, sauf si le but vient d'être lancé ou déplacé", () => {
  const show = createHop();
  assert.equal(show(game(), { now: 0 }), null);
  assert.equal(show(game(8), { now: 100, running: true }), null);
  assert.ok(show(game(8), { now: 200, running: true, stopped: true }));
  assert.equal(show(game(8), { now: 9000, running: true, stopped: true }), null);
  assert.equal(show(game(8.1), { now: 9100 }), null, "à peine poussé");
  assert.ok(show(game(9), { now: 9200 }), "poussé loin");
});

test("Une jauge arrête la flèche, et sans animation elle reste immobile deux secondes", () => {
  const show = createHop();
  assert.ok(show(game(), { now: 0, mine: true }));
  assert.equal(show(game(), { now: 100, mine: true, gauging: true }), null);
  assert.equal(show(game(), { now: 200, mine: true }), null);
  const calm = createHop();
  assert.deepEqual(calm(game(), { now: 0, mine: true, calm: true }), { up: 0, solid: 1 });
  assert.deepEqual(calm(game(), { now: 1900, mine: true, calm: true }), { up: 0, solid: 1 });
  assert.equal(calm(game(), { now: 2000, mine: true, calm: true }), null);
});
