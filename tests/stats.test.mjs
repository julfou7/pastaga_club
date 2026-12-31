import test from "node:test";
import assert from "node:assert/strict";
import { automatic, autoplay, begin, lobby, start, throwBall } from "../lib/game.mjs";
import { startDefi } from "../lib/defi.mjs";
import { era, liveOf, liveOfPlayer, isAhead, isQuit, statsOf, tally, withGame, withQuit } from "../lib/stats.mjs";

const played = (play = (g) => throwBall(g, automatic(g)), bot = false) => {
  const g = lobby(1, "port", 7);
  g.players = [{ name: "Ana", bot: false, kit: 1 }, { name: "Ben", bot, kit: 1 }];
  start(g, 0);
  while (g.phase !== "won") g.phase === "end" ? begin(g) : play(g);
  return g;
};
test("Une partie finie s’ajoute aux chiffres de la personne, jamais à ceux d’un ordi", () => {
  const g = played(),
    stats = withGame(statsOf(), g, 0, 1000);
  assert.equal(stats.games, 1);
  assert.equal(stats.boules, g.deeds[0].boules);
  assert.ok(stats.shots + stats.points <= stats.boules);
  assert.ok(stats.hits <= stats.shots);
  assert.equal(stats.form, g.lead === 0 ? "V" : "D");
  assert.equal(withGame(statsOf(), g, 1).boules, g.deeds[1].boules);
  const twice = withGame(stats, g, 0, 2000);
  assert.deepEqual([twice.games, twice.boules, twice.since], [2, 2 * stats.boules, 1000]);
});
test("Une partie contre des ordis seulement ne compte pas, même quittée", () => {
  const g = played(undefined, true);
  assert.ok(g.deeds[0].boules);
  for (const i of [0, 1]) assert.deepEqual(withGame(statsOf(), g, i), statsOf());
  assert.equal(isQuit({ ...g, phase: "play" }, 0), false);
  assert.equal(isQuit({ ...played(), phase: "play" }, 0), true);
});
test("Les chiffres d’avant la remise à zéro ne valent plus rien", () => {
  const old = { games: 40, wins: 30, boules: 900, form: "VVV", since: 5 };
  assert.deepEqual(statsOf(old), statsOf());
  assert.deepEqual(statsOf({ ...old, era: era - 1 }), statsOf());
  assert.equal(statsOf({ ...old, era }).games, 40);
  // A room opened before it: the game that ends there is the first one counted.
  const g = lobby(1, "port", 7);
  g.players = ["Ana", "Ben"].map((name) => ({ name, bot: false, kit: 1, stats: old }));
  start(g, 0);
  while (g.phase !== "won") g.phase === "end" ? begin(g) : throwBall(g, automatic(g));
  assert.equal(g.players[0].stats.games, 1);
});
test("Une partie quittée, jouée par l’ordi, ou un défi ne comptent pas", () => {
  assert.deepEqual(withGame(statsOf(), played(autoplay), 0), statsOf());
  assert.deepEqual(withGame(statsOf(), { ...played(), phase: "play" }, 0), statsOf());
  assert.deepEqual(withGame(statsOf(), { ...startDefi("Ana", "port", 5), phase: "won" }, 0), statsOf());
});
test("Une Fanny est donnée d’un côté, reçue de l’autre", () => {
  const g = { phase: "won", lead: 0, score: [13, 0], deeds: [{ boules: 9, calls: {} }, { boules: 9, calls: {} }] };
  const [ana, ben] = [0, 1].map((i) => withGame(statsOf(), g, i));
  assert.deepEqual([ana.given, ana.taken, ana.wins], [1, 0, 1]);
  assert.deepEqual([ben.given, ben.taken, ben.wins], [0, 1, 0]);
  const close = withGame(statsOf(), { ...g, score: [13, 2] }, 0);
  assert.equal(close.given, 0);
});
test("Un tir est réussi quand une boule adverse est chassée, un point se mesure au but", () => {
  const jack = { id: 1, k: 3, x: 0, z: 8 },
    foe = { id: 2, k: 1, player: 1, x: 0.1, z: 8 },
    own = { ...foe, id: 3, player: 2 };
  const shoot = (before, end) => {
    const deeds = {};
    tally(deeds, { actor: 0, id: 9, aim: { style: 2 }, before }, { end });
    return deeds;
  };
  assert.deepEqual(shoot([jack, foe], [jack]), { shots: 1, hits: 1 });
  assert.deepEqual(shoot([jack, foe], [jack, { ...foe, x: 0.25 }]), { shots: 1 });
  assert.deepEqual(shoot([jack, own], [jack]), { shots: 1 });
  const point = (end) => {
    const deeds = {};
    tally(deeds, { actor: 0, id: 9, aim: { style: 0 }, before: [jack] }, { end });
    return deeds;
  };
  const near = point([jack, { id: 9, k: 1, player: 0, x: 0.5, z: 8 }]);
  assert.equal(near.points, 1);
  assert.ok(near.gap > 400 && near.gap < 500);
  assert.deepEqual(point([jack]), {}); // out of the ground
});
test("Des chiffres abîmés sont ignorés, les dix dernières parties restent", () => {
  const bad = statsOf({ era, games: -1, wins: "9", boules: 2.5, form: "V<b>", since: "hier" });
  assert.deepEqual(bad, statsOf());
  assert.equal(statsOf({ era, form: "D" + "V".repeat(10) }).form, "V".repeat(10));
  assert.ok(isAhead(statsOf({ era, boules: 2 }), statsOf({ era, boules: 1 })));
});

