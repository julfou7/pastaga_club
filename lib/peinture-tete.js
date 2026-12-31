// Paints a model of lib/garde-robe-tete.mjs on the picture of its hat, in the browser: nothing to download for one more model.
// `patron`: where each strip of the picture is, from art/lanceur/pieces.py: [left, top, right, bottom] from 0 to 1, then how wide and
// high it is in metres. « tour » goes round the head, the front in its middle half, larger: its seventh number is how wide it is.
import { drawBrand } from "./marques-habits.mjs";
import { federation } from "./federation.mjs";
import * as prints from "./motifs.mjs";
import { flowers, sheet } from "./peinture-habit.js";

// The seams and the shadows alone, without what tells the game to dye the cloth.
export function shadeHat(image) {
  const canvas = sheet(image.width);
  canvas.height = image.height;
  const c = canvas.getContext("2d", { willReadFrequently: true });
  c.drawImage(image, 0, 0);
  const picture = c.getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 3; i < picture.data.length; i += 4) picture.data[i] = 255;
  c.putImageData(picture, 0, 0);
  return canvas;
}
// `choix`: the colour the player picked. `mirror`: for someone drawn the other way round, whose words must still be read.
export function paintHat({ model, patron, shade, choix, mirror = false }) {
  const canvas = sheet(shade.width);
  canvas.height = shade.height;
  const c = canvas.getContext("2d"),
    [W, H] = [canvas.width, canvas.height],
    ink = (colour) => (colour === "choix" ? choix : colour),
    // `draw` in metres, up from the bottom of the strip, across from its middle.
    strip = (name, draw) => {
      const at = patron[name];
      if (!at) return;
      const [x0, y0, x1, y1, wide, high, front] = at,
        parts = front ? [[0, 0.25, -wide / 2, -front / 2], [0.25, 0.75, -front / 2, front / 2], [0.75, 1, front / 2, wide / 2]] : [[0, 1, -wide / 2, wide / 2]];
      for (const [from, to, a, b] of parts) {
        const [left, right] = [from, to].map((t) => (x0 + (x1 - x0) * t) * W),
          k = (right - left) / (b - a);
        c.save();
        c.beginPath();
        c.rect(left, y0 * H, right - left, (y1 - y0) * H);
        c.clip();
        c.setTransform(k, 0, 0, (-(y1 - y0) * H) / high, left - a * k, y1 * H);
        draw({ wide, high, front: front ?? wide });
        c.restore();
      }
    },
    fill = (name, colour, from = 0, to = 9) => strip(name, ({ wide }) => {
      c.fillStyle = ink(colour);
      c.fillRect(-wide, from, 2 * wide, to - from);
    }),
    stamp = (name, z, draw) => strip(name, () => {
      c.translate(0, z);
      c.scale(mirror ? -1 : 1, -1);
      draw();
    });
  const layers = {
    bande: ({ bande, teinte }) => fill(bande, teinte),
    // Six panels, one of them in front. `cotes`: the third colour only on both sides.
    pans({ teintes, cotes }) {
      strip("tour", ({ wide, high }) => {
        const pan = wide / 6;
        for (let i = -3; i <= 3; i++) {
          c.fillStyle = cotes ? teintes[Math.abs(i) === 1 ? 2 : 0] : teintes[(i + 6) % teintes.length];
          c.fillRect((i - 0.5) * pan, 0, pan, high);
        }
      });
    },
    // The front of a cap with a net.
    facade({ teinte }) {
      strip("tour", ({ wide, high }) => {
        c.fillStyle = teinte;
        c.fillRect(-wide / 6 - 0.005, 0, wide / 3 + 0.01, high);
      });
    },
    // The edge of the visor, which is at the bottom of its strip.
    bord: ({ teinte, large }) => fill("visiere", teinte, 0, large),
    lisere: ({ bande, teinte, large }) => fill(bande, teinte, 0, large),
    ruban({ teinte, haut, liseres = [] }) {
      fill("tour", teinte, 0, haut);
      liseres.forEach((colour, i) => fill("tour", colour, haut * (0.3 + 0.25 * i), haut * (0.42 + 0.25 * i)));
    },
    raies: ({ teintes, bas, large }) => teintes.forEach((colour, i) => fill("tour", colour, bas + i * large, bas + (i + 1) * large)),
    logo({ bande = "tour", marque, z, large, teinte }) {
      stamp(bande, z, () => drawBrand(c, marque, large, teinte && ink(teinte)));
    },
    ecusson({ bande = "tour", z, large }) {
      stamp(bande, z, () => federation(c, 0, 0, large));
    },
    // A print of lib/motifs.mjs, everywhere or on one strip only.
    imprime({ motif, bandes = ["tour", "bord", "dessus", "visiere"], ...how }) {
      for (const name of bandes) strip(name, ({ wide, high }) => prints[motif](c, how, -wide / 2, 0, wide, high));
    },
    fleurs(how) {
      for (const name of ["tour", "bord", "dessus"]) strip(name, ({ wide, high }) => flowers(c, how, -wide / 2, 0, wide, high));
    },
    pagne({ teintes }) {
      strip("tour", ({ wide, high }) => {
        const pas = wide / 16,
          diamond = (x, k) => {
            c.beginPath();
            c.moveTo(x - 0.29 * pas * k, high / 2);
            c.lineTo(x, high / 2 + 0.35 * high * k);
            c.lineTo(x + 0.29 * pas * k, high / 2);
            c.lineTo(x, high / 2 - 0.35 * high * k);
            c.closePath();
          };
        for (let i = -8; i <= 8; i++) {
          c.fillStyle = c.strokeStyle = teintes[0];
          c.lineWidth = 0.0022;
          diamond(i * pas, 0.85);
          c.stroke();
          diamond(i * pas, 0.28);
          c.fill();
          c.fillStyle = teintes[1];
          for (const s of [-1, 1]) {
            c.beginPath();
            c.arc((i + 0.5) * pas, high / 2 + s * 0.3 * high, 0.0032, 0, 7);
            c.fill();
          }
        }
        c.fillStyle = teintes[1];
        for (const t of [0.045, 0.955]) c.fillRect(-wide, high * t - 0.0008, 2 * wide, 0.0016);
      });
    },
    carreaux({ teintes, pas }) {
      strip("dessus", ({ wide, high }) => {
        for (let t = -wide / 2; t < wide / 2; t += pas) {
          c.globalAlpha = 0.5;
          c.fillStyle = teintes[0];
          c.fillRect(t, 0, pas * 0.16, high);
          c.fillRect(-wide / 2, t + wide / 2, wide, pas * 0.16);
          c.globalAlpha = 0.75;
          c.fillStyle = teintes[1];
          c.fillRect(t + pas * 0.55, 0, pas * 0.04, high);
          c.fillRect(-wide / 2, t + wide / 2 + pas * 0.55, wide, pas * 0.04);
        }
        c.globalAlpha = 1;
      });
    },
    // Drops and dots in rings, and a border.
    cachemire({ teintes }) {
      strip("dessus", ({ high }) => {
        c.translate(0, high / 2);
        const drop = (r, colour, inside) => {
          c.fillStyle = colour;
          c.beginPath();
          c.moveTo(-r * 0.2, r * 1.5);
          c.bezierCurveTo(r * 1.5, r * 0.9, r * 1.3, -r, 0, -r);
          c.bezierCurveTo(-r * 1.3, -r, -r * 1.1, r * 0.5, -r * 0.1, r * 0.55);
          c.bezierCurveTo(r * 0.4, r * 0.7, r * 0.3, r * 1.1, -r * 0.2, r * 1.5);
          c.fill();
          if (inside) {
            c.save();
            c.translate(0, -r * 0.22);
            c.scale(0.55, 0.55);
            drop(r, inside);
            c.restore();
          }
        };
        const dot = (x, y, r, colour) => {
          c.fillStyle = colour;
          c.beginPath();
          c.arc(x, y, r, 0, 7);
          c.fill();
        };
        dot(0, 0, 0.008, teintes[0]);
        dot(0, 0, 0.005, teintes[1]);
        for (const [radius, many, size] of [[0.027, 6, 0.0062], [0.060, 11, 0.0080], [0.096, 17, 0.0084], [0.132, 24, 0.0084], [0.166, 30, 0.0078]])
          for (let i = 0; i < many; i++) {
            c.save();
            c.rotate((i / many) * 2 * Math.PI + radius * 40);
            c.save();
            c.translate(radius, 0);
            c.rotate(i % 2 ? -1.2 : 1.9);
            drop(size, teintes[0], teintes[1]);
            c.restore();
            c.rotate(Math.PI / many);
            dot(radius + 0.004, 0, 0.0020, teintes[0]);
            dot(radius + 0.017, 0, 0.0014, teintes[0]);
            c.restore();
          }
      });
    },
  };
  c.fillStyle = ink(model.fond);
  c.fillRect(0, 0, W, H);
  for (const [name, how] of model.couches) layers[name](how);
  c.globalCompositeOperation = "multiply";
  c.drawImage(shade, 0, 0);
  return canvas;
}
