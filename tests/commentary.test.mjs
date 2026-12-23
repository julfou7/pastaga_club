import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { createCommentator, lines, momentOf } from "../lib/commentary.mjs";

const jack = { id: 1, k: 3, player: 0, x: 0, z: 8 };
const boule = (id, player, x, z = 8) => ({ id, k: 1, player, x, z });
const target = boule(2, 1, 0.3);
const play = (x, { id = 3, round = 1, actor = 0, before = [target], balls = before, call, shot = false } = {}) => ({
  phase: "play",
  round,
  score: [0, 0],
  balls: [jack, ...balls, ...(x == null ? [] : [boule(id, actor, x)])],
  last: { id, k: 1, actor, aim: { style: shot ? 2 : 0 }, before: [jack, ...before], call, hit: shot ? "hit" : null },
});
const over = (n, score = [n, 0], goal = 13) => ({
  ...play(0.3, { call: "carreau", shot: true }),
  score, goal, phase: score.includes(goal) ? "won" : "end",
  result: { n, team: n ? 0 : -1 },
});

test("Chaque annonce a exactement une prise, sans fichier inutilisé", () => {
  const files = Object.keys(lines).map((id) => id + ".mp3");
  assert.deepEqual(readdirSync("public/sons/voix").sort(), files.sort());
});

test("Silence à l'ouverture, sur le bouchon, une boule banale ou une faute sans enjeu", () => {
  assert.equal(momentOf({ last: null }), null);
  const g = play(0.2);
  g.last.k = 3;
  assert.equal(momentOf(g), null);
  assert.equal(momentOf(play(0.1, { before: [] })), null);
  assert.equal(momentOf(play(0.4)), null);
  assert.equal(momentOf(play(null, { call: "dehors" })), null);
  assert.equal(momentOf(play(2, { call: "nari" })), null);
  assert.equal(momentOf(play(2, { shot: true, call: "trou" })), null);
});

test("Reprise seulement si le point était en face et si la nouvelle boule le prend", () => {
  assert.equal(momentOf(play(0.2)), "reprise");
  assert.equal(momentOf(play(0.2, { actor: 4 })), "reprise");
  assert.equal(momentOf(play(0.12)), "belle");
  assert.equal(momentOf(play(0.2, { call: "bec" })), "bec");
  assert.equal(momentOf(play(0.05, { call: "biberon" })), "biberon");
  assert.equal(momentOf(play(0.1, { before: [target, boule(4, 2, 0.2)] })), null);
  assert.equal(momentOf(play(0.5, { before: [target, boule(4, 2, 0.35)], balls: [boule(4, 2, 0.35)] })), null);
});

test("Une reprise pour la gagne reste provisoire dans les deux formats", () => {
  for (const goal of [7, 13]) {
    const g = { ...play(0.2), goal };
    assert.equal(momentOf({ ...g, score: [goal - 1, 0] }), "enjeu");
    assert.equal(momentOf({ ...g, score: [0, goal - 1] }), "enjeu");
    assert.equal(momentOf({ ...g, score: [goal - 2, 0] }), "reprise");
  }
});

test("Un point serré concerne la boule jouée et la meilleure adverse, même derrière", () => {
  assert.equal(momentOf(play(-0.31)), "serre");
  assert.equal(momentOf(play(-0.29)), "serre");
  assert.equal(momentOf(play(-0.3)), "serre");
  assert.equal(momentOf(play(-0.33)), null);
  assert.equal(momentOf(play(0.9, { before: [target, boule(4, 0, -0.31)] })), null);
});

test("La frappe ne promet pas la reprise. Deux boules déplacées ne sont pas forcément sorties", () => {
  const shot = { shot: true, balls: [boule(2, 1, 1.1)] };
  assert.equal(momentOf(play(2, shot)), "frappe");
  assert.equal(momentOf(play(2, { ...shot, balls: [target], call: "casquette" })), null);
  const carreau = play(0.3, { ...shot, call: "carreau" });
  assert.equal(momentOf(carreau), "carreau");
  assert.equal(momentOf({ ...carreau, score: [12, 4] }), "place");
  assert.equal(momentOf(play(0.3, { ...shot, call: "carreau", balls: [...shot.balls, boule(4, 1, 0.1)] })), "carreau");
  assert.equal(momentOf(play(0.5, { ...shot, call: "palet" })), "palet");
  const two = { ...shot, before: [target, boule(4, 1, 0.5)], call: "carambolage" };
  assert.equal(momentOf(play(null, two)), "frappe");
  assert.equal(momentOf(play(null, { ...two, balls: [] })), "double");
});

test("Un seul verdict, même après un carreau ou la sortie du but, en 7 et en 13", () => {
  assert.equal(momentOf(over(1)), "un");
  assert.equal(momentOf(over(3)), "mene");
  assert.equal(momentOf(over(5)), "grosse");
  assert.equal(momentOf({ ...over(0), balls: [] }), "nulle");
  assert.equal(momentOf({ ...over(2), balls: [] }), "mene");
  assert.equal(momentOf(over(2, [13, 8])), "victoire");
  assert.equal(momentOf(over(2, [13, 0])), "fanny");
  assert.equal(momentOf(over(2, [7, 0], 7)), "victoire");
});

test("Deux spectateurs suivant la même mène entendent les mêmes interventions espacées", () => {
  const game = [
    play(0.2), play(0.12, { id: 4 }), play(-0.31, { id: 6 }), play(0.12, { id: 9 }),
    play(0.05, { id: 10, call: "biberon" }), play(0.05, { id: 11, call: "biberon" }),
    over(1), over(1), over(1, [13, 8]),
  ];
  const expected = ["reprise", null, "serre", null, "biberon", null, "un", "seul", "victoire"];
  assert.deepEqual(game.map(createCommentator()), expected);
  assert.deepEqual(game.map(createCommentator()), expected);
  for (const id of expected.filter(Boolean)) assert.ok(lines[id]);
});
