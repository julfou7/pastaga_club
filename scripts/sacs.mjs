// Draws the pictures of the bags in the menu (public/sacs) from their models. Run it after changing lib/bag-models.js:
// node scripts/sacs.mjs [folder for larger pictures, seen from several sides]
// It needs Playwright and Chromium, which are not dependencies of the game.
import { createRequire } from "node:module";
import { build } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { bags } from "../lib/bags.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const root = new URL("..", import.meta.url).pathname,
  large = process.argv[2];
const { outputFiles } = await build({
  bundle: true, write: false, format: "iife", logLevel: "error",
  stdin: {
    resolveDir: root,
    contents: `
      import * as T from "three";
      import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
      import { bagModel } from "./lib/bag-models.js";
      const engine = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
      engine.shadowMap.enabled = true;
      const scene = new T.Scene(), cam = new T.PerspectiveCamera(20, 2, 0.05, 10), sun = new T.DirectionalLight("#fff4e0", 1.75);
      scene.environment = new T.PMREMGenerator(engine).fromScene(new RoomEnvironment()).texture;
      scene.environmentIntensity = 0.55;
      sun.position.set(-0.5, 1.1, 0.8);
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.radius = 5;
      sun.shadow.normalBias = 0.002;
      Object.assign(sun.shadow.camera, { left: -0.25, right: 0.25, top: 0.25, bottom: -0.25, near: 0.2, far: 3 });
      const floor = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShadowMaterial({ opacity: 0.3 }));
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      scene.add(sun, floor);
      let bag;
      // turn: round itself. rise: height of the eye, both in radians.
      window.shoot = (id, w, h, turn, rise, far, quality) => {
        if (bag) scene.remove(bag);
        bag = bagModel(id, { px: 1600 });
        bag.traverse((o) => (o.castShadow = o.receiveShadow = o.isMesh));
        bag.rotation.y = turn;
        scene.add(bag);
        engine.setSize(2 * w, 2 * h, false);
        cam.aspect = w / h;
        cam.updateProjectionMatrix();
        cam.position.set(0, 0.055 + far * Math.sin(rise), far * Math.cos(rise));
        cam.lookAt(0, 0.055, 0);
        engine.render(scene, cam);
        const small = document.createElement("canvas");
        small.width = w;
        small.height = h;
        const c = small.getContext("2d");
        c.imageSmoothingQuality = "high";
        c.drawImage(engine.domElement, 0, 0, w, h);
        return small.toDataURL("image/webp", quality);
      };`,
  },
});
const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] }),
  page = await browser.newPage();
page.on("pageerror", (e) => console.error(e));
const font = readFileSync(join(root, "node_modules/@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff2"), "base64");
await page.setContent(`<style>@font-face{font-family:"Lilita One";src:url(data:font/woff2;base64,${font})}</style>`);
await page.evaluate(() => document.fonts.load('28px "Lilita One"'));
await page.addScriptTag({ content: outputFiles[0].text });
const shoot = async (file, ...how) =>
  writeFileSync(file, Buffer.from((await page.evaluate((a) => window.shoot(...a), how)).split(",")[1], "base64"));
for (const id of Object.keys(bags)) {
  await shoot(join(root, "public/sacs", id + ".webp"), id, 520, 260, 0.12, 0.42, 0.56 * 0.92, 0.86);
  if (large) for (const [name, turn, rise] of [["face", 0, 0.35], ["cote", 0.9, 0.4], ["dos", Math.PI + 0.3, 0.45], ["dessus", 0.2, 1.1]])
    await shoot(join(large, `${id}-${name}.webp`), id, 700, 420, turn, rise, 0.62, 0.92);
}
await browser.close();
