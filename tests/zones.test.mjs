import assert from "node:assert/strict";
import test from "node:test";
import { feelOf, terrain, within, zonesToDraw } from "../lib/ground.mjs";
import { maps } from "../lib/maps.mjs";
import { landing, simulate, sweetSpot, tuning } from "../lib/physics.mjs";

const set = maps.vague.ground,
  origin = { x: 0, z: 1.05 },
  soils = Array.from({ length: 60 }, (_, i) => ({ seed: 1 + i * 7919, side: 1, set }));

test("les zones tiennent dans le terrain et ne se chevauchent pas", () => {
  for (const soil of soils) {
    const zones = zonesToDraw(soil, tuning.ground);
    assert.ok(zones.length >= 9);
    zones.forEach((p, i) => {
      assert.ok(Math.abs(p.x) <= 1.6 && p.z >= 2.2 && p.z <= 12.8);
      assert.equal(within(p, p.x, p.z), 1);
      for (const q of zones.slice(i + 1)) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) >= p.r + q.r);
    });
  }
});

test("une zone reste à sa place quand les équipes changent de côté", () => {
  const soil = soils[0],
    [zone] = zonesToDraw(soil, tuning.ground),
    front = terrain(soil, origin, [], tuning.ground).zone(zone.x - origin.x, zone.z - origin.z),
    back = terrain({ ...soil, side: -1 }, origin, [], tuning.ground).zone(-zone.x - origin.x, 15 - zone.z - origin.z);
  assert.equal(front.pace, zone.speed);
  assert.deepEqual(front, back);
});

test("une boule va plus loin sur le dur que dans le mou", () => {
  const reach = { hard: [], soft: [] };
  for (const soil of soils)
    for (const zone of zonesToDraw(soil, tuning.ground)) {
      const target = { x: zone.x - origin.x, z: zone.z - origin.z };
      if (!reach[zone.kind] || target.z < 4 || target.z > 9) continue;
      const calm = { ...soil, set: { ...set, lean: [0, 0], slope: 0, stones: 0, gravel: 0 } },
        aim = { ...landing(1, 0, target), style: 0, line: 0 };
      aim.error = sweetSpot(1, 0, Math.hypot(aim.x, aim.z));
      const end = simulate({ before: [], actor: 0, k: 1, id: 0, aim, origin, soil: calm }).end[0];
      if (end) reach[zone.kind].push(Math.hypot(end.x, end.z) - Math.hypot(target.x, target.z));
    }
  const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
  assert.ok(mean(reach.hard) > 0.3, `dur : ${mean(reach.hard)}`);
  assert.ok(mean(reach.soft) < -0.1, `mou : ${mean(reach.soft)}`);
});

test("les autres terrains n'ont pas de zone", () => {
  for (const [id, { ground }] of Object.entries(maps))
    if (id !== "vague") assert.equal(terrain({ seed: 5, side: 1, set: ground }, origin, [], tuning.ground).zone, null);
  assert.equal(feelOf({ ...tuning.ground, ...set }), "Une vraie pente d'un côté, dur par endroits, mou à d'autres, plein de cailloux");
});
