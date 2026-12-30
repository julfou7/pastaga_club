import assert from "node:assert/strict";
import test from "node:test";
import { catalog, outfit } from "../lib/vestiaire.mjs";
import { groups, usual, sentLook, lookOf, wornLook } from "../lib/perso.mjs";
import { skins, numbersOf } from "../lib/skins.mjs";
import { figureOf } from "../lib/people.mjs";
import { clubKit } from "../lib/club-kit.js";
import * as T from "three";

test("Le catalogue couvre chaque emplacement et les équipements sans collision", () => {
  const keys = Object.entries(groups).flatMap(([slot, g]) => (g.colours ? [] : Object.keys(g.options).map((id) => slot + ":" + id)));
  assert.deepEqual(
    catalog.map((i) => i.id),
    keys.concat(Object.keys(skins)),
  );
  assert.equal(new Set(catalog.map((i) => i.id)).size, catalog.length);
  for (const item of catalog) assert.ok(item.name && item.route && item.model);
});

test("Les ensembles se gagnent à seuil fixe et la sélection premium ne voyage pas", () => {
  for (const [id, kind, n] of [
    ["mistral", "campagne", 3],
    ["archipel", "titres", 1],
  ]) {
    const choose = (k) => wornLook({ haut: id }, { numbers: { ...numbersOf(), [kind]: k }, kept: [] }).perso.haut;
    assert.equal(choose(n - 1), undefined);
    assert.equal(choose(n), id);
    assert.equal(choose(n + 1), id);
  }
  assert.equal(sentLook({ haut: "minuit" }).haut, undefined);
  assert.equal(lookOf({ haut: "minuit" }, { numbers: numbersOf(), kept: [] }).haut, "polo");
  assert.equal(wornLook({ haut: "calanque" }, { numbers: numbersOf(), kept: [] }).perso.haut, "calanque");
});
test("La casquette masque la coupe et le retrait la rétablit sans toucher au profil", () => {
  const saved = { ...usual, coupe: "boucles", chapeau: "casquette", bas: "jean", poignet: "bracelet" };
  const frozen = Object.freeze(saved);
  assert.equal(outfit(frozen).cut, null);
  assert.equal(outfit({ ...saved, chapeau: "aucun" }).cut, "curl");
  assert.equal(figureOf(saved).look.tenue.poignet, "bracelet");
});
test("Chaque essayage respecte les os, les mains et la visibilité au retour à une IA", () => {
  const him = new T.Group(),
    mesh = { visible: true },
    kit = clubKit(him, { "nine.coupe": { mesh } });
  const ids = new Map(),
    body = {
      index(name) {
        if (!ids.has(name)) ids.set(name, ids.size);
        return ids.get(name);
      },
      places: Array.from({ length: 61 }, (_, i) => new T.Vector3(i * 0.01, i * 0.02, 0)),
      turns: Array.from({ length: 61 }, () => new T.Quaternion()),
    };
  const before = JSON.stringify(body);
  for (const { slot, key, model } of catalog)
    if (model === "essayage") {
      kit.wear({ ...usual, haut: "mistral", bas: "survet", [slot]: key }, { rest: new Float32Array(183) }, body);
      kit.pose(body);
      him.updateMatrixWorld();
      him.traverse((o) => assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
    }
  kit.wear(null);
  assert.equal(mesh.visible, true);
  assert.equal(JSON.stringify(body), before);
  kit.dispose();
});

import { dressOf } from "../lib/people.mjs";
import { partners, placements } from "../lib/sponsors.mjs";
import { readFileSync } from "node:fs";
test("Marques du club, seuils et sauvegardes indépendantes de la coupe", () => {
  const ref = readFileSync("docs/MARQUES.md", "utf8");
  assert.equal(Object.keys(partners).length, 11);
  for (const [id, brand] of Object.entries(partners)) {
    assert.ok(ref.includes("`" + id + "` | **" + brand.name + "**"));
    assert.ok(readFileSync("public" + brand.src).length > 0);
  }
  const facts = { numbers: numbersOf(), kept: [] };
  for (const key of Object.keys(placements)) {
    assert.equal(lookOf({}, facts)[key], "aucun");
    assert.deepEqual(sentLook({ [key]: "fake" }), {});
    assert.equal(wornLook({ [key]: "tchatche", haut: "calanque" }, facts).perso[key], "tchatche");
    assert.equal(lookOf({ [key]: "obtus" }, facts)[key], "aucun");
    assert.equal(lookOf({ [key]: "obtus" }, { ...facts, numbers: { titres: 1 } })[key], "obtus");
  }
});
test("Le maillot des adultes devient familial sans changer le profil ni le cache adulte", () => {
  const perso = Object.freeze({ base: "homme", haut: "mistral", poitrail: "ricarreau", manches: "vinoboulie", dossard: "tchatche" });
  const players = [{ name: "Lou", perso }, { name: "Léo" }];
  const outfitOf = (g) => dressOf(g, 0).look.tenue;
  const adult = outfitOf({ players });
  assert.equal(adult.manches, "vinoboulie");
  for (const g of [{ players, kid: true }, { players: [players[0], { kid: true }] }]) {
    const safe = outfitOf(g);
    assert.equal(safe.poitrail, "aucun");
    assert.equal(safe.manches, "aucun");
    assert.equal(safe.dossard, "tchatche");
  }
  assert.equal(outfitOf({ players }), adult);
});

import { cupWardrobe } from "../lib/cup-shape.js";
test("Le pantalon descend à la cheville, reste sur la jambe et rend le bermuda en partant", () => {
  const joints = ["thigh_l", "calf_l", "foot_l", "thigh_r", "calf_r", "foot_r", "pelvis"],
    body = { index: (key) => joints.indexOf(key) },
    who = { rest: new Float32Array([0.11, 0.93, 0, 0.15, 0.51, 0.03, 0.19, 0.07, 0.015, -0.11, 0.93, 0, -0.15, 0.51, 0.03, -0.19, 0.07, 0.015, 0, 0.94, 0]) },
    geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute([0.24, 0.53, 0.04, 0.06, 0.53, 0.04, 0.18, 0.9, 0.01], 3));
  geometry.setAttribute("skinIndex", new T.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 6, 0, 0, 0], 4));
  geometry.setAttribute("skinWeight", new T.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], 4));
  geometry.setIndex([0, 1, 2]);
  const mesh = new T.SkinnedMesh(geometry, new T.MeshStandardMaterial());
  mesh.bind(new T.Skeleton([new T.Bone()]), new T.Matrix4());
  const root = new T.Group(),
    kit = clubKit(root, { bermuda: { mesh } });
  for (const bas of ["survet", "jean"]) {
    kit.wear({ ...usual, bas }, who, body);
    assert.equal(mesh.visible, false);
    const legs = root.children[0].children.find((m) => m.isSkinnedMesh).geometry.attributes;
    // Au bas : la cheville, une jambe étroite, portée par le mollet seul.
    for (const i of [0, 1]) {
      assert.ok(legs.position.getY(i) < 0.1);
      assert.ok(Math.abs(legs.position.getX(i) - 0.19) < 0.08);
      assert.equal(legs.skinIndex.getX(i), 1);
    }
    // La taille ne bouge pas.
    assert.ok(Math.abs(legs.position.getY(2) - 0.9) < 1e-6);
    kit.wear(null);
    assert.equal(mesh.visible, true);
  }
  kit.dispose();
});

