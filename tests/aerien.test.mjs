import test from "node:test";
import assert from "node:assert/strict";
import { breathAt, tensionAt } from "../lib/gesture.mjs";
import { ownView } from "../lib/cameras.mjs";

test("La réaction reste rare, après le lâcher, sur le dernier tir à score serré", () => {
  const shot = { actor: 0, id: 3, k: 1, aim: { style: 2 } };
  const lean = (t, changes = {}, left = [0], score = [6, 6]) => tensionAt(left, score, { ...shot, ...changes }, t);
  for (const t of [-1, 0, 0.32, 1.22, 3]) assert.equal(lean(t), 0);
  assert.equal(lean(0.77, { k: 3 }), 0);
  assert.equal(lean(0.77, { aim: { style: 0 } }), 0);
  assert.equal(lean(0.77, {}, [1]), 0);
  assert.equal(lean(0.77, {}, [0], [1, 7]), 0);
  assert.deepEqual([3, 4, 5, 6].map(id => lean(0.77, { id })), [-1, 0, 0, 1]);
});

test("La vue de dos passe au-dessus de l’autre épaule", () => {
  const view = (aerial) => ownView("tire", { x: 0, z: 7, y: 0 }, [], { left: 0, right: 390, top: 0, bottom: 800 }, 390, 800, 1, aerial);
  assert.equal(view(true).x, -view(false).x);
  assert.ok(Number.isFinite(view(true).fov));
});

test("Le souffle se termine avant la visée et ne revient pas en boucle", () => {
  assert.deepEqual([0, 100, 650, 800, 1350, 5000].map(t => breathAt(1, 0, t)), [0, 0, 1, 1, 0, 0]);
  assert.equal(breathAt(2, 0, 700), 0);
});

test("Un profil inconnu conserve le geste classique et les variantes gardent le même lâcher", async () => {
  const { profileOf, pulseAt } = await import("../lib/gesture-profiles.mjs");
  assert.equal(profileOf("inconnu"), null);
  assert.equal(profileOf(null), null);
  const base = profileOf("aerien");
  assert.equal(base.hand, "left");
  assert.equal(base, profileOf("aerien"));
  const style = profileOf("aerien", 17);
  assert.deepEqual(style, profileOf("aerien", 17));
  assert.notEqual(style.amplitude, base.amplitude);
  for (const clip of [base, style]) {
    assert.equal(pulseAt(0, clip.wind), 0);
    assert.equal(pulseAt(0, clip.finish), 0);
    assert.equal(pulseAt(0, clip.stance.transfer), 1);
  }
});

test("L’armé progressif se termine avant la libération de la boule", async () => {
  const { profiles, preparationAt } = await import("../lib/gesture-profiles.mjs");
  const { preparation, prepareFrom } = profiles.aerien;
  assert.ok(prepareFrom < -2);
  assert.ok(preparation.every(([t], i) => !i || t > preparation[i - 1][0]));
  assert.ok(preparationAt(preparation, -1.4)[1] > preparationAt(preparation, prepareFrom)[1]);
  for (const t of [-4, -0.01, 0, 0.01]) assert.deepEqual(preparationAt(preparation, t), [0, 0, 0]);
});

test("Le bras conserve ses repères et sa vitesse entre les poses d’armé", async () => {
  const { profiles, preparationAt } = await import("../lib/gesture-profiles.mjs");
  const rows = profiles.aerien.preparation;
  for (const [t, ...angles] of rows) assert.deepEqual(preparationAt(rows, t), angles);
  const sample = t => preparationAt(rows, t)[2];
  const h = 1e-6;
  for (const t of [-1.75, -1.55, -1.4]) {
    const before = (sample(t) - sample(t - h)) / h;
    const after = (sample(t + h) - sample(t)) / h;
    assert.ok(Math.abs(before - after) < 0.01);
    assert.ok(before < 0 && after < 0);
  }
});

test("Le coude libre se replie à l’armé puis s’étend au lâcher", async () => {
  const { profiles, preparationAt } = await import("../lib/gesture-profiles.mjs");
  const { forTraining } = await import("../lib/gesture-profiles.mjs");
  const base = profiles.aerien;
  assert.equal(forTraining(base, null), base);
  assert.equal(forTraining(null, {}), null);
  assert.equal(base.freeArm, undefined);
  const training = forTraining(base, {});
  assert.equal(training.preparation, base.preparation);
  const pose = t => preparationAt(training.freeArm, t);
  assert.deepEqual(pose(-3), [0, 0, 0]);
  assert.ok(pose(-0.6)[0] > pose(-1.5)[0]);
  assert.ok(pose(-0.4)[1] < 0 && pose(0)[1] > 0);
  assert.deepEqual(pose(1), [0, 0, 0]);
});
