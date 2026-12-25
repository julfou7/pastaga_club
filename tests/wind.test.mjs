import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { maps } from "../lib/maps.mjs";
import { airs, digs, gustAt, lasts, raisedBy } from "../lib/wind.mjs";
import { tuning } from "../lib/physics.mjs";
import { newSoil, zoneAt, zonesToDraw } from "../lib/ground.mjs";

test("Chaque terrain a son air", () => {
  assert.deepEqual(Object.keys(airs).sort(), Object.keys(maps).sort());
});

test("Une rafale passe de temps en temps, monte et retombe sans à-coup", () => {
  for (const [map, { every }] of Object.entries(airs)) {
    const seen = new Set();
    let last = 0,
      windy = 0;
    for (let t = 0; t < 600; t += 0.02) {
      const { n, age, force } = gustAt(t, every);
      assert.ok(force >= 0 && force <= 1 && age <= lasts);
      assert.ok(Math.abs(force - last) < 0.02, map);
      last = force;
      if (force) {
        seen.add(n);
        windy += 0.02;
      }
    }
    assert.ok(seen.size >= Math.floor(600 / every), map);
    // The air is still most of the time.
    assert.ok(windy < 600 * 0.45, map);
  }
});

test("Plus la chute est rapide, plus elle soulève de poussière, et le cochonnet presque pas", () => {
  const at = (v, k = 1, zone) => raisedBy({ v, k }, "vague", zone).amount;
  assert.equal(at(0.9), 0);
  assert.ok(at(3) < at(6));
  assert.ok(at(6, 3) < at(6) / 2);
  assert.ok(at(6, 1, "hard") < at(6) / 2);
  assert.ok(at(6, 1, "grass") < at(6, 1, "hard"));
  assert.ok(raisedBy({ v: 6, k: 1 }, "finale").amount < raisedBy({ v: 6, k: 1 }, "candou").amount);
});

test("Un tir au fer qui tape le sol sans rien toucher avant soulève une gerbe", () => {
  const land = { type: "ground", v: 5.4, k: 1 },
    hit = { type: "hit", v: 9 };
  assert.ok(digs(land, 2, []));
  assert.ok(!digs(land, 2, [hit]), "après un choc, ce n'est plus un tir raté");
  assert.ok(!digs(land, 2, [land]), "le rebond suivant est ordinaire");
  for (const style of [0, 1, 3]) assert.ok(!digs(land, style, []));
  assert.ok(raisedBy(land, "candou", undefined, true).amount > raisedBy(land, "candou").amount);
  assert.ok(raisedBy(land, "vague", "hard", true).amount < raisedBy(land, "vague", undefined, true).amount / 2);
});

test("Un choc léger entre deux boules ne soulève rien, un choc fort un peu de poussière", () => {
  const blow = (v) => raisedBy({ type: "hit", v }, "candou").amount;
  assert.equal(blow(1.7), 0);
  assert.equal(blow(4), 0);
  assert.ok(blow(9) > 0.3);
  assert.ok(blow(9) < raisedBy({ type: "ground", v: 5.4, k: 1 }, "candou", undefined, true).amount);
});

test("La poussière lit la zone où la boule tombe, des deux côtés du terrain", () => {
  const origin = { x: 0.3, z: 1.05 };
  for (const side of [1, -1]) {
    const soil = { seed: newSoil(() => 0.4), side, set: maps.vague.ground };
    for (const { kind, x, z } of zonesToDraw(soil, tuning.ground))
      assert.equal(zoneAt(soil, origin, tuning.ground, side * x - origin.x, (side > 0 ? z : 15 - z) - origin.z), kind);
  }
  assert.equal(zoneAt(null, origin, tuning.ground, 0, 6), undefined);
});

test("Le vent ne touche pas aux boules", () => {
  for (const file of ["physics", "ground", "game"]) assert.doesNotMatch(readFileSync(new URL(`../lib/${file}.mjs`, import.meta.url), "utf8"), /wind\.mjs|dust\.js/);
});
