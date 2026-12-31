import { panels } from "./vestiaire.mjs";
import { isLong } from "./garde-robe-bas.mjs";
import { socksOf } from "./garde-robe-pieds.mjs";
import { habitOf, wayOf } from "./garde-robe.mjs";
import { relight } from "./traits.js";
import * as T from "three";

// Reference heights from the existing six exports. Only the person in the ring is fitted.
const heights = { marius: 169, fanny: 168, jo: 181, zezette: 158, tonton: 185, nine: 172, enfant: 132 };
const ramp = T.MathUtils.smoothstep;
const bell = x => Math.exp(-x * x);

export function cupScale(name, look) {
  const usual = heights[name] ?? 172;
  // Long legs do not make anyone taller: that is chosen elsewhere. A leg is 49 % of a body.
  return look?.height ? look.height / (usual * (1 + 0.49 * ((look.legs ?? 1) - 1))) : 1;
}

// Next to their body, two of the six bases have a head too large, with the chin down in the collar. `size` around the top of
// the neck, `lift` in metres. A head then goes 7.2 to 7.7 times in their height, as for real people of their age.
const heads = { marius: { size: 0.915, lift: 0.013 }, zezette: { size: 0.965, lift: 0.004 } };
const held = ["head", "eye_l", "eye_r"];
// Done once, when someone arrives: `points` and the joints `rest` change in place. What `lib/coiffe.js` makes follows the skin.
export function fitHead(name, rest, names, pieces) {
  const fix = heads[name];
  if (!fix) return;
  const own = held.map((bone) => names.indexOf(bone)),
    pivot = [...rest.subarray(3 * own[0], 3 * own[0] + 3)],
    move = (list, i, much) => {
      for (let k = 0; k < 3; k++) list[i + k] += ((list[i + k] - pivot[k]) * (fix.size - 1) + (k === 1 ? fix.lift : 0)) * much;
    };
  for (const { points, bones, weights } of pieces)
    for (let i = 0; i < points.length / 3; i++) {
      let much = 0;
      for (let k = 4 * i; k < 4 * i + 4; k++) if (own.includes(bones[k])) much += weights[k] / 255;
      if (much) move(points, 3 * i, Math.min(1, much));
    }
  for (const bone of own) move(rest, 3 * bone, 1);
}

// The hem of the polo, simulated a little long, hid the top of the legs and made them look short.
export function fitHem(points) {
  for (let i = 1; i < points.length; i += 3) points[i] += 0.035 * (1 - ramp(points[i], 0.8, 1.04));
}

// The build changes the whole body together, never the waist alone: an arm, a leg or a neck gets thinner around its bone, the
// chest around the spine. The joints, the hands, the feet and the head stay: every gesture and every grip is the same.
// How much of it each limb takes at its start, then at its end, and the joint it goes to.
const limbs = { upperarm: [0.75, 0.75, "lowerarm"], lowerarm: [0.75, 0.2, "hand"], thigh: [0.6, 0.6, "calf"], calf: [0.6, 0, "foot"] };
export function fleshOf(rest, names) {
  const at = (bone) => [...rest.slice(3 * names.indexOf(bone), 3 * names.indexOf(bone) + 3)];
  return names.map((name) => {
    if (/^(pelvis|spine|ventre|clavicle)/.test(name)) return { torso: true };
    if (name === "neck_01") return { from: at(name), to: at("head"), much: [0.55, 0.35] };
    const [, limb, side] = name.match(/^(upperarm|lowerarm|thigh|calf)(?:_tw\d?)?_([lr])$/) ?? [];
    if (!limb) return null;
    const [first, last, next] = limbs[limb];
    return { from: at(`${limb}_${side}`), to: at(`${next}_${side}`), much: [first, last], hip: limb === "thigh" };
  });
}
const massOf = (build) => build * (build < 0 ? 0.0066 : 0.009);
// How much wider than usual an arm is.
export const armGirth = (build) => 1 + massOf(build) * limbs.upperarm[0];
// Shoulders of their own: `wide`, how far each one goes outwards, in metres. The whole arm goes with it, with its joints.
const farther = /^(upperarm|lowerarm|hand|thumb|index|middle|ring|pinky)_/;
export function frameOf(rest, names, wide) {
  const out = rest.slice();
  names.forEach((name, i) => {
    if (farther.test(name)) out[3 * i] += name.endsWith("_l") ? wide : -wide;
  });
  return out;
}
// The same for a point: all of it on the arm, less and less of it towards the spine and down the chest.
function broaden(wide, arms, bones, weights, i, x, y) {
  const across = Math.min(1, Math.abs(x) / 0.17) * ramp(y, 1.08, 1.34);
  let much = 0;
  for (let k = (4 * i) / 3; k < (4 * i) / 3 + 4; k++) if (weights[k]) much += (weights[k] / 255) * (arms[bones[k]] ?? across);
  return Math.sign(x) * wide * much;
}
// A belly, `round` metres forward at most. Cloth falls straight from there; the skin and the waist of the shorts come back.
const bellyOf = (round, piece, x, y, z) =>
  round * ramp(z, -0.03, 0.09) * bell(x / 0.17) * (y > 1.03 ? bell((y - 1.03) / 0.13) : piece === "peau" || piece === "bermuda" ? bell((y - 1.03) / 0.13) : 1 - 0.35 * ramp(1.03 - y, 0, 0.25));
