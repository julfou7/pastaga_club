import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { maps } from "../lib/maps.mjs";
import { nuit, port } from "../lib/port.js";
import { finale } from "../lib/arena.js";
import { candou } from "../lib/candou.js";
import { vague } from "../lib/vague.js";
import { createCrowd } from "../lib/crowd.js";
import { gesture, lineup } from "../lib/supporters.js";

const scenes = { port, nuit, candou, vague, finale };
const rest = { time: .6, age: 9, mood: null, calm: false, target: { x: 0, z: 9 } };

test("Sur chaque terrain le public est varié, majoritairement les mains libres et hors piste", () => {
  // Les terrains qui ont les personnes de lib/gens.js sont vérifiés dans gens.test.mjs.
  for (const id of Object.keys(maps).filter((id) => !scenes[id].people)) {
    const places = scenes[id].supporters;
    const people = lineup(places);
    assert.deepEqual(people, lineup(places));
    assert.ok(people.length >= 12);
    assert.ok(people.filter((p) => !p.item).length > people.length / 2);
    assert.deepEqual(new Set(people.map((p) => p.item)), new Set([null, "beer", "water", "sandwich"]));
    assert.ok(people.some((p) => p.clogs && !p.item));
    assert.ok(people.some((p) => p.clogs && p.item === "beer"));
    for (const p of people) {
      assert.ok(Math.abs(p.x) > 2 || p.z > 15 || p.z < 0);
      assert.ok(people.every((q) => p === q || p.id !== q.id || Math.hypot(p.x - q.x, p.z - q.z) >= 1.22));
    }
  }
});

test("Au dernier rang comme au premier, chacun bouge et réagit à son rythme", () => {
  const people = lineup(finale.supporters);
  assert.ok(people.some((p) => p.row === 4));
  for (const p of people) {
    const pose = (params) => gesture(p, { ...rest, ...params }, {});
    const start = pose();
    assert.notDeepEqual(pose({ time: 2.8 }), start);
    assert.notDeepEqual(pose({ attention: 1 }), start);
    assert.deepEqual(pose(), start);
    const reactions = ["clap", "ole", "aie"].map((mood) => {
      const reaction = pose({ mood, age: 1.15 });
      assert.notDeepEqual(reaction, start);
      assert.deepEqual(pose({ mood, age: 2.8 }), start);
      if (p.item) assert.equal(reaction.clap, 0);
      return reaction;
    });
    assert.notDeepEqual(reactions[0], reactions[1]);
    assert.notDeepEqual(reactions[1], reactions[2]);
  }
});

test("En mouvement réduit, aucune oscillation ni décalage pendant une réaction", () => {
  for (const p of lineup(finale.supporters)) {
    for (const mood of [null, "clap", "ole", "aie"]) {
      const params = { ...rest, mood, calm: true };
      assert.deepEqual(
        gesture(p, { ...params, time: 1, age: .1 }, {}),
        gesture(p, { ...params, time: 3, age: 2.1, attention: 1 }, {}),
      );
    }
  }
});

test("Les bras gardent leur longueur et les mains suivent le mouvement de chaque rang", () => {
  const fans = createCrowd(finale.supporters, null, true);
  const camera = new T.PerspectiveCamera(62, 1.7, .05, 110);
  camera.position.set(0, 4, 7);
  camera.lookAt(0, 1, -8);
  camera.updateMatrixWorld();
  const arm = fans.mesh.getObjectByName("arm");
  const matrix = new T.Matrix4(), axis = new T.Vector3();
  const positions = [];
  for (const time of [0, .35, 1.1, 2.8]) {
    fans.update(camera, { ...rest, mood: "ole", time, age: time });
    assert.ok(arm.count > 200);
    for (const part of fans.mesh.children) {
      if (part.isInstancedMesh)
        assert.ok(part.instanceMatrix.array.subarray(0, part.count * 16).every(Number.isFinite));
    }
    for (let i = 0; i < arm.count; i++) {
      arm.getMatrixAt(i, matrix);
      const length = axis.setFromMatrixColumn(matrix, 1).length();
      assert.ok(length > .21 && length < .37);
    }
    positions.push(arm.instanceMatrix.array.slice());
  }
  assert.notDeepEqual(positions[0], positions[2]);
});
