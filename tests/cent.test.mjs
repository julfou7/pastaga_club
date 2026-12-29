import test from "node:test";
import assert from "node:assert/strict";
import * as cent from "../lib/cent.mjs";
import { isLive, perform, turnTime } from "../lib/game.mjs";
import { decisive } from "../lib/stakes.mjs";
import { sweetSpot, tuning } from "../lib/physics.mjs";
import { soilOf, terrain } from "../lib/ground.mjs";
import { earned, sum } from "../lib/collection.mjs";
import { momentOf } from "../lib/commentary.mjs";
import { maps } from "../lib/maps.mjs";
import { statsOf, withGame } from "../lib/stats.mjs";

const { challengeOf, modelAim, open, outcomeOf, startCent } = cent,
  ready = Array.from({ length: open }, (_, i) => i + 1);
const start = (n, options) => startCent("Marcel", n, 0, { fresh: true, ...options });
const shot = (g, aim) => perform(g, { action: "throw", aim }, () => 0.5);
// Plays the boules of the model, or the same bad one until the end.
function win(g) {
  // The boules of the other side are in the model too.
  for (const boule of challengeOf(g.cent.no).model) shot(g, modelAim(boule));
  return g;
}
const point = (x, z, style = 0) => ({ x, z, style, line: 0, error: sweetSpot(1, style, Math.hypot(x, z)) });
function lose(g, aim = point(1.2, 2.6)) {
  while (g.phase === "play") shot(g, aim);
  return g;
}

test("Cent défis prêts, du n° 1 au n° 100, chacun complet", () => {
  assert.equal(open, 100);
  assert.equal(cent.tiers.length, 10);
  assert.equal(challengeOf(0), null);
  assert.equal(challengeOf(101), null);
  for (const n of ready) {
    const c = challengeOf(n);
    assert.equal(c.n, n);
    assert.ok(maps[c.map], `${n} ${c.map}`);
    assert.equal(c.hints.length, 2, String(n));
    for (const text of [c.name, c.text, c.why, c.goal.text, ...c.hints]) assert.ok(text, String(n));
    assert.ok(c.boules >= 1 && c.boules <= 3);
    // The jack at a regulation distance, and no boule inside another.
    assert.ok(c.d >= 6 && c.d <= 10, String(n));
    const balls = cent.layout(c);
    for (const a of balls) for (const b of balls) if (a.id < b.id) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) >= a.y + b.y - 0.02, `${n} : ${a.id} et ${b.id}`);
  }
  assert.equal(new Set(ready.map((n) => challengeOf(n).name)).size, open);
});

test("Chaque défi est faisable : le modèle réussit avec les bons choix", () => {
  for (const n of ready) {
    const g = win(start(n));
    assert.equal(outcomeOf(g), true, String(n));
    assert.equal(g.phase, "end", String(n));
    assert.ok(cent.wise(g), String(n));
    assert.equal(cent.hintOf(g), null);
  }
});

test("Le bon choix a été mesuré : aucun autre premier lancer ne fait nettement mieux", () => {
  for (const n of ready) {
    const { odds } = challengeOf(n),
      right = cent.rightOf(start(n)),
      // Shooting short at the right boule is right too, when it does as well.
      best = Math.max(...right.flatMap((c) => [odds[c] ?? 0, odds[c.replace("tire", "raspe")] ?? 0]));
    assert.ok(best >= 0.8 * cent.bestOdds(n), `${n} : ${best} contre ${cent.bestOdds(n)}`);
    // Shooting short is a risk, never the only answer.
    assert.ok(right.some((c) => !c.startsWith("raspe:")), String(n));
    // The last twenty are meant to be missed, down to a miracle at n° 100.
    assert.ok(best >= (n <= 80 ? 25 : n <= 90 ? 15 : 5), `${n} : ${best} %`);
  }
});

test("Une situation ne change jamais d’un essai à l’autre", () => {
  const [a, b] = [start(7), start(7)];
  assert.deepEqual(a.balls, b.balls);
  assert.equal(a.soil, b.soil);
  assert.notEqual(a.id, b.id);
  win(a);
  perform(a, { action: "again" }, 0);
  assert.deepEqual(a.balls, b.balls);
  assert.equal(a.phase, "play");
  assert.deepEqual(a.cent.choices, []);
});

test("Le défi s’arrête dès que l’objectif est atteint ou perdu", () => {
  const won = win(start(1));
  assert.equal(won.left[0], 1);
  assert.ok(!isLive(won) || won.phase === "end");
  assert.throws(() => shot(won, point(0, 5)), /terminé/);
  // Two boules out of three close to the jack: lost once two of them are wasted.
  const lost = lose(start(10));
  assert.equal(outcomeOf(lost), false);
  assert.equal(lost.left[0], 1);
});

