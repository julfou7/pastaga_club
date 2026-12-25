import test from "node:test";
import assert from "node:assert/strict";
import { automatic, autoplay, begin, lobby, start, throwBall } from "../lib/game.mjs";
import { startDefi } from "../lib/defi.mjs";
import { liveOf, liveOfPlayer, isAhead, statsOf, tally, withGame } from "../lib/stats.mjs";

const played = (play = (g) => throwBall(g, automatic(g))) => {
  const g = lobby(1, "port", 7);
  g.players = [{ name: "Ana", bot: false, kit: 1 }, { name: "Ordi", bot: true, kit: 1 }];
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
  assert.deepEqual(withGame(statsOf(), g, 1), statsOf());
  const twice = withGame(stats, g, 0, 2000);
  assert.deepEqual([twice.games, twice.boules, twice.since], [2, 2 * stats.boules, 1000]);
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
  const bad = statsOf({ games: -1, wins: "9", boules: 2.5, form: "V<b>", since: "hier" });
  assert.deepEqual(bad, statsOf());
  assert.equal(statsOf({ form: "D" + "V".repeat(10) }).form, "V".repeat(10));
  assert.ok(isAhead(statsOf({ boules: 2 }), statsOf({ boules: 1 })));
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
  const g = played();
  for (const i of [0, 1]) assert.equal(liveOfPlayer(g, i).boules, liveOf(g, i).boules);
  assert.equal(liveOfPlayer(g, 0).boules, g.deeds[0].boules);
  assert.equal(liveOfPlayer(g, 1).boules, g.botDeeds[1].boules);
  assert.equal(liveOfPlayer({ players: [{}] }, 0).boules, 0);
});
test("Les stats apportées dans un salon comptent la partie finie", () => {
  const g = lobby(1, "port", 7);
  g.players = [{ name: "Ana", bot: false, kit: 1, stats: statsOf({ games: 4, boules: 30 }) }, { name: "Ben", bot: false, kit: 1 }];
  start(g, 0);
  while (g.phase !== "won") g.phase === "end" ? begin(g) : throwBall(g, automatic(g));
  assert.equal(g.players[0].stats.games, 5);
  assert.equal(g.players[0].stats.boules, 30 + g.deeds[0].boules);
  assert.equal(g.players[1].stats, undefined);
});
