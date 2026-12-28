import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { maps } from "../lib/maps.mjs";
import { nuit, port } from "../lib/port.js";
import { checkShapes } from "./shapes.mjs";

const folder = new URL("../public/port/", import.meta.url),
  sized = ["pins", "tribunes", "decor", "bateaux", "bout", "face", "ville", "large", "maisons"], // two sizes: computer and phone
  lit = ["piste", "ombre", "quai", "tour", "reflet"], // one for the day, one for the night
  shared = ["gravier.webp", "aiguilles.webp", "quai.bin"],
  weight = (names) => names.reduce((sum, n) => sum + statSync(new URL(n, folder)).size, 0);

test("Le Vieux-Port a toutes ses images, de jour et la nuit, et reste léger sur téléphone", () => {
  for (const time of ["", "nuit-"]) {
    const files = (suffix) => [...shared, ...lit.map((n) => time + n + ".webp"), ...sized.map((n) => time + n + suffix)];
    assert.ok(weight(files("-2k.webp")) < 6.5e6);
    assert.ok(weight(files(".webp")) < 9e6);
  }
});

test("Les formes du quai tiennent dans leur fichier et ne pointent que sur leurs propres points", () => {
  checkShapes(new URL("quai.bin", folder), ["boats", "bout", "crown", "props", "stands", "trunks"]);
});

test("La nuit, le Vieux-Port garde le même sol, les mêmes places et la grande finale", () => {
  assert.equal(maps.nuit.ground, maps.port.ground);
  assert.equal(maps.nuit.surface, maps.port.surface);
  assert.equal(nuit.supporters, port.supporters);
  assert.ok(maps.port.televised && maps.nuit.televised);
});

test("Les places des tribunes sont celles du décor fait dans Blender", () => {
  const scene = readFileSync(new URL("../art/port/port.py", import.meta.url), "utf8");
  assert.ok(scene.includes("STEP = dict(first=3.5, depth=.78, rise=.4, low=.42)"));
  assert.ok(scene.includes('STANDS = [("left", -1, 6, -1.4, 14.6), ("right", 1, 3, -1.4, 10.4), ("end", 0, 5, -9.6, -3.5)]'));
  assert.ok(scene.includes("END = dict(first=18.9, low=.62)"));
  const town = readFileSync(new URL("../art/port/cityhall.py", import.meta.url), "utf8");
  assert.ok(town.includes('STAND0 = ("near", 2, 4, -5.6, 5.6)') && town.includes("first, lo, d, r = 5.4, .62,"));
  const seated = port.supporters.filter(([, , , , row]) => row !== undefined);
  assert.equal(Math.max(...seated.map(([, , , , row]) => row)), 5);
  // Low on the right, nothing in the axis: the harbour and the hill stay in sight.
  assert.ok(seated.every(([x, z, , , row]) => (x > 0 ? row < 3 : true) && (z < 17 || x < -3)));
});

test("Le Vieux-Port se retourne à chaque mène, avec du public aux deux bouts", () => {
  assert.ok(port.turns && nuit.turns);
  // The stand behind the first circle is full, and looks at the court.
  const behind = port.people.filter((p) => p.z < -5);
  assert.ok(behind.length > 55 && behind.length <= 72);
  assert.ok(behind.every((p) => Math.abs(p.x) < 5.6 && p.high > 0.1 && Math.cos(p.yaw) < -0.9));
  assert.equal(nuit.people, port.people);
  // Nobody stands on the court.
  assert.ok(port.people.every((p) => Math.abs(p.x) > 2.7 || p.z < -1.7 || p.z > 16.6));
});
