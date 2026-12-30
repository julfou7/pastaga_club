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
      if (!look || (!look.width && !look.jaw && !look.build && !look.detail)) return;
      eye.fromArray(who.rest, 3 * body.index("eye_l"));
      for (const [piece, { mesh, whose }] of Object.entries(parts)) {
        // What `lib/coiffe.js` puts on the head is shaped there.
        if ((whose && whose !== who.name) || ["chaussures", "chaussettes"].includes(piece)) continue;
        const attr = mesh.geometry.attributes.position;
        originals.set(piece, attr);
        // Reuse a single position buffer per mesh, even across rounds.
        if (!buffers.has(piece)) buffers.set(piece, new T.BufferAttribute(new Float32Array(attr.array.length), 3));
        const fitted = buffers.get(piece);
        shapeOf(attr.array, fitted.array, piece, look, eye);
        fitted.needsUpdate = true;
        mesh.geometry.setAttribute("position", fitted);
      }
    },
    dispose() {
      reset();
      for (const [piece, attr] of buffers) parts[piece].mesh.geometry.setAttribute("cupPosition", attr);
    },
  };
}
