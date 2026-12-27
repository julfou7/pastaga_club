import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { maps, mapOf } from "../lib/maps.mjs";
import { ciotat } from "../lib/ciotat.js";
import { checkShapes } from "./shapes.mjs";

const folder = new URL("../public/ciotat/", import.meta.url),
  sized = ["platanes", "mur", "bar", "scooters", "bord", "cote-mur", "cote-bar"], // two sizes: computer and phone
  others = ["piste.webp", "ombre.webp", "sol.webp", "reflet.webp", "boulodrome.bin", "bord.bin"],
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

test("Chaises, table et radio laissent libres la piste et la place des joueurs qui attendent", () => {
  const file = new URL("bord.bin", folder);
  checkShapes(file, ["bord"]);
  const data = gunzipSync(readFileSync(file)),
    { bord } = JSON.parse(data.subarray(4, 4 + data.readUInt32LE(0))),
    [at, n] = bord.p,
    points = new Uint16Array(Uint8Array.from(data.subarray(4 + data.readUInt32LE(0) + at)).buffer, 0, n);
  for (let i = 0; i < n; i += 3) {
    const [x, , z] = [0, 1, 2].map((k) => bord.at[k] + (points[i + k] / 65535) * bord.size[k]);
    assert.ok(Math.abs(x) > 3.4 || -z > 16.4 || -z < -1.4, `${x.toFixed(2)} ${(-z).toFixed(2)}`);
  }
});

test("Une partie commencée à « La finale » continue à La Ciotat, au calme et sur un sol dur", () => {
  assert.equal(mapOf("finale"), "finale");
  assert.equal(maps.finale.name, "La Ciotat");
  assert.ok(!maps.finale.televised && ciotat.turns);
  assert.deepEqual(maps.finale.ground, { speed: 1, bounce: 1.75, slope: 0.015, stones: 80, gravel: 0.01 });
});
