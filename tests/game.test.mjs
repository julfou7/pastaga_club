import test from "node:test";
import assert from "node:assert/strict";
import {
  lobby, start, begin, bot, remaining, jack, throwBall,
  automatic, points, adjudicate, foe, goalOf, sizeOf, perform, assignRoles, lineup, autoplay, myTeam,
  levels, levelOf, levelName, startAim, scoreShown, standingShown, pointsShown, durationFor, verdictOn, ranking, nullBoules, isAsked, isVoted, isVoting, votesOf, closeVote,
  forcerOf, wasForced
} from "../lib/game.mjs";
import { missOf } from "../lib/plan.mjs";
import { bounds, dist, gap, radius, simulate, sweetSpot, shotWindow, sideOf, pointWindow, landing, sweepOf, tuning, isShot, forceOf, swayOf } from "../lib/physics.mjs";

function match(size = 2, goal) {
  const g = lobby(size, "port", goal);
  g.players = g.players.map((_, i) => bot(i));
  start(g, 0);
  // Always the same ground, so that a test never depends on a draw.
  g.soil = 1;
  return g;
}

const shot = { x: 0, z: 8, style: 0, error: 0 };
const boule = (player, x) => ({ player, x, z: 8, k: 1 });
const target = { x: 0, z: 8, k: 3 };

for (const [size, goal, each] of [[1, 13, 3], [1, 7, 3], [2, 13, 3], [2, 7, 3], [3, 13, 2], [3, 7, 2]]) {
  test(`${size} contre ${size} · une partie complète atteint ${goal} points`, () => {
    const g = match(size, goal);
    let seed = 13;
    const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
    for (let n = 0; n < 800 && g.phase !== "won"; n++) {
      if (g.phase === "end") begin(g);
      if (g.phase === "jack") {
        assert.ok(g.left.every(count => count === each));
        assert.equal(remaining(g, 0), size * each);
        assert.equal(remaining(g, 1), size * each);
      }
      assert.ok(g.left[g.turn] > 0);
      throwBall(g, automatic(g, random), random);
    }
    assert.equal(g.phase, "won");
    assert.equal(Math.max(...g.score), goal);
  });
}

test("Le score affiché attend l'arrêt des boules, partie gagnée comprise", () => {
  const g = match(2, 7);
  let seed = 5, ends = 0;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
  while (g.phase !== "won") {
    if (g.phase === "end") begin(g);
    const before = [...g.score], held = points(g);
    throwBall(g, automatic(g, random), random);
    assert.deepEqual(scoreShown(g, true), before);
    assert.deepEqual(scoreShown(g, false), g.score);
    assert.deepEqual(points(standingShown(g, true)), held);
    assert.deepEqual(points(standingShown(g, false)), points(g));
    // À l'arrêt de la dernière boule, les points sont déjà ceux de la mène, et ils restent seuls un moment.
    assert.deepEqual(pointsShown(g, true), held);
    if (g.result) {
      assert.deepEqual([pointsShown(g, false).team, pointsShown(g, false).n], [g.result.team, g.result.n]);
      assert.equal(verdictOn(g), 900);
      assert.equal(durationFor(g) - durationFor({ ...g, result: null }), 900);
    } else assert.equal(verdictOn(g), 0);
    if (String(before) !== String(g.score)) ends++;
  }
  assert.ok(ends > 1);
});

test("En 7 points, le score est plafonné à 7, revanche comprise", () => {
  const g = match(2, 7);
  const win = () => {
    g.phase = "play";
    g.balls = [target, boule(0, 0.1), boule(2, -0.2), boule(1, 0.3)];
    g.left.fill(0);
    g.score[0] = 6;
    adjudicate(g, 1);
    assert.deepEqual(g.score, [7, 0]);
    assert.equal(g.phase, "won");
  };
  win();
  perform(g, { action: "again" }, g.host);
  assert.deepEqual(g.score, [0, 0]);
  win();
});

test("Une partie commencée avant le choix du score continue en 13", () => {
  const g = match();
  delete g.goal;
  g.balls = [target, boule(0, 0.1), boule(1, 0.3)];
  g.left.fill(0);
  g.score[0] = 7;
  adjudicate(g, 1);
  assert.equal(g.phase, "end");
  g.score[0] = 12;
  adjudicate(g, 1);
  assert.deepEqual(g.score, [13, 0]);
  assert.equal(g.phase, "won");
});

test("Un format ou un score inconnu revient à la doublette en 13", () => {
  for (const n of [undefined, null, 0, 4, "toString", {}]) {
    assert.equal(sizeOf(n), 2);
    assert.equal(goalOf(n), 13);
  }
});

test("En tête-à-tête, le même joueur pointe et tire", () => {
  const g = match(1);
  for (const p of g.players) p.bot = false;
  assert.deepEqual(g.players.map((p) => p.kit), [1, 1]);
  g.phase = "play";
  g.balls = [target, { ...boule(1, 0.1), id: 1 }];
  g.left = [3, 2];
  adjudicate(g, 1);
  assert.equal(g.turn, 0);
  perform(g, { action: "call", shoot: true }, 0);
  assert.equal(g.turn, 0);
  const near = foe(g);
  perform(g, { action: "throw", aim: { x: near.x, z: near.z, style: 2, error: 0 } }, 0);
  assert.equal(g.left[0], 2);
});

for (const size of [1, 2, 3])
  test(`${size} contre ${size} · si la première boule sort, l’adversaire joue`, () => {
    const g = match(size);
    g.phase = "play";
    g.balls = [target];
    g.left[0]--;
    adjudicate(g, 0);
    assert.equal(g.turn % 2, 1);
  });

test("Le joueur adverse ne peut pas lancer à la place du titulaire", () => {
  const g = match();
  assert.throws(() => perform(g, { action: "throw", aim: shot }, 1), /tour/);
  assert.equal(g.balls.length, 0);
});

test("Deux boules mieux placées valent deux points, avec plafond à 13", () => {
  const g = match();
  g.balls = [target, boule(0, 0.1), boule(2, -0.2), boule(1, 0.3)];
  assert.deepEqual(points(g), { team: 0, n: 2 });
  g.left.fill(0);
  g.score[0] = 12;
  adjudicate(g, 1);
  assert.deepEqual(g.score, [13, 0]);
  assert.equal(g.phase, "won");
});

