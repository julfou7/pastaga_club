import test from "node:test";
import assert from "node:assert/strict";
import { automatic, begin, bot, goals, jack, kidGoal, lobby, perform, start, startAim, startKid, throwBall } from "../lib/game.mjs";
import { isKid, isTooClose, kidAim, kidMaps, kidMapOf, kidPick, kidTarget, kidWindow, offersShot, preys } from "../lib/kid.mjs";
import { placing } from "../lib/jack.mjs";
import { tracing } from "../lib/circle.mjs";
import { dist, gap, legalAim, tuning } from "../lib/physics.mjs";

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
  assert.equal(startKid("vague").map, kidMapOf("vague"));
});
test("le cochonnet de l'enfant n'est jamais raté", () => {
  for (const [x, z] of [[0, 1], [3, 20], [-5, 9]]) {
    const g = startKid("port");
    perform(g, { action: "throw", aim: { x, z, style: 0, error: 0 } }, 0);
    assert.equal(g.phase, "play");
    assert.equal(g.misses, 0);
  }
});
test("tout est visé d'avance : le cochonnet, ou une boule adverse trop bien placée", () => {
  const g = opened();
  assert.equal(startAim(g).style, 0);
  assert.equal(startAim(g).x, jack(g).x);
  put(g, 1, 0.8, 0);
  g.turn = 0;
  assert.ok(!offersShot(g), "loin du but, on pointe");
  put(g, 1, 0.15, 0);
  assert.ok(offersShot(g));
  assert.deepEqual([startAim(g).style, startAim(g).x], [2, preys(g)[0].x]);
  put(g, 0, 0, -0.1);
  assert.ok(!offersShot(g), "l'enfant a déjà le point");
});
test("la dernière boule ne tire pas si l'enfant n'a rien au sol", () => {
  const g = opened();
  put(g, 1, 0.15, 0);
  g.turn = 0;
  g.left[0] = 1;
  assert.ok(!offersShot(g));
});
test("toucher une boule ou le cochonnet le vise, toucher ailleurs y met le cercle", () => {
  const g = opened();
  put(g, 1, 1.2, 0.3);
  g.turn = 0;
  const j = jack(g);
  assert.equal(kidPick(g, { x: j.x + 1.1, z: j.z + 0.5 }).style, 2);
  assert.equal(kidPick(g, { x: j.x - 0.2, z: j.z }).style, 0);
  assert.deepEqual(kidPick(g, { x: j.x - 0.8, z: 5 }), { x: j.x - 0.8, z: 5, style: 0, error: 0 });
  const out = kidPick(g, { x: 9, z: 40 });
  assert.deepEqual({ x: out.x, z: out.z }, legalAim(g, { x: 9, z: 40 }), "le cercle reste sur le terrain");
  assert.equal(kidPick(g, { x: 0, z: 4 }, (p) => (p.k === 3 ? 0.5 : 2)).x, j.x, "l'écran peut mesurer au doigt");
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
      perform(g, { action: "throw", aim: { ...startAim(g), error: 0 } }, 0);
      return last(g) ? gap(last(g), g.balls.find((p) => p.k === 3)) : 9;
    }).sort((a, b) => a - b);
    assert.ok(gaps[7] < 0.35, `${map} : ${gaps[7]}`);
  }
});
test("la force compte : trop faible est court, trop fort est long", () => {
  const at = (error) => {
    const g = opened();
    perform(g, { action: "throw", aim: { ...startAim(g), error } }, 0);
    return g.last.aim.error;
  };
  assert.ok(at(-1) < at(0) && at(0) < at(1));
  assert.ok(Math.abs(at(1)) <= tuning.kid.ease[0] + 1e-9);
});
test("la règle ne fait pas confiance à l'écran : la visée reste sur le terrain, sans erreur de ligne", () => {
  const g = opened();
  perform(g, { action: "throw", aim: { x: 40, z: 90, style: 1, line: 1, error: 0 } }, 0);
  assert.equal(g.last.aim.style, 0);
  assert.equal(g.last.aim.line, 0);
  assert.ok(Math.abs(g.last.aim.x) < 3 && g.last.aim.z < 14);
});
test("le vert de l'enfant est plus large que celui du parent", () => {
  for (const style of [0, 2])
    for (const z of [6.5, 8, 9.5]) {
      const [lo, hi] = kidWindow(1, { x: 0, z, style });
      assert.ok(lo < 0 && hi > 0 && hi - lo > 0.12, `${style} à ${z} m`);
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
test("l'ordi du mode enfant ne tire jamais, et la partie va jusqu'au bout", () => {
  for (let i = 0; i < 4; i++) {
    const g = startKid(kidMaps[i % 3]);
    for (let n = 0; g.phase !== "won"; n++) {
      assert.ok(n < 600);
      if (g.phase === "end") {
        begin(g);
        assert.ok(!tracing(g));
        continue;
      }
      const child = g.turn === 0,
        aim = child ? { ...startAim(g), error: Math.random() - 0.5 } : automatic(g);
      if (!child) assert.ok(aim.style < 2);
      throwBall(g, aim);
    }
    assert.equal(Math.max(...g.score), kidGoal);
    perform(g, { action: "again" }, 0);
    assert.equal(g.turn, 0);
  }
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
