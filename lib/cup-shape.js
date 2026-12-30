import { panels } from "./vestiaire.mjs";
import * as T from "three";

// Reference heights from the existing six exports. Only the person in the ring is fitted.
const heights = { marius: 169, fanny: 168, jo: 181, zezette: 158, tonton: 185, nine: 172 };
const ramp = T.MathUtils.smoothstep;
const bell = x => Math.exp(-x * x);

export function cupScale(name, look) {
  return look?.height ? look.height / (heights[name] ?? 172) : 1;
}

// Moves the points of a piece to give someone a build and a face of their own. What is worn on the head goes through the
// same field as the skin, so it stays where it was put.
export function shapeOf(points, result, piece, look, eye) {
  const { width = 0, jaw = 0, nose = 0, age = 40, build = 0 } = look;
  const brow = piece === "sourcils";
  const torso = ["peau", "polo", "bermuda"].includes(piece);
  for (let i = 0; i < points.length; i += 3) {
    const x = points[i], y = points[i + 1], z = points[i + 2];
    const h = y - eye.y, w = Math.abs(x);
    let X = x, Y = y, Z = z;
    if (look.detail && piece === "bermuda") Y += look.detail.hem * (1 - ramp(y, 0.51, 0.74));
    if (torso && h < -0.13 && y > 0.63) {
      // The shirt follows the same field as the chest. Fade out before reaching the arms.
      const mass = build * 0.014 * ramp(y, 0.63, 0.89) * (1 - ramp(h, -0.32, -0.13)) * (1 - ramp(w, 0.16, 0.25));
      X += x * mass;
      Z += (z - 0.02) * mass * 1.5;
    }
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

export function cupWardrobe(him, parts) {
  let look = null;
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
    look = null;
  }
  return {
    reset,
    wear(next, who, body) {
      if (look === next) return;
      reset();
      look = next;
      him.scale.setScalar(who.size * cupScale(who.name, look));
      if (look && (look.width || look.jaw || look.build || look.detail)) {
        eye.fromArray(who.rest, 3 * body.index("eye_l"));
        for (const [piece, { mesh, whose }] of Object.entries(parts)) {
          // What `lib/coiffe.js` puts on the head is shaped there.
          if ((whose && whose !== who.name) || ["chaussures", "chaussettes"].includes(piece)) continue;
          const attr = mesh.geometry.attributes.position;
          const fitted = mutable(piece);
          shapeOf(attr.array, fitted.array, piece, look, eye);
          fitted.needsUpdate = true;
          mesh.geometry.setAttribute("position", fitted);
        }
      }
      // Tuck the short sleeve inside the jacket below the shoulder patch.
      if (panels[look?.tenue?.haut] >= 7) {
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
      const bottom = look?.tenue?.bas;
      if (bottom === "short" || bottom === "survet" || bottom === "jean") {
        const key = bottom === "short" ? "bermuda" : "peau";
        const mesh = parts[key].mesh, fit = mutable(key);
        if (bottom === "short") {
          for (let i = 1; i < fit.array.length; i += 3) fit.array[i] += .076 * (1 - ramp(fit.array[i], .56, .8));
        } else {
          // Taper the original shorts inside the new leg, preserving the waist.
          const shorts = parts.bermuda.mesh.geometry;
          const hem = mutable("bermuda");
          for (const side of ["l", "r"]) {
            const hip = new T.Vector3().fromArray(who.rest, body.index("thigh_" + side) * 3);
            const knee = new T.Vector3().fromArray(who.rest, body.index("calf_" + side) * 3);
            for (let i = 0; i < hem.count; i++) {
              if (hem.getX(i) * knee.x <= 0) continue;
              const t = (hip.y - hem.getY(i)) / (hip.y - knee.y);
              const amount = .55 * ramp(t, .33, .66);
              hem.setX(i, T.MathUtils.lerp(hem.getX(i), T.MathUtils.lerp(hip.x,knee.x,t), amount));
              hem.setZ(i, T.MathUtils.lerp(hem.getZ(i), T.MathUtils.lerp(hip.z,knee.z,t), amount));
            }
          }
          hem.needsUpdate = true;
          shorts.setAttribute("position", hem);
          // Tuck the hidden calf inside its trouser leg. Keep the ankle and the rig intact.
          for (const side of ["l", "r"]) {
            const knee = new T.Vector3().fromArray(who.rest, body.index("calf_" + side) * 3);
            const ankle = new T.Vector3().fromArray(who.rest, body.index("foot_" + side) * 3);
            for (let i = 0; i < fit.array.length; i += 3) {
              const y = fit.array[i + 1], t = (y - ankle.y) / (knee.y - ankle.y);
              if (t <= 0 || t >= 1.15 || fit.array[i] * knee.x < 0) continue;
              const under = .67 * ramp(t, 0, .15) * (1 - ramp(t, .93, 1.15));
              fit.array[i] += (T.MathUtils.lerp(ankle.x,knee.x,t) - fit.array[i]) * under;
              fit.array[i+2] += (T.MathUtils.lerp(ankle.z,knee.z,t) - fit.array[i+2]) * under;
            }
          }
        }
        fit.needsUpdate = true;
        mesh.geometry.setAttribute("position", fit);
      }
    },
    dispose() {
      reset();
      for (const [piece, attr] of buffers) parts[piece].mesh.geometry.setAttribute("cupPosition", attr);
    },
  };
}
