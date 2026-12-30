import test from "node:test";
import assert from "node:assert/strict";
import { appsFor, roomCall, share } from "../lib/share.mjs";

const phone = "Mozilla/5.0 (Linux; Android 16; K) AppleWebKit/537.36 Chrome/143.0.0.0 Mobile Safari/537.36",
  pc = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/143.0.0.0 Safari/537.36";
const message = roomCall("ABC234", false, "https://jeu.test/?salon=ABC234");
const device = ({ userAgent = phone, coarse = true, sheet, clipboard = true }) => {
  const seen = { shared: [], copied: [] };
  const navigator = {
    userAgent,
    clipboard: { writeText: async (t) => (clipboard ? void seen.copied.push(t) : Promise.reject(new Error("refusé"))) },
    ...(sheet && { share: async (m) => (seen.shared.push(m), sheet()) }),
  };
  return { seen, win: { navigator, matchMedia: () => ({ matches: coarse }) } };
};
const refuse = (name) => () => Promise.reject(Object.assign(new Error(name), { name }));

test("un téléphone ouvre son menu de partage avec le code et le lien", async () => {
  // Un stylet peut faire dire au téléphone que son pointeur est fin.
  for (const coarse of [true, false]) {
    const { win, seen } = device({ coarse, sheet: () => {} });
    assert.equal(await share(message, undefined, win), "sent");
    assert.deepEqual(seen, { shared: [message], copied: [] });
  }
  assert.match(message.text, /ABC234/);
  assert.match(roomCall("ABC234", true, "x").text, /tournoi.*ABC234/);
});

test("fermer le menu de partage ne montre rien", async () => {
  for (const name of ["AbortError", "InvalidStateError"]) {
    const { win, seen } = device({ sheet: refuse(name) });
    assert.equal(await share(message, undefined, win), "closed");
    assert.deepEqual(seen.copied, []);
  }
});

test("sans menu de partage, un téléphone propose les applis", async () => {
  assert.equal(await share(message, undefined, device({}).win), "list");
  assert.equal(await share(message, undefined, device({ sheet: refuse("NotAllowedError") }).win), "list");
  const apps = appsFor(message);
  assert.equal(new URL(apps.whatsapp).searchParams.get("text"), message.text + "\n" + message.url);
  assert.ok(apps.sms.includes(encodeURIComponent(message.url)));
  assert.ok(apps.messenger.endsWith(encodeURIComponent(message.url)));
});

test("un ordinateur copie le lien, même s'il sait partager", async () => {
  const { win, seen } = device({ userAgent: pc, coarse: false, sheet: () => {} });
  assert.equal(await share(message, undefined, win), "copied");
  assert.deepEqual(seen, { shared: [], copied: [message.url] });
  assert.equal(await share(message, undefined, device({ userAgent: pc, coarse: false, clipboard: false }).win), "list");
});
