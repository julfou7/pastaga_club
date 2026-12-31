import test from "node:test";
import assert from "node:assert/strict";
import { callFor, calls } from "../lib/calls.mjs";
import { simulate, sweetSpot, bounds, radius } from "../lib/physics.mjs";
import { durationFor, lobby, start, bot, throwBall } from "../lib/game.mjs";

const origin = { x: 0, z: 1 };
const jack = { id: 50, k: 3, player: 0, x: 0, z: 8 };
const boule = (id, player, x, z = 8) => ({ id, k: 1, player, x, z });
// Player 0 throws. `end` lists what is left on the court, `contacts` the pairs that touched.
const call = (style, before, end, contacts, aim = { x: 0, z: 8 }) =>
  callFor({ before, actor: 0, id: 1, aim: { ...aim, style } }, { end, contacts });
const thrown = (x, z = 8) => ({ id: 1, k: 1, player: 0, x, z });

// What perfect shots at a lone boule give, all over the terrain.
const perfectShots = (k, soil) =>
  Array.from({ length: 150 }, (_, i) => {
    const x = 2.4 * ((i * 0.618) % 1) - 1.2, z = 6.2 + 3.2 * ((i * 0.7548) % 1), len = Math.hypot(x, z);
    const move = {
      actor: 0, k, id: 1, origin, soil, before: [boule(2, 1, x, z)],
      aim: { x, z, style: 2, line: 0, error: sweetSpot(k, 2, len) },
    };
    return callFor(move, simulate(move));
  });

test("Un tir parfait sur une boule isolée est un carreau ou un palet, plus souvent un carreau avec les boules du Tireur", () => {
  const share = [0, 1, 2].map((k) => {
    const named = perfectShots(k);
    // The odd one rolls a little further than a palet.
    assert.ok(named.filter((name) => name === "carreau" || name === "palet").length >= 140, `rôle ${k}`);
    return named.filter((name) => name === "carreau").length / named.length;
  });
  assert.ok(share.every((n) => n > 0.45 && n < 0.85), share.join(" "));
  assert.ok(share[0] < share[2], share.join(" "));
});

test("Le même tir au même endroit donne toujours le même résultat", () => {
  assert.deepEqual(perfectShots(2, { seed: 7, side: 1 }), perfectShots(2, { seed: 7, side: 1 }));
});

test("Chaque tir remarquable a son nom", () => {
  const foe = boule(2, 1, 0), foe2 = boule(3, 1, 0.1), mate = boule(4, 2, 0);
  assert.equal(call(2, [foe], [thrown(0.4)], [[2, 1]]), "palet");
  assert.equal(call(2, [foe], [thrown(2)], [[2, 1]]), null);
  assert.equal(call(2, [foe, foe2], [thrown(1)], [[2, 1], [2, 3]]), "carambolage");
  assert.equal(call(2, [jack, foe], [jack, thrown(1)], [[2, 1], [50, 2]]), "contre");
  assert.equal(call(2, [foe], [foe, thrown(1)], [[2, 1]]), "casquette");
  assert.equal(call(2, [mate], [thrown(0)], [[4, 1]]), "chien");
  assert.equal(call(2, [mate, foe], [thrown(0.3)], [[4, 1], [2, 1]]), "palet");
  assert.equal(call(2, [foe], [foe], []), "trou");
  assert.equal(call(2, [foe], [foe], [], { x: 1, z: 8 }), null);
});

test("Chaque point remarquable a son nom", () => {
  const foe = boule(2, 1, 0.3);
  assert.equal(call(0, [jack], [jack, thrown(0.052)], [[50, 1]]), "biberon");
  assert.equal(call(1, [jack], [jack, thrown(2)], []), "nari");
  assert.equal(call(0, [jack, foe], [jack, foe, thrown(0.15)], [[2, 1]]), "bec");
  assert.equal(call(0, [jack, foe], [jack, foe, thrown(0.15)], []), null);
  assert.equal(call(0, [jack], [jack], []), "dehors");
  assert.equal(call(0, [foe], [foe, thrown(0.15)], []), null);
});

test("Le lancer garde son annonce, et le cochonnet n’en a pas", () => {
  const g = lobby(2);
  g.players = g.players.map((_, i) => bot(i));
  start(g, 0);
  throwBall(g, { x: 0, z: 8, style: 0, error: 0 });
  assert.equal(g.last.call, undefined);
  throwBall(g, { x: 0, z: 8, style: 0, error: 1 });
  assert.ok(g.last.call === null || g.last.call in calls);
});

test("Règle 2027 : boule nulle dès que son appui passe la ligne", () => {
  const { right } = bounds(origin), r = radius(1);
  // Rolls straight along the side line, `inside` metres from it.
  const along = (inside) => simulate({
    actor: 0, k: 1, id: 1, before: [], origin: { ...origin, x: 2 - inside },
    aim: { x: 0, z: 4, style: 0, error: 0 },
  });
  assert.ok(right > r);
  assert.equal(along(r / 2).out, false);
  assert.equal(along(-r / 2).out, true);
});

test("Un cochonnet poussé de l’autre côté de la ligne est sorti", () => {
  const edge = { ...jack, x: 1.99 };
  const { end } = simulate({
    actor: 0, k: 1, id: 1, origin, before: [edge],
    aim: { x: 1.97, z: 8, style: 2, line: 0, error: 0 },
  });
  assert.ok(!end.some((p) => p.k === 3));
});

const shotAt = (balls, soil, x, z) => {
  const g = lobby(1, "port");
  g.players = g.players.map((_, i) => bot(i));
  start(g, 0);
  Object.assign(g, { seq: 200, soil, phase: "play", turn: 0, left: [2, 1], origin, balls, call: true });
  const aim = { x, z, style: 2, line: 0 };
  throwBall(g, { ...aim, error: sweetSpot(g.players[0].kit, 2, Math.hypot(x, z)) }, () => 0.5);
  return g;
};
const fine = ["carreau", "palet", "carambolage", "contre"];

test("Un beau tir ne se fête que si l'équipe a le point, mais il compte toujours dans les stats", () => {
  let seen = 0;
  for (let soil = 1; soil <= 40; soil++) {
    const target = boule(2, 1, 0.8, 7.4),
      alone = shotAt([jack, target], soil, 0.8, 7.4);
    if (alone.last.call !== "carreau") continue;
    assert.equal(alone.last.feat, undefined);
    // Le même tir, avec une autre boule d'en face contre le but.
    const behind = shotAt([jack, target, boule(3, 1, -0.1)], soil, 0.8, 7.4);
    if (behind.last.feat !== "carreau") continue;
    seen++;
    assert.equal(behind.last.call, null);
    assert.equal(behind.botDeeds[0].calls.carreau, 1);
    assert.ok(durationFor(behind) < durationFor(alone), "pas de ralenti");
  }
  assert.ok(seen > 0);
});

test("Un beau tir qui envoie le but dehors ne se fête pas", () => {
  let seen = 0;
  // Le but collé derrière la boule visée, près du bord : il sort avec elle.
  for (let i = 0; i < 60; i++) {
    const x = 1.4 + 0.005 * i,
      g = shotAt([{ ...jack, x: x + 0.03, z: 7.68 }, boule(2, 1, x, 7.6)], i + 1, x, 7.6);
    if (g.result?.reason !== "But nul") continue;
    assert.ok(!fine.includes(g.last.call), g.last.call);
    if (g.last.feat) seen++;
  }
  assert.ok(seen > 0);
});
