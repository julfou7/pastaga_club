import test from "node:test";
import assert from "node:assert/strict";
import { askedBy, nextPicture, onTrial, prepareScreen } from "../lib/screen.js";

test("l'affichage à la fréquence de l'écran ne s'active que par l'adresse d'essai", () => {
  assert.equal(askedBy("?ecran=vite"), "vite");
  assert.equal(askedBy("?salon=ABCD"), null);
  assert.equal(onTrial(), false);
});

test("sans travailleur, le jeu garde le rythme habituel de la page", async () => {
  await prepareScreen(true); // no OffscreenCanvas here
  globalThis.requestAnimationFrame = (call) => (call(5), 12);
  let seen;
  assert.equal(nextPicture((time) => (seen = time)), 12);
  assert.equal(seen, 5);
});
