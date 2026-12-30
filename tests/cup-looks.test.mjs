import test from "node:test";
import assert from "node:assert/strict";
import { cupLooks } from "../lib/cup-looks.mjs";
import { players } from "../lib/joueurs.mjs";
import { dressOf, personsOf } from "../lib/people.mjs";
import { shapeOf } from "../lib/cup-shape.js";

test("Le casting couvre exactement les 25 pointeurs et 25 tireurs sans dupliquer leurs silhouettes", () => {
  assert.deepEqual(Object.keys(cupLooks), Object.keys(players));
  const shapes = new Set();
  for (const role of [0, 2]) {
    const group = Object.values(players).filter(p => p.role === role);
    assert.equal(group.length, 25);
    assert.equal(new Set(group.map(p => cupLooks[p.name].motion.hand)).size, 2);
    for (const { name, body } of group) {
      const look = cupLooks[name];
      assert.ok(look.height >= 150 && look.height <= 195);
      shapes.add(JSON.stringify([body, look.height, look.build, look.width, look.jaw]));
      assert.ok(look.motion.swing > 0 && look.motion.rhythm > 0);
    }
  }
  assert.equal(shapes.size, 50);
});

test("Seuls les adversaires du tour portent leur fiche, même si une personne a le même pseudo", () => {
  const g = { cup: {}, turn: 1, players: ["Fanny", "La Cigogne", "Nine", "Le Boucher"].map((name, i) => ({ name, bot: !!(i % 2) })) };
  const saved = JSON.stringify(g);
  for (const i of [0, 2]) assert.ok(!Object.values(cupLooks).includes(dressOf(g, i).look));
  assert.equal(dressOf(g, 1).look.motion.hand, "left");
  assert.equal(dressOf(g, 3).look, cupLooks["Le Boucher"]);
  assert.deepEqual(dressOf(JSON.parse(saved), 1), dressOf(g, 1));
  assert.deepEqual(personsOf(g), [...new Set([1, 0, 2, 3].map((i) => dressOf(g, i).name))]);
  assert.equal(JSON.stringify(g), saved);
  delete g.cup;
  assert.equal(dressOf(g, 1).look, null);
});

test("Les volumes sont reproductibles et épargnent les mains et les pieds au repos", () => {
  const points = new Float32Array([0.12,1.2,0.1, 0.51,1.06,0.22, 0.08,0.02,0, 0.04,1.57,0.15]);
  for (const look of Object.values(cupLooks)) {
    const fit = () => {
      const a = new Float32Array(points.length);
      shapeOf(points, a, "peau", look, {y:1.62,z:0.12});
      return a;
    };
    const a = fit();
    assert.ok(a.every(Number.isFinite));
    assert.deepEqual(a, fit());
    assert.deepEqual(a.slice(3,9), points.slice(3,9));
  }
});

test("Les coupes partagent un seul maillage et les six titulaires gardent leur tenue", async () => {
  const { hairOf } = await import("../lib/cup-hair.js");
  const { mesh, style } = hairOf();
  const original = [], cuts = new Set(), panels = new Set();
  for (const look of Object.values(cupLooks)) {
    if (!look.detail) {
      original.push(look.name);
      continue;
    }
    panels.add(look.detail.panel);
    cuts.add(look.detail.cut);
    if (look.detail.cut === "cap") continue;
    style(look);
    assert.ok(mesh.count <= mesh.instanceMatrix.count);
    assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
    assert.ok(mesh.instanceColor.array.every(Number.isFinite));
  }
  assert.deepEqual(original, ["Zézette", "Marius", "Fanny", "Tonton Jo", "Jo le Bar", "Nine"]);
  assert.equal(panels.size, 5);
  assert.equal(cuts.size, 8);
});
