import * as T from "three";
import { creux } from "./atelier.mjs";
import { bitmap, clouds, outline, rgb } from "./boules.js";
import { logo } from "./obtus.mjs";
import { kits } from "./physics.mjs";

// Draws a boule of the workshop (lib/atelier.mjs), point by point on the ball, so that nothing is stretched at the
// poles. Four faces are engraved, spread evenly, and the marks of the set sit on the four places between them: however
// a boule comes to rest, one of each can be seen.
const PI = Math.PI,
  tau = 2 * PI;
const step = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const across = Math.sqrt(8) / 3;
const frames = [0, 1, 2, 3].map((i) => {
  const turn = (i * tau) / 3 - 0.35,
    s = i && across,
    n = new T.Vector3(s * Math.cos(turn), s * Math.sin(turn), i ? 1 / 3 : -1),
    right = new T.Vector3(0, 1, 0).cross(n).normalize();
  return [n, right, n.clone().cross(right)];
});
const between = frames.map(([n]) => {
  const m = n.clone().negate(),
    right = new T.Vector3(0, 1, 0).cross(m).normalize();
  return [m, right, m.clone().cross(right)];
});
// The three axes that leave two faces on each side: a groove around one of them never crosses an engraving.
const [A, B, C] = [1, 2, 3].map((i) => frames[0][0].clone().add(frames[i][0]).normalize());

const mix = (a, b, t) => a + (b - a) * t;
// How deep the grooves are at a point, from 0 to 1. Widths are in radians: 1 mm of a real boule is 0.027.
const line = (d, half) => 1 - step(half * 0.62, half * 1.25, d);
const around = (axis) => (x, y, z) => Math.asin(Math.max(-1, Math.min(1, x * axis.x + y * axis.y + z * axis.z)));
const latA = around(A), latB = around(B);
const lonA = (x, y, z) => Math.atan2(x * B.x + y * B.y + z * B.z, x * C.x + y * C.y + z * C.z);
const cuts = {
  lisse: () => 0,
  anneau: (x, y, z) => line(Math.abs(latA(x, y, z)), 0.016),
  double: (x, y, z) => line(Math.abs(Math.abs(latA(x, y, z)) - 0.055), 0.02),
  croix: (x, y, z) => line(Math.min(Math.abs(latA(x, y, z)), Math.abs(latB(x, y, z))), 0.021),
  // Two families of slanting lines, which stay square everywhere.
  quadrillage(x, y, z) {
    const lat = latA(x, y, z), size = 34 / tau;
    if (Math.abs(lat) > 1.36) return 0;
    const v = Math.asinh(Math.tan(lat)), u = lonA(x, y, z), k = Math.cos(lat) / size / Math.SQRT2,
      near = (t) => Math.abs(t - Math.round(t)) * k;
    return Math.max(line(Math.min(near((u + v) * size), near((u - v) * size)), 0.0115), line(Math.abs(Math.abs(lat) - 1.35), 0.014));
  },
  spirale(x, y, z) {
    const t = latA(x, y, z) / 0.115 - lonA(x, y, z) / tau;
    return line(Math.abs(t - Math.round(t)) * 0.115, 0.0145);
  },
  fer: (x, y, z) => line(Math.min(...[0, 0.13, 0.26].map((a) => Math.abs(Math.abs(latA(x, y, z)) - a))), 0.031),
};

const size = 512,
  scale = 320; // pixels of a face for one radius
const font = (px) => `900 ${px}px Arial, sans-serif`;
const alphaOf = (draw) =>
  bitmap(size, size, (c) => {
    c.translate(size / 2, size / 2);
    c.textAlign = "center";
    c.textBaseline = "middle";
    draw(c);
  })
    .getContext("2d")
    .getImageData(0, 0, size, size).data;
