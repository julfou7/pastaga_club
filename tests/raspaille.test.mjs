import test from "node:test";
import assert from "node:assert/strict";
import { automatic, bot, lobby, pathBlocked, perform, start } from "../lib/game.mjs";
import { stonesOf } from "../lib/ground.mjs";
import { startTir } from "../lib/tir.mjs";
import { dist, shotWindow, simulate, sweepOf, sweetSpot, tuning } from "../lib/physics.mjs";

const fer = 2,
  raspe = 3,
  z = 8;
const foe = { id: 1, k: 1, player: 1, x: 0, z };
// End of a shot at the boule `foe`. `error` is counted from the best spot of the gauge.
const shoot = (style, k, { before = [foe], error = 0, ...more } = {}) =>
  simulate({
    k, actor: 0, id: 9, before, origin: { x: 0, z: 1.05 },
    aim: { x: 0, z, style, line: 0, error: sweetSpot(k, style, z) + error }, ...more,
  });
const driven = ({ end }) => {
  const p = end.find((p) => p.id === foe.id);
  return !p || dist(p, foe) > 0.2;
};
function game(balls) {
  const g = lobby(2, "port");
  g.players = g.players.map((_, i) => bot(i));
  start(g, 0);
  // The tireur of team 0 is to play.
  return Object.assign(g, { phase: "play", balls, turn: 2, call: true });
}
const jack = { id: 0, k: 3, player: 0, x: 0.3, z: 8.1 };

test("Raspaille : l’aiguille est plus lente qu’au fer, le vert de la ligne plus étroit", () => {
  const width = ([lo, hi]) => hi - lo;
  assert.ok(sweepOf(raspe) > 1.3 * sweepOf(fer));
  for (const k of [0, 1, 2]) for (const len of [6.25, 8, 10]) {
    const a = shotWindow(k, len, fer),
      b = shotWindow(k, len, raspe);
    assert.ok(width(b.force) > width(a.force));
    assert.ok(width(b.line) < width(a.line));
    // The green stays inside the gauge, and its best spot inside the green.
    assert.ok(b.force[0] >= -1 && b.force[1] <= 1);
    const ideal = sweetSpot(k, raspe, len);
    assert.ok(b.force[0] < ideal && ideal < b.force[1]);
  }
});

test("Raspaille : une boule devant l’arrête, le tir au fer passe par-dessus", () => {
  const before = [foe, { ...foe, id: 2, player: 0, x: 0.03, z: 7.4 }];
  for (const k of [0, 1, 2]) {
    assert.ok(driven(shoot(raspe, k, { strict: true })));
    assert.ok(!driven(shoot(raspe, k, { before, strict: true })));
    assert.ok(driven(shoot(fer, k, { before })));
  }
});

test("Raspaille : elle suit la boule chassée au lieu de prendre sa place", () => {
  for (const k of [0, 1, 2]) {
    const me = shoot(raspe, k).end.find((p) => p.id === 9);
    assert.ok(!me || dist(me, foe) > 0.5);
  }
});

test("Raspaille : ratée, elle ne reste pas près de la cible", () => {
  for (const k of [0, 1, 2]) for (const error of [-0.2, 0, 0.2]) {
    const me = shoot(raspe, k, { before: [], error }).end.find((p) => p.id === 9);
    assert.ok(!me || dist(me, foe) > 1);
  }
});

test("Raspaille : trop forte, elle saute par-dessus la cible", () => {
  for (const k of [0, 1, 2]) {
    const { force } = shotWindow(k, z, raspe);
    assert.ok(!driven(shoot(raspe, k, { error: force[1] + 0.02 - sweetSpot(k, raspe, z) })));
  }
});

test("Raspaille : à fond, elle saute à 1,50 m au plus, toujours par-dessus la cible", () => {
  for (const k of [0, 1, 2])
    for (const far of [6.5, 8, 9.5]) {
      const film = simulate({
        k, actor: 0, id: 9, origin: { x: 0, z: 1.05 }, before: [],
        aim: { x: 0, z: far, style: raspe, line: 0, error: 1 },
      }, true);
      const path = film.frames.map((f) => f.find((p) => p.id === 9)).filter(Boolean);
      assert.ok(Math.max(...path.map((p) => p.y)) < 1.5 + 0.05);
      assert.ok(film.duration < 5, film.duration);
      assert.ok(film.out);
    }
});

test("Raspaille : le sol la dévie, pas le tir au fer", () => {
  // Where the boule is, from side to side, just before it reaches its target.
  const spread = (style) => {
    const at = Array.from({ length: 30 }, (_, i) => {
      const k = 1,
        aim = { x: 0, z, style, line: 0, error: sweetSpot(k, style, z) },
        move = { k, actor: 0, id: 9, before: [], origin: { x: 0, z: 1.05 }, aim, soil: { seed: 1 + i * 7919, side: 1 } };
      return simulate(move, true).frames.map((list) => list.find((p) => p.id === 9)).findLast((p) => p?.z < z - 0.1).x;
    });
    return Math.max(...at) - Math.min(...at);
  };
  assert.equal(spread(fer), 0);
  assert.ok(spread(raspe) > 0.01);
});

