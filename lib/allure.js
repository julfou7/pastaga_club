// The length of the arms and legs, and how someone holds themselves: two choices of « Mon joueur » that move bones, never points.
// The one in the ring (lib/lanceur.js) and those on the edge (lib/bystanders.js) read them here. Documented in docs/PERSO-3D.md.
import * as T from "three";

const parts = { thigh: ["calf", "legs"], calf: ["foot", "legs"], upperarm: ["lowerarm", "arms"], lowerarm: ["hand", "arms"] },
  inArm = /^(lowerarm|hand|thumb|index|middle|ring|pinky)_/;
// `legs`, `arms`: how long, 1 as they are. Null when nothing changes.
export const limbsOf = (look) => ((look?.legs ?? 1) !== 1 || (look?.arms ?? 1) !== 1 ? { legs: look.legs ?? 1, arms: look.arms ?? 1 } : null);
// Where the joints are at rest with these limbs: the feet stay on the ground, what is above the legs goes up or down.
export function limbedRest(rest, names, limbs) {
  if (!limbs) return rest;
  const out = rest.slice(),
    at = (name, from = rest) => [0, 1, 2].map((k) => from[3 * names.indexOf(name) + k]),
    lift = (limbs.legs - 1) * (at("thigh_l")[1] - at("foot_l")[1]),
    // From one joint to the next, `much` times as long, and what hangs from there.
    grown = (p, from, to, much) => p + (to - from) * (much - 1);
  names.forEach((name, i) => {
    const side = name.slice(-2);
    for (let k = 0; k < 3; k++) {
      let v = rest[3 * i + k] + (k === 1 ? lift : 0);
      if (/^(calf|foot|ball)_/.test(name)) v = grown(v, at("thigh" + side)[k], at((name.startsWith("calf") ? "calf" : "foot") + side)[k], limbs.legs);
      else if (inArm.test(name)) v = grown(v, at("upperarm" + side)[k], at((name.startsWith("lowerarm") ? "lowerarm" : "hand") + side)[k], limbs.arms);
      out[3 * i + k] = v;
    }
  });
  return out;
}
// What lengthens the skin and the clothes with them: along the bone only, so that nobody gets fatter. [bone, matrix].
export function stretchesOf(rest, names, limbs) {
  if (!limbs) return [];
  const at = (name) => new T.Vector3().fromArray(rest, 3 * names.indexOf(name));
  return names.flatMap((name, i) => {
    const [, part, side] = name.match(/^(thigh|calf|upperarm|lowerarm)(?:_tw\d?)?_([lr])$/) ?? [];
    if (!part) return [];
    const [next, which] = parts[part],
      k = limbs[which] - 1,
      { x, y, z } = at(`${next}_${side}`).sub(at(`${part}_${side}`)).normalize();
    return k ? [[i, new T.Matrix4().set(1 + k * x * x, k * x * y, k * x * z, 0, k * y * x, 1 + k * y * y, k * y * z, 0, k * z * x, k * z * y, 1 + k * z * z, 0, 0, 0, 0, 1)]] : [];
  });
}

// In degrees, `x` forward, `z` towards their left. `clavicle`: the shoulders forward. `hip`: how far the hip they stand on goes up.
export const postures = {
  droit: { spine_01: -4, spine_03: -7, neck_01: 3, head: 5, clavicle: -14 },
  voute: { spine_02: 4, spine_03: 9, neck_01: 6, head: -13, clavicle: 8 },
  dehanche: { hip: 5 },
  menton: { spine_03: -3, neck_01: -5, head: -9 },
};
// What the arm that does not throw does during a throw, when it is chosen (issue 376): the turns of its bones, taken from two
// real gestures (`tranquille` and `goeland`, art/lanceur/tirs.json), the second one with its arm raised higher. `waits`: already so before he
// aims. `near`: how far the arm goes back, in degrees, for a thin body then for a broad one.
export const freeArms = {
  dos: { waits: true, near: [-14, 8], turns: { clavicle_l: [0.003, 0.073, 0.036, 0.997], upperarm_l: [0.295, 0.259, -0.129, 0.911], upperarm_tw_l: [0.517, -0.588, 0.002, 0.621], lowerarm_l: [-0.249, -0.219, 0.03, 0.943], lowerarm_tw1_l: [0.083, -0.078, 0.116, 0.987], lowerarm_tw2_l: [0.155, -0.146, 0.218, 0.952], hand_l: [0.276, -0.163, 0.137, 0.937] } },
  tendue: { turns: { clavicle_l: [0, 0.02, 0, 1], upperarm_l: [0.006, 0.01, 0.241, 0.97], upperarm_tw_l: [-0.15, 0.171, -0.001, 0.974], lowerarm_l: [0.114, 0.1, -0.014, 0.988], lowerarm_tw1_l: [0.083, -0.078, 0.116, 0.987], lowerarm_tw2_l: [0.155, -0.146, 0.218, 0.952], hand_l: [0.276, -0.163, 0.137, 0.937] } },
};
// How far the arms go back so that they still hang straight down.
export const leanOf = (posture) => ["spine_01", "spine_02", "spine_03"].reduce((sum, bone) => sum + (posture?.[bone] ?? 0), 0);
