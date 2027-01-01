// The jewels of « Mon joueur » are made on the skin of whoever wears them (lib/bijoux.js).
import assert from "node:assert/strict";
import { test } from "node:test";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { jewelsOf } from "../lib/bijoux.js";
import { groups, hides, offered } from "../lib/perso.mjs";

// A rough body: what matters is where its joints are and that there is skin around them.
const joints = {
    pelvis: [0, 0.94, 0], neck_01: [0, 1.49, 0], head: [0, 1.58, 0.04],
    ...Object.fromEntries([["l", 1], ["r", -1]].flatMap(([side, s]) => [
      ["lowerarm", 0.3, 1.2, 0], ["hand", 0.5, 1.08, 0], ["index_01", 0.58, 1.03, 0.03], ["ring_01", 0.58, 1.03, -0.01], ["ring_02", 0.61, 1.01, -0.01], ["pinky_01", 0.57, 1.03, -0.03], ["pinky_02", 0.595, 1.01, -0.03],
    ].map(([name, x, y, z]) => [`${name}_${side}`, [s * x, y, z]]))),
  },
  names = Object.keys(joints),
  rest = names.flatMap((name) => joints[name]),
  tube = (from, to, r) => {
    const a = new T.Vector3(...from), b = new T.Vector3(...to), g = new T.CylinderGeometry(r, r, a.distanceTo(b), 16, 8);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()));
    return g.translate(...a.lerp(b, 0.5).toArray());
  },
  ball = (x, y, z, r) => new T.SphereGeometry(r, 16, 12).translate(x, y, z),
  mesh = (...pieces) => {
    const geometry = mergeGeometries(pieces.map((g) => g.toNonIndexed())), n = geometry.attributes.position.count;
    geometry.setAttribute("skinIndex", new T.BufferAttribute(new Uint16Array(4 * n).fill(2), 4));
    geometry.setAttribute("skinWeight", new T.BufferAttribute(Float32Array.from({ length: 4 * n }, (_, i) => (i % 4 ? 0 : 1)), 4));
    return { mesh: Object.assign(new T.Mesh(geometry), { visible: true }) };
  },
  sides = (make) => [make("l", 1), make("r", -1)],
  parts = {
    peau: mesh(tube([0, 1.2, 0], [0, 1.6, 0], 0.07), ball(0, 1.64, 0.04, 0.08), ...sides((_, s) => ball(s * 0.085, 1.63, 0.02, 0.02)), ...sides((s) => tube(joints[`lowerarm_${s}`], joints[`hand_${s}`], 0.03)), ...["ring", "pinky"].flatMap((f) => sides((s) => tube(joints[`${f}_01_${s}`], joints[`${f}_02_${s}`], 0.009)))),
    polo: mesh(tube([0, 0.9, 0], [0, 1.44, 0], 0.18)),
    bermuda: mesh(tube([0, 0.5, 0], [0, 0.98, 0], 0.16)),
  },
  made = (wears) => jewelsOf(wears, parts, rest, (name) => names.indexOf(name));

test("chaque bijou proposé a une forme, tenue par des os qui existent", () => {
  assert.deepEqual(made({}), {});
  for (const slot of ["poignet", "cou", "boucle", "bague", "ceinture"])
    for (const id of Object.keys(groups[slot].options)) {
      if (id === groups[slot].none || hides(slot, id, offered)) continue;
      const pieces = Object.values(made({ [slot]: id }));
      assert.ok(pieces.length, `${slot}:${id}`);
      for (const { attributes: { position, normal, color, skinIndex, skinWeight } } of pieces) {
        for (const a of [position, normal, color, skinWeight]) assert.ok(a.array.every(Number.isFinite), `${slot}:${id}`);
        assert.ok(skinIndex.array.every((bone) => bone < names.length), `${slot}:${id}`);
        for (let i = 0; i < skinWeight.count; i++) assert.ok(Math.abs(skinWeight.getX(i) + skinWeight.getY(i) + skinWeight.getZ(i) + skinWeight.getW(i) - 1) < 1e-3);
        // Light enough for a phone.
        assert.ok(position.count < 3 * 9000, `${slot}:${id} ${position.count / 3}`);
      }
    }
});
test("le côté choisi est le bon, la gauche du joueur étant du côté des x positifs", () => {
  const boxOf = (wears) => {
    const [g] = Object.values(made(wears));
    g.computeBoundingBox();
    return g.boundingBox;
  };
  const xOf = (wears) => {
    return boxOf(wears).getCenter(new T.Vector3()).x;
  };
  assert.ok(xOf({ poignet: "eponge" }) > 0.3);
  assert.ok(xOf({ poignet: "eponge", poignetcote: "droite" }) < -0.3);
  assert.ok(xOf({ boucle: "anneau", bouclecote: "gauche" }) > 0.05);
  assert.ok(xOf({ boucle: "anneau", bouclecote: "droite" }) < -0.05);
  const both = boxOf({ boucle: "anneau" });
  assert.ok(both.max.x > 0.05 && both.min.x < -0.05);
});
test("la serviette, le foulard et la banane sont posés devant, au bon étage, et des deux côtés", () => {
  const boxOf = (wears) => {
    const [g] = Object.values(made(wears));
    g.computeBoundingBox();
    return g.boundingBox;
  };
  const towel = boxOf({ cou: "serviette" }), scarf = boxOf({ cou: "foulard" }), pouch = boxOf({ ceinture: "banane" });
  for (const box of [towel, scarf, pouch]) assert.ok(box.max.x > 0.05 && box.min.x < -0.05);
  // Over the polo of this body, 18 cm from its middle.
  assert.ok(towel.max.z > 0.18 && pouch.max.z > 0.2);
  assert.ok(towel.min.y < 1.25 && towel.min.y > 0.98, `serviette ${towel.min.y}`);
  assert.ok(scarf.min.y > 1.3 && scarf.max.y < 1.56, `foulard ${scarf.min.y} ${scarf.max.y}`);
  assert.ok(pouch.min.y > 0.85 && pouch.max.y < 1.1, `banane ${pouch.min.y} ${pouch.max.y}`);
});
test("poser un bijou reste léger : il est refait à chaque fois que le joueur change", () => {
  // Counted, not timed: the faces looked at closely, whatever the computer.
  const { intersectTriangle } = T.Ray.prototype;
  let looked = 0;
  T.Ray.prototype.intersectTriangle = function (...args) {
    looked++;
    return intersectTriangle.apply(this, args);
  };
  try {
    for (const slot of ["poignet", "cou", "boucle", "bague", "ceinture"])
      for (const id of Object.keys(groups[slot].options)) {
        looked = 0;
        made({ [slot]: id });
        assert.ok(looked < 100000, `${slot}:${id} ${looked}`);
      }
  } finally {
    T.Ray.prototype.intersectTriangle = intersectTriangle;
  }
});