test("La manche de veste reste continue au coude plié et disparaît avec le polo", () => {
  const root = new T.Group(),
    kit = clubKit(root, {});
  const names = new Map(),
    body = {
      index(name) {
        if (!names.has(name)) names.set(name, names.size);
        return names.get(name);
      },
      places: Array.from({ length: 61 }, () => new T.Vector3()),
      turns: Array.from({ length: 61 }, () => new T.Quaternion()),
    };
  const who = { rest: new Float32Array(183) };
  kit.wear({ ...usual, haut: "mistral" }, who, body);
  for (const side of ["l", "r"]) {
    body.places[body.index("upperarm_" + side)].set(0, 0.3, 0);
    body.places[body.index("hand_" + side)].set(0, 0, 0.26);
  }
  kit.pose(body);
  const sleeves = () => root.children[0].children.filter((m) => m.geometry?.parameters?.openEnded);
  assert.equal(sleeves().length, 2);
  for (const sleeve of sleeves()) {
    const points = sleeve.geometry.attributes.position;
    const stripe = sleeve.geometry.groups[1];
    const band = sleeve.geometry.index.array.slice(stripe.start, stripe.start + stripe.count);
    assert.deepEqual([...new Set(Array.from(band, n => Math.floor(n / 25)))].sort(), [4, 5]);
    assert.ok(points.array.every(Number.isFinite));
    for (let i = 25; i < points.count; i++) {
      const here = new T.Vector3().fromBufferAttribute(points, i);
      assert.ok(here.distanceTo(new T.Vector3().fromBufferAttribute(points, i - 25)) < 0.08);
    }
  }
  kit.wear({ ...usual, haut: "polo" }, who, body);
  assert.equal(sleeves().length, 0);
  kit.dispose();
});