test("La raspaille suit les règles du tir, et un type de lancer inconnu est refusé", () => {
  const aim = { x: 0, z, style: raspe, line: 0, error: 0 };
  const g = game([jack, foe]);
  assert.throws(() => perform(g, { action: "throw", aim: { ...aim, style: 4 } }, 0));
  // Only the tireur may shoot while boules are left, and never without an opposing boule.
  assert.throws(() => perform(g, { action: "throw", aim }, 0));
  assert.throws(() => perform(game([jack]), { action: "throw", aim }, 2));
  perform(g, { action: "throw", aim }, 2);
  assert.equal(g.last.aim.style, raspe);
});

test("Le tir de précision reste au fer", () => {
  const g = startTir("Fanny", "port");
  perform(g, { action: "throw", aim: { x: 0, z: g.tir.spot.z, style: raspe, line: 0, error: 0 } }, 0);
  assert.equal(g.last.aim.style, fer);
});

test("L’ordi ne tire à la raspaille que si le passage est libre", () => {
  // Far away, for a Milieu with a poor hand: the only place where a raspaille hits more often.
  const poor = (balls) => {
    const g = Object.assign(game(balls), { level: "apero", soil: 0 });
    g.players[g.turn].kit = 1;
    return g;
  };
  const open = poor([jack, foe]),
    shut = poor([jack, foe, { ...foe, id: 2, player: 0, x: 0.05, z: 7 }]);
  assert.ok(!pathBlocked(open, foe));
  assert.ok(pathBlocked(shut, foe));
  // Draws in turn: only for a blocked way, whether the computer sees it, then whether it likes to roll.
  const draws = (...list) => () => list.shift() ?? 0.5;
  assert.equal(automatic(open, draws(0)).style, raspe);
  assert.equal(automatic(open, draws(0.99)).style, fer);
  assert.equal(automatic(shut, draws(0.99, 0)).style, fer);
  // A good tireur has nothing to gain from it.
  assert.equal(automatic(Object.assign(game([jack, foe]), { level: "national" }), () => 0).style, fer);
  // The better it plays, the less it gambles.
  const { apero, club, national } = tuning.bots;
  assert.ok(apero.roll > club.roll && club.roll > national.roll);
});

// Share of the grounds on which a perfect gesture drives the foe away.
const soils = Array.from({ length: 200 }, (_, i) => ({ seed: 1 + i * 7919, side: 1 }));
const share = (test) => soils.filter(test).length / soils.length;

test("Raspaille : ça passe ou ça casse, même avec un geste parfait. Au fer, ça passe", () => {
  for (const k of [0, 1, 2]) {
    const lucky = share((soil) => driven(shoot(raspe, k, { soil })));
    assert.ok(lucky > 0.3 && lucky < 0.6, `${lucky}`);
    assert.equal(share((soil) => driven(shoot(fer, k, { soil }))), 1);
  }
});

test("Raspaille : sa propre boule sur le passage est souvent emportée", () => {
  const mine = { ...foe, id: 2, player: 0, x: 0, z: 7.5 };
  const lost = (style) =>
    share((soil) => {
      const p = shoot(style, 1, { soil, before: [foe, mine] }).end.find((p) => p.id === mine.id);
      return !p || dist(p, mine) > 0.2;
    });
  assert.ok(lost(raspe) > 0.35);
  assert.equal(lost(fer), 0);
});

test("Raspaille : même geste et même sol, même résultat", () => {
  for (const soil of soils.slice(0, 20))
    assert.deepEqual(shoot(raspe, 1, { soil }).end, shoot(raspe, 1, { soil }).end);
});

test("Raspaille : un caillou sur la ligne la fait sauter, et il se voit", () => {
  const origin = { x: 0, z: 1.05 };
  // Height the boule reaches once it rolls, before the spot aimed at.
  const highest = (soil) =>
    Math.max(
      ...simulate({ k: 1, actor: 0, id: 9, before: [], origin, soil, aim: { x: 0, z, style: raspe, line: 0, error: 0 } }, true)
        .frames.map((list) => list.find((p) => p.id === 9))
        .filter((p) => p && p.z > 3.6 && p.z < z)
        .map((p) => p.y),
    );
  const near = (soil, margin) =>
    stonesOf(soil, origin, tuning.ground).some((s) => s.z > 2.5 && s.z < z && Math.abs(s.x) < margin);
  const rough = soils.filter((soil) => stonesOf(soil, origin, tuning.ground).some((s) => s.z > 3.7 && s.z < 4.5 && Math.abs(s.x) < 0.004)),
    clean = soils.filter((soil) => !near(soil, 0.12));
  assert.ok(rough.length && clean.length);
  for (const soil of rough) assert.ok(highest(soil) > 0.05);
  for (const soil of clean) assert.ok(highest(soil) < 0.038);
});
