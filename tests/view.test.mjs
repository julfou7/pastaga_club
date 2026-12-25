import test from "node:test";
import assert from "node:assert/strict";
import { followView } from "../lib/view.mjs";

// A phone whose height the test chooses.
function phone(userAgent, innerHeight) {
  const page = new EventTarget(),
    win = new EventTarget(),
    style = {};
  page.documentElement = { style: { setProperty: (name, value) => (style[name] = value) } };
  return Object.assign(win, { navigator: { userAgent }, innerHeight, document: page, style });
}
const android = "Mozilla/5.0 (Linux; Android 16) Chrome/143.0";

test("la page suit la hauteur réelle de l'écran", () => {
  const win = phone(android, 835),
    stop = followView(win);
  assert.equal(win.style["--view"], "835px");
  win.innerHeight = 891;
  win.document.dispatchEvent(new Event("fullscreenchange"));
  assert.equal(win.style["--view"], "891px");
  stop();
  win.innerHeight = 411;
  win.dispatchEvent(new Event("resize"));
  assert.equal(win.style["--view"], "891px");
});
test("le clavier ne rétrécit pas la page", () => {
  const win = phone(android, 891);
  followView(win);
  win.document.activeElement = { tagName: "INPUT" };
  win.innerHeight = 560;
  win.dispatchEvent(new Event("resize"));
  assert.equal(win.style["--view"], "891px");
});
test("un iPhone garde sa hauteur habituelle", () => {
  const win = phone("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)", 760);
  followView(win);
  assert.equal(win.style["--view"], undefined);
});