test("La partie s’arrête dès que l’adversaire n’a plus de boules et que les points au sol suffisent", () => {
  const play = (goal, score, left, more) => {
    const g = Object.assign(match(1, goal), { phase: "play", score, left, balls: [target, boule(0, 0.1), boule(0, -0.2), boule(1, 0.3)] }, more);
    adjudicate(g, 1, () => 0.5);
    return g;
  };
  for (const goal of [13, 7]) {
    const won = play(goal, [goal - 2, 3], [1, 0]);
    assert.deepEqual([won.phase, won.score, won.result.n, won.lead], ["won", [goal, 3], 2, 0]);
    // One point short, or a boule left in front: the mène goes on.
    assert.equal(play(goal, [goal - 3, 3], [1, 0]).phase, "play");
    assert.equal(play(goal, [goal - 2, 3], [1, 1]).phase, "play");
  }
  // The other team has the point: whoever still has boules may take it back.
  const behind = play(13, [3, 12], [1, 0], { balls: [target, boule(1, 0.1), boule(0, 0.3)] });
  assert.deepEqual([behind.phase, behind.turn], ["play", 0]);
  // A laid out challenge keeps its own goal.
  assert.equal(play(13, [12, 12], [1, 0], { cent: {} }).phase, "play");
});

test("Égalité finale et but nul sans équipe privilégiée", () => {
  const g = match();
  g.left.fill(0);
  g.balls = [target, boule(0, 0.1), boule(1, -0.1)];
  adjudicate(g, 0);
  assert.equal(g.result.n, 0);
  begin(g);
  g.balls = [];
  adjudicate(g, 0);
  assert.equal(g.result.n, 0);
});

test("Un but nul donne les points à la seule équipe qui a encore des boules", () => {
  const g = match();
  g.left = [0, 2, 0, 1];
  adjudicate(g, 0);
  assert.deepEqual(g.score, [0, 3]);
});

test("La masse change la portée et la jauge permet de compenser", () => {
  // Where the boule lands. It then rolls.
  function range(k, error) {
    return simulate({
      k, actor: 0, id: 1, before: [], origin: { x: 0, z: 1 },
      aim: { ...shot, error },
    }).firstDrop.z;
  }
  assert.ok(range(0, 0) < range(1, 0));
  assert.ok(range(1, 0) < range(2, 0));
  for (const k of [0, 1, 2]) {
    assert.ok(Math.abs(range(k, sweetSpot(k, 0, 8)) - 8) < 0.03);
  }
});

// Drives the target boule away by more than 20 cm. `strict` leaves out the rescue, as the greens do.
function clears(k, z, line, error, strict = true) {
  const target = simulate({
    k, actor: 0, id: 1, origin: { x: 0, z: 1 },
    before: [{ id: 0, player: 1, k: 1, x: 0, z }],
    aim: { x: 0, z, style: 2, line, error: sweetSpot(k, 2, z) + error }, strict,
  }).end.find((p) => p.id === 0);
  return !target || dist(target, { x: 0, z }) > 0.2;
}

test("Le tir demande une bonne ligne et une bonne force", () => {
  for (const k of [0, 1, 2]) {
    assert.ok(clears(k, 8, 0, 0));
    for (const miss of [-0.2, 0.2]) assert.ok(!clears(k, 8, miss, 0, false));
    // A weak shot can still touch on the bounce, up to a point.
    for (const miss of [-0.3, 0.2]) assert.ok(!clears(k, 8, 0, miss));
  }
});

test("Le vert de la jauge correspond à la marge réelle et rétrécit avec la distance", () => {
  for (const k of [0, 1, 2]) {
    const ideal = sweetSpot(k, 2, 8);
    const { line, force } = shotWindow(k, 8);
    for (const side of [0, 1]) {
      const out = side ? 0.01 : -0.01,
        // A shot just too weak touches on the bounce, more or less well: its limit is not sharp.
        short = side ? 0.01 : -0.08;
      assert.ok(clears(k, 8, line[side] * 0.95, 0));
      assert.ok(!clears(k, 8, line[side] + out, 0));
      if (side) assert.ok(clears(k, 8, 0, (force[side] - ideal) * 0.95));
      assert.ok(!clears(k, 8, 0, force[side] - ideal + short));
    }
    const inside = Array.from({ length: 100 }, (_, i) => force[0] + ((force[1] - force[0]) * (i + 0.5)) / 100);
    assert.ok(inside.filter((error) => clears(k, 8, 0, error - ideal)).length >= 95);
    assert.ok(shotWindow(k, 10).line[1] < shotWindow(k, 6).line[1]);
  }
});

test("Plus la cible est proche, plus le vert est large, pour tous les lancers et tous les rôles", () => {
  const width = ([lo, hi]) => hi - lo;
  for (const k of [0, 1, 2]) for (const style of [0, 1, 2, 3]) {
    const [near, middle, far] = [6, 7.5, 9].map((len) =>
      isShot(style) ? shotWindow(k, len, style) : pointWindow(k, style, landing(k, style, { x: 0, z: len }).z));
    for (const gauge of ["line", "force"]) {
      const [a, b, c] = [near, middle, far].map((zones) => width(zones[gauge]));
      assert.ok(a > b && b > c, `${style} ${k} ${gauge} : ${a} ${b} ${c}`);
      // A shot up close has a slightly harder gauge than at 8 m: only the target gets easier.
      assert.ok(a > (isShot(style) ? 1.4 : 1.8) * c, `${style} ${k} ${gauge} : ${a} à 6 m, ${c} à 9 m`);
    }
  }
});

test("Au point, un lancer se durcit autant de 6 à 8 m que de 8 à 10 m", () => {
  for (const k of [0, 1, 2]) for (const style of [0, 1, 4]) {
    const [near, middle, far] = [6.25, 8.25, 10.25].map((z) => forceOf(style, k, landing(k, style, { x: 0, z }).z));
    const steps = [middle - near, far - middle].map((n) => n / middle);
    assert.ok(steps.every((n) => n > 0.3 && n < 0.6), `${style} ${k} : ${steps}`);
    assert.ok(steps[1] / steps[0] > 0.8 && steps[1] / steps[0] < 1.5, `${style} ${k} : ${steps}`);
  }
});

test("Au tir, la jauge est un poil plus exigeante à 6 m qu’à 8 m, et se durcit bien plus au-delà", () => {
  for (const k of [0, 1, 2]) for (const style of [2]) for (const of of [forceOf, swayOf]) {
    assert.ok(of(style, k, 6) > of(style, k, 7) && of(style, k, 7) > of(style, k, 8));
    assert.ok(of(style, k, 6) > 1.1 * of(style, k, 8) && of(style, k, 6) < 1.2 * of(style, k, 8));
    assert.ok(of(style, k, 9) > 1.2 * of(style, k, 8) && of(style, k, 10) > 1.4 * of(style, k, 8));
  }
});

