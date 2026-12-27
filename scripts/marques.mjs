// Saves the logos of the invented brands as images without a background (docs/marques), for the 3D and for the docs.
// Run it after changing lib/obtus.mjs, lib/epique.mjs or lib/brands.mjs: node scripts/marques.mjs
// It needs Playwright and Chromium, which are not dependencies of the game.
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";

const { chromium } = createRequire(import.meta.url)("playwright");
const out = new URL("../docs/marques/", import.meta.url).pathname,
  bundle = join(mkdtempSync(join(tmpdir(), "marques-")), "logos.js");
execFileSync("node_modules/.bin/esbuild", ["--bundle", "--format=iife", "--global-name=Logos", "--outfile=" + bundle, "--log-level=error"], {
  input: 'export * from "./lib/brands.mjs"; export * from "./lib/obtus.mjs"; export * from "./lib/epique.mjs";',
});
const browser = await chromium.launch();
const page = await browser.newPage();
await page.addScriptTag({ path: bundle });
const images = await page.evaluate(() => {
  const L = window.Logos,
    obtus = (c) => {
      c.fillStyle = L.yellow;
      c.fill(new Path2D(L.logo.path), "evenodd");
    },
    // The plate of L'ÉPIQUE is drawn around its middle and leans past its own width.
    epique = (c) => {
      c.translate(400, 110);
      L.drawEpique(c, 0, 0, 100);
    },
    // Its letters rise above the top of its box.
    pastag = (c) => {
      c.translate(14, 58);
      L.drawPastagTv(c);
    };
  return Object.entries({
    obtus: [obtus, L.logo],
    epique: [epique, { width: 800, height: 220 }],
    decathlong: [L.drawDecathlong, L.decathlong],
    cochonnou: [L.drawCochonnou, L.cochonnou],
    oranginette: [L.drawOranginette, L.oranginette],
    "oranginette-bouteille": [L.drawOranginetteFull, L.oranginetteFull],
    ricarreau: [L.drawRicarreauTall, L.ricarreauTall],
    "ricarreau-large": [L.drawRicarreau, L.ricarreau],
    "ricarreau-plaque": [L.drawPlate, L.plate],
    "pastag-tv": [pastag, { width: 1160, height: 290 }],
  }).map(([name, [draw, { width, height }]]) => {
    const canvas = document.createElement("canvas"),
      k = 1000 / width,
      edge = 20;
    canvas.width = 1000 + 2 * edge;
    canvas.height = Math.round(height * k) + 2 * edge;
    const c = canvas.getContext("2d");
    c.translate(edge, edge);
    c.scale(k, k);
    draw(c);
    return [name, canvas.toDataURL("image/png")];
  });
});
for (const [name, url] of images) writeFileSync(join(out, name + ".png"), Buffer.from(url.split(",")[1], "base64"));
await browser.close();
