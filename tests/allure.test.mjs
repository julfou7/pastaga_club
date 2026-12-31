// Longer arms and legs, and how someone holds themselves (lib/allure.js).
import assert from "node:assert/strict";
import { test } from "node:test";
import { limbedRest, limbsOf, postures, stretchesOf } from "../lib/allure.js";
import { cupScale } from "../lib/cup-shape.js";
import { figureFor } from "../lib/people.mjs";
import { groups, usual } from "../lib/perso.mjs";

const joints = {
    pelvis: [0, 0.95, 0], head: [0, 1.6, 0], thigh_l: [0.09, 0.93, 0], calf_l: [0.1, 0.5, 0.01], foot_l: [0.11, 0.08, -0.02], ball_l: [0.12, 0.02, 0.1],
    upperarm_l: [0.18, 1.42, 0], upperarm_tw_l: [0.18, 1.42, 0], lowerarm_l: [0.4, 1.25, 0], lowerarm_tw1_l: [0.5, 1.17, 0], hand_l: [0.6, 1.1, 0.02], index_01_l: [0.68, 1.04, 0.04],
  },
  names = Object.keys(joints),
  rest = Float32Array.from(names.flatMap((name) => joints[name])),
  at = (list, name) => [...list.slice(3 * names.indexOf(name), 3 * names.indexOf(name) + 3)],
  far = (list, a, b) => Math.hypot(...at(list, a).map((v, k) => v - at(list, b)[k])),
  near = (a, b) => assert.ok(Math.abs(a - b) < 1e-5, `${a} ${b}`);

test("les membres s'allongent, les pieds restent au sol et la main garde sa taille", () => {
  for (const legs of [0.91, 1.09]) {
    const out = limbedRest(rest, names, { legs, arms: 1.08 });
    near(at(out, "foot_l")[1], at(rest, "foot_l")[1]);
    near(far(out, "thigh_l", "calf_l"), legs * far(rest, "thigh_l", "calf_l"));
    near(far(out, "calf_l", "foot_l"), legs * far(rest, "calf_l", "foot_l"));
    near(far(out, "foot_l", "ball_l"), far(rest, "foot_l", "ball_l"));
    near(far(out, "pelvis", "head"), far(rest, "pelvis", "head"));
    near(far(out, "upperarm_l", "lowerarm_l"), 1.08 * far(rest, "upperarm_l", "lowerarm_l"));
    near(far(out, "lowerarm_l", "hand_l"), 1.08 * far(rest, "lowerarm_l", "hand_l"));
    near(far(out, "hand_l", "index_01_l"), far(rest, "hand_l", "index_01_l"));
  }
});
test("la peau s'allonge jusqu'à l'articulation suivante, sans grossir", () => {
  const [, longer] = stretchesOf(rest, names, { legs: 1.09, arms: 1 }).find(([i]) => names[i] === "thigh_l"),
    along = at(rest, "calf_l").map((v, k) => v - at(rest, "thigh_l")[k]),
    e = longer.elements,
    moved = [0, 1, 2].map((r) => e[r] * along[0] + e[4 + r] * along[1] + e[8 + r] * along[2]);
  moved.forEach((v, k) => near(v, 1.09 * along[k]));
  near(e[10], 1 + 0.09 * (along[2] / Math.hypot(...along)) ** 2);
});
test("qui n'a rien réglé ne change pas, et de longues jambes ne font pas grandir", () => {
  const plain = figureFor(usual).look;
  assert.equal(limbsOf(plain), null);
  assert.ok(!("posture" in plain));
  assert.equal(limbedRest(rest, names, null), rest);
  const long = figureFor({ ...usual, jambes: 10, bras: -10 }).look;
  assert.equal(long.height, plain.height);
  near(cupScale("", long) * (1 + 0.49 * (long.legs - 1)), cupScale("", plain));
});
test("chaque posture proposée est connue de la 3D", () => {
  for (const id of Object.keys(groups.posture.options)) assert.equal(id in postures, id !== "naturel", id);
});
