import test from "node:test";
import assert from "node:assert/strict";
import { isMissing, rescueScript } from "../lib/rescue.mjs";
import { clean, keptDays, mostPerDay, serveBreakdown } from "../lib/breakdowns.mjs";
import { database } from "./helpers.mjs";

// A page as small as the script needs. `memory` lives on from one page to the next, like the storage of a tab.
// `serve`: what the site answers to an address, true when it has it.
function page(memory = {}, { onLine = true, blocked = false, local = {}, serve = () => true } = {}) {
  const heard = {},
    timers = [],
    seen = { reloads: 0, sent: [], went: null, box: null },
    store = (all) => ({
      getItem: (key) => { if (blocked) throw Error("SecurityError"); return all[key] ?? null; },
      setItem: (key, value) => { if (blocked) throw Error("SecurityError"); all[key] = value; },
      removeItem: (key) => delete all[key],
    }),
    button = () => ({ focus() {} });
  let changed;
  const root = { id: "", appendChild: (box) => (seen.box = box) },
    doc = {
      documentElement: root,
      getElementById: () => null,
      createElement: () => {
        const parts = {};
        return { isConnected: true, setAttribute() {}, innerHTML: "", querySelector(what) {
          return this.innerHTML.includes(`class='${what.slice(1)}'`) ? (parts[what] ??= button()) : null;
        } };
      },
    },
    win = {
      sessionStorage: store(memory), localStorage: store(local),
      navigator: { onLine, sendBeacon: (_, body) => seen.sent.push(JSON.parse(body)) },
      location: { href: "https://jeu/?salon=RTN84F", pathname: "/", reload: () => seen.reloads++, replace: (to) => (seen.went = to) },
      setTimeout: (call, ms) => timers.push({ call, ms }),
      clearTimeout: (id) => (timers[id - 1] = null),
      fetch: async (address) => ({
        ok: serve(address), blob: async () => {},
        text: async () => '<script src="/_next/static/chunks/Club-abc.js"></script><link href="/_next/static/css/index.css">',
      }),
      addEventListener: (what, call) => (heard[what] = call),
      MutationObserver: class { constructor(call) { changed = call; } observe() {} },
    };
  new Function("window", "document", rescueScript("abc123"))(win, doc);
  return {
    seen, memory, win,
    rescue: win.pastagaRescue,
    // Lets `ms` go by, by steps of the pause between two looks.
    async wait(ms = 15000) {
      for (let at = 0; at < ms; at += 1500) {
        for (let i = 0; i < 20; i++) await null;
        timers.forEach((one, i) => {
          if (!one || (one.ms -= 1500) > 0) return;
          timers[i] = null;
          one.call();
        });
      }
      for (let i = 0; i < 20; i++) await null;
    },
    fire: (what, event) => heard[what]?.(event),
    blank: () => { root.id = "__next_error__"; changed(); },
    lose: (src) => heard.error({ target: { tagName: "SCRIPT", src } }),
  };
}
const file = "https://jeu/_next/static/chunks/Club-abc.js";

test("Un fichier du jeu qui n’arrive pas recharge la page deux fois au plus, puis l’écran de panne ramène au jeu", async () => {
  const first = page();
  first.lose(file);
  first.lose(file);
  first.blank();
  assert.match(first.seen.box.innerHTML, /Ça recharge/);
  await first.wait();
  assert.equal(first.seen.reloads, 1);
  assert.deepEqual(first.seen.sent.map(({ kind, again, message }) => [kind, again, message]), [["fichier", false, "Fichier absent : Club-abc.js"]]);
  const again = page(first.memory);
  again.lose(file);
  await again.wait();
  assert.equal(again.seen.reloads, 1);
  const second = page(first.memory);
  second.lose(file);
  await second.wait();
  assert.equal(second.seen.reloads, 0);
  assert.match(second.seen.box.innerHTML, /Recharger le jeu/);
  assert.equal(second.seen.sent[0].again, true);
  // Long after, a new breakdown may be cured by itself again.
  const later = page({ "pastaga-secours": Date.now() - 600000 + " 2" });
  later.blank();
  await later.wait();
  assert.equal(later.seen.reloads, 1);
});

test("Pendant une mise en ligne, la page attend que tous les fichiers arrivent, trois fois de suite", async () => {
  // One server out of two has the file, then all of them.
  let asked = 0, ready = false;
  const one = page({}, { serve: (address) => !address.includes("Club") || (asked++, ready) });
  one.lose(file);
  await one.wait(30000);
  assert.equal(one.seen.reloads, 0);
  assert.ok(asked > 10);
  ready = true;
  await one.wait();
  assert.equal(one.seen.reloads, 1);
  // It never comes: the screen, and no reload.
  const lost = page({}, { serve: () => false });
  lost.lose(file);
  await lost.wait(120000);
  assert.equal(lost.seen.reloads, 0);
  assert.match(lost.seen.box.innerHTML, /Recharger le jeu/);
});

