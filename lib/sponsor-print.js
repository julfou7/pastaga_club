import * as T from "three";
import { partners, placements } from "./sponsors.mjs";
import { federation } from "./federation.mjs";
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
// Three rows for partners, one for the independent federation patch.
export function sponsorPrint() {
  let previous, last, canvas, map;
  return {
    // `own`: the garment has its federation patch already (lib/peinture-habit.js).
    apply(look, uniforms, own = false) {
      if (look === previous && uniforms === last) return;
      previous = look;
      last = uniforms;
      const elite = !own && ["mistral", "archipel", "minuit"].includes(look?.haut);
      const brands = slots.map((k) => (Object.hasOwn(partners, look?.[k]) ? partners[look[k]] : null));
      uniforms.badges.value = elite ? 2 : brands.some(Boolean) ? 1 : 0;
      if (!uniforms.badges.value) return;
      if (!canvas) {
        canvas = document.createElement("canvas");
        canvas.width = canvas.height = 512;
        map = new T.CanvasTexture(canvas);
        map.colorSpace = T.SRGBColorSpace;
        map.flipY = false;
        map.anisotropy = 4;
      }
      uniforms.sponsorMap.value = map;
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, 512, 512);
      if (elite) federation(ctx, 256, 448, 124);
      brands.forEach((brand, i) => {
        if (!brand) return;
        const image = imageOf(brand);
        function paint() {
          if (previous !== look || !image.naturalWidth) return;
          const scale = Math.min(480 / image.width, 102 / image.height);
          const w = image.width * scale,
            h = image.height * scale,
            y = 64 + 128 * i;
          ctx.fillStyle = brand.paper;
          ctx.beginPath();
          ctx.roundRect(247 - w / 2, y - h / 2 - 6, w + 18, h + 12, 12);
          ctx.fill();
          ctx.drawImage(image, 256 - w / 2, y - h / 2, w, h);
          map.needsUpdate = true;
        }
        if (image.complete) paint();
        else image.addEventListener("load", paint, { once: true });
      });
      map.needsUpdate = true;
    },
    dispose() {
      previous = null;
      map?.dispose();
    },
  };
}
