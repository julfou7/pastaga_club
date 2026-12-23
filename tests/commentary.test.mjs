import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { createCommentator, lines, momentsOf } from "../lib/commentary.mjs";
import { calls } from "../lib/calls.mjs";

const jack = { id: 50, k: 3, player: 0, x: 0, z: 8 };
const boule = (id, player, x, z = 8) => ({ id, k: 1, player, x, z });
// Player 0 has just thrown boule 1.
const state = (style, balls, extra = {}) => ({
  phase: "play",
  score: [0, 0],
  balls: [jack, ...balls],
  last: { id: 1, k: 1, actor: 0, aim: { style }, before: [jack, boule(2, 1, 0.3)] },
  ...extra,
});
const always = () => 0,
  never = () => 0.99;

test("Chaque réplique a son enregistrement, et chaque enregistrement sa réplique", () => {
  const ids = Object.entries(lines).flatMap(([m, l]) => l.map((_, i) => `${m}-${i + 1}.mp3`));
  for (const id of ids) assert.ok(existsSync(`public/sons/voix/${id}`), id);
  assert.deepEqual(readdirSync("public/sons/voix").sort(), ids.sort());
});

test("Chaque beau coup a ses répliques et se commente toujours", () => {
  for (const call of Object.keys(calls)) {
    assert.ok(lines[call]?.length > 1, call);
    const g = state(0, [boule(1, 0, 0.1)]);
    g.last.call = call;
    assert.deepEqual(momentsOf(g, never), [call]);
  }
});

test("Un coup ordinaire se commente de temps en temps", () => {
  const point = state(0, [boule(1, 0, 0.1), boule(2, 1, 0.3)]);
  assert.deepEqual(momentsOf(point, always), ["point"]);
  assert.deepEqual(momentsOf(point, never), []);
  assert.deepEqual(momentsOf(state(0, [boule(1, 0, 0.4), boule(2, 1, 0.3)]), always), ["manque"]);
  assert.deepEqual(momentsOf(state(0, [boule(1, 0, 0.31), boule(2, 1, 0.3)]), always), ["serre"]);
  assert.deepEqual(momentsOf(state(2, [boule(1, 0, 2), boule(2, 1, 1.5)]), always), ["frappe"]);
  assert.deepEqual(momentsOf(state(2, [boule(1, 0, 2), boule(2, 1, 0.3)]), always), []);
});

test("Le lancer du cochonnet ne se commente pas", () => {
  const g = state(0, []);
  g.last.k = 3;
  assert.deepEqual(momentsOf(g, always), []);
});

test("La fin de mène dépend des points, la fin de partie du score", () => {
  const over = (n, extra) =>
    momentsOf(state(0, [boule(1, 0, 0.1)], { phase: "end", result: { team: n ? 0 : -1, n }, ...extra }), always);
  assert.deepEqual(over(1), ["petite"]);
  assert.deepEqual(over(3), ["mene"]);
  assert.deepEqual(over(5), ["grosse"]);
  assert.deepEqual(over(0), ["nulle"]);
  assert.deepEqual(over(2, { phase: "won", score: [13, 8] }), ["victoire"]);
  assert.deepEqual(over(2, { phase: "won", score: [13, 0] }), ["fanny"]);
  assert.deepEqual(over(2, { phase: "won", score: [7, 0], goal: 7 }), ["victoire"]);
});

test("Toutes les répliques d'un moment passent avant qu'une revienne, et jamais deux fois de suite", () => {
  const pick = createCommentator(),
    size = lines.carreau.length;
  let previous;
  for (let deck = 0; deck < 50; deck++) {
    const drawn = Array.from({ length: size }, () => pick("carreau"));
    assert.equal(new Set(drawn).size, size);
    assert.notEqual(drawn[0], previous);
    previous = drawn.at(-1);
  }
});

test("Aucune réplique ne contredit le format de la partie", () => {
  const said = (moment, g) => {
    const pick = createCommentator(g);
    return Array.from({ length: 12 }, () => lines[moment][pick(moment).split("-")[1] - 1]).join();
  };
  assert.doesNotMatch(said("victoire", { size: 2, goal: 7 }), /treize/i);
  assert.match(said("victoire", { size: 2, goal: 13 }), /treize/i);
  assert.doesNotMatch(said("chien", { size: 1 }), /collègue/i);
  assert.match(said("chien", { size: 2 }), /collègue/i);
  for (const moment of Object.keys(lines).filter((m) => m !== "fanny"))
    assert.doesNotMatch(said(moment, { size: 1, goal: 7 }), /undefined/, moment);
});