test("Une erreur du jeu lui-même ne recharge la page qu’une fois", async () => {
  const first = page();
  first.rescue(new Error("x is null"));
  await first.wait(3000);
  assert.equal(first.seen.reloads, 1);
  const second = page(first.memory);
  second.rescue(new Error("x is null"));
  await second.wait(3000);
  assert.equal(second.seen.reloads, 0);
  assert.match(second.seen.box.innerHTML, /a calé/);
});

test("Sans mémoire de l’onglet, la page ne se recharge jamais seule", async () => {
  const one = page({}, { blocked: true });
  one.lose(file);
  await one.wait();
  assert.equal(one.seen.reloads, 0);
  assert.match(one.seen.box.innerHTML, /Recharger le jeu/);
});

test("Une image, un son ou un fichier abandonné en quittant la page ne sont pas des pannes", () => {
  const one = page();
  one.fire("error", { target: { tagName: "IMG", src: file } });
  one.fire("error", { target: { tagName: "SCRIPT", src: "https://ailleurs/x.js" } });
  one.fire("error", { target: one.win });
  one.fire("beforeunload");
  one.lose(file);
  assert.equal(one.seen.box, null);
});

test("L’écran de panne reprend la partie, ou la met de côté pour revenir à l’accueil", () => {
  const used = () => ({ "pastaga-secours": Date.now() + " 2" }),
    online = page({ ...used(), pastaga: '{"code":"RTN84F"}' });
  online.rescue(new Error("x"));
  assert.match(online.seen.box.innerHTML, /Reprendre la partie/);
  assert.match(online.seen.box.innerHTML, /Retour à l’accueil/);
  online.seen.box.querySelector(".home").onclick();
  assert.equal(online.memory.pastaga, undefined);
  assert.equal(online.seen.went, "/");
  // A game against computers only lives here.
  const local = page({ ...used(), pastaga: '{"local":true}' });
  local.rescue(new Error("x"));
  assert.match(local.seen.box.innerHTML, /Quitter la partie/);
});

test("Sans réseau, le jeu attend son retour au lieu de se recharger dans le vide", async () => {
  const one = page({}, { onLine: false });
  one.lose(file);
  await one.wait();
  assert.equal(one.seen.reloads, 0);
  assert.match(one.seen.box.innerHTML, /plus de réseau/);
  one.fire("online");
  assert.equal(one.seen.reloads, 1);
});

test("Le terrain qui n’arrive pas garde son propre bouton après un rechargement", () => {
  const one = page({ "pastaga-secours": Date.now() + " 2" });
  assert.equal(one.rescue(new Error("x"), { file: true, soft: true }), false);
  assert.equal(one.seen.box, null);
  assert.ok(isMissing(new Error("Failed to fetch dynamically imported module: https://jeu/court.js")));
  assert.ok(!isMissing(new Error("Error creating WebGL context.")));
});

test("Rien ne part chez un enfant, ni pour celui qui refuse les mesures", () => {
  for (const local of [{ "pc-enfant": "true" }, { "pc-mesures": "false" }]) {
    const one = page({}, { local });
    one.lose(file);
    assert.equal(one.seen.sent.length, 0);
  }
  // A child who joined a usual game, or plays on this screen.
  for (const game of [{ code: "RTN84F", child: true }, { local: true, game: { kid: true } }]) {
    const one = page({ pastaga: JSON.stringify(game) });
    one.lose(file);
    assert.match(one.seen.box.innerHTML, /Ça recharge/);
    assert.equal(one.seen.sent.length, 0);
  }
});

test("Le serveur ne garde d’une panne que le jour, la version, le message et l’endroit du code", async () => {
  const db = database(),
    day = 86400000,
    now = 20000 * day + 5,
    post = (body) => serveBreakdown(new Request("http://jeu/api/panne", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) }), db, now),
    rows = async () => (await db.prepare("SELECT * FROM pannes WHERE ?=1").bind(1).all()).results,
    body = {
      version: "abc123", kind: "jeu", again: true, name: "Zoé",
      message: 'Unexpected token, "Julian" is not valid JSON at https://jeu/?salon=RTN84F',
      stack: "Error: Julian\n at a (https://jeu/_next/static/chunks/Club-x.js:1:234)",
    };
  assert.equal((await post(body)).status, 204);
  const [row] = await rows();
  assert.equal(row.day, 20000);
  assert.deepEqual(JSON.parse(row.data), {
    version: "abc123", kind: "jeu", again: true, message: 'Unexpected token, "…" is not valid JSON at …', places: ["Club-x.js:1:234"],
  });
  for (const wrong of ["", "null", { ...body, kind: "autre" }, { ...body, message: 3 }, "x".repeat(6000)]) assert.equal((await post(wrong)).status, 400);
  assert.equal(clean({ ...body, version: "Julian" }).version, "");
  for (let i = 0; i < mostPerDay + 5; i++) await post(body);
  assert.equal((await rows()).length, mostPerDay);
  await serveBreakdown(new Request("http://jeu/", { method: "POST", body: JSON.stringify(body) }), db, now + (keptDays + 1) * day);
  assert.equal((await rows()).length, 1);
});
