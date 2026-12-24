import test from "node:test";
import assert from "node:assert/strict";
import { automatic, bot, lobby, pathBlocked, perform, start } from "../lib/game.mjs";
import { startTir } from "../lib/tir.mjs";
import { dist, shotWindow, simulate, sweetSpot, trajectory, tuning } from "../lib/physics.mjs";

const fer = 2,
  raspe = 3,
  z = 8;
const foe = { id: 1, k: 1, player: 1, x: 0, z };
// End of a shot at the boule `foe`. `error` is counted from the best spot of the gauge.
const shoot = (style, k, { before = [foe], error = 0, ...more } = {}) =>
  simulate({
    k, actor: 0, id: 9, before, origin: { x: 0, z: 1.05 },
    aim: { x: 0, z, style, line: 0, error: sweetSpot(k, style, z) + error }, ...more,
  });
const driven = ({ end }) => {
  const p = end.find((p) => p.id === foe.id);
  return !p || dist(p, foe) > 0.2;
};
function game(balls) {
  const g = lobby(2, "port");
  g.players = g.players.map((_, i) => bot(i));
  start(g, 0);
  // The tireur of team 0 is to play.
  return Object.assign(g, { phase: "play", balls, turn: 2, call: true });
}
const jack = { id: 0, k: 3, player: 0, x: 0.3, z: 8.1 };

test("Raspaille : la force est plus facile à doser qu’au fer, la ligne plus dure", () => {
  const width = ([lo, hi]) => hi - lo;
  for (const k of [0, 1, 2]) for (const len of [6.25, 8, 10]) {
    const a = shotWindow(k, len, fer),
      b = shotWindow(k, len, raspe);
    assert.ok(width(b.force) > 1.5 * width(a.force));
    assert.ok(width(b.line) < width(a.line));
    // The green stays inside the gauge, and its best spot inside the green.
    assert.ok(b.force[0] >= -1 && b.force[1] <= 1);
    const ideal = sweetSpot(k, raspe, len);
    assert.ok(b.force[0] < ideal && ideal < b.force[1]);
  }
});

test("Raspaille : une boule devant l’arrête, le tir au fer passe par-dessus", () => {
  const before = [foe, { ...foe, id: 2, player: 0, x: 0.03, z: 7.4 }];
  for (const k of [0, 1, 2]) {
    assert.ok(driven(shoot(raspe, k)));
    assert.ok(!driven(shoot(raspe, k, { before })));
    assert.ok(driven(shoot(fer, k, { before })));
  }
});

test("Raspaille : elle suit la boule chassée au lieu de prendre sa place", () => {
  for (const k of [0, 1, 2]) {
    const me = shoot(raspe, k).end.find((p) => p.id === 9);
    assert.ok(!me || dist(me, foe) > 0.5);
  }
});

test("Raspaille : ratée, elle ne reste pas près de la cible", () => {
  for (const k of [0, 1, 2]) for (const error of [-0.2, 0, 0.2]) {
    const me = shoot(raspe, k, { before: [], error }).end.find((p) => p.id === 9);
    assert.ok(!me || dist(me, foe) > 1);
  }
});

test("Raspaille : trop forte, elle saute par-dessus la cible", () => {
  for (const k of [0, 1, 2]) {
    const { force } = shotWindow(k, z, raspe);
    assert.ok(!driven(shoot(raspe, k, { error: force[1] + 0.02 - sweetSpot(k, raspe, z) })));
  }
});

test("Raspaille : le sol la dévie, pas le tir au fer", () => {
  // Where the boule is, from side to side, just before it reaches its target.
  const spread = (style) => {
    const at = Array.from({ length: 30 }, (_, i) => {
      const k = 1,
        aim = { x: 0, z, style, line: 0, error: sweetSpot(k, style, z) },
        move = { k, actor: 0, id: 9, before: [], origin: { x: 0, z: 1.05 }, aim, soil: { seed: 1 + i * 7919, side: 1 } };
      return simulate(move, true).frames.map((list) => list.find((p) => p.id === 9)).findLast((p) => p?.z < z - 0.1).x;
    });
    return Math.max(...at) - Math.min(...at);
  };
  assert.equal(spread(fer), 0);
  assert.ok(spread(raspe) > 0.01);
});

test("Raspaille : le guide montre toute la ligne, jusqu’au point visé", () => {
  const path = trajectory({ x: 1, z, style: raspe }, 2);
  assert.deepEqual([path[0][0], path[0][2]], [0, 0]);
  assert.deepEqual([path.at(-1)[0], path.at(-1)[2]], [1, z]);
});

test("La raspaille suit les règles du tir, et un type de lancer inconnu est refusé", () => {
  const aim = { x: 0, z, style: raspe, line: 0, error: 0 };
  const g = game([jack, foe]);
  assert.throws(() => perform(g, { action: "throw", aim: { ...aim, style: 4 } }, 0));
  // Only the tireur may shoot while boules are left, and never without an opposing boule.
  assert.throws(() => perform(g, { action: "throw", aim }, 0));
  assert.throws(() => perform(game([jack]), { action: "throw", aim }, 2));
  perform(g, { action: "throw", aim }, 2);
  assert.equal(g.last.aim.style, raspe);
});

test("Le tir de précision reste au fer", () => {
  const g = startTir("Fanny", "port");
  perform(g, { action: "throw", aim: { x: 0, z: g.tir.spot.z, style: raspe, line: 0, error: 0 } }, 0);
  assert.equal(g.last.aim.style, fer);
});

test("L’ordi ne tire à la raspaille que si le passage est libre", () => {
  const open = game([jack, foe]),
    shut = game([jack, foe, { ...foe, id: 2, player: 0, x: 0.05, z: 7 }]);
  assert.ok(!pathBlocked(open, foe));
  assert.ok(pathBlocked(shut, foe));
  const { roll, misread } = tuning.bots.club,
    draw = (roll[2] + misread) / 2; // sees what is in the way, and likes to roll
  assert.equal(automatic(open, () => draw).style, raspe);
  assert.equal(automatic(shut, () => draw).style, fer);
  assert.equal(automatic(open, () => 0.99).style, fer);
});
