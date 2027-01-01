import * as T from "three";
import { kits } from "./physics.mjs";
import { series, seriesFor } from "./collection.mjs";
import { jackSkin, softJack } from "./jack-skin.js";
import { faceOf } from "./jacks.mjs";
import { logo, oldLogo } from "./obtus.mjs";
import { matters, paintMatter } from "./boule-matters.js";
import { carve, facing } from "./gravure.js";
import { drawnFor, isEngraved } from "./atelier.mjs";

// Look of the boules, one skin per series (lib/collection.mjs), role and team. References: photos
// of the real maker for the steel ones (satin finish hatched by the polisher, engraving on a
// slant), plastic sets for the beach. Only for show: weight and size stay those of the role.
const PI = Math.PI,
  tau = 2 * PI;
export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}
export function bitmap(w, h, draw) {
  // Out of the page, see lib/boule-worker.js, there is no document.
  const c = globalThis.document ? document.createElement("canvas") : new OffscreenCanvas(w, h);
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  return c;
}
export function texture(bitmap) {
  const t = new T.CanvasTexture(bitmap);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
// Roughness and metalness, from 0 to 1, as a color of the finish map.
const finish = (rough, metal, alpha = 1) =>
  `rgb(0 ${Math.round(rough * 255)} ${Math.round(metal * 255)} / ${alpha})`;

// base: color. rough, metal: finish. cut, lip: bottom and lit edge of the engraving. hatch: marks
// of the polisher, [number, light, dark]. wear: scratches and dents, 1 for a set that has played.
const metals = {
  tonton: {
    base: "#eceff1", rough: 0.07, metal: 1, cut: "#24272b", lip: "#ffffff",
    hatch: [60, "#ffffff30", "#3a3e4420"], wear: 0.55, grooves: true,
  },
  pape: {
    base: "#76503a", rough: 0.72, metal: 0.45, cut: "#1d110b", lip: "#c08a5e",
    hatch: [500, "#c9a27e24", "#22120a30"], wear: 1.6, rust: true, ages: { soft: 0.7, rust: 0.6, tan: 0.6 },
  },
  inox: {
    base: "#c4c3bf", rough: 0.4, metal: 1, cut: "#4a4947", lip: "#fbfaf6",
    hatch: [5200, "#ffffff24", "#3c3b3a1e"], wear: 0.12,
  },
  noire: {
    base: "#2b2a29", rough: 0.38, metal: 1, cut: "#0a0a0a", lip: "#b5b0a8",
    hatch: [2200, "#a9a49c17", "#00000028"], wear: 0.2, worn: true, ages: { soft: 0.7, coat: [150, 148, 144], rust: 0.35, tan: 0.5 },
  },
  bronze: {
    base: "#c79a6b", rough: 0.36, metal: 1, cut: "#543a24", lip: "#ffe3bd",
    hatch: [5200, "#ffe2bd28", "#5a371c22"], wear: 0.06, ages: { soft: 0.7, chip: [250, 214, 170], tan: 0.8 },
  },
  or: {
    base: "#ffc74a", rough: 0.17, metal: 1, cut: "#8a540a", lip: "#fff3bd",
    hatch: [1500, "#fff1b522", "#a8640c16"], wear: 0, ages: { soft: 0.8, chip: [255, 232, 160], tan: 0.6 },
  },
};
const plastics = [
  { base: "#0f82f2", light: "#6fc4ff", dark: "#073f8f" },
  { base: "#ff5a1c", light: "#ffa468", dark: "#96270a" },
];
// The browser gives a see-through color back as "rgba(r, g, b, a)".
const clear = (style) => style.replace(/[\d.]+\)$/, "0)");

// What tells two skins apart, in one text.
export const skinKey = ({ set, kit, team = 0, name = "", face, work, no = 0 }) =>
  kit === 3
    ? face.key
    : [set, kit, set === "plage" ? team : "", series[set].named || work ? name : "", ...(work ? [JSON.stringify(work), no] : [])].join("|");

