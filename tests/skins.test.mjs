import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { levels, series } from "../lib/collection.mjs";
import { places } from "../lib/atelier.mjs";
import { bags } from "../lib/bags.mjs";
import { jackets } from "../lib/jacks.mjs";
import { rings } from "../lib/rings.mjs";
import { shirts } from "../lib/shirts.mjs";
import { goalOf, inSlot, isOwned, isRicher, joinKept, keptOf, keptWith, kinds, numbersOf, skins, slots, wornIn } from "../lib/skins.mjs";

const at = (stats, xp = 0) => numbersOf({ xp, stats });

test("Chaque objet a son nom, sa place et une condition connue", () => {
  const all = Object.values(skins),
    list = slots.flatMap(([slot]) => inSlot(slot, true));
  assert.equal(list.length, all.length);
  // An id used twice would hide one of the two.
  const sources = readFileSync(new URL("../lib/skins.mjs", import.meta.url), "utf8").match(/^ {2}\["[a-z-]+", "/gm).length;
  assert.equal(all.length, sources - slots.length + Object.values(places).reduce((n, list) => n + Object.keys(list).length, 0) + Object.keys(series).length + Object.keys({ ...rings, ...jackets, ...bags, ...shirts }).length);
  for (const { id, name, how } of all) {
    assert.ok(name && /^[a-z\d:-]+$/.test(id), id);
    if (how) assert.ok(kinds[how.kind] && how.n > 0, id);
  }
});
test("Les niveaux ouvrent les mêmes boules et les mêmes ronds qu’avant", () => {
  for (const [id, { level }] of Object.entries({ ...series, ...rings })) {
    if (!level) continue;
    assert.ok(isOwned(skins[id], at({}, levels[level - 1].from)), id);
    if (level > 1) assert.ok(!isOwned(skins[id], at({}, levels[level - 1].from - 1)), id);
  }
});
test("Son nom entier sur ses boules demande 50 victoires", () => {
  assert.ok(!isOwned(skins["nom-complet"], at({ wins: 49 })));
  assert.ok(isOwned(skins["nom-complet"], at({ wins: 50 })));
  const goal = goalOf(skins["nom-complet"], at({ wins: 19 }));
  assert.deepEqual([goal.now, goal.n, goal.share, goal.text], [19, 50, 0.38, "50 victoires en multi"]);
});
test("Ce qui est gagné le reste, même quand les chiffres repartent de zéro", () => {
  const kept = keptWith([], at({}, levels[5].from));
  assert.ok(kept.includes("noire"));
  assert.ok(isOwned(skins.noire, at({}), kept));
  assert.deepEqual(keptWith(kept, at({})), kept);
  assert.ok(!isOwned(skins.or, at({}), kept));
});
test("Rien n’est à vendre, et un objet sans aspect ne se porte pas", () => {
  assert.ok(!isOwned({ id: "x", how: { kind: "shop", n: 1 } }, at({ wins: 1e6 })));
  const rich = { numbers: at({ wins: 1e4, taken: 9 }), kept: [] };
  assert.equal(wornIn("boules", "fanny", rich, "plage"), "plage");
  assert.equal(wornIn("boules", "corail", rich, "plage"), "plage");
  for (const id of ["constructor", null, 3]) assert.equal(wornIn("boules", id, rich, "plage"), "plage");
});
test("Deux appareils réunissent leurs objets, une liste abîmée ne casse rien", () => {
  assert.deepEqual(joinKept(["noire"], ["noire", "haut:mariniere"]), ["noire", "haut:mariniere"]);
  assert.deepEqual(keptOf(["ok", 3, "<b>", null]), ["ok"]);
  assert.deepEqual(keptOf("noire"), []);
  assert.ok(isRicher(["noire"], []) && !isRicher(["noire"], ["noire", "or"]) && !isRicher(undefined, null));
});
