// What people wear on their head: haircuts, beards, hats and glasses, made in art/lanceur/coiffes.py on the head of the usual
// man, at the names of lib/perso.mjs. Any body can wear any of them: each piece moves like the skin under it. The colour is a
// setting, and the skin under the hair takes it too. Used by lib/lanceur.js only. Documented in docs/PERSO-3D.md.
import * as T from "three";
import { covers, glasses, glassesFile, hatFile, hats, ports, tailUnder } from "./garde-robe-tete.mjs";
import { lips } from "./beards.mjs";

const none = new Set([undefined, null, "", "aucun", "aucune", "aucunes", "chauve"]);
export const slots = ["coupe", "barbe", "moustache", "chapeau", "lunettes"];
// The files made so far. A name that is not here shows the short haircut, or nothing for the rest.
export const made = {
  coupe: ["rase", "brosse", "couronne", "afro", "boucles", "court", "raie", "banane", "epis", "ondes", "locks", "carre", "long", "queue", "chignon", "tresse", "zero", "militaire", "degrade", "calvitie", "chignonbas",
    // From Mint, laid on our head by art/lanceur/mint.py.
    "mulet", "rockeur", "gomine", "rideau", "frisettes", "crete", "bol", "ebouriffe", "nattes", "garconne", "frange", "ondulee", "pompons", "couettes", "frisee"],
  barbe: ["jours", "courte", "longue", "bouc", "moustache", "guidon", "gauloise", "pattes", "capitaine", "collier", "imperiale",
    // The same with a shaved lip, for another moustache.
    "jours_nue", "courte_nue", "longue_nue", "bouc_nue"],
  moustache: ["fine", "brosse", "fer", "croc"],
  chapeau: [...new Set(Object.keys(hats).flatMap((hat) => Object.keys(ports).map((port) => hatFile(hat, port))))],
  lunettes: [...new Set(Object.keys(glasses).map(glassesFile))],
};
const moustacheFile = (name) => `${made.barbe.includes(name) ? "barbe" : "moustache"}-${name}`;
const beardFiles = ({ barbe, moustache = "avec" }) => {
  const own = lips[barbe] === "own",
    lip = moustache === "avec" ? (own ? null : lips[barbe]) : moustache;
  return [
    ...(none.has(barbe) || !made.barbe.includes(barbe) ? [] : [`barbe-${barbe}${own && moustache !== "avec" ? "_nue" : ""}`]),
    ...(none.has(lip) ? [] : [moustacheFile(lip)]),
  ];
};
// Whether a file is a moustache alone.
const alone = new Set(["barbe-moustache", "barbe-guidon", "barbe-gauloise"]);
export const isMoustache = (file) => alone.has(file) || file.startsWith("moustache-");
const loose = new Set(["raie", "banane", "epis", "ondes", "brosse", "locks", "rockeur", "rideau", "crete", "bol", "garconne"]),
  flat = { afro: "boucles", frisettes: "boucles", mulet: "long", ebouriffe: "long", ondulee: "long", frange: "carre", pompons: "chignon", frisee: "queue", couettes: "tresse", degrade: "court" };
// The files to fetch for someone.
export function filesOf(style, hat = style?.chapeau) {
  // A lock that falls on the forehead does not fit under a hat.
  if (loose.has(style?.coupe) && covers(hat)) style = { ...style, coupe: "court" };
  // The others lie flatter under it.
  if (Object.hasOwn(flat, style?.coupe) && covers(hat)) style = { ...style, coupe: flat[style.coupe] };
  if (["queue", "tresse"].includes(style?.coupe)) style = { ...style, coupe: tailUnder(hat, style.port) ?? style.coupe };
  return slots.flatMap((slot) => {
    if (slot === "barbe") return beardFiles(style ?? {});
    if (slot === "moustache") return [];
    const name = style?.[slot];
    if (none.has(name)) return [];
    // Several models share a shape: lib/garde-robe-tete.mjs.
    const file = slot === "chapeau" ? hatFile(name, style.port) : slot === "lunettes" ? glassesFile(name) : name;
    if (made[slot].includes(file)) return [`${slot}-${file}`];
    return slot === "coupe" ? ["coupe-court"] : [];
  });
}
// The usual head of each body.
export const usual = {
  "": { coupe: "court", cheveux: "#74513a" },
  marius: { coupe: "couronne", barbe: "moustache", cheveux: "#e9e5dc" },
  fanny: { coupe: "queue", cheveux: "#74513a" },
  jo: { coupe: "rase", barbe: "longue", cheveux: "#2a201b" },
  zezette: { coupe: "boucles", cheveux: "#b3511f" },
  tonton: { coupe: "couronne", barbe: "moustache", cheveux: "#8d8a88" },
  nine: { coupe: "chignon", cheveux: "#1b1716" },
  enfant: { coupe: "epis", cheveux: "#74513a" },
};
// The skin of each body in the sun: what `peau` is compared with.
export const complexion = { "": "#cc9c80", marius: "#c28e6f", fanny: "#d7a78b", jo: "#b58365", zezette: "#daa88f", tonton: "#b47d5c", nine: "#875c44", enfant: "#d7a78b" };

