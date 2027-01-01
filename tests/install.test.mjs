import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  freshSession,
  isInstalled,
  platform,
  sessionLife,
  shouldSuggest,
  wayOut,
} from "../lib/install.mjs";

const day = 24 * 3600000;

test("reconnaît iPhone, iPad, Android et ordinateur", () => {
  const mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)";
  assert.equal(platform({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)" }), "ios");
  assert.equal(platform({ userAgent: mac, platform: "MacIntel", maxTouchPoints: 5 }), "ios");
  assert.equal(platform({ userAgent: mac, platform: "MacIntel", maxTouchPoints: 0 }), "desktop");
  assert.equal(platform({ userAgent: "Mozilla/5.0 (Linux; Android 16; Pixel 9)" }), "android");
  assert.equal(platform({ userAgent: "Mozilla/5.0 (Windows NT 10.0)", maxTouchPoints: 10 }), "desktop");
});

test("reconnaît le jeu installé", () => {
  const win = (mode, standalone) => ({
    navigator: { standalone },
    matchMedia: (q) => ({ matches: q === `(display-mode: ${mode})` }),
  });
  assert.equal(isInstalled(win("browser")), false);
  assert.equal(isInstalled(win("fullscreen")), true);
  assert.equal(isInstalled(win("standalone")), true);
  assert.equal(isInstalled(win("browser", true)), true);
});

test("la suggestion fermée revient après 30 jours, pas avant", () => {
  assert.equal(shouldSuggest(null, null), true);
  assert.equal(shouldSuggest({ at: 0 + day }, null, 30 * day), false);
  assert.equal(shouldSuggest({ at: day }, {}, 30 * day), false);
  assert.equal(shouldSuggest({ at: day }, null, 32 * day), true);
});

test("un jeu installé n'est plus suggéré, sauf si le navigateur le propose de nouveau", () => {
  assert.equal(shouldSuggest({ done: true }, null), false);
  assert.equal(shouldSuggest({ done: true }, {}), true);
});

test("une partie gardée expire comme un salon", () => {
  const game = { code: "ABC123", at: 1000 };
  assert.equal(freshSession(game, 1000 + sessionLife), game);
  assert.equal(freshSession(game, 1001 + sessionLife), null);
  assert.equal(freshSession(null), null);
  assert.ok(freshSession({ code: "ABC123" }), "accepte une session d'avant cette version");
});

test("le manifeste remplit les critères d'installation et ses icônes existent", () => {
  const file = (path) => new URL("../public" + path, import.meta.url);
  const m = JSON.parse(readFileSync(file("/manifest.webmanifest"), "utf8"));
  assert.ok(m.name && m.start_url && m.id);
  assert.equal(m.display, "fullscreen");
  for (const size of [192, 512])
    assert.ok(m.icons.some((i) => i.sizes === `${size}x${size}` && !i.purpose));
  for (const icon of m.icons) {
    const png = readFileSync(file(icon.src));
    assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, icon.sizes);
  }
});

test("le navigateur d'une autre appli laisse sortir vers Safari ou le navigateur", () => {
  const at = "https://jeu.test/?salon=ABC123";
  const messenger = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5) Mobile/15E148 [FBAN/MessengerForiOS;FBAV/500]";
  assert.deepEqual(wayOut(messenger, "ios", at + "#x"), { url: "x-safari-" + at, apart: false });
  assert.equal(wayOut(messenger.replace("MessengerForiOS", "FBIOS"), "ios", at).apart, true);
  assert.equal(wayOut("iPhone Instagram 300", "ios", at), null, "Instagram bloque tout : le menu");
  assert.equal(
    wayOut("Android; wv)", "android", at + "#x").url,
    "intent://jeu.test/?salon=ABC123#Intent;scheme=https;action=android.intent.action.VIEW;end",
  );
  assert.equal(wayOut(messenger, "ios", "http://localhost:5173/"), null);
});
