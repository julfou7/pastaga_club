import test from "node:test";
import assert from "node:assert/strict";
import { jackFollow, screenAt } from "../lib/cameras.mjs";
import { playView } from "../lib/cameras.mjs";
import { keepsClear, keepOnLine, lensPlace, placeTag, slideIn, tag } from "../lib/tag.mjs";

const area = { left: 6, right: 406, top: 130, bottom: 650 },
  boule = { x: 200, y: 400, r: 8 };
// Where a spot of the ground is on screen, for a view that turns towards the jack.
function project({ x, y, z, yaw, pitch, fov }, spot, W, H) {
  const focal = H / 2 / Math.tan((fov * Math.PI) / 360),
    [dx, dz] = [spot.x - x, spot.z - z],
    ahead = dx * Math.sin(yaw) + dz * Math.cos(yaw),
    depth = ahead * Math.cos(pitch) + y * Math.sin(pitch);
  return { x: W / 2 + (focal * (dx * Math.cos(yaw) - dz * Math.sin(yaw))) / depth, y: H / 2 + focal * Math.tan(Math.atan2(y, ahead) - pitch) };
}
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

test("La distance d’une ligne s’écrit sur la ligne, le plus à droite possible, jamais sous un panneau", () => {
  const line = Array.from({ length: 81 }, (_, i) => ({ x: -100 + i * 8, y: 200 + Math.abs(i - 40) })),
    screen = { w: 412, h: 915 },
    placeOnLine = (...a) => line[keepOnLine(...a)] ?? null,
    alone = placeOnLine(line, 50, 26, screen, []);
  assert.ok(line.includes(alone) && alone.x <= 412 - 31 && alone.x > 412 - 40);
  const tools = { left: 350, right: 402, top: 16, bottom: 210 },
    beside = placeOnLine(line, 50, 26, screen, [tools]);
  assert.ok(line.includes(beside) && beside.x + 25 < 350 && beside.x > 300);
  assert.equal(placeOnLine(line, 50, 26, screen, [{ left: 0, right: 412, top: 100, bottom: 400 }]), null);
  // Once written, it stays there, even if a better place comes free.
  assert.equal(line[keepOnLine(line, 50, 26, screen, [], line.indexOf(beside))], beside);
  assert.notEqual(line[keepOnLine(line, 50, 26, screen, [tools], line.indexOf(alone))], alone);
});

test("Pendant que la caméra suit le cochonnet, les distances de 6 et 10 m glissent sans jamais sauter", () => {
  for (const [W, H] of [[412, 880], [360, 740], [915, 412], [1887, 994]])
    for (const side of [-1.5, 0, 1.5])
      for (const d of [6, 10]) {
        const spot = (a) => ({ x: (d + 0.25) * Math.sin(a), z: (d + 0.25) * Math.cos(a) }),
          steps = 240;
        let last, before;
        for (let i = 0; i <= steps; i++) {
          const view = jackFollow({ x: 0, z: 8.25 }, { x: (side * i) / steps, z: (9 * i) / steps }, W / H < 0.83),
            seen = (a) => screenAt(view, spot(a), W, H),
            a = slideIn((a) => seen(a).x, 0.15, 31, W - 31, [-0.3, 0.3]),
            p = seen(a);
          // What the ground itself does there between two pictures: the figure goes with it, or slides less than it.
          if (last && p.y < H) {
            const ground = Math.hypot(seen(before).x - last.x, seen(before).y - last.y),
              moved = Math.hypot(p.x - last.x, p.y - last.y);
            assert.ok(moved <= ground + 1, JSON.stringify({ W, H, d, side, i, moved, ground }));
            if (seen(a).x < W - 32 && seen(a).x > 32) assert.equal(a, 0.15);
          }
          last = p;
          before = a;
        }
      }
});

test("Sur téléphone, la petite fenêtre est en haut, sous le score, et ne cache ni le cochonnet ni une boule", () => {
  for (const [W, H] of [[412, 892], [412, 750], [390, 844], [360, 740], [360, 640]])
    for (const top of [112, 152])
      for (const [h, wide] of [[Math.min(W * 0.335, H * 0.155), 1.45], [Math.min(W * 0.4, H * 0.2), 1]])
        for (const x of [-1, 0, 1])
          for (const z of [6.25, 8, 10.25]) {
            const view = playView({ x, z }, true, H),
              around = [[0, 0], [0.4, 0.5], [-0.6, 0.2], [0.3, -0.8]].map(([a, b]) => ({ ...project(view, { x: x + a, z: z + b }, W, H), r: 7 })),
              box = lensPlace(h, wide, W, top, around),
              where = JSON.stringify([W, H, top, h, x, z, box]);
            assert.ok(box.x >= 8 && box.x + box.w <= W - 7 && box.y === top && box.h >= 0.66 * h && box.h <= h + 1, where);
            // On the smallest phones, under the two lines of the training, it may only pass over what is far behind.
            if (H > 700 || top < 120) for (const p of around) assert.ok(p.y - p.r >= box.y + box.h || p.x + p.r < box.x || p.x - p.r > box.x + box.w, where);
          }
  // On the right, where no message comes, unless a boule is in the way there.
  assert.ok(lensPlace(138, 1.45, 412, 110, []).x > 200);
  assert.equal(lensPlace(138, 1.45, 412, 110, [{ x: 330, y: 180, r: 6 }]).x, 8);
});

test("Une étiquette plus large, avec la distance, reste dans l’écran et n’en cache pas plus", () => {
  const w = 120;
  for (const [x, y] of [[8, 135], [404, 135], [200, 400]]) {
    const p = placeTag({ x, y, r: 8 }, [{ x, y: y - 30, r: 9 }], area, -1, w);
    assert.ok(p.x - w / 2 >= area.left && p.x + w / 2 <= area.right);
  }
});

test("l'étiquette d'un enfant, plus grande, évite aussi le cochonnet et ses voisines", () => {
  const w = 150,
    h = 34;
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12,
      o = { x: 200 + 22 * Math.cos(a), y: 400 + 22 * Math.sin(a), r: 9 },
      p = placeTag(boule, [o], area, -1, w, h);
    assert.ok(Math.abs(p.x - o.x) >= w / 2 + o.r || Math.abs(p.y - o.y) >= h / 2 + o.r, `angle ${i}`);
  }
});

test("l'étiquette d'une marque et son trait ne passent pas sur le cochonnet", () => {
  const mark = { x: 200, y: 400 },
    jack = { x: 202, y: 370 },
    box = (x, y) => ({ x, y, w: 90, h: 26 });
  // Au-dessus de la marque : l'étiquette, ou seulement son trait, le cache.
  assert.ok(!keepsClear(jack, 10, box(200, 366), mark));
  assert.ok(!keepsClear(jack, 10, box(200, 320), mark));
  assert.ok(keepsClear(jack, 10, box(200, 434), mark));
  assert.ok(keepsClear(jack, 10, box(290, 400), mark));
});