const maker = (c, y, wide) => {
  const s = wide / logo.width;
  c.save();
  c.translate(-wide / 2, y - (logo.height * s) / 2);
  c.scale(s, s);
  c.fill(outline(logo.path), "evenodd");
  c.restore();
};
const ring = (c, r, w) => {
  c.lineWidth = w;
  c.beginPath();
  c.arc(0, 0, r, 0, tau);
  c.stroke();
};
// Letters around a circle, read from its middle at the top, or at the bottom with `under`.
function arc(c, text, r, px, under, most = 2.5) {
  c.font = font(px);
  const gap = px * 0.07, wide = [...text].map((l) => c.measureText(l).width + gap), total = wide.reduce((a, b) => a + b, 0) / r,
    k = Math.min(1, most / total);
  let at = (-total * k) / 2;
  [...text].forEach((letter, i) => {
    const half = (wide[i] * k) / r / 2;
    at += half;
    c.save();
    c.rotate(under ? -at : at);
    c.translate(0, under ? r : -r);
    c.scale(k, 1);
    c.fillText(letter, 0, 0);
    c.restore();
    at += half;
  });
}
const straight = (c, text, px, y, most) => {
  c.font = font(px);
  const w = c.measureText(text).width;
  c.save();
  c.translate(0, y);
  if (w > most) c.scale(most / w, 1);
  c.fillText(text, 0, 0);
  c.restore();
};
const stamps = {
  trait: (c) => maker(c, 0, 230),
  filet(c) {
    maker(c, 0, 196);
    ring(c, 158, 9);
    ring(c, 138, 4);
  },
  blason(c) {
    const shield = (k, y = 0) => new Path2D(`M${-128 * k} ${-118 * k + y}Q0 ${-150 * k + y} ${128 * k} ${-118 * k + y}V${10 * k + y}C${128 * k} ${92 * k + y} ${50 * k} ${136 * k + y} 0 ${162 * k + y}C${-50 * k} ${136 * k + y} ${-128 * k} ${92 * k + y} ${-128 * k} ${10 * k + y}Z`);
    c.lineWidth = 11;
    c.stroke(shield(1));
    c.lineWidth = 4;
    c.stroke(shield(0.87));
    maker(c, -38, 176);
    // Three boules and the jack.
    for (const [x, y, r] of [[-38, 50, 21], [38, 50, 21], [0, 98, 21], [0, 56, 9]]) {
      c.beginPath();
      c.arc(x, y, r, 0, tau);
      c.fill();
    }
  },
};
function facesOf({ kit, name, work }) {
  const text = (work.texte ?? name ?? "").toUpperCase(), gram = `${kits[kit].gram} G`, stamp = stamps[work.poincon ?? "trait"];
  const own = {
    initiales: (c) => straight(c, text.slice(0, 3), 150, 6, 280),
    droit(c) {
      straight(c, text.slice(0, 8), 104, 4, 306);
      c.fillRect(-120, 62, 240, 7);
      c.fillRect(-120, -72, 240, 7);
    },
    arc(c) {
      arc(c, text.slice(0, 8), 122, 88, false, 2.9);
      maker(c, 12, 150);
      arc(c, gram, 128, 56, true);
    },
    complet(c) {
      arc(c, text.slice(0, 16), 126, 76, false, 3.6);
      maker(c, 12, 150);
      arc(c, gram, 130, 54, true);
    },
  }[work.nom];
  // A name is engraved twice, so that it is seen from more sides.
  return (own ? [own, stamp, own, stamp] : [stamp, stamp, stamp, stamp]).map(alphaOf);
}
// The number of a boule in its set, from 1 to 3.
const signs = {
  points: (c, n) => { for (let i = 0; i < n; i++) { c.beginPath(); c.arc((i - (n - 1) / 2) * 62, 0, 23, 0, tau); c.fill(); } },
  traits: (c, n) => { for (let i = 0; i < n; i++) c.fillRect((i - (n - 1) / 2) * 50 - 12, -52, 24, 104); },
  losanges: (c, n) => { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 60; c.beginPath(); c.moveTo(x, -40); c.lineTo(x + 27, 0); c.lineTo(x, 40); c.lineTo(x - 27, 0); c.fill(); } },
  romains(c, n) {
    const w = n * 46 + 22;
    for (let i = 0; i < n; i++) c.fillRect((i - (n - 1) / 2) * 46 - 11, -56, 22, 112);
    c.fillRect(-w / 2, -64, w, 16);
    c.fillRect(-w / 2, 48, w, 16);
  },
};
// Alpha of a face at a point of the ball, smoothed between its pixels.
function read(data, fx, fy) {
  const i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, k = 4 * (j * size + i) + 3;
  return ((data[k] * (1 - u) + data[k + 4] * u) * (1 - v) + (data[k + 4 * size] * (1 - u) + data[k + 4 * size + 4] * u) * v) / 255;
}
const clearing = 0.585, // half angle of the smooth disc under an engraving
  patch = 0.29; // and under a mark
