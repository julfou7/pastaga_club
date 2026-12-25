import test from "node:test";
import assert from "node:assert/strict";
import { maps } from "../lib/maps.mjs";
import { landing, pointing, shootingStyles, shotWindow, simulate, sweetSpot, tuning, types } from "../lib/physics.mjs";
import { stonesOf } from "../lib/ground.mjs";

const origin = { x: 0, z: 1.3 },
  low = types.indexOf("Rouler");
// Positions de la boule, image par image, une fois passés les rebonds de la chute.
function rolling(style, soil) {
  const { frames, firstDrop, end } = simulate({
    before: [], actor: 0, k: 1, id: 0, origin, soil,
    aim: { ...landing(1, style, { x: 0, z: 8 }), style, line: 0, error: 0 },
  }, true);
  const path = frames.map((f) => f.find((p) => p.id === 0 && !p.out)).filter(Boolean);
  return { path: path.slice(Math.round((firstDrop.t + 0.35) * 120)), end: end[0] };
}
const highest = (path) => Math.max(...path.map((p) => p.y)) - 0.037,
  middle = (list) => list.sort((a, b) => a - b)[list.length >> 1],
  soils = (id, count) => Array.from({ length: count }, (_, i) => ({ seed: 1 + 977 * i, side: 1, set: maps[id].ground }));

test("Une boule qui roule sautille, plus au Vieux-Port qu’à La Ciotat, plus avec « Rouler » qu’avec « Pointer »", () => {
  const hop = (id, style) => middle(soils(id, 80).map((soil) => highest(rolling(style, soil).path)));
  for (const style of [0, low]) assert.ok(hop("port", style) > 2 * hop("finale", style));
  assert.ok(hop("port", low) > 0.02 && hop("port", low) < 0.06);
  assert.ok(hop("port", low) > 2 * hop("port", 0));
});
test("Un gros caillou peut arrêter la boule net, et elle s’arrête contre lui", () => {
  let stopped = 0;
  for (const soil of soils("port", 500)) {
    const { path, end } = rolling(low, soil),
      speed = (i) => 120 * Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z);
    for (let i = 2; i < path.length - 1; i++)
      if (speed(i - 1) > 0.8 && speed(i + 1) < 0.02) {
        stopped++;
        assert.ok(stonesOf(soil, origin, tuning.ground).some((s) => Math.hypot(s.x - end.x, s.z - end.z) < s.r + 0.05));
        break;
      }
  }
  assert.ok(stopped >= 2, `${stopped}`);
});
test("Les boutons se suivent : Rouler, Pointer, Portée, puis Au fer et Raspaille", () => {
  assert.deepEqual([...pointing, ...shootingStyles].map((i) => types[i]), ["Rouler", "Pointer", "Portée", "Au fer", "Raspaille"]);
});
// Part des sols où un tir au fer du Milieu, droit, chasse la boule à 8 m. `off` : écart à la force parfaite.
const chased = (id, off, z = 8) => {
  const list = soils(id, 200),
    error = sweetSpot(1, 2, z) + off;
  return list.filter((soil) => {
    const target = simulate({
      before: [{ id: 1, k: 1, player: 1, x: 0, z }], actor: 0, k: 1, id: 0, origin, soil, aim: { x: 0, z, style: 2, line: 0, error },
    }).end.find((p) => p.id === 1);
    return !target || Math.hypot(target.x, target.z - z) > 0.2;
  }).length / list.length;
};
test("Tirer court et droit touche souvent, jamais à coup sûr, et bien moins sur un sol dur", () => {
  for (const off of [-0.2, -0.3, -0.45]) {
    const port = chased("port", off);
    assert.ok(port > 0.45 && port < 0.85, `${off} : ${port}`);
    assert.ok(chased("finale", off) < port - 0.1);
  }
});
test("Au fer, tout le vert de la force tient sa promesse, et bat un tir court", () => {
  for (const id of ["port", "candou", "vague", "finale"]) {
    const [low, high] = shotWindow(1, 8).force.map((edge) => edge - sweetSpot(1, 2, 8)),
      green = [0.1, 0.4, 0.7, 0.95].map((at) => chased(id, low + at * (high - low)));
    assert.ok(Math.min(...green) > 0.75 && middle(green) > 0.95, `${id} : ${green}`);
    assert.ok(middle(green) > chased(id, low - 0.1) + 0.1);
  }
});
