import test from "node:test";
import assert from "node:assert/strict";
import { radius, dist } from "../lib/physics.mjs";
import { points } from "../lib/game.mjs";
import { drawnRadius, smallestInPlan } from "../lib/plan-size.mjs";

test("sur le plan, deux boules voisines se touchent sans se couvrir, quels que soient les diamètres", () => {
  for (const k of [0, 1, 2]) for (const j of [0, 1, 2]) {
    const a = { id: 1, player: 0, k, x: 0, z: 7, y: radius(k) };
    const b = { id: 2, player: 1, k: j, x: radius(k) + radius(j), z: 7, y: radius(j) };
    const balls = [a, b, { id: 3, k: 3, x: -0.2, z: 7 }];
    const before = structuredClone(balls);
    for (const scale of [65, 110, 300]) {
      const r = p => drawnRadius(p, scale, smallestInPlan, balls);
      assert.ok(Math.abs(r(a) + r(b) - dist(a, b)) < 1e-9);
      assert.ok(r(a) >= radius(k) && r(b) >= radius(j));
    }
    assert.deepEqual(balls, before);
    assert.deepEqual(points({ balls }), { team: 0, n: 1 });
  }
});

test("le grossissement des boules isolées et la caméra de jeu restent inchangés", () => {
  const a = { id: 1, k: 0, x: 0, z: 8 }, b = { ...a, id: 2, x: 0.08 };
  assert.ok(2 * smallestInPlan > dist(a, b) * 100);
  for (const other of [{ ...b, out: true }, { ...b, k: 3 }, { ...b, q: {} }, { ...b, x: 1 }])
    assert.equal(drawnRadius(a, 100, smallestInPlan, [a, other]), 0.085);
  assert.equal(drawnRadius(a, 50, 3, [a, b]), 0.06);
});
