import test from "node:test";
import assert from "node:assert/strict";
import { stakes } from "../lib/stakes.mjs";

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
