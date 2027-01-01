import test from "node:test";
import assert from "node:assert/strict";
import { fast, heldBack, nextPicture, prepareScreen } from "../lib/screen.js";

const phone = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36",
  strong = { userAgent: phone, deviceMemory: 8, hardwareConcurrency: 8 };

test("seuls Chrome et ses cousins sur Android sont limités à 60 images par seconde", () => {
  assert.ok(heldBack(phone));
  assert.ok(heldBack(phone.replace("Chrome/", "SamsungBrowser/29.0 Chrome/")));
  assert.ok(!heldBack(phone.replace("Android 10; K)", "Android 16; SM-S938B Build/X; wv)")));
  assert.ok(!heldBack("Mozilla/5.0 (Android 16; Mobile; rv:146.0) Gecko/146.0 Firefox/146.0"));
  assert.ok(!heldBack("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1"));
  assert.ok(!heldBack("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/143.0.0.0 Safari/537.36"));
});

test("l'affichage rapide va aux téléphones puissants, et l'adresse a le dernier mot", () => {
  assert.equal(fast(null, strong), true);
  assert.equal(fast("auto", strong), true);
  assert.equal(fast(null, { ...strong, deviceMemory: 4 }), false);
  assert.equal(fast("normal", strong), false);
  assert.equal(fast("vite", { ...strong, deviceMemory: 4 }), true);
});

test("sans travailleur, le jeu garde le rythme habituel de la page", async () => {
  await prepareScreen(true); // no OffscreenCanvas here
  globalThis.requestAnimationFrame = (call) => (call(5), 12);
  let seen;
  assert.equal(nextPicture((time) => (seen = time)), 12);
  assert.equal(seen, 5);
});

test("Sur iPhone, seul le choix explicite de l’écran rapide demande le travailleur", () => {
  const iphone = { ...strong, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1" };
  for (const wish of [null, "auto", "normal"]) assert.equal(fast(wish, iphone), false);
  assert.equal(fast("vite", iphone), true);
});
