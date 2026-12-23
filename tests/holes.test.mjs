import test from "node:test";
import assert from "node:assert/strict";
import { lobby, start, begin, bot, throwBall } from "../lib/game.mjs";
import { simulate } from "../lib/physics.mjs";
import { holesOf, holeShape } from "../lib/holes.mjs";

function match() {
  const g = lobby(2);
  g.players = g.players.map((_, i) => bot(i));
  start(g, 0);
  throwBall(g, { x: 0, z: 8, style: 0, error: 0 });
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
  assert.ok(lobbed.r > pointed.r && lobbed.depth > pointed.depth * 1.3);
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

test("Un trou ne change pas la trajectoire suivante", () => {
  const [g, bare] = [match(), match()];
  for (const x of [g, bare]) throwBall(x, { ...aim, style: 1 }, () => 0.5);
  // A game started before the holes existed has no such field.
  delete bare.holes;
  for (const x of [g, bare]) throwBall(x, { ...aim, style: 1 }, () => 0.5);
  assert.deepEqual(g.balls, bare.balls);
  assert.equal(bare.holes.length, 1);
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
