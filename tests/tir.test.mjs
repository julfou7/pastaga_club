import test from "node:test";
import assert from "node:assert/strict";
import { judge, layout, marksOf, perfect, placeOf, shots, startTir, targetOf, tirWindow, total } from "../lib/tir.mjs";
import { durationFor, foe, isLive, perform, points, ranking } from "../lib/game.mjs";
import { gap, sweetSpot } from "../lib/physics.mjs";
import { createCommentator, momentOf } from "../lib/commentary.mjs";

const good = (g) => {
  const { x, z } = targetOf(g);
  return { x, z, style: 2, line: 0, error: sweetSpot(2, 2, z) };
};
// A shot on the station of `shot`: contacts as pairs of ids, positions at the end.
function verdict(shot, { contacts = [], end = {}, drop = null }) {
  const { spot, things } = layout(shot),
    before = things.map((p, id) => ({ ...p, id, player: 1 })),
    still = [...before, { id: 9, k: 2, x: 0, z: spot.z + 3 }];
  return judge(
    { before, id: 9 },
    {
      end: still.map((p) => ({ ...p, ...end[p.id] })),
      contacts,
      sounds: contacts.length ? [{ type: "hit", t: 1 }] : [],
      firstDrop: drop && { x: 0, z: spot.z + drop.z, t: drop.t ?? 0.9 },
    },
    { spot, target: 0 },
  ).points;
}
const far = { x: 0, z: 13 },
  hit = [[0, 9]];

test("Cinq ateliers tirés à 6, 7, 8 et 9 m, dans l’ordre du règlement", () => {
  assert.equal(shots, 20);
  assert.equal(perfect, 100);
  assert.deepEqual([0, 3, 4, 19].map(placeOf), [
    { station: 0, metres: 6 },
    { station: 0, metres: 9 },
    { station: 1, metres: 6 },
    { station: 4, metres: 9 },
  ]);
});