// A point of the body or of its clothes, moved by its bones. `build`: from -26, lean, to 20, stout.
function flesh(build, joints, bones, weights, i, x, y, z, out) {
  const thin = build < 0,
    mass = massOf(build);
  out[0] = out[1] = out[2] = 0;
  for (let k = (4 * i) / 3; k < (4 * i) / 3 + 4; k++) {
    const joint = weights[k] && joints[bones[k]],
      w = weights[k] / 255;
    if (!joint) continue;
    // The hip follows the belly down to the top of the leg: the cloth there is held by both.
    const trunk = joint.torso ? 1 : joint.hip ? ramp(y, 0.62, 0.84) : 0;
    if (trunk) {
      // The waist first, then the chest and the hips.
      const here = mass * (0.5 + 0.5 * ramp(y, 0.82, 1.02) - 0.55 * ramp(y, 1.12, 1.42)),
        deep = z - 0.02,
        // The belly goes forward.
        front = 1 + (thin ? 0.35 : 0.7) * ramp(deep, -0.03, 0.06);
      out[0] += trunk * w * x * here;
      out[2] += trunk * w * deep * here * front;
      if (trunk === 1) continue;
    }
    const { from, to, much } = joint,
      axis = [to[0] - from[0], to[1] - from[1], to[2] - from[2]],
      t = Math.max(0, Math.min(1, ((x - from[0]) * axis[0] + (y - from[1]) * axis[1] + (z - from[2]) * axis[2]) / (axis[0] ** 2 + axis[1] ** 2 + axis[2] ** 2))),
      here = (1 - trunk) * w * mass * (much[0] + (much[1] - much[0]) * t);
    out[0] += here * (x - from[0] - axis[0] * t);
    out[1] += here * (y - from[1] - axis[1] * t);
    out[2] += here * (z - from[2] - axis[2] * t);
  }
}

