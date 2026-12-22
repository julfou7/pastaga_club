import test from "node:test";
import assert from "node:assert/strict";
import {
  lobby, start, begin, bot, remaining, jack, throwBall,
  automatic, points, adjudicate, perform
} from "../lib/game.mjs";
import { dist, simulate, sweetSpot } from "../lib/physics.mjs";

function match(size = 2) {
  const g = lobby(size);
  g.players = g.players.map((_, i) => bot(i));
  return start(g, 0);
}

const shot = { x: 0, z: 8, style: 0, error: 0 };
const boule = (player, x) => ({ player, x, z: 8, k: 1 });
const target = { x: 0, z: 8, k: 3 };

for (const size of [2, 3]) {
  test(size + " contre " + size + " · une partie complète atteint 13 points", () => {
    const g = match(size);
    let seed = 13;
    const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
    for (let n = 0; n < 800 && g.phase !== "won"; n++) {
      if (g.phase === "end") begin(g);
      if (g.phase === "jack") {
        assert.ok(g.left.every(count => count === 6 / size));
        assert.equal(remaining(g, 0), 6);
        assert.equal(remaining(g, 1), 6);
      }
      assert.ok(g.left[g.turn] > 0);
      throwBall(g, automatic(g, random));
    }
    assert.equal(g.phase, "won");
    assert.equal(Math.max(...g.score), 13);
  });
}

test("Le cochonnet reste dans la zone de 6 à 10 mètres", () => {
  for (const z of [1, 8, 15]) {
    const g = match();
    throwBall(g, { ...shot, z });
    const length = dist(jack(g)) - 0.25;
    assert.ok(length >= 6 && length <= 10);
    assert.equal(g.turn % 2, 0);
  }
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
  function range(k, error) {
    return simulate({
      k, actor: 0, id: 1, before: [], origin: { x: 0, z: 1 },
      aim: { ...shot, error },
    }).end[0].z;
  }
  assert.ok(range(0, 0) < range(1, 0));
  assert.ok(range(1, 0) < range(2, 0));
  for (const k of [0, 1, 2]) {
    assert.ok(Math.abs(range(k, sweetSpot(k, 0, 8)) - 8) < 0.01);
  }
});
