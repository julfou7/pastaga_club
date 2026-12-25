import test from "node:test";
import assert from "node:assert/strict";
import { maps } from "../lib/maps.mjs";
import { landing, pointing, shootingStyles, simulate, tuning, types } from "../lib/physics.mjs";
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