// How much a point belongs to the trunk.
function trunkOf({ joints, bones, weights }, i) {
  let much = 0;
  for (let k = (4 * i) / 3; k < (4 * i) / 3 + 4; k++) if (joints[bones[k]]?.torso || joints[bones[k]]?.hip) much += weights[k] / 255;
  return much;
}
// What `shapeOf` has to know of a piece to follow its bones. No arm goes on `null`: it is on the trunk, or follows the chest.
export const skinOf = (rest, names, bones, weights) => ({ joints: fleshOf(rest, names), arms: names.map((name) => (farther.test(name) ? 1 : /^(head|eye|neck|pelvis|thigh|calf|foot|ball|ventre)/.test(name) ? 0 : null)), bones, weights });
// Moves the points of a piece to give someone a build and a face of their own. What is worn on the head goes through the
// same field as the skin, so it stays where it was put. `skin`: see `skinOf`, for a piece that has a build.
export function shapeOf(points, result, piece, look, eye, skin = null) {
  const { width = 0, jaw = 0, nose = 0, age = 40, build = 0, belly = 0, shoulders = 0 } = look;
  const brow = piece === "sourcils";
  const move = [0, 0, 0];
  for (let i = 0; i < points.length; i += 3) {
    const x = points[i], y = points[i + 1], z = points[i + 2];
    const h = y - eye.y, w = Math.abs(x);
    let X = x, Y = y, Z = z;
    if (look.detail && piece === "bermuda") Y += look.detail.hem * (1 - ramp(y, 0.51, 0.74));
    if (skin && build) {
      flesh(build, skin.joints, skin.bones, skin.weights, i, x, y, z, move);
      X += move[0];
      Y += move[1];
      Z += move[2];
    }
    if (skin && shoulders) X += broaden(shoulders, skin.arms, skin.bones, skin.weights, i, x, y);
    // Not on the hands that hang beside it.
    if (skin && belly && w < 0.25 && y > 0.6 && y < 1.4) Z += bellyOf(belly, piece, x, y, z) * trunkOf(skin, i);
    if (h > -0.17 && w < 0.22) {
      const head = ramp(h, -0.17, -0.095);
      const chin = bell((h + 0.073) / 0.043);
      X += x * head * (width + jaw * chin) * 0.01;
      Y -= h * head * width * 0.005;
      if (z > eye.z && w < 0.042) {
        Z += 0.001 * nose * bell(x / 0.018) * bell((h + 0.024) / 0.023) * ramp(z - eye.z, 0, 0.02);
      }
      if (look.detail) {
        const { arch, cheek, chin: length, bridge, eyes } = look.detail;
        const front = ramp(z - eye.z, -0.076, -0.009);
        const socket = bell((w-0.033)/0.029) * bell(h/0.025) * front;
        const malar = bell((h+0.032)/0.024) * bell((w-0.054)/0.03) * front;
        X += Math.sign(x) * (0.005 * eyes * socket + 0.008 * cheek * malar);
        Y += 0.004 * arch * socket - 0.012 * length * ramp(-h,0.065,0.108) * front;
        Z += 0.009 * cheek * malar + 0.009 * length * chin * front;
        X += x * bridge * bell((h+0.031)/0.021) * bell(x/0.023) * front;
        if (brow) Y += arch * (w - 0.022) * 0.22;
      }
      if (brow) Y += (40 - age) * 0.00009;
    }
    result[i] = X;
    result[i + 1] = Y;
    result[i + 2] = Z;
  }
}