test("La portée reste jouable à 6 m et devient un pari à 10 m, où « Pointer » reprend mieux le point", () => {
  // The Milieu, off by 20 ms on each gauge, against a boule 30 cm from the jack.
  const won = (style, z) => {
    const step = (2 * 20) / sweepOf(style),
      spot = landing(1, style, { x: 0, z });
    return slices.flatMap((a) => slices.map((b) => {
      const { end } = simulate({
        k: 1, actor: 0, id: 9, before: [{ ...but, z }], origin: { x: 0, z: 1 },
        aim: { ...spot, style, line: a * step, error: b * step },
      });
      const mine = end.find((p) => p.id === 9);
      return !!mine && dist(mine, end.find((p) => p.id === 0)) < 0.3;
    })).filter(Boolean).length / slices.length ** 2;
  };
  const [near, middle, far] = [6.25, 8.25, 10.25].map((z) => won(1, z));
  assert.ok(near > 0.45 && near > middle + 0.1 && middle > far + 0.1, `${[near, middle, far]}`);
  assert.ok(won(0, 10.25) > far + 0.15, `${won(0, 10.25)} contre ${far}`);
});

test("Le meilleur endroit de la jauge ne sort jamais de l’écran, de près comme de loin", () => {
  for (const k of [0, 1, 2]) for (const style of [0, 1, 4]) for (const len of [1.5, 2.5, 4, 6, 8, 10]) {
    const { force } = pointWindow(k, style, len);
    assert.ok(force[0] > -1 && force[1] < 1, `${style} ${k} ${len} : ${force}`);
  }
});

test("Un tir à 6 m est plus simple qu’à 9 m, avec la même main, sans être donné", () => {
  const step = (2 * 35) / tuning.shot.sweep;
  const hits = (len) => slices.flatMap((a) => slices.map((b) => clears(1, len, a * step, b * step, false)))
    .filter(Boolean).length / slices.length ** 2;
  assert.ok(hits(6) > 0.5 && hits(6) < 0.7, `${hits(6)}`);
  assert.ok(hits(9) < hits(6) - 0.2, `${hits(9)}`);
});

test("À 45 ms d'erreur sur chaque jauge, un tir à 8 m reste incertain", () => {
  let hits = 0;
  const step = (2 * 45) / tuning.shot.sweep;
  // Mid-points of ten equal slices of a normal distribution.
  const slices = [-1.645, -1.036, -0.674, -0.385, -0.126, 0.126, 0.385, 0.674, 1.036, 1.645];
  const { force } = shotWindow(2, 8);
  const middle = (force[0] + force[1]) / 2 - sweetSpot(2, 2, 8);
  for (const a of slices) for (const b of slices)
    if (clears(2, 8, a * step, middle + b * step, false)) hits++;
  assert.ok(hits >= 20 && hits <= 75, `${hits} sur 100`);
});

test("Une bonne force rattrape une ligne un peu ratée, jamais une ligne très ratée", () => {
  for (const k of [0, 1, 2]) {
    const line = shotWindow(k, 8).line[1],
      out = 1.2 * line;
    // Just out of the green: saved by a perfect force, on both sides, not by a poor one.
    for (const l of [-out, out]) {
      assert.ok(!clears(k, 8, l, 0));
      assert.ok(clears(k, 8, l, 0, false));
      assert.ok(!clears(k, 8, l, 0.2, false));
    }
    assert.ok(!clears(k, 8, 1.7 * line, 0, false));
  }
});

test("Au point aussi, une force parfaite corrige un quart de l'écart de ligne", () => {
  for (const k of [0, 1, 2]) for (const style of [0, 1]) {
    const side = (strict) => simulate({
      k, actor: 0, id: 1, before: [], origin: { x: 0, z: 1 }, strict,
      aim: { x: 0, z: 5, style, line: 0.2, error: sweetSpot(k, style, 5) },
    }).end[0];
    const angle = (p) => Math.atan2(p.x, p.z);
    assert.ok(Math.abs(angle(side(false)) / angle(side(true)) - 0.75) < 1e-6);
  }
});

test("Chacun son geste : le vert et la zone de visée suivent le rôle, le milieu est entre les deux", () => {
  const width = ([lo, hi]) => hi - lo;
  const point = [0, 1, 2].map((k) => width(pointWindow(k, 0, 8).force));
  const pointLine = [0, 1, 2].map((k) => width(pointWindow(k, 0, 8).line));
  const line = [0, 1, 2].map((k) => width(shotWindow(k, 8).line));
  const force = [0, 1, 2].map((k) => width(shotWindow(k, 8).force));
  for (const [a, b, c] of [point, pointLine, line.reverse(), force.reverse(), [...tuning.point.zone].reverse(), tuning.shot.zone])
    assert.ok(a > b && b > c, `${a} ${b} ${c}`);
});

test("Au point, le vert garde la boule à moins de 35 cm de la visée pour tous les rôles", () => {
  for (const k of [0, 1, 2]) for (const style of [0, 1]) for (const stop of [6, 8, 10]) {
    const { z } = landing(k, style, { x: 0, z: stop });
    for (const line of pointWindow(k, style, z).line) for (const error of pointWindow(k, style, z).force) {
      const [ball] = simulate({
        k, actor: 0, id: 1, before: [], origin: { x: 0, z: 1 },
        aim: { x: 0, z, style, line, error },
      }).end;
      assert.ok(dist(ball, { x: 0, z: stop }) < 0.35);
    }
  }
});

// A simulated player who misses each gauge by 35 ms (standard deviation), at 8 m.
// Mid-points of equal slices of a normal distribution, for the line and for the force.
const slices = [-1.383, -0.765, -0.349, 0, 0.349, 0.765, 1.383];
const but = { id: 0, k: 3, player: 1, x: 0, z: 8 };
const adverse = (id, x, z) => ({ id, k: 1, player: 1, x, z });
// Share of throws after which the thrown boule is the closest to the jack.
// `roll`: errors of the player on the length of the roll, as shares of it.
function taken(k, style, others, aims, roll = [0]) {
  const step = (2 * 35) / sweepOf(style);
  // `aims`: where the player wants the boule to stop.
  return Math.max(...aims.map(([toX, toZ]) => {
    const spot = landing(k, style, { x: toX, z: toZ }),
      far = Math.hypot(toX, toZ) / dist(spot) - 1;
    let won = 0;
    for (const off of roll) for (const a of slices) for (const b of slices) {
      const x = spot.x * (1 + off * far), z = spot.z * (1 + off * far);
      const { end } = simulate({
        k, actor: 0, id: 9, before: [but, ...others], origin: { x: 0, z: 1 },
        aim: { x, z, style, line: a * step, error: sweetSpot(k, style, Math.hypot(x, z)) + b * step },
      });
      const to = (p) => dist(p, end.find((q) => q.id === 0));
      const mine = end.find((p) => p.id === 9);
      if (mine && end.every((p) => p.k === 3 || p.id === 9 || to(p) > to(mine))) won++;
    }
    return won / slices.length ** 2 / roll.length;
  }));
}
const around = [-0.12, 0, 0.12].flatMap((x) => [7.85, 8, 8.2].map((z) => [x, z]));

