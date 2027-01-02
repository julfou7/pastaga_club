import { isRedrawn } from "../lib/intro.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { choiceOf, close, crowd, distances, keptOf, latest, startDrill, tallyOf } from "../lib/drill.mjs";
import { foe, jack, perform, startAim } from "../lib/game.mjs";
import { dist, landing, sweetSpot } from "../lib/physics.mjs";
import { earned } from "../lib/collection.mjs";
import { isMeasured } from "../lib/meter.mjs";
import { mayReplay } from "../lib/replay.mjs";

const start = (choice, map = "port") => startDrill("Julian", map, choice);
const shotAt = (g, side = 0) => {
  const { x, z } = foe(g);
  return { x: x + side, z, style: 2, line: 0, error: sweetSpot(g.players[0].kit, 2, dist({ x: x + side, z })) };
};
const pointAt = (g, dz = 0) => {
  const j = jack(g),
    spot = landing(g.players[0].kit, 0, { x: j.x, z: j.z + dz });
  return { ...spot, style: 0, line: 0, error: sweetSpot(g.players[0].kit, 0, dist(spot)) };
};
const play = (g, aim) => perform(g, { action: "throw", aim }, g.turn);

test("Le cochonnet, ou la boule à tirer, est à la distance choisie", () => {
  for (const metres of distances) {
    assert.ok(Math.abs(dist(jack(start({ metres }))) - 0.25 - metres) < 1e-9);
    const g = start({ metres, shoot: true });
    assert.ok(Math.abs(dist(foe(g)) - 0.25 - metres) < 1e-9);
    assert.ok(g.balls.every((p) => p.z < 15 - g.origin.z - 0.3));
  }
  for (let i = 0; i < 50; i++) {
    const away = dist(jack(start({ metres: 0 }))) - 0.25;
    assert.ok(away >= 6 && away <= 10);
  }
});

test("Au point, les boules restent au sol, puis on les ramasse", () => {
  const g = start({ metres: 8 });
  for (let i = 1; i <= crowd; i++) {
    play(g, pointAt(g, -1.5 - 0.1 * i));
    assert.equal(g.drill.points.length, i);
    assert.equal(g.balls.length, i + 1);
    assert.equal(g.phase, i < crowd ? "play" : "end");
    assert.equal(g.turn, 0);
  }
  assert.throws(() => play(g, pointAt(g)));
  perform(g, { action: "next" }, 0);
  assert.equal(g.phase, "play");
  assert.equal(g.balls.length, 1);
  assert.equal(g.drill.points.length, crowd);
});

test("Le compte dit si la boule est bien placée, et de quel côté elle s’est trompée", () => {
  const g = start({ metres: 8 });
  play(g, pointAt(g, -2));
  assert.equal(latest(g).text, "Trop courte");
  assert.equal(latest(g).good, false);
  play(g, pointAt(g, 2));
  assert.equal(latest(g).text, "Trop longue");
  play(g, { ...pointAt(g), x: 1 });
  assert.equal(latest(g).text, "À droite");
  play(g, { ...pointAt(g), x: -1 });
  assert.equal(latest(g).text, "À gauche");
  assert.deepEqual(tallyOf([{ good: true, d: 0.2 }, { good: false, d: null }]), { n: 2, good: 1, best: 0.2 });
  assert.equal(close, 0.5);
});

test("Au tir, la boule revient à sa place après chaque tir", () => {
  const g = start({ metres: 7, shoot: true });
  play(g, shotAt(g));
  assert.deepEqual([g.phase, latest(g).good], ["end", true]);
  perform(g, { action: "next" }, 0);
  assert.ok(Math.abs(dist(foe(g)) - 7.25) < 1e-9);
  play(g, shotAt(g, 0.8));
  assert.equal(latest(g).text, "Manquée");
  assert.equal(tallyOf(g.drill.shots).good, 1);
});

test("On change d’exercice, de distance et de boules sans quitter", () => {
  const g = start({ metres: 8 });
  play(g, pointAt(g, -1.5));
  // The throw of the last boule stays chosen, not its spot.
  assert.equal(startAim({ ...g, drill: { ...g.drill, style: 1 } }).style, 1);
  assert.ok(startAim(g).idle);
  perform(g, { action: "call", shoot: true }, 0);
  assert.equal(startAim(g).style, 2);
  assert.ok(foe(g));
  assert.throws(() => play(g, pointAt(g)));
  perform(g, { action: "call", shoot: false }, 0);
  assert.equal(foe(g), undefined);
  assert.equal(g.drill.points.length, 1);
  perform(g, { action: "drill", metres: 6 }, 0);
  perform(g, { action: "drill", kit: 2 }, 0);
  assert.deepEqual(keptOf(g), { shoot: false, metres: 6, kit: 2 });
  assert.equal(g.drill.points.length, 0);
});

test("L’entraînement ne rapporte rien et ne se mesure pas", () => {
  const g = start({ metres: 6, shoot: true });
  for (let i = 0; i < 20; i++) {
    play(g, shotAt(g));
    assert.deepEqual(earned(g, 0), []);
    assert.equal(mayReplay(g, 0), false);
    assert.deepEqual(g.score, [0, 0]);
    perform(g, { action: "next" }, 0);
  }
  assert.equal(isMeasured(g), false);
});

test("Un réglage gardé illisible redevient celui de départ", () => {
  assert.deepEqual(choiceOf(null, 2), { shoot: false, metres: 8, kit: 2 });
  assert.deepEqual(choiceOf({ shoot: "x", metres: 42, kit: 9 }), { shoot: false, metres: 8, kit: 1 });
  assert.deepEqual(choiceOf({ shoot: true, metres: 0, kit: 0 }), { shoot: true, metres: 0, kit: 0 });
});

test("Masters garde le terrain et la même présentation entre les tirs", () => {
  const g = startDrill("Alex", "masters", { shoot: true, metres: 7 });
  const { id, soil } = g;
  for (let i = 0; i < 5; i++) {
    play(g, shotAt(g));
    assert.equal(g.phase, "end");
    perform(g, { action: "next" }, 0);
    assert.equal(g.phase, "play");
    assert.equal(g.map, "masters");
    assert.equal(g.id, id);
    assert.equal(g.soil, soil);
    assert.equal(isRedrawn(g, false), false);
  }
});
