import test from "node:test";
import assert from "node:assert/strict";
import { closer, gripOf, isWhole, most, towards, wheelTimes, whole } from "../lib/closer.mjs";

const [W, H] = [400, 900];
// The spot of the whole picture under a point of the screen, in points.
const under = (part, x, y) => [(part.x + (x / W) * part.w) * W, (part.y + (y / H) * part.w) * H];
const near = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 1e-6);

test("Ce qui est sous la souris ou entre les doigts y reste", () => {
  let part = whole;
  for (const [times, x, y] of [[1.5, 260, 300], [2, 120, 500], [0.8, 200, 450]]) {
    const next = closer(part, times, x, y, W, H);
    assert.ok(near(under(part, x, y), under(next, x, y)));
    part = next;
  }
});

test("On ne sort jamais de l'image normale, et on s'arrête à la limite", () => {
  let part = closer(whole, 1000, 0, 0, W, H);
  assert.equal(1 / part.w, most);
  for (const [dx, dy] of [[9000, 9000], [-9000, -9000], [9000, -9000]]) {
    part = closer(part, 1, 200, 450, W, H, dx, dy);
    for (const k of ["x", "y"]) assert.ok(part[k] >= 0 && part[k] + part.w <= 1 + 1e-9);
  }
});

test("Deux doigts qui glissent emmènent l'image avec eux", () => {
  const part = closer(whole, 3, 200, 450, W, H),
    next = closer(part, 1, 200, 450, W, H, 30, -40);
  assert.ok(near(under(part, 200, 450), under(next, 230, 410)));
});

test("Resserrer jusqu'au bout rend exactement la vue normale", () => {
  const part = closer(closer(whole, 3, 50, 80, W, H), 1 / 2.95, 390, 880, W, H);
  assert.ok(isWhole(part));
  assert.deepEqual(part, whole);
});

test("Le chemin vers la vue demandée finit, et garde le point sous la souris", () => {
  const goal = closer(whole, 2, 300, 200, W, H);
  let part = whole,
    steps = 0;
  while (part !== goal && steps++ < 200) {
    part = towards(part, goal, 1 / 60);
    assert.ok(near(under(part, 300, 200), under(whole, 300, 200)));
  }
  assert.ok(steps < 60, `${steps}`);
});

test("Un cran de molette rapproche un peu, dans les deux sens, quel que soit le navigateur", () => {
  const up = wheelTimes({ deltaY: -100, deltaMode: 0 });
  assert.ok(up > 1.15 && up < 1.3);
  assert.ok(Math.abs(up * wheelTimes({ deltaY: 100, deltaMode: 0 }) - 1) < 1e-9);
  assert.ok(Math.abs(up - wheelTimes({ deltaY: -3, deltaMode: 1 })) < 0.01);
});

test("Deux doigts posés au même endroit ne font pas exploser l'image", () => {
  assert.ok(gripOf([{ x: 5, y: 5 }, { x: 5, y: 5 }]).apart >= 20);
});
