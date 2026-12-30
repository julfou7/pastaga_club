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
