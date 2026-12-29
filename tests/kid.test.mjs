import test from "node:test";
import assert from "node:assert/strict";
import { automatic, begin, bot, goals, jack, kidGoal, lobby, perform, start, startAim, startKid, throwBall } from "../lib/game.mjs";
import { isKid, isTooClose, kidAim, kidMaps, kidMapOf, kidPick, kidTarget, kidWindow, kidNext, preys } from "../lib/kid.mjs";
import { anyMap, reel } from "../lib/maps.mjs";
import { placing } from "../lib/jack.mjs";
import { tracing } from "../lib/circle.mjs";
import { dist, gap, landing, legalAim, pointWindow, shotWindow, sweepOf, tuning } from "../lib/physics.mjs";

// A child game once the jack is on the ground.
function opened(adult = false, map = "finale") {
  const g = startKid(map, adult);
  perform(g, { action: "throw", aim: startAim(g) }, 0);
  return g;
}
// Puts a boule of `player` next to the jack.
function put(g, player, x, z) {
  const j = jack(g);
  g.balls.push({ ...j, id: ++g.seq, k: 1, player, x: j.x + x, z: j.z + z });
  g.left[player]--;
}
const last = (g) => g.balls.find((p) => p.id === g.last.id);

test("une partie enfant est un tête-à-tête court, que l'enfant ouvre", () => {
  for (const adult of [false, true]) {
    const g = startKid("candou", adult);
    assert.equal(g.goal, kidGoal);
    assert.equal(g.players.length, 2);
    assert.deepEqual([g.turn, g.lead], [0, 0]);
    assert.deepEqual([isKid(g, 0), isKid(g, 1)], [true, false]);
    assert.equal(g.players[1].bot, !adult);
    assert.ok(!tracing(g), "le rond ne se place pas");
    assert.ok(placing(g), "le cochonnet se pose");
  }
});
test("les terrains du mode enfant laissent de côté le terrain vague", () => {
  assert.ok(!kidMaps.includes("vague"));
  assert.ok(kidMaps.includes(startKid("vague").map));
});
test("au hasard, chaque partie de l'enfant tire un autre terrain que la précédente ; un terrain choisi reste", () => {
  assert.equal(kidMapOf(), anyMap);
  const seen = new Set();
  for (const adult of [false, true]) {
    const g = startKid(kidMapOf(), adult);
    for (let i = 0; i < 60; i++) {
      const before = g.map;
      assert.ok(kidMaps.includes(before), before);
      seen.add(before);
      Object.assign(g, { phase: "won", lead: i % 2, score: [5, 2] });
      start(g);
      assert.notEqual(g.map, before);
      assert.deepEqual([g.score, g.phase, g.turn], [[0, 0], "jack", 0]);
    }
  }
  assert.equal(seen.size, kidMaps.length);
  const fixed = startKid("candou");
  Object.assign(fixed, { phase: "won", lead: 0, score: [5, 2] });
  assert.equal(start(fixed).map, "candou");
});
test("la roulette de l'enfant ne montre que ses terrains", () => {
  for (const map of kidMaps) {
    const strip = reel(map, undefined, kidMaps);
    assert.equal(strip.at(-1), map);
    assert.ok(strip.every((id, i) => kidMaps.includes(id) && id !== strip[i + 1]));
  }
});
test("le cochonnet de l'enfant n'est jamais raté", () => {
  for (const [x, z] of [[0, 1], [3, 20], [-5, 9]]) {
    const g = startKid("port");
    perform(g, { action: "throw", aim: { x, z, style: 0, error: 0 } }, 0);
    assert.equal(g.phase, "play");
    assert.equal(g.misses, 0);
  }
});
test("l'enfant vise lui-même : rien n'est posé au départ, et une flèche montre la boule à tirer", () => {
  const g = opened();
  assert.deepEqual([startAim(g).style, startAim(g).idle], [0, true]);
  put(g, 1, 0.8, 0);
  put(g, 1, 0.15, 0);
  g.turn = 0;
  assert.ok(startAim(g).idle);
  assert.deepEqual([kidTarget(g, false).style, kidTarget(g, false).x], [0, jack(g).x]);
  assert.deepEqual([kidTarget(g, true).style, kidTarget(g, true).x], [2, preys(g)[0].x]);
  assert.ok(Math.abs(preys(g)[0].x - jack(g).x - 0.15) < 1e-9, "la mieux placée");
});
test("le jeu finit le geste : le cochonnet au point, une boule adverse au tir", () => {
  const g = opened();
  put(g, 1, 1.2, 0.3);
  put(g, 1, -0.9, 0);
  g.turn = 0;
  const j = jack(g);
  const shot = kidPick(g, { x: j.x + 1.1, z: j.z + 0.5 }, true);
  assert.deepEqual([shot.style, shot.x], [2, j.x + 1.2]);
  assert.equal(kidPick(g, { x: j.x, z: j.z - 3 }, true), null, "au tir, rien à viser loin des boules");
  assert.equal(kidPick(g, { x: j.x + 1.1, z: j.z + 0.5 }, false).style, 0, "au point, une boule ne se tire pas");
  assert.equal(kidPick(g, { x: j.x - 0.2, z: j.z }, false).x, j.x);
  assert.deepEqual(kidPick(g, { x: j.x - 0.8, z: 5 }, false), { x: j.x - 0.8, z: 5, style: 0, error: 0 });
  const out = kidPick(g, { x: 9, z: 40 }, false);
  assert.deepEqual({ x: out.x, z: out.z }, legalAim(g, { x: 9, z: 40 }), "le cercle reste sur le terrain");
  assert.equal(kidPick(g, { x: 0, z: 4 }, false, (p) => (p.k === 3 ? 0.5 : 2)).x, j.x, "l'écran peut mesurer au doigt");
  // With the arrow keys, from one boule to the next.
  const one = kidNext(g, startAim(g), 1);
  assert.notEqual(kidNext(g, one, 1).x, one.x);
  assert.equal(kidNext(g, kidNext(g, one, 1), 1).x, one.x);
});
test("un appui tout près du rond ne déplace pas le cercle de l'enfant", () => {
  const g = opened();
  assert.ok(isTooClose(g, { x: 0, z: 2 }));
  assert.ok(!isTooClose(g, { x: 0, z: 5 }));
  assert.ok(!isTooClose(g, jack(g)));
  // Pulled down to the bottom of the screen, the circle waits halfway to the jack.
  for (const x of [0, -1.5]) assert.ok(Math.abs(dist(kidAim(g, { x, z: 0.5 })) - dist(jack(g)) / 2) < 0.001);
  assert.deepEqual(kidAim(g, { x: 0.4, z: 9 }), { x: 0.4, z: 9 });
});
test("au milieu de la jauge, la boule s'arrête dans le cercle de l'enfant", () => {
  for (const map of kidMaps)
    for (const z of [3, 5, 8]) {
      const gaps = Array.from({ length: 15 }, () => {
        const g = opened(false, map),
          spot = legalAim(g, { x: jack(g).x > 0 ? -0.9 : 0.9, z });
        perform(g, { action: "throw", aim: { ...spot, style: 0, error: 0 } }, 0);
        return last(g) ? dist(last(g), spot) : 9;
      }).sort((a, b) => a - b);
      assert.ok(gaps[7] < 0.35, `${map} à ${z} m : ${gaps[7]}`);
    }
});
test("le milieu de la jauge finit près du cochonnet, sur chaque terrain de l'enfant", () => {
  for (const map of kidMaps) {
    const gaps = Array.from({ length: 15 }, () => {
      const g = opened(false, map);
      perform(g, { action: "throw", aim: kidTarget(g, false) }, 0);
      return last(g) ? gap(last(g), g.balls.find((p) => p.k === 3)) : 9;
    }).sort((a, b) => a - b);
    assert.ok(gaps[7] < 0.35, `${map} : ${gaps[7]}`);
  }
});
test("la force compte : trop faible est court, trop fort est long", () => {
  const at = (error) => {
    const g = opened();
    perform(g, { action: "throw", aim: { ...kidTarget(g, false), error } }, 0);
    return g.last.aim.error;
  };
  assert.ok(at(-1) < at(0) && at(0) < at(1));
  assert.ok(Math.abs(at(1)) <= tuning.kid.ease[0] + 1e-9);
});
test("la règle ne fait pas confiance à l'écran : la visée et les deux jauges restent dans leurs limites", () => {
  const g = opened();
  perform(g, { action: "throw", aim: { x: 40, z: 90, style: 1, line: 7, error: 0 } }, 0);
  assert.equal(g.last.aim.style, 0);
  assert.equal(g.last.aim.line, tuning.kid.straight[0]);
  const old = opened();
  perform(old, { action: "throw", aim: { ...kidTarget(old, false) } }, 0);
  assert.equal(old.last.aim.line, 0, "un jeu ouvert avant les deux jauges lance droit");
  assert.ok(Math.abs(g.last.aim.x) < 3 && g.last.aim.z < 14);
});
test("les deux verts de l'enfant sont plus larges que ceux du parent, jamais toute la jauge", () => {
  const wide = ([lo, hi]) => hi - lo;
  for (const style of [0, 2])
    for (const z of [4, 6.5, 8, 9.5]) {
      const child = kidWindow(1, { x: 0, z, style }),
        adult = style ? shotWindow(1, z) : pointWindow(1, 0, dist(landing(1, 0, { x: 0, z })));
      for (const step of ["line", "force"]) {
        assert.ok(child[step][0] < 0 && child[step][1] > 0, `${step} ${style} à ${z} m`);
        assert.ok(wide(child[step]) > wide(adult[step]) || wide(child[step]) > 0.89, `${step} ${style} à ${z} m`);
        assert.ok(wide(child[step]) <= 2 * tuning.kid.widest + 1e-9);
      }
    }
});
test("le parent garde la règle et les jauges habituelles", () => {
  const g = opened(true);
  g.turn = 1;
  put(g, 0, 0, -0.1);
  assert.ok(startAim(g).idle);
  perform(g, { action: "throw", aim: { x: 0.4, z: 4, style: 1, line: 0.2, error: 0.1 } }, 1);
  const { x, z, style, line, error } = g.last.aim;
  assert.deepEqual({ x, z, style, line, error }, { x: 0.4, z: 4, style: 1, line: 0.2, error: 0.1 });
});
test("l'ordi du mode enfant tire au fer, touche souvent, et la partie va jusqu'au bout", () => {
  let shots = 0, hits = 0;
  for (let i = 0; i < 12; i++) {
    const g = startKid(kidMaps[i % 3]);
    for (let n = 0; g.phase !== "won"; n++) {
      assert.ok(n < 600);
      if (g.phase === "end") {
        begin(g);
        assert.ok(!tracing(g));
        continue;
      }
      const child = g.turn === 0,
        aim = child ? { ...(g.phase === "jack" ? startAim(g) : kidTarget(g, false)), line: Math.random() - 0.5, error: Math.random() - 0.5 } : automatic(g);
      throwBall(g, aim);
      if (!child && aim.style === 2) {
        shots++;
        if (g.last.hit != null) hits++;
      }
    }
    assert.equal(Math.max(...g.score), kidGoal);
    perform(g, { action: "again" }, 0);
    assert.equal(g.turn, 0);
  }
  assert.ok(shots >= 5, `${shots} tirs`);
  assert.ok(hits / shots > 0.25, `${hits} touchés sur ${shots}`);
});
test("les jauges de l'enfant restent plus faciles que celles d'un adulte", () => {
  for (const pair of [tuning.kid.ease, tuning.kid.straight]) assert.ok(pair.every((share) => share < 1));
  [0, 2].forEach((style, i) => assert.ok(tuning.kid.sweep[i] > sweepOf(style)));
});
test("le jeu normal ne propose rien du mode enfant", () => {
  assert.ok(!goals.includes(kidGoal));
  const g = lobby(1, "port");
  g.players = [{ name: "A", bot: false, kit: 1 }, bot(1)];
  start(g, 0);
  assert.ok(!isKid(g) && !placing(g) && tracing(g));
  assert.equal(g.goal, 13);
  assert.ok(kidTarget && startAim(g));
});
