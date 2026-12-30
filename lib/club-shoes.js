import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { logo } from "./obtus.mjs";

// Millimetres from the ankle projection. +z points towards the toes.
// Sections: length, half-width, top of the upper above the floor.
const last = [
  [-71, 0, 77],
  [-68, 19, 92],
  [-59, 33, 98],
  [-44, 43, 99],
  [-21, 47, 98],
  [2, 48, 99],
  [28, 48, 103],
  [52, 49, 107],
  [76, 52, 98],
  [99, 55, 86],
  [122, 56, 74],
  [144, 55, 66],
  [167, 52, 63],
  [185, 46, 59],
  [199, 34, 53],
  [207, 20, 45],
  [211, 0, 33],
];
const black = 0x171922,
  sand = 0xd4ad71,
  milk = 0xffeed1;
const V = (...xyz) => new T.Vector3(...xyz);
export const clubShoe = (id) => id === "bouliste" || id === "obtus";

function print(kind) {
  if (typeof document === "undefined") return null;
  const surface = document.createElement("canvas");
  surface.width = 512;
  surface.height = 128;
  const c = surface.getContext("2d");
  if (kind === "mesh" || kind === "linen") {
    const mesh = kind === "mesh";
    c.fillStyle = mesh ? "#32333a" : "#154077";
    c.fillRect(0, 0, 512, 128);
    for (let y = 0; y < 128; y += 4)
      for (let x = 0; x < 512; x += 4) {
        c.fillStyle = mesh ? "#0e1114" : "#0b234f";
        c.fillRect(x + (y % 8) / 2, y, 2, mesh ? 3 : 2);
        c.fillStyle = mesh ? "#595961" : "#3f6392";
        c.fillRect(x + (y % 8) / 2, y + 3, 2, 1);
      }
  } else if (kind === "obtus") {
    c.fillStyle = "#101216";
    c.fillRect(0, 0, 512, 128);
    c.translate(116, 6);
    c.scale(1.63, 1.44);
    c.fillStyle = "#fffbe7";
    c.fill(new Path2D(logo.path), "evenodd");
  } else if (kind === "metre") {
    c.fillStyle = "#08295a";
    c.fillRect(0, 0, 512, 128);
    c.fillStyle = "#fff4d5";
    c.font = "bold 38px sans-serif";
    c.textAlign = "center";
    for (let n = 0; n <= 100; n++) {
      c.fillRect(15 + 4.8 * n, 0, n % 5 ? 2 : 4, n % 10 ? (n % 5 ? 25 : 47) : 66);
      if (n % 10 === 0) c.fillText(n / 10, 16 + n * 4.8, 107, 30);
    }
  } else {
    c.fillStyle = "#c09969";
    c.fillRect(0, 0, 512, 128);
    for (let i = -1; i < 34; i++)
      for (let j = 0; j < 4; j++) {
        c.strokeStyle = "#805c39";
        c.lineWidth = 15;
        c.beginPath();
        c.moveTo(i * 16, 32 * j);
        c.lineTo(i * 16 + (j % 2 ? 18 : -18), 32 * j + 32);
        c.stroke();
        c.strokeStyle = "#efcb8d";
        c.lineWidth = 11;
        c.stroke();
        c.strokeStyle = "#ffe2af";
        c.lineWidth = 3;
        c.stroke();
      }
  }
  const map = new T.CanvasTexture(surface);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  if (kind === "corde") {
    map.wrapS = T.RepeatWrapping;
    map.repeat.x = 4;
  }
  return map;
}

