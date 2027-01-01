import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { cupLooks } from "../lib/cup-looks.mjs";
import { players } from "../lib/joueurs.mjs";
import { dressOf, personsOf } from "../lib/people.mjs";
import { shapeOf } from "../lib/cup-shape.js";
import { filesOf, made, none, roofOf } from "../lib/coiffe.js";
import { gestures, pointings } from "../lib/gesture-profiles.mjs";
import { hats } from "../lib/garde-robe-tete.mjs";
import { clearedFor, groups } from "../lib/perso.mjs";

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

test("Chacun des cinquante tire et pointe à sa façon, de sa main, et tous les styles servent", () => {
  const pairs = new Set(), shots = new Set(), points = new Set();
  for (const { name, motion: { tire, pointe, hand } } of Object.values(cupLooks)) {
    for (const style of [tire, pointe]) if (style) assert.equal(style.hand, hand, name);
    pairs.add(`${tire?.clip} ${pointe?.clip}`);
    shots.add(tire?.clip ?? "");
    points.add(pointe?.clip ?? "");
  }
  assert.equal(pairs.size, 50);
  assert.equal(shots.size, gestures.length);
  assert.equal(points.size, pointings.length);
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
  assert.equal(dressOf(g, 1).look.motion, undefined);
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

test("Chacun des cinquante a sa tête, faite de pièces qui existent, d’une seule couleur", () => {
  const original = [], panels = new Set(), heads = new Set();
  for (const look of Object.values(cupLooks)) {
    if (!look.coiffe) {
      original.push(look.name);
      continue;
    }
    panels.add(look.detail.panel);
    const { tint, body } = players[look.name],
      { coupe, barbe, chapeau, lunettes, poils } = look.coiffe;
    // La barbe et les sourcils prennent la couleur des cheveux.
    assert.match(tint.hair, /^#[0-9a-f]{6}$/, look.name);
    assert.equal(poils, undefined);
    for (const [slot, name] of Object.entries({ coupe, barbe, chapeau, lunettes })) if (!none.has(name)) assert.ok(made[slot].includes(name) || (slot === "chapeau" && made.chapeau.includes(hats[name]?.coupe)), `${look.name} : ${name}`);
    heads.add([body, coupe, barbe, chapeau, lunettes, tint.hair].join());
  }
  assert.deepEqual(original, ["Zézette", "Marius", "Fanny", "Tonton Jo", "Jo le Bar", "Nine"]);
  assert.equal(panels.size, 5);
  assert.equal(heads.size, 44);
});

test("Chaque pièce de la bibliothèque a son fichier et ses images", () => {
  const folder = new URL("../public/lanceur/coiffes/", import.meta.url),
    all = Object.entries(made).flatMap(([slot, names]) => names.map((name) => `${slot}-${name}.bin`));
  assert.deepEqual(readdirSync(folder).filter((f) => f.endsWith(".bin")).sort(), all.sort());
  const used = new Set();
  for (const file of all) {
    const raw = gunzipSync(readFileSync(new URL(file, folder))),
      { pieces, images } = JSON.parse(raw.subarray(4, 4 + raw.readUInt32LE(0)).toString());
    assert.ok(Object.keys(pieces).length, file);
    for (const name of Object.keys(images)) {
      used.add(name + ".webp");
      assert.ok(existsSync(new URL(name + ".webp", folder)), `${file} : ${name}`);
    }
  }
  assert.deepEqual(readdirSync(folder).filter((f) => f.endsWith(".webp")).sort(), [...used].sort());
});

test("Tout ce que « Mon perso » propose sur la tête donne quelque chose à voir", () => {
  for (const coupe of Object.keys(groups.coupe.options)) assert.equal(filesOf({ coupe }).length, coupe === "chauve" ? 0 : 1, coupe);
  for (const barbe of Object.keys(groups.barbe.options)) assert.equal(filesOf({ barbe }).length, barbe === "aucune" ? 0 : ["capitaine", "imperiale"].includes(barbe) ? 2 : 1, barbe);
  for (const moustache of Object.keys(groups.moustache.options)) assert.equal(filesOf({ moustache }).length, ["avec", "aucune"].includes(moustache) ? 0 : 1, moustache);
  // Une autre moustache, ou aucune : la barbe laisse la lèvre nue.
  assert.deepEqual(filesOf({ barbe: "courte" }), ["barbe-courte"]);
  assert.deepEqual(filesOf({ barbe: "courte", moustache: "aucune" }), ["barbe-courte_nue"]);
  assert.deepEqual(filesOf({ barbe: "longue", moustache: "croc" }), ["barbe-longue_nue", "moustache-croc"]);
  assert.deepEqual(filesOf({ barbe: "capitaine", moustache: "guidon" }), ["barbe-capitaine", "barbe-guidon"]);
  // Une mèche sur le front ne tient pas sous une casquette.
  assert.deepEqual(filesOf({ coupe: "raie", chapeau: "casquette" }), ["coupe-court", "chapeau-casquette"]);
  assert.deepEqual(filesOf({ coupe: "afro", chapeau: "beret" }), ["coupe-boucles", "chapeau-beret"]);
});

test("Le chapeau aplatit ce qui est dessous, et rien d’autre", () => {
  // Un toit au-dessus de la tête, à 10 cm du milieu.
  const fine = [], index = [];
  for (let i = 0; i < 40; i++) for (let k = 0; k < 40; k++) fine.push((i - 20) / 150, 0.1, (k - 20) / 150);
  for (let i = 0; i < 39; i++) for (let k = 0; k < 39; k++) index.push(i * 40 + k, i * 40 + k + 1, i * 40 + k + 40);
  const room = roofOf([{ p: fine, index }], [0, 0, 0]);
  assert.ok(Math.abs(room(0.001, 0.12, 0.001).least - 0.1) < 0.01);
  // Au sommet du crâne, tout rentre dessous. Ce qui pend sur le côté reste dehors.
  assert.ok(Math.abs(room(0, 0.3, 0).least - 0.1) < 0.01);
  assert.equal(room(0.25, 0.2, 0.25), null);
  assert.equal(room(0.1, -0.05, 0).least, Infinity);
});

test("Les cinquante adversaires portent des accessoires distincts et leurs tatouages restent à découvert", () => {
  const sets = new Set(), ink = new Set();
  let left = 0;
  for (const name of Object.keys(players)) {
    const g = { cup: {}, turn: 1, players: [{ name: "Ana" }, { name, bot: true }] };
    const { tenue, marks, motion } = dressOf(g, 1).look;
    if (motion.hand === "left") left++;
    const kit = ["poignet", "ceinture", "cou", "boucle", "bague", "tatouage"].map((slot) => {
      const id = tenue[slot] ?? groups[slot].none;
      assert.ok(groups[slot].options[id], name + " " + slot);
      if (id === groups[slot].none) return null;
      const side = groups[slot].tint;
      if (!side) return id;
      const place = tenue[side] ?? groups[side].first;
      assert.ok(groups[side].options[place], name);
      return [id, place];
    });
    assert.ok(kit.some(Boolean) && !sets.has(JSON.stringify(kit)), name);
    sets.add(JSON.stringify(kit));
    assert.equal(!!marks, !!tenue.tatouage, name);
    if (!marks) continue;
    const stamp = marks.stamps[1];
    assert.equal(stamp.kind, "ink");
    const key = JSON.stringify(stamp);
    assert.ok(!ink.has(key), name);
    ink.add(key);
    const { look } = clearedFor("tatouage", tenue);
    if (tenue.tatoulieu.startsWith("mollet")) {
      assert.equal(look.bas, tenue.bas, name);
      assert.ok(["basses", "socquettes"].includes(tenue.chaussettes), name);
    } else {
      assert.equal(look.haut, tenue.haut, name);
      if (tenue.poignet !== "aucun") assert.notEqual(tenue.tatoulieu, (tenue.poignetcote ?? "gauche") === "gauche" ? "brasgauche" : "brasdroit", name);
    }
  }
  assert.deepEqual([sets.size, ink.size, left], [50, 12, 9]);
});
