// How the jacks of lib/jacks.mjs are painted, pole to pole: color, relief and finish.
import { bitmap, clouds, ease, outline, rgb } from "./boules.js";
import {
  cochonnou, decathlong, drawCochonnou, drawDecathlong, drawOranginette, drawRicarreauTall, oranginette, ricarreauTall,
} from "./brands.mjs";
import { drawEpique } from "./epique.mjs";
import { words } from "./lettering.mjs";
import { apart, colours, msMark } from "./ms-pastaga.mjs";
import { logo } from "./obtus.mjs";

const PI = Math.PI,
  tau = 2 * PI,
  cream = "#f8edd2",
  night = "#20242b";
const mix = (a, b, t) => {
  const [p, q] = [rgb(a), rgb(b)];
  return "#" + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, "0")).join("");
};
const light = (hex) => rgb(hex).reduce((sum, v, i) => sum + v * [0.3, 0.59, 0.11][i], 0) > 150;
// Printed on the coat, whatever its color.
const inkOn = (base) => (light(base) ? night : cream);

// Without 3D: from its light to its shadow, then its band.
export const flatJack = ({ base, deep, motif }) => [mix(base, "#ffffff", 0.35), base, deep, motif === "bague" ? (light(base) ? night : cream) : mix(base, deep, 0.35)];
export const softJack = ({ base, deep }) => [mix(base, "#ffffff", 0.3), base, deep, mix(deep, "#000000", 0.25), mix(base, "#ffffff", 0.12)];

