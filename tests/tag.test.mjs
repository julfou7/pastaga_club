import test from "node:test";
import assert from "node:assert/strict";
import { placeTag, tag } from "../lib/tag.mjs";

const area = { left: 6, right: 406, top: 130, bottom: 650 },
  boule = { x: 200, y: 400, r: 8 };
const hides = (p, o) =>
  Math.abs(p.x - o.x) < tag.w / 2 + o.r && Math.abs(p.y - o.y) < tag.h / 2 + o.r;

test("sans gêne, l'étiquette se pose au-dessus de la boule", () => {
  const p = placeTag(boule, [], area);
  assert.equal(p.x, 200);
  assert.ok(p.y < 400 - boule.r - tag.h / 2);
});

test("l'étiquette évite le cochonnet et les boules voisines, où qu'ils soient", () => {
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12,
      near = [18, 34, 50].map((d, n) => ({
        x: 200 + d * Math.cos(a + n),
        y: 400 + d * Math.sin(a + n),
        r: 9,
      })),
      p = placeTag(boule, near, area);
    for (const o of [...near, boule]) assert.ok(!hides(p, o), `angle ${i}`);
  }
});

test("l'étiquette reste entre les bandeaux et dans l'écran", () => {
  for (const [x, y] of [[8, 135], [404, 135], [8, 648], [404, 648]]) {
    const p = placeTag({ x, y, r: 8 }, [], area);
    assert.ok(p.x - tag.w / 2 >= area.left && p.x + tag.w / 2 <= area.right);
    assert.ok(p.y - tag.h / 2 >= area.top && p.y + tag.h / 2 <= area.bottom);
  }
});

test("l'étiquette garde sa place tant qu'elle ne gêne pas", () => {
  const p = placeTag(boule, [], area, 2);
  assert.equal(p.spot, 2);
  const moved = placeTag(boule, [{ x: p.x, y: p.y, r: 6 }], area, 2);
  assert.notEqual(moved.spot, 2);
});
