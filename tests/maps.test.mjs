import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { maps, mapOf } from "../lib/maps.mjs";
import { lobby, bot, start } from "../lib/game.mjs";

test("Une partie garde sa map, et le Vieux-Port reste celle par défaut", () => {
  for (const id of Object.keys(maps)) {
    const g = lobby(2, id);
    g.players = g.players.map((_, i) => bot(i));
    start(g);
    assert.equal(g.map, id);
  }
  // Older games have no map, and a request can hold anything.
  for (const odd of [undefined, null, "", "lune", "toString", 3, {}]) assert.equal(mapOf(odd), "port");
});

test("Les deux terrains partagent la planche des portraits", () => {
  assert.ok(existsSync(new URL("../public/visages.webp", import.meta.url)));
});

test("Chaque terrain proposé au menu a sa vignette", () => {
  for (const id of Object.keys(maps))
    assert.ok(existsSync(new URL(`../public/terrain-${id}.webp`, import.meta.url)));
});
