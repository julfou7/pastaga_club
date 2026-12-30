import test from "node:test";
import assert from "node:assert/strict";
import { numbered, skinKey } from "../lib/boules.js";
import * as atelier from "../lib/atelier.mjs";
import { drawn } from "../lib/gravure.js";
import { matters } from "../lib/boule-matters.js";
import { series } from "../lib/collection.mjs";

test("Chaque matière dessinée est une série, cachée tant que l’atelier n’est pas ouvert", () => {
  for (const id of Object.keys(matters)) assert.ok(series[id]?.soon && series[id].how, id);
});
test("Les trois boules d’une triplette gravée partagent leurs images, pas leur repère", () => {
  const look = { set: "mat", kit: 1, name: "Fanette", work: { repere: "romains" } };
  assert.notEqual(skinKey({ ...look, no: 0 }), skinKey({ ...look, no: 1 }));
  assert.notEqual(skinKey(look), skinKey({ ...look, name: "Marius" }));
  const map = {},
    base = { map, clone: () => ({ map }), onBeforeCompile: (s) => (s.uniforms.pick = { value: null }), customProgramCacheKey: () => "x" },
    second = numbered(base, 1),
    shader = { uniforms: {} };
  second.onBeforeCompile(shader);
  assert.equal(second.map, map);
  assert.deepEqual(shader.uniforms.pick.value.toArray(), [0, 1, 0]);
});
test("Chaque strie, poinçon et repère de l’atelier se dessine, de près et de loin", () => {
  for (const [kind, lists] of Object.entries(drawn)) for (const list of lists) assert.deepEqual([...list].sort(), Object.keys(atelier[kind]).sort(), kind);
});
test("L’usure monte vite puis s’arrête, sans nombre à perdre", () => {
  assert.equal(atelier.wearOf(0), 0);
  assert.ok(atelier.wearOf(8) > 0.1 && atelier.wearOf(8) < atelier.wearOf(40));
  assert.equal(atelier.wearOf(1000), 1);
  assert.equal(atelier.ageOf(0), "Sortie d’usine");
  assert.equal(atelier.ageOf(400), "Boule de légende");
});
