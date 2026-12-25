import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, statSync } from "node:fs";
import { maps, mapOf } from "../lib/maps.mjs";
import { ciotat } from "../lib/ciotat.js";
import { checkShapes } from "./shapes.mjs";

const folder = new URL("../public/ciotat/", import.meta.url),
  sized = ["platanes", "mur", "bar", "scooters", "cote-mur", "cote-bar"], // two sizes: computer and phone
  others = ["piste.webp", "ombre.webp", "sol.webp", "reflet.webp", "boulodrome.bin"],
  weight = (suffix) => [...others, ...sized.map((n) => n + suffix)].reduce((sum, n) => sum + statSync(new URL(n, folder)).size, 0);

test("La Ciotat a toutes ses images, et reste légère sur téléphone", () => {
  assert.ok(weight("-2k.webp") < 6.5e6);
  assert.ok(weight(".webp") < 9e6);
  // Lent by the other two terrains.
  for (const file of ["port/gravier.webp", "candou/feuilles.webp"]) assert.ok(existsSync(new URL("../" + file, folder)), file);
});

test("Les formes du boulodrome tiennent dans leur fichier et ne pointent que sur leurs propres points", () => {
  checkShapes(new URL("boulodrome.bin", folder), ["bar", "crown", "scooters", "trunks", "wall"]);
});

test("Une partie commencée à « La finale » continue à La Ciotat, au calme et sur un sol dur", () => {
  assert.equal(mapOf("finale"), "finale");
  assert.equal(maps.finale.name, "La Ciotat");
  assert.ok(!maps.finale.televised && ciotat.turns);
  assert.deepEqual(maps.finale.ground, { speed: 1.15, bounce: 1.6, slope: 0.015, stones: 80, gravel: 0.01 });
});