const cell = 0.016;
const keyOf = (x, y, z) => Math.floor(x / cell) + 512 + ((Math.floor(y / cell) + 512) << 10) + ((Math.floor(z / cell) + 512) << 20);
// Reads how far the skin of someone is from the skin of the usual man, near any point. `from`: his skin, `to`: theirs.
export function followOf(from, neck = 1.36) {
  const cells = new Map(),
    list = [];
  for (let i = 0; i < from.length; i += 3) {
    if (from[i + 1] < neck || Math.abs(from[i]) > 0.16) continue;
    list.push(i);
    const key = keyOf(from[i], from[i + 1], from[i + 2]);
    if (cells.has(key)) cells.get(key).push(i);
    else cells.set(key, [i]);
  }
  // What each point of `p` follows: the nearest point of the skin, `near`, and those that count around it, `who`, with their
  // weights, `much`. `until`: where those of each point end. Long to find, then the same for every face.
  return function follow(p, wide) {
    const many = p.length / 3,
      near = new Uint32Array(many),
      until = new Uint32Array(many),
      who = [],
      much = [];
    for (let n = 0; n < many; n++) {
      const [x, y, z] = [p[3 * n], p[3 * n + 1], p[3 * n + 2]],
        around = [];
      for (let ring = 1; ring < 4 && !around.length; ring++)
        for (let a = -ring; a <= ring; a++)
          for (let b = -ring; b <= ring; b++)
            for (let c = -ring; c <= ring; c++) {
              if (ring > 1 && Math.max(Math.abs(a), Math.abs(b), Math.abs(c)) < ring) continue;
              const found = cells.get(keyOf(x + a * cell, y + b * cell, z + c * cell));
              if (found) around.push(...found);
            }
      const far = (i) => (from[i] - x) ** 2 + (from[i + 1] - y) ** 2 + (from[i + 2] - z) ** 2;
      let best = Infinity,
        total = 0;
      // Away from the head, the whole head tells.
      const all = around.length ? around : list;
      for (const i of all) {
        const d = far(i);
        if (d < best) [best, near[n]] = [d, i];
      }
      const first = who.length;
      for (const i of all) {
        const w = Math.exp((best - far(i)) / (2 * wide * wide));
        // Too little to be seen.
        if (w < 0.004) continue;
        total += w;
        who.push(i);
        much.push(w);
      }
      for (let k = first; k < much.length; k++) much[k] /= total;
      until[n] = who.length;
    }
    return { near, until, who: Uint32Array.from(who), much: Float32Array.from(much) };
  };
}
// The points `p` moved like the skin they follow. `to`: the skin of someone.
export function followed(p, { until, who, much }, from, to) {
  const out = new Float32Array(p.length);
  for (let n = 0, k = 0; n < until.length; n++) {
    let x = 0,
      y = 0,
      z = 0;
    for (; k < until[n]; k++) {
      const i = who[k],
        w = much[k];
      x += w * (to[i] - from[i]);
      y += w * (to[i + 1] - from[i + 1]);
      z += w * (to[i + 2] - from[i + 2]);
    }
    out[3 * n] = p[3 * n] + x;
    out[3 * n + 1] = p[3 * n + 1] + y;
    out[3 * n + 2] = p[3 * n + 2] + z;
  }
  return out;
}

// A hat keeps its shape: it only gets larger, higher or longer, and moves. The box of the head tells how much.
export function hatOf(from, to, eye) {
  const box = (list) => {
    const low = [9, 9, 9],
      high = [-9, -9, -9];
    for (let i = 0; i < from.length; i += 3) {
      // The skull above the ears.
      if (from[i + 1] < eye + 0.035 || Math.abs(from[i]) > 0.12) continue;
      for (let k = 0; k < 3; k++) {
        low[k] = Math.min(low[k], list[i + k]);
        high[k] = Math.max(high[k], list[i + k]);
      }
    }
    return { low, high };
  };
  const a = box(from),
    b = box(to),
    size = [0, 1, 2].map((k) => (b.high[k] - b.low[k]) / (a.high[k] - a.low[k]));
  return (p, out, i) => {
    // A little loose, so that a round forehead never comes through it.
    for (let k = 0; k < 3; k++) {
      const loose = k === 1 ? 0 : 0.035 * (p[i + k] - (a.low[k] + a.high[k]) / 2);
      out[i + k] = b.low[k] + (p[i + k] + loose - a.low[k]) * size[k];
    }
  };
}

