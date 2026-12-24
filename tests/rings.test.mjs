import test from "node:test";
import assert from "node:assert/strict";
import { begin, lobby, start } from "../lib/game.mjs";
import { inner, isRing, ringOf, rings } from "../lib/rings.mjs";
import { serve } from "../lib/service.mjs";
import { database } from "./helpers.mjs";

const team = (...ronds) => {
  const g = lobby(ronds.length / 2);
  g.players = ronds.map((rond, i) => ({ name: "J" + i, kit: 0, bot: rond === "ordi", ...(isRing(rond) && { rond }) }));
  return g;
};

test("Tous les ronds font 50 cm à l’intérieur, un pliant a huit segments", () => {
  assert.equal(inner, 0.25);
  for (const { fold, colors } of Object.values(rings)) assert.equal(colors.length, fold ? 8 : 1);
});

test("Sans choix ou avec un rond inconnu, chaque map garde le sien", () => {
  assert.equal(ringOf(undefined, "port"), "corail");
  assert.equal(ringOf("constructor", "finale"), "jaune");
  assert.equal(ringOf("vert", "finale"), "vert");
});

test("Le rond de la mène est celui du joueur qui lance le cochonnet", () => {
  const g = team("vert", "tricolore");
  assert.equal(start(g, 0).rond, "vert");
  g.lead = 1;
  assert.equal(begin(g).rond, "tricolore");
});

test("Un ordi qui ouvre prend le rond d’un coéquipier, sinon celui d’un autre joueur", () => {
  assert.equal(start(team("vert", "ordi", "ordi", "abeille"), 1).rond, "abeille");
  assert.equal(start(team("vert", "ordi", "ordi", "ordi"), 1).rond, "vert");
  assert.equal(start(team("ordi", "ordi"), 0).rond, undefined);
});

test("En ligne, le rond choisi arrive chez tous, un rond inconnu est ignoré", async () => {
  const db = database(),
    ana = "a".repeat(32),
    ben = "b".repeat(32);
  const call = async (token, op) =>
    (
      await serve(
        new Request("http://localhost/api/club", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token, ...op }),
        }),
        db,
      )
    ).json();
  const { code } = await call(ana, { action: "create", size: 1, name: "Ana", rond: "tricolore" });
  let s = await call(ben, { action: "join", code, name: "Ben", rond: "toString" });
  assert.deepEqual(s.game.players.map((p) => p.rond), ["tricolore", undefined]);
  s = await call(ben, { action: "kit", code, version: s.version, name: "Ben", kit: 1, rond: "vert" });
  s = await call(ana, { action: "start", code, version: s.version });
  assert.equal(s.game.rond, s.game.turn ? "vert" : "tricolore");
});
