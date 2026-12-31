// Saves the logos of the invented brands as images (docs/marques), for the 3D and for the docs. Each one twice: without a
// background, `name.png`, and on its own background, `name-fond.png`. Julian's rule for every logo, 31 December 2026.
// Run it after changing lib/obtus.mjs, lib/epique.mjs, lib/brands.mjs or lib/marques-habits.mjs: node scripts/marques.mjs
// It needs Playwright and Chromium, which are not dependencies of the game.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";

const { chromium } = createRequire(import.meta.url)("playwright");
const out = new URL("../docs/marques/", import.meta.url).pathname,
  bundle = join(mkdtempSync(join(tmpdir(), "marques-")), "logos.js");
execFileSync("node_modules/.bin/esbuild", ["--bundle", "--format=iife", "--global-name=Logos", "--outfile=" + bundle, "--log-level=error"], {
  input: 'export * from "./lib/brands.mjs"; export * from "./lib/obtus.mjs"; export * from "./lib/epique.mjs"; export { drawBrand } from "./lib/marques-habits.mjs";',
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
    },
    // The brands of the clothes are drawn around their middle, 200 wide.
    cloth = (name, height, ...inks) => [(c) => {
      c.translate(105, height / 2);
      L.drawBrand(c, name, 200, ...inks);
    }, { width: 210, height }];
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
    "ms-pastaga": cloth("ms-pastaga", 140, "#14264a"),
    "ms-pastaga-rond": cloth("ms-pastaga-rond", 204, "#f6f5f1"),
    elderape: cloth("elderape", 130, "#111111"),
    shiltonton: cloth("shiltonton", 90, "#1c2436"),
    "shiltonton-brode": cloth("shiltonton-brode", 130, "#6480b8"),
    "shiltonton-trophee": cloth("shiltonton-trophee", 190, "#f6f5f1"),
    "shiltonton-dos": cloth("shiltonton-dos", 150, "#f6f5f1"),
    "club-petard": cloth("club-petard", 200, "#14264a", "#fff"),
    "club-petard-port": cloth("club-petard-port", 204, "#1d3350"),
    "au-fer": cloth("au-fer", 130, "#f6f5f1"),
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
const bytes = (url) => Buffer.from(url.split(",")[1], "base64");
for (const [name, url] of images) writeFileSync(join(out, name + ".png"), bytes(url));
// The colour each one stands on. The last four come from art/candou/panneaux.
const grounds = {
  obtus: "#1d1d1b", epique: "#ffffff", decathlong: "#ffffff", cochonnou: "#ffffff", oranginette: "#f7c325", "oranginette-bouteille": "#f7c325",
  ricarreau: "#ffffff", "ricarreau-large": "#ffffff", "ricarreau-plaque": "#ffffff", "pastag-tv": "#17223c",
  "ms-pastaga": "#ffffff", "ms-pastaga-rond": "#1c2436", elderape: "#ffffff", shiltonton: "#ffffff", "shiltonton-brode": "#a9c3e6",
  "shiltonton-trophee": "#1b1d33", "shiltonton-dos": "#1b1d33", "club-petard": "#ffffff", "club-petard-port": "#ffffff", "au-fer": "#3c4654",
  carreausserie: "#ffffff", "saint-pastaga": "#fff9ec", tchatche: "#ffffff", vinoboulie: "#1b1a1d",
};
const full = await page.evaluate(
  (all) =>
    Promise.all(
      all.map(async ([name, url, ground]) => {
        const image = new Image();
        image.src = url;
        await image.decode();
        const edge = 60,
          canvas = Object.assign(document.createElement("canvas"), { width: image.width + 2 * edge, height: image.height + 2 * edge }),
          c = canvas.getContext("2d");
        c.fillStyle = ground;
        c.fillRect(0, 0, canvas.width, canvas.height);
        c.drawImage(image, edge, edge);
        return [name, canvas.toDataURL("image/png")];
      }),
    ),
  Object.entries(grounds).map(([name, ground]) => [name, "data:image/png;base64," + readFileSync(join(out, name + ".png"), "base64"), ground]),
);
for (const [name, url] of full) writeFileSync(join(out, name + "-fond.png"), bytes(url));
await browser.close();
