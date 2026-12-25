import test from "node:test";
import assert from "node:assert/strict";
import { draw, needleAt, seenAt } from "../lib/gauge.mjs";
import { landing, tuning, pointWindow } from "../lib/physics.mjs";

const [sweep] = tuning.point.sweep;
// Draws the gauge every `frame` ms until `until`.
function play(frame, until) {
  const charge = { start: 1000, sweep };
  for (let now = 1000; now <= until; now += frame) draw(charge, now);
  return charge;
}

test("l'aiguille va et revient", () => {
  const charge = { start: 0, sweep: 100 };
  assert.deepEqual([0, 50, 100, 150, 200].map((t) => needleAt(charge, t)), [0, 0.5, 1, 0.5, 0]);
});

test("le geste compte là où l'aiguille se voyait, à toute fréquence", () => {
  for (const frame of [1000 / 120, 1000 / 90, 1000 / 60]) {
    const time = 1000 + frame * 9.5,
      shown = needleAt({ start: 1000, sweep }, 1000 + frame * 9);
    // The device may draw one more picture before it handles the gesture.
    for (const later of [0, frame])
      assert.ok(Math.abs(seenAt(play(frame, time + later), time) - shown) < 1e-9);
  }
});

test("la page occupée ne retient pas l'aiguille : le geste compte à une image près", () => {
  const { line } = pointWindow(1, 0, landing(1, 0, { x: 0, z: 8 }).z),
    value = (at) => 2 * at - 1;
  for (const busy of [30, 50, 80, 120]) {
    // Nothing drawn by the page for `busy` ms, while the needle slides to the middle of the green.
    const time = 1000 + sweep / 2,
      seen = seenAt(play(1000 / 120, time - busy), time);
    assert.ok(needleAt({ start: 1000, sweep }, time) - seen <= 1000 / 60 / sweep + 1e-9);
    assert.ok(Math.abs(value(seen)) < line[1]);
  }
});

test("un geste fait avant la première image part du début de la jauge", () => {
  assert.equal(seenAt({ start: 0, sweep }, 5), 0);
  assert.equal(seenAt(play(16, 1050), 990), 0);
});
