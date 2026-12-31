// The features someone sets on their own face in « Mon joueur »: how far each point goes for a longer nose or a wider jaw. Made
// by art/lanceur/traits.py, in the order of the points of the pieces of lib/lanceur.js. Used by it and by lib/cup-shape.js.
// `pack`: the tables of the file. `doses`: { name: how much }, see `traitsFor` in lib/people.mjs.
export async function readTraits(pack) {
  const list = {};
  for (const key of pack.names.filter((key) => key.endsWith(".qui"))) {
    const [piece, name] = key.split(".");
    (list[piece] ??= {})[name] = { who: await pack.whole(key), far: await pack.real(`${piece}.${name}.p`) };
  }
  return {
    // Moves the points of `piece`, in place.
    move(points, piece, doses) {
      for (const [name, much] of Object.entries(doses)) {
        const one = list[piece]?.[name];
        if (!one || !much) continue;
        for (let i = 0; i < one.who.length; i++) for (let k = 0; k < 3; k++) points[3 * one.who[i] + k] += much * one.far[3 * i + k];
      }
    },
  };
}
export const noTraits = { move() {} };

// The way the skin looks, once its points have moved: `was`, `now`, the points before and after. The edges of its picture are
// cut: the points on both sides share the same way. `normals`: of the points before, four whole numbers each, changed in place.
const welds = new WeakMap();
function weldOf(was) {
  if (!welds.has(was)) {
    const seen = new Map(),
      weld = new Uint16Array(was.length / 3);
    for (let i = 0; i < weld.length; i++) {
      const key = `${Math.round(was[3 * i] * 2e4)} ${Math.round(was[3 * i + 1] * 2e4)} ${Math.round(was[3 * i + 2] * 2e4)}`;
      if (!seen.has(key)) seen.set(key, i);
      weld[i] = seen.get(key);
    }
    welds.set(was, weld);
  }
  return welds.get(was);
}
function waysOf(points, faces, weld) {
  const out = new Float32Array(points.length);
  for (let i = 0; i < faces.length; i += 3) {
    const a = 3 * faces[i], b = 3 * faces[i + 1], c = 3 * faces[i + 2],
      ux = points[b] - points[a], uy = points[b + 1] - points[a + 1], uz = points[b + 2] - points[a + 2],
      vx = points[c] - points[a], vy = points[c + 1] - points[a + 1], vz = points[c + 2] - points[a + 2],
      x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const p of [a, b, c]) {
      const w = 3 * weld[p / 3];
      out[w] += x;
      out[w + 1] += y;
      out[w + 2] += z;
    }
  }
  for (let i = 0; i < out.length; i += 3) {
    const l = Math.hypot(out[i], out[i + 1], out[i + 2]) || 1;
    for (let k = 0; k < 3; k++) out[i + k] /= l;
  }
  return out;
}
export function relight(normals, was, now, faces) {
  const weld = weldOf(was),
    before = waysOf(was, faces, weld),
    after = waysOf(now, faces, weld);
  for (let i = 0; i < weld.length; i++) {
    const w = 3 * weld[i],
      n = [0, 1, 2].map((k) => normals[4 * i + k] / 127 + after[w + k] - before[w + k]),
      l = Math.hypot(...n) || 1;
    for (let k = 0; k < 3; k++) normals[4 * i + k] = Math.round((n[k] / l) * 127);
  }
}
