import test from "node:test";
import assert from "node:assert/strict";
import { finalOf, quips } from "../lib/final.mjs";

const player = (name, bot = false) => ({ name, bot, kit: 1 });
const won = (more) => ({ phase: "won", size: 1, map: "port", goal: 13, players: [player("Ana"), player("Ben")], lead: 0, score: [13, 6], history: [], id: "abc", ...more });

test("Le même résultat ne se lit pas pareil des deux côtés", () => {
  const g = won();
  assert.equal(finalOf(g, 0).title, "Gagné !");
  assert.equal(finalOf(g, 1).title, "Perdu…");
  assert.ok(quips.won.partie.includes(finalOf(g, 0).quip));
  assert.ok(quips.lost.partie.includes(finalOf(g, 1).quip));
});
test("La phrase suit la partie : Fanny, un point d'écart, défaite contre les ordis", () => {
  assert.ok(quips.lost.fanny.includes(finalOf(won({ score: [13, 0] }), 1).quip));
  assert.ok(quips.won.serre.includes(finalOf(won({ score: [13, 12] }), 0).quip));
  assert.ok(quips.lost.ordis.includes(finalOf(won({ players: [player("Ordi", true), player("Ben")] }), 1).quip));
});
test("Sans joueur attitré, l'écran dit qui gagne", () => {
  const { mood, title, quip } = finalOf(won(), -1);
  assert.equal(mood, "seen");
  assert.equal(title, "Ana gagne !");
  assert.ok(quip);
});
test("La phrase reste la même tant que l'écran est ouvert, et tient sur deux lignes", () => {
  assert.deepEqual(finalOf(won(), 0), finalOf(won(), 0));
  for (const line of Object.values(quips).flatMap((side) => Object.values(side).flat())) assert.ok(line.length <= 68, line);
});
