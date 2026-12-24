// Scenery of a televised final at night. Described in docs/MISE-EN-SCENE.md.
// Positions are in metres on the court: x to the right, z from the first circle to the far line.
import { scoreShown } from "./game.mjs";
import { logo, yellow } from "./obtus.mjs";
import {
  blue as decathlongBlue,
  bottle,
  cochonnou,
  cochonnouRound,
  decathlong,
  drawBottle,
  drawCochonnou,
  drawCochonnouRound,
  drawDecathlong,
  drawOranginette,
  drawOranginetteFull,
  gingham,
  oranginette,
  oranginetteFull,
} from "./brands.mjs";
import * as T from "three";

const PI = Math.PI,
  tau = 2 * PI;
// Rows of the stands. Each seat is where a spectator sits: `y` is the height of the bench,
// `side` tells which way to look (-1 faces right, 1 faces left, 0 faces the thrower).
const rows = [
  { side: 1, count: 5 },
  { side: -1, count: 3 },
];
const step = { first: 3.5, depth: 0.78, rise: 0.4, low: 0.42, from: -1.4, to: 16.4 };
// The stand behind the far end, the one a phone always shows.
const end = { count: 5, first: 18.9, low: 0.95, from: -3.9, to: 4.9 };
const sides = rows.flatMap(({ side, count }) =>
  Array.from({ length: count }, (_, row) =>
    Array.from({ length: 30 }, (_, i) => ({
      x: side * (step.first + row * step.depth),
      y: step.low + row * step.rise,
      z: step.from + 0.45 + i * 0.58,
      side,
      row,
    })),
  ).flat(),
);
export const seats = [
  ...sides,
  ...Array.from({ length: end.count }, (_, row) =>
    Array.from({ length: 15 }, (_, i) => ({
      x: end.from + 0.35 + i * 0.58,
      y: end.low + row * step.rise,
      z: end.first + row * step.depth,
      side: 0,
      row,
    })),
  ).flat(),
];
// Parody sponsors: close enough to make a player smile, never the real name or logo.
export const sponsors = ["OBTUS", "DÉCATHLONG", "PASTAG TV", "COCHONNOU", "ORANGINETTE"];

function banner(w, h, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d"), w, h);
  const t = new T.CanvasTexture(canvas);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const type = (c, size, text, x, y, color, face = "900") => {
  c.font = `${face} ${size}px "Nunito Variable", Arial, sans-serif`;
  c.fillStyle = color;
  c.fillText(text, x, y);
};
// Draws a logo centered on x, y, as large as the given box allows.
function place(c, draw, box, x, y, w, h) {
  const size = Math.min(w / box.width, h / box.height);
  c.save();
  c.translate(x - (size * box.width) / 2, y - (size * box.height) / 2);
  c.scale(size, size);
  draw(c);
  c.restore();
}
function star(c, x, y, r, color) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * PI) / 5 - PI / 2,
      d = i % 2 ? r * 0.45 : r;
    c.lineTo(x + d * Math.cos(a), y + d * Math.sin(a));
  }
  c.fillStyle = color;
  c.fill();
}