test("Passage libre : mieux vaut pointer. Boules devant : mieux vaut porter", () => {
  const beside = adverse(1, 0.16, 8.16);
  // One metre before the jack: Pointer comes down past a wall that stands further away.
  const wall = [beside, adverse(2, -0.15, 7), adverse(3, 0, 7), adverse(4, 0.15, 7)];
  for (const k of [0, 1, 2]) {
    assert.ok(taken(k, 0, [beside], around) > taken(k, 1, [beside], around));
    assert.ok(taken(k, 1, wall, around) > taken(k, 0, wall, around));
  }
});

test("Passage libre : la portée ne domine pas, même pour qui juge mal la roulade", () => {
  const beside = adverse(1, 0.16, 8.16),
    roll = [-0.07, 0, 0.07];
  for (const k of [0, 1, 2])
    assert.ok(taken(k, 0, [beside], around, roll) > taken(k, 1, [beside], around, roll) - 0.02);
});

test("L'aiguille de la portée est aussi rapide que celle du tir au fer, celle de « Pointer » plus lente", () => {
  assert.equal(sweepOf(1), sweepOf(2));
  assert.ok(sweepOf(0) > 1.2 * sweepOf(1));
});

test("Les ordis ratent plus la portée que « Pointer », dans le rapport des aiguilles", () => {
  for (const skill of Object.values(tuning.bots))
    assert.ok(Math.abs(missOf(skill, 1) / missOf(skill, 0) - sweepOf(0) / sweepOf(1)) < 1e-9);
});

// A computer to play, alone with the jack at `z` and other boules. No stones: only the distance and the boules count.
function facing(z, others = [], { level = "national", turn = 0, kit = 1 } = {}) {
  const g = lobby(1, "port", 13, level);
  g.players = [bot(0), bot(1)].map((p) => ({ ...p, kit }));
  start(g, 0);
  return Object.assign(g, {
    soil: 0, phase: "play", turn, call: false, tracing: false, origin: { x: 0, z: 1 },
    balls: [{ ...but, z }, ...others], left: [3, 3],
  });
}
const always = () => 0.5; // no mistake, and the middle of every error

test("Un ordi porte par-dessus une boule de près, et ne porte plus de loin", () => {
  const wall = (z) => [adverse(1, 0, z - 0.8)];
  assert.equal(automatic(facing(6.3), always).style, 0);
  assert.equal(automatic(facing(6.3, wall(6.3)), always).style, 1);
  assert.equal(automatic(facing(9.8, wall(9.8)), always).style, 0);
});

test("Un ordi tire une boule collée au but quand la sienne prend le point, et pointe sur une boule loin du but", () => {
  const calls = (z, d) => {
    const g = facing(z, [adverse(1, d, z), { ...adverse(2, -0.8, z), player: 0 }]);
    adjudicate(g, 1, always);
    assert.equal(g.turn, 0);
    return g.call;
  };
  for (const z of [6.3, 8]) {
    assert.equal(calls(z, 0.1), true);
    assert.equal(calls(z, 0.6), false);
  }
});

test("Un ordi lance le but plus loin quand il est fort, et plus près quand il pointe moins bien", () => {
  const wish = (level, us = {}, them = {}) => {
    const g = lobby(1, "port", 13, level);
    g.players = [bot(0), bot(1)];
    start(g, 0);
    g.tracing = false;
    g.botDeeds = [us, them].map((d) => ({ boules: 9, calls: {}, ...d }));
    g.deeds = [{ boules: 0, calls: {} }, { boules: 0, calls: {} }];
    return dist(automatic(g, always));
  };
  assert.ok(wish("national") > wish("club") && wish("club") > wish("apero"));
  assert.ok(wish("club", {}, { shots: 5, hits: 4 }) > wish("club"));
  assert.ok(wish("club", { points: 9, gap: 9000 }, { points: 9, gap: 4000 }) < wish("club") - 1);
});

test("Reprendre le point en pointant est dur près du but et facile loin du but", () => {
  // A player who judges the roll well, with the boule of the pointeur.
  const face = (d) => taken(0, 0, [adverse(1, d * 0.7, 8 + d * 0.7)], [[-0.085, 7.85]]);
  assert.ok(face(0.15) < 0.4, `${face(0.15)}`);
  assert.ok(face(0.7) > 0.8, `${face(0.7)}`);
});

test("La ligne et la force du pointage sont deux gestes séparés, sans avantage d'un côté", () => {
  const end = (line, error) => simulate({
    k: 0, actor: 0, id: 1, before: [], origin: { x: 0, z: 1 },
    aim: { x: 0, z: 5, style: 0, line, error: sweetSpot(0, 0, 5) + error },
  }).end[0];
  for (const error of [-0.1, 0.1]) assert.ok(Math.abs(end(0, error).x) < 1e-9);
  const [left, right] = [end(-0.1, 0), end(0.1, 0)];
  assert.ok(right.x > 0.1);
  assert.ok(Math.abs(left.x + right.x) < 1e-9 && Math.abs(left.z - right.z) < 1e-9);
});

test("L’ordi porte quand une boule gêne le passage, et roule sinon", () => {
  const g = match();
  g.phase = "play";
  g.balls = [target, boule(1, 0.5)];
  assert.equal(automatic(g, () => 0.5).style, 0);
  g.balls.push({ ...boule(1, 0), z: 7.4 });
  assert.equal(automatic(g, () => 0.5).style, 1);
});

test("Un tir plein fer chasse la boule loin, un trou sort du terrain", () => {
  for (const k of [0, 1, 2]) for (const z of [7, 8, 9.5]) {
    const target = { id: 0, k: 1, player: 1, x: 0, z };
    const fire = (before) => simulate({
      k, actor: 0, id: 9, before, origin: { x: 0, z: 1.05 },
      aim: { x: 0, z, style: 2, line: 0, error: sweetSpot(k, 2, z) },
    });
    const moved = fire([target]).end.find((p) => p.id === 0);
    assert.ok(!moved || dist(moved, target) > 5);
    assert.ok(fire([]).out);
  }
});

test("Une boule sortie roule jusqu'aux bordures à l'image, sans changer le résultat", () => {
  const move = {
    k: 2, actor: 0, id: 9, origin: { x: 0, z: 1.05 },
    before: [{ id: 0, k: 3, player: 1, x: 0.2, z: 7 }, { id: 1, k: 1, player: 1, x: 0, z: 7.5 }],
    aim: { x: 0, z: 7.5, style: 2, line: 0.3, error: sweetSpot(2, 2, 7.5) },
  };
  const filmed = simulate(move, true);
  assert.deepEqual(filmed.end, simulate(move).end);
  const gone = filmed.frames.flat().filter((p) => p.out);
  assert.ok(gone.length > 5);
  assert.ok(gone.every((p) => p.z <= 13.95 + 0.43 && Math.abs(p.x) <= 2.5));
});

