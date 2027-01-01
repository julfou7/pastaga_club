// The bags of the players in 3D, built here like the throwing rings: no file to fetch. Sizes in metres, on the ground at
// y = 0, the length along x, the front towards +z. Colors and seams follow the drawings approved by Julian.
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { drawBrand } from "./marques-habits.mjs";
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { bouleMaterial } from "./boules.js";
import { cochonnou, drawCochonnou, decathlong, drawDecathlong } from "./brands.mjs";
import { logo } from "./obtus.mjs";

const PI = Math.PI,
  tau = 2 * PI;
// `size`: length, width, height. `square`: how boxy, along and across. `lumps`: how much the three boules show.
const pouches = {
  "sac-decathlong": { size: [0.26, 0.1, 0.1], square: [5, 3], lumps: 0.02, top: "#8b929c", front: "#59606b", zip: "#c8f03c", trim: "#c8f03c", tab: true, weave: "melange", rough: 0.85 },
  "sac-toile": { size: [0.28, 0.11, 0.11], square: [5, 3], lumps: 0.025, top: "#e6d8b4", front: "#cdba8d", zip: "#8c6a2a", trim: "#7a1c18", ink: "#7a1c18", handle: "#8a5a30", weave: "canvas", rough: 0.95 },
  "sac-concours": { size: [0.3, 0.12, 0.12], square: [8, 4.5], lumps: 0, top: "#2e3138", front: "#1a1c21", zip: "#ffcf1f", trim: "#ffcf1f", ink: "#ffcf1f", handle: "#ffcf1f", weave: "nylon", rough: 0.6 },
  "sac-cuir": { size: [0.28, 0.11, 0.11], square: [5, 3.2], lumps: 0.02, top: "#94552b", front: "#6f3a18", zip: "#d9b45a", ink: "#f0d9a8", handle: "#7a3d18", straps: "#5e2f12", weave: "leather", rough: 0.55 },
};
const brass = "#d9b45a";