const surface = (data, W, colour) => {
  const t = new T.DataTexture(data, W, W / 2);
  if (colour) t.colorSpace = T.SRGBColorSpace;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.wrapS = T.RepeatWrapping;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
};
// Cuts the engravings into the three pictures of a boule: color, relief (with the marks of the first two boules of the
// set in green and blue) and finish (with the mark of the third in red). `cut`: bottom of an engraving. `plate`: disc
// set under it, [color, metalness], where the matter itself could not be read.
export function carve(maps, look, { cut: dark, plate, hollow = dark }) {
  const { work } = look, { width: W, height: H } = maps[0],
    [from, high, gloss] = maps.map((m) => m.getContext("2d").getImageData(0, 0, W, H).data),
    [colour, relief, shine] = maps.map(() => new Uint8Array(4 * W * H)),
    cut = cuts[work.stries ?? "lisse"], faces = facesOf(look), marks = work.repere ? [1, 2, 3].map((n) => alphaOf((c) => signs[work.repere](c, n))) : null,
    ink = creux[work.creux]?.ink, letter = rgb(ink ?? dark), deep = rgb(hollow), disc = plate && rgb(plate[0]), gilt = work.creux === "or",
    bare = !work.stries || work.stries === "lisse", grain = clouds(77), o = new Float64Array(6);
  for (let row = 0; row < H; row++) {
    const down = ((row + 0.5) * PI) / H, y = Math.cos(down), wide = Math.sin(down);
    for (let col = 0; col < W; col++) {
      const turn = ((col + 0.5) * tau) / W, x = -Math.cos(turn) * wide, z = Math.sin(turn) * wide, f = 4 * (row * W + col), k = 4 * ((H - 1 - row) * W + col);
      o[0] = from[f]; o[1] = from[f + 1]; o[2] = from[f + 2]; o[3] = gloss[f + 1] / 255; o[4] = gloss[f + 2] / 255; o[5] = high[f] / 255;
      let near = -1, face = 0, close = -1, side = 0;
      for (let i = 0; i < 4; i++) {
        const n = frames[i][0], d = x * n.x + y * n.y + z * n.z;
        if (d > near) { near = d; face = i; }
        if (-d > close) { close = -d; side = i; }
      }
      const a = Math.acos(Math.min(1, near)), b = Math.acos(Math.min(1, close));
      // A smaller one under a mark.
      const spot = disc && (a < 0.6 ? [a, 0.55] : marks && b < 0.35 ? [b, 0.27] : null);
      if (spot) {
        const [far, edge] = spot, on = 1 - step(edge - 0.005, edge + 0.005, far), rim = line(Math.abs(far - edge), 0.02), g = grain(90 * (x + y) + 200, 9 * y + 60, 9 * z + 60) - 0.5;
        for (let i = 0; i < 3; i++) o[i] = mix(o[i], disc[i] * (1 + 0.1 * g), on) * (1 - 0.7 * rim);
        o[3] = mix(o[3], 0.34 + 0.08 * g, on); o[4] = mix(o[4], plate[1], on); o[5] = mix(o[5], 0.62, on) - 0.3 * rim;
      }
      if (!bare) {
        const smooth = Math.max(1 - step(clearing - 0.012, clearing, a), marks ? 1 - step(patch - 0.012, patch, b) : 0), s = smooth < 1 ? cut(x, y, z) * (1 - smooth) : 0;
        if (s) {
          for (let i = 0; i < 3; i++) o[i] = mix(o[i], deep[i], 0.85 * s);
          o[3] = mix(o[3], 0.75, s); o[4] = mix(o[4], hollow === "#a3a6ab" ? 0.9 : 0.3, s); o[5] -= 0.34 * s;
        }
      }
      if (near > 0.72) {
        const [, r, u] = frames[face], e = read(faces[face], 256 + scale * (x * r.x + y * r.y + z * r.z), 256 - scale * (x * u.x + y * u.y + z * u.z));
        if (e) {
          for (let i = 0; i < 3; i++) o[i] = mix(o[i], letter[i], 0.94 * e);
          o[3] = mix(o[3], gilt ? 0.24 : 0.6, e); o[4] = mix(o[4], gilt ? 1 : 0.2, e); o[5] -= 0.3 * e;
        }
      }
      let m1 = 0, m2 = 0, m3 = 0;
      if (marks && close > 0.86) {
        const [, r, u] = between[side], fx = 256 + scale * (x * r.x + y * r.y + z * r.z), fy = 256 - scale * (x * u.x + y * u.y + z * u.z);
        m1 = read(marks[0], fx, fy); m2 = read(marks[1], fx, fy); m3 = read(marks[2], fx, fy);
      }
      const byte = (v) => Math.max(0, Math.min(255, v));
      colour[k] = byte(o[0]); colour[k + 1] = byte(o[1]); colour[k + 2] = byte(o[2]);
      relief[k] = byte(255 * o[5]); relief[k + 1] = 255 * m1; relief[k + 2] = 255 * m2;
      shine[k] = 255 * m3; shine[k + 1] = byte(255 * o[3]); shine[k + 2] = byte(255 * o[4]);
      colour[k + 3] = relief[k + 3] = shine[k + 3] = 255;
    }
  }
  return [surface(colour, W, true), surface(relief, W), surface(shine, W)];
}
