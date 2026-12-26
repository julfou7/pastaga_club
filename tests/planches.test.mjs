import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { gunzipSync } from "node:zlib";
import { boardsOf } from "../lib/ground.mjs";
import { maps } from "../lib/maps.mjs";
import { unpack } from "../lib/pack.mjs";
import { bounds, radius, simulate } from "../lib/physics.mjs";

const files = {
  port: "port/quai", nuit: "port/quai", candou: "candou/parc", vague: "vague/terrain", finale: "ciotat/boulodrome", masters: "masters/salle",
};
// Triangles of the scenery close to the ground and to the terrain. On screen, z goes the other way.
function low(file) {
  const raw = gunzipSync(readFileSync(new URL(`../public/${file}.bin`, import.meta.url))),
    { head, list } = unpack(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)),
    found = [];
  for (const part of Object.values(head)) {
    if (!part.p || !part.i || !part.size) continue;
    const v = list(part.p),
      index = list(part.i),
      full = part.p[2] === "uint16" ? 65535 : 255,
      at = (i) => [0, 1, 2].map((a) => (v[3 * i + a] / full) * part.size[a] + part.at[a]);
    for (let i = 0; i < index.length; i += 3) {
      const t = [at(index[i]), at(index[i + 1]), at(index[i + 2])];
      if (t.some(([x, y, z]) => y < 0.3 && Math.abs(x) < 4 && z < 3 && z > -18)) found.push(t);
    }
  }
  return found;
}
const minus = (a, b) => a.map((v, i) => v - b[i]),
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// How far the first thing seen from `from` in the direction `to` is.
function first(triangles, from, to) {
  let best = Infinity;
  for (const [a, b, c] of triangles) {
    const e = minus(b, a), f = minus(c, a), h = cross(to, f), q = dot(e, h);
    if (Math.abs(q) < 1e-12) continue;
    const s = minus(from, a), u = dot(s, h) / q, k = cross(s, e), w = dot(to, k) / q, t = dot(f, k) / q;
    if (u >= 0 && u <= 1 && w >= 0 && u + w <= 1 && t > 0.01 && t < best) best = t;
  }
  return best;
}

test("Les planches de la physique sont celles que l'on voit, sur chaque terrain", () => {
  for (const [map, file] of Object.entries(files)) {
    const seen = low(file),
      { left, right, near, far } = boardsOf({ map, round: 1 }),
      faceAt = (side, z) => (typeof side === "number" ? side : side.find(([end]) => z < end)[1]),
      close = (ray, wanted, where) => assert.ok(Math.abs(ray - wanted) < 0.035, `${map} ${where} : ${ray} au lieu de ${wanted}`);
    for (let z = 0.3; z < 15; z += 0.9) {
      // Two rays: one could pass between two boards.
      const out = (way) => Math.min(...[0, 0.06].map((off) => first(seen, [0, 0.06, -z - off], [way, 0, 0]))) - 2;
      close(out(-1), faceAt(left, z), `gauche ${z}`);
      close(out(1), faceAt(right, z), `droite ${z}`);
    }
    for (const x of [-1.6, -0.7, 0.5, 1.5]) {
      close(first(seen, [x, 0.06, 0], [0, 0, 1]), near, `rond ${x}`);
      close(first(seen, [x, 0.06, -15], [0, 0, -1]), far, `fond ${x}`);
    }
  }
});

test("Une mène sur deux, les planches tournent avec le décor", () => {
  const [one, two] = [1, 2].map((round) => boardsOf({ map: "vague", round }));
  assert.deepEqual([two.near, two.far], [one.far, one.near]);
  const at = (side, z) => side.find(([end]) => z < end)[1];
  for (let z = 0.1; z < 15; z += 0.37) {
    assert.equal(at(two.left, z), at(one.right, 15 - z));
    assert.equal(at(two.right, z), at(one.left, 15 - z));
  }
  assert.deepEqual(boardsOf({ map: "vague", round: 2, tir: {} }), one);
});

test("Le bruit d'une planche part quand la boule la touche à l'image", () => {
  let heard = 0;
  for (const map of Object.keys(maps))
    for (const round of [1, 2])
      for (let n = 0; n < 40; n++) {
        const origin = { x: 0, z: 1.05 },
          b = bounds(origin),
          boards = boardsOf({ map, round }),
          k = n % 3,
          side = n % 2 ? 1 : -1,
          // Half of them leave by a side, half by the far end.
          aim = n % 4 < 2 ? { x: side * (1.6 + 0.02 * n), z: 5 + (n % 9), style: 2 } : { x: 0.03 * n * side, z: 12 + 0.04 * n, style: 2 },
          { frames, sounds } = simulate({ k, actor: 0, id: 1, origin, boards, before: [], aim: { ...aim, line: side * 0.6, error: 0.2 } }, true);
        for (const { t, x, z } of sounds.filter((s) => s.type === "board")) {
          heard++;
          const p = frames[Math.round(t * 120)].find((q) => q.id === 1),
            sides = (list, wall) => (typeof list === "number" ? [list] : list.map(([, off]) => off)).map((off) => wall + off),
            gap = Math.min(
              ...sides(boards.left, -b.left).map((wall) => Math.abs(wall + p.x - radius(k))),
              ...sides(boards.right, b.right).map((wall) => Math.abs(wall - p.x - radius(k))),
              Math.abs(b.far + boards.far - p.z - radius(k)),
            );
          // At most the way of a fast boule during a picture and a half.
          assert.ok(gap < 0.06, `${map} ${n} : ${gap} m, ${JSON.stringify({ t, x, z })}`);
        }
      }
  assert.ok(heard > 100, `${heard}`);
});