test("Une boule nulle reste visible dehors, sans jamais repasser la ligne ni gêner le jeu", () => {
  const origin = { x: 0, z: 1.05 },
    b = bounds(origin),
    past = (p) => Math.max(b.left - p.x, p.x - b.right, b.near - p.z, p.z - b.far);
  for (let n = 0; n < 120; n++) {
    const k = n % 3, z = 6 + (n % 7) * 0.6, x = ((n % 11) - 5) * 0.3;
    const move = {
      k, actor: 0, id: 9, origin, soil: { seed: 1 + n * 7919, side: 1 },
      before: [{ id: 0, k: 3, player: 1, x: x + 0.2, z: z - 0.2 }, { id: 1, k: 1, player: 1, x, z }],
      aim: { x, z, style: 2, line: ((n % 5) - 2) * 0.3, error: sweetSpot(k, 2, z) + ((n % 4) - 1) * 0.2 },
    };
    const film = simulate(move, true),
      out = new Set();
    let last;
    for (const list of film.frames) {
      for (const p of list) {
        assert.ok(p.x >= b.left - 0.5 && p.x <= b.right + 0.5 && p.z >= b.near - 0.4 && p.z <= b.far + 0.43);
        if (out.has(p.id)) assert.ok(p.out && past(p) >= 0);
        if (p.out) out.add(p.id);
      }
      if (last) assert.equal(list.length, last.length);
      last = list;
    }
    // At rest, all of the boule is outside, exactly where the film leaves it.
    for (const p of film.gone) assert.ok(past(p) >= radius(p.k));
    assert.deepEqual(last.filter((p) => p.out), film.gone);
    assert.equal(film.end.length + film.gone.length, 3);
    // The null boules of the previous throws change nothing.
    const gone = Array.from({ length: 6 }, (_, i) => ({ id: 20 + i, k: i % 3, player: i % 2, x: -1 + i * 0.4, z: b.far + 0.2, out: true })),
      crowded = simulate({ ...move, gone });
    assert.deepEqual(crowded.end, film.end);
    assert.deepEqual(crowded.contacts, film.contacts);
    assert.equal(crowded.gone.length, film.gone.length + 6);
  }
});

test("Les boules nulles restent à l'écran jusqu'à la mène suivante, sans compter", () => {
  const g = match();
  throwBall(g, shot);
  const wide = { x: 1.9, z: 8, style: 0, line: 1, error: 1 };
  for (let n = 0; n < 20 && g.phase === "play"; n++) throwBall(g, wide);
  assert.ok(g.gone.length > 1);
  assert.equal(new Set([...g.balls, ...g.gone].map((p) => p.id)).size, g.balls.length + g.gone.length);
  assert.ok(ranking(g).every((p) => !g.gone.some((q) => q.id === p.id)));
  assert.equal(g.phase, "end");
  begin(g);
  assert.deepEqual(g.gone, []);
});

test("Les boules mortes se lisent au mètre à part, sans le cochonnet ni les points", () => {
  const g = match();
  throwBall(g, shot);
  const wide = { x: 1.9, z: 8, style: 0, line: 1, error: 1 };
  for (let n = 0; n < 20 && g.phase === "play"; n++) throwBall(g, wide);
  const dead = nullBoules(g);
  assert.ok(dead.length > 1);
  assert.equal(dead.length + ranking(g).length, [...g.balls, ...g.gone].filter((p) => p.k !== 3).length);
  assert.ok(dead.every((p, i) => p.team === p.player % 2 && (!i || p.id > dead[i - 1].id)));
  assert.equal(nullBoules({ ...g, gone: [...g.gone, { id: 99, k: 3, player: 0 }] }).length, dead.length);
  // A game started before the field existed.
  assert.deepEqual(nullBoules({ ...g, gone: undefined }), []);
});

test("Une ligne de tir invalide est refusée", () => {
  const g = match();
  throwBall(g, shot);
  assert.throws(() => throwBall(g, { ...shot, style: 2, line: NaN }), /impossible/);
});

for (const size of [1, 2, 3])
  test(size + " contre " + size + " · on pointe dans l’ordre des rôles, on tire dans l’ordre inverse", () => {
    const g = match(size);
    let seed = 7, shots = 0;
    const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
    for (let n = 0; n < 200 && g.phase !== "won"; n++) {
      if (g.phase === "end") begin(g);
      const { turn, phase } = g;
      const ready = lineup(g, turn % 2).filter((i) => g.left[i] > 0);
      const aim = automatic(g, random);
      if (phase === "play") {
        assert.equal(turn, isShot(aim.style) ? ready.at(-1) : ready[0]);
        if (isShot(aim.style)) shots++;
      }
      throwBall(g, aim, random);
    }
    assert.ok(shots > 0);
  });

// Triplette, team 0 to play: seat 0 pointeur, 4 milieu, 2 tireur. The opponent has the point.
function choice(...humans) {
  const g = match(3);
  for (const i of humans) g.players[i].bot = false;
  g.phase = "play";
  g.balls = [target, { ...boule(1, 0.1), id: 1 }];
  g.left = [2, 1, 2, 2, 2, 2];
  adjudicate(g, 1, () => 0.99);
  return g;
}
const point = { x: 0, z: 8, style: 0, error: 0 };

const call = (g, i, shoot, away) => perform(g, { action: "call", shoot }, i, away);

test("On tire si les coéquipiers sont d’accord, et le tireur rend la main si on pointe", () => {
  const g = choice(0, 2);
  assert.equal(g.turn, 0);
  assert.throws(() => perform(g, { action: "throw", aim: { ...point, style: 2 } }, 0), /tirer/);
  assert.throws(() => call(g, 4, true), /décider/);
  assert.throws(() => call(g, 1, true), /décider/);
  call(g, 0, true);
  assert.equal(g.turn, 0, "il faut l’autre voix");
  call(g, 2, true);
  assert.equal(g.turn, 2);
  assert.throws(() => perform(g, { action: "throw", aim: point }, 2), /pointer/);
  call(g, 2, false);
  assert.equal(g.turn, 0);
  call(g, 2, true);
  perform(g, { action: "throw", aim: { ...point, style: 2 } }, 2);
  assert.equal(g.left[2], 1);
  assert.deepEqual(votesOf(g), {}, "chaque boule a son vote");
});

test("Pas d’accord, ou pas de réponse : on pointe, sans attendre", () => {
  for (const votes of [[], [[2, true]], [[0, true]], [[0, false], [2, true]], [[0, true], [2, false]]]) {
    const g = choice(0, 2);
    for (const [i, shoot] of votes) call(g, i, shoot);
    assert.deepEqual([g.turn, g.call], [0, false]);
    perform(g, { action: "throw", aim: point }, 0);
    assert.equal(g.left[0], 1);
  }
});

