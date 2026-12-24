import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { candou } from "../lib/candou.js";
import { vague } from "../lib/vague.js";
import { levelAt, steps } from "../lib/gens.js";
import { unpack } from "../lib/pack.mjs";

const folder = new URL("../public/gens/", import.meta.url),
  size = (name) => statSync(new URL(name, folder)).size,
  data = gunzipSync(readFileSync(new URL("gens.bin", folder))),
  { head, list } = unpack(data.buffer.slice(data.byteOffset, data.byteOffset + data.length));

test("Le public du parc et du terrain vague existe, avec l'attitude demandée, et reste hors du terrain", () => {
  assert.ok(new Set(candou.people.map((p) => p.who)).size >= 18);
  for (const p of [...candou.people, ...vague.people]) {
    const who = head.people[p.who];
    assert.ok(who, p.who);
    assert.ok(who.poses[p.pose ?? "soi"], `${p.who} ${p.pose}`);
    assert.ok(Math.abs(p.x) > 2.5 || p.z > 15.5 || p.z < -0.5, p.who);
  }
});

test("Chacun sait faire les gestes d'une partie, avec ce qu'il a dans les mains", () => {
  for (const [name, who] of Object.entries(head.people)) {
    for (const pose of ["applaudit1", "applaudit2", "bravo", "tempe", "boit"]) assert.ok(who.poses[pose], `${name} ${pose}`);
    assert.ok([null, "pastis", "rose", "boule", "eventail", "telephone", "canne"].includes(who.holds[0]), `${name} ${who.holds}`);
    if (who.holds[0]) assert.match(who.holds[1], /^[lr]$/);
  }
});

test("Deux voisins ne se ressemblent pas : autre personne ou autres couleurs", () => {
  const look = (p) => p.who + (p.dye ?? []);
  for (const p of candou.people)
    for (const q of candou.people)
      if (p !== q && Math.hypot(p.x - q.x, p.z - q.z) < 1.3) assert.notEqual(look(p), look(q));
});

test("Chaque personne a trois niveaux de détail, de plus en plus légers et bien formés", () => {
  const bones = head.bones.length;
  for (const [name, who] of Object.entries(head.people)) {
    const counts = who.levels.map((part) => part.i[1] / 3);
    assert.ok(counts[0] < 8000 && counts[1] < 2300 && counts[2] < 1000, `${name} ${counts}`);
    for (const part of who.levels) {
      const points = part.p[1] / 3;
      assert.ok(list(part.i).every((i) => i < points));
      assert.ok(list(part.j).every((j) => j <= bones));
      const w = list(part.w);
      for (let i = 0; i < points; i++) assert.equal(w[4 * i] + w[4 * i + 1] + w[4 * i + 2] + w[4 * i + 3], 255);
    }
    for (const pose of Object.values(who.poses)) {
      assert.equal(pose.q.length, 4 * bones);
      for (let k = 0; k < bones; k++) assert.ok(Math.abs(Math.hypot(...pose.q.slice(4 * k, 4 * k + 4)) - 1) < 1e-3);
    }
  }
});

test("Le public pèse moins de 5 Mo sur téléphone et de 6,5 Mo sur ordinateur", () => {
  const all = size("gens.bin") + size("relief.webp");
  assert.ok(all + size("gens-2k.webp") < 5e6);
  assert.ok(all + size("gens.webp") < 6.5e6);
});

test("Le détail baisse avec la distance", () => {
  assert.deepEqual([1, steps[0] + 0.1, steps[1] + 0.1].map(levelAt), [0, 1, 2]);
});
