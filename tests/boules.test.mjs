import { grounds } from "../lib/sound.mjs";
import { maps } from "../lib/maps.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { kits, simulate } from "../lib/physics.mjs";

test("Les boules et le but respectent le règlement de la FIPJP", () => {
  for (const k of kits.slice(0, 3)) {
    assert.ok(k.mm >= 70.5 && k.mm <= 80);
    assert.ok(k.gram >= 650 && k.gram <= 800);
  }
  assert.ok(Math.abs(kits[3].mm - 30) <= 1);
  assert.ok(kits[3].gram >= 10 && kits[3].gram <= 18);
});

test("Chaque bruit du jeu a son enregistrement", () => {
  const code = readFileSync(new URL("../lib/sound.mjs", import.meta.url), "utf8");
  const names = code.match(/"[a-z]+(-[a-z\d]+)*\.(wav|mp3)"/g).map((n) => n.slice(1, -1));
  assert.equal(names.length, 103);
  for (const name of names)
    assert.ok(existsSync(new URL(`../public/sons/${name}`, import.meta.url)), name);
});

test("Chaque map a les bruits de son sol : choc, portée et pointage", () => {
  for (const [id, { surface }] of Object.entries(maps))
    for (const kind of ["hit", "lob", "soft"]) assert.ok(grounds[surface]?.[kind].length > 1, `${id} ${kind}`);
});

test("Chaque map a les pas de son sol, pour le geste du lanceur", () => {
  for (const [id, { surface }] of Object.entries(maps)) assert.ok(grounds[surface]?.step.length > 2, id);
});

test("Chaque contact simulé porte sa vitesse", () => {
  const { sounds } = simulate({
    actor: 0, k: 2, id: 1, origin: { x: 0, z: 1 },
    before: [{ id: 0, k: 1, player: 1, x: 0, z: 8 }],
    aim: { x: 0, z: 8, style: 2, line: 0, error: 0 },
  });
  assert.ok(sounds.find((s) => s.type === "hit").v > 1);
  assert.ok(sounds.every((s) => s.v > 0 && (s.type !== "ground" || s.k >= 0)));
});
