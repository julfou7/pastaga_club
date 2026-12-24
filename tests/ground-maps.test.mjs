import test from "node:test";
import assert from "node:assert/strict";
import { lobby, start, bot, throwBall, jack, automatic } from "../lib/game.mjs";
import { landing, reread, restOf, simulate, sweetSpot, dist, tuning } from "../lib/physics.mjs";
import { feelOf, soilOf, stonesOf } from "../lib/ground.mjs";
import { maps } from "../lib/maps.mjs";
import { startDefi } from "../lib/defi.mjs";

const origin = { x: 0, z: 1.05 };
// No wave, no stone, no gravel: only what is being tested.
const smooth = { slope: 0, stones: 0, gravel: 0 };
const soil = (set, side = 1) => ({ seed: 5, side, set: { ...smooth, ...set } });
const point = (style, ground, z = landing(1, style, { x: 0, z: 8 }).z) =>
  simulate({
    k: 1, actor: 0, id: 9, before: [], origin, soil: ground,
    aim: { x: 0, z, style, line: 0, error: sweetSpot(1, style, z) },
  }).end[0];
// A map that only exists during the test.
function onMap(ground, play) {
  maps.essai = { name: "Essai", note: "", surface: "gravier", ground };
  try {
    return play();
  } finally {
    delete maps.essai;
  }
}
function match(map, level) {
  const g = lobby(1, map, 13, level);
  g.players = g.players.map((_, i) => bot(i));
  start(g, 0);
  return g;
}

test("Les deux terrains actuels et le défi du jour gardent le sol de référence", () => {
  for (const id of ["port", "finale"]) {
    assert.equal(maps[id].ground, undefined);
    assert.equal(soilOf(match(id)).set, undefined);
  }
  onMap({ speed: 1.5 }, () => {
    assert.equal(soilOf(match("essai")).set.speed, 1.5);
    assert.equal(soilOf(startDefi("Nine", "essai", 4)).set, undefined);
  });
});

test("Sur un sol à 125, une boule roule un quart plus loin, et la jauge n’en dit rien", () => {
  const { z } = landing(1, 0, { x: 0, z: 8 }),
    [slow, normal, fast] = [0.8, 1, 1.25].map((speed) => point(0, soil({ speed })).z);
  assert.ok(Math.abs(normal - 8) < 0.02);
  // Only the roll changes, by the same share as the speed: the flight and the bounces stay.
  assert.ok(Math.abs((fast - normal) / (normal - slow) - 1.25) < 0.03);
  assert.ok(fast - normal > 0.2);
  // The aim still answers for the reference ground.
  assert.ok(Math.abs(restOf(1, 0, z) - 8) < 0.01);
});

test("Le terrain qui penche s’inverse quand les équipes changent de côté", () => {
  const lean = [0.03, 0],
    [there, back] = [1, -1].map((side) => point(0, soil({ lean }, side)));
  assert.ok(there.x < -0.05);
  assert.ok(Math.abs(there.x + back.x) < 1e-9);
  // Uphill one way, downhill the other.
  const [up, down] = [1, -1].map((side) => point(0, soil({ lean: [0, 0.03] }, side)).z);
  assert.ok(up < 7.95 && down > 8.05);
});

test("Le cochonnet s’arrête où on l’envoie sur tous les sols, et roule comme une boule une fois touché", () => {
  const aim = { x: 0.3, z: 8.4, style: 0, error: 0 },
    set = { speed: 1.5, lean: [0.04, 0.02], stones: 400 };
  const spots = [match("port"), onMap(set, () => match("essai"))].map((g) => (throwBall(g, aim), jack(g)));
  onMap(set, () => {
    const g = match("essai");
    throwBall(g, aim);
    assert.deepEqual({ ...jack(g), id: 0 }, { ...spots[0], id: 0 });
  });
  const hit = (speed) =>
    simulate({
      k: 1, actor: 0, id: 9, origin, soil: soil({ speed }),
      before: [{ id: 0, k: 3, player: 0, x: 0, z: 6 }],
      aim: { x: 0, z: 6, style: 2, line: 0, error: 0 },
    }).end.find((p) => p.k === 3);
  const [a, b] = [0.5, 0.7].map(hit);
  assert.ok(b.z > a.z + 0.1);
});

test("Chaque terrain a ses cailloux, dessinés comme ils sont joués", () => {
  onMap({ stones: 30, size: [0.02, 0.03] }, () => {
    const g = match("essai"),
      stones = stonesOf(soilOf(g), g.origin, tuning.ground);
    assert.equal(stones.length, 30);
    assert.ok(stones.every((s) => s.r >= 0.02 && s.r <= 0.03));
  });
});

test("Un lancer relu garde le sol de son terrain", () => {
  onMap({ speed: 1.3, lean: [0.03, 0], stones: 300 }, () => {
    const g = match("essai");
    for (let i = 0; i < 6 && g.phase !== "end"; i++) {
      throwBall(g, automatic(g));
      const read = JSON.parse(JSON.stringify(g));
      if (!read.last.fault) assert.deepEqual(simulate(read.last, true).end, read.balls);
    }
  });
});

test("Un ordi tient compte du sol selon son niveau", () => {
  const target = { x: 0, z: 8 };
  for (const set of [{ speed: 1.5 }, { speed: 0.8 }, { speed: 1.25, lean: [0.04, 0] }]) {
    const ground = soil(set),
      miss = (share) => {
        const spot = reread(ground, origin, 1, 0, target, share),
          { end } = simulate({
            k: 1, actor: 0, id: 9, before: [], origin, soil: ground,
            aim: { ...spot, style: 0, line: 0, error: sweetSpot(1, 0, dist(spot)) },
          });
        return dist(end[0], target);
      };
    const { apero, club, national } = tuning.bots;
    const [none, low, middle, high] = [0, apero.read, club.read, national.read].map(miss);
    assert.ok(none > low && low > middle && middle > high, [none, low, middle, high].join());
    assert.ok(high < 0.12 && miss(1) < 0.04);
  }
  // On the reference ground, nothing changes.
  assert.deepEqual(reread({ seed: 5, side: 1 }, origin, 1, 0, target, 1), landing(1, 0, target));
});

test("Le sol se décrit en quelques mots, sans conseiller un coup", () => {
  const { ground } = tuning;
  assert.equal(feelOf(ground), "Ni lent ni rapide, quelques cailloux");
  assert.equal(feelOf({ ...ground, speed: 1.5, stones: 0 }), "Très rapide, presque sans cailloux");
  assert.equal(feelOf({ ...ground, speed: 0.85, lean: [-0.04, 0], stones: 400 }), "Lent, penché sur le côté, plein de cailloux");
});
