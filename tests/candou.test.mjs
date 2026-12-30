import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { feelOf } from "../lib/ground.mjs";
import { tuning } from "../lib/physics.mjs";
import { maps } from "../lib/maps.mjs";
import { checkShapes } from "./shapes.mjs";

const folder = new URL("../public/candou/", import.meta.url),
  code = readFileSync(new URL("../lib/candou.js", import.meta.url), "utf8"),
  sized = ["troncs", "pavillon", "arcades"], // two sizes: computer and phone
  others = ["sol", "sable", "herbe", "bois", "feuilles", "massifs", "panneaux"].map((n) => n + ".webp"),
  weight = (names) => names.reduce((sum, n) => sum + statSync(new URL(n, folder)).size, 0);

test("Le parc du Candou a toutes ses images, et reste léger sur téléphone", () => {
  for (const n of others) assert.ok(code.includes(`"${n}"`), n);
  for (const n of sized) assert.ok(code.includes(`"${n}"`) && existsSync(new URL(n + ".webp", folder)), n);
  assert.ok(weight([...others, "parc.bin", ...sized.map((n) => n + "-2k.webp")]) < 5e6);
  assert.ok(weight([...others, "parc.bin", ...sized.map((n) => n + ".webp")]) < 6.5e6);
});

test("Les formes du parc tiennent dans leur fichier et ne pointent que sur leurs propres points", () => {
  checkShapes(new URL("parc.bin", folder), ["arcades", "built", "crown", "trunks"]);
});

test("Le sol du parc est rapide, avec peu de cailloux", () => {
  assert.equal(feelOf({ ...tuning.ground, ...maps.candou.ground }), "Rapide, peu de cailloux");
});

test("Chaque panneau des barrières a sa fiche dans MARQUES.md", () => {
  const sheet = readFileSync(new URL("../docs/MARQUES.md", import.meta.url), "utf8"),
    names = [...code.match(/const signs = \{(.+)\}/)[1].matchAll(/([\w-]+)"?: \d/g)].map((m) => m[1]);
  assert.equal(names.length, 9);
  for (const name of names) assert.ok(sheet.includes("| `" + name + "` |"), name);
});
