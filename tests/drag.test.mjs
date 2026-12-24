import test from "node:test";
import assert from "node:assert/strict";
import { follow, gain } from "../lib/drag.mjs";

// A straight gesture of `length` points in `ms`, with an event every `every` ms.
function swipe(length, ms, every, first = false) {
  let drag = { first, x: 0, y: 0, t: 0, speed: 0, at: { x: 100, y: 500 } };
  for (let t = every; t <= ms; t += every) drag = follow(drag, { x: 0, y: (-length * t) / ms, t });
  return 500 - drag.at.y;
}

test("Un geste vif emmène le repère presque aussi loin que le doigt", () => {
  assert.ok(swipe(300, 400, 8) > 270);
  assert.ok(gain(5) === 1);
});

test("Un geste lent déplace le repère environ trois fois moins que le doigt", () => {
  const moved = swipe(30, 1200, 8);
  assert.ok(moved > 10 && moved < 12.5, `${moved}`);
});

test("Le repère va aussi loin sur un écran à 60 Hz qu'à 120 Hz", () => {
  for (const [length, ms] of [[300, 400], [100, 480], [30, 1200]])
    assert.ok(Math.abs(swipe(length, ms, 8) - swipe(length, ms, 16)) < length * 0.03);
});

test("Le premier geste garde le repère sous le doigt, même lent", () => {
  assert.ok(Math.abs(swipe(30, 1200, 8, true) - 30) < 1e-9);
});
