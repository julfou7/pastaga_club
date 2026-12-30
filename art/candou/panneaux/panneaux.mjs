// Draws the signs of the barriers: node art/candou/panneaux/panneaux.mjs FONTS
// FONTS: a folder with Pacifico, Kaushan Script, Racing Sans One, Quicksand and Nunito, from github.com/google/fonts (OFL).
// Needs Playwright. Writes public/candou/panneaux.webp: two columns and five rows of 1024 × 256.
import { createRequire } from "node:module";
import { readFileSync, writeFileSync, rmSync } from "node:fs";
import { resolve } from "node:path";
const { chromium } = createRequire("/")("playwright");
const here = import.meta.dirname, page = resolve(here, ".page.html");
writeFileSync(page, readFileSync(resolve(here, "panneaux.html"), "utf8")
  .replaceAll("FONTS", "file://" + resolve(process.argv[2]))
  .replace("LILITA", "file://" + resolve(here, "../../../node_modules/@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff2")));
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 2048, height: 1280 } });
await p.goto("file://" + page);
await p.evaluate(() => document.fonts.ready);
const png = (await p.screenshot()).toString("base64");
const webp = await p.evaluate(async (png) => {
  const i = new Image(); i.src = "data:image/png;base64," + png; await i.decode();
  const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; c.getContext("2d").drawImage(i, 0, 0);
  return c.toDataURL("image/webp", 0.86).split(",")[1];
}, png);
writeFileSync(resolve(here, "../../../public/candou/panneaux.webp"), Buffer.from(webp, "base64"));
rmSync(page);
await b.close();
