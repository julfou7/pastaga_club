import test from "node:test";
import assert from "node:assert/strict";
import { campaign, isChampion, levelOf, missing, passedOf, shotAt, stages, standing } from "../lib/campagne.mjs";
import { isPlayed, levelIn, placeOf, rivalShot, shots, standingOf, startTir, targetOf } from "../lib/tir.mjs";
import { isLive, perform } from "../lib/game.mjs";
import { sweetSpot } from "../lib/physics.mjs";
import { earned, sum } from "../lib/collection.mjs";
import { momentOf } from "../lib/commentary.mjs";
import { maps } from "../lib/maps.mjs";

const start = (level, fresh = true) => startTir("Marcel", null, 40, 0, { level, fresh });
const good = (g) => {
  const { x, z } = targetOf(g);
  return { x, z, style: 2, line: 0, error: sweetSpot(2, 2, z) };
};
const bad = (g) => ({ ...good(g), x: 1.5 });
// Plays a level to its end with the same gesture.
function play(g, aim) {
  while (g.phase !== "won") {
    assert.ok(isLive(g));
    perform(g, { action: "throw", aim: aim(g) }, 0);
    perform(g, { action: "next" }, 0);
  }
  return g;
}

test("Six étapes de quatre niveaux, chacune sur un terrain du jeu", () => {
  assert.equal(stages.length, 6);
  assert.equal(campaign.length, 24);
  assert.deepEqual(campaign.map((l) => l.n), campaign.map((_, i) => i + 1));
  assert.deepEqual(campaign.filter((l) => l.last).map((l) => l.n), [4, 8, 12, 16, 20, 24]);
  for (const { map } of campaign) assert.ok(maps[map], map);
  assert.equal(levelOf(0), null);
  assert.equal(levelOf(25), null);
  assert.equal(levelOf(undefined), null);
});

test("Les cinq premières étapes gardent chacune leur atelier officiel, le championnat les reprend tous", () => {
  for (const l of campaign.slice(0, 20))
    for (const shot of l.shots) assert.equal(placeOf(shot).station, l.stage);
  const metres = (n) => levelOf(n).shots.map((s) => placeOf(s).metres);
  assert.deepEqual(metres(4), [6, 7, 8, 9]);
  assert.deepEqual(metres(19), [8, 8, 8, 8, 8]);
  assert.equal(levelOf(21).shots.length, shots);
  assert.deepEqual(metres(22), [7, 7, 7, 7, 7]);
  assert.deepEqual(levelOf(22).shots.map((s) => placeOf(s).station), [0, 1, 2, 3, 4]);
});

test("Chaque niveau se réussit avec un geste parfait et s’arrête dès l’objectif atteint", () => {
  for (const { n, goal } of campaign) {
    const g = play(start(n), good);
    assert.equal(standingOf(g).passed, true, `niveau ${n}`);
    if (goal.kind === "count") assert.equal(g.tir.marks.length, goal.n, `niveau ${n}`);
    if (goal.kind === "points") assert.equal(g.tir.marks.length, Math.ceil(goal.n / 5), `niveau ${n}`);
  }
});

test("Un niveau raté s’arrête dès que l’objectif est hors de portée", () => {
  for (const { n, shots: list, goal } of campaign) {
    if (goal.kind === "beat") continue;
    const g = play(start(n), bad);
    assert.equal(standingOf(g).passed, false, `niveau ${n}`);
    assert.ok(g.tir.marks.length <= list.length);
    assert.match(missing(levelIn(g), standingOf(g)), /^Il /);
  }
  assert.equal(play(start(2), bad).tir.marks.length, 3, "deux boules à sortir en quatre");
});

