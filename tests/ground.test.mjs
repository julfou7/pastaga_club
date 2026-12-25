import test from "node:test";
import assert from "node:assert/strict";
import { lobby, start, begin, bot, throwBall, jack, automatic } from "../lib/game.mjs";
import { landing, simulate, sweetSpot, dist, tuning } from "../lib/physics.mjs";
import { newSoil, soilOf, stonesOf } from "../lib/ground.mjs";
import { startDefi } from "../lib/defi.mjs";
import { startTir, performTir } from "../lib/tir.mjs";

const origin = { x: 0, z: 1.05 };
// Thrown to stop at 8 m, without any error.
const point = (style, soil, more = {}) => {
  const { z } = landing(1, style, { x: 0, z: 8 });
  return {
    k: 1, actor: 0, id: 9, before: [], origin, soil,
    aim: { x: 0, z, style, line: 0, error: sweetSpot(1, style, z) }, ...more,
  };
};
const grounds = Array.from({ length: 200 }, (_, i) => ({ seed: 1 + i * 7919, side: i % 2 ? 1 : -1 }));
function match(soil) {
  const g = lobby(2);
  g.players = g.players.map((_, i) => bot(i));
  start(g, 0);
  if (soil) g.soil = soil;
  return g;
}

test("Le sol dévie un peu une boule bien lancée, jamais au point de remplacer l’adresse", () => {
  for (const style of [0, 1]) {
    const off = grounds
      .map((soil) => dist(simulate(point(style, soil)).end[0], { x: 0, z: 8 }))
      .sort((a, b) => a - b);
    const [middle, most] = [0.5, 0.9].map((q) => off[Math.floor(q * off.length)]);
    // Pointer rolls for metres, so the ground has more time to act on it.
    assert.ok(middle > 0.02 && middle < [0.13, 0.07][style], `médiane ${middle}`);
    assert.ok(most < [0.22, 0.12][style], `neuf fois sur dix ${most}`);
  }
});

test("Le sol ne favorise ni un côté, ni les longues, ni les courtes", () => {
  const ends = grounds.map((soil) => simulate(point(0, soil)).end[0]);
  for (const value of [(p) => p.x, (p) => p.z - 8])
    assert.ok(Math.abs(ends.reduce((n, p) => n + value(p), 0) / ends.length) < 0.015);
});

test("Même sol et même geste : même résultat, au bit près", () => {
  for (const soil of grounds.slice(0, 20))
    assert.deepEqual(simulate(point(0, soil)), simulate(point(0, { ...soil })));
});

test("Le film d’un lancer finit où le serveur a posé les boules, même relu depuis la base", () => {
  const g = match();
  for (let i = 0; i < 40 && g.phase !== "won"; i++) {
    if (g.phase === "end") begin(g);
    throwBall(g, automatic(g));
    const read = JSON.parse(JSON.stringify(g));
    // A missed jack is seen where it stopped, then picked up for the next throw.
    if (read.last.fault) assert.deepEqual(read.balls, []);
    else assert.deepEqual(simulate(read.last, true).end, read.balls);
  }
});

test("Le sol tient toute la partie, se retourne avec les équipes et change à la revanche", () => {
  const g = match(),
    { soil } = g;
  assert.ok(Number.isInteger(soil) && soil > 0);
  const [stone] = stonesOf(soilOf(g), g.origin, tuning.ground),
    where = { x: g.origin.x + stone.x, z: g.origin.z + stone.z };
  throwBall(g, { x: 0.5, z: 8, style: 0, error: 0 });
  begin(g);
  assert.equal(g.soil, soil);
  const [turned] = stonesOf(soilOf(g), g.origin, tuning.ground);
  assert.ok(Math.abs(g.origin.x + turned.x + where.x) < 1e-9);
  assert.ok(Math.abs(15 - g.origin.z - turned.z - where.z) < 1e-9);
  g.phase = "won";
  start(g, 0);
  assert.notEqual(g.soil, soil);
});

