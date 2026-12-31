import test from "node:test";
import assert from "node:assert/strict";
import { habits, wayOf, wayShown, waysOf } from "../lib/garde-robe.mjs";
import { groups } from "../lib/perso.mjs";
import { wornTop } from "../lib/port-haut.js";

const way = (haut, porthaut) => wayOf({ tenue: { haut, porthaut } });

test("chaque haut n'offre que ce que sa coupe sait faire", () => {
  assert.deepEqual(waysOf("tshirt"), ["droit", "rentre"]);
  assert.deepEqual(waysOf("fede-sweat"), ["droit", "manches"]);
  assert.deepEqual(waysOf("fede-polo"), ["droit", "rentre", "col", "rentrecol"]);
  assert.deepEqual(waysOf("carreaux").sort(), Object.keys(groups.porthaut.options).sort());
  for (const haut of ["polo", "calanque", "obtus-doudoune", undefined, "toString"]) assert.deepEqual(waysOf(haut), ["droit"]);
});

test("une façon gardée d'un autre haut laisse de côté ce que celui-ci ne sait pas faire", () => {
  assert.equal(way("tshirt", "total").name, "tucked");
  assert.equal(wayShown("tshirt", "total"), "rentre");
  assert.equal(wayShown("fede-polo", "total"), "rentrecol");
  assert.equal(way("fede-sweat", "rentrecol"), null);
  assert.equal(wayShown("fede-sweat", "rentrecol"), "droit");
  assert.equal(way("polo", "total"), null);
  assert.equal(way("carreaux", "droit"), null);
  for (const haut of Object.keys(habits)) for (const one of Object.keys(groups.porthaut.options)) assert.ok(waysOf(haut).includes(wayShown(haut, one)), `${haut} ${one}`);
});

test("rentré, le bas passe sous la ceinture et le haut du buste ne bouge pas", () => {
  const points = Float32Array.from([0.17, 0.82, 0.03, 0.17, 0.95, 0.03, 0.18, 1.3, 0.03]),
    { points: p, from } = wornTop(points, new Float32Array(6), { cote: 1.5, boites: {} }, [], { tucked: true });
  assert.equal(from, null);
  assert.ok(p[1] > 0.93 && p[1] < 0.95 && p[0] < 0.13);
  assert.ok(p[3] < 0.16);
  assert.deepEqual([...p.slice(6)], [...points.slice(6)]);
  assert.ok(Math.abs(points[1] - 0.82) < 1e-6, "les points de la coupe restent les siens");
});
