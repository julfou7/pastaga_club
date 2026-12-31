// How a garment with a cut of its own follows someone. It is tailored on the usual man. Each of its points is held by three points
// of the polo and three of the skin (`suit`, written by art/lanceur/habiller.py): it goes where they go on another body, and takes
// the folds that were simulated for the polo.
import * as T from "three";
import { shapeOf, skinOf } from "./cup-shape.js";
import { wornTop } from "./port-haut.js";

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
// Sleeves turn with the arm without losing their width. The usual sum of the bones squeezes a cloth that several of them turn in
// different ways, as at the top of a raised arm: here their turns are mixed, then applied (dual quaternions).
export function rounded(shader) {
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", `#include <common>
      vec4 turnOf(mat4 m) {
        vec4 s = vec4(m[0][0] - m[1][1] - m[2][2], m[1][1] - m[0][0] - m[2][2], m[2][2] - m[0][0] - m[1][1], m[0][0] + m[1][1] + m[2][2]),
          a = vec4(m[2][1] + m[1][2], m[0][2] + m[2][0], m[1][0] + m[0][1], 0.), b = vec4(m[1][2] - m[2][1], m[2][0] - m[0][2], m[0][1] - m[1][0], 0.);
        float big = max(max(s.x, s.y), max(s.z, s.w)), r = sqrt(max(1. + big, 1e-6)), k = .5 / r;
        if (big == s.w) return vec4(b.xyz * k, .5 * r);
        if (big == s.x) return vec4(.5 * r, a.z * k, a.y * k, b.x * k);
        if (big == s.y) return vec4(a.z * k, .5 * r, a.x * k, b.y * k);
        return vec4(a.y * k, a.x * k, .5 * r, b.z * k);
      }
      // A bone that is longer or shorter than usual, along itself only: its turn alone.
      mat3 stiff(mat3 m) {
        mat3 more = transpose(m) * m - mat3(1.);
        float much = more[0][0] + more[1][1] + more[2][2];
        if (abs(much) < 1e-3) return m;
        float longer = sqrt(1. + much);
        return m - m * more * ((longer - 1.) / (longer * much));
      }
      vec3 turned(vec4 q, vec3 v) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
      vec4 armTurn, armMove, firstTurn;
      void armBone(mat4 m, float w) {
        if (w <= 0.) return;
        mat3 turn = stiff(mat3(m));
        vec4 q = turnOf(mat4(turn));
        // What lengthens the arm (lib/allure.js) is left in the way the point goes.
        vec3 go = (m * vec4(position, 1.)).xyz - turn * position;
        if (dot(q, firstTurn) < 0.) q = -q;
        armTurn += w * q;
        armMove += w * .5 * vec4(q.w * go + cross(go, q.xyz), -dot(go, q.xyz));
      }`)
    .replace("#include <skinbase_vertex>", `#include <skinbase_vertex>
      float asArm = smoothstep(.2, .26, abs(position.x)) * smoothstep(1.02, 1.1, position.y + .9 * max(abs(position.x) - .2, 0.));
      // At the elbow, which bends more than it turns, that way alone would swell.
      asArm *= 1. - .75 * exp(-pow((abs(position.x) - .362) / .055, 2.));
      if (asArm > 0.) {
        armTurn = armMove = vec4(0.);
        firstTurn = turnOf(mat4(stiff(mat3(boneMatX))));
        armBone(boneMatX, skinWeight.x); armBone(boneMatY, skinWeight.y); armBone(boneMatZ, skinWeight.z); armBone(boneMatW, skinWeight.w);
        float size = 1. / length(armTurn);
        armTurn *= size;
        armMove *= size;
      }`)
    .replace("#include <skinnormal_vertex>", `vec3 cutNormal = objectNormal;
      #include <skinnormal_vertex>
      if (asArm > 0.) objectNormal = mix(normalize(objectNormal), turned(armTurn, cutNormal), asArm);`)
    .replace("#include <skinning_vertex>", `vec3 cutPoint = transformed;
      #include <skinning_vertex>
      if (asArm > 0.) transformed = mix(transformed, turned(armTurn, cutPoint) + 2. * (armTurn.w * armMove.xyz - armMove.w * armTurn.xyz + cross(armTurn.xyz, armMove.xyz)), asArm);`);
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
// Shoulder, elbow and wrist, on each side.
const armsOf = (rest, names) => ["l", "r"].map((side) => ["upperarm_", "lowerarm_", "hand_"].map((bone) => [...rest.slice(3 * names.indexOf(bone + side), 3 * names.indexOf(bone + side) + 3)]));
// `move` shared between neighbours, `turns` times: a thin strap goes along in one piece, without teeth on its edge.
const nearby = new WeakMap();
function evened(move, geometry, turns) {
  if (!turns) return;
  const { attributes, index } = geometry;
  if (!nearby.has(index)) nearby.set(index, neighbours({ attributes, index }));
  const { same, from, to } = nearby.get(index);
  for (let turn = 0; turn < turns; turn++) {
    const was = move.slice();
    for (let i = 0; i < same.length; i++) {
      const [a, b] = [from[same[i]], from[same[i] + 1]];
      for (let c = 0; c < 3; c++) {
        let sum = 0;
        for (let k = a; k < b; k++) sum += was[3 * to[k] + c];
        move[3 * i + c] = sum / (b - a);
      }
    }
  }
}
// Its points on `who`, with the build of `look`. `even`: see `evened`.
export function fittedHabit({ from, suit: { who: held, much }, mesh, who, man, look, names, piece = "habit", way = null, patron, even = 0 }) {
  const n = held.length / 6,
    { skinIndex, skinWeight } = from,
    worn = way && wornTop(from.position.array, mesh.geometry.attributes.uv.array, patron, armsOf(man.rest, names), way),
    position = worn?.points ?? from.position.array.slice(),
    bones = worn?.from ? { skinIndex: skinIndex.clone(), skinWeight: skinWeight.clone() } : { skinIndex, skinWeight },
    // The point whose place it took along the arm, if it moved.
    as = (i) => (worn?.from && worn.from[i] >= 0 ? worn.from[i] : i),
    normal = from.normal.array.slice(),
    // Shoes and socks follow the usual ones first, not the polo.
    shape = (person, k) => {
      const on = k > 2 ? "peau" : ["chaussures", "chaussettes"].includes(piece) ? piece : "polo";
      return person.shapes[on] ?? man.shapes[on];
    };
  if (who !== man) {
    const move = new Float32Array(3 * n);
    for (let i = 0; i < n; i++)
      for (const k of six) {
        const w = much[6 * as(i) + k] / 255;
        if (!w) continue;
        const [a, b] = [shape(who, k), shape(man, k)],
          j = held[6 * as(i) + k];
        for (let c = 0; c < 3; c++) move[3 * i + c] += w * (a.position.array[3 * j + c] - b.position.array[3 * j + c]);
      }
    evened(move, mesh.geometry, even);
    for (let i = 0; i < 3 * n; i++) position[i] += move[i];
  }
  if (worn?.from)
    for (let i = 0; i < n; i++) if (as(i) !== i) for (const [name, a] of Object.entries(bones)) for (let k = 0; k < 4; k++) a.array[4 * i + k] = from[name].array[4 * as(i) + k];
  const { build = 0, belly = 0, shoulders = 0 } = look,
    own = piece !== "chaussures" && (build || belly || shoulders);
  if (own) {
    shapeOf(position, position, piece, { build, belly, shoulders }, { y: 1.65, z: 0.05 }, skinOf(who.rest, names, bones.skinIndex.array, bones.skinWeight.array));
  }
  if (who !== man || own || worn) {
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
  return { position: new T.BufferAttribute(position, 3), normal: new T.BufferAttribute(normal, 4, true), ...bones };
}
