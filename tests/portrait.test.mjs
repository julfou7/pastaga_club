// The picture of the player shown while the 3D gets ready (lib/portrait.mjs).
import assert from "node:assert/strict";
import { test } from "node:test";
import { keepPortrait, keyOf, portraitOf } from "../lib/portrait.mjs";

const storeOf = () => {
  const all = new Map();
  return { getItem: (k) => all.get(k) ?? null, setItem: (k, v) => all.set(k, v) };
};
const look = { base: "homme", haut: "polo", nomdos: "aucun" },
  gear = { set: "plage", ring: "bleu" },
  src = "data:image/jpeg;base64,AAAA";

test("la photo du perso n'est montrée que s'il n'a pas changé", () => {
  const store = storeOf(),
    key = keyOf(look, "Julian", gear);
  assert.equal(portraitOf(key, store), null);
  keepPortrait(key, src, store);
  assert.equal(portraitOf(key, store), src);
  assert.equal(portraitOf(keyOf({ ...look, haut: "archipel" }, "Julian", gear), store), null);
  assert.equal(portraitOf(keyOf(look, "Julian", { ...gear, ring: "rouge" }), store), null);
  // The name only counts for who wears it.
  assert.equal(portraitOf(keyOf(look, "Marcel", gear), store), src);
});
test("une photo abîmée ou un appareil plein ne bloquent rien", () => {
  assert.equal(portraitOf("x", { getItem: () => "{" }), null);
  assert.equal(portraitOf("x", { getItem: () => '{"key":"x","src":"javascript:0"}' }), null);
  assert.doesNotThrow(() => keepPortrait("x", src, { setItem() { throw new Error("full"); } }));
});
