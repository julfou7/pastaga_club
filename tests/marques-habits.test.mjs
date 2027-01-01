import test from "node:test";
import assert from "node:assert/strict";
import { brands, drawBrand } from "../lib/marques-habits.mjs";

test("Les logos des habits se dessinent, y compris les rayons de Club Pétard", (t) => {
  // Run the drawing commands without a browser. Count the paths sent to the canvas.
  let paths = 0;
  const ctx = new Proxy({
    stroke() { paths++; },
    fill() { paths++; },
    measureText() { return { width: 100 }; },
  }, { get: (obj, key) => obj[key] ?? (() => {}) });
  const { Path2D, OffscreenCanvas } = globalThis;
  t.after(() => {
    if (Path2D) globalThis.Path2D = Path2D;
    else delete globalThis.Path2D;
    if (OffscreenCanvas) globalThis.OffscreenCanvas = OffscreenCanvas;
    else delete globalThis.OffscreenCanvas;
  });
  globalThis.Path2D = class { arc() {} };
  globalThis.OffscreenCanvas = class { getContext() { return ctx; } };
  for (const id of Object.keys(brands)) {
    paths = 0;
    drawBrand(ctx, id, 150, "#fff");
    assert.ok(paths > 0, id);
  }
});
