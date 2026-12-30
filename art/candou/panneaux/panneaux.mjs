// Draws the signs of the barriers: node art/candou/panneaux/panneaux.mjs FONTS
// FONTS: a folder with Pacifico, Kaushan Script, Racing Sans One, Quicksand and Nunito, from github.com/google/fonts (OFL).
// Needs Playwright. Writes public/candou/panneaux.webp: two columns and five rows of 1024 × 256.
// Also writes the four logos alone in docs/marques, without a background, 1000 points wide.
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");
const here = import.meta.dirname,
  data = (file) => "data:font/ttf;base64," + readFileSync(file).toString("base64"),
  html = readFileSync(resolve(here, "panneaux.html"), "utf8")
    .replace(/FONTS\/([\w-]+\.ttf)/g, (_, name) => data(resolve(process.argv[2], name)))
    .replace("LILITA", data(resolve(here, "../../../node_modules/@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff2")));
const b = await chromium.launch();
async function drawn(scale, css) {
  const p = await b.newPage({ viewport: { width: 2048, height: 1280 }, deviceScaleFactor: scale });
  await p.setContent(html + `<style>${css}</style>`);
  await p.evaluate(() => document.fonts.ready);
  return p;
}
const p = await drawn(1, "");
const webp = await p.evaluate(async (png) => {
  const i = new Image();
  i.src = "data:image/png;base64," + png;
  await i.decode();
  const c = document.createElement("canvas");
  c.width = i.width;
  c.height = i.height;
  c.getContext("2d").drawImage(i, 0, 0);
  return c.toDataURL("image/webp", 0.86).split(",")[1];
}, (await p.screenshot()).toString("base64"));
writeFileSync(resolve(here, "../../../public/candou/panneaux.webp"), Buffer.from(webp, "base64"));

// The logos alone, cut to their edges.
const alone = await drawn(2, "html, body { background: none } .paper { display: none }");
for (const logo of await alone.$$("svg[data-logo]")) {
  const url = await alone.evaluate(async (png) => {
    const i = new Image();
    i.src = "data:image/png;base64," + png;
    await i.decode();
    const c = document.createElement("canvas"),
      d = c.getContext("2d");
    c.width = i.width;
    c.height = i.height;
    d.drawImage(i, 0, 0);
    const dots = d.getImageData(0, 0, c.width, c.height).data;
    let left = c.width, right = 0, top = c.height, foot = 0;
    for (let y = 0; y < c.height; y++)
      for (let x = 0; x < c.width; x++)
        if (dots[4 * (y * c.width + x) + 3] > 8) {
          left = Math.min(left, x);
          right = Math.max(right, x + 1);
          top = Math.min(top, y);
          foot = Math.max(foot, y + 1);
        }
    const o = document.createElement("canvas"),
      k = 1000 / (right - left);
    o.width = 1040;
    o.height = Math.round((foot - top) * k) + 40;
    o.getContext("2d").drawImage(i, left, top, right - left, foot - top, 20, 20, 1000, (foot - top) * k);
    return o.toDataURL("image/png").split(",")[1];
  }, (await logo.screenshot({ omitBackground: true })).toString("base64"));
  writeFileSync(resolve(here, "../../../docs/marques", (await logo.getAttribute("data-logo")) + ".png"), Buffer.from(url, "base64"));
}
await b.close();
