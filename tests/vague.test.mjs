import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { feelOf } from "../lib/ground.mjs";
import { maps } from "../lib/maps.mjs";
import { tuning } from "../lib/physics.mjs";
import { vague } from "../lib/vague.js";
import { checkShapes } from "./shapes.mjs";

const folder = new URL("../public/vague/", import.meta.url),
  sized = ["troncs", "objets", "engins", "cote-lotissement", "cote-chantier"], // two sizes: computer and phone
  others = ["piste", "dur", "mou", "ombre", "sol", "reflet", "feuilles", "herbes"].map((n) => n + ".webp"),
  weight = (names) => names.reduce((sum, n) => sum + statSync(new URL(n, folder)).size, 0);

test("Le terrain vague a toutes ses images, et reste léger sur téléphone", () => {
  assert.ok(weight([...others, "terrain.bin", ...sized.map((n) => n + "-2k.webp")]) < 5.5e6);
  assert.ok(weight([...others, "terrain.bin", ...sized.map((n) => n + ".webp")]) < 7.5e6);
});

test("Les formes du terrain vague tiennent dans leur fichier et ne pointent que sur leurs propres points", () => {
  checkShapes(new URL("terrain.bin", folder), ["crown", "grass", "props", "trunks", "works"]);
});

test("Le terrain vague penche, change de vitesse par endroits et se retourne à chaque mène", () => {
  assert.match(feelOf({ ...tuning.ground, ...maps.vague.ground }), /^Une vraie pente d.un côté, dur par endroits, mou à d.autres, plein de cailloux$/);
  assert.ok(vague.turns && !maps.vague.televised);
});

test("Cinq habitués, hors du terrain, sur le canapé et les chaises du décor", () => {
  assert.equal(new Set(vague.people.map((p) => p.who)).size, 5);
  for (const { x, z } of vague.people) assert.ok(Math.abs(x) > 2.8 && z > 0 && z < 15);
  const scene = readFileSync(new URL("../art/vague/vague.py", import.meta.url), "utf8");
  for (const seat of ["sofa(up(-4.0, 5.2)", "chair(up(4.2, 5.35)", "chair(up(4.75, 3.9)"]) assert.ok(scene.includes(seat), seat);
});