test("Deux paires au sol sur les deux chevilles, puis restitution des baskets", () => {
  const root = new T.Group(),
    mesh = { visible: true };
  const kit = clubKit(root, { chaussures: { mesh } });
  const names = new Map();
  const body = {
    index(name) {
      if (!names.has(name)) names.set(name, names.size);
      return names.get(name);
    },
    places: Array.from({ length: 61 }, () => new T.Vector3()),
    turns: Array.from({ length: 61 }, () => new T.Quaternion()),
  };
  for (const height of [0.065, 0.0711, 0.079]) {
    const who = { rest: new Float32Array(183) };
    for (const foot of ["foot_l", "foot_r"]) {
      const i = body.index(foot);
      who.rest[i * 3 + 1] = height;
      body.places[i].set(foot === "foot_l" ? 0.13 : -0.13, height, 0);
    }
    for (const pieds of ["bouliste", "obtus"]) {
      kit.wear({ ...usual, pieds }, who, body);
      kit.pose(body);
      root.updateMatrixWorld();
      assert.equal(mesh.visible, false);
      for (const side of ["g", "d"]) {
        const shoe = root.getObjectByName(pieds + "-" + side);
        const box = new T.Box3().setFromObject(shoe, true);
        assert.ok(Math.abs(box.min.y + 0.016) < 1e-5);
        assert.ok(box.max.z - box.min.z < 0.3);
        assert.ok(box.min.x * box.max.x > 0);
      }
    }
    kit.wear({ ...usual }, who, body);
    assert.equal(mesh.visible, true);
  }
  kit.dispose();
  const facts = { numbers: numbersOf(), kept: [] };
  assert.equal(lookOf({ pieds: "bouliste" }, facts).pieds, "bouliste");
  assert.equal(lookOf({ pieds: "obtus" }, facts).pieds, "baskets");
  assert.equal(lookOf({ pieds: "obtus" }, { ...facts, numbers: { titres: 1 } }).pieds, "obtus");
});

test("Le catalogue suit les modèles du miroir sans redessiner ses coiffes", () => {
  const hasModel = (slot, key) => catalog.find((item) => item.slot === slot && item.key === key)?.model === "essayage";
  for (const [slot, key] of [["coupe", "afro"], ["coupe", "tresse"], ["chapeau", "beret"], ["barbe", "longue"], ["haut", "mistral"], ["pieds", "bouliste"], ["poignet", "montre"]]) {
    assert.ok(hasModel(slot, key), slot + ":" + key);
  }
  for (const [slot, key] of [["haut", "peignoir"], ["pieds", "palmes"], ["ceinture", "banane"]]) assert.ok(!hasModel(slot, key));
  const figure = figureOf({ ...usual, coupe: "afro", barbe: "longue", haut: "mistral", pieds: "bouliste" });
  assert.equal(figure.look.coiffe.coupe, "afro");
  assert.equal(figure.look.coiffe.barbe, "longue");
  assert.equal(figure.look.tenue.haut, "mistral");
  assert.equal(figure.look.tenue.pieds, "bouliste");
  assert.equal(Object.hasOwn(figure.look.tenue, "coupe"), false);
});

test("La carrure et l’ourlet s’appliquent ensemble puis restaurent les positions originales", () => {
  const parts = {}, originals = {};
  for (const [key, values] of [["peau", [0.11, 0.62, 0.09, 0.10, 0.94, 0.13]], ["bermuda", [0.19, 0.51, 0.04, 0.18, 0.9, 0.01]]]) {
    const mesh = new T.Mesh();
    originals[key] = new T.Float32BufferAttribute(values, 3);
    // Portés par le bassin.
    mesh.geometry.setAttribute("skinIndex", new T.Float32BufferAttribute([7, 0, 0, 0, 7, 0, 0, 0], 4));
    mesh.geometry.setAttribute("skinWeight", new T.BufferAttribute(new Uint8Array([255, 0, 0, 0, 255, 0, 0, 0]), 4, true));
    mesh.geometry.setAttribute("position", originals[key]);
    parts[key] = { mesh };
  }
  const rest = [0.1, 0.88, 0, 0.1, 0.48, 0, 0.1, 0.08, 0, -0.1, 0.88, 0, -0.1, 0.48, 0, -0.1, 0.08, 0, 0.03, 1.62, 0.12, 0, 0.94, 0];
  const names = ["thigh_l", "calf_l", "foot_l", "thigh_r", "calf_r", "foot_r", "eye_l", "pelvis"];
  const body = { names, index: (key) => names.indexOf(key) };
  const clothes = cupWardrobe(new T.Group(), parts), who = { size: 1, rest };
  for (let n = 0; n < 3; n++) {
    clothes.wear({ build: 20, tenue: { bas: "short" } }, who, body);
    assert.ok(parts.bermuda.mesh.geometry.attributes.position.getY(0) > originals.bermuda.getY(0) + 0.07);
    assert.ok(parts.peau.mesh.geometry.attributes.position.getX(1) > originals.peau.getX(1));
    clothes.reset();
    for (const key of Object.keys(parts)) assert.equal(parts[key].mesh.geometry.attributes.position, originals[key]);
  }
});
