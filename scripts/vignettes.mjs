// Draws the small pictures of the boules and of the jack (public/boules) with the skins of the game. Run it after
// changing lib/boules.js or a series: node scripts/vignettes.mjs
// Then those of the workshop (public/atelier), which `node scripts/vignettes.mjs atelier` draws alone, and the matters
// whose ids are given: node scripts/vignettes.mjs mat lave
// It needs Playwright and Chromium, which are not dependencies of the game.
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { series } from "../lib/collection.mjs";
import { places } from "../lib/atelier.mjs";
import { facesOf, jackets } from "../lib/jacks.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const only = process.argv.slice(2),
  wants = (id) => !only.length || only.includes(id);
const out = new URL("../public/boules/", import.meta.url).pathname,
  bundle = join(mkdtempSync(join(tmpdir(), "boules-")), "boules.js");
execFileSync("node_modules/.bin/esbuild", [
  "lib/boules.js", "--bundle", "--format=iife", "--global-name=Boules", "--outfile=" + bundle, "--log-level=error",
]);
const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
const page = await browser.newPage();
await page.addScriptTag({ path: bundle });
await page.evaluate(() => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 400;
  window.shelf = window.Boules.createShowcase(canvas, { still: true });
  window.picture = (look, face) => {
    window.shelf.show(look, { face });
    const small = document.createElement("canvas");
    small.width = small.height = 200;
    const c = small.getContext("2d");
    c.imageSmoothingQuality = "high";
    // Without the empty margin around the boule.
    c.drawImage(canvas, 18, 18, 364, 364, 0, 0, 200, 200);
    return small.toDataURL("image/webp", 0.86);
  };
});
for (const set of Object.keys(series).filter(wants))
  for (const kit of [0, 1, 2])
    for (const team of set === "plage" ? [0, 1] : [0]) {
      const url = await page.evaluate((look) => window.picture(look), { set, kit, team });
      writeFileSync(join(out, `${set}-${kit}${team ? "-1" : ""}.webp`), Buffer.from(url.split(",")[1], "base64"));
    }
for (const face of Object.keys(jackets).filter(wants).flatMap(facesOf)) {
  const url = await page.evaluate((look) => window.picture(look), { kit: 3, face });
  writeFileSync(join(out, `${face.key}.webp`), Buffer.from(url.split(",")[1], "base64"));
}
// One engraving at a time, on plain steel, seen from the side where it is.
const seen = { stries: 5, poincon: 1, nom: 0, creux: 0, repere: 4 };
if (wants("atelier"))
  for (const [slot, list] of Object.entries(places))
    for (const id of Object.keys(list)) {
      const work = { ...(slot === "creux" && { nom: "droit" }), [slot]: id === "aucun" ? undefined : id },
        url = await page.evaluate(([look, face]) => window.picture(look, face), [{ set: "inox", kit: 1, no: 2, name: id === "complet" ? "FANETTE BONNET" : "FANETTE", work }, seen[slot]]);
      writeFileSync(join(out, "../atelier", `${slot}-${id}.webp`), Buffer.from(url.split(",")[1], "base64"));
    }
await browser.close();
