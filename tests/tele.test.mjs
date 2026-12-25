import assert from "node:assert/strict";
import test from "node:test";
import * as T from "three";
import { beam } from "../lib/tele.js";

test("le faisceau d'un projecteur n'élève jamais un nombre négatif à une puissance (#314)", () => {
  const { fragmentShader } = beam(new T.Vector3(7, 5, -17), new T.Vector3(1, 0, -10), 2.6).material,
    // Au bord du cône, `down` dépasse 1 d'un cheveu : la puce de certains téléphones dessine alors un point éblouissant.
    bases = [...fragmentShader.matchAll(/pow\((\w+\(.*?\)), /g)].map((m) => m[1]);
  assert.deepEqual(bases, ["min(edge, 1.0)", "max(0.0, 1.0 - down)"]);
});
