import * as T from "three";
import { partners, placements } from "./sponsors.mjs";
import { federation } from "./federation.mjs";
import { backOf, crests } from "./flocage.mjs";
import { backCloth } from "./garde-robe.mjs";
const slots = Object.keys(placements),
  images = new Map();
function imageOf(brand) {
  if (!images.has(brand)) {
    const img = new Image();
    img.src = brand.src;
    images.set(brand, img);
  }
  return images.get(brand);
}
export function readyPrint(look) {
  return Promise.all(
    slots.map((slot) => {
      const id = look?.[slot];
      if (Object.hasOwn(partners, id))
        return imageOf(partners[id])
          .decode()
          .catch(() => {});
    }),
  );
}
const lettering = '"Lilita One", sans-serif',
  // Of the picture: four rows, then a square for the back, `span` metres wide.
  side = 512;
export const span = 0.3;
// A badge of lib/flocage.mjs, `size` high around x, y.
function crest(c, id, x, y, size) {
  if (id === "federation") return federation(c, x, y, size);
  c.save();
  c.translate(x, y);
  c.scale(size / 100, size / 100);
  c.lineCap = c.lineJoin = "round";
  for (const [d, fill, line, wide] of crests[id]) {
    const path = new Path2D(d);
    if (fill) (c.fillStyle = fill), c.fill(path);
    if (line) (c.strokeStyle = line), (c.lineWidth = wide), c.stroke(path);
  }
  c.restore();
}
// Three rows for partners, one for the badge on the heart, then what is on the back (`backOf`, lib/flocage.mjs), with its partner.
export function sponsorPrint() {
  let previous, last, named, canvas, map;
  return {
    // `own`: the garment has its federation patch already (lib/peinture-habit.js). `champion`: the name of one.
    apply(look, uniforms, own = false, champion = "") {
      if (look === previous && uniforms === last && champion === named) return;
      previous = look;
      last = uniforms;
      named = champion;
      const badge = crests[look?.ecusson] || look?.ecusson === "federation" ? look.ecusson : !own && ["mistral", "archipel", "minuit"].includes(look?.haut) ? "federation" : "";
      const brands = slots.map((k) => (Object.hasOwn(partners, look?.[k]) ? partners[look[k]] : null)),
        lines = backOf(look, champion),
        cloth = lines && backCloth(look.haut);
      uniforms.floque.value = lines ? cloth.top - span / 2 : 0;
      uniforms.badges.value = badge ? 2 : lines || brands.some(Boolean) ? 1 : 0;
      if (!uniforms.badges.value) return;
      if (!canvas) {
        canvas = document.createElement("canvas");
        canvas.width = side;
        canvas.height = 2 * side;
        map = new T.CanvasTexture(canvas);
        map.colorSpace = T.SRGBColorSpace;
        map.flipY = false;
        map.anisotropy = 4;
      }
      uniforms.sponsorMap.value = map;
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, side, 2 * side);
      if (badge) crest(ctx, badge, 256, 448, 124);
      const place = (brand, x, y, wide, high) => {
        const image = imageOf(brand);
        function paint() {
          if (previous !== look || named !== champion || !image.naturalWidth) return;
          const scale = Math.min(wide / image.width, high / image.height);
          const w = image.width * scale,
            h = image.height * scale;
          ctx.fillStyle = brand.paper;
          ctx.beginPath();
          ctx.roundRect(x - 9 - w / 2, y - h / 2 - 6, w + 18, h + 12, 12);
          ctx.fill();
          ctx.drawImage(image, x - w / 2, y - h / 2, w, h);
          map.needsUpdate = true;
        }
        if (image.complete) paint();
        else image.addEventListener("load", paint, { once: true });
      };
      brands.forEach((brand, i) => brand && !(lines && slots[i] === "dossard") && place(brand, 256, 64 + 128 * i, 480, 102));
      if (lines) {
        const back = brands[slots.indexOf("dossard")],
          k = side / span,
          gap = 0.013,
          tall = lines.reduce((sum, [, high]) => sum + high + gap, 0) + (back ? 0.05 : -gap),
          patch = cloth.top - tall - 0.02 < cloth.band;
        const write = () => {
          if (previous !== look || named !== champion) return;
          ctx.clearRect(0, side, side, side);
          if (patch) {
            const w = 0.262 * k;
            ctx.fillStyle = cloth.patch;
            ctx.beginPath();
            ctx.roundRect(256 - w / 2, side + 2, w, Math.min(side - 4, (tall + 0.026) * k), 20);
            ctx.fill();
          }
          ctx.fillStyle = cloth.ink;
          ctx.textAlign = "center";
          ctx.textBaseline = "alphabetic";
          let y = side + (patch ? 0.015 : 0.012) * k;
          for (const [words, high, wide] of lines) {
            ctx.font = `100px ${lettering}`;
            const box = ctx.measureText(words),
              // Capitals stand 70 high out of 100. A long name is made narrower first, then smaller.
              up = (high * k) / 70,
              across = Math.min(up, (wide * k) / box.width),
              tallness = Math.min(up, across * 1.7);
            ctx.save();
            ctx.translate(256, y + (high * k + 70 * tallness) / 2);
            ctx.scale(across, tallness);
            ctx.fillText(words, 0, 0);
            ctx.restore();
            y += (high + gap) * k;
          }
          if (back) place(back, 256, y + 0.024 * k, 0.225 * k, 0.041 * k);
          map.needsUpdate = true;
        };
        write();
        const words = lines.map(([one]) => one).join("");
        if (!document.fonts.check(`100px ${lettering}`, words)) document.fonts.load(`100px ${lettering}`, words).then(write, () => {});
      }
      map.needsUpdate = true;
    },
    dispose() {
      previous = null;
      map?.dispose();
    },
  };
}