test("Les stats en direct additionnent un côté, ordis compris", () => {
  const g = {
    players: [{}, {}, { bot: true }, {}],
    history: [{ team: 0, n: 2 }, { team: 1, n: 3 }, { team: 0, n: 1 }],
    deeds: [{ boules: 2, calls: { carreau: 1 }, shots: 1, hits: 1, points: 1, gap: 100 }, { boules: 0, calls: {} }, { boules: 0, calls: {} }, { boules: 0, calls: {} }],
    botDeeds: [0, 0, 1, 0].map((n) => ({ boules: n, calls: {}, points: n, gap: 300 * n })),
  };
  assert.deepEqual(liveOf(g, 0), { boules: 3, shots: 1, hits: 1, points: 2, gap: 0.2, carreaux: 1, biberons: 0, best: 2 });
  assert.equal(liveOf(g, 1).gap, null);
  // A game started before the computers were counted.
  assert.equal(liveOf({ ...g, botDeeds: undefined }, 0).boules, 2);
});

test("Les chiffres d’un joueur sont les siens, et ceux de son camp la somme", () => {
  const g = played(undefined, true);
  for (const i of [0, 1]) assert.equal(liveOfPlayer(g, i).boules, liveOf(g, i).boules);
  assert.equal(liveOfPlayer(g, 0).boules, g.deeds[0].boules);
  assert.equal(liveOfPlayer(g, 1).boules, g.botDeeds[1].boules);
  assert.equal(liveOfPlayer({ players: [{}] }, 0).boules, 0);
});
test("Les stats apportées dans un salon comptent la partie finie", () => {
  const g = lobby(1, "port", 7);
  g.players = [{ name: "Ana", bot: false, kit: 1, stats: statsOf({ era, games: 4, boules: 30 }) }, { name: "Ben", bot: false, kit: 1 }];
  start(g, 0);
  while (g.phase !== "won") g.phase === "end" ? begin(g) : throwBall(g, automatic(g));
  assert.equal(g.players[0].stats.games, 5);
  assert.equal(g.players[0].stats.boules, 30 + g.deeds[0].boules);
  assert.equal(g.players[1].stats, undefined);
});

test("Quitter compte comme une défaite dès qu’un point est marqué, jamais à 0-0", () => {
  const deeds = [{ boules: 6, shots: 2, hits: 1, calls: { carreau: 1 } }, { boules: 6, calls: {} }];
  const game = (score, players = [{}, {}], phase = "play") => ({ phase, score, players, deeds });
  assert.equal(isQuit(game([0, 0]), 0), false);
  for (const score of [[2, 6], [6, 2], [0, 1]]) assert.equal(isQuit(game(score), 0), true, score.join("-"));
  assert.equal(isQuit(game([0, 1], [{}, { bot: true }], "end"), 0), true);
  // Finished, solo or not started: nothing to leave.
  for (const phase of ["won", "lobby"]) assert.equal(isQuit(game([7, 2], [{}, {}], phase), 0), false);
  assert.equal(isQuit({ ...game([0, 1]), defi: {} }, 0), false);
  assert.equal(isQuit({ ...game([0, 1]), deeds: [{ boules: 0, calls: {} }] }, 0), false);
  const after = withQuit(statsOf({ era, games: 3, wins: 2, boules: 20, form: "VVD" }), game([6, 2]), 0, 1000);
  assert.deepEqual([after.games, after.wins, after.boules, after.carreaux, after.taken, after.form], [4, 2, 26, 1, 0, "VVDD"]);
});
test("Partir quand l’adversaire n’est plus là n’est pas un abandon", () => {
  const game = (...players) => ({ phase: "play", score: [1, 3], players, deeds: players.map(() => ({ boules: 6, calls: {} })) });
  const left = { bot: true, standIn: true };
  assert.equal(isQuit(game({}, left), 0), false);
  assert.equal(isQuit(game({}, {}), 0, [false, true]), false);
  assert.equal(isQuit(game({}, {}), 0, [false, false]), true);
  // Two against two: one opponent is still there.
  assert.equal(isQuit(game({}, left, {}, {}), 0), true);
  assert.equal(isQuit(game({}, left, {}, { bot: true }), 0), false);
});
test("L’atelier compte les palets, les terrains, les poids et les exploits du Candou", () => {
  const game = (map, lead, kit = 2) => ({ phase: "won", lead, map, score: lead ? [4, 13] : [13, 4], players: [{ kit }, { kit: 1 }], deeds: [{ boules: 6, calls: { carreau: 2, biberon: 1, palet: 1 } }, { boules: 6, calls: {} }] }),
    won = withGame(withGame(statsOf(), game("nuit", 0), 0), game("candou", 0), 0),
    lost = withGame(won, game("candou", 1), 0);
  assert.deepEqual([won.palets, won.en_port, won.en_candou, won.g690, won.g710, won.exploits], [2, 1, 1, 2, 0, 3]);
  assert.deepEqual([lost.palets, lost.en_candou, lost.g690, lost.exploits], [3, 1, 2, 3]);
  // Figures kept before the workshop start from zero there, and lose nothing else.
  assert.deepEqual([statsOf({ era, wins: 9 }).wins, statsOf({ era, wins: 9 }).en_vague], [9, 0]);
});