// The jack thrown to stop at 8 m, on many grounds.
const cast = (soil, more) =>
  simulate({ k: 3, actor: 0, id: 9, rolls: true, before: [], origin, soil, aim: { x: 0, z: 8, style: 0, error: 0 }, ...more });

test("Le sol dévie le cochonnet lancé bien plus qu’une boule, sans emporter un lancer au milieu de la zone", () => {
  const off = grounds.map((soil) => dist(cast(soil).end[0], { x: 0, z: 8 })).sort((a, b) => a - b),
    [middle, most, worst] = [0.5, 0.9, 0.99].map((q) => off[Math.floor(q * off.length)]);
  console.log("cochonnet lancé", { middle, most, worst });
  assert.ok(middle > 0.15 && middle < 0.45 && most < 0.8 && worst < 1.75);
});

test("Le même lancer de cochonnet donne le même résultat, au bit près", () => {
  for (const soil of grounds.slice(0, 20)) assert.deepEqual(cast(soil, {}), cast({ ...soil }));
});

test("Un cochonnet posé à la main reste où on le pose, quel que soit le sol", () => {
  const [a, b] = [5, 77].map((soil) => {
    const g = match(soil);
    g.misses = 2;
    throwBall(g, { x: 0.3, z: 8.4, style: 0, error: 0 });
    assert.equal(g.last.rolls, undefined);
    return jack(g);
  });
  assert.deepEqual(a, b);
  assert.ok(dist(a, { x: 0.3, z: 8.4 }) < 0.02);
});

test("Poussé par la même boule, le cochonnet part bien plus loin qu’une boule", () => {
  // Bare ground: the same slow boule rolls into each of them.
  const run = (k) => {
    const { end } = simulate({
      k: 1, actor: 0, id: 9, origin, before: [{ id: 0, k, player: 0, x: 0, z: 6 }],
      aim: { x: 0, z: 4.6, style: 0, line: 0, error: 0 },
    });
    return end.find((p) => p.id === 0).z - 6;
  };
  for (const k of [0, 1, 2]) assert.ok(run(3) > 1.5 * run(k), `${run(3)} ${run(k)}`);
});

test("Un tir au fer ne dépend pas du sol", () => {
  const before = [{ id: 0, k: 1, player: 1, x: 0, z: 8 }],
    hit = (soil) => simulate(point(2, soil, { before })).sounds.find((s) => s.type === "hit");
  for (const soil of grounds.slice(0, 20)) assert.deepEqual(hit(soil), hit());
});

test("Tir de précision sur sol plat, défi du jour sur le même sol pour tous", () => {
  const g = startTir("Marcel", "port");
  performTir(g, { action: "throw", aim: { x: 0, z: 6.75, error: 0, line: 0 } });
  assert.equal(g.soil, undefined);
  assert.equal(g.last.soil, undefined);
  // The first challenges were played before the ground counted.
  assert.equal(startDefi("Marcel", "port", 3).soil, undefined);
  assert.equal(startDefi("Marcel", "port", 4).soil, startDefi("Nine", "finale", 4).soil);
  assert.notEqual(startDefi("Marcel", "port", 4).soil, startDefi("Marcel", "port", 5).soil);
});

test("Une partie commencée avant l’arrivée du sol finit sa mène sur sol plat", () => {
  const g = match();
  delete g.soil;
  throwBall(g, { x: 0, z: 8, style: 0, error: 0 });
  throwBall(g, { x: 0, z: 8, style: 0, error: 0 });
  assert.equal(g.last.soil, undefined);
  begin(g);
  assert.ok(g.soil > 0);
});

test("Un sol tiré au sort n’est jamais le sol plat", () => {
  assert.equal(newSoil(() => 0), 1);
  assert.ok(Number.isInteger(newSoil(() => 1 - 2 ** -53)));
});