// How much room a hat leaves, seen from the middle of the skull: the hair under it lies flat. `pieces`: [{ p, index }]. `brim`: it goes
// all around.
export function roofOf(pieces, middle, brim = false) {
  const wide = 72,
    tall = 36,
    room = new Float32Array(wide * tall).fill(Infinity),
    at = (x, y, z, r) => [Math.floor(((Math.atan2(x, z) / Math.PI + 1) / 2) * wide) % wide, Math.min(tall - 1, Math.floor((Math.asin(y / r) / Math.PI + 0.5) * tall))];
  for (const { p, index } of pieces)
    for (let i = 0; i < index.length; i += 3)
      for (let a = 0; a <= 3; a++)
        for (let b = 0; b <= 3 - a; b++) {
          const w = [a / 3, b / 3, 1 - (a + b) / 3],
            [x, y, z] = [0, 1, 2].map((k) => w[0] * p[3 * index[i] + k] + w[1] * p[3 * index[i + 1] + k] + w[2] * p[3 * index[i + 2] + k] - middle[k]),
            r = Math.hypot(x, y, z),
            [u, v] = at(x, y, z, r);
          room[v * wide + u] = Math.min(room[v * wide + u], r);
        }
  // How far from the middle hair may go towards a point.
  return (x, y, z) => {
    const r = Math.hypot((x -= middle[0]), (y -= middle[1]), (z -= middle[2])),
      [u, v] = at(x, y, z, r);
    let least = Infinity;
    // Close to the top, the boxes get narrow: look all around.
    const side = v >= tall - 3 ? wide / 2 : 1,
      // From just below a brim, the hair already goes in.
      under = brim && v < tall - 4 && [-1, 0, 1].some((a) => [1, 2, 3].some((b) => room[(b + v) * wide + ((u + a + wide) % wide)] < Infinity));
    for (let b = Math.max(0, v - 1); b <= Math.min(tall - 1, v + (under ? 2 : 1)); b++) for (let a = -side; a <= side; a++) least = Math.min(least, room[b * wide + ((u + a + wide) % wide)]);
    // Whether the hat goes on all around: its edge is far.
    let deep = v < tall - 2;
    for (const [a, b] of [[-2, 0], [2, 0], [0, -2], [0, 2], [0, 0]]) deep &&= b + v >= 0 && (b + v >= tall - 1 || room[(b + v) * wide + ((u + a + wide) % wide)] < Infinity);
    deep ||= v >= tall - 3 || under;
    // What hangs well outside the hat stays there: a ponytail, long hair. On top of the head, everything goes in.
    if (r > least + 0.045 && !(deep && v > 0.68 * tall)) return null;
    return { least, deep };
  };
}

// The layers of fur above the skin, all drawn at once: see `fourrure` in art/lanceur/coiffes.py.
export function layered(geometry, count) {
  const fur = new T.InstancedBufferGeometry();
  fur.setIndex(geometry.index);
  for (const [key, attribute] of Object.entries(geometry.attributes)) fur.setAttribute(key, attribute);
  Object.assign(fur.morphAttributes, geometry.morphAttributes);
  fur.morphTargetsRelative = geometry.morphTargetsRelative;
  fur.setAttribute("couche", new T.InstancedBufferAttribute(Float32Array.from({ length: count }, (_, i) => (i + 1) / count), 1));
  fur.instanceCount = count;
  return fur;
}
export const furry = {
  vertexHead: `attribute vec3 fil;
    attribute vec2 poil;
    attribute float couche;
    uniform float penche;
    varying vec3 vThread;
    varying vec2 vFur;
    varying float vThin;`,
  move: `{
      float long_ = poil.x * 0.05, t = couche;
      transformed += normal * (0.0002 + long_ * t * (1.0 - 0.55 * penche * t)) + fil * (long_ * penche * 0.95 * pow(t, 1.5));
      vFur = vec2(t, poil.y);
      vThin = 0.45 + 0.55 * smoothstep(0.0014, 0.0030, long_);
    }`,
  thread: `vec3 along = mix(normal, fil, penche * couche);
    #ifdef USE_SKINNING
    along = (skinMatrix * vec4(along, 0.0)).xyz;
    #endif
    vThread = normalMatrix * along;`,
  fragmentHead: `varying vec3 vThread;
    varying vec2 vFur;
    varying float vThin;
    uniform float frise, plein;`,
  // Each strand is a dot that gets thinner as the layers go up. From afar, the dots melt together: they then stay longer.
  cut: `vec2 spot = vMapUv + frise * vFur.x * vec2(cos(vFur.x * 9.0 + vMapUv.y * 5.0), sin(vFur.x * 9.0 + vMapUv.x * 5.0));
    vec4 strand = texture2D(map, spot, -0.6);
    vec2 wide_ = fwidth(vMapUv) * 256.0;
    strand.a *= 1.0 + 0.16 * log2(max(1.0, max(wide_.x, wide_.y)));
    float over = strand.a - min(1.0, vFur.x * (0.92 - plein) + 0.95 * (1.0 - vFur.y)), soft_ = max(0.06, 0.7 * fwidth(strand.a));
    diffuseColor.a = smoothstep(-soft_, soft_, over);
    // Hair just out of the skin is thin and pale.
    diffuseColor.a *= vThin;
    if (diffuseColor.a < 0.08) discard;
    diffuseColor.rgb *= (0.45 + 1.1 * strand.r) * (0.66 + 0.66 * vFur.x);`,
};
export { none };