test("Après le vote, le tireur peut reprendre la main, et le pointeur aussi", () => {
  const g = choice(0, 2);
  call(g, 2, true);
  call(g, 2, true);
  assert.equal(g.turn, 0, "insister ne remplace pas la réponse de l’autre");
  call(g, 0, false);
  assert.deepEqual([g.turn, isVoted(g)], [0, true]);
  call(g, 2, true);
  assert.deepEqual([g.turn, g.call, isVoted(g)], [2, true, false]);
  call(g, 0, false);
  assert.deepEqual([g.turn, g.call, isVoting(g)], [0, false, false]);
  // The first answer is always a vote: this one makes a tie.
  const h = choice(0, 2);
  call(h, 2, false);
  call(h, 0, true);
  assert.equal(h.turn, 0);
  call(h, 0, true);
  assert.equal(h.turn, 2);
});

test("« Je sais pas » ne compte pour aucun camp : les autres décident", () => {
  // [seat, answer] in order, then who has the turn and whether they shoot.
  const cases = [
    [[0, 2], [[0, null], [2, true]], 2, true],
    [[0, 2], [[2, true], [0, null]], 2, true],
    [[0, 2], [[0, null], [2, false]], 0, false],
    [[0, 2], [[0, null], [2, null]], 0, false],
    [[0, 2, 4], [[0, null], [2, true]], 0, false],
    [[0, 2, 4], [[0, null], [2, true], [4, true]], 2, true],
    [[0, 2, 4], [[0, null], [2, true], [4, false]], 0, false],
    [[0, 2, 4], [[0, null], [2, null], [4, true]], 2, true],
  ];
  for (const [seats, votes, turn, shoot] of cases) {
    const g = choice(...seats);
    for (const [i, answer] of votes) call(g, i, answer);
    assert.deepEqual([g.turn, g.call, forcerOf(g)], [turn, shoot, -1], JSON.stringify(votes));
  }
  // Once the vote is over, it is no longer an answer. Shooting against someone who did not know forces nothing.
  const g = choice(0, 2);
  call(g, 0, null);
  call(g, 2, null);
  assert.throws(() => call(g, 2, null), /décider/);
  call(g, 2, true);
  assert.deepEqual([g.turn, forcerOf(g)], [2, -1]);
});

test("Le temps de répondre écoulé, seuls les choix déjà faits comptent", () => {
  const cases = [
    [[0, 2], [[2, true]], 2, true],
    [[0, 2], [[2, false]], 0, false],
    [[0, 2, 4], [[4, true]], 2, true],
    [[0, 2, 4], [[4, true], [0, false]], 0, false],
    [[0, 2, 4], [[4, true], [0, null]], 2, true],
  ];
  for (const [seats, votes, turn, shoot] of cases) {
    const g = choice(...seats);
    for (const [i, answer] of votes) call(g, i, answer);
    assert.ok(isVoting(g));
    closeVote(g);
    assert.deepEqual([g.turn, g.call, isVoting(g), forcerOf(g)], [turn, shoot, false, -1], JSON.stringify(votes));
  }
  // The tireur can still take the turn, against the one who had answered.
  const g = choice(0, 2);
  call(g, 0, false);
  closeVote(g);
  call(g, 2, true);
  assert.deepEqual([g.turn, forcerOf(g)], [2, 2]);
});

test("À trois, la majorité décide", () => {
  const g = choice(0, 2, 4);
  call(g, 0, false);
  call(g, 2, true);
  assert.equal(g.turn, 0);
  call(g, 4, true);
  assert.equal(g.turn, 2);
});

test("Sans boule adverse au sol, on tire quand même, pour sortir le but", () => {
  // Doublette entre quatre personnes, toutes les boules d'en face sont mortes.
  const g = match(2);
  for (const p of g.players) p.bot = false;
  g.phase = "play";
  g.balls = [target, { ...boule(0, 0.4), id: 1 }];
  g.left = [1, 0, 2, 0];
  g.turn = 0;
  // Le pointeur passe la main au tireur, ou le tireur la prend seul.
  const taken = structuredClone(g);
  call(g, 0, true);
  call(taken, 2, true);
  assert.deepEqual([g.turn, taken.turn], [2, 2]);
  perform(g, { action: "throw", aim: { x: target.x, z: target.z, style: 2, line: 0, error: 0 } }, 2);
  assert.equal(g.left[2], 1);
  assert.equal(g.last.aim.style, 2);
  // Au chrono, l'ordi qui lance à sa place pointe : aucune boule ne vaut un tir.
  autoplay(taken);
  assert.ok(taken.last.aim.style !== 2 && taken.last.standIn === "time");
  // Un enfant ne tire que sur une boule.
  const kid = match(1);
  Object.assign(kid, { phase: "play", balls: [target], turn: 0 });
  Object.assign(kid.players[0], { bot: false, kid: true });
  assert.throws(() => call(kid, 0, true), /boule à tirer/);
});

test("La question ne se pose pas quand c’est évident ou qu’une seule personne peut répondre", () => {
  assert.ok(isAsked(choice(0, 2)));
  assert.ok(!isAsked(choice(0)), "les autres sont des ordis");
  assert.ok(!isAsked(choice(0, 2), [false, false, true]), "l’autre est absent");
  const far = choice(0, 2);
  far.balls = [target, { ...boule(1, 1.3), id: 1 }];
  assert.ok(!isAsked(far));
  // The choice stays open all the same, for either of them.
  call(far, 2, true);
  assert.equal(far.turn, 2);
  const none = choice(0, 2);
  none.balls = [target];
  assert.ok(!isAsked(none));
  const alone = choice(0, 2);
  alone.left = [0, 1, 2, 2, 0, 2];
  assert.ok(!isAsked(alone));
  // Without a boule left in front, a shot may still bring more points.
  const last = choice(0, 2);
  last.left = [2, 0, 2, 0, 2, 0];
  assert.ok(isAsked(last));
  const gone = choice(0, 2);
  call(gone, 0, true, [false, false, true]);
  assert.equal(gone.turn, 2, "seul, on décide comme avant");
});

test("Un tireur humain garde le choix face à un pointeur ordi, qui suit son annonce", () => {
  const g = choice(2);
  assert.equal(g.turn, 2);
  perform(g, { action: "call", shoot: false }, 2);
  assert.equal(g.turn, 0);
  assert.ok(!isShot(automatic(g, () => 0).style));
  const h = choice(0);
  perform(h, { action: "call", shoot: true }, 0);
  assert.equal(h.turn, 2);
  assert.equal(automatic(h, () => 0.99).style, 2);
});

test("À la place d’un tireur absent, l’ordi pointe avec le pointeur si rien ne presse", () => {
  const g = choice(2);
  g.balls = [target, { ...boule(1, 0.9), id: 1 }];
  autoplay(g);
  assert.deepEqual([g.left[0], g.left[2]], [1, 2]);
});

const crew = (size, ...kits) => {
  const g = lobby(size);
  g.players = kits.map((kit, i) => kit === null ? null : { name: "J" + i, bot: false, kit });
  return g;
};
const kitsOf = (g) => g.players.map((p) => p && p.kit);