test("Les cibles et les obstacles sont aux distances officielles", () => {
  const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} au lieu de ${b}`);
  const from = (p) => p.z - 0.25;
  near(from(layout(0).things[0]), 6.5);
  near(from(layout(3).things[0]), 9.5);
  near(from(layout(16).things[0]), 6.2);
  near(from(layout(19).things[0]), 9.2);
  for (const shot of [4, 12]) {
    const [target, front] = layout(shot).things;
    assert.ok(front.z < target.z);
    near(target.z - front.z - (target.k === 1 ? 0.037 : 0) - (front.k === 3 ? 0.015 : 0.0375), 0.1);
  }
  const [target, ...sides] = layout(8).things;
  assert.equal(sides.length, 2);
  for (const p of sides) near(gap(target, p), 0.03);
});

test("Barème sur une boule : 5, 3, 1 ou 0", () => {
  assert.equal(verdict(0, { contacts: hit, end: { 0: far, 9: { z: 6.75 } } }), 5);
  assert.equal(verdict(0, { contacts: hit, end: { 0: far } }), 3);
  assert.equal(verdict(0, { contacts: hit }), 1);
  assert.equal(verdict(0, {}), 0);
});

test("Un obstacle touché avant la cible annule le tir, après il ne laisse qu’un point", () => {
  const gone = { 0: far, 9: { z: 6.75 } };
  assert.equal(verdict(4, { contacts: [[1, 9], [0, 9]], end: gone }), 0);
  assert.equal(verdict(4, { contacts: [[0, 9], [1, 9]], end: gone }), 1);
  assert.equal(verdict(8, { contacts: [[0, 9], [0, 1]], end: gone }), 1);
  assert.equal(verdict(8, { contacts: [[0, 9], [0, 1]], end: { ...gone, 1: far } }), 0);
});

test("L’impact doit être dans le cercle, et derrière l’obstacle de devant", () => {
  const gone = { 0: far };
  assert.equal(verdict(0, { contacts: hit, end: gone, drop: { z: -0.6 } }), 0);
  assert.equal(verdict(0, { contacts: hit, end: gone, drop: { z: -0.49 } }), 0, "sur la ligne");
  assert.equal(verdict(0, { contacts: hit, end: gone, drop: { z: -0.3 } }), 3);
  assert.equal(verdict(12, { contacts: hit, end: gone, drop: { z: -0.3 } }), 0);
  assert.equal(verdict(12, { contacts: hit, end: gone, drop: { z: -0.6, t: 1.2 } }), 3, "après le choc");
});

test("Le but seul vaut 5 s’il sort, 3 s’il est touché et reste", () => {
  assert.equal(verdict(16, { contacts: hit, end: { 0: far } }), 5);
  assert.equal(verdict(16, { contacts: hit }), 3);
});

test("Un geste parfait fait 100, et chaque tir passe par les règles du jeu", () => {
  const g = startTir("Marcel", "port", 40);
  for (let i = 0; i < shots; i++) {
    assert.ok(isLive(g));
    assert.equal(foe(g), targetOf(g));
    // A jack on the ground is an obstacle here: nobody holds the point.
    assert.deepEqual(ranking(g), []);
    assert.equal(points(g).team, -1);
    perform(g, { action: "throw", aim: good(g) }, 0);
    assert.equal(g.phase, "end");
    assert.ok(durationFor(g) > 1000);
    assert.throws(() => perform(g, { action: "throw", aim: good(g) }, 0));
    perform(g, { action: "next" }, 0);
  }
  assert.equal(g.phase, "won");
  assert.equal(total(g), 100);
  assert.deepEqual(marksOf(g, 4), [5, 5, 5, 5]);
  const { seq } = g;
  perform(g, { action: "again" }, 0);
  assert.equal(g.tir.record, 100);
  assert.equal(total(g), 0);
  assert.ok(g.seq > seq);
});

test("Une série moins bonne ne baisse pas le record", () => {
  const g = startTir("Marcel", "port", 40);
  g.phase = "won";
  g.tir.marks = [3, 5];
  perform(g, { action: "again" }, 0);
  assert.equal(g.tir.record, 40);
});

test("Un lancer mal formé est refusé", () => {
  const g = startTir("Marcel");
  for (const aim of [undefined, {}, { x: 0, z: NaN, error: 0 }, { x: 0, z: 6, error: 0, line: "a" }])
    assert.throws(() => perform(g, { action: "throw", aim }, 0));
  assert.equal(g.tir.marks.length, 0);
});

test("Un tir au centre et aux bords des deux verts marque", () => {
  for (let shot = 0; shot < shots; shot++) {
    const { line, force } = tirWindow(shot),
      ideal = sweetSpot(2, 2, layout(shot).things[0].z);
    const score = (l, error) => {
      const g = startTir("Marcel");
      g.phase = "end";
      while (g.tir.shot < shot) {
        g.phase = "end";
        perform(g, { action: "next" }, 0);
      }
      g.phase = "play";
      const { x, z } = targetOf(g);
      perform(g, { action: "throw", aim: { x, z, line: l, error } }, 0);
      return g.result.points;
    };
    for (const l of line) assert.ok(score(l, ideal) > 0, `ligne, tir ${shot}`);
    for (const f of force) assert.ok(score(0, f) > 0, `force, tir ${shot}`);
    assert.ok(line[1] > 0 && force[0] < ideal && force[1] > ideal);
  }
});

test("En solo, le commentateur distingue les réussites des tirs à 0 ou 1 point", () => {
  const g = startTir("Marcel");
  perform(g, { action: "throw", aim: good(g) }, 0);
  assert.equal(momentOf(g), "carreau");
  g.last.call = "palet";
  assert.equal(momentOf(g), "palet");
  g.last.call = null;
  g.result.points = 3;
  assert.equal(momentOf(g), "solo3");
  g.last.call = "casquette";
  g.result.points = 1;
  assert.equal(momentOf(g), null);
  g.last.call = "trou";
  g.result.points = 0;
  assert.equal(momentOf(g), "trou");
});

test("Sur les vingt tirs, aucune annonce de mène ni de victoire et des répétitions espacées", () => {
  const g = startTir("Marcel"), pick = createCommentator();
  let spoken = 0;
  for (let i = 0; i < shots; i++) {
    perform(g, { action: "throw", aim: good(g) }, 0);
    const said = pick(g);
    if (said) {
      assert.ok(said.length === 1 || said.some((id) => /^(appel|prenom)-marcel-bien$/.test(id)));
      const line = said.findLast((id) => !id.startsWith("prenom-"));
      assert.match(line, /^(carreau|palet|solo3|solo5|solo-but|gang-bien|nom-bien|bravo-nom|tir-fin-haut)-/);
      if (i >= 16 && i < shots - 1) assert.match(line, /^(solo|gang-bien|nom-bien|bravo-nom)/);
      spoken++;
    }
    if (i === shots - 1) assert.match(said[0], /^tir-fin-haut-/);
    perform(g, { action: "next" }, 0);
  }
  assert.ok(spoken > 0 && spoken < shots);
  assert.equal(g.phase, "won");
  assert.equal(momentOf(g), null);
});