// `trace(points, piece, doses)`: the features of a face, see lib/traits.js.
export function cupWardrobe(him, parts, trace = () => {}) {
  let look = null,
    // The skin as it takes the light with its own features, over the usual one, `lit`.
    lit = null,
    relit = null;
  const originals = new Map(), buffers = new Map(), eye = new T.Vector3();
  function mutable(piece) {
    const geometry = parts[piece].mesh.geometry, attr = geometry.attributes.position;
    if (originals.has(piece)) return buffers.get(piece);
    originals.set(piece, attr);
    if (buffers.get(piece)?.count !== attr.count) buffers.set(piece, attr.clone());
    const fitted = buffers.get(piece);
    fitted.array.set(attr.array);
    geometry.setAttribute("position", fitted);
    return fitted;
  }
  function reset() {
    if (!look) return;
    for (const [piece, attr] of originals) parts[piece].mesh.geometry.setAttribute("position", attr);
    originals.clear();
    if (lit) parts.peau.mesh.geometry.setAttribute("normal", lit);
    lit = null;
    look = null;
  }
  return {
    reset,
    wear(next, who, body) {
      if (look === next) return;
      reset();
      look = next;
      him.scale.setScalar(who.size * cupScale(who.name, look));
      if (look && (look.width || look.jaw || look.build || look.belly || look.shoulders || look.detail || look.traits)) {
        eye.fromArray(who.rest, 3 * body.index("eye_l"));
        const own = look.build || look.belly || look.shoulders ? skinOf(who.rest, body.names) : null;
        for (const [piece, { mesh, whose }] of Object.entries(parts)) {
          // What `lib/coiffe.js` puts on the head is shaped there.
          if ((whose && whose !== who.name) || ["chaussures", "chaussettes"].includes(piece)) continue;
          const attr = mesh.geometry.attributes.position;
          const fitted = mutable(piece);
          const { skinIndex, skinWeight } = mesh.geometry.attributes;
          if (look.traits) trace(fitted.array, piece, look.traits);
          shapeOf(fitted.array, fitted.array, piece, look, eye, own && skinIndex ? { ...own, bones: skinIndex.array, weights: skinWeight.array } : null);
          if (piece === "peau" && look.traits) {
            lit = mesh.geometry.attributes.normal;
            if (relit?.count !== lit.count) relit = lit.clone();
            relit.array.set(lit.array);
            relight(relit.array, attr.array, fitted.array, (parts.peau.faces?.[0] ?? mesh.geometry.index).array);
            relit.needsUpdate = true;
            mesh.geometry.setAttribute("normal", relit);
          }
          fitted.needsUpdate = true;
          mesh.geometry.setAttribute("position", fitted);
        }
      }
      // Tuck the short sleeve inside the jacket below the shoulder patch.
      const habit = habitOf(look);
      if (!habit && panels[look?.tenue?.haut] >= 7) {
        const polo = parts.polo.mesh.geometry, shirt = mutable("polo"), original = shirt;
        const delta = new T.Vector3(), axis = new T.Vector3();
        for (const side of ["l", "r"]) {
          const shoulder = new T.Vector3().fromArray(who.rest, body.index("upperarm_" + side) * 3);
          axis.fromArray(who.rest, body.index("lowerarm_" + side) * 3).sub(shoulder);
          const lengthSq = axis.lengthSq();
          if (!lengthSq) continue;
          for (let i = 0; i < shirt.count; i++) {
            delta.fromBufferAttribute(original, i);
            if (delta.x * shoulder.x <= 0) continue;
            const v = 1 - polo.attributes.uv.getY(i);
            if (v < .58 || v > .75) continue;
            delta.sub(shoulder);
            const t = delta.dot(axis) / lengthSq;
            delta.addScaledVector(axis, -t);
            const tuck = .84 * ramp(v, .645, .70);
            delta.multiplyScalar(1 - tuck).addScaledVector(axis, t).add(shoulder);
            shirt.setXYZ(i, delta.x, delta.y, delta.z);
          }
        }
        shirt.needsUpdate = true;
        polo.setAttribute("position", shirt);
      }
      // A long sleeve of its own cut goes over the arm: the skin under it is thinner, up to the wrist.
      // The bottom of the neck goes further in, but under the shirt, whose collar is open.
      // The top of the shoulders too: a broad one came through.
      // Not under a tank top, whose own skin starts there.
      if (habit && habit.coupe !== "marcel") {
        const { mesh } = parts.peau, open = habit.coupe.startsWith("chemise"), fit = mutable("peau"), n = mesh.geometry.attributes.normal, neck = who.rest[body.index("neck_01") * 3 + 1];
        for (let i = 0; i < fit.count; i++) {
          const [x, y] = [fit.getX(i), fit.getY(i)], side = Math.abs(x), k = side > 0.1 && side < 0.26 && y > neck - 0.2 && y < neck + 0.02 ? 0.012 * ramp(side, 0.1, 0.125) * (1 - ramp(side, 0.21, 0.26)) : !open && side < 0.13 && y < neck - 0.03 && y > neck - 0.3 ? 0.016 * (1 - ramp(y, neck - 0.09, neck - 0.03)) : 0;
          if (k) fit.setXYZ(i, x - k * n.getX(i), y - k * n.getY(i), fit.getZ(i) - k * n.getZ(i));
        }
        fit.needsUpdate = true;
        mesh.geometry.setAttribute("position", fit);
      }
      if (habit && !["tshirt", "chemise", "polo-court", "polo-zip", "gilet", "marcel"].includes(habit.coupe)) {
        const { mesh } = parts.peau, fit = mutable("peau"), rest = look.shoulders ? frameOf(who.rest, body.names, look.shoulders) : who.rest, upper = new T.Vector3(), from = new T.Vector3(), axis = new T.Vector3(), point = new T.Vector3();
        for (const side of ["l", "r"]) for (const [a, b, first, last] of [["upperarm_", "lowerarm_", 1, 1], ["lowerarm_", "hand_", 1, 0]]) {
          from.fromArray(rest, body.index(a + side) * 3);
          axis.fromArray(rest, body.index(b + side) * 3).sub(from);
          const long = axis.lengthSq();
          if (a === "upperarm_") upper.copy(axis);
          for (let i = 0; i < fit.count; i++) {
            point.fromBufferAttribute(fit, i).sub(from);
            let t = point.dot(axis) / long;
            if (t > 1 || fit.getX(i) * axis.x <= 0) continue;
            if (t <= 0) {
              // The corner of the elbow, past the end of the upper arm and before the start of the other one.
              if (a !== "lowerarm_" || point.dot(upper) <= 0) continue;
              t = 0;
            }
            point.addScaledVector(axis, -t);
            if (point.lengthSq() > 0.0075) continue;
            // Bare again below a sleeve that is up.
            const up = wayOf(look)?.sleeves?.bare - 1;
            if (up && a === "lowerarm_" && t > up + 0.06) continue;
            const thin = (up && a === "lowerarm_" ? 1 - ramp(t, up - 0.26, up + 0.02) : 1) * (habit.coupe === "bateau" ? 0.2 : 0.42) * (last ? 1 : 1 - ramp(t, habit.coupe === "bateau" ? 0.55 : 0.7, habit.coupe === "bateau" ? 0.68 : 0.88));
            point.multiplyScalar(1 - thin).addScaledVector(axis, t).add(from);
            fit.setXYZ(i, point.x, point.y, point.z);
          }
        }
        fit.needsUpdate = true;
        mesh.geometry.setAttribute("position", fit);
      }
      if (look?.tenue?.bas === "short") {
        const { mesh } = parts.bermuda, fit = mutable("bermuda");
        for (let i = 1; i < fit.array.length; i += 3) fit.array[i] += .076 * (1 - ramp(fit.array[i], .56, .8));
        fit.needsUpdate = true;
        mesh.geometry.setAttribute("position", fit);
      }
      // Long socks fit closely: the calf is a little thinner under them.
      if (socksOf(look)?.coupe === "haute" && !isLong(look.tenue.bas)) {
        const { mesh } = parts.peau, fit = mutable("peau");
        for (const side of ["l", "r"]) {
          const [knee, ankle] = ["calf_", "foot_"].map((bone) => new T.Vector3().fromArray(who.rest, body.index(bone + side) * 3));
          for (let i = 0; i < fit.array.length; i += 3) {
            const y = fit.array[i + 1], t = (y - ankle.y) / (knee.y - ankle.y);
            if (y > .41 || fit.array[i] * knee.x < 0 || Math.abs(fit.array[i] - knee.x) > .17) continue;
            const under = .16 * (1 - ramp(y, .375, .405));
            fit.array[i] += (T.MathUtils.lerp(ankle.x, knee.x, t) - fit.array[i]) * under;
            fit.array[i + 2] += (T.MathUtils.lerp(ankle.z, knee.z, t) - fit.array[i + 2]) * under;
          }
        }
        fit.needsUpdate = true;
        mesh.geometry.setAttribute("position", fit);
      }
      // Under trousers (lib/garde-robe-bas.mjs), the calf goes inside its leg. The ankle and the rig stay.
      if (isLong(look?.tenue?.bas)) {
        const { mesh } = parts.peau, fit = mutable("peau");
        for (const side of ["l", "r"]) {
          const knee = new T.Vector3().fromArray(who.rest, body.index("calf_" + side) * 3);
          const ankle = new T.Vector3().fromArray(who.rest, body.index("foot_" + side) * 3);
          const hip = new T.Vector3().fromArray(who.rest, body.index("thigh_" + side) * 3);
          for (let i = 0; i < fit.array.length; i += 3) {
            const y = fit.array[i + 1], high = y > knee.y, [low, top] = high ? [knee, hip] : [ankle, knee], t = (y - low.y) / (top.y - low.y);
            // The thigh too, up to the hip: it came through at the crotch.
            if (t <= 0 || t >= 1.2 || fit.array[i] * knee.x < 0 || Math.abs(fit.array[i] - knee.x) > .17) continue;
            const under = high ? .67 - .3 * ramp(t, 0, .6) : .67 * ramp(t, 0, .15), k = Math.min(t, 1);
            fit.array[i] += (T.MathUtils.lerp(low.x,top.x,k) - fit.array[i]) * under;
            fit.array[i+2] += (T.MathUtils.lerp(low.z,top.z,k) - fit.array[i+2]) * under;
          }
        }
        fit.needsUpdate = true;
        mesh.geometry.setAttribute("position", fit);
      }
    },
    dispose() {
      reset();
      if (relit) parts.peau.mesh.geometry.setAttribute("cupNormal", relit);
      for (const [piece, attr] of buffers) parts[piece].mesh.geometry.setAttribute("cupPosition", attr);
    },
  };
}