function stadium({ make, box, tube, ground, material, plain, fixed }) {
  const metal = material("#8f98a3", { metalness: 0.5, roughness: 0.5 }),
    dark = material("#20242c"),
    stand = material("#262a33"),
    bench = material("#3f4550"),
    foam = material("#2a3fb4", { roughness: 0.75 }),
    white = material("#f4f1ea"),
    red = material("#d2292f"),
    blue = material("#1f45a8"),
    gold = material("#f0c75a", { metalness: 0.7, roughness: 0.3 }),
    palm = material("#b09a78"),
    leaf = material("#33502f", { side: T.DoubleSide });
  const night = plain("#151823", { transparent: true, opacity: 0.84, depthWrite: false });

  // Outside the lit court, the ground falls into the dark.
  for (const s of [-1, 1]) ground(s * 12.7, 7.5, 20, 60, night, 0.002);
  ground(0, 26.4, 5.4, 20, night, 0.002);
  ground(0, -11.4, 5.4, 20, night, 0.002);

  // Padded border around the court, with the sponsors on its inner face.
  const strip = banner(2048, 96, (c, w, h) => {
    c.fillStyle = "#2a3fb4";
    c.fillRect(0, 0, w, h);
    c.textBaseline = "middle";
    c.textAlign = "center";
    sponsors.forEach((name, i) => {
      const x = ((i + 0.5) * w) / sponsors.length;
      if (name === "DÉCATHLONG") {
        c.fillStyle = "#fff";
        c.fillRect(x - 174, 6, 348, h - 12);
        place(c, drawDecathlong, decathlong, x, h / 2 - 2, 326, h - 20);
      } else if (name === "COCHONNOU") {
        gingham(c, x - 174, 6, 348, h - 12, 14);
        place(c, drawCochonnou, cochonnou, x, h / 2, 336, h - 16);
      } else if (name === "ORANGINETTE") {
        c.fillStyle = "#fff";
        c.fillRect(x - 174, 6, 348, h - 12);
        place(c, drawOranginette, oranginette, x - 24, h / 2, 284, h - 16);
        place(c, drawBottle, bottle, x + 142, h / 2, 60, h - 20);
      } else type(c, 50, name, x, h / 2 + 3, "#f7f5ef");
      star(c, (i * w) / sponsors.length, h / 2, 26, "#f7f5ef");
    });
  });
  strip.wrapS = T.RepeatWrapping;
  const along = strip.clone();
  along.repeat.set(3.4, 1);
  const lit = plain("#e8e6f2", { map: along });
  for (const s of [-1, 1]) {
    box(s * 2.62, 0.12, 7.5, 0.24, 0.24, 17.2, foam);
    const face = make(new T.PlaneGeometry(17.2, 0.2), lit, s * 2.495, 0.12, 7.5);
    face.rotation.y = (-s * PI) / 2;
  }
  const across = plain("#e8e6f2", { map: strip });
  for (const [z, turn] of [
    [16.1, 0],
    [-1.1, PI],
  ]) {
    box(0, 0.12, z, 5.48, 0.24, 0.24, foam);
    const face = make(
      new T.PlaneGeometry(5, 0.2),
      across,
      0,
      0.12,
      z + (turn ? 0.125 : -0.125),
    );
    face.rotation.y = turn;
  }

  // Stands: a long one on the right, a lower one on the left.
  const length = step.to - step.from,
    middle = (step.to + step.from) / 2;
  for (const { side, count } of rows)
    for (let row = 0; row < count; row++) {
      const x = side * (step.first + row * step.depth),
        y = step.low + row * step.rise;
      box(x, y - 0.03, middle, 0.36, 0.06, length, bench);
      box(x + side * 0.38, (y - 0.04) / 2, middle, 0.42, y - 0.04, length, stand);
    }

  const wide = end.to - end.from,
    centre = (end.to + end.from) / 2;
  box(centre, end.low / 2 - 0.05, end.first - 0.62, wide, end.low - 0.1, 0.06, stand);
  for (let row = 0; row < end.count; row++) {
    const z = end.first + row * step.depth,
      y = end.low + row * step.rise;
    box(centre, y - 0.03, z, wide, 0.06, 0.36, bench);
    box(centre, (y - 0.04) / 2, z + 0.38, wide, y - 0.04, 0.42, stand);
  }

  // Crowd barriers and their covers, at both ends.
  const cover = (color, big, small, ink = "#fff", drawing = null) =>
    plain("#dcd8e4", {
      map: banner(1024, 400, (c, w, h) => {
        c.fillStyle = color;
        c.fillRect(0, 0, w, h);
        c.globalAlpha = 0.1;
        for (let i = 0; i < 9; i++) star(c, 60 + i * 120, i % 2 ? 90 : 320, 46, "#fff");
        c.globalAlpha = 1;
        c.textAlign = "center";
        c.textBaseline = "middle";
        if (drawing) {
          drawing(c, w, h);
          type(c, 50, small, w / 2, h * 0.85, ink, "700");
          return;
        }
        let size = 150;
        c.font = `900 ${size}px "Nunito Variable", Arial, sans-serif`;
        size = Math.min(size, (size * w * 0.88) / c.measureText(big).width);
        type(c, size, big, w / 2, h * 0.44, ink);
        type(c, 58, small, w / 2, h * 0.77, ink, "700");
      }),
    });
  const covers = [
    cover("#5c2d86", "MASSILIA", "MÉDITERRANÉE MÉGALOPOLE"),
    cover("#17181c", "OBTUS", "LA BOULE QUI RÉFLÉCHIT PAS", yellow, (c, w, h) => {
      const size = (h * 0.6) / logo.height;
      c.save();
      c.translate(w / 2 - (size * logo.width) / 2, h * 0.09);
      c.scale(size, size);
      c.fillStyle = yellow;
      c.fill(new Path2D(logo.path), "evenodd");
      c.restore();
    }),
    cover("#1d3f9c", "VIEUX-PORT", "VILLE DE LA SARDINE"),
  ];
  // Behind the thrower, the sponsors with a full logo.
  const sheet = (draw) => plain("#dcd8e4", { map: banner(1024, 400, draw) });
  const behind = [
    sheet((c, w, h) => {
      gingham(c, 0, 0, w, h, 50);
      c.fillStyle = "#fff";
      c.fillRect(200, 0, w - 400, h);
      place(c, drawCochonnouRound, cochonnouRound, w / 2 + 20, h / 2, 600, h - 16);
    }),
    sheet((c, w, h) => {
      c.fillStyle = "#fff";
      c.fillRect(0, 0, w, h);
      place(c, drawOranginetteFull, oranginetteFull, w / 2, h / 2, w * 0.9, h - 20);
    }),
    sheet((c, w, h) => {
      c.fillStyle = "#fff";
      c.fillRect(0, 0, w, h);
      place(c, drawDecathlong, decathlong, w / 2, h * 0.4, w * 0.9, h);
      c.textAlign = "center";
      c.textBaseline = "middle";
      type(c, 62, "À FOND LA BOULE", w / 2, h * 0.77, decathlongBlue, "800");
    }),
  ];
  for (const [z, turn] of [
    [16.75, 0],
    [-1.75, PI],
  ])
    for (let i = -1; i <= 1; i++) {
      const x = i * 2.1,
        near = z + (turn ? 0.03 : -0.03);
      const hung = make(new T.PlaneGeometry(1.98, 0.8), (turn ? behind : covers)[i + 1], x, 0.6, near);
      hung.rotation.y = turn;
      box(x, 1.06, z, 2.06, 0.04, 0.04, metal);
      for (const e of [-1, 1]) box(x + e * 1.02, 0.54, z, 0.04, 1.06, 0.04, metal);
    }

  // The club's hand-turned score board. It shows the real score, in the team colors, once the boules have stopped.
  let shown = "";
  const cards = banner(512, 256, () => {});
  const board = plain("#fffdf6", { map: cards });
  function setScore([left, right]) {
    const text = left + " " + right;
    if (text === shown) return;
    shown = text;
    const c = cards.image.getContext("2d");
    c.fillStyle = "#2b2f38";
    c.fillRect(0, 0, 512, 256);
    c.textAlign = "center";
    c.textBaseline = "middle";
    [left, right].forEach((n, i) => {
      c.fillStyle = "#fffdf6";
      c.fillRect(14 + i * 246, 14, 238, 228);
      type(c, 190, String(n), 133 + i * 246, 138, i ? "#c83d10" : "#0b63b8", "800");
    });
    cards.needsUpdate = true;
  }
  setScore([0, 0]);
  for (const [x, z, turn] of [
    [-1.75, 16.68, 0],
    [1.75, -1.68, PI],
  ]) {
    const panel = make(new T.PlaneGeometry(0.92, 0.46), board, x, 1.36, z);
    panel.rotation.y = turn;
    box(x, 1.36, z + (turn ? -0.03 : 0.03), 0.98, 0.52, 0.04, dark);
  }

  // Draped tables and the trophy, behind the far end.
  [blue, white, red].forEach((m, i) => {
    const x = 0.75 + i * 0.85;
    tube(x, 0.55, 17.7, 0.36, 0.3, 1.1, m, 20);
  });
  tube(1.6, 1.14, 17.7, 0.13, 0.15, 0.08, dark, 16);
  tube(1.6, 1.25, 17.7, 0.035, 0.07, 0.16, gold, 16);
  tube(1.6, 1.5, 17.7, 0.17, 0.05, 0.36, gold, 20);
  for (const s of [-1, 1]) {
    const handle = make(new T.TorusGeometry(0.1, 0.018, 8, 18), gold, 1.6 + s * 0.17, 1.55, 17.7);
    fixed.push(handle);
  }

  // Referees' and commentators' tents.
  for (const [x, z] of [
    [-5.9, 19.2],
    [3.9, -4.4],
  ]) {
    const roof = make(new T.ConeGeometry(2.1, 0.85, 4), white, x, 2.85, z);
    roof.rotation.y = PI / 4;
    fixed.push(roof);
    box(x, 2.33, z, 2.97, 0.24, 2.97, white);
    for (const a of [-1, 1])
      for (const b of [-1, 1]) box(x + a * 1.42, 1.2, z + b * 1.42, 0.05, 2.4, 0.05, metal);
  }
  // Palm trees behind the ends.
  for (const [x, z] of [
    [-8.4, 18.5],
    [6.4, 19.6],
    [-5.2, -4.8],
  ]) {
    tube(x, 1.9, z, 0.15, 0.22, 3.8, palm);
    for (let i = 0; i < 9; i++) {
      const a = (i * 2 * PI) / 9,
        frond = make(new T.ConeGeometry(0.2, 1.7, 4), leaf, x + 0.7 * Math.cos(a), 3.75, z + 0.7 * Math.sin(a));
      frond.rotation.set(0, a, -PI / 2 - 0.42, "YXZ");
      frond.scale.z = 0.25;
      fixed.push(frond);
    }
  }

  // Lighting rigs: dark towers, a beam, white floodlights and their halo.
  const lamp = plain("#ffffff"),
    halo = new T.SpriteMaterial({
      map: banner(128, 128, (c) => {
        const g = c.createRadialGradient(64, 64, 2, 64, 64, 64);
        g.addColorStop(0, "#fffdf0ff");
        g.addColorStop(0.18, "#fff3d0b0");
        g.addColorStop(0.5, "#ffe9b42a");
        g.addColorStop(1, "#ffe9b400");
        c.fillStyle = g;
        c.fillRect(0, 0, 128, 128);
      }),
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    });
  const bulbs = [];
  for (const z of [-3.2, 18.2]) {
    for (const x of [-7.1, 7.1]) {
      for (const dx of [-0.14, 0.14]) box(x + dx, 2.6, z, 0.05, 5.2, 0.05, dark);
      for (let y = 0.4; y < 5; y += 0.46) box(x, y, z, 0.3, 0.03, 0.03, dark, y % 2 > 1 ? 0.6 : -0.6);
    }
    box(0, 5.15, z, 14.5, 0.09, 0.09, dark);
    box(0, 4.88, z, 14.5, 0.05, 0.05, dark);
    for (let x = -5.6; x <= 5.7; x += 1.6) {
      box(x, 4.68, z, 0.34, 0.26, 0.2, dark);
      const face = make(new T.CircleGeometry(0.12, 16), lamp, x, 4.66, z + (z > 0 ? -0.11 : 0.11));
      face.rotation.y = z > 0 ? 0 : PI;
      const glow = new T.Sprite(halo);
      glow.position.set(x, 4.66, -(z + (z > 0 ? -0.2 : 0.2)));
      glow.scale.setScalar(1.5);
      bulbs.push(glow);
    }
  }

  // Pennants strung across both ends and along the stands.
  const flags = ["#e2332d", "#f6c414", "#2f7fe0", "#1fa35b", "#e94f9b"].map((color) =>
    plain(color, { side: T.DoubleSide }),
  );
  const shape = new T.BufferGeometry();
  shape.setAttribute(
    "position",
    new T.Float32BufferAttribute([-0.11, 0, 0, 0.11, 0, 0, 0, -0.27, 0], 3),
  );
  shape.setAttribute("normal", new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  shape.setAttribute("uv", new T.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2));
  const cord = new T.LineBasicMaterial({ color: 0x5b5f6b }),
    cords = [];
  function garland(x0, z0, x1, z1, y, sag) {
    const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.36),
      turn = Math.atan2(z1 - z0, x1 - x0),
      pts = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        px = x0 + (x1 - x0) * u,
        pz = z0 + (z1 - z0) * u,
        py = y - sag * 4 * u * (1 - u);
      pts.push(new T.Vector3(px, py, -pz));
      const flag = make(shape, flags[i % flags.length], px, py, pz);
      flag.rotation.y = turn;
      fixed.push(flag);
    }
    cords.push(new T.Line(new T.BufferGeometry().setFromPoints(pts), cord));
  }
  garland(-7, 17.6, 7, 17.6, 4.1, 0.9);
  garland(-7, 18, 7, 18, 4.7, 0.8);
  garland(-7, -2.8, 7, -2.8, 4.1, 0.9);
  for (const s of [-1, 1]) garland(s * 7, -3, s * 7, 18, 4.6, 0.7);

  return { setScore, extras: [...bulbs, ...cords] };
}

