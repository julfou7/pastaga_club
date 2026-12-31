import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { numbered, skinKey } from "../lib/boules.js";
import * as atelier from "../lib/atelier.mjs";
import { drawn } from "../lib/gravure.js";
import { matters } from "../lib/boule-matters.js";
import { series } from "../lib/collection.mjs";
import { serve } from "../lib/service.mjs";
import { database } from "./helpers.mjs";

test("Chaque matière dessinée est une série visible, à gagner sauf l’acier brut", () => {
  for (const id of Object.keys(matters)) assert.ok(series[id] && !series[id].soon && !series[id].level && (id === "brut" ? !series[id].how : series[id].how), id);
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
  for (const [kind, lists] of Object.entries(drawn)) for (const list of lists) assert.deepEqual([...list].sort(), Object.keys(atelier[kind]).filter((id) => id !== "aucun").sort(), kind);
});
test("L’usure monte vite puis s’arrête, sans nombre à perdre", () => {
  assert.equal(atelier.wearOf(0), 0);
  assert.ok(atelier.wearOf(8) > 0.1 && atelier.wearOf(8) < atelier.wearOf(40));
  assert.equal(atelier.wearOf(1000), 1);
  assert.equal(atelier.ageOf(0), "Sortie d’usine");
  assert.equal(atelier.ageOf(400), "Boule de légende");
});
test("On ne porte que ce qu’on a gagné, avec ses lettres ou son pseudo", () => {
  const all = { stries: "croix", poincon: "trait", nom: "droit", creux: "or", repere: "points", surnom: "  Fanette la Reine", initiales: "FB" };
  assert.deepEqual(atelier.workOf(all), { stries: "croix", nom: "droit", creux: "or", repere: "points", texte: "Fanette" });
  assert.deepEqual(atelier.workOf(all, (slot) => slot === "repere"), { repere: "points" });
  assert.deepEqual(atelier.workOf({ nom: "initiales", initiales: "FB" }), { nom: "initiales", texte: "FB" });
  assert.deepEqual(atelier.workOf({ nom: "initiales", surnom: "Marius" }), { nom: "initiales" });
  for (const none of [null, 3, {}, { stries: "lisse" }, { stries: "constructor" }]) assert.equal(atelier.workOf(none), null);
});
test("Ce qu’un appareil envoie est relu : rien d’inconnu, pas de texte trop long ni étrange", () => {
  assert.deepEqual(atelier.workFrom({ nom: "initiales", texte: "ABCDEF", stries: "x", usure: 1, autre: "a" }), { nom: "initiales", texte: "ABC" });
  assert.deepEqual(atelier.workFrom({ nom: "complet", texte: "<b>\u202eÉlodie</b>" }), { nom: "complet", texte: "bÉlodieb" });
  assert.deepEqual(atelier.workFrom({ stries: "croix", texte: "Marius" }), { stries: "croix" });
  assert.deepEqual(atelier.workFrom({ nom: "droit", texte: "🙂 --" }), { nom: "droit" });
});
test("Chaque choix de l’atelier a sa vignette et sa blague", () => {
  for (const [slot, list] of Object.entries(atelier.places))
    for (const [id, { note }] of Object.entries(list)) {
      assert.ok(existsSync(new URL(`../public/atelier/${slot}-${id}.webp`, import.meta.url)), `${slot}-${id}`);
      if (slot !== "creux") assert.ok(note, `${slot}-${id}`);
    }
});
test("En ligne, tout le monde voit la gravure, relue par le serveur, et une boule nettoyée le reste à la revanche", async () => {
  const db = database(), [ana, ben] = ["a", "b"].map((c) => c.repeat(32));
  const call = async (token, op) =>
    (await serve(new Request("http://localhost/api/club", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, ...op }) }), db)).json();
  const { code } = await call(ana, { action: "create", size: 1, name: "Fanette", level: 1, boules: "mat", atelier: { stries: "croix", nom: "initiales", texte: "FAN<", pirate: 1 } });
  const { version, game } = await call(ben, { action: "join", code, name: "Marius", level: 1, boules: "plage" });
  assert.deepEqual([game.players[0].boules, game.players[0].atelier], ["mat", { stries: "croix", nom: "initiales", texte: "FAN" }]);
  assert.equal("atelier" in game.players[1], false);
  await call(ana, { action: "start", code, version });
  const row = await db.prepare("SELECT data FROM rooms WHERE code=?").bind(code).first(), room = JSON.parse(row.data);
  room.game.phase = "won";
  await db.prepare("UPDATE rooms SET data=? WHERE code=?").bind(JSON.stringify(room), code).run();
  await call(ana, { action: "again", code, level: 1, boules: "mat", atelier: null });
  const again = await call(ben, { action: "again", code });
  assert.equal(again.game.players[0].atelier, null);
});
test("L’ordi qui remplace quelqu’un garde sa boule gravée, au nom de celui qui est parti", async () => {
  const db = database(), [ana, ben] = ["a", "b"].map((c) => c.repeat(32));
  const call = async (token, op) =>
    (await serve(new Request("http://localhost/api/club", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, ...op }) }), db)).json();
  const { code } = await call(ana, { action: "create", size: 1, name: "Fanette", level: 1, boules: "mat", atelier: { nom: "droit", stries: "croix" } });
  const { version } = await call(ben, { action: "join", code, name: "Marius", level: 1, boules: "plage" });
  await call(ana, { action: "start", code, version });
  await call(ana, { action: "leave", code });
  const row = await db.prepare("SELECT data FROM rooms WHERE code=?").bind(code).first(),
    [left] = JSON.parse(row.data).game.players;
  assert.deepEqual([left.standIn, left.boules, left.atelier], [true, "mat", { stries: "croix", nom: "droit", texte: "Fanette" }]);
});
