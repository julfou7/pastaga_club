import test from "node:test";
import assert from "node:assert/strict";
import { maps } from "../lib/maps.mjs";
import { port } from "../lib/port.js";
import { finale } from "../lib/arena.js";
import { createSupporters } from "../lib/supporters.js";

const scenes = { port, finale };
const rest = { time: 0.6, age: 9, mood: null, calm: false };

function pose(fans, params) {
  fans.update({ ...rest, ...params });
  return fans.mesh.children.map((part) => part.instanceMatrix.array.slice());
}

test("Chaque terrain accueille des spectateurs en dehors de la piste", () => {
  for (const id of Object.keys(maps)) {
    const places = scenes[id].supporters;
    assert.ok(places.length > 0);
    for (const [x, z] of places) assert.ok(Math.abs(x) > 2 || z > 15 || z < 0);
    const fans = createSupporters(places);
    assert.equal(fans.mesh.children.length, 3);
    const start = pose(fans);
    assert.ok(start.every((batch) => batch.every(Number.isFinite)));
    assert.notDeepEqual(pose(fans, { time: 2.8 }), start);
    // À instant égal, l'image ne dépend pas du nombre d'images précédentes.
    assert.deepEqual(pose(fans), start);
  }
});

test("Les tontons réagissent au point, au carreau et au raté puis reprennent leur pose", () => {
  const fans = createSupporters(port.supporters);
  const still = pose(fans);
  const reactions = ["clap", "ole", "aie"].map((mood) => {
    const reaction = pose(fans, { mood, age: 1.15 });
    assert.notDeepEqual(reaction, still);
    assert.deepEqual(pose(fans, { mood, age: 2.8 }), still);
    return reaction;
  });
  assert.notDeepEqual(reactions[0], reactions[1]);
  assert.notDeepEqual(reactions[1], reactions[2]);
});

test("En mouvement réduit, le public garde une pose fixe par réaction", () => {
  const fans = createSupporters(finale.supporters);
  for (const mood of [null, "clap", "ole", "aie"]) {
    const params = { mood, calm: true };
    assert.deepEqual(
      pose(fans, { ...params, time: 1, age: 0.1 }),
      pose(fans, { ...params, time: 3, age: 2.1 }),
    );
  }
});