// Deux places du premier rang par habitué, pour pouvoir lever les bras.
const front = [-1, 1].flatMap((side) =>
  [5, 9, 13].map((z) => [side * step.first, z, -side * PI / 2, step.low]),
);
export const finale = {
  supporters: [
    [-0.69, 17.41, 0.08], [0.37, 17.18, -0.12], [2.81, 17.2, -0.35], [-2.93, 17.45, 0.34],
    ...front,
    ...seats.filter((s) => !front.some(([x, z]) => s.x === x && Math.abs(s.z - z) < .74))
      .map(({ x, y, z, side, row }) => [x - side * .06, z - (side ? 0 : .06), -side * PI / 2, y, row]),
  ],
  towel: { x: -2.62, z: 8.7, side: -1, width: 0.24, height: 0.24 },
  lights(target) {
    // Floodlights at both ends, stronger behind the thrower.
    const main = new T.DirectionalLight("#fff6e4", 2.1),
      back = new T.DirectionalLight("#e6eeff", 1.1);
    main.position.set(4, 8, 5);
    back.position.set(-5, 7, -9);
    target.add(main, back, new T.HemisphereLight("#c9d6f2", "#8d7d68", 1.25));
  },
  // What the boules reflect.
  sky(c, w, h) {
    const g = c.createLinearGradient(0, 0, 0, h);
    for (const [v, col] of [
      [0, "#0b1022"],
      [0.3, "#1b2340"],
      [0.46, "#2c3044"],
      [0.5, "#4a4038"],
      [0.54, "#b9ab95"],
      [0.75, "#d8cbb4"],
      [1, "#8f8370"],
    ])
      g.addColorStop(v, col);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    // The crowd, then the rows of floodlights.
    for (let i = 0; i < 140; i++) {
      c.fillStyle = ["#7d8aa8", "#a34a42", "#d8d4cc", "#3b4a78", "#c79a4a"][i % 5];
      c.fillRect(i * 7.4, 218 + 9 * Math.sin(i * 2.3), 5, 24);
    }
    c.fillStyle = "#fffdf2";
    for (const x of [130, 385, 640, 895])
      for (let i = -3; i <= 3; i++) {
        c.beginPath();
        c.arc(x + i * 26, 118, 9, 0, tau);
        c.fill();
      }
  },
  build(tools) {
    const { box, ground, plain, arena, texture, bitmap, seeded, redraw, engine } = tools;
    // Pale gravel under floodlights: the sand, with most of its orange taken out.
    const floorTex = texture(bitmap(1024, 1024, () => {}));
    const sandImage = new Image();
    sandImage.onload = () => {
      const c = floorTex.image.getContext("2d", { willReadFrequently: true }),
        grain = seeded(7);
      // Rolled and swept: the stones of the photo melt into an even ground.
      c.drawImage(sandImage, 0, 0, 1024, 1024);
      c.globalAlpha = 0.6;
      c.imageSmoothingQuality = "high";
      const small = bitmap(48, 48, (s) => {
        s.imageSmoothingQuality = "high";
        s.drawImage(sandImage, 0, 0, 48, 48);
      });
      c.drawImage(small, 0, 0, 1024, 1024);
      c.globalAlpha = 1;
      const pixels = c.getImageData(0, 0, 1024, 1024),
        d = pixels.data;
      for (let i = 0; i < d.length; i += 4) {
        const grey = 0.4 * d[i] + 0.45 * d[i + 1] + 0.15 * d[i + 2] + (grain() - 0.5) * 26;
        d[i] = 0.2 * d[i] + 0.8 * grey + 4;
        d[i + 1] = 0.2 * d[i + 1] + 0.8 * grey - 6;
        d[i + 2] = 0.2 * d[i + 2] + 0.8 * grey - 22;
      }
      c.putImageData(pixels, 0, 0);
      floorTex.needsUpdate = true;
      redraw();
    };
    sandImage.src = "/sand.webp";
    floorTex.wrapS = floorTex.wrapT = T.MirroredRepeatWrapping;
    floorTex.anisotropy = Math.min(8, engine.capabilities.getMaxAnisotropy());
    floorTex.repeat.set(14, 18);
    ground(0, 7.5, 40, 50, plain("#ffffff", { map: floorTex }), 0);
    const stripe = plain("#f6f2e4");
    for (const s of [-1, 1]) box(s * 2, 0.007, 7.5, 0.018, 0.012, 15, stripe);
    for (const z of [0, 15]) box(0, 0.01, z, 4.01, 0.015, 0.023, stripe);
    const { setScore, extras } = stadium(tools);
    arena.add(...extras);
    return { update: ({ g, rolling }) => setScore(scoreShown(g, rolling)) };
  },
};