test("Prendre le rôle d’un coéquipier lui donne celui qui reste", () => {
  const duo = crew(2, 2, 0, 2, 2);
  assert.deepEqual(kitsOf(assignRoles(duo, 0, true)), [2, 0, 0, 2]);
  const trio = crew(3, 2, 0, 1, 1, 2, 2);
  assert.deepEqual(kitsOf(assignRoles(trio, 0, true)), [2, 0, 1, 1, 0, 2]);
});

test("Pas de milieu en doublette, et un nouveau venu ne prend le rôle de personne", () => {
  assert.deepEqual(kitsOf(assignRoles(crew(2, 1, null, 2, null))), [0, null, 2, null]);
  assert.deepEqual(kitsOf(assignRoles(crew(3, 2, null, 2, null, null, null), 0)), [0, null, 2, null, null, null]);
});

test("Les ordis laissent leur rôle aux joueurs", () => {
  const g = crew(2, null, null, 0, 2);
  perform(g, { action: "start", fill: true }, 0);
  assert.deepEqual(kitsOf(g), [2, 0, 0, 2]);
  assert.deepEqual(lineup(g, 0), [2, 0]);
  assert.deepEqual(lineup(g, 1), [1, 3]);
});

test("Une partie commencée avant les rôles uniques continue", () => {
  const g = match();
  g.players[0].kit = g.players[2].kit = 1;
  throwBall(g, shot);
  g.left[0] = 0;
  adjudicate(g, 1);
  assert.ok(g.left[g.turn] > 0);
});

test("Les ordis tirent une boule collée, sauf s’il ne reste que le pointeur", () => {
  const g = match();
  g.phase = "play";
  g.balls = [target, { ...boule(1, 0.1), id: 1 }];
  adjudicate(g, 1, () => 0);
  assert.equal(g.turn, 2);
  assert.ok(isShot(automatic(g, () => 0).style));
  g.left[2] = 0;
  adjudicate(g, 1, () => 0);
  assert.equal(g.turn, 0);
  assert.notEqual(automatic(g, () => 0).style, 2);
});

test("Le jeu sait quelle équipe est celle du joueur", () => {
  const g = match();
  assert.equal(myTeam({ game: g, me: 3, local: false }), 1);
  assert.equal(myTeam({ game: g, me: 2, local: false }), 0);
  g.players[1].bot = false;
  assert.equal(myTeam({ game: g, me: -1, local: true }), 1);
  g.players[2].bot = false;
  assert.equal(myTeam({ game: g, me: -1, local: true }), -1);
});

const dice = (seed) => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);

test("Chaque niveau d’ordi pointe mieux que le précédent", () => {
  const median = (level) => {
    const gaps = [];
    for (let n = 0; n < 300; n++) {
      // As many grounds and draws as throws, the same ones for each level.
      const g = match(), random = dice(5 + n * 7919);
      Object.assign(g, { level, phase: "play", balls: [target], turn: 0, soil: 1 + n * 7919 });
      throwBall(g, automatic(g, random), random);
      const b = g.balls.find((p) => p.k !== 3), j = jack(g);
      gaps.push(b && j ? gap(b, j) : 9);
    }
    return gaps.sort((a, b) => a - b)[150];
  };
  const [apero, club, national] = Object.keys(levels).map(median);
  assert.ok(apero > club * 1.25 && club > national * 1.25, [apero, club, national].join(" "));
});

test("Un niveau absent ou inconnu vaut Club", () => {
  for (const id of [undefined, null, "toString", "pro", 3]) assert.equal(levelOf(id), "club");
  assert.deepEqual(Object.keys(levels), Object.keys(tuning.bots));
  const play = (level) => {
    const g = match(), random = dice(9);
    g.level = level;
    for (let n = 0; n < 12 && ["jack", "play"].includes(g.phase); n++) throwBall(g, automatic(g, random), random);
    return g.balls;
  };
  assert.deepEqual(play(undefined), play("club"));
  assert.notDeepEqual(play("national"), play("club"));
});

test("L’ordi qui remplace une personne joue au niveau Club", () => {
  const aim = (level, player) => {
    const g = match();
    Object.assign(g, { level, phase: "play", balls: [target], turn: 0 });
    Object.assign(g.players[0], player);
    return automatic(g, dice(3));
  };
  for (const player of [{ bot: false }, { standIn: true }])
    assert.deepEqual(aim("national", player), aim("club", {}));
  assert.notDeepEqual(aim("national", {}), aim("club", {}));
  const g = match();
  g.level = "apero";
  assert.equal(levelName(g), "Apéro");
  g.players = g.players.map((p) => ({ ...p, standIn: true }));
  assert.equal(levelName(g), null);
});

test("On vise l’endroit où la boule tombe : elle roule ensuite, un mètre et demi environ en « Pointer », peu en « Portée »", () => {
  for (const k of [0, 1, 2]) for (const [style, lo, hi] of [[0, 0.78, 0.87], [1, 0.88, 0.97]])
    for (const metres of [6.25, 8.25, 10.25]) {
      const spot = landing(k, style, { x: 0, z: metres });
      const { firstDrop, end } = simulate({
        k, actor: 0, id: 1, before: [], origin: { x: 0, z: 1 },
        aim: { ...spot, style, line: 0, error: sweetSpot(k, style, spot.z) },
      });
      assert.ok(Math.abs(firstDrop.z - spot.z) < 0.03);
      assert.ok(Math.abs(end[0].z - metres) < 0.05, `${end[0].z} au lieu de ${metres}`);
      assert.ok(firstDrop.z / metres > lo && firstDrop.z / metres < hi, `${firstDrop.z / metres}`);
    }
});

test("Viser le cochonnet envoie la boule trop loin", () => {
  for (const k of [0, 1, 2]) for (const style of [0, 1]) for (const z of [6.3, 8, 10]) {
    const { end } = simulate({
      k, actor: 0, id: 1, before: [], origin: { x: 0, z: 1.05 },
      aim: { x: 0, z, style, line: 0, error: sweetSpot(k, style, z) },
    });
    // Out, or past the jack.
    assert.ok(!end[0] || end[0].z > z + 0.05, `${k} ${style} ${z} : ${end[0]?.z}`);
  }
});

test("Rien n’est visé au départ, ni au point ni au tir, où que soient le but et les boules", () => {
  const g = match(1);
  g.phase = "play";
  const seen = [[0.4, 6.5], [-1, 9.8]].flatMap(([x, z]) => [false, true].map((call) => {
    Object.assign(g, { call, balls: [{ ...target, x, z }, { ...boule(1, 0), x, z: z + 0.2 }] });
    const { style, ...spot } = startAim(g);
    assert.equal(isShot(style), call);
    assert.ok(spot.idle && dist(spot, jack(g)) > 3);
    return spot;
  }));
  for (const spot of seen) assert.deepEqual(spot, seen[0]);
});