// A shape centered on 0, `wide` across.
const stamp = (c, { width, height, path }, wide, color) => {
  c.save();
  c.scale(wide / width, wide / width);
  c.translate(-width / 2, -height / 2);
  c.fillStyle = color;
  c.fill(outline(path), "evenodd");
  c.restore();
};
// A logo of lib/brands.mjs, `wide` across, its middle on (x, y).
const brand = (c, draw, { width, height }, wide, x = 0, y = 0) => {
  c.save();
  c.translate(x, y);
  c.scale(wide / width, wide / width);
  c.translate(-width / 2, -height / 2);
  draw(c);
  c.restore();
};
const stroke = (c, path, width, color) => {
  c.lineWidth = width;
  c.lineCap = c.lineJoin = "round";
  c.strokeStyle = color;
  c.stroke(outline(path));
};
const dot = (c, x, y, r, color) => {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.fill();
};
// Drawings of a face, in a square of 200 around 0. The ball shows about 320 of them from side to side.
const faces = {
  logo: (c, base) => stamp(c, logo, 170, inkOn(base)),
  bague: (c, base) => stamp(c, logo, 118, light(base) ? "#ffdf1c" : "#7a1505"),
  // The first owner wrote his name on a piece of tape.
  pourri(c) {
    c.rotate(-0.16);
    c.fillStyle = "#eee3c4";
    c.fillRect(-62, -20, 124, 40);
    c.fillStyle = "#cdbd94";
    for (const x of [-62, 57]) c.fillRect(x, -20, 5, 40);
    stroke(c, "M-44 -10V11M-44 -10C-28 -10 -28 11 -44 11M-10 -10H-22V11H-10M-22 0H-13M-15 -14L-9 -19M4 -10V11M4 -10C20 -10 20 11 4 11M42 -10H30V11H42M30 0H39M37 -14L43 -19", 3.6, "#2a3566");
  },
  // The brands of docs/MARQUES.md, with their own logos.
  decathlong(c) {
    brand(c, drawDecathlong, decathlong, 226, 0, -6);
    c.translate(48, 44);
    c.rotate(0.14);
    c.fillStyle = "#fffdf4";
    c.fillRect(-36, -19, 72, 38);
    c.fillStyle = "#d3202c";
    c.fillRect(-36, -19, 72, 9);
    stroke(c, "M-24 -4C-32 -4 -32 13 -24 13C-16 13 -16 -4 -24 -4ZM-10 13V13.1M8 1A6 6 0 1 1 8 0.9C8 8 5 13 -2 13M26 1A6 6 0 1 1 26 0.9C26 8 23 13 16 13", 3.4, night);
  },
  ricarreau(c, base) {
    // Its sun is yellow: on a yellow jack, it rises on a red disc.
    if (light(base)) dot(c, 0, -26, 40, "#d3202c");
    brand(c, drawRicarreauTall, ricarreauTall, 236, 0, -4);
  },
  cochonnou: (c) => brand(c, drawCochonnou, cochonnou, 218),
  oranginette: (c) => brand(c, drawOranginette, oranginette, 250),
  epique: (c) => drawEpique(c, 0, 0, 35),
  // On its sash, see `covers`.
  ms(c, base) {
    c.scale(0.86, 0.86);
    apart(c, 200, 104, (o) => msMark(o, light(base) ? colours.blanc : colours.marine));
  },
  fanny(c) {
    c.save();
    c.translate(0, -26);
    stamp(c, words.FANNY, 150, "#ffe3f0");
    c.restore();
    c.translate(0, 32);
    stamp(c, words["13-0"], 104, "#ffd21f");
  },
  coq(c) {
    // One line, as cut by a wood turner.
    stroke(c, "M26 -58C12 -56 8 -40 12 -24C4 -10 -14 -8 -26 -20C-22 22 6 40 26 30C48 18 50 -14 40 -36C40 -50 36 -58 26 -58", 7, cream);
    stroke(c, "M-24 -12C-34 -44 -64 -44 -72 -22M-24 0C-44 -24 -70 -16 -74 8M-20 14C-40 -2 -62 10 -62 32", 7, cream);
    stroke(c, "M14 34L10 62L-4 66M10 62L22 67M27 32L30 62L18 66M30 62L42 66", 5.5, cream);
    c.fillStyle = "#ffd21f";
    c.fill(outline("M14 -58C10 -72 20 -76 23 -68C26 -80 36 -78 34 -67C42 -74 48 -64 38 -56Z M42 -36C52 -36 50 -20 43 -22Z"));
    c.fillStyle = cream;
    c.fill(outline("M39 -52L56 -44L39 -40Z"));
    dot(c, 29, -48, 3.6, night);
  },
};
// What covers the whole ball, `W` by `H`.
const covers = {
  bague(c, W, H, { base }) {
    c.fillStyle = light(base) ? night : cream;
    c.fillRect(0, H * 0.43, W, H * 0.14);
  },
  // White on the red one, navy on the yellow one, a thread on each side.
  ms(c, W, H, { base }) {
    const [sash, thread] = light(base) ? [colours.marine, colours.blanc] : [colours.blanc, colours.marine];
    c.fillStyle = sash;
    c.fillRect(0, H * 0.4, W, H * 0.2);
    c.fillStyle = thread;
    for (const y of [0.405, 0.58]) c.fillRect(0, H * y, W, H * 0.015);
  },
  tricolore(c, W, H, { own }) {
    // Twice around, a white face in front. Over the color of the terrain, only a sash.
    const [top, tall] = own ? [0, H] : [H * 0.41, H * 0.18],
      wide = W / 6;
    for (let i = -1; i < 7; i++) {
      c.fillStyle = ["#f7f6f1", "#e3202c", "#1d4fc4"][(i + 3) % 3];
      c.fillRect((i - 0.5) * wide + W / 4, top, wide + 1, tall);
      if (i > 3) c.fillRect((i - 0.5) * wide + W / 4 - W, top, wide + 1, tall);
    }
  },
  // The tablecloth of the sausage, a narrow strip: any wider, the ball looks pink from the circle. None on a yellow one,
  // which it would turn to the orange of the ground.
  cochonnou(c, W, H, { base }) {
    if (light(base)) return;
    const s = W / 48,
      top = H * 0.5 - 2.5 * s;
    c.fillStyle = "#fff6ee";
    c.fillRect(0, top, W, 5 * s);
    c.fillStyle = "#e3202c";
    for (const [alpha, draw] of [
      [0.55, () => {
        for (let i = 0; i < 48; i += 2) c.fillRect(i * s, top, s, 5 * s);
        for (let i = 0; i < 5; i += 2) c.fillRect(0, top + i * s, W, s);
      }],
      [1, () => {
        for (let i = 0; i < 48; i += 2) for (let k = 0; k < 5; k += 2) c.fillRect(i * s, top + k * s, s, s);
      }],
    ]) {
      c.globalAlpha = alpha;
      draw();
    }
    c.globalAlpha = 1;
  },
};
// A ball turned in beech, painted, then played with. Its rings of growth run through the whole ball, so they show as
// long veins on two sides and as circles on the others, under the paint and where it is gone.
export function jackSkin(face, width) {
  const W = width, H = width / 2,
    { motif } = face,
    // The one everyone starts with has lived; those that are won are only a little used.
    wear = motif === "pourri" ? 1 : 0,
    [base, deep, pale, vein, dust, mud, first] = [face.base, face.deep, "#dfb983", "#9c6a3a", "#cdb491", "#4a3524", mix(face.base, "#fff4d2", 0.72)].map(rgb),
    swirl = motif === "marbre" && ["#ff1f8f", "#ff1f8f", "#7a12e0", "#ffd9ec"].map(rgb),
    ringed = motif === "bague",
    noise = clouds(31);
  // Three times around, one right in front, upright.
  const print = bitmap(W, H, (c) => {
    covers[motif]?.(c, W, H, face);
    const drawn = faces[motif];
    if (drawn)
      for (let i = 0; i < 3; i++) {
        c.save();
        c.translate(((0.75 + i / 3) % 1) * W, H / 2);
        c.scale(W / 1000, W / 1000);
        drawn(c, face.base);
        c.restore();
      }
  }).getContext("2d").getImageData(0, 0, W, H).data;
  const images = [0, 1, 2].map(() => new ImageData(W, H)),
    [colour, relief, shine] = images.map((image) => image.data);
  for (let row = 0, at = 0; row < H; row++) {
    const down = ((row + 0.5) * PI) / H,
      up = PI / 2 - down,
      y = Math.cos(down),
      ring = Math.sin(down);
    for (let col = 0; col < W; col++, at += 4) {
      const turn = ((col + 0.5) * tau) / W,
        x = -Math.cos(turn) * ring,
        z = Math.sin(turn) * ring,
        broad = noise(x * 2 + 5, y * 2 + 5, z * 2 + 5),
        mid = noise(x * 5 + 9, y * 5 + 9, z * 5 + 9),
        fine = noise(x * 24, y * 24, z * 24),
        // Along the grain, the fibres are long.
        fibre = noise(x * 60, y * 5, z * 60),
        years = Math.hypot(x - 1.1 + 0.25 * broad, z + 0.35 + 0.1 * mid) * 15 + 0.9 * mid + 0.5 * broad,
        late = ease(0.45, 0.95, years - Math.floor(years)) * (1 - ease(0.95, 1, years - Math.floor(years))),
        grain = 0.55 * late + 0.45 * fibre;
      // Two grooves cut on the lathe beside the band; the paint fills them with dirt.
      const groove = ringed ? 1 - ease(0.012, 0.026, Math.abs(Math.abs(up) - 0.255)) : 0,
        // Where the paint has gone: small chips, and on an old one whole flakes with a dark edge.
        flake = 0.62 * mid + 0.38 * fine + 0.05 * late,
        gone = wear ? 0.67 : 0.775,
        chip = Math.max(ease(gone - 0.01, gone + 0.01, flake), ease(0.925 - 0.05 * wear, 0.95 - 0.05 * wear, noise(x * 13 + 3, y * 13, z * 13))),
        edge = wear * ease(gone - 0.05, gone - 0.005, flake) * (1 - chip),
        // Two rows of teeth.
        bite = wear * teeth(turn, up),
        dirty = 0.1 + 0.3 * ease(0.4, 0.8, broad) * ease(0.3, 0.75, fine) + 0.35 * groove,
        // The tape is stuck over the chips, a print goes with the paint.
        over = print[at + 3] / 255,
        printed = wear ? over : over * (1 - chip);
      for (let i = 0; i < 3; i++) {
        // Under the paint of the old one, its first coat: bare wood would look like the ground.
        const wood = wear ? first[i] - 40 * grain : pale[i] + (vein[i] - pale[i]) * grain * 0.85;
        let coat = base[i];
        if (swirl) {
          const t = 4 * (0.5 + 0.5 * Math.sin(7 * broad + 5 * mid + 2.2 * y)) * 0.999,
            k = Math.floor(t),
            next = ease(0.8, 1, t - k);
          coat = swirl[k][i] + (swirl[(k + 1) % 4][i] - swirl[k][i]) * next;
        }
        const paint = coat + ((swirl ? coat * 0.5 : deep[i]) - coat) * (0.3 * grain + 0.85 * groove + 0.5 * edge);
        let c = paint + (wood - paint) * chip;
        c += (print[at + i] * (1 - 0.1 * grain) - c) * printed;
        c += (mud[i] - c) * bite * 0.8;
        colour[at + i] = c + (dust[i] - c) * dirty * 0.5;
        relief[at + i] = 150 - 9 * grain - 34 * chip * (1 - printed * wear) - 100 * groove + 12 * fine - 10 * printed - 90 * bite;
      }
      shine[at + 1] = 255 * (0.78 + 0.16 * dirty + 0.12 * chip);
      colour[at + 3] = relief[at + 3] = shine[at + 3] = 255;
    }
  }
  return images.map((image) => bitmap(W, H, (c) => c.putImageData(image, 0, 0)));
}
// Marks of a dog, on the right of each face: from 0 to 1 at a longitude and a height, in radians.
function teeth(turn, up) {
  const across = (((turn - 0.75 * tau) % (tau / 3)) + tau / 3 + tau / 6) % (tau / 3) - tau / 6;
  let deep = 0;
  for (let i = 0; i < 4; i++)
    for (const [y, bend] of [[0.62, 0.05], [-0.6, -0.05]]) {
      const x = -0.05 + i * 0.17,
        d = Math.hypot((across - x) * 1.2, (up - y - bend * (i - 1.5) ** 2) * 0.8);
      deep = Math.max(deep, 1 - ease(0.03, 0.065, d));
    }
  return deep;
}
