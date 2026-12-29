// The bags of the players in 3D, built here like the throwing rings: no file to fetch. Sizes in metres, on the ground at
// y = 0, the length along x, the front towards +z. Colors and seams follow the drawings approved by Julian.
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { decathlong, drawDecathlong } from "./brands.mjs";
import { logo } from "./obtus.mjs";

const PI = Math.PI,
  tau = 2 * PI,
  display = '"Lilita One"';
// `size`: length, width, height. `square`: how boxy, along and across. `lumps`: how much the three boules show.
const pouches = {
  "sac-boules": { size: [0.26, 0.1, 0.1], square: [4.5, 2.6], lumps: 0.05, top: "#f77fb4", front: "#ef4f97", zip: "#fff6e4", trim: "#ffd21f", handle: "#fff6e4", thin: true, weave: "vinyl", rough: 0.32 },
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
  } else if (kind === "vinyl") {
    // The candy stripes of a stall.
    for (let i = 0, step = w / 14; i < 14; i += 2) (c.fillStyle = "#fff6ee"), c.fillRect(x0 + (i + 0.5) * step, -h, step, h);
    dot(26, (x, y, r) => { c.strokeStyle = rgba(r > 0.5, 0.16); c.lineWidth = 0.7; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 8 * r - 4, y + 9); c.stroke(); });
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
  } else if (id === "sac-boules") {
    // A plate wide enough to be read from the other end of the fair.
    c.rotate(-0.05);
    for (const [color, x, y] of [["#6a1f86", 51, 20.5], ["#ffd21f", 48.5, 18]]) {
      c.fillStyle = color;
      c.beginPath();
      c.ellipse(0, 0, x, y, 0, 0, tau);
      c.fill();
    }
    c.font = `28px ${display}`;
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    c.fillStyle = "#6a1f86";
    c.fillText("Boules", 0, 9.5);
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
function hardware(id, { size: [long, wide, high], handle, thin, tab, zip, straps }, at) {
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
      const r = thin ? 0.0024 : 0.0042,
        [, y, z] = at(a, side * 0.64 * PI, 0.002),
        out = side * (wide / 2 + r);
      // The two halves lean on each other above the zip.
      parts.push(pipe([[-a, y - 0.008, z + side * 0.001], [-a, y + 0.012, out], [-0.84 * a, high + 0.006, 0.72 * out], [-0.4 * a, high + 0.021, 0.26 * out], [0.4 * a, high + 0.021, 0.26 * out], [0.84 * a, high + 0.006, 0.72 * out], [a, y + 0.012, out], [a, y - 0.008, z + side * 0.001]], r, handle));
      for (const x of [-a, a]) {
        const rivet = new T.SphereGeometry(thin ? 0.0045 : 0.0066, 12, 8);
        rivet.scale(1, 1, 0.55);
        rivet.translate(x, y - 0.008, z + side * r);
        parts.push(tint(rivet, thin ? "#ffd21f" : brass));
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
  if (id === "sac-boules") {
    // The ticket of the stall, still tied on.
    const paper = new T.BoxGeometry(0.03, 0.019, 0.0008),
      [, , z] = at(0.33 * long, PI / 2, 0.003);
    paper.rotateZ(-0.3);
    paper.translate(0.335 * long, 0.36 * high, z + 0.001);
    parts.push(tint(paper, "#8ee04a"));
    parts.push(pipe([[a, 0.72 * high, z + 0.002], [0.29 * long, 0.6 * high, z + 0.004], [0.31 * long, 0.42 * high, z + 0.002]], 0.0007, "#fff6e4", 8));
  }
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

const isWritten = () => document.fonts?.check(`28px ${display}`) ?? true;
// `px`: width of the picture of the cloth. `redraw`: called when a font that was late has arrived.
export function bagModel(id, { px = 768, redraw = () => {} } = {}) {
  const group = new T.Group(),
    look = pouches[id],
    solid = (geometry, options) => {
      const m = new T.Mesh(geometry, new T.MeshStandardMaterial(options));
      group.add(m);
      return m;
    };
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
  solid(hardware(id, look, at), { vertexColors: true, roughness: 0.5 });
  if (id === "sac-boules" && !isWritten())
    document.fonts.load(`28px ${display}`).then(() => { skinned.redraw(); redraw(); }, () => {});
  group.userData.size = look.size;
  return group;
}

// The bags of a game, each one built when a player brings it, with its soft shadow.
export function createBags(scene, redraw) {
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
            bag = twin ? twin.clone() : bagModel(id, { redraw }),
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