export function shoesOn(group, style, left, ankleY) {
  const sport = style === "obtus",
    sign = left ? 1 : -1,
    parts = new Map(),
    upper = sport ? "mesh" : "linen";
  const shoe = new T.Group();
  group.add(shoe);
  shoe.name = style + (left ? "-g" : "-d");
  shoe.scale.setScalar(0.001);
  shoe.position.y = -ankleY - 0.016;
  const add = (color, geo) => {
    if (!parts.has(color)) parts.set(color, []);
    parts.get(color).push(geo);
  };
  const cord = (color, path, r, closed = false) =>
    add(
      color,
      new T.TubeGeometry(
        new T.CatmullRomCurve3(
          path.map((p) => V(...p)),
          closed,
        ),
        Math.max(8, 2 * path.length),
        r,
        6,
        closed,
      ),
    );
  const box = (color, x, y, z, w, h, d, angle = 0) => add(color, new T.BoxGeometry(w, h, d).rotateX(angle).translate(x, y, z));
  const label = (color, x, y, z, w, h) => add(color, new T.PlaneGeometry(w, h).rotateY((sign * Math.PI) / 2).translate(x, y, z));
  // Loft a rounded shell, with its own toe spring and heel counter.
  function shell(color, low, high, width, start = 0, end = last.length - 1, cloth = false) {
    const pos = [],
      uv = [],
      indices = [];
    for (let j = start; j <= end; j++) {
      const [z, w, h] = last[j],
        rise = Math.max(0, z - 151) ** 2 * 0.003;
      for (let i = 0; i <= 24; i++) {
        const a = (2 * Math.PI * i) / 24,
          t = (1 - Math.cos(a)) / 2;
        const r = cloth ? Math.pow(t, 0.76) : t;
        const x = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** (cloth ? 0.54 : 0.17) * w * width;
        const top = cloth ? h + high + (sport ? 5 : 0) : high;
        pos.push(x, low + (top - low) * r + rise * (cloth ? 1 - t : 1), z);
        uv.push((z + 71) / 282, i / 24);
        if (i && j > start) {
          const k = (j - start) * 25 + i;
          indices.push(k - 26, k - 1, k, k - 26, k, k - 25);
        }
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    add(color, geo);
  }
  shell(sport ? 0x111217 : 0x835434, 0, 10, 1.03);
  shell(sport ? 0xe8e5d9 : "corde", 7, sport ? 29 : 24, 1.06);
  shell(upper, 12, 0, 1, 0, last.length - 1, true);
  for (const side of [-1, 1]) {
    const edge = last.map(([z, w]) => [w * side * 1.04, (sport ? 26 : 23) + Math.max(0, z - 151) ** 2 * 0.003, z]);
    cord(sport ? 0x585963 : milk, edge, 1.5);
  }
  const rim = Array.from({ length: 28 }, (_, i) => {
    const a = (i * Math.PI) / 14;
    return [42 * Math.sin(a), 94 + 5 * Math.cos(a), -5 + 52 * Math.cos(a)];
  });
  cord(sport ? black : milk, rim, sport ? 6 : 3, true);
  if (sport) {
    shell(black, 15, 2, 1.035, 0, 4, true);
    shell(0x12141a, 16, 2, 1.035, 12, 16, true);
    box(black, 0, 98, 78, 56, 11, 91, 0.44);
    for (let i = 0; i < 6; i++) {
      const z = 46 + 13 * i,
        y = 119 - i * 6;
      for (const s of [-1, 1])
        cord(
          0x555761,
          [
            [s * 27, y - 5, z],
            [0, y + 1, z + 5],
            [-s * 27, y - 10, z + 10],
          ],
          2.6,
        );
    }
    for (const s of [-1, 1])
      cord(
        black,
        [
          [s * 28, 108, 38],
          [s * 31, 96, 79],
          [s * 29, 75, 124],
        ],
        4.8,
      );
    label("obtus", sign * 55.5, 56, 61, 83, 32);
    box(0xe9b838, 0, 72, -70, 32, 5, 4);
  } else {
    // Reinforced pocket with a wooden jack on the right, magnetic lifter on the left.
    const x = sign * 54;
    // Rolled pocket edge and curved canvas belly.
    const contour = [
      [-29, 72],
      [-28, 41],
      [-23, 32],
      [-15, 28],
      [15, 28],
      [23, 32],
      [28, 41],
      [29, 72],
    ];
    const pouch = new T.Shape();
    contour.forEach(([a, b], i) => (i ? pouch.lineTo(a, b) : pouch.moveTo(a, b)));
    pouch.closePath();
    const bag = new T.ExtrudeGeometry(pouch, { depth: 19, bevelSegments: 3, bevelSize: 2, bevelThickness: 3 });
    bag.rotateY((sign * Math.PI) / 2).translate(sign * 43, 0, -4);
    add(0x234d81, bag);
    cord(
      milk,
      contour.map(([z, y]) => [sign * 65, y, z - 4]),
      1.2,
    );
    cord(
      sand,
      [
        [sign * 64, 73, -34],
        [sign * 67, 71, -4],
        [sign * 64, 73, 26],
      ],
      2,
    );
    for (let i = 0; i < 3; i++) box([0x2685d4, milk, 0xea4734][i], sign * 66, 50, i * 6 - 10, 2, 9, 6);
    if (left) {
      add(0xbcc4cc, new T.CylinderGeometry(11, 11, 17, 20).translate(x, 78, -4));
      cord(
        0xf04c31,
        [
          [x, 86, -4],
          [x, 99, -16],
          [x, 104, -4],
          [x, 99, 9],
          [x, 86, -4],
        ],
        2.7,
      );
      label("metre", sign * 57, 42, 99, 100, 21);
    } else {
      add(0xff9825, new T.SphereGeometry(15, 24, 16).translate(x, 80, -4));
      add(0x722e1c, new T.TorusGeometry(14.9, 0.8, 6, 28).rotateX(1.3).translate(x, 80, -4));
    }
    for (const side of [-1, 1]) {
      for (let i = 3; i < 15; i++) {
        const [z, w] = last[i];
        const base = 22 + Math.max(0, z - 151) ** 2 * 0.003;
        cord(
          milk,
          [
            [side * w * 1.05, base - 3, z - 3],
            [side * w * 1.07, base, z],
            [side * w * 0.99, base + 6, z + 3],
          ],
          1,
        );
      }
    }
    for (let i = 0; i < 3; i++) box([0x258ada, milk, 0xec4337][i], 0, 87, 95 + 5 * i, 22, 3, 5, 0.4);
  }
  // Batch sewing details by finish. All generated resources belong to this fitting.
  for (const [color, pieces] of parts) {
    const map = typeof color === "string" ? print(color) : null;
    const mat = new T.MeshStandardMaterial({ color: typeof color === "string" ? 0xffffff : color, side: T.DoubleSide, map, roughness: 0.83 });
    const merged = pieces.length === 1 ? pieces[0] : mergeGeometries(pieces);
    if (pieces.length > 1) for (const p of pieces) p.dispose();
    const mesh = new T.Mesh(merged, mat);
    mesh.userData.shoe = true;
    shoe.add(mesh);
  }
  return shoe;
}
