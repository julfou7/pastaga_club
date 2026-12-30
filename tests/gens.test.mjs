import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { candou } from "../lib/candou.js";
import { ciotat } from "../lib/ciotat.js";
import { nuit, port } from "../lib/port.js";
import { vague } from "../lib/vague.js";
import { levelAt, nearness, steps } from "../lib/gens.js";
import { unpack } from "../lib/pack.mjs";

const folder = new URL("../public/gens/", import.meta.url),
  size = (name) => statSync(new URL(name, folder)).size,
  open = (wear) => {
    const data = gunzipSync(readFileSync(new URL(wear + ".bin", folder)));
    return unpack(data.buffer.slice(data.byteOffset, data.byteOffset + data.length));
  },
  packs = { gens: open("gens"), marseille: open("marseille") },
  sites = { candou, port, ciotat, vague };

test("Le public existe, avec l'attitude demandée, et reste hors du terrain", () => {
  for (const site of Object.values(sites)) {
    const { head } = packs[site.wear ?? "gens"];
    // A handful of regulars on the waste ground, a crowd everywhere else.
    assert.ok(new Set(site.people.map((p) => p.who)).size >= (site === vague ? 5 : 18));
    for (const p of site.people) {
      const who = head.people[p.who];
      assert.ok(who, p.who);
      assert.ok(who.poses[p.pose ?? "soi"], `${p.who} ${p.pose}`);
      assert.ok(Math.abs(p.x) > 2.2 || p.z > 15.5 || p.z < -0.5, p.who);
    }
  }
});

test("Les tribunes du Vieux-Port sont pleines, avec les mêmes personnes de jour et la nuit", () => {
  assert.equal(nuit.people, port.people);
  const seated = port.people.filter((p) => p.high !== undefined);
  assert.ok(seated.length > 200);
  assert.ok(seated.some((p) => p.row === 5));
});

test("D'un terrain à l'autre, ce sont les mêmes personnes : seuls les habits changent", () => {
  assert.deepEqual(new Set(Object.keys(packs.marseille.head.people)), new Set(Object.keys(packs.gens.head.people)));
  for (const [name, who] of Object.entries(packs.marseille.head.people)) {
    const same = packs.gens.head.people[name];
    assert.deepEqual(who.holds, same.holds);
    who.joints.flat().forEach((v, i) => assert.ok(Math.abs(v - same.joints.flat()[i]) < 0.02, name));
  }
});

test("Chacun sait faire les gestes d'une partie, avec ce qu'il a dans les mains", () => {
  for (const [name, who] of Object.values(packs).flatMap(({ head }) => Object.entries(head.people))) {
    for (const pose of ["applaudit1", "applaudit2", "bravo", "tempe", "boit"]) assert.ok(who.poses[pose], `${name} ${pose}`);
    assert.ok([null, "pastis", "rose", "boule", "eventail", "telephone", "canne"].includes(who.holds[0]), `${name} ${who.holds}`);
    if (who.holds[0]) assert.match(who.holds[1], /^[lr]$/);
  }
});

test("Deux voisins ne se ressemblent pas : autre personne ou autres couleurs", () => {
  const look = (p) => p.who + (p.dye ?? []);
  for (const { people } of Object.values(sites))
    for (const p of people)
      for (const q of people)
        if (p !== q && Math.hypot(p.x - q.x, p.z - q.z) < 1.3) assert.notEqual(look(p), look(q));
});

