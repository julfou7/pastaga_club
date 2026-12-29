import test from "node:test";
import assert from "node:assert/strict";
import { chapters } from "../lib/howto.mjs";
import { formats, goals, levels } from "../lib/game.mjs";
import { kits, pointing, shootingStyles, types } from "../lib/physics.mjs";
import { calls } from "../lib/calls.mjs";
import { maps, places } from "../lib/maps.mjs";

const all = JSON.stringify(chapters);
const has = (text) => assert.ok(all.includes(text), `« ${text} » manque dans « Comment jouer »`);

test("« Comment jouer » couvre les formats, les rôles, les lancers, les ordis, les terrains et les beaux coups", () => {
  for (const { name } of [...Object.values(formats), ...Object.values(levels), ...places.map((id) => maps[id])]) has(name);
  for (const { role } of kits.slice(0, 3)) has(role);
  for (const i of [...pointing, ...shootingStyles]) has(types[i]);
  has("Tirer court");
  for (const [name] of Object.values(calls)) has(name.replace(/ !$/, ""));
  for (const goal of goals) has(`${goal}`);
});
test("Chaque chapitre a un nom, une phrase d’accroche et un gras bien fermé", () => {
  assert.equal(new Set(chapters.map((c) => c.id)).size, chapters.length);
  for (const { name, lead, steps = [], note = "", after = "" } of chapters) {
    assert.ok(name && lead);
    for (const text of [...steps, note, after]) assert.equal(text.split("**").length % 2, 1, text);
  }
});
