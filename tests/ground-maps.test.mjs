import test from "node:test";
import assert from "node:assert/strict";
import { lobby, start, bot, throwBall, jack, automatic } from "../lib/game.mjs";
import { landing, reread, restOf, simulate, sweetSpot, dist, tuning } from "../lib/physics.mjs";
import { feelOf, soilOf, stonesOf } from "../lib/ground.mjs";
import { maps } from "../lib/maps.mjs";
import { startDefi } from "../lib/defi.mjs";
import { startTir } from "../lib/tir.mjs";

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

test("Le défi du jour et le tir de précision gardent le sol de référence sur tous les terrains", () => {
  onMap({ speed: 1.5 }, () => {
    assert.equal(soilOf(match("essai")).set.speed, 1.5);
    for (const id of Object.keys(maps)) {
      assert.equal(soilOf(startDefi("Nine", id, 4)).set, undefined);
      assert.equal(soilOf(startTir("Nine", id)), undefined);
    }
  });
});

test("La Ciotat est lisse, dure et rapide, le Vieux-Port plus accidenté, et l’adresse reste ce qui compte", () => {
  const { z } = landing(1, 0, { x: 0, z: 8 });
  const played = (id) => {
    const ends = Array.from({ length: 200 }, (_, i) =>
      point(0, { seed: 1 + i * 7919, side: i % 2 ? 1 : -1, set: maps[id].ground }, z)).filter(Boolean);
    const middle = (list) => list.sort((a, b) => a - b)[list.length >> 1],
      stop = middle(ends.map((p) => p.z));
    return { stop, off: middle(ends.map((p) => dist(p, { x: 0, z: stop }))) };
  };
  const [port, finale] = ["port", "finale"].map(played);
  assert.ok(finale.stop > port.stop + 0.5 && finale.stop < port.stop + 0.9);
  assert.ok(port.off > 2 * finale.off);
  // A perfect gesture still brings the boule close to the jack, even on the bumps.
  assert.ok(port.off < 0.18, `écart médian ${port.off}`);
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

test("Plus le sol est dur, plus la boule rebondit et finit loin, en pointant comme en portée", () => {
  for (const style of [0, 1]) {
    const stops = [1, 1.2, 1.4, 1.6, 1.8].map((bounce) => point(style, soil({ bounce })).z);
    stops.slice(1).forEach((stop, i) => assert.ok(stop >= stops[i] - 0.02, stops.join(" ")));
    assert.ok(stops[3] > stops[0] + 0.15 && stops[3] < stops[0] + 0.7, stops.join(" "));
  }
  // The jack has its own bounce, the same everywhere.
  const jackAt = (bounce) =>
    simulate({ k: 3, actor: 0, id: 9, rolls: true, before: [], origin, soil: soil({ bounce }), aim: { x: 0, z: 8, style: 0, error: 0 } }).end[0].z;
  assert.equal(jackAt(1), jackAt(1.6));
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

test("Posé à la main, le cochonnet ne sent pas le sol. Lancé ou touché, il roule plus loin sur un sol rapide", () => {
  const aim = { x: 0.3, z: 8.4, style: 0, error: 0 },
    set = { speed: 1.5, lean: [0.04, 0.02], stones: 400 };
  const place = (g) => ((g.misses = 2), throwBall(g, aim), { ...jack(g), id: 0 });
  onMap(set, () => assert.deepEqual(place(match("essai")), place(match("port"))));
  const cast = (speed) =>
    simulate({ k: 3, actor: 0, id: 9, rolls: true, before: [], origin, soil: soil({ speed }), aim: { ...aim, x: 0 } }).end[0].z;
  assert.ok(cast(1.5) > cast(1) + 0.1);
  const hit = (speed) =>
    simulate({
      k: 1, actor: 0, id: 9, origin, soil: soil({ speed }),
      before: [{ id: 0, k: 3, player: 0, x: 0, z: 6 }],
      aim: { x: 0, z: 4.6, style: 0, line: 0, error: 0 },
    }).end.find((p) => p.k === 3);
  const [a, b] = [1, 1.5].map(hit);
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
  for (const set of [{ speed: 1.5 }, { speed: 0.8 }, { speed: 1.25, lean: [0.04, 0] }, { speed: 1.15, bounce: 1.6 }]) {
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
  assert.equal(feelOf({ ...ground, ...maps.port.ground }), "Bosselé, plein de cailloux");
  assert.equal(feelOf({ ...ground, ...maps.finale.ground }), "Dur, bien plat, peu de cailloux");
  assert.equal(feelOf({ ...ground, ...maps.candou.ground }), "Rapide, peu de cailloux");
  assert.equal(feelOf({ ...ground, ...maps.masters.ground }), "Lent, souple, bien plat, peu de cailloux");
  assert.equal(feelOf({ ...ground, speed: 0.85, lean: [-0.04, 0], stones: 400 }), "Lent, penché sur le côté, plein de cailloux");
});

test("Au Vieux-Port, les cailloux se regroupent : des passages propres, et d’autres à éviter", () => {
  const lane = (seed) =>
    stonesOf({ seed, side: 1, set: maps.port.ground }, origin, tuning.ground)
      .filter((s) => s.z > 6 && s.z < 8 && Math.abs(s.x) < s.r + 0.03).length;
  const counts = Array.from({ length: 300 }, (_, i) => lane(1 + i * 7919));
  assert.ok(counts.filter((n) => n === 0).length > 100);
  assert.ok(counts.filter((n) => n >= 4).length > 20);
  for (const s of stonesOf({ seed: 3, side: 1, set: maps.port.ground }, { x: 0, z: 0 }, tuning.ground))
    assert.ok(Math.abs(s.x) <= 2 && s.z >= 0 && s.z <= 15);
});

test("Une boule qui roule dans les cailloux dévie bien plus qu’une portée", () => {
  const off = [0, 1].map((style) => {
    const gaps = [];
    for (let i = 0; i < 1500 && gaps.length < 60; i++) {
      const ground = { seed: 1 + i * 7919, side: 1, set: maps.port.ground };
      const stones = stonesOf(ground, origin, tuning.ground)
        .filter((s) => s.z > 5.8 && s.z < 8 && Math.abs(s.x) < s.r + 0.03).length;
      if (stones < 4) continue;
      const p = point(style, ground);
      gaps.push(p ? dist(p, { x: 0, z: 8 }) : 9);
    }
    return gaps.sort((a, b) => a - b)[gaps.length >> 1];
  });
  assert.ok(off[0] > 0.2 && off[1] < 0.1, off.join(" "));
});
