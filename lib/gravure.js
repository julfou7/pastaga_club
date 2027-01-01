import * as T from "three";
import { creux } from "./atelier.mjs";
import { bitmap, clouds, outline, rgb, seeded } from "./boules.js";
import { drawEpique, epique } from "./epique.mjs";
import { msPastaga } from "./ms-pastaga.mjs";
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
// Turns a boule so that one of its places faces the camera: 0 and 2 the name, 1 and 3 the stamp, 4 and more a mark.
export const facing = (i) => {
  const [n, right, up] = [...frames, ...between][i];
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(right, up, n)).invert();
};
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
  vagues(x, y, z) {
    const lat = latA(x, y, z) + 0.028 * Math.sin(12 * lonA(x, y, z));
    return line(Math.abs(Math.abs(lat) - 0.045), 0.017);
  },
  // A knitted belt between two grooves.
  chevrons(x, y, z) {
    const lat = Math.abs(latA(x, y, z));
    if (lat > 0.26) return 0;
    const t = (lonA(x, y, z) * 24) / tau + lat * 5;
    return Math.max(lat < 0.19 ? line((Math.abs(t - Math.round(t)) * tau) / 24 / 1.6, 0.0135) : 0, line(Math.abs(lat - 0.215), 0.017));
  },
  meridiens(x, y, z) {
    const t = (lonA(x, y, z) * 12) / tau, lat = latA(x, y, z);
    return line((Math.abs(t - Math.round(t)) * tau * Math.cos(lat)) / 12, 0.0155);
  },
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
// Who made the boule: its own maker if it has one (`house` in lib/collection.mjs), or OBTUS.
let house = null;
const maker = (c, y, wide) => {
  if (house === "ms") {
    c.save();
    c.translate(0, y);
    c.scale(wide / 192, wide / 192);
    msPastaga(c, "#000");
    c.restore();
    return;
  }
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
// The paper's own drawing has a pale plate behind its letters: only they are cut here.
stamps.epique = (c) => {
  c.save();
  c.beginPath();
  c.rotate(-0.12);
  const own = c.fillRect;
  c.fillRect = () => {};
  drawEpique(c, 0, 4, 58 * (300 / (epique.width * 0.58)));
  c.fillRect = own;
  c.fillRect(-140, 66, 262, 8);
  c.fillRect(-122, -66, 262, 8);
  c.restore();
};
stamps.cigale = (c) => {
  const half = () => {
    c.beginPath(); c.moveTo(9, -62); c.bezierCurveTo(90, -30, 116, 70, 74, 138); c.bezierCurveTo(44, 110, 18, 50, 9, -62); c.fill();
    c.save(); c.globalCompositeOperation = "destination-out"; c.lineWidth = 6;
    for (const [a, b] of [[88, 60], [62, 116], [36, 60]]) { c.beginPath(); c.moveTo(14, -46); c.quadraticCurveTo(a * 0.7, 0, a, b); c.stroke(); }
    c.restore();
    c.lineWidth = 9; c.beginPath(); c.moveTo(20, -112); c.quadraticCurveTo(34, -140, 58, -146); c.stroke();
    c.beginPath(); c.arc(36, -98, 15, 0, tau); c.fill();
  };
  half(); c.save(); c.scale(-1, 1); half(); c.restore();
  c.beginPath(); c.ellipse(0, -90, 38, 24, 0, 0, tau); c.fill();
  c.beginPath(); c.moveTo(-26, -62); c.lineTo(26, -62); c.quadraticCurveTo(30, 60, 0, 124); c.quadraticCurveTo(-30, 60, -26, -62); c.fill();
  c.save(); c.globalCompositeOperation = "destination-out"; for (const y of [-30, -4, 22, 48, 72]) c.fillRect(-24, y, 48, 6); c.restore();
};
stamps.soleil = (c) => {
  ring(c, 58, 10);
  c.beginPath(); c.arc(0, 0, 40, 0, tau); c.fill();
  for (let i = 0; i < 16; i++) {
    c.save(); c.rotate((i * tau) / 16); c.beginPath(); c.moveTo(-15, -76); c.quadraticCurveTo(i % 2 ? 0 : 12, -106, 0, i % 2 ? -126 : -160); c.quadraticCurveTo(i % 2 ? 0 : 20, -100, 15, -76); c.fill(); c.restore();
  }
};
stamps.rose = (c) => {
  ring(c, 104, 5);
  ring(c, 92, 3);
  for (const [r, from] of [[108, 0.5], [160, 0]])
    for (let i = 0; i < 4; i++) {
      c.save(); c.rotate(((i + from) * tau) / 4);
      c.globalCompositeOperation = "destination-out"; c.beginPath(); c.moveTo(-32, -26); c.lineTo(0, -r - 6); c.lineTo(32, -26); c.lineTo(0, 0); c.fill();
      c.globalCompositeOperation = "source-over"; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -r); c.lineTo(25, -25); c.fill();
      c.lineWidth = 4; c.beginPath(); c.moveTo(0, -r); c.lineTo(-25, -25); c.lineTo(0, 0); c.stroke(); c.restore();
    }
};
// The stamp, with what the boule remembers written around its foot.
const remembering = (stamp, text) => (c) => {
  c.save(); c.translate(0, -20); c.scale(0.74, 0.74); stamp(c); c.restore();
  arc(c, text.toUpperCase().slice(0, 30), 146, 32, true, 3.7);
};
function facesOf({ kit, name, work, by = {} }) {
  house = by.house;
  const text = (work.texte ?? name ?? "").toUpperCase(), gram = `${kits[kit].gram} G`, plain = stamps[work.poincon ?? "trait"], stamp = work.mention ? remembering(plain, work.mention) : plain;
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
  // Without one, the rival of OBTUS writes its model there.
  const model = by.house && ((c) => { arc(c, by.model, 118, by.model.length < 6 ? 100 : 76, false, 3.4); arc(c, gram, 122, 54, true); ring(c, 34, 8); ring(c, 14, 8); }),
    side = own ?? model;
  return (side ? [side, stamp, side, stamp] : [stamp, stamp, stamp, stamp]).map(alphaOf);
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
// Smaller where the grooves pass close by: they would come out nibbled along its edge.
const tight = { double: 0.525, vagues: 0.515, fer: 0.57 };
const clearing = 0.585, // half angle of the smooth disc under an engraving
  patch = 0.29; // and under a mark
// Seen from afar, a boule covers a few pixels: its fine lines would shimmer and look like gravel. The small sizes of its
// picture are therefore another drawing: the matter alone, and its grooves made wide, pale on a dark boule and dark on a
// pale one. The graphics card goes from one to the other by itself, so nothing is worked out during the game.
const bands = {
  lisse: () => 9,
  anneau: (x, y, z) => Math.abs(latA(x, y, z)) - 0.02,
  double: (x, y, z) => Math.abs(Math.abs(latA(x, y, z)) - 0.2),
  croix: (x, y, z) => Math.min(Math.abs(latA(x, y, z)), Math.abs(latB(x, y, z))),
  quadrillage: (x, y, z) => Math.abs(Math.abs(latA(x, y, z)) - 0.42),
  spirale: (x, y, z) => { const t = latA(x, y, z) / 0.62 - lonA(x, y, z) / tau; return Math.abs(t - Math.round(t)) * 0.62; },
  fer: (x, y, z) => { const l = Math.abs(latA(x, y, z)); return Math.min(l, Math.abs(l - 0.36)); },
  vagues: (x, y, z) => Math.abs(latA(x, y, z) + 0.13 * Math.sin(6 * lonA(x, y, z))),
  chevrons: (x, y, z) => Math.abs(Math.abs(latA(x, y, z)) - 0.13),
  meridiens: (x, y, z) => { const t = (lonA(x, y, z) * 6) / tau; return (Math.abs(t - Math.round(t)) * tau * Math.cos(latA(x, y, z))) / 6; },
};
const half = ({ data, width, height }) => {
  const w = Math.max(1, width >> 1), h = Math.max(1, height >> 1), out = new Uint8Array(4 * w * h), right = width > 1 ? 4 : 0, down = height > 1 ? 4 * width : 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      for (let i = 0, k = 4 * (y * (height > 1 ? 2 : 1) * width + x * (width > 1 ? 2 : 1)); i < 4; i++, k++)
        out[4 * (y * w + x) + i] = (data[k] + data[k + right] + data[k + down] + data[k + right + down] + 2) >> 2;
  return { data: out, width: w, height: h };
};
// `far`: gives the picture at 128 pixels around from the one already made smaller.
function shrunk(t, far) {
  const { data, width, height } = t.image;
  let one = { data, width, height };
  t.mipmaps = [one];
  while (one.width > 1 || one.height > 1) {
    one = half(one);
    if (one.width === 128) one = far(one);
    t.mipmaps.push(one);
  }
  t.generateMipmaps = false;
  return t;
}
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
// How a set that has played wears, after photos of real ones: no crater, but steel hammered into facets, thousands of
// fine scratches and nicks, a color that goes, softened grooves, rust and dust in what is hollow. Always the same for the
// same set. Here, the marks. Red: scratches. Green: nicks.
function wounds(W, { usure = 0, chiffon }, seed) {
  // One draw per kind of mark: a set that wears on keeps those it has.
  let random;
  // In a picture this small, only for the first instant of a game, the finest would not show.
  const H = W / 2, k = W / 2048, small = W <= 256;
  return bitmap(W, H, (c) => {
    c.fillStyle = "#000";
    c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = "lighter";
    c.lineCap = "round";
    const put = (draw) => {
      const v = Math.acos(1 - 2 * (0.01 + 0.98 * random())) / PI, u = random(), turn = random() * tau;
      for (const shift of u < 0.08 ? [0, 1] : u > 0.92 ? [-1, 0] : [0]) {
        c.save(); c.translate((u + shift) * W, v * H); c.scale(k / Math.sin(v * PI), k); c.rotate(turn); draw(); c.restore();
      }
    };
    const stroke = (tone, wide, long, bend) => { c.strokeStyle = tone; c.lineWidth = wide; c.beginPath(); c.moveTo(-long / 2, 0); c.quadraticCurveTo(0, bend, long / 2, 0); c.stroke(); };
    // Stones and other boules: small, sharp, everywhere.
    random = seeded(seed);
    for (let i = 0; i < 3600 * usure; i++) {
      const size = i % 12 === 0 ? 6 + 10 * random() : 1.2 + 2.6 * random() ** 2, seen = !small || i % 12 === 0, tone = `rgb(0 ${130 + 125 * random()} 0)`,
        shape = Array.from({ length: 5 }, (_, n) => [size * (0.4 + 0.9 * random()) * Math.cos((n * tau) / 5), size * (0.2 + 0.5 * random()) * Math.sin((n * tau) / 5)]);
      if (seen) put(() => { c.fillStyle = tone; c.beginPath(); for (const [x, y] of shape) c.lineTo(x, y); c.fill(); });
    }
    // Slides over the gravel.
    random = seeded(seed + 1);
    for (let i = 0; i < 260 * usure; i++) {
      const long = 40 + 190 * random() ** 1.5, bend = 24 * (random() - 0.5), wide = 1.4 + 2.2 * random(), tone = `rgb(${160 + 95 * random()} 0 0)`;
      put(() => stroke(tone, wide, long, bend));
    }
    random = seeded(seed + 2);
    if (!small) for (let i = 0; i < (6000 - 3400 * Number(chiffon ?? 0)) * usure; i++) {
      const long = 8 + 42 * random() ** 2, bend = 8 * (random() - 0.5), tone = `rgb(${60 + 120 * random()} 0 0)`;
      put(() => stroke(tone, 1, long, bend));
    }
  })
    .getContext("2d")
    .getImageData(0, 0, W, H).data;
}
// And the facets: each blow flattens the ball a little, and the light breaks on their edges. For each point: which way the
// flat it is on leans, to the east and to the north, for the shader (`lean` in lib/boules.js).
function hammered(W, many, seed) {
  const H = W / 2, random = seeded(seed), ragged = clouds(seed + 3), deep = new Float32Array(W * H), lean = [new Float32Array(W * H), new Float32Array(W * H)];
  for (let i = 0; i < many; i++) {
    const y = 1 - 2 * random(), turn = tau * random(), ring = Math.sqrt(1 - y * y), x = -Math.cos(turn) * ring, z = Math.sin(turn) * ring,
      a = 0.045 + 0.095 * random() ** 1.8,
      // Never a disc, which would pass for a hole: longer one way, with a ragged edge.
      spin = tau * random(), thin = 0.3 + 1.6 * random(), ax = Math.cos(spin) * Math.sin(turn) - Math.sin(spin) * -Math.cos(turn) * y, ay = Math.sin(spin) * ring, az = Math.cos(spin) * Math.cos(turn) - Math.sin(spin) * Math.sin(turn) * y, edge = Math.cos(a), down = Math.acos(y), top = Math.max(0, Math.floor(((down - a) * H) / PI)), low = Math.min(H - 1, Math.ceil(((down + a) * H) / PI)),
      near = Math.min(Math.sin(Math.max(0, down - a)), Math.sin(Math.min(PI, down + a))), half = down < a || down > PI - a || near < 0.08 ? W / 2 : Math.ceil((Math.asin(Math.min(1, Math.sin(a) / near)) * W) / tau), mid = Math.round((turn * W) / tau);
    for (let row = top; row <= low; row++) {
      const t = ((row + 0.5) * PI) / H, cy = Math.cos(t), wide = Math.sin(t);
      for (let n = -half; n < half; n++) {
        const col = (mid + n + W) % W, g = ((col + 0.5) * tau) / W, flat = -Math.cos(g) * x + Math.sin(g) * z, px = -Math.cos(g) * wide, pz = Math.sin(g) * wide, along = px * ax + cy * ay + pz * az,
          d = flat * wide + cy * y - edge - 0.5 * thin * along * along - 0.42 * a * a * ragged(px * 26 + 40, cy * 26 + 40, pz * 26 + 40);
        if (d > 0) { const k = row * W + col, v = d / a; if (v > deep[k]) { deep[k] = v; const soft = step(0, 0.1 * a, v); lean[0][k] = soft * (Math.sin(g) * x + Math.cos(g) * z); lean[1][k] = soft * (wide * y - cy * flat); } }
      }
    }
  }
  return { deep, lean };
}
// Cuts the engravings into the three pictures of a boule: color, relief (with the marks of the first two boules of the
// set in green and blue) and finish (with the mark of the third in red). `cut`: bottom of an engraving. `plate`: disc
// set under it, [color, metalness], where the matter itself could not be read.
export function carve(maps, look, { cut: dark, lip = "#ffffff", plate, hollow = dark, ages = {} }, calm, factory = false) {
  const { work } = look, { width: W, height: H } = maps[0],
    [from, high, gloss] = maps.map((m) => m.getContext("2d").getImageData(0, 0, W, H).data),
    [colour, relief, shine] = maps.map(() => new Uint8Array(4 * W * H)),
    cut = cuts[work.stries ?? "lisse"], faces = factory ? null : facesOf(look), marks = work.repere ? [1, 2, 3].map((n) => alphaOf((c) => signs[work.repere](c, n))) : null,
    ink = creux[work.creux]?.ink, letter = rgb(ink ?? dark), deep = rgb(hollow), disc = plate && rgb(plate[0]), gilt = work.creux === "or",
    bare = !work.stries || work.stries === "lisse", grain = clouds(77), age = work.usure ?? 0, seed = 1 + [...(look.name ?? "")].reduce((n, l) => n * 31 + l.charCodeAt(0), look.kit) % 1e6,
    // `soft`: how much it flattens. `rust`. `coat`: what shows once the color is gone. `chip`: tone of a nick. `tan`: brown of the hands.
    { soft = 0.5, rust = 0, coat, chip = [205, 203, 198], tan = 0 } = ages,
    hurt = age ? wounds(W, work, seed) : null, facets = age ? hammered(W, 1500 * age * soft, seed + 9) : null, noise = seeded(seed),
    room = tight[work.stries] ?? clearing, clean = Number(work.chiffon ?? 0), dull = (1 - 0.88 * clean) * age, o = new Float64Array(6);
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
      let hollows = 0;
      const a = Math.acos(Math.min(1, near)), b = Math.acos(Math.min(1, close));
      // A smaller one under a mark.
      const spot = disc && !factory && (a < 0.6 ? [a, 0.55] : marks && b < 0.35 ? [b, 0.27] : null);
      if (spot) {
        const [far, edge] = spot, on = 1 - step(edge - 0.005, edge + 0.005, far), rim = line(Math.abs(far - edge), 0.02), g = grain(90 * (x + y) + 200, 9 * y + 60, 9 * z + 60) - 0.5;
        for (let i = 0; i < 3; i++) o[i] = mix(o[i], disc[i] * (1 + 0.1 * g), on) * (1 - 0.7 * rim);
        o[3] = mix(o[3], 0.34 + 0.08 * g, on); o[4] = mix(o[4], plate[1], on); o[5] = mix(o[5], 0.62, on) - 0.3 * rim;
      }
      if (!bare) {
        const smooth = Math.max(1 - step(room - 0.012, room, a), marks ? 1 - step(patch - 0.012, patch, b) : 0), s = smooth < 1 ? cut(x, y, z) * (1 - smooth) * (1 - 0.4 * age) : 0;
        hollows = s;
        if (s) {
          for (let i = 0; i < 3; i++) o[i] = mix(o[i], deep[i], 0.85 * s);
          o[3] = mix(o[3], 0.75, s); o[4] = mix(o[4], hollow === "#a3a6ab" ? 0.9 : 0.3, s); o[5] -= 0.34 * s;
        }
      }
      // Cut by the factory: already in the pictures, lower than the metal around.
      if (factory) hollows = step(0.04, 0.2, 0.5 - o[5]);
      else if (near > 0.72) {
        const [, r, u] = frames[face], e = read(faces[face], 256 + scale * (x * r.x + y * r.y + z * r.z), 256 - scale * (x * u.x + y * u.y + z * u.z));
        if (e) {
          hollows = Math.max(hollows, e);
          for (let i = 0; i < 3; i++) o[i] = mix(o[i], letter[i], 0.94 * e);
          o[3] = mix(o[3], gilt ? 0.24 : 0.6, e); o[4] = mix(o[4], gilt ? 1 : 0.2, e); o[5] -= 0.3 * e;
        }
      }
      if (hurt) {
        const cloud = 0.6 * grain(x * 2.6 + 20, y * 2.6 + 20, z * 2.6 + 20) + 0.4 * grain(x * 9 + 40, y * 9 + 40, z * 9 + 40), fine = grain(x * 46 + 60, y * 46 + 60, z * 46 + 60), dot = grain(x * 120 + 90, y * 120 + 90, z * 120 + 90),
          h = hurt[f] / 255, nick = hurt[f + 1] / 255, dent = facets.deep[f >> 2], metal = o[4] > 0.5, open = 1 - hollows;
        // The color goes where the boule rubs: first the edges and the nicks, then all but the hollows.
        if (coat) {
          const gone = open * step(0.62 - 0.75 * age, 0.95 - 0.55 * age, 0.5 * cloud + 0.3 * fine + 0.2 * dot + 0.25 * nick + 0.6 * dent), thin = open * 0.5 * age;
          for (let i = 0; i < 3; i++) o[i] = mix(mix(o[i], coat[i] * 0.62, thin), coat[i], 0.85 * gone);
          o[3] = mix(o[3], 0.46, gone); o[4] = mix(o[4], 0.85, gone);
        }
        // Dull and browned by the hands, in patches.
        const film = dull * step(0.2, 0.8, 0.75 * cloud + 0.25 * fine);
        for (let i = 0; i < 3; i++) o[i] = mix(o[i], o[i] * mix(0.8, [0.8, 0.71, 0.63][i], tan), 0.85 * film * open);
        o[3] = mix(o[3], Math.max(o[3], 0.44), Math.min(1, 0.55 * dull + 0.35 * film));
        // Bare metal in a scratch and on the rim of what is engraved, polished by the ground.
        const shiny = Math.min(1, 0.95 * h + 0.75 * nick + age * 0.5 * 1.7 * Math.max(0, 1 - Math.abs(hollows - 0.25) / 0.25));
        for (let i = 0; i < 3; i++) o[i] = mix(o[i], chip[i], shiny * (metal ? 0.6 : 0.5));
        o[3] = mix(o[3], 0.4, 0.6 * shiny);
        // The flats of the steel are burnished by each blow.
        if (metal) o[3] = mix(o[3], 0.33, 0.7 * open * step(0, 0.02, dent));
        // Rust, in specks that gather, and first in the hollows. A cloth takes away what is loose.
        if (rust) {
          const speck = step(0.53, 0.68, 0.5 * dot + 0.3 * fine + 0.2 * cloud + 0.22 * hollows - 0.12 * dent) * step(0.38, 0.62, cloud + 0.35 * hollows), on = Math.min(0.9, rust * age * (1 - 0.65 * clean) * (0.55 * speck + 0.08 * film));
          o[0] = mix(o[0], 146 - 40 * fine, on); o[1] = mix(o[1], 82 - 26 * fine, on); o[2] = mix(o[2], 42 - 16 * fine, on);
          o[3] = mix(o[3], 0.85, on); o[4] = mix(o[4], 0.15, on);
        }
        // Dust of the ground, where a cloth has not been.
        const dust = 0.5 * dull * Math.max(0.8 * hollows * step(0.35, 0.75, fine), 0.28 * step(0.52, 0.78, cloud));
        o[0] = mix(o[0], 186, dust); o[1] = mix(o[1], 142, dust); o[2] = mix(o[2], 100, dust);
        o[3] = mix(o[3], 0.95, dust); o[4] = mix(o[4], 0, dust);
        // Half a step of noise: so shallow a slope would show the steps of the picture.
        o[5] += (noise() - 0.5) / 255 - 0.13 * h - 0.2 * nick;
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
      colour[k + 3] = 255;
      relief[k + 3] = facets ? byte(128 + 510 * facets.lean[0][f >> 2]) : 128;
      shine[k + 3] = facets ? byte(128 + 510 * facets.lean[1][f >> 2]) : 128;
    }
  }
  // From afar.
  const [plain, polish] = (calm || []).map((c) => c.getContext("2d").getImageData(0, 0, 128, 64).data), band = bands[work.stries ?? "lisse"], wide = 0.075;
  let light = 0;
  const each = (draw) => {
    for (let row = 0; row < 64; row++)
      for (let col = 0; col < 128; col++) {
        const down = ((row + 0.5) * PI) / 64, turn = ((col + 0.5) * tau) / 128;
        draw(4 * ((63 - row) * 128 + col), 4 * (row * 128 + col), -Math.cos(turn) * Math.sin(down), Math.cos(down), Math.sin(turn) * Math.sin(down));
      }
  };
  // Around the poles of the picture its points are so tight that the card always reads the small sizes, even close up:
  // the drawing from afar stops there, or it leaves a black star.
  const pole = (y) => step(0.1, 0.22, Math.sqrt(1 - y * y));
  const far = (one) => {
    const data = new Uint8Array(one.data);
    each((k, f, x, y) => {
      // The matter as it is, or the picture itself where there is no other.
      if (plain) for (let i = 0; i < 3; i++) data[k + i] = mix(one.data[k + i], plain[f + i], 0.85 * pole(y) * (1 - 0.8 * age));
      light += (0.3 * data[k] + 0.6 * data[k + 1] + 0.1 * data[k + 2]) / 8192;
    });
    const stripe = light < 132 ? [238, 230, 212] : [24, 24, 28];
    each((k, f, x, y, z) => {
      const s = pole(y) * (1 - step(wide * 0.75, wide * 1.35, band(x, y, z)));
      for (let i = 0; i < 3; i++) data[k + i] = mix(data[k + i], stripe[i], 0.92 * s);
    });
    return { ...one, data };
  };
  const dim = (one) => {
    // Painted rather than polished, for a groove to keep its tone under any sky.
    const data = new Uint8Array(one.data);
    each((k, f, x, y, z) => {
      const s = pole(y) * (1 - step(wide * 0.75, wide * 1.35, band(x, y, z)));
      data[k] = mix(1, 0.4, pole(y)) * data[k];
      data[k + 3] = 128;
      if (polish) data[k + 2] = mix(data[k + 2], polish[f + 2], pole(y));
      data[k + 1] = mix(data[k + 1], 190, s); data[k + 2] = mix(data[k + 2], 30, s);
    });
    return { ...one, data };
  };
  const flat = (one) => ({ ...one, data: new Uint8Array(one.data).map((v, i) => (i % 4 && i % 4 < 3 ? v : 128)) });
  return [shrunk(surface(colour, W, true), far), shrunk(surface(relief, W), flat), shrunk(surface(shine, W), dim)];
}
// The pictures of `carve` as they travel from the worker that drew them (lib/boule-worker.js), and textures again.
export const packed = (maps) => maps.map((t) => t.mipmaps);
export const unpacked = (all) =>
  all.map((mipmaps, i) => {
    const t = surface(mipmaps[0].data, mipmaps[0].width, !i);
    t.mipmaps = mipmaps;
    t.generateMipmaps = false;
    return t;
  });
// What can be drawn here, close up and from afar: every choice of lib/atelier.mjs has to be in it.
export const drawn = { stries: [Object.keys(cuts), Object.keys(bands)], poincons: [Object.keys(stamps)], reperes: [Object.keys(signs)] };