test("La portée est le geste dur, « Pointer » le geste tolérant, pour tous les rôles et à toute distance", () => {
  const width = ([lo, hi]) => hi - lo;
  for (const k of [0, 1, 2]) for (const z of [6.25, 8.25, 10.25]) {
    const [roll, lob] = [0, 1].map((style) => pointWindow(k, style, landing(k, style, { x: 0, z }).z));
    assert.ok(width(roll.force) > 1.8 * width(lob.force), `${k} ${z} : ${width(roll.force) / width(lob.force)}`);
    // From afar its line is no thinner, but both gauges together stay harder.
    assert.ok(width(roll.line) * width(roll.force) > 1.5 * width(lob.line) * width(lob.force));
  }
});

test("Même une main très sûre manque parfois un tir de près, souvent de loin", () => {
  // The Milieu, off by 20 ms (standard deviation) on each gauge.
  const share = (z) => {
    const step = (2 * 20) / sweepOf(2);
    let hits = 0;
    for (const a of slices) for (const b of slices) {
      const { end } = simulate({
        k: 1, actor: 0, id: 9, before: [{ id: 0, k: 1, player: 1, x: 0, z }], origin: { x: 0, z: 1 },
        aim: { x: 0, z, style: 2, line: a * step, error: b * step },
      });
      const hit = end.find((p) => p.id === 0);
      if (!hit || dist(hit, { x: 0, z }) > 0.2) hits++;
    }
    return hits / slices.length ** 2;
  };
  assert.ok(share(6.25) > 0.8 && share(6.25) < 0.95, `${share(6.25)}`);
  assert.ok(share(9.25) < 0.75, `${share(9.25)}`);
});

test("La jauge la plus faible n’envoie jamais une boule en arrière", () => {
  for (const style of [0, 1]) {
    const { end } = simulate({
      k: 2, actor: 0, id: 1, before: [], origin: { x: 0, z: 1 },
      aim: { x: 0, z: 9, style, line: 0, error: -1 },
    });
    assert.ok(end[0].z > 0);
  }
});

// Where a throw of the Milieu lands and stops, `off` its best force by a share of the speed.
function lob(off, soil) {
  const spot = landing(1, 1, { x: 0, z: 8 }),
    [lo, hi] = pointWindow(1, 1, spot.z).force,
    error = (lo + hi) / 2 + (off * (hi - lo)) / 2;
  const { firstDrop, end } = simulate({
    k: 1, actor: 0, id: 1, before: [], origin: { x: 0, z: 1 }, soil, aim: { ...spot, style: 1, line: 0, error },
  });
  return { fell: firstDrop.z - spot.z, ran: end[0].z - firstDrop.z };
}
test("Portée : dans le vert, l’effet rétro arrête la boule près de sa chute", () => {
  for (const off of [-0.95, 0, 0.95]) assert.ok(lob(off).ran < 0.6, `${lob(off).ran}`);
});

test("Portée : trop forte, elle rebondit et file. Trop faible, elle reste courte", () => {
  const good = lob(0),
    strong = lob(4),
    weak = lob(-4);
  assert.ok(strong.ran > 2 * good.ran, `${strong.ran} contre ${good.ran}`);
  assert.ok(weak.fell < -0.4 && weak.ran <= good.ran);
  // It is lost bit by bit: no cliff at the edge of the green.
  const runs = [1, 1.5, 2, 2.5, 3, 3.5].map((off) => lob(off).ran);
  for (let i = 1; i < runs.length; i++) assert.ok(runs[i] >= runs[i - 1] - 0.01 && runs[i] - runs[i - 1] < 0.6);
});

test("Prendre une boule sur le côté resserre le vert de la ligne, et il reste honnête", () => {
  for (const style of [2]) for (const k of [0, 1, 2]) {
    const lines = [0, 0.02, 0.04, 0.055].map((side) => shotWindow(k, 8, style, side).line[1]);
    lines.slice(1).forEach((line, i) => assert.ok(line > 0 && line < lines[i], `${style} ${k} : ${lines}`));
    assert.ok(lines[2] < 0.6 * lines[0]);
    // Beside the boule, the green neither opens again nor vanishes.
    const beside = shotWindow(k, 8, style, 0.15).line[1];
    assert.ok(beside > 0 && beside < lines[2]);
  }
  // Inside the green, a shot 4 cm off drives the boule away on both sides.
  const { line } = shotWindow(1, 8, 2, 0.04);
  for (const x of [-0.04, 0.04]) for (const at of line) {
    const { end } = simulate({
      actor: 0, k: 1, id: 1, origin: { x: 0, z: 1.05 }, strict: true,
      before: [{ id: 0, k: 1, player: 1, x, z: 8 }],
      aim: { x: 0, z: 8, style: 2, line: at * 0.95, error: sweetSpot(1, 2, 8) },
    });
    const hit = end.find((p) => p.id === 0);
    assert.ok(!hit || dist(hit, { x, z: 8 }) > 0.2);
  }
});

test("La prise se mesure à travers la ligne de tir, sur la boule la plus proche du repère", () => {
  const boules = [{ k: 3, x: 1, z: 8 }, { k: 1, x: 1.04, z: 8 }, { k: 0, x: 1.3, z: 8 }];
  assert.equal(sideOf({ x: -1, z: 8 }, boules), null);
  assert.ok(Math.abs(sideOf({ x: 1, z: 8 }, boules) - 0.04 * Math.cos(Math.atan2(1, 8))) < 1e-6);
  // Too short or too long on the same line: still full.
  assert.ok(sideOf({ x: 1.04 * 0.99, z: 8 * 0.99 }, boules) < 1e-9);
});

test("Tirer après le vote contre l’avis d’un coéquipier se remarque, le temps de la boule", () => {
  // Nobody wanted to point, or the vote itself chose to shoot: nothing is forced.
  const agreed = choice(0, 2);
  call(agreed, 0, true);
  call(agreed, 2, true);
  assert.equal(forcerOf(agreed), -1);
  const g = choice(0, 2);
  call(g, 0, false);
  call(g, 2, true);
  assert.equal(forcerOf(g), -1);
  call(g, 2, true);
  assert.equal(forcerOf(g), 2);
  call(g, 2, false);
  assert.equal(forcerOf(g), -1, "il a changé d’avis");
  call(g, 2, true);
  perform(g, { action: "throw", aim: { ...point, style: 2 } }, 2);
  assert.ok(wasForced(g));
  assert.equal(forcerOf(g), -1);
  // The pointeur who leaves the boule to the tireur forces nobody's shot.
  const left = choice(0, 2);
  call(left, 2, false);
  call(left, 0, true);
  call(left, 0, true);
  assert.deepEqual([left.turn, forcerOf(left)], [2, -1]);
});