test("Un choix se lit à la visée, même quand la main rate", () => {
  const g = start(12), { x, z } = g.balls.find((p) => p.id === 2);
  assert.equal(cent.choiceOf(g.balls, { x, z, style: 2 }), "tire:2");
  assert.equal(cent.choiceOf(g.balls, { x: (x * 2) / 3, z: (z * 2) / 3, style: 2 }), "raspe:2");
  assert.equal(cent.choiceOf(g.balls, { x: 1.5, z: 3, style: 2 }), "vide");
  assert.equal(cent.choiceOf(g.balls, { x, z, style: 4 }), "roule");
  const { x: jx, z: jz } = g.balls[0];
  assert.equal(cent.choiceOf([g.balls[0]], { x: jx, z: jz, style: 2 }), "but");
  // Nearer to a boule of ours: the opposing one is still what the player wants.
  const three = start(22), foe = three.balls.find((p) => p.id === 2), own = three.balls.find((p) => p.id === 5);
  assert.equal(cent.choiceOf(three.balls, { x: foe.x, z: foe.z - 0.2, style: 2 }), "tire:2");
  assert.notEqual(cent.choiceOf(three.balls, { x: own.x, z: own.z, style: 2 }), "tire:5");
  // The right throw on the wrong boule.
  const other = start(30), [near] = other.balls.filter((p) => p.player === 1 && !cent.rightOf(other).includes("tire:" + p.id));
  shot(other, point(near.x, near.z, 2));
  assert.equal(other.cent.choices[0].astray, true);
  // The right boule, missed by the hand.
  shot(g, { ...point(x, z, 2), line: 1, error: 1 });
  assert.equal(outcomeOf(g), false);
  assert.ok(cent.wise(g));
  assert.equal(cent.hintOf(g), null);
  assert.deepEqual(cent.triesOf(g), { fails: 1, astray: 0 });
});

test("Un mauvais choix perdu donne un indice, puis le suivant", () => {
  const g = start(12),
    { hints } = challengeOf(12);
  for (const hint of [hints[0], hints[1], hints[1]]) {
    lose(g, point(0, 4.5));
    assert.equal(outcomeOf(g), false);
    assert.equal(cent.wise(g), false);
    assert.equal(cent.hintOf(g), hint);
    perform(g, { action: "again" }, 0);
  }
  assert.equal(g.cent.fails, 3);
});

test("Le coup miroir se regarde et ne rapporte rien", () => {
  const g = lose(start(17, { fails: 2 }));
  assert.equal(cent.triesOf(g).fails, 3);
  g.players[0].boules = "plage";
  perform(g, { action: "again", mirror: true }, 0);
  assert.deepEqual([g.players[0].name, g.players[0].bot, g.players[0].boules], ["Dédé", true, "plage"]);
  while (g.phase === "play") shot(g, cent.botAim(g));
  assert.equal(outcomeOf(g), true);
  assert.deepEqual(earned(g, 0), []);
  assert.equal(cent.triesOf(g).fails, 3);
  perform(g, { action: "again" }, 0);
  assert.deepEqual([g.players[0].name, g.players[0].bot, g.cent.mirror], ["Marcel", false, undefined]);
  // Still the first time: the experience waits for the player.
  assert.equal(sum(earned(win(g), 0)), 5);
});

test("L’adversaire répond avec ses boules, et le coup miroir rejoue la même réponse", () => {
  const g = start(44);
  assert.deepEqual(g.left, [1, 1]);
  const [mine] = challengeOf(44).model;
  shot(g, modelAim(mine));
  assert.equal(g.phase, "play");
  assert.equal(g.turn, 1);
  assert.equal(outcomeOf(g), null);
  shot(g, cent.botAim(g));
  // Only the choices of the player count.
  assert.equal(g.cent.choices.length, 1);
  assert.equal(g.phase, "end");
  for (const n of ready.filter((n) => challengeOf(n).theirs)) {
    const m = start(n, { mirror: true });
    while (m.phase === "play") shot(m, cent.botAim(m));
    assert.equal(outcomeOf(m), true, String(n));
  }
});

test("Défendre, c’est limiter les points de l’autre", () => {
  const g = start(31);
  assert.equal(challengeOf(31).goal.text, "Ne perds pas plus d’un point");
  assert.equal(challengeOf(35).goal.text, "Ne perds aucun point");
  lose(g, point(1.5, 3));
  assert.deepEqual([g.result.team, g.result.n], [1, 3]);
  assert.equal(outcomeOf(g), false);
});

test("Un défi peut changer le sol de son terrain, et lui seul", () => {
  const { set } = soilOf(start(54));
  assert.deepEqual(set.lean, [0.06, 0]);
  // The challenges keep the grounds they were tuned on.
  assert.equal(set.speed, maps.candou.first.speed);
  assert.deepEqual(soilOf(start(7)).set, maps[start(7).map].first ?? maps[start(7).map].ground);
  // A double break: down to the left first, then to the right.
  const land = terrain(soilOf(start(54)), { x: 0, z: 1.05 }, [], tuning.ground),
    mean = (z) => Array.from({ length: 40 }, (_, i) => land.slope((i - 20) * 0.05, z)[0]).reduce((a, b) => a + b) / 40;
  assert.ok(mean(2.5) > 0.03, String(mean(2.5)));
  assert.ok(mean(6.5) < -0.03, String(mean(6.5)));
});