function seeded(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}
// A grid of points `at(i, j)` = [x, y, z, u, v], closed across, as a geometry.
function sheet(cols, rows, at) {
  const position = [],
    uv = [],
    index = [];
  for (let i = 0; i <= cols; i++)
    for (let j = 0; j <= rows; j++) {
      const [x, y, z, u = 0, v = 0] = at(i, j);
      position.push(x, y, z);
      uv.push(u, v);
      if (i < cols && j < rows) {
        const a = i * (rows + 1) + j,
          b = a + rows + 1;
        index.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  // The seam underneath and the first row are the same points: one normal for both.
  const { normal } = g.attributes;
  for (let i = 0; i <= cols; i++) {
    const a = i * (rows + 1),
      b = a + rows,
      n = new T.Vector3().fromBufferAttribute(normal, a).add(new T.Vector3().fromBufferAttribute(normal, b)).normalize();
    normal.setXYZ(a, n.x, n.y, n.z);
    normal.setXYZ(b, n.x, n.y, n.z);
  }
  return g;
}
const power = (v, n) => Math.sign(v) * Math.abs(v) ** (2 / n);
// The skin of a pouch. `t` goes round it: 0 underneath, PI / 2 in front, PI on top.
function skin({ size: [long, wide, high], square: [along, across], lumps }) {
  const round = (x) => Math.max(0, 1 - Math.abs((2 * x) / long) ** along) ** (1 / along);
  return (x, t, off = 0) => {
    const s = round(x),
      // Three boules side by side push the cloth out, less on top.
      swell = 1 + lumps * Math.cos((3 * tau * x) / (0.84 * long)) * (0.65 - 0.35 * -Math.cos(t)),
      sag = 1 - 0.35 * lumps * (1 + Math.cos((tau * x) / long)) * Math.max(0, -Math.cos(t));
    return [
      x,
      Math.max(off ? -1 : 0, high / 2 + ((s * high) / 2) * power(-Math.cos(t), across + (Math.cos(t) > 0 ? 2.5 : 0)) * sag - off * Math.cos(t)),
      ((s * wide) / 2) * swell * power(Math.sin(t), across) + off * Math.sin(t),
    ];
  };
}
const cumulate = (points) => {
  let sum = 0;
  return points.map((p, i) => (sum += i ? Math.hypot(...p.map((v, k) => v - points[i - 1][k])) : 0));
};
function pouchBody(at, [long]) {
  const cols = 44,
    rows = 48,
    xs = Array.from({ length: cols + 1 }, (_, i) => (long / 2) * Math.sin(PI * (i / cols - 0.5))),
    us = cumulate(xs.map((x) => at(x, PI / 2))),
    vs = cumulate(Array.from({ length: rows + 1 }, (_, j) => at(0, (tau * j) / rows)));
  return {
    geometry: sheet(cols, rows, (i, j) => [...at(xs[i], (tau * j) / rows), us[i] / us.at(-1), vs[j] / vs.at(-1)]),
    // Size of the cloth laid flat.
    flat: [us.at(-1), vs.at(-1)],
  };
}

// ---- Cloth, painted flat in millimetres: x from the middle, y down from the bottom seam at the front, so upwards is < 0.
const rgba = (light, a) => (light ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`);
function weave(c, kind, [w, h], random) {
  const x0 = -w / 2,
    dot = (n, draw) => { for (let i = 0; i < n; i++) draw(x0 + random() * w, -random() * h, random()); };
  if (kind === "canvas") {
    for (let x = x0; x < w / 2; x += 1.6) (c.fillStyle = rgba(false, 0.05 + 0.09 * random())), c.fillRect(x, -h, 0.7, h);
    for (let y = -h; y < 0; y += 1.6) (c.fillStyle = rgba(random() > 0.4, 0.04 + 0.1 * random())), c.fillRect(x0, y, w, 0.7);
    dot(2600, (x, y, r) => { c.fillStyle = r > 0.5 ? "rgba(90,66,30,.22)" : "rgba(255,246,220,.25)"; c.fillRect(x, y, 1 + 4 * random(), 0.6); });
  } else if (kind === "leather") {
    // Dark stains, then the light wear of the places that rub.
    dot(130, (x, y, r) => {
      const s = 6 + 26 * r, g = c.createRadialGradient(x, y, 0, x, y, s);
      g.addColorStop(0, r > 0.55 ? "rgba(48,20,6,.2)" : "rgba(214,136,74,.16)");
      g.addColorStop(1, "rgba(80,40,16,0)");
      c.fillStyle = g;
      c.fillRect(x - s, y - s, 2 * s, 2 * s);
    });
    c.lineWidth = 0.35;
    dot(420, (x, y, r) => {
      c.strokeStyle = r > 0.6 ? "rgba(240,190,130,.3)" : "rgba(40,16,4,.3)";
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + 3 * r, y + 3, x + 9 * (random() - 0.5), y + 7 * (random() - 0.5));
      c.stroke();
    });
  } else
    dot(kind === "nylon" ? 5200 : 8000, (x, y, r) => { c.fillStyle = rgba(r > 0.5, kind === "nylon" ? 0.07 : 0.15); c.fillRect(x, y, 0.5 + 0.8 * random(), 0.6); });
}
const obtus = (c, ink, wide) => {
  const s = wide / logo.width;
  c.fillStyle = ink;
  c.scale(s, s);
  c.translate(-logo.width / 2, -logo.height / 2);
  c.fill(new Path2D(logo.path), "evenodd");
};
function label(c, id, { ink, size: [long] }) {
  const mm = 1000 * long;
  if (id === "sac-decathlong") {
    const s = (0.62 * mm) / decathlong.width;
    c.scale(s, s);
    c.translate(-decathlong.width / 2, -decathlong.height / 2);
    drawDecathlong(c, "#ffffff", "#59606b");
  } else obtus(c, ink, { "sac-toile": 0.33, "sac-concours": 0.37, "sac-cuir": 0.3 }[id] * mm);
}
// `relief`: the same seams in grey, for the bumps.
function paintPouch(c, id, look, [w, h], relief) {
  const { top, front, zip, trim, size: [long, , high], weave: kind } = look,
    tall = 1000 * high,
    half = 500 * long,
    ink = (color, grey) => (relief ? grey : color),
    // The middle of the front, and how far the cloth of the top comes down.
    mid = -h / 4,
    seam = mid - 0.27 * tall,
    line = (y, sag, color, width, dash = []) => {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.setLineDash(dash);
      for (const back of [false, true]) {
        const at = (v) => (back ? -h - v : v);
        c.beginPath();
        c.moveTo(-w / 2, at(y));
        c.quadraticCurveTo(0, at(y + sag), w / 2, at(y));
        c.stroke();
      }
      c.setLineDash([]);
    };
  c.fillStyle = ink(front, "#808080");
  c.fillRect(-w / 2, -h, w, h);
  c.fillStyle = ink(top, "#808080");
  c.beginPath();
  c.moveTo(-w / 2, seam);
  c.quadraticCurveTo(0, seam + 8, w / 2, seam);
  c.lineTo(w / 2, -h - seam);
  c.quadraticCurveTo(0, -h - seam - 8, -w / 2, -h - seam);
  c.fill();
  weave(c, kind, [w, h], seeded(id.length * 97));
  // Dust and shade at the foot, all round.
  if (!relief)
    for (const [from, to] of [[0, -0.34 * h / 2], [-h, -h + 0.34 * h / 2]]) {
      const g = c.createLinearGradient(0, from, 0, to);
      g.addColorStop(0, "rgba(0,0,0,.5)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = g;
      c.fillRect(-w / 2, Math.min(from, to), w, Math.abs(to - from));
    }
  if (trim) {
    line(seam, 8, ink("rgba(0,0,0,.35)", "#606060"), 5);
    line(seam, 8, ink(trim, "#d8d8d8"), 3.2);
    line(mid + 0.31 * tall, 4, ink(trim, "#d8d8d8"), 2.2);
  } else {
    line(seam, 8, ink("rgba(40,16,4,.55)", "#505050"), 1.6);
    for (const [y, sag] of [[seam + 6, 8], [mid + 0.31 * tall, 4]]) line(y, sag, ink("#f0d9a8", "#e0e0e0"), 1.5, [5, 3.4]);
  }
  // The zip, on top.
  const run = 0.8 * half;
  c.fillStyle = ink("rgba(0,0,0,.6)", "#383838");
  c.fillRect(-run - 3, -h / 2 - 5.5, 2 * run + 6, 11);
  c.fillStyle = ink(zip, "#f0f0f0");
  for (let x = -run; x < run; x += 3.4) c.fillRect(x, -h / 2 - 3, 2.2, 6);
  if (relief) return;
  for (const back of [false, true]) {
    c.save();
    c.translate(0, back ? -h - mid - 3 : mid + 3);
    if (back) c.rotate(PI);
    label(c, id, look);
    c.restore();
  }
}
function cloth(flat, px, paint) {
  const [w, h] = flat.map((v) => 1000 * v),
    maps = [false, true].map((relief) => {
      const canvas = document.createElement("canvas");
      canvas.width = px;
      canvas.height = Math.round((px * h) / w / 4) * 4;
      const map = new T.CanvasTexture(canvas);
      map.anisotropy = 8;
      if (!relief) map.colorSpace = T.SRGBColorSpace;
      const draw = () => {
        const c = canvas.getContext("2d");
        c.setTransform(px / w, 0, 0, canvas.height / h, px / 2, canvas.height);
        paint(c, [w, h], relief);
        map.needsUpdate = true;
      };
      draw();
      return { map, draw };
    });
  return { map: maps[0].map, bumpMap: maps[1].map, redraw: maps[0].draw };
}

// ---- What is hard: handle, rivets, buckles, in one mesh with a color for each point.
const tint = (geometry, color) => {
  const { r, g, b } = new T.Color(color),
    { count } = geometry.attributes.position;
  geometry.setAttribute("color", new T.Float32BufferAttribute(Array.from({ length: count }, () => [r, g, b]).flat(), 3));
  geometry.deleteAttribute("uv");
  return geometry;
};
const pipe = (points, r, color, seg = 36) => tint(new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))), seg, r, 8), color);
function hardware({ size: [long, wide, high], handle, tab, zip, straps }, at) {
  const parts = [],
    a = 0.25 * long;
  if (straps)
    for (const side of [-1, 1]) {
      const x = side * 0.325 * long,
        half = 0.0098;
      parts.push(tint(sheet(5, 48, (i, j) => at(x + half * [-1, -1, -0.8, 0.8, 1, 1][i], (tau * j) / 48, [-0.001, 0.0012, 0.0021, 0.0021, 0.0012, -0.001][i])), straps));
      for (const t of [0.5 * PI, 1.5 * PI]) {
        const [, , z] = at(x, t, 0.0035),
          y = 0.48 * high;
        parts.push(pipe([[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].flatMap(([p, q], i, all) => {
          const [m, n] = all[i + 1] ?? [p, q];
          return [0.02, 0.98].map((s) => [x + 0.0085 * (p + (m - p) * s), y + 0.0105 * (q + (n - q) * s), z]);
        }), 0.0015, brass, 48));
        parts.push(pipe([[x, y - 0.0105, z], [x, y + 0.0105, z + Math.sign(z) * 0.001]], 0.0011, brass, 2));
      }
    }
  if (handle)
    for (const side of [1, -1]) {
      const r = 0.0042,
        [, y, z] = at(a, side * 0.64 * PI, 0.002),
        out = side * (wide / 2 + r);
      // The two halves lean on each other above the zip.
      parts.push(pipe([[-a, y - 0.008, z + side * 0.001], [-a, y + 0.012, out], [-0.84 * a, high + 0.006, 0.72 * out], [-0.4 * a, high + 0.021, 0.26 * out], [0.4 * a, high + 0.021, 0.26 * out], [0.84 * a, high + 0.006, 0.72 * out], [a, y + 0.012, out], [a, y - 0.008, z + side * 0.001]], r, handle));
      for (const x of [-a, a]) {
        const rivet = new T.SphereGeometry(0.0066, 12, 8);
        rivet.scale(1, 1, 0.55);
        rivet.translate(x, y - 0.008, z + side * r);
        parts.push(tint(rivet, brass));
      }
    }
  if (tab) {
    const loop = new T.TorusGeometry(0.012, 0.0024, 8, 20);
    loop.scale(0.8, 1, 1.6);
    loop.translate(-long / 2 - 0.001, 0.5 * high, 0);
    parts.push(tint(loop, zip));
  }
  // The puller of the zip, laid on the cloth.
  const [x, y] = at(0.36 * long, PI, 0.0015),
    puller = new T.BoxGeometry(0.017, 0.0016, 0.008);
  puller.rotateY(-0.5);
  puller.translate(x + 0.004, y + 0.0006, 0.004);
  parts.push(tint(puller, zip));
  return mergeGeometries(parts.map((p) => p.toNonIndexed()));
}

// ---- Three boules at the bottom of a football sock, and a knot.
const sock = { long: 0.3, ball: 0.0385, hearts: [-0.0335, 0.0395, 0.1115], knot: -0.088 };
function sockBody() {
  const { long, ball, hearts, knot } = sock,
    cols = 96,
    rows = 32,
    ends = [-long / 2, hearts[2] + ball],
    ease = (from, to, v) => { const t = Math.min(1, Math.max(0, (v - from) / (to - from))); return t * t * (3 - 2 * t); },
    // Stretched from one boule to the next, it never touches the steel between them.
    radius = (x) => {
      if (x < knot - 0.008) return 0.008 + 0.013 * ease(knot - 0.008, knot - 0.05, x);
      const cap = hearts.map((h) => Math.sqrt(Math.max(0, ball ** 2 - (x - h) ** 2))),
        inside = x > hearts[2] ? 0 : x > hearts[0] ? 0.03 : 0.03 * ease(knot + 0.004, hearts[0], x) + 0.008,
        tied = Math.abs(x - knot) < 0.008 ? 0.0135 * Math.sqrt(1 - ((x - knot) / 0.0085) ** 2) : 0;
      return Math.hypot(...[...cap, inside, tied].map((r) => r ** 4)) ** 0.25 || 0;
    },
    xs = Array.from({ length: cols + 1 }, (_, i) => {
      const s = i / cols;
      // Closer together at the toe, which is round.
      return s < 0.8 ? ends[0] + (s / 0.8) * (hearts[2] - ends[0]) : hearts[2] + ball * Math.sin(((s - 0.8) / 0.2) * (PI / 2));
    }),
    us = cumulate(xs.map((x) => [x, radius(x)]));
  const at = (i, j) => {
    const x = xs[i],
      r = radius(x),
      a = (tau * j) / rows,
      cuff = ease(knot - 0.012, knot - 0.045, x),
      // The cuff opens in two flat ears.
      flare = 1 + cuff * 0.3 * Math.cos(2 * a + 0.4),
      side = 0.0035 * Math.sin(x * 43),
      height = x < knot + 0.03 ? ball + (0.016 - ball) * ease(knot + 0.03, knot - 0.03, x) : ball - 0.0006,
      // A little flat where it lies.
      y = Math.max(0.0004, height - r * Math.cos(a) * (cuff ? 1 + 0.5 * cuff * flare - 0.5 * cuff : 1));
    return [x, y, side + r * Math.sin(a) * flare * (1 - 0.25 * cuff), us[i] / us.at(-1), j / rows];
  };
  return { geometry: sheet(cols, rows, at), flat: [us.at(-1), tau * ball], along: (x) => us[xs.findIndex((v) => v >= x)] / us.at(-1) };
}
function paintSock(c, [w, h], relief, along) {
  const at = (x) => (along(x) - 0.5) * w,
    band = (from, to, color) => { c.fillStyle = color; c.fillRect(at(from), -h, at(to) - at(from), h); },
    random = seeded(5);
  c.fillStyle = relief ? "#808080" : "#f4f1e6";
  c.fillRect(-w / 2, -h, w, h);
  if (!relief) {
    band(-0.031, -0.0155, "#c9202b");
    band(-0.008, 0.0075, "#c9202b");
    c.fillStyle = "#2c2d33";
    c.fillRect(at(0.125), -h, w, h);
    band(sock.knot - 0.009, sock.knot + 0.009, "#c9202b");
    // Creases between two boules, and round the knot.
    for (const [x, s, a] of [[0.003, 9, 0.35], [0.0755, 9, 0.35], [sock.knot + 0.012, 12, 0.45], [sock.knot - 0.012, 6, 0.4]]) {
      const g = c.createLinearGradient(at(x) - s, 0, at(x) + s, 0);
      g.addColorStop(0, "rgba(40,30,30,0)");
      g.addColorStop(0.5, `rgba(40,30,30,${a})`);
      g.addColorStop(1, "rgba(40,30,30,0)");
      c.fillStyle = g;
      c.fillRect(at(x) - s, -h, 2 * s, h);
    }
  }
  for (let x = -w / 2; x < w / 2; x += 3.2) (c.fillStyle = relief ? "#303030" : "rgba(0,0,0,.13)"), c.fillRect(x, -h, 1.1, h);
  for (let i = 0; i < 2600; i++) (c.fillStyle = rgba(random() > 0.5, 0.08)), c.fillRect((random() - 0.5) * w, -random() * h, 1.6, 0.6);
  if (relief) return;
  // The dust of the terrain, underneath.
  for (const [from, to] of [[0, -0.22 * h], [-h, -0.78 * h]]) {
    const g = c.createLinearGradient(0, from, 0, to);
    g.addColorStop(0, "rgba(96,66,40,.6)");
    g.addColorStop(1, "rgba(96,66,40,0)");
    c.fillStyle = g;
    c.fillRect(-w / 2, Math.min(from, to), w, Math.abs(to - from));
  }
}

// ---- The kits of a beginner, after photos of the ones sold everywhere. In each: `body`, colored point by point, `steel`,
// which shines, and `print`, what is written on the front.
const merged = (parts) => mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)));
const block = (w, h, d, x, y, z, color) => {
  const g = new T.BoxGeometry(w, h, d);
  g.translate(x, y, z);
  return tint(g, color);
};
const ball = (r, x, y, z, color) => {
  const g = new T.SphereGeometry(r, 18, 12);
  g.translate(x, y, z);
  return tint(g, color);
};
// A rectangle with round corners, standing on y = `low`.
function rounded(path, w, h, r, low = 0) {
  const x = w / 2;
  path.moveTo(-x + r, low);
  path.lineTo(x - r, low);
  path.absarc(x - r, low + r, r, -PI / 2, 0, false);
  path.lineTo(x, low + h - r);
  path.absarc(x - r, low + h - r, r, 0, PI / 2, false);
  path.lineTo(-x + r, low + h);
  path.absarc(-x + r, low + h - r, r, PI / 2, PI, false);
  path.lineTo(-x, low + r);
  path.absarc(-x + r, low + r, r, PI, 1.5 * PI, false);
  return path;
}
// Stood up in the middle of its depth, its edges rounded by `bevel`.
function slab(shape, deep, bevel, color) {
  const g = new T.ExtrudeGeometry(shape, { depth: deep - 2 * bevel, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 4, curveSegments: 14 });
  g.translate(0, 0, bevel - deep / 2);
  return tint(g, color);
}
// A cord along the edge of a case.
const cord = (w, h, r, z, thick, color) => {
  const points = rounded(new T.Path(), w, h, r).getSpacedPoints(80).slice(0, -1).map(({ x, y }) => new T.Vector3(x, y, z));
  return tint(new T.TubeGeometry(new T.CatmullRomCurve3(points, true), 110, thick, 6, true), color);
};
// A flat strap that arches from -x to x.
function strap(x, low, rise, wide, color) {
  const arch = new T.CatmullRomCurve3([[-x, low - 0.002], [-0.86 * x, low + 0.75 * rise], [-0.5 * x, low + rise], [0.5 * x, low + rise], [0.86 * x, low + 0.75 * rise], [x, low - 0.002]].map(([a, b]) => new T.Vector3(a, b, 0)));
  const g = new T.TubeGeometry(arch, 40, 0.0022, 6);
  g.scale(1, 1, wide / 0.0044);
  return tint(g, color);
}
// Words on a clear sheet of `w` by `h` metres, laid in front of the bag at `z`.
function printed(w, h, x, y, z, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = Math.round((768 * h) / w);
  paint(canvas.getContext("2d"), canvas.width, canvas.height);
  const map = new T.CanvasTexture(canvas),
    g = new T.PlaneGeometry(w, h);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  g.translate(x, y, z);
  return { geometry: g, map };
}
// The same width whatever the font of the device.
function words(c, text, w, h, font, ink) {
  c.font = font;
  c.textBaseline = "middle";
  c.fillStyle = ink;
  c.save();
  c.translate(8, 0.54 * h);
  c.scale((w - 16) / c.measureText(text).width, 1);
  c.fillText(text, 0, 0);
  c.restore();
}
const black = "#1b1c20";
// Club editions. Work in millimetres from the ground up, then batch by material.
// A single printed panel per model carries its weave, seams and official game mark.
function edition(id) {
  const body = [],
    steel = [],
    cream = "#ffedc8",
    red = "#b52230",
    navy = "#151c30",
    gold = "#efbe56";
  const pad = (w, h, d, x, y, z, r, color, metal = false) => {
    const g = new RoundedBoxGeometry(w, h, d, 1, r);
    g.translate(x, y, z);
    (metal ? steel : body).push(tint(g, color));
  };
  const line = (points, r, color) => body.push(pipe(points, r, color, 16));
  function grip(x, y, z, w, h, color, r = 6) {
    line(
      [
        [x - w, y, z],
        [x - w + 5, y + h - 5, z],
        [x, y + h, z],
        [x + w - 5, y + h - 5, z],
        [x + w, y, z],
      ],
      r,
      color,
    );
  }
  let print, size, tall;
  function panel(w, h, x, y, z, paper, brand, scale, ink, finish) {
    print = printed(w / 1000, h / 1000, x / 1000, y / 1000, z / 1000, (c, W, H) => {
      c.scale(W / w, H / h);
      c.fillStyle = paper;
      c.fillRect(0, 0, w, h);
      finish?.(c, w, h);
      const random = seeded(399);
      for (let i = 0; i < (w * h) / 2; i++) {
        c.fillStyle = rgba(i % 2, 0.08);
        c.fillRect(random() * w, random() * h, 1.4, 0.45);
      }
      c.translate(w / 2, h / 2);
      if (brand === "obtus") obtus(c, ink, scale);
      else if (brand === "cochonnou") {
        c.scale(scale / cochonnou.width, scale / cochonnou.width);
        c.translate(-cochonnou.width / 2, -cochonnou.height / 2);
        drawCochonnou(c);
      } else if (brand) drawBrand(c, brand, scale, ink);
    });
  }
  const stitch = (c, w, h) => {
    c.strokeStyle = cream;
    c.lineWidth = 1.3;
    c.setLineDash([4, 2]);
    c.strokeRect(3, 3, w - 6, h - 6);
    c.setLineDash([]);
  };
  if (id === "sac-elderape") {
    size = [265, 192, 378];
    tall = 420;
    for (const x of [-70, 70]) grip(x, 245, -71, 22, 85, black, 10);
    grip(0, 359, 0, 44, 52, black, 8);
    pad(265, 325, 156, 0, 216, 0, 72, navy);
    pad(264, 98, 180, 0, 49, 0, 22, black);
    pad(262, 10, 178, 0, 98, 0, 5, "#666672");
    pad(218, 155, 51, 0, 183, 68, 25, "#293348");
    line(
      [
        [-100, 259, 67],
        [25, 269, 79],
        [88, 290, 68],
        [109, 314, 51],
      ],
      4,
      "#9098a7",
    );
    pad(8, 33, 6, 86, 274, 75, 2, red);
    panel(164, 98, 0, 184, 94, "#293348", "elderape", 125, "#ffffff");
    for (let i = 0; i < 3; i++) pad(31, 9, 3, 31 * i - 31, 50, 91, 1, ["#384779", cream, red][i]);
  } else if (id === "sac-carbone") {
    size = [304, 119, 157];
    tall = 193;
    pad(304, 157, 119, 0, 78.5, 0, 17, "#121318");
    pad(305, 158, 6, 0, 79, 0, 3, gold);
    grip(0, 151, 0, 46, 34, black, 8);
    for (const x of [-114, 114]) {
      pad(16, 158, 121, x, 79, 0, 7, black);
      pad(27, 8, 38, x, 159, 0, 3, gold, true);
      pad(20, 23, 5, x, 126, 62, 2, gold);
    }
    panel(202, 120, 0, 79, 60, black, "obtus", 125, gold, (c, w, h) => {
      c.fillStyle = "#36373b";
      for (let x = 0; x < w - 4; x += 5) for (let y = x % 10; y < h - 8; y += 10) c.fillRect(x, y, 4, 8);
      c.strokeStyle = gold;
      c.strokeRect(2, 2, w - 4, h - 4);
    });
  } else if (id === "sac-cognac" || id === "sac-ebene") {
    const saddle = id === "sac-cognac",
      hide = saddle ? "#a65225" : "#202025",
      trim = saddle ? "#663216" : "#101014";
    const h = saddle ? 128 : 158;
    size = [292, 137, h];
    tall = h + 46;
    pad(292, h, 113, 0, h / 2, 0, saddle ? 40 : 20, hide);
    pad(268, h * 0.68, 32, 0, h * 0.62, 48, 15, trim);
    grip(0, h - 6, 0, 54, 43, trim, 9);
    if (saddle) {
      panel(232, 56, 0, 80, 65, hide, "shiltonton", 119, cream, stitch);
      pad(38, 45, 10, 0, 37, 61, 5, trim);
      pad(22, 14, 5, 0, 39, 68, 2, gold, true);
      line(
        [
          [-105, 31, 50],
          [0, 25, 53],
          [105, 31, 50],
        ],
        2,
        cream,
      );
    } else {
      for (const x of [-88, 88]) {
        pad(24, 143, 9, x, 80, 65, 4, "#39363a");
        for (const dx of [-16, 16]) pad(5, 33, 7, x + dx, 71, 72, 2, "#eeeeee", true);
        for (const dy of [-15, 15]) pad(36, 5, 7, x, 71 + dy, 72, 2, "#eeeeee", true);
        pad(4, 21, 6, x, 76, 74, 2, "#eeeeee", true);
      }
      panel(95, 60, 0, 100, 65, trim, "shiltonton-brode", 76, "#dfd7ca");
    }
  } else if (id === "sac-obtus") {
    size = [307, 118, 105];
    tall = 122;
    pad(263, 105, 105, -22, 52.5, 0, 42, black);
    for (const x of [-101, -22, 57]) pad(11, 106, 106, x, 53, 0, 5, "#45454c");
    pad(60, 80, 92, 123, 40, 0, 25, "#ffdf15");
    body.push(ball(15, 123, 82, 0, red));
    pad(61, 8, 93, 123, 63, 0, 4, black);
    grip(-22, 97, 0, 52, 21, "#ffe711", 4);
    pad(175, 52, 14, -22, 52, 51, 7, black);
    panel(151, 38, -22, 52, 59, black, "obtus", 116, "#ffef12");
  } else if (id === "sac-club") {
    size = [343, 160, 166];
    tall = 227;
    pad(307, 166, 160, 0, 83, 0, 73, "#732037");
    for (const sign of [-1, 1]) {
      pad(48, 117, 130, 147 * sign, 65, 0, 22, red);
      pad(20, 152, 161, 80 * sign, 84, 0, 10, cream);
      grip(0, 148, sign * 39, 79, 72, cream, 7);
    }
    panel(128, 87, 0, 82, 81, "#732037", "ms-pastaga", 105, cream);
    pad(210, 7, 6, 0, 34, 63, 3, cream);
  } else {
    size = [284, 134, 136];
    tall = 176;
    pad(276, 126, 128, 0, 63, 0, 28, red);
    grip(0, 126, 0, 42, 44, cream);
    pad(284, 36, 134, 0, 118, 0, 13, cream);
    pad(277, 6, 130, 0, 102, 0, 3, "#78232a");
    panel(216, 76, 0, 63, 65, cream, "cochonnou", 168, null, (c, w, h) => {
      c.fillStyle = "rgba(190,15,32,.34)";
      for (let i = 0; i < w; i += 18) c.fillRect(i, 0, 9, h);
      for (let i = 0; i < h; i += 18) c.fillRect(0, i, w, 9);
    });
  }
  for (const part of [...body, ...steel]) part.scale(0.001, 0.001, 0.001);
  return { size: size.map((v) => v / 1000), tall: tall / 1000, body, steel: steel.length ? steel : undefined, print };
}

const kits = {
  ...Object.fromEntries(["elderape", "carbone", "cognac", "ebene", "obtus", "club", "vichy"].map((name) => ["sac-" + name, () => edition("sac-" + name)])),
  // The small suitcase with its yellow piping, its name in the same yellow.
  "sac-valisette": () => {
    const [w, d, h] = [0.24, 0.085, 0.155], r = 0.026;
    return {
      size: [w, d, h],
      body: [
        slab(rounded(new T.Shape(), w, h, r), d, 0.005, black),
        ...[1, -1].map((s) => cord(w - 0.007, h - 0.007, r, s * (d / 2 - 0.001), 0.0025, "#f2c500").translate(0, 0.0035, 0)),
        cord(w + 0.001, h + 0.001, r, 0.012, 0.0022, "#4d5058"),
        strap(0.062, h, 0.024, 0.018, "#26282e"),
        ...[-0.008, 0.008].map((x) => block(0.005, 0.0025, 0.018, x, h + 0.0015, 0.02, "#777b84")),
      ],
      print: printed(0.145, 0.022, 0.03, 0.03, d / 2 + 0.0006, (c, W, H) => {
        words(c, "JEU DE BOULES", W, H, `700 ${0.95 * H}px Arial, Helvetica, sans-serif`, "#ffd21a");
      }),
    };
  },
  // The plastic rack, its eight boules and its two jacks. The third one is lost, as on every beach.
  "sac-porte-boules": () => {
    const r = 0.0335, step = 0.074, foot = 0.012,
      rows = [foot + r + 0.004, foot + r + 0.004 + 0.075],
      xs = [-1.5, -0.5, 0.5, 1.5].map((i) => i * step),
      half = 1.5 * step + r + 0.004,
      frame = new T.Shape(),
      hole = (x, y, size) => frame.holes.push(new T.Path().absarc(x, y, size, 0, tau, true));
    frame.moveTo(-half + 0.02, foot);
    frame.lineTo(half - 0.02, foot);
    frame.quadraticCurveTo(half, foot, half, foot + 0.02);
    frame.lineTo(half, rows[1] + 0.005);
    frame.bezierCurveTo(half, rows[1] + 0.06, 0.1, rows[1] + 0.082, 0, rows[1] + 0.082);
    frame.bezierCurveTo(-0.1, rows[1] + 0.082, -half, rows[1] + 0.06, -half, rows[1] + 0.005);
    frame.lineTo(-half, foot + 0.02);
    frame.quadraticCurveTo(-half, foot, -half + 0.02, foot);
    for (const x of xs) for (const y of rows) hole(x, y, r + 0.0008);
    const middle = (rows[0] + rows[1]) / 2, small = [-step, 0, step];
    for (const x of small) hole(x, middle, 0.0145);
    // Where the hand goes.
    const grip = new T.Path(), top = rows[1] + 0.068, low = rows[1] + 0.044;
    grip.moveTo(-0.05, low);
    grip.quadraticCurveTo(-0.064, low + 0.012, -0.05, top - 0.003);
    grip.quadraticCurveTo(0, top + 0.003, 0.05, top - 0.003);
    grip.quadraticCurveTo(0.064, low + 0.012, 0.05, low);
    grip.lineTo(-0.05, low);
    frame.holes.push(grip);
    // The very boules of the beach of the game (lib/boules.js), four for each team: same ribs, same sun, same sand.
    // Each one was put back its own way round.
    const turns = [[0.1, 0.25, 0.15], [-0.35, -0.5, 0.5], [0.3, 2.3, -0.4], [0.05, -0.2, -0.25], [-0.2, 0.35, -0.5], [0.25, -2.2, 0.3], [0.1, 0.1, 0.35], [-0.3, 0.6, -0.2]],
      beach = (x, y, [a, b, c]) => new T.SphereGeometry(r, 26, 16).rotateY(PI + b).rotateX(a).rotateZ(c).translate(x, y, 0);
    return {
      size: [2 * half, 2 * r, rows[1] + 0.082],
      body: [
        slab(frame, 0.02, 0.0015, "#202126"),
        ...xs.flatMap((x) => rows.map((y) =>
          tint(new T.TorusGeometry(r + 0.0012, 0.0022, 5, 24).translate(x, y, 0.009), "#2b2c32")
        )),
        ball(0.0138, small[0], middle, 0.002, "#d8202a"),
        ball(0.0138, small[2], middle, 0.002, "#c98a1d"),
        ...xs.flatMap((x) => [-0.012, 0.012].map((s) => block(0.006, foot + 0.004, 0.03, x + s, foot / 2 + 0.002, 0, "#202126"))),
      ],
      boules: [0, 1].map((team) => [0, 1].flatMap((i) => rows.map((y, k) => beach(xs[2 * team + i], y, turns[4 * team + 2 * i + k])))),
    };
  },
  // The wooden case, left open so that everyone sees the chrome.
  "sac-coffret": () => {
    const [w, d, h] = [0.255, 0.172, 0.062], thick = 0.008, pale = "#e3c999", joint = "#c9a468", felt = "#2a2826", metal = "#c8cace",
      lean = 0.3,
      lid = [
        block(w, d, 0.005, 0, d / 2, -0.012, pale),
        block(w - 2 * thick, d - 2 * thick, 0.001, 0, d / 2, -0.009, felt),
        ...[-1, 1].flatMap((s) => [block(thick, d, 0.024, (s * (w - thick)) / 2, d / 2, 0, pale), block(w, thick, 0.024, 0, d / 2 + (s * (d - thick)) / 2, 0, pale)]),
      ].map((g) => g.rotateX(-lean).translate(0, h, -d / 2 - 0.004)),
      put = (x, z) => [x * 0.0745, h - 0.016, z * 0.038];
    return {
      size: [w, d, h],
      // What stands above, for the pictures.
      tall: h + d * Math.cos(lean),
      body: [
        block(w, 0.006, d, 0, 0.003, 0, pale),
        block(w - 2 * thick, 0.001, d - 2 * thick, 0, 0.0068, 0, felt),
        ...[-1, 1].flatMap((s) => [block(w, h, thick, 0, h / 2, (s * (d - thick)) / 2, pale), block(thick, h, d, (s * (w - thick)) / 2, h / 2, 0, pale)]),
        // Finger joints at the corners.
        ...[-1, 1].flatMap((s) => [0, 1, 2].map((i) => block(thick, 0.0095, 0.0006, (s * (w - thick)) / 2, 0.01 + i * 0.02, d / 2, joint))),
        ...lid,
        strap(0.05, 0, 0.014, 0.017, "#17181b").rotateX(PI / 2).translate(0, 0.033, d / 2),
      ],
      steel: [
        ...[-1, 0, 1].flatMap((x) => [-1, 1].map((z) => ball(0.0355, ...put(x, z), "#eef0f2"))),
        ...[-1, 1].flatMap((s) => [block(0.021, 0.022, 0.003, s * 0.054, 0.033, d / 2 + 0.0015, metal), block(0.017, 0.013, 0.004, s * 0.105, h - 0.007, d / 2 + 0.002, metal), block(0.02, 0.012, 0.004, s * 0.085, h, -d / 2 - 0.001, metal)]),
      ],
    };
  },
};

// `px`: width of the picture of the cloth. `env`: what the steel reflects, when the scene does not say.
export function bagModel(id, { px = 768, env = null } = {}) {
  const group = new T.Group(),
    look = pouches[id],
    solid = (geometry, options) => {
      const m = new T.Mesh(geometry, new T.MeshStandardMaterial(options));
      group.add(m);
      return m;
    };
  if (kits[id]) {
    const { size, tall, body, steel, boules, print } = kits[id]();
    solid(merged(body), { vertexColors: true, roughness: 0.62 });
    if (steel) solid(merged(steel), { vertexColors: true, roughness: 0.12, metalness: 1, envMap: env });
    boules?.forEach((balls, team) => group.add(new T.Mesh(merged(balls), bouleMaterial({ set: "plage", kit: 0, team }, env, px > 1000 ? 1024 : 512))));
    if (print) solid(print.geometry, { map: print.map, transparent: true, depthWrite: false, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    group.userData = { size, tall };
    return group;
  }
  if (!look) {
    const { geometry, flat, along } = sockBody(),
      { map, bumpMap } = cloth(flat, px, (c, size, relief) => paintSock(c, size, relief, along));
    // The cuff is open: its inside shows.
    solid(geometry, { map, bumpMap, bumpScale: 1.2, roughness: 0.95, side: T.DoubleSide });
    group.userData.size = [sock.long, 2 * sock.ball, 2 * sock.ball];
    return group;
  }
  const at = skin(look),
    { geometry, flat } = pouchBody(at, look.size),
    skinned = cloth(flat, px, (c, size, relief) => paintPouch(c, id, look, size, relief));
  solid(geometry, { map: skinned.map, bumpMap: skinned.bumpMap, bumpScale: 1.5, roughness: look.rough });
  solid(hardware(look, at), { vertexColors: true, roughness: 0.5 });
  group.userData.size = look.size;
  return group;
}

// The bags of a game, each one built when a player brings it, with its soft shadow.
export function createBags(scene, env) {
  const built = new Map(),
    plane = new T.PlaneGeometry(1, 1),
    canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const c = canvas.getContext("2d");
  c.filter = "blur(9px)";
  c.fillStyle = "#1c1216";
  c.beginPath();
  c.roundRect(24, 24, 80, 80, 22);
  c.fill();
  const shade = new T.MeshBasicMaterial({ map: new T.CanvasTexture(canvas), transparent: true, opacity: 0.62, depthWrite: false });
  shade.map.colorSpace = T.SRGBColorSpace;
  return {
    // `spots`: from lib/bag-spots.mjs. `lay(object, x, height, z)`: puts it on the ground. `drift`: way of the shadows.
    place(spots, lay, drift) {
      const here = new Set();
      for (const { seat, id, x, z, turn } of spots) {
        const key = `${seat}:${id}`;
        here.add(key);
        if (!built.has(key)) {
          const twin = [...built].find(([k]) => k.endsWith(":" + id))?.[1].bag,
            bag = twin ? twin.clone() : bagModel(id, { env }),
            shadow = new T.Mesh(plane, shade);
          scene.add(bag, shadow);
          built.set(key, { bag, shadow });
        }
        const { bag, shadow } = built.get(key),
          [long, wide, high] = bag.userData.size;
        bag.rotation.set(0, turn, 0);
        lay(bag, x, 0, z);
        shadow.rotation.set(-PI / 2, 0, turn);
        // The picture fades on its edges: 80 points out of 128 are the bag.
        shadow.scale.set(1.55 * (long + 0.25 * high * Math.abs(drift[0])), 1.6 * (wide + 0.5 * high * Math.abs(drift[1])), 1);
        lay(shadow, x + 0.3 * high * drift[0], 0.0065, z + 0.3 * high * drift[1]);
      }
      built.forEach(({ bag, shadow }, key) => (bag.visible = shadow.visible = here.has(key)));
    },
  };
}
