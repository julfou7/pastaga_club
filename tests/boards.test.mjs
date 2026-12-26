import assert from "node:assert/strict";
import test from "node:test";
import { boardNews, createReel, reelTiming } from "../lib/boards.mjs";

const deeds = (more) => ({ boules: 0, calls: {}, ...more }),
  game = (more = {}) => ({
    phase: "play", round: 2, size: 1, goal: 13, score: [4, 2], turn: 0, history: [], left: [2, 2],
    players: [{ name: "Julian" }, { name: "Fanny", bot: true }], deeds: [deeds(), deeds()], botDeeds: [], balls: [], ...more,
  });

test("the boards tell who plays, the score, then one figure at most", () => {
  assert.deepEqual(boardNews(game()).map((m) => m.kind), ["turn", "score"]);
  assert.deepEqual(boardNews(game())[1], { kind: "score", names: ["JULIAN", "FANNY"], score: [4, 2] });
  assert.equal(boardNews(game({ phase: "jack" }))[0].jack, true);
  const full = deeds({ boules: 7, points: 4, gap: 1200, shots: 3, hits: 2, calls: { carreau: 1 } });
  for (let boules = 0; boules < 6; boules++) assert.equal(boardNews(game({ deeds: [{ ...full, boules }, deeds()] })).length, 3);
  const said = (one) => boardNews(game({ deeds: [deeds(one), deeds()] }))[2];
  assert.equal(said({ boules: 1, points: 1, gap: 200 }), undefined);
  assert.equal(said({ boules: 2, points: 2, gap: 840 }).big, "42,0 cm EN MOYENNE");
  assert.equal(said({ boules: 3, shots: 3, hits: 2 }).big, "2 SUR 3");
  // A computer has its own figures.
  assert.equal(boardNews(game({ turn: 1, botDeeds: [null, deeds({ boules: 2, shots: 2, hits: 1 })] }))[2].name, "FANNY");
});

test("only the ads without a real game or once the mène is over, and no figure of a child", () => {
  for (const more of [{ tir: {} }, { defi: {} }, { cent: {} }, { phase: "end" }, { phase: "won" }]) assert.deepEqual(boardNews(game(more)), []);
  const players = [{ name: "Léo", kid: true }, { name: "Fanny" }];
  assert.equal(boardNews(game({ players, deeds: [deeds({ boules: 3, shots: 3, hits: 2 }), deeds()] })).length, 2);
});

test("ads and messages take turns, and everything holds still while someone aims", () => {
  const drawn = [],
    reel = createReel((m) => drawn.push(m)),
    list = ["who", "score"],
    { ads, message, soon, roll } = reelTiming,
    run = (seconds, more = {}) => {
      let turn;
      for (let i = 0; i < Math.round(seconds * 100); i++) turn = reel.step(0.01, { id: "a", list, alive: true, ...more });
      return turn;
    };
  assert.equal(run(soon - 0.1), 0);
  assert.equal(run(0.2 + roll), 1);
  // Aiming: the message stays, however long it takes.
  assert.equal(run(60, { alive: false }), 1);
  assert.deepEqual(drawn, ["who"]);
  assert.equal(run(message + roll + 0.1), 0);
  assert.equal(run(ads + roll + 0.1), 1);
  assert.deepEqual(drawn, ["who", "score"]);
  // The next throw: back to the ads, never the old words. A gauge finishes the movement at once.
  assert.ok(run(0.2, { id: "b" }) > 1);
  assert.equal(reel.step(0.01, { id: "b", list, alive: false, snap: true }), 0);
  // A great moment comes and stays.
  assert.equal(run(30, { id: "c", list: [], held: "BALLE DE MATCH" }), 1);
  assert.equal(drawn.at(-1), "BALLE DE MATCH");
});
