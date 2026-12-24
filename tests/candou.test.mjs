import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { feelOf } from "../lib/ground.mjs";
import { tuning } from "../lib/physics.mjs";
import { maps } from "../lib/maps.mjs";

const folder = new URL("../public/candou/", import.meta.url),
  code = readFileSync(new URL("../lib/candou.js", import.meta.url), "utf8"),
  sized = ["troncs", "pavillon", "arcades"], // two sizes: computer and phone
  others = ["sol", "sable", "herbe", "bois", "feuilles", "massifs"].map((n) => n + ".webp"),
  weight = (names) => names.reduce((sum, n) => sum + statSync(new URL(n, folder)).size, 0);

test("Le parc du Candou a toutes ses images, et reste léger sur téléphone", () => {
  for (const n of others) assert.ok(code.includes(`"${n}"`), n);
  for (const n of sized) assert.ok(code.includes(`"${n}"`) && existsSync(new URL(n + ".webp", folder)), n);
  assert.ok(weight([...others, "parc.bin", ...sized.map((n) => n + "-2k.webp")]) < 5e6);
  assert.ok(weight([...others, "parc.bin", ...sized.map((n) => n + ".webp")]) < 6.5e6);
});

test("Les formes du parc tiennent dans leur fichier et ne pointent que sur leurs propres points", () => {
  const data = gunzipSync(readFileSync(new URL("parc.bin", folder))),
    size = data.readUInt32LE(0),
    head = JSON.parse(data.subarray(4, 4 + size)),
    kinds = { uint8: Uint8Array, uint16: Uint16Array, uint32: Uint32Array };
  assert.deepEqual(Object.keys(head).sort(), ["arcades", "built", "crown", "trunks"]);
  for (const part of Object.values(head)) {
    const list = ([at, n, kind]) => {
      const start = 4 + size + at,
        bytes = n * kinds[kind].BYTES_PER_ELEMENT;
      assert.ok(at % 4 === 0 && start + bytes <= data.length);
      return new kinds[kind](Uint8Array.from(data.subarray(start, start + bytes)).buffer);
    };
    const points = list(part.p).length / 3;
    if (part.i) assert.ok(list(part.i).every((i) => i < points));
    if (part.uv) assert.equal(list(part.uv).length, 2 * points);
    if (part.own) assert.equal(list(part.own).length, 4 * points);
  }
});

test("Le sol du parc est rapide, avec peu de cailloux", () => {
  assert.equal(feelOf({ ...tuning.ground, ...maps.candou.ground }), "Rapide, peu de cailloux");
});
