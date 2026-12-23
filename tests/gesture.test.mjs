import test from "node:test";
import assert from "node:assert/strict";
import { pull, pullFor, reach, release, target, tremor } from "../lib/gesture.mjs";
import { moodFor, calls } from "../lib/calls.mjs";
import { lobby, start, bot, perform, jack } from "../lib/game.mjs";
import { dist, simulate, tuning } from "../lib/physics.mjs";

const g = { phase: "play", origin: { x: 0, z: 1.05 }, balls: [] };

test("On tire en arrière pour lancer devant : plus loin, plus fort, et de l'autre côté", () => {
  const H = 900,
    short = pull(0, 100, H),
    long = pull(0, 200, H);
  assert.ok(long.power > short.power);
  assert.equal(pull(0, reach(H) + 400, H).power, 1);
  assert.ok(pull(40, 200, H).turn < 0 && pull(-40, 200, H).turn > 0);
  // Too short, or pulled forward: releasing cancels.
  assert.equal(pull(0, tuning.hand.dead - 1, H), null);
  assert.equal(pull(0, -200, H), null);
});

test("Au doigt juste et sans trembler, la boule finit où la flèche mène", () => {
  for (const k of [0, 1, 2])
    for (const style of [0, 1]) {
      const aim = target(g, pullFor({ x: 0.5, z: 8 }), 3, style),
        end = simulate({ actor: 0, k, id: 1, origin: g.origin, before: [], aim: release(aim, k, style) }).end[0];
      assert.ok(dist(end, { x: 0.5, z: 8 }) < 0.05);
    }
});

test("La main tremble moins dans son rôle, et davantage quand le bras fatigue", () => {
  const widest = (k, style, from) =>
    Math.max(...Array.from({ length: 200 }, (_, i) => Math.abs(tremor(k, style, from + i * 10).turn)));
  const point = [0, 1, 2].map((k) => widest(k, 0, 0)),
    shot = [2, 1, 0].map((k) => widest(k, 2, 0));
  for (const [a, b, c] of [point, shot]) assert.ok(a < b && b < c);
  assert.ok(widest(1, 0, 6000) > widest(1, 0, 0));
  assert.equal(widest(3, 0, 0), 0);
});

test("Au tir, la longueur s'accroche à la boule visée sans jamais sauter", () => {
  const seen = { ...g, balls: [{ k: 1, x: 0, z: 8 }] };
  const at = (z) => target(seen, pullFor({ x: 0, z }), 2, 2, 0).z,
    free = (z) => target(g, pullFor({ x: 0, z }), 2, 2, 0).z;
  assert.ok(Math.abs(at(8.3) - free(8)) < Math.abs(free(8.3) - free(8)));
  let last = at(6);
  for (let z = 6; z < 10; z += 0.01) {
    assert.ok(Math.abs(at(z) - last) < 0.06);
    last = at(z);
  }
});

test("Le jeu accepte le lancer du geste, cochonnet compris", () => {
  const game = lobby(2);
  game.players = [0, 1, 2, 3].map((i) => ({ ...bot(i), bot: false }));
  start(game, 0);
  const throwIt = (k, way) =>
    perform(game, { action: "throw", aim: release(target(game, way, k, 0), k, 0) }, game.turn);
  throwIt(3, { turn: 0, power: 1 });
  assert.ok(dist(jack(game)) - 0.25 <= 10);
  throwIt(0, pullFor(jack(game)));
  assert.equal(game.balls.length, 2);
});

test("Le public a une réaction pour chaque coup annoncé", () => {
  for (const call of Object.keys(calls)) assert.ok(["ole", "aie"].includes(moodFor(call, false)), call);
  assert.equal(moodFor(null, true), "clap");
  assert.equal(moodFor(undefined, false), null);
});
