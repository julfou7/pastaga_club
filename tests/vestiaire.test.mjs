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
import { existsSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { bottoms, isLong, toiles } from "../lib/garde-robe-bas.mjs";
import { tissus } from "../lib/garde-robe.mjs";
import { matieres, shoes, socks, tinted } from "../lib/garde-robe-pieds.mjs";
import { covers, glasses, glassesFile, hatFile, hats, ports, tailUnder, tintedHead, turns } from "../lib/garde-robe-tete.mjs";
import { brands as marques } from "../lib/marques-habits.mjs";
import { hides, offered } from "../lib/perso.mjs";
const cutFile = (name) => {
  const raw = gunzipSync(readFileSync(new URL(`../public/lanceur/habits/bas-${name}.bin`, import.meta.url)));
  return JSON.parse(raw.subarray(4, 4 + raw.readUInt32LE(0)).toString());
};
test("Chaque bas a sa coupe, son tissu et sa place dans le vestiaire, sans la couleur d’une équipe", () => {
  for (const [id, model] of Object.entries(bottoms)) {
    assert.ok(groups.bas.options[id], id);
    assert.ok(!hides("bas", id, offered), id);
    for (const end of [".bin", "_relief.webp", "_ombre.webp", "_zones.webp"]) assert.ok(existsSync(new URL(`../public/lanceur/habits/bas-${model.coupe}${end}`, import.meta.url)), id + end);
    assert.ok(tissus[model.tissu] ?? toiles[model.tissu], id);
    assert.doesNotMatch(JSON.stringify(model), /0d62bf|d8431a/i, id);
  }
  // Tout ce qui se montre à la ligne des bas a son modèle : les deux du corps de base, ou une coupe.
  for (const id of Object.keys(groups.bas.options)) if (!hides("bas", id, offered)) assert.ok(["bermuda", "short"].includes(id) || bottoms[id], id);
});
test("Une jambe à plat a son côté au milieu, l’avant de l’une à gauche et de l’autre à droite", () => {
  for (const name of new Set(Object.values(bottoms).map(({ coupe }) => coupe))) {
    const { patron: { cote, boites, reperes } } = cutFile(name);
    for (const [leg, back] of [["jambe_g", 1], ["jambe_d", -1]]) {
      const [x, y, w, h] = boites[leg];
      assert.ok(x > 0 && y > 0 && x + w < cote && y + h < cote, name);
      assert.ok(Math.abs(x + w / 2 - reperes[leg][0]) < 0.01, name);
      assert.equal(reperes[leg][2], back);
    }
    assert.ok(boites.jambe_g[0] + boites.jambe_g[2] < boites.jambe_d[0], name);
  }
});
test("Le mollet ne rentre que sous un bas qui descend à la cheville", () => {
  for (const bas of ["jean", "survet", "cargo", "ms-jogging"]) assert.ok(isLong(bas), bas);
  for (const bas of ["bermuda", "short", "bain", "fede-bermuda", undefined, "toString"]) assert.ok(!isLong(bas), String(bas));
});

test("Chaque paire de chaussures et de chaussettes a sa forme, sa matière et sa place dans le vestiaire, sans la couleur d’une équipe", () => {
  for (const [slot, name, models, base] of [["pieds", "pieds", shoes, ["baskets", "bouliste"]], ["chaussettes", "chaussette", socks, ["basses"]]]) {
    for (const [id, model] of Object.entries(models)) {
      assert.ok(groups[slot].options[id], id);
      assert.ok(!hides(slot, id, offered), id);
      for (const end of [".bin", "_relief.webp", "_ombre.webp", "_zones.webp"]) assert.ok(existsSync(new URL(`../public/lanceur/habits/${name}-${model.coupe}${end}`, import.meta.url)), id + end);
      if (slot === "pieds") assert.ok(matieres[model.tissu], id);
      assert.doesNotMatch(JSON.stringify(model), /0d62bf|d8431a/i, id);
    }
    for (const id of Object.keys(groups[slot].options)) if (!hides(slot, id, offered)) assert.ok(base.includes(id) || models[id], id);
  }
});
test("Chaque chapeau et chaque paire de lunettes a sa forme et sa place dans le vestiaire, sans la couleur d’une équipe", () => {
  const folder = new URL("../public/lanceur/coiffes/", import.meta.url),
    header = (file) => {
      const raw = gunzipSync(readFileSync(new URL(file + ".bin", folder)));
      return JSON.parse(raw.subarray(4, 4 + raw.readUInt32LE(0)).toString());
    };
  for (const [slot, models, fileOf] of [["chapeau", hats, hatFile], ["lunettes", glasses, glassesFile]]) {
    for (const [id, model] of Object.entries(models)) {
      // Le bandeau n'est porté qu'au tournoi.
      if (id !== "bandeau") assert.ok(groups[slot].options[id] && !hides(slot, id, offered), id);
      assert.ok(existsSync(new URL(`${slot}-${fileOf(id)}.bin`, folder)), id);
      assert.doesNotMatch(JSON.stringify(model), /0d62bf|d8431a/i, id);
    }
    for (const id of Object.keys(groups[slot].options)) if (!hides(slot, id, offered) && id !== usual[slot]) assert.ok(models[id], id);
  }
  // Un logo se pose sur une marque qui existe, une bande sur une bande du patron, quelle que soit la façon de porter.
  for (const [id, { couches }] of Object.entries(hats)) for (const port of Object.keys(ports)) {
    const { patron } = header("chapeau-" + hatFile(id, port));
    for (const [, { marque, bande }] of couches) {
      if (marque) assert.ok(marques[marque], `${id} ${marque}`);
      if (bande) assert.ok(JSON.stringify(patron).includes(`"${bande}"`), `${id} ${port} ${bande}`);
    }
  }
});
test("Seule une casquette se tourne, et rien ne traverse un chapeau", () => {
  assert.deepEqual(Object.keys(ports).map((port) => hatFile("casquette", port)), ["casquette", "envers", "travers"]);
  assert.deepEqual(Object.keys(ports).map((port) => hatFile("obtus-filet", port)), ["filet", "filetenvers", "filettravers"]);
  for (const port of Object.keys(ports)) assert.equal(hatFile("canotier", port), "canotier");
  for (const id of Object.keys(hats)) assert.equal(turns(id), ["casquette", "filet"].includes(hats[id].coupe), id);
  for (const wrong of [undefined, "aucun", "toString"]) assert.ok(!turns(wrong) && !covers(wrong) && hatFile(wrong, "envers") === null);
  // Une queue de cheval sort derrière une casquette, et s'attache plus bas sous le reste.
  assert.equal(tailUnder("casquette", "droit"), null);
  assert.equal(tailUnder("casquette", "envers"), "long");
  assert.equal(tailUnder("capeline"), "long");
  assert.equal(tailUnder("bonnet"), "tresse");
  assert.equal(tailUnder("visiere"), null);
  for (const id of ["casquette", "bonnet"]) assert.ok(tintedHead(hats[id]), id);
  for (const id of ["paille", "ms-casquette"]) assert.ok(!tintedHead(hats[id]), id);
  assert.ok(tintedHead(glasses.vue) && !tintedHead(glasses.aviateur));
});
test("Une semelle touche le sol sans le traverser, à droite comme à gauche", () => {
  for (const coupe of new Set(Object.values(shoes).map((model) => model.coupe))) {
    const raw = gunzipSync(readFileSync(new URL(`../public/lanceur/habits/pieds-${coupe}.bin`, import.meta.url)));
    const { bas, pas } = JSON.parse(raw.subarray(4, 4 + raw.readUInt32LE(0)).toString()).tables["habit.points"];
    // The least and the most of each axis: the 16 mm of the sole, and a shoe on each side.
    assert.ok(Math.abs(bas[1] + 0.016) < 1e-4, coupe);
    assert.ok(bas[0] < -0.15 && bas[0] + pas[0] * 65535 > 0.15, coupe);
  }
});
test("Le choix de teinte ne compte que pour les modèles sans couleurs à eux", () => {
  for (const id of ["montantes", "espadrilles"]) assert.ok(tinted(shoes[id]), id);
  for (const id of ["obtus", "mocassins", "fluo"]) assert.ok(!tinted(shoes[id]), id);
  for (const id of ["hautes", "socquettes"]) assert.ok(tinted(socks[id]), id);
  assert.ok(!tinted(socks.losanges));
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
  kit.wear({ ...usual, haut: "archipel" }, who, body);
  for (const side of ["l", "r"]) {
    body.places[body.index("upperarm_" + side)].set(0, 0.3, 0);
    body.places[body.index("hand_" + side)].set(0, 0, 0.26);
  }
  kit.pose(body);
  const sleeves = () => root.children[0].children.filter((m) => m.geometry?.parameters?.openEnded);
  assert.equal(sleeves().length, 2);
  for (const sleeve of sleeves()) {
    const points = sleeve.geometry.attributes.position;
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

test("Les espadrilles du bouliste au sol sur les deux chevilles, puis restitution des baskets", () => {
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
    for (const pieds of ["bouliste"]) {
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
  for (const [slot, key] of [["coupe", "afro"], ["coupe", "tresse"], ["chapeau", "beret"], ["barbe", "longue"], ["haut", "mistral"], ["pieds", "bouliste"], ["poignet", "montre"], ["ceinture", "banane"]]) {
    assert.ok(hasModel(slot, key), slot + ":" + key);
  }
  for (const [slot, key] of [["haut", "peignoir"], ["pieds", "palmes"], ["lunettes", "plongee"]]) assert.ok(!hasModel(slot, key));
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
