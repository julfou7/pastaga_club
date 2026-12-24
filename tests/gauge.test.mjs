import test from "node:test";
import assert from "node:assert/strict";
import { draw, needleAt, seenAt } from "../lib/gauge.mjs";
import { tuning, pointWindow } from "../lib/physics.mjs";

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
  for (const frame of [1000 / 120, 1000 / 60, 1000 / 30, 1000 / 15]) {
    const time = 1000 + frame * 9.5,
      shown = needleAt({ start: 1000, sweep }, 1000 + frame * 9);
    // The device may draw one more picture before it handles the gesture.
    for (const later of [0, frame])
      assert.ok(Math.abs(seenAt(play(frame, time + later), time) - shown) < 1e-9);
  }
});

test("une aiguille vue au milieu du vert donne un geste dans le vert, même sur un appareil lent", () => {
  const { line } = pointWindow(1, 0, 8);
  const frame = sweep / 2 / 12; // about 21 pictures a second, with one on the very middle
  const time = 1000 + 12.8 * frame,
    charge = play(frame, time),
    value = (at) => 2 * at - 1;
  assert.ok(Math.abs(value(seenAt(charge, time))) < line[1]);
  // What the clock says is already out of the green.
  assert.ok(Math.abs(value(needleAt(charge, time))) > line[1]);
});

test("un geste fait avant la première image part du début de la jauge", () => {
  assert.equal(seenAt({ start: 0, sweep }, 5), 0);
  assert.equal(seenAt(play(16, 1050), 990), 0);
});