test("L’expérience tombe une seule fois, et double pour le dernier d’un palier", () => {
  assert.equal(sum(earned(win(start(1)), 0)), 5);
  assert.equal(sum(earned(win(start(10)), 0)), 10);
  assert.deepEqual(earned(win(start(1, { fresh: false })), 0), []);
  assert.deepEqual(earned(lose(start(10)), 0), []);
  const g = win(start(1));
  perform(g, { action: "again" }, 0);
  assert.deepEqual(earned(win(g), 0), []);
});

test("Les stats ignorent ces défis, et Dédé raconte le lancer", () => {
  const g = win(start(1)),
    stats = statsOf();
  assert.equal(withGame(stats, g, 0), stats);
  assert.notEqual(momentOf(lose(start(7))), "defi-zero");
});

test("On monte de 1 à 100, et les étoiles tiennent en 25 signes", () => {
  assert.deepEqual([0, 30, 99, 100].map(cent.nextOf), [1, 31, 100, 100]);
  for (const wrong of [-1, 2.5, "3", null, undefined]) assert.equal(cent.passedOf(wrong), 0);
  assert.equal(cent.passedOf(500), 100);
  let stars = "";
  for (const n of [1, 4, 5, 30, 100]) {
    assert.equal(cent.hasStar(stars, n), false);
    stars = cent.withStar(stars, n);
    assert.equal(stars.length, 25);
    assert.equal(cent.hasStar(stars, n), true);
  }
  assert.equal(cent.countStars(stars), 5);
  assert.equal(cent.withStar(stars, 4), stars);
  assert.equal(cent.starsOf("nimporte quoi"), "0".repeat(25));
});

test("Ce qui a été gagné quand on descendait de 100 à 1 reste aux mêmes défis", () => {
  assert.deepEqual([challengeOf(1).name, challengeOf(100).name], ["Le tour de chauffe", "Le miracle"]);
  // The stars of the first, the fourth and the last challenge played, as they were written then.
  const stars = "9" + "0".repeat(23) + "1";
  assert.deepEqual(ready.filter((n) => cent.hasStar(stars, n)), [1, 4, 100]);
  // A try left open, on what was number 100, and the tries lost by number.
  const g = start(1),
    { no, ...rest } = g.cent,
    old = { ...g, cent: { ...rest, n: 100 } };
  assert.equal(no, 1);
  assert.deepEqual(cent.reopen(old), g);
  assert.equal(cent.reopen(g), g);
  assert.equal(cent.reopen(null), null);
  assert.deepEqual(cent.lossesOf(null, { 100: { fails: 2, astray: 1 }, 7: { fails: 1, astray: 0 } }), { 1: { fails: 2, astray: 1 }, 94: { fails: 1, astray: 0 } });
  assert.deepEqual(cent.lossesOf({ 3: { fails: 1, astray: 0 } }, { 100: { fails: 2, astray: 1 } }), { 3: { fails: 1, astray: 0 } });
  assert.deepEqual(cent.lossesOf(null, null), {});
});

test("Les dix derniers se jouent en fin de partie, en 20 s par boule", () => {
  for (const n of ready) assert.equal(challengeOf(n).chrono, n > 90 ? 20 : undefined, String(n));
  for (let n = 91; n <= 100; n++) {
    const g = start(n),
      { score, goal } = challengeOf(n);
    assert.equal(turnTime(g), 20);
    assert.deepEqual(g.score, score);
    assert.equal(decisive(g), challengeOf(n).boules === 1, String(n));
    // What is asked wins the game, but for one that only stays alive.
    assert.ok(score[0] + goal.n >= 13 || n === 94, String(n));
    const h = win(g);
    assert.equal(h.phase, "end", String(n));
    assert.equal(outcomeOf(h), true);
    // A new try starts from the same score.
    perform(h, { action: "again" }, 0);
    assert.deepEqual(h.score, score);
    assert.notEqual(h.score, score);
  }
  assert.equal(turnTime(start(1)), 60);
});
test("Au bout du temps, l’ordi joue, et l’essai est perdu", () => {
  for (const n of [91, 93, 100])
    for (let i = 0; i < 5; i++) {
      const g = start(n);
      cent.performCent(g, { action: "late" });
      assert.equal(g.phase, "end");
      assert.equal(g.last.standIn, "time");
      assert.equal(outcomeOf(g), false);
      assert.equal(cent.wise(g), false);
      assert.deepEqual(g.cent.choices, [{ choice: "tard", good: false }]);
      assert.equal(cent.triesOf(g).fails, 1);
    }
});
