import test from "node:test";
import assert from "node:assert/strict";
import { lobby, start, begin, bot, throwBall } from "../lib/game.mjs";
import { simulate, tuning } from "../lib/physics.mjs";
import { holesOf, holeShape } from "../lib/holes.mjs";

function match() {
  const g = lobby(2);
  g.players = g.players.map((_, i) => bot(i));
  start(g, 0);
  throwBall(g, { x: 0, z: 8, style: 0, error: 0 });
  // The jack rolls at random: once in thousands of games it stops right where the boules of these tests fall.
  Object.assign(g.balls[0], { x: 0, z: 8 });
  return g;
}
const aim = { x: 0.4, z: 8, error: 0, line: 0 };

test("Une boule laisse un trou là où elle tombe, le cochonnet non", () => {
  const g = match();
  assert.deepEqual(g.holes, []);
  throwBall(g, { ...aim, style: 0 });
  const { firstDrop } = simulate(g.last);
  assert.equal(g.holes.length, 1);
  assert.equal(g.holes[0].id, g.last.id);
  assert.ok(Math.hypot(g.holes[0].x - firstDrop.x, g.holes[0].z - firstDrop.z) < 0.002);
});

test("Une portée creuse plus qu'une boule pointée", () => {
  const [pointed, lobbed] = [0, 1].map((style) => {
    const g = match();
    throwBall(g, { ...aim, style });
    return holeShape(g.holes[0]);
  });
  assert.ok(lobbed.r > pointed.r && lobbed.depth > pointed.depth * 1.1);
});

test("Les trous restent pendant la mène et s'effacent à la suivante", () => {
  const g = match();
  throwBall(g, { ...aim, style: 1 });
  const [first] = g.holes;
  throwBall(g, { ...aim, x: -0.4, style: 1 });
  assert.equal(g.holes.length, 2);
  assert.deepEqual(g.holes[0], first);
  begin(g);
  assert.deepEqual(g.holes, []);
});

test("Une boule qui tombe au bord d'un trou est ramenée vers son fond", () => {
  const soil = { seed: 1, side: 1 },
    { slope, stones, gravel } = tuning.ground;
  Object.assign(tuning.ground, { slope: 0, stones: 0, gravel: 0 });
  try {
    const land = (x, holes) =>
      simulate({ k: 1, actor: 0, id: 1, origin: { x: 0, z: 1.05 }, before: [], soil, holes, aim: { x, z: 8, style: 1, error: 0, line: 0 } });
    const holes = holesOf(land(0, []).sounds, 1);
    for (const x of [-0.05, 0.05]) {
      const moved = (land(x, holes).end[0].x - land(x, []).end[0].x) * -Math.sign(x);
      assert.ok(moved > 0.02 && moved < 0.1, `${moved}`);
    }
    // Far from the hole, nothing changes, and several throws on one spot do not dig a well.
    assert.deepEqual(land(0.6, holes).end, land(0.6, []).end);
    assert.deepEqual(land(0.05, [...holes, ...holes]).end, land(0.05, holes).end);
  } finally {
    Object.assign(tuning.ground, { slope, stones, gravel });
  }
});

test("Une boule qui se pose à peine ne marque pas le sol", () => {
  assert.deepEqual(holesOf([{ type: "ground", k: 0, x: 0, z: 8, v: 1.1 }, { type: "hit", x: 0, z: 8, v: 6 }], 1), []);
});

test("Un tir laisse une trace allongée dans le sens de la course, une portée un trou rond", () => {
  const [pointed, lobbed, shot] = [0, 1, 2].map((style) =>
    holeShape(holesOf(simulate({ k: 1, actor: 0, id: 1, origin: { x: 0, z: 1.05 }, before: [], aim: { ...aim, style } }).sounds, 1)[0]),
  );
  assert.ok(lobbed.stretch < 1.1);
  assert.ok(shot.stretch > 2 && shot.stretch > pointed.stretch && pointed.stretch > lobbed.stretch);
  assert.ok(Math.abs(shot.heading - Math.atan2(aim.z, aim.x)) < 1e-3);
  // Hole of a game saved before the direction was kept.
  assert.equal(holeShape({ v: 5 }).stretch, 1);
});
