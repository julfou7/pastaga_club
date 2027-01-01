// Gear on the ground: the throwing ring, of OBTUS or of its rival, and the towel of OBTUS. Sizes in metres.
import * as T from "three";
import { inner, outer, rings } from "./rings.mjs";
import { mark as ms, msMark } from "./ms-pastaga.mjs";
import { logo, oldLogo } from "./obtus.mjs";

const tau = 2 * Math.PI,
  mid = (inner + outer) / 2,
  half = (outer - inner) / 2;

// Draws a logo centered on the canvas, `h` pixels high. `paper` fills the inside of the old oval.
function draw(c, kind, x, y, h, ink, paper) {
  c.save();
  c.translate(x, y);
  if (kind === "ms") {
    c.scale(h / ms.height, h / ms.height);
    c.translate(-ms.x - ms.width / 2, -ms.y - ms.height / 2);
    msMark(c, ink);
    c.restore();
    return;
  }
  c.fillStyle = ink;
  const old = kind === "old",
    { width, height, path } = old ? oldLogo : logo,
    scale = h / (old ? 2 * oldLogo.edge[1] : height);
  c.scale(scale, scale);
  if (old)
    for (const [size, color] of [[oldLogo.edge, ink], [oldLogo.oval, paper]]) {
      c.beginPath();
      c.ellipse(0, 0, ...size, 0, 0, tau);
      c.fillStyle = color;
      c.fill();
    }
  c.fillStyle = ink;
  c.translate(-width / 2, -height / 2);
  c.fill(new Path2D(path), "evenodd");
  c.restore();
}
function picture(w, h, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext("2d"));
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}
const bevel = { bevelThickness: 0.0012, bevelSize: 0.0012, bevelOffset: -0.0012, bevelSegments: 2 };

// Lies in the xy plane, the far side of the ring towards +y, the ground at z = 0.
export function ringModel(id) {
  const { fold, colors, marks, logo: kind, ink } = rings[id],
    group = new T.Group(),
    plastic = (color) => new T.MeshStandardMaterial({ color, roughness: 0.5 });
  const shade = new T.Mesh(
    new T.RingGeometry(inner - 0.004, outer + 0.006, 96),
    new T.MeshBasicMaterial({ color: "#39213a", transparent: true, opacity: 0.3, depthWrite: false }),
  );
  shade.position.set(-0.007, 0.005, -0.001);
  group.add(shade);

  let top;
  if (fold) {
    // Eight arcs joined by rivets, one over the other in turn.
    const thick = 0.0035,
      step = tau / 8,
      materials = new Map(),
      arc = new T.Shape();
    const [from, to] = [Math.PI / 2 - step / 2, Math.PI / 2 + step / 2];
    arc.absarc(0, 0, outer, from, to, false);
    arc.absarc(mid * Math.cos(to), mid * Math.sin(to), half, to, to + Math.PI, false);
    arc.absarc(0, 0, inner, to, from, true);
    arc.absarc(mid * Math.cos(from), mid * Math.sin(from), half, from + Math.PI, from + tau, false);
    const piece = new T.ExtrudeGeometry(arc, { depth: thick - 0.0024, curveSegments: 14, ...bevel }),
      rivet = new T.CylinderGeometry(0.0036, 0.0042, 0.0016, 14),
      steel = new T.MeshStandardMaterial({ color: "#b9bcc0", roughness: 0.35, metalness: 0.6 });
    top = 2 * thick;
    colors.forEach((color, i) => {
      if (!materials.has(color)) materials.set(color, plastic(color));
      const part = new T.Mesh(piece, materials.get(color));
      part.rotation.z = -i * step;
      part.position.z = 0.0012 + (i % 2 ? 0 : thick);
      const pin = new T.Mesh(rivet, steel),
        a = Math.PI / 2 - (i + 0.5) * step;
      pin.rotation.x = Math.PI / 2;
      pin.position.set(mid * Math.cos(a), mid * Math.sin(a), top + 0.0006);
      group.add(part, pin);
    });
  } else {
    top = 0.006;
    const band = new T.Shape().absarc(0, 0, outer, 0, tau, false);
    band.holes.push(new T.Path().absarc(0, 0, inner, 0, tau, true));
    const hoop = new T.Mesh(
      new T.ExtrudeGeometry(band, { depth: top - 0.0024, curveSegments: 72, ...bevel }),
      plastic(colors[0]),
    );
    hoop.position.z = 0.0012;
    group.add(hoop);
  }

  const old = kind === "old",
    h = old ? 0.027 : 0.024,
    ratio = old ? oldLogo.edge[0] / oldLogo.edge[1] : kind === "ms" ? ms.width / ms.height : logo.width / logo.height,
    label = new T.PlaneGeometry(h * ratio, h),
    print = new T.MeshStandardMaterial({
      map: picture(128 * ratio, 128, (c) =>
        draw(c, kind, 64 * ratio, 64, 126, ink, colors[0]),
      ),
      roughness: 0.5,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
  for (const i of marks) {
    const a = (i * tau) / 8,
      mark = new T.Mesh(label, print);
    mark.position.set(mid * Math.sin(a), mid * Math.cos(a), top + 0.0004);
    mark.rotation.z = -a;
    group.add(mark);
  }
  return group;
}

// A dark green towel thrown over the edge of the piste. `side` is 1 on the right, -1 on the left;
// `x`, `width` and `height` are those of the edge.
export function towel({ x, z, side, width, height }) {
  const long = 0.36,
    gap = 0.006,
    drop = height - 0.02,
    wide = width + 2 * gap,
    total = 2 * drop + wide,
    rows = 40,
    geometry = new T.PlaneGeometry(1, 1, 8, rows),
    { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i),
      // From the hem on the court side, up, across, then down the other side.
      s = uv.getY(i) * total,
      over = Math.min(Math.max(s - drop, 0), wide),
      down = s < drop ? drop - s : Math.max(0, s - drop - wide),
      fold = 0.004 * Math.sin(u * 13) * (down / drop);
    position.setXYZ(
      i,
      x + side * (over - wide / 2) - (s < drop ? side : -side) * Math.abs(fold),
      height + gap - down,
      // Seen from the court, the text reads from left to right.
      -(z - side * (u - 0.5) * long),
    );
  }
  geometry.computeVertexNormals();
  const W = 512,
    H = Math.round((W * total) / long),
    pixel = H / total;
  const cloth = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    roughness: 1,
    map: picture(W, H, (c) => {
      c.fillStyle = "#12483f";
      c.fillRect(0, 0, W, H);
      // Terry cloth, then the flat woven hems.
      for (let y = 0; y < H; y += 5)
        for (let i = 0; i < W; i += 5) {
          c.fillStyle = (i * 7 + y * 13) % 3 ? "#0e3b3455" : "#2b6b5e55";
          c.fillRect(i, y, 3, 3);
        }
      c.fillStyle = "#0c352f";
      c.fillRect(0, 0, W, 16);
      c.fillRect(0, H - 16, W, 16);
      draw(c, "old", W / 2, H - (drop / 2) * pixel, Math.min(0.075, drop * 0.55) * pixel, "#f6f4ec", "#12483f");
    }),
  });
  return new T.Mesh(geometry, cloth);
}
