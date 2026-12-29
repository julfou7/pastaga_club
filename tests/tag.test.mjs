import test from "node:test";
import assert from "node:assert/strict";
import { jackFollow, screenAt } from "../lib/cameras.mjs";
import { keepOnLine, lensPlace, placeTag, slideIn, tag } from "../lib/tag.mjs";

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

test("Sur téléphone, la petite vue remonte puis rétrécit pour laisser la place à ce qui s’écrit dessous", () => {
  assert.deepEqual(lensPlace(165, 915, Infinity), { h: 165, y: 458 });
  for (const [h, H, floor] of [[165, 915, 600], [128, 640, 392], [144, 740, 470]]) {
    const { h: high, y } = lensPlace(h, H, floor);
    assert.ok(y + high <= floor + 1 && y >= Math.round(H * 0.43) && high >= h * 0.75 - 1, JSON.stringify([h, H, floor, high, y]));
  }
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
