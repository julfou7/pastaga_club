import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { createCommentator, lines, momentOf } from "../lib/commentary.mjs";

const jack = { id: 1, k: 3, player: 0, x: 0, z: 8 };
const boule = (id, player, x, z = 8) => ({ id, k: 1, player, x, z });
const target = boule(2, 1, 0.3);
const play = (x, { id = 3, round = 1, actor = 0, before = [target], balls = before, call, shot = false } = {}) => ({
  phase: "play", size: 2, left: [2, 3, 3, 3],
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

test("Chaque réplique a sa prise et les deux rôles ont des textes distincts", () => {
  const files = Object.keys(lines).map((id) => id + ".mp3");
  assert.ok(files.length > 56);
  assert.equal(new Set(Object.values(lines)).size, files.length);
  for (const role of ["direct", "terrain"])
    assert.ok(files.filter((file) => file.startsWith(role + "-")).length >= 30);
  assert.deepEqual(readdirSync("public/sons/voix").sort(), files.sort());
});

test("Ouverture, point de départ, sortie et tir manqué", () => {
  assert.equal(momentOf({ last: null }), null);
  const g = play(0.2);
  g.last.k = 3;
  assert.equal(momentOf(g), null);
  const first = play(0.1, { before: [] });
  assert.equal(momentOf(first), "entame");
  assert.equal(momentOf({ ...first, left: [2, 2, 2, 3] }), null);
  assert.equal(momentOf(play(0.6)), null);
  assert.equal(momentOf(play(null, { call: "dehors" })), "dehors");
  assert.equal(momentOf(play(2, { call: "nari" })), null);
  assert.equal(momentOf(play(2, { shot: true, call: "trou" })), "trou");
});

test("Reprise seulement si le point était en face et si la nouvelle boule le prend", () => {
  assert.equal(momentOf(play(0.2)), "reprise");
  assert.equal(momentOf(play(0.2, { actor: 4 })), "reprise");
  assert.equal(momentOf(play(0.12)), "belle");
  assert.equal(momentOf(play(0.2, { call: "bec" })), "bec");
  assert.equal(momentOf(play(0.05, { call: "biberon" })), "biberon");
  assert.equal(momentOf(play(0.1, { before: [target, boule(4, 2, 0.2)] })), "rajout2");
  assert.equal(momentOf(play(0.5, { before: [target, boule(4, 2, 0.35)], balls: [boule(4, 2, 0.35)] })), null);
});

test("Une reprise pour la gagne reste provisoire dans les deux formats", () => {
  for (const goal of [7, 13]) {
    const g = { ...play(0.2), goal };
    assert.equal(momentOf({ ...g, score: [goal - 1, 0] }), "gagne");
    assert.equal(momentOf({ ...g, score: [0, goal - 1] }), "defense");
    assert.equal(momentOf({ ...g, score: [goal - 2, 0] }), "reprise");
  }
});

test("Un point serré concerne la boule jouée et la meilleure adverse, même derrière", () => {
  assert.equal(momentOf(play(-0.31)), "serre");
  assert.equal(momentOf(play(-0.29)), "serre");
  assert.equal(momentOf(play(-0.3)), "serre");
  assert.equal(momentOf(play(-0.33)), "manque");
  assert.equal(momentOf(play(0.9, { before: [target, boule(4, 0, -0.31)] })), null);
});

test("Le tir tient compte des boules chassées et du point réellement obtenu", () => {
  const shot = { shot: true, balls: [boule(2, 1, 1.1)] };
  assert.equal(momentOf(play(2, shot)), "reste");
  assert.equal(momentOf(play(0.7, shot)), "tir-reprise");
  assert.equal(momentOf(play(2, { ...shot, balls: [target], call: "casquette" })), "casquette");
  const carreau = play(0.3, { ...shot, call: "carreau" });
  assert.equal(momentOf(carreau), "carreau");
  assert.equal(momentOf({ ...carreau, score: [12, 4] }), "place");
  assert.equal(momentOf(play(0.3, { ...shot, call: "carreau", balls: [...shot.balls, boule(4, 1, 0.1)] })), "carreau");
  assert.equal(momentOf(play(0.5, { ...shot, call: "palet" })), "palet");
  const two = { ...shot, before: [target, boule(4, 1, 0.5)], call: "carambolage" };
  assert.equal(momentOf(play(null, two)), "double");
  assert.equal(momentOf(play(null, { ...two, balls: [] })), "double");
});

test("Un seul verdict, même après un carreau ou la sortie du but, en 7 et en 13", () => {
  assert.equal(momentOf(over(1)), "un");
  assert.equal(momentOf(over(3)), "trois");
  assert.equal(momentOf(over(5)), "grosse");
  assert.equal(momentOf({ ...over(0), balls: [] }), "nulle");
  assert.equal(momentOf({ ...over(2), balls: [] }), "deux");
  assert.equal(momentOf(over(2, [13, 8])), "treize");
  assert.equal(momentOf(over(2, [13, 0])), "fanny");
  assert.equal(momentOf(over(2, [7, 0], 7)), "sept");
});

test("Égalité, seuils et victoire serrée suivent la marque réelle", () => {
  assert.equal(momentOf(over(2, [4, 4])), "egalite");
  assert.equal(momentOf(over(1, [12, 8])), "douze");
  assert.equal(momentOf(over(1, [6, 4], 7)), "six");
  assert.equal(momentOf(over(1, [6, 4])), "un");
  assert.equal(momentOf(over(1, [13, 12])), "victoire");
  assert.equal(momentOf(over(4)), "quatre");
});

test("Direction du raté et déplacement du but", () => {
  const pointed = (z) => {
    const g = play(0);
    g.balls.at(-1).z = z;
    return g;
  };
  assert.equal(momentOf(pointed(7.5)), "court");
  assert.equal(momentOf(pointed(8.5)), "long");
  const g = play(0.2);
  g.balls[0] = { ...jack, z: 8.6 };
  assert.equal(momentOf(g), "bouchon");
});

test("La rotation couvre cinq reprises et les deux voix, sans plafond en fin de mène", () => {
  const game = Array.from({ length: 5 }, (_, i) => play(0.2, { id: 3 + 2 * i }));
  const spoken = game.map(createCommentator());
  assert.deepEqual(game.map(createCommentator()), spoken);
  assert.equal(new Set(spoken).size, 5);
  assert.ok(spoken.every((id) => lines[id] && id.includes("-reprise-")));
  assert.ok(spoken.some((id) => id.startsWith("terrain-")));
  assert.ok(spoken.some((id) => id.startsWith("direct-")));
});

test("Une réaction forte peut suivre une reprise. La troisième attend, le verdict reste prioritaire", () => {
  const pick = createCommentator();
  assert.ok(pick(play(0.2)));
  assert.match(pick(play(0.05, { id: 4, call: "biberon" })), /^terrain-biberon-/);
  assert.equal(pick(play(0.3, { id: 5, call: "carreau", shot: true })), null);
  const win = over(1, [13, 8]);
  win.last.id = 6;
  assert.match(pick(win), /-treize-/);
});

test("Les ratés ordinaires et les prises identiques ne se répètent pas coup sur coup", () => {
  const pick = createCommentator();
  const miss = (id) => play(null, { id, shot: true, call: "trou" });
  assert.ok(pick(miss(3)));
  assert.equal(pick(miss(4)), null);
  assert.equal(pick(miss(5)), null);
  assert.ok(pick(miss(9)));
  assert.equal(pick(miss(15)), null);
});

test("Dans le défi du jour, on ne crédite pas le joueur des points adverses", () => {
  const defi = { n: 1, most: 4 };
  assert.equal(momentOf({ ...over(2), defi }), "deux");
  assert.equal(momentOf({ ...over(0), defi }), null);
  const lost = { ...over(2, [0, 2]), result: { n: 2, team: 1 }, defi };
  assert.equal(momentOf(lost), null);
});

test("En cas de victoire serrée, le format détermine qui conclut", () => {
  assert.match(createCommentator()(over(1, [7, 6], 7)), /^terrain-victoire-/);
  assert.match(createCommentator()(over(1, [13, 12])), /^direct-victoire-/);
});

test("À douze partout, la gagne peut passer en face sans que la partie soit finie", () => {
  assert.equal(momentOf(over(1, [12, 12])), "douze-partout");
  assert.equal(momentOf(over(0, [12, 12])), "nulle");
  assert.equal(momentOf(over(1, [6, 6], 7)), "egalite");
  assert.equal(momentOf({ ...play(0.2), score: [12, 12] }), "gagne");
});

test("Le carreau de la gagne doit retourner le point et conclure la partie à la mesure", () => {
  const g = over(1, [13, 12]);
  g.balls[1] = boule(2, 1, 1.1);
  g.result.reason = "Mesure";
  assert.equal(createCommentator()(g), "direct-balle-match-1");
  assert.equal(momentOf({ ...g, score: [13, 0] }), "fanny");
  assert.equal(momentOf({ ...g, result: { ...g.result, reason: "But nul" } }), "victoire");
  assert.equal(momentOf({ ...g, last: { ...g.last, actor: 1 } }), "victoire");
  assert.equal(momentOf({ ...g, last: { ...g.last, call: "palet" } }), "victoire");
  g.last.before.push(boule(4, 2, 0.15));
  assert.equal(momentOf(g), "victoire");
});