// Drawn point by point, which takes long: better done in lib/boule-worker.js.
export const isSlow = ({ kit, set, work }) => kit !== 3 && !!(work || matters[set]);
// The last matter drawn: the workshop changes what is cut into it far more often than the matter.
let painted = null;
// Pole to pole: color, relief (grooves, engraving, dents) and finish. `width`: pixels around.
export function skin({ set, kit, team = 0, name = "", face, work: asked }, width) {
  if (kit === 3) return jackSkin(face, width);
  const beach = set === "plage",
    matter = matters[set],
    // A matter of the workshop always bears the stamp of the workshop. The others keep what the factory cut until
    // something else is engraved, even once worn.
    work = matter || isEngraved(asked) ? (asked ?? {}) : null,
    look = matter ?? (beach
      ? { ...plastics[team], rough: 0.27, metal: 0, cut: plastics[team].dark, lip: plastics[team].light, ages: { soft: 0.05, chip: [236, 240, 244], tan: 0.1 } }
      : metals[set]);
  const W = 2048,
    H = 1024,
    random = seeded(matter ? 7 : 100 + kit + 10 * Object.keys(series).indexOf(set));
  // Sizes below are for 2048 pixels around, whatever the size asked for.
  const maps = [look.base ?? "#808080", "#808080", finish(look.rough ?? 1, look.metal ?? 0)].map((fill) =>
    bitmap(width, width / 2, (c) => {
      c.scale(width / W, width / W);
      c.fillStyle = fill;
      c.fillRect(0, 0, W, H);
    }),
  );
  const [colour, relief, shine] = maps.map((m) => m.getContext("2d"));
  // Draws the same mark at the same place on several maps, undistorted near the poles.
  function mark(layers, draw) {
    const v = Math.acos(1 - 2 * (0.02 + 0.96 * random())) / PI,
      u = random(),
      seed = random() * 2 ** 32;
    for (const [c, style] of layers)
      for (const shift of u < 0.12 ? [0, 1] : u > 0.88 ? [-1, 0] : [0]) {
        const same = seeded(seed);
        c.save();
        c.translate((u + shift) * W, v * H);
        c.scale(1 / Math.sin(v * PI), 1);
        c.rotate(same() * tau);
        c.fillStyle = c.strokeStyle = style;
        draw(c, same);
        c.restore();
      }
  }
  const blob = (r) => (c, same) => {
    c.beginPath();
    for (let i = 0; i < 9; i++) {
      const d = r * (0.55 + 0.6 * same());
      c.lineTo(d * Math.cos((i * tau) / 9), d * 0.7 * Math.sin((i * tau) / 9));
    }
    c.fill();
  };
  // Same thing without an edge: a stain, a worn place.
  const stain = (r) => (c, same) => {
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r),
      style = c.fillStyle;
    g.addColorStop(0, style);
    g.addColorStop(0.45, style);
    g.addColorStop(1, clear(style));
    c.fillStyle = g;
    c.scale(1, 0.45 + 0.5 * same());
    c.fillRect(-r, -r, 2 * r, 2 * r);
  };
  const scratch = (c, same) => {
    c.lineWidth = 0.7 + same();
    c.beginPath();
    c.moveTo(-10 - 40 * same(), 0);
    c.lineTo(10 + 40 * same(), 6 * same());
    c.stroke();
  };
  // Long and slightly curved: the stroke of the polishing belt.
  const hair = (c, same) => {
    const half = 40 + 110 * same(),
      bend = 26 * (same() - 0.5);
    c.lineWidth = 0.7 + 0.6 * same();
    c.beginPath();
    c.moveTo(-half, bend);
    c.quadraticCurveTo(0, -bend, half, bend);
    c.stroke();
  };
  // Groove along a parallel, `y` from pole to pole.
  const groove = (y, size, layers) => {
    for (const [c, style, dy = 0] of layers) {
      c.fillStyle = style;
      c.fillRect(0, y * H - size / 2 + dy, W, size);
    }
  };
  if (matter) {
    // Worked out at 1024 pixels at most: the point by point drawing is slow.
    const across = Math.min(width, 1024);
    if (painted?.key !== set + across) {
      const own = maps.map(() => bitmap(across, across / 2, () => {}));
      paintMatter(set, own.map((m) => m.getContext("2d")), (i) => clouds(31 * i + [...set].reduce((n, l) => (n * 7 + l.charCodeAt(0)) % 997, 0)), random);
      // What it becomes from afar: calmer, for a boule of a few pixels.
      const calm = maps.map(() => bitmap(128, 64, () => {}));
      paintMatter(set, calm.map((m) => m.getContext("2d")), (i) => clouds(31 * i + [...set].reduce((n, l) => (n * 7 + l.charCodeAt(0)) % 997, 0)), seeded(7), true);
      painted = { key: set + across, own, calm: [calm[0], calm[2]] };
    }
    const { own } = painted;
    [colour, relief, shine].forEach((c, i) => c.drawImage(own[i], 0, 0, W, H));
  } else if (beach) {
    // Two half shells welded together, full of water: moulded ribs for the grip, the seam, and the
    // plug it was filled through.
    // Plastic is never quite even: paler where it is thin.
    for (let i = 0; i < 46; i++) mark([[colour, (i % 2 ? look.light : look.dark) + "1c"]], stain(90 + 150 * random()));
    // Its ribs and its seam are filled before anything is engraved: a name would be lost across them.
    if (!work) for (const y of [0.18, 0.245, 0.31, 0.69, 0.755, 0.82]) {
      groove(y, 40, [[colour, look.dark + "40"], [relief, "#686868"]]);
      groove(y, 26, [[colour, look.dark + "c8"], [relief, "#3a3a3a"], [shine, finish(0.6, 0)]]);
      for (const side of [-1, 1]) groove(y + side * 0.022, 6, [[colour, look.light + "70"]]);
    }
    if (!work) {
      groove(0.5, 16, [[relief, "#9a9a9a"], [colour, look.dark + "50"]]);
      groove(0.5, 7, [[colour, look.light + "b0"], [relief, "#d0d0d0"]]);
      groove(0, 124, [[colour, look.dark + "38"]]);
      groove(0.062, 12, [[colour, look.dark], [relief, "#2c2c2c"], [shine, finish(0.7, 0)]]);
      groove(0.071, 5, [[colour, look.light + "90"]]);
    }
    // Sand: it stays in the ribs, and sticks a little everywhere else.
    for (let i = 0; i < 1500; i++) {
      const rib = [0.062, 0.18, 0.245, 0.31, 0.69, 0.755, 0.82][i % 7],
        x = W * random(),
        y = H * (work ? 0.04 + 0.92 * random() : rib + 0.016 * (random() - 0.5));
      colour.fillStyle = ["#e9d3a8b0", "#c9a877a0", "#f6e8c8b0"][i % 3];
      colour.fillRect(x, y, (1.5 + 2.5 * random()) / Math.sin((PI * y) / H), 1.5 + 2.5 * random());
    }
    for (let i = 0; i < 26; i++) mark([[colour, "#ead3aa26"], [shine, finish(0.75, 0, 0.5)]], stain(26 + 60 * random()));
    for (let i = 0; i < 380; i++) mark([[colour, "#ecd8b0c0"], [relief, "#a8a8a8"], [shine, finish(0.9, 0)]], blob(1.2 + 2.2 * random()));
    // Scuffs of the gravel, where the plastic turns white.
    for (let i = 0; i < 90; i++) mark([[colour, "#ffffff3c"], [shine, finish(0.6, 0, 0.6)]], scratch);
  } else {
    if (look.rust) {
      for (let i = 0; i < 520; i++)
        mark(
          [
            [colour, ["#a8562455", "#5b382755", "#8c4a2150", "#3b261c50"][i % 4]],
            [shine, finish(0.9, 0.05, 0.25)],
          ],
          stain(24 + 130 * random() ** 2),
        );
      // Bare steel where hands and gravel keep rubbing.
      for (let i = 0; i < 150; i++)
        mark(
          [[colour, "#b3a59638"], [shine, finish(0.45, 0.95, 0.35)]],
          stain(20 + 90 * random() ** 2),
        );
      for (let i = 0; i < 700; i++)
        mark([[colour, i % 2 ? "#2a160dc0" : "#c0672fa0"], [relief, "#4a4a4a90"]], blob(1.5 + 5 * random() ** 2));
    }
    if (look.worn)
      for (let i = 0; i < 260; i++)
        mark([[colour, "#8f8a8226"], [shine, finish(0.3, 1, 0.22)]], stain(20 + 90 * random()));
    const [hairs, light, dark] = look.hatch;
    for (let i = 0; i < hairs; i++)
      mark(
        i % 3 ? [[colour, i % 2 ? light : dark]] : [[shine, finish(look.rough + (i % 2 ? 0.2 : -0.12), look.metal, 0.4)]],
        hair,
      );
    for (let i = 0; i < 620 * look.wear; i++) mark([[colour, i % 2 ? light : dark]], scratch);
    // Dents left by gravel and by other boules.
    for (let i = 0; i < 200 * look.wear; i++)
      mark(
        [
          [colour, look.cut + "4d"],
          [relief, "#5a5a5ab0"],
        ],
        stain(2.5 + 11 * random() ** 3),
      );
    if (look.grooves && !work)
      for (const y of [0.17, 0.215, 0.785, 0.83])
        groove(y, 9, [
          [colour, look.lip, 6],
          [colour, look.cut],
          [relief, "#404040"],
        ]);
  }
  if (work) return carve(maps, { kit, name, work, by: series[set] }, look, matter && painted.calm);
  const marks = engraving({ set, kit, name, beach }, width, width / 2);
  // Metal pushed in: darker than the surface, with a lit lower edge.
  for (const [c, style, dy] of [
    [colour, look.lip, 3],
    [colour, look.cut, 0],
    [relief, "#383838", 0],
  ])
    c.drawImage(
      bitmap(width, width / 2, (m, w, h) => {
        m.drawImage(marks, 0, 0);
        m.globalCompositeOperation = "source-in";
        m.fillStyle = style;
        m.fillRect(0, 0, w, h);
      }),
      0,
      dy,
      W,
      H,
    );
  return asked?.usure ? carve(maps, { kit, name, work: asked }, look, null, true) : maps;
}
export const outline = (path) => new Path2D(path);
export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const ease = (from, to, v) => {
  const t = Math.min(1, Math.max(0, (v - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
// Smooth noise in space, from 0 to 1: without a seam or a pinch at the poles once on the ball.
export function clouds(seed) {
  const random = seeded(seed),
    grid = Float32Array.from({ length: 4096 }, random);
  const bend = (t) => t * t * (3 - 2 * t);
  const at = (x, y, z) => grid[(x & 15) | ((y & 15) << 4) | ((z & 15) << 8)];
  return (x, y, z) => {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z),
      u = bend(x - i), v = bend(y - j), w = bend(z - k);
    const row = (b, c) => at(i, b, c) * (1 - u) + at(i + 1, b, c) * u,
      side = (c) => row(j, c) * (1 - v) + row(j + 1, c) * v;
    return side(k) * (1 - w) + side(k + 1) * w;
  };
}
// Marks sit on four faces spread evenly around the boule, as on the photos: model, maker, weight,
// set number or nickname. The Pointeur's boules have a circle cut around each face.
function engraving({ set, kit, name, beach }, W, H) {
  const size = 512,
    { maker, model, named } = series[set] ?? {};
  const write = (c, text, px, font) => {
    c.font = `${px}px ${font}`.replace(/^(\d+px) (\d+) /, "$2 $1 ");
    const wide = c.measureText(text).width;
    if (wide > 390) c.scale(390 / wide, 390 / wide);
    c.fillText(text, 0, 4);
  };
  const serif = "900 Rockwell, Georgia, 'Times New Roman', serif",
    sans = "900 Arial, sans-serif";
  const drawings = {
    text: (text, px = 96, font = serif) => (c) => write(c, text, px, font),
    now: (c) => {
      const s = 236 / logo.width;
      c.scale(s, s);
      c.translate(-logo.width / 2, -logo.height / 2);
      c.fill(outline(logo.path), "evenodd");
    },
    old: (c) => {
      const s = 215 / oldLogo.width;
      c.lineWidth = 9;
      for (const [rx, ry] of [[182, 76], [160, 58]]) {
        c.beginPath();
        c.ellipse(0, 0, rx, ry, 0, 0, tau);
        c.stroke();
      }
      c.scale(s, s);
      c.translate(-oldLogo.width / 2, -oldLogo.height / 2);
      c.fill(outline(oldLogo.path), "evenodd");
    },
    sun: (c) => {
      c.lineWidth = 16;
      c.lineCap = "round";
      c.beginPath();
      c.arc(0, 0, 56, 0, tau);
      for (let i = 0; i < 12; i++) {
        const a = (i * tau) / 12;
        c.moveTo(82 * Math.cos(a), 82 * Math.sin(a));
        c.lineTo(118 * Math.cos(a), 118 * Math.sin(a));
      }
      c.stroke();
    },
  };
  const weight = String(kits[kit]?.gram ?? ""),
    number = ["7K13", "4C51", "9M24"][kit];
  const four = beach
    ? [drawings.sun, drawings.text("PLAGE", 104, sans), drawings.sun, drawings.text("PASTAGA", 92, sans)]
    : set === "tonton"
      ? [drawings.text(weight, 120), drawings.text("TONTON", 88), drawings.text(weight, 120), drawings.text("INOX… PRESQUE", 60)]
      : [
          drawings[maker] ?? drawings.text("PASTAGA", 80),
          drawings.text(model ?? "CARBONE", 88),
          drawings.text(weight, 104),
          drawings.text((named && name.toUpperCase()) || number, 92),
        ];
  const faces = four.map(
    (draw) =>
      bitmap(size, size, (c) => {
        c.translate(size / 2, size / 2);
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillStyle = c.strokeStyle = "#000";
        if (kit === 0 && !beach) {
          c.lineWidth = 9;
          c.beginPath();
          c.arc(0, 0, 226, 0, tau);
          c.stroke();
        }
        c.rotate(-0.13);
        draw(c);
      })
        .getContext("2d")
        .getImageData(0, 0, size, size).data,
  );
  // Project the faces on the sphere: 256 px of a face are 0.8 radius.
  const across = Math.sqrt(8) / 3,
    frames = [0, 1, 2, 3].map((i) => {
      const spread = i && across,
        turn = (i * tau) / 3 - 0.35,
        n = new T.Vector3(
          spread * Math.cos(turn),
          spread * Math.sin(turn),
          i ? 1 / 3 : -1,
        ),
        right = new T.Vector3(0, 1, 0).cross(n).normalize();
      return [n, right, n.clone().cross(right)];
    });
  const cosines = Float64Array.from({ length: W }, (_, x) => Math.cos(((x + 0.5) * tau) / W)),
    sines = Float64Array.from({ length: W }, (_, x) => Math.sin(((x + 0.5) * tau) / W));
  return bitmap(W, H, (c) => {
    const image = c.createImageData(W, H),
      alpha = new Uint32Array(image.data.buffer);
    for (let y = 0; y < H; y++) {
      const down = ((y + 0.5) * PI) / H,
        py = Math.cos(down),
        ring = Math.sin(down);
      for (let i = 0; i < 4; i++) {
        const [n, right, up] = frames[i];
        // Skip the rows that this face can't reach.
        if (py * n.y + ring * Math.hypot(n.x, n.z) < 0.65) continue;
        for (let x = 0; x < W; x++) {
          const px = -cosines[x] * ring,
            pz = sines[x] * ring;
          if (px * n.x + py * n.y + pz * n.z < 0.65) continue;
          const fx = Math.round(256 + 320 * (px * right.x + py * right.y + pz * right.z)),
            fy = Math.round(256 - 320 * (px * up.x + py * up.y + pz * up.z)),
            ink = faces[i][4 * (fy * size + fx) + 3];
          if (ink) alpha[y * W + x] = ink << 24;
        }
      }
    }
    c.putImageData(image, 0, 0);
  });
}
// `light`: where the sun reaches the court (see daylight in lib/court.js). Without it, the boule is in the open.
// `drawn`: its pictures, when they were drawn elsewhere.
export function bouleMaterial(look, env, width = 1024, light = null, drawn = skin(look, width)) {
  const [map, bumpMap, shine] = drawn.map((m) => (m.isTexture ? m : texture(m)));
  bumpMap.colorSpace = shine.colorSpace = T.NoColorSpace;
  const jack = look.kit === 3,
    water = !jack && look.set === "plage",
    marked = !!look.work?.repere,
    worn = !!look.work?.usure,
    own = !jack && !!matters[look.set],
    { glow, clear: ice } = matters[look.set] ?? {},
    m = new T.MeshStandardMaterial({
      map,
      bumpMap,
      bumpScale: water ? 3 : 2,
      roughnessMap: shine,
      metalnessMap: shine,
      roughness: 1,
      metalness: 1,
      envMap: env,
      envMapIntensity: jack ? 0.5 : water ? 0.8 : 1.15,
    });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.shine = { value: 1 };
    // Which of the three marks of the set this boule carries, and its color: all three are in the pictures.
    if (marked) {
      shader.uniforms.pick = { value: pickOf(look.no) };
      shader.uniforms.markInk = { value: new T.Color((matters[look.set] ?? metals[look.set])?.mark ?? "#111214") };
    }
    Object.assign(shader.uniforms, light ?? { sunWay: { value: new T.Vector3(-1, 3, 1).normalize() } });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vWay, vSpot;${worn ? " varying vec3 vPole;" : ""}`)
      .replace("#include <project_vertex>", `#include <project_vertex>
        ${worn ? "vPole = normalMatrix * vec3(0.0, 1.0, 0.0);" : ""}
        vWay = mat3(modelMatrix) * normal;
        vSpot = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec3 vWay, vSpot;
        ${worn ? "varying vec3 vPole;" : ""}
        uniform vec3 sunWay;
        uniform float shine;
        ${marked ? "uniform vec3 pick, markInk;" : ""}
        ${light ? "uniform sampler2D ground; uniform vec3 corner; uniform vec2 gap; uniform mat4 court;" : ""}`)
      .replace("#include <map_fragment>", `#include <map_fragment>
        ${marked ? `float mark = dot(vec3(texture2D(bumpMap, vBumpMapUv).gb, texture2D(roughnessMap, vRoughnessMapUv).r), pick);
        diffuseColor.rgb = mix(diffuseColor.rgb, markInk, mark);` : ""}`)
      // Hammered by its blows: each facet is flat, whatever the ball does around it.
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        ${worn ? `vec2 lean = (vec2(texture2D(bumpMap, vBumpMapUv).a, texture2D(roughnessMap, vRoughnessMapUv).a) - 0.502) * 0.5;
        vec3 pole = normalize(vPole), east = cross(pole, normal);
        east /= max(length(east), 0.05);
        normal = normalize(normal + 4.0 * (lean.x * east + lean.y * cross(normal, east)));` : ""}`)
      .replace("#include <metalnessmap_fragment>", `#include <metalnessmap_fragment>
        ${marked ? "metalnessFactor *= 1.0 - 0.9 * mark; roughnessFactor = mix(roughnessFactor, 0.6, mark);" : ""}`)
      .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
        vec3 way = normalize(vWay);
        float open = 1.0;
        ${light ? `// The same holes in the leaves as on the ground, where this ray of sun would have landed.
        vec3 foot = (court * vec4(vSpot - sunWay * (vSpot.y / sunWay.y), 1.0)).xyz;
        open = smoothstep(gap.x, gap.y, dot(texture2D(ground, (vec2(foot.x, -foot.z) + corner.xy) / corner.z).rgb, vec3(0.34)));` : ""}
        // Old paint has no shine of its own, and small spots of sun on the jack would pass for reflections.
        reflectedLight.directDiffuse *= mix(${jack ? "0.75" : "0.4"}, 1.0, open);
        reflectedLight.directSpecular *= ${jack ? "0.0" : "mix(0.12, 1.0, open)"};
        ${light ? `// The ground hides the sky from the lower half.
        float sky = mix(0.35, 1.0, smoothstep(-0.7, 0.75, way.y));
        reflectedLight.indirectDiffuse *= sky;
        reflectedLight.indirectSpecular *= sky;` : ""}
        ${own ? `// Trees all around would turn steel and brass green: the matter keeps its color, whatever it reflects.
        vec3 tint = max(material.specularColor, vec3(0.04)), seen = reflectedLight.indirectSpecular / tint;
        reflectedLight.indirectSpecular = mix(seen, vec3(dot(seen, vec3(0.2126, 0.7152, 0.0722))), 0.85) * tint;` : ""}
        ${glow ? `// The fire in the cracks lights itself.
        totalEmissiveRadiance += shine * diffuseColor.rgb * 1.6 * smoothstep(0.12, 0.6, diffuseColor.r - diffuseColor.b);` : ""}
        ${ice ? `// The sun goes through the ice and comes out on the far side.
        reflectedLight.indirectDiffuse += shine * diffuseColor.rgb * mix(0.15, 0.55, open) * pow(max(0.0, 0.5 - 0.5 * dot(way, sunWay)), 1.5);` : ""}
        ${water ? `// The water gathers the sun and lights the plastic from inside, on the far side.
        reflectedLight.indirectDiffuse += shine * diffuseColor.rgb * mix(0.2, 1.1, open) * pow(max(0.0, 0.5 - 0.5 * dot(way, sunWay)), 2.0);` : ""}`)
      // Without its shine, the boule keeps its color and its shape, but no longer draws the eye.
      .replace("#include <opaque_fragment>", `
        vec3 dull = 0.3 * (1.0 - exp(-2.0 * outgoingLight));
        dull = mix(vec3(dot(dull, vec3(0.2126, 0.7152, 0.0722))), dull, 0.75);
        outgoingLight = mix(dull, outgoingLight, shine);
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `boule ${!!light} ${water} ${jack} ${!!glow} ${!!ice} ${marked} ${own} ${worn}`;
  return m;
}
const pickOf = (no = 0) => new T.Vector3(+(no === 0), +(no === 1), +(no === 2));
// The same boule with another number of its set: same images and same program too.
export function numbered(material, no) {
  const m = material.clone();
  m.onBeforeCompile = (shader) => {
    material.onBeforeCompile(shader);
    if (shader.uniforms.pick) shader.uniforms.pick.value = pickOf(no);
  };
  m.customProgramCacheKey = material.customProgramCacheKey;
  return m;
}
// The same boule without its shine, for one that must not draw the eye. Same images and same program:
// nothing more to load or to compile.
export function dulled(material) {
  const m = material.clone();
  m.onBeforeCompile = (shader) => {
    material.onBeforeCompile(shader);
    shader.uniforms.shine.value = 0;
  };
  m.customProgramCacheKey = material.customProgramCacheKey;
  return m;
}
export const jackLook = (g) => ({ kit: 3, face: faceOf(g) });
// Boule of a game, with the series of the player who threw it.
// Which boule of the set it is, from 0: the order in which they are thrown.
const numberOf = (g, player, id) => g.balls.filter((b) => b.k !== 3 && b.player === player && (id == null || b.id < id)).length % 3;
export const lookOf = (g, { k, player, id }) =>
  k === 3
    ? jackLook(g)
    : {
        kit: k,
        set: seriesFor(g, player, k),
        team: player % 2,
        // The nickname goes on the boules a person chose.
        name: g.players[player]?.boules ? g.players[player].name : "",
        work: drawnFor(g.players[player]?.atelier, k),
        no: g.players[player]?.atelier?.repere ? numberOf(g, player, id) : 0,
      };
// Without WebGL, a boule is a gradient, from its sky to its ground, and the color of its logo.
export function softColors({ kit, set, team, face }) {
  if (kit === 3) return [softJack(face)];
  return {
    plage: [
      team
        ? ["#ffb070", "#ff6a2a", "#e8480f", "#c43b0a", "#ff8a4c"]
        : ["#7cc8ff", "#2b95ff", "#0d74dc", "#0a59ac", "#4aa8ff"],
      "#ffffff90",
    ],
    pape: [["#a88468", "#94603f", "#5e3520", "#7a4a2c", "#4a2a1a"], "#1d110b"],
    noire: [["#bed0e6", "#505b68", "#101724", "#685645", "#383843"], "#fff5ce"],
    bronze: [["#e8c9a4", "#ffe9cc", "#7d5533", "#c4925e", "#6b4526"], "#3a2413"],
    or: [["#ffe58a", "#fff6c9", "#b9780c", "#ffc74a", "#8a540a"], "#6b3d04"],
  }[set] ?? [["#7499c3", "#effbff", "#354966", "#e8c08f", "#615246"], "#1f2c42"];
}

// The light of a photo studio, for the collection: a large soft box above, a warm floor.
function studio(c, w, h) {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#eef1f5");
  g.addColorStop(0.4, "#a9b1bd");
  g.addColorStop(0.5, "#5d636e");
  g.addColorStop(0.57, "#9a8c7d");
  g.addColorStop(0.8, "#6f6156");
  g.addColorStop(1, "#453b34");
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  c.filter = "blur(10px)";
  c.fillStyle = "#ffffff";
  c.fillRect(w * 0.56, h * 0.1, w * 0.2, h * 0.27);
  c.fillRect(w * 0.93, h * 0.16, w * 0.05, h * 0.3);
  c.fillStyle = "#fff3df";
  c.fillRect(w * 0.3, h * 0.2, w * 0.09, h * 0.22);
  c.filter = "none";
}
// One boule to look at from every side: it turns by itself until a finger takes it.
export function createShowcase(canvas, { still = false, calm = false, view = [0.06, PI, 0] } = {}) {
  const engine = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: still });
  engine.setClearColor(0, 0);
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(22, 1, 0.1, 20);
  cam.position.z = 5.75;
  const env = texture(bitmap(1024, 512, studio));
  env.mapping = T.EquirectangularReflectionMapping;
  const sun = new T.DirectionalLight("#fff6e6", 1.1);
  sun.position.set(-2, 3, 4);
  scene.add(sun, new T.AmbientLight("#ffffff", 0.7));
  const ball = new T.Mesh(new T.SphereGeometry(1, 96, 64));
  ball.visible = false;
  scene.add(ball);
  const front = () => new T.Quaternion().setFromEuler(new T.Euler(...view));
  ball.quaternion.copy(front());
  const push = new T.Quaternion(),
    axis = new T.Vector3();
  let raf = 0,
    home = null, // the side it sways around, once there
    since = 0,
    goal = null, // where it turns by itself, see `turnTo`
    before = 0,
    held = null,
    // Radians per second, across and down. `calm`: it only turns under a finger.
    speed = [calm ? 0 : 0.35, 0];
  const usual = speed[0];
  const roll = (x, y) => {
    const angle = Math.hypot(x, y);
    if (angle < 1e-6) return;
    ball.quaternion.premultiply(push.setFromAxisAngle(axis.set(y / angle, x / angle, 0), angle));
  };
  const draw = () => engine.render(scene, cam);
  function frame(now) {
    const dt = Math.min(0.05, (now - before) / 1000 || 0);
    before = now;
    if (goal && !held) {
      ball.quaternion.slerp(goal, 1 - Math.exp(-7 * dt));
      if (ball.quaternion.angleTo(goal) < 0.01) {
        goal = null;
        since = now;
      }
    } else if (home && !held) {
      // It keeps showing that side, and catches the light.
      if (!calm) ball.quaternion.copy(home).premultiply(push.setFromAxisAngle(axis.set(0, 1, 0), 0.32 * Math.sin((now - since) / 1900)));
    } else if (!held) {
      roll(speed[0] * dt, speed[1] * dt);
      // Back to its slow turn after a push.
      const ease = Math.exp(-1.8 * dt);
      speed = [usual + (speed[0] - usual) * ease, speed[1] * ease];
    }
    draw();
    raf = requestAnimationFrame(frame);
  }
  const down = (e) => {
    held = { x: e.clientX, y: e.clientY, at: e.timeStamp };
    speed = [0, 0];
    goal = home = null;
    canvas.setPointerCapture(e.pointerId);
  };
  const move = (e) => {
    if (!held) return;
    const k = 2.6 / canvas.clientWidth,
      dx = (e.clientX - held.x) * k,
      dy = (e.clientY - held.y) * k,
      dt = Math.max(8, e.timeStamp - held.at) / 1000;
    roll(dx, dy);
    speed = [dx / dt, dy / dt].map((v) => Math.max(-9, Math.min(9, v)));
    held = { x: e.clientX, y: e.clientY, at: e.timeStamp };
  };
  const up = () => (held = null);
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  let last = 0;
  const drop = (m = ball.material) => {
    for (const t of [m.map, m.bumpMap, m.roughnessMap]) t?.dispose();
    m.dispose();
  };
  return {
    get shown() {
      return ball.visible;
    },
    // `width`: points around its picture. `stay`: it keeps the side it shows.
    // `face`: the side it starts from, see `facing`. `drawn`: its pictures, see `bouleMaterial`. The graphics card then takes them one per frame, and the boule changes
    // once they are all there: it never stops turning.
    async show(look, { width = 2048, stay = false, face, drawn } = {}) {
      const next = bouleMaterial(look, env, width, null, drawn), old = ball.material, turn = ++last;
      if (drawn && ball.visible)
        for (const t of drawn) {
          engine.initTexture(t);
          await new Promise(requestAnimationFrame);
          if (turn !== last) return drop(next);
        }
      ball.material = next;
      ball.visible = true;
      if (!stay) ball.quaternion.copy(face == null ? front() : facing(face));
      const size = canvas.clientWidth || canvas.width;
      engine.setPixelRatio(still ? 1 : Math.min(3, devicePixelRatio));
      engine.setSize(size, size, false);
      draw();
      // Only now: the new one takes over its program, which is slow to build.
      drop(old);
      if (!still && !raf) raf = requestAnimationFrame(frame);
    },
    // A face of the workshop comes to the front, and stays there until a finger turns it. None: it turns by itself again.
    turnTo(i) {
      goal = home = i == null ? null : facing(i);
      speed = [0, 0];
    },
    dispose() {
      cancelAnimationFrame(raf);
      last++;
      drop();
      ball.geometry.dispose();
      env.dispose();
      engine.dispose();
      for (const [name, f] of [["pointerdown", down], ["pointermove", move], ["pointerup", up], ["pointercancel", up]])
        canvas.removeEventListener(name, f);
    },
  };
}