test("Chaque personne a trois niveaux de détail, de plus en plus légers et bien formés", () => {
  for (const { head, list } of Object.values(packs)) {
    const bones = head.bones.length;
    for (const [name, who] of Object.entries(head.people)) {
      const counts = who.levels.map((part) => part.i[1] / 3);
      assert.ok(counts[0] < 9500 && counts[1] < 4200 && (counts[2] < 2200 || who.levels[2].i[0] === who.levels[1].i[0]), `${name} ${counts}`);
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
  }
});

test("Le public pèse moins de 6 Mo sur téléphone et de 7,5 Mo sur ordinateur", () => {
  for (const wear of Object.keys(packs)) {
    const all = size(wear + ".bin") + size(wear + "-relief.webp");
    assert.ok(all + size(wear + "-2k.webp") < 6e6);
    assert.ok(all + size(wear + ".webp") < 7.5e6);
  }
});

test("Le détail baisse avec la distance", () => {
  assert.deepEqual([5, 9, 12].map((d) => levelAt(d, port.steps)), [0, 1, 2]);
  assert.deepEqual([1, steps[0] + 0.1, steps[1] + 0.1].map((d) => levelAt(d)), [0, 1, 2]);
});

test("Une caméra qui zoome sur le public le montre avec plus de détails, et ne lui en retire jamais", () => {
  const lens = (fov) => Math.tan((fov * Math.PI) / 360);
  assert.equal(nearness(14, lens(60)), 14);
  assert.ok(nearness(14, lens(20)) < 7);
  assert.equal(levelAt(nearness(17, lens(20))), 0);
});

test("De près comme de loin, chacun garde ses doigts", () => {
  // Points of each hand: a hand without fingers has less than twenty.
  for (const [name, who] of Object.entries(packs.gens.head.people))
    who.levels.forEach((part, level) => {
      const j = packs.gens.list(part.j), w = packs.gens.list(part.w);
      for (const side of ["l", "r"]) {
        const hand = packs.gens.head.bones.indexOf("hand_" + side);
        let n = 0;
        for (let i = 0; i < part.p[1] / 3; i++) for (let k = 0; k < 4; k++) if (j[4 * i + k] === hand && w[4 * i + k] > 200) n++;
        assert.ok(n > 60, `${name}, niveau ${level}, main ${side} : ${n} points`);
      }
    });
});

test("Vu de loin, personne ne perd son corps", () => {
  // What a figure shows, in square metres: the sum of its triangles.
  const shown = (list, part) => {
    const p = list(part.p),
      at = (i) => [0, 1, 2].map((k) => part.from[k] + (p[3 * i + k] / 65535) * part.span[k]),
      index = list(part.i);
    let sum = 0;
    for (let i = 0; i < index.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => at(index[i + k])),
        [u, v] = [b, c].map((q) => q.map((x, k) => x - a[k]));
      sum += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2;
    }
    return sum;
  };
  for (const { head, list } of Object.values(packs))
    for (const [name, who] of Object.entries(head.people)) {
      const [whole, ...less] = who.levels.map((part) => shown(list, part));
      for (const some of less) assert.ok(some > 0.8 * whole, name);
    }
});

test("Les doigts se plient vers la paume, jamais vers le dos de la main", () => {
  const { bones, parents, people } = packs.gens.head,
    times = ([ax, ay, az, aw], [bx, by, bz, bw]) => [aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz],
    turned = (q, v) => times(times(q, [...v, 0]), [-q[0], -q[1], -q[2], q[3]]).slice(0, 3),
    mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
  for (const [name, who] of Object.entries(people)) {
    // Hands apart, about to clap: each palm looks at the other one.
    const q = who.poses.applaudit2.q, world = bones.map(() => null);
    bones.forEach((_, i) => { const own = q.slice(4 * i, 4 * i + 4); world[i] = parents[i] < 0 ? own : times(world[parents[i]], own); });
    who.levels.forEach((part, level) => {
      const p = packs.gens.list(part.p), j = packs.gens.list(part.j), w = packs.gens.list(part.w), kind = packs.gens.list(part.n);
      for (const [side, out] of [["l", 1], ["r", -1]]) {
        if (who.holds[1] === side) continue;
        const hand = bones.indexOf("hand_" + side), points = [];
        for (let i = 0; i < p.length / 3; i++) if (j[4 * i] === hand && w[4 * i] > 240 && kind[4 * i + 3] === 3)
          points.push(turned(world[hand], [0, 1, 2].map((k) => part.from[k] + (p[3 * i + k] / 65535) * part.span[k] - who.joints[hand][k])));
        const far = points.map((v) => Math.hypot(...v)), long = Math.max(...far),
          at = (a, b) => out * mean(points.filter((_, i) => far[i] >= a * long && far[i] <= b * long).map((v) => v[0]));
        // Seen from above, the hand is an arch: its middle is further out than the line from the wrist to the fingertips.
        const arch = 1000 * (at(0.4, 0.7) - (at(0, 0.35) + at(0.85, 1)) / 2);
        if (process.env.ARCH) console.log(name, level, side, arch.toFixed(1));
        assert.ok(arch > 2, `${name}, niveau ${level}, main ${side} : ${arch.toFixed(1)} mm`);
      }
    });
  }
});
