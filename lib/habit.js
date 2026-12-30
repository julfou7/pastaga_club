// How a garment with a cut of its own follows someone. It is tailored on the usual man. Each of its points is held by three points
// of the polo and three of the skin (`suit`, written by art/lanceur/habiller.py): it goes where they go on another body, and takes
// the folds that were simulated for the polo.
import * as T from "three";
import { fleshOf, shapeOf } from "./cup-shape.js";

// The points next to each one, itself among them. Points at the same place (both sides of a seam) are one: `same`.
function neighbours({ attributes: { position }, index }) {
  const n = position.count,
    same = new Uint32Array(n),
    seen = new Map(),
    sets = [];
  for (let i = 0; i < n; i++) {
    const key = [position.getX(i), position.getY(i), position.getZ(i)].map((x) => Math.round(x * 5000)).join();
    if (!seen.has(key)) seen.set(key, i);
    same[i] = seen.get(key);
    sets.push(new Set([same[i]]));
  }
  for (let i = 0; i < index.count; i += 3) {
    const t = [0, 1, 2].map((k) => same[index.getX(i + k)]);
    for (const a of t) for (const b of t) sets[a].add(b);
  }
  const from = new Uint32Array(n + 1);
  for (let i = 0; i < n; i++) from[i + 1] = from[i] + sets[i].size;
  return { same, from, to: Uint32Array.from(sets.flatMap((s) => [...s])) };
}
const six = [0, 1, 2, 3, 4, 5];
// The tables of the folds of the polo, read at the points of the garment, in the shape `foldsOf` of lib/lanceur.js expects.
export async function foldsFor(polo, { who, much }, geometry, breathe) {
  const n = who.length / 6,
    near = neighbours(geometry);
  // Down the hem, the polo of the simulation flaps more than these cloths do. The sleeves take none: its folds pinched them on a raised arm.
  const low = Array.from({ length: n }, (_, i) => Math.min(1, Math.max(0.2, (geometry.attributes.position.getY(i) - 0.88) / 0.3)) * Math.min(1, Math.max(0, (0.24 - Math.abs(geometry.attributes.position.getX(i))) / 0.09)));
  async function whole(name) {
    const from = await polo.whole(name),
      columns = polo.columns(name),
      out = new from.constructor(n * columns);
    // Zones are kept whole; a move fades on the sleeves, which the skin holds.
    const share = name.endsWith(".zones");
    for (let i = 0; i < n; i++) {
      const held = much[6 * i] + much[6 * i + 1] + much[6 * i + 2];
      if (!held) continue;
      const all = share ? held : 255;
      for (let c = 0; c < columns; c++) {
        let sum = 0;
        for (let k = 0; k < 3; k++) sum += (much[6 * i + k] / all) * from[who[6 * i + k] * columns + c];
        out[i * columns + c] = Math.round(sum);
      }
    }
    // The two cloths do not hang the same way: only the wide moves are kept, or the hem would tear.
    let now = Float32Array.from(out),
      next = new Float32Array(now.length);
    for (let turn = 0; turn < 14; turn++) {
      await breathe();
      for (let i = 0; i < n; i++) {
        const [a, b] = [near.from[near.same[i]], near.from[near.same[i] + 1]];
        for (let c = 0; c < columns; c++) {
          let sum = 0;
          for (let k = a; k < b; k++) sum += now[near.to[k] * columns + c];
          next[i * columns + c] = b > a ? sum / (b - a) : now[i * columns + c];
        }
      }
      [now, next] = [next, now];
    }
    for (let i = 0; i < out.length; i++) out[i] = Math.round(now[i] * (share ? 1 : low[Math.floor(i / columns)]));
    return out;
  }
  return { whole, columns: polo.columns, step: polo.step };
}
// The hem hangs from the hips: a bent thigh takes only half of it along, or it would wrap around the thighs of someone crouching.
export function hung({ attributes: { skinIndex, skinWeight } }, names) {
  const hips = names.indexOf("pelvis"),
    leg = names.map((name) => /^(thigh|calf)_/.test(name)),
    [bones, weights] = [skinIndex.array, skinWeight.array];
  for (let i = 0; i < bones.length; i += 4) {
    const at = [0, 1, 2, 3].find((k) => bones[i + k] === hips && weights[i + k]);
    for (let k = 0; k < 4; k++) {
      const w = weights[i + k];
      if (at === undefined || !w || !leg[bones[i + k]]) continue;
      const kept = Math.round(w / 2);
      weights[i + k] = kept;
      weights[i + at] += w - kept;
    }
  }
}
// Its points on `who`, with the build of `look`.
export function fittedHabit({ from, suit: { who: held, much }, mesh, who, man, look, names }) {
  const n = held.length / 6,
    position = from.position.array.slice(),
    normal = from.normal.array.slice(),
    shape = (person, k) => (k < 3 ? (person.shapes.polo ?? man.shapes.polo) : (person.shapes.peau ?? man.shapes.peau));
  if (who !== man)
    for (let i = 0; i < n; i++)
      for (const k of six) {
        const w = much[6 * i + k] / 255;
        if (!w) continue;
        const [a, b] = [shape(who, k), shape(man, k)],
          j = held[6 * i + k];
        for (let c = 0; c < 3; c++) position[3 * i + c] += w * (a.position.array[3 * j + c] - b.position.array[3 * j + c]);
      }
  if (look.build) {
    const { skinIndex, skinWeight } = mesh.geometry.attributes;
    shapeOf(position, position, "habit", { build: look.build }, { y: 1.65, z: 0.05 }, { joints: fleshOf(who.rest, names), bones: skinIndex.array, weights: skinWeight.array });
  }
  if (who !== man || look.build) {
    // The light follows the new shape: the turn of each triangle, added to the normal it had.
    const turn = (points) => {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.BufferAttribute(points, 3));
      g.setIndex(mesh.geometry.index);
      g.computeVertexNormals();
      return g.attributes.normal.array;
    },
      [was, now] = [turn(from.position.array), turn(position)];
    for (let i = 0; i < n; i++) {
      const v = [0, 1, 2].map((c) => normal[4 * i + c] / 127 + now[3 * i + c] - was[3 * i + c]),
        l = Math.hypot(...v) || 1;
      for (let c = 0; c < 3; c++) normal[4 * i + c] = Math.round((127 * v[c]) / l);
    }
  }
  return { position: new T.BufferAttribute(position, 3), normal: new T.BufferAttribute(normal, 4, true) };
}