test("Compte des objectifs", () => {
  const at = (n, marks, theirs) => standing(levelOf(n), marks, theirs).passed;
  assert.equal(at(2, [3, 0, 1]), null);
  assert.equal(at(2, [3, 0, 1, 5]), true);
  assert.equal(at(4, [3, 0, 0]), null);
  assert.equal(at(4, [1, 0, 1]), false);
  // Two in a row out of five.
  assert.equal(at(7, [3, 0, 3]), null);
  assert.equal(at(7, [3, 0, 3, 0]), false);
  assert.equal(at(7, [3, 0, 3, 5]), true);
  assert.equal(at(7, [0, 0, 0]), null);
  assert.equal(at(7, [0, 0, 0, 3]), null);
  assert.equal(at(7, [0, 0, 0, 0]), false);
});

test("Un match s’arrête quand l’écart est fait, et continue à 7 m à égalité", () => {
  const at = (marks, theirs) => standing(levelOf(23), marks, theirs).passed;
  assert.equal(at([5, 5, 5], [0, 0, 3]), true);
  assert.equal(at([5, 5], [0, 0]), null);
  assert.equal(at([0, 0, 0], [5, 3, 3]), false);
  assert.equal(at([3, 0, 0, 0, 0], [0, 0, 3, 0, 0]), null);
  assert.equal(at([3, 0, 0, 0, 0, 1], [0, 0, 3, 0, 0, 1]), null);
  assert.equal(at([3, 0, 0, 0, 0, 1], [0, 0, 3, 0, 0, 0]), true);
  assert.deepEqual([5, 6, 9, 10].map((i) => placeOf(shotAt(levelOf(23), i))), [0, 1, 4, 0].map((station) => ({ station, metres: 7 })));
  const g = start(22);
  g.tir.marks = [3, 0, 0, 0];
  g.tir.rival = [3, 0, 0, 0];
  g.phase = "play";
  perform(g, { action: "throw", aim: bad(g) }, 0);
  g.tir.rival[4] = 0;
  assert.equal(isPlayed(g), false);
  perform(g, { action: "next" }, 0);
  assert.equal(g.phase, "play");
  assert.deepEqual(placeOf(g.tir.shot), { station: 0, metres: 7 });
});

test("L’ordi marque un des points du barème, un par tir du joueur", () => {
  for (let shot = 0; shot < shots; shot++) assert.ok([0, 1, 3, 5].includes(rivalShot(shot, 35)));
  // A perfect hand clears every target.
  assert.equal(rivalShot(0, 0, () => 0), 5);
  const g = start(24);
  perform(g, { action: "throw", aim: good(g) }, 0);
  assert.equal(g.tir.rival.length, 1);
  const other = start(1);
  perform(other, { action: "throw", aim: good(other) }, 0);
  assert.equal(other.tir.rival.length, 0);
});

test("Un niveau rapporte de l’expérience une seule fois, 10 à la fin d’une étape", () => {
  assert.equal(sum(earned(play(start(1), good), 0)), 5);
  assert.equal(sum(earned(play(start(4), good), 0)), 10);
  assert.deepEqual(earned(play(start(1, false), good), 0), []);
  assert.deepEqual(earned(play(start(1), bad), 0), []);
  const g = play(start(1), good),
    { id } = g;
  perform(g, { action: "again" }, 0);
  assert.notEqual(g.id, id);
  assert.equal(g.tir.level, 1);
  assert.equal(g.map, levelOf(1).map);
  assert.deepEqual(earned(play(g, good), 0), []);
  // After a failure, the level is still to pass.
  const lost = play(start(1), bad);
  perform(lost, { action: "again" }, 0);
  assert.equal(sum(earned(play(lost, good), 0)), 5);
});

test("La progression ne contient que des nombres possibles", () => {
  assert.deepEqual([7, 24, 25, -1, 2.5, "3", null, undefined].map(passedOf), [7, 24, 24, 0, 0, 0, 0, 0]);
  assert.equal(isChampion(23), false);
  assert.equal(isChampion(24), true);
});

test("Dédé n’annonce pas la fin d’une série à la fin d’un niveau", () => {
  const g = start(21);
  g.tir.marks = Array(19).fill(0);
  perform(g, { action: "throw", aim: good(g) }, 0);
  assert.equal(g.tir.marks.length, shots);
  assert.doesNotMatch(momentOf(g) ?? "", /^tir-fin/);
});
