import test from "node:test";
import assert from "node:assert/strict";
import { giftsOf, nextGift, parcelsOf, wonText } from "../lib/gifts.mjs";
import { numbersOf, skins } from "../lib/skins.mjs";
import { campaign } from "../lib/campagne.mjs";
import { situations } from "../lib/defi.mjs";

const state = (what, kept = []) => ({ numbers: numbersOf(what), kept }),
  modes = ["defi", "tir", "cent", "tournoi"],
  // As once every boule is drawn.
  all = Object.fromEntries(Object.entries(skins).map(([id, one]) => [id, { ...one, soon: undefined }]));

test("Chaque cadeau exclusif se gagne dans un seul mode, et reste possible", () => {
  const list = modes.flatMap((mode) => giftsOf(mode, all));
  assert.equal(list.length, 14);
  assert.deepEqual(new Set(list.map((s) => s.id)), new Set(Object.values(skins).filter((s) => s.exclusive).map((s) => s.id)));
  const most = { campagne: campaign.length, cent: 100, stars: 200, situations: situations.length, defi: 365, finales: 1, titres: 1 };
  for (const one of list) {
    assert.ok(one.how.n <= most[one.how.kind], one.id);
    assert.ok(wonText(one) && one.note, one.id);
  }
});

test("Un cadeau dont le dessin manque ne se montre pas", () => {
  assert.deepEqual(parcelsOf("tir", state({ campagne: 24 })).map((s) => s.id), ["cible", "but-obtus-rouge"]);
  // Not the boules of level 16, still to be drawn.
  assert.equal(nextGift("tir", state({ campagne: 8 })).one.id, "but-obtus-rouge");
  assert.equal(nextGift("tir", state({ campagne: 20 })), null);
});

test("Les niveaux déjà passés donnent leurs paquets, une seule fois", () => {
  const before = state({ cent: 60, stars: 90 });
  assert.deepEqual(parcelsOf("cent", before, [], all).map((s) => s.id).sort(), ["galet", "lavande"]);
  assert.deepEqual(parcelsOf("cent", before, ["lavande"], all).map((s) => s.id), ["galet"]);
  assert.deepEqual(parcelsOf("defi", before, [], all), []);
  // Earned once, it stays.
  assert.deepEqual(parcelsOf("cent", state({}, ["lavande"])).map((s) => s.id), ["lavande"]);
});

test("Le prochain cadeau dit ce qu’il reste à faire", () => {
  const next = nextGift("defi", state({ defi: 2, situations: 1 }));
  assert.equal(next.one.id, "menthe");
  assert.equal(next.left, "Encore 1 défi à jouer");
  assert.equal(nextGift("defi", state({ defi: 9, situations: 5 })).left, "Marque dans 2 autres situations");
});
