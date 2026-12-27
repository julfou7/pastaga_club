import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { begin, lobby, start } from "../lib/game.mjs";
import { isJacket, jackets, paintOf } from "../lib/jacks.mjs";
import { maps } from "../lib/maps.mjs";
import { serve } from "../lib/service.mjs";
import { inSlot, numbersOf, skins, wornIn } from "../lib/skins.mjs";
import { database } from "./helpers.mjs";

const game = (...buts) => {
  const g = lobby(buts.length / 2, "port");
  g.players = buts.map((but, i) => ({ name: "J" + i, kit: 0, bot: but === "ordi", ...(isJacket(but) && { but }) }));
  return g;
};

test("Sans choix, le cochonnet garde la couleur du terrain", () => {
  for (const map of Object.keys(maps))
    for (const but of [undefined, "but-terrain", "toString"]) assert.equal(paintOf({ map, but }), maps[map].jack ?? "rouge");
  assert.equal(paintOf({ map: "port", but: "but-fluo" }), "fluo");
});
test("Le cochonnet de la mène est celui du joueur qui le lance", () => {
  const g = game("but-fluo", "but-rose");
  assert.equal(start(g, 0).but, "but-fluo");
  g.lead = 1;
  assert.equal(begin(g).but, "but-rose");
  // Someone who keeps the usual one is not given the one of another player.
  assert.equal(paintOf(start(game("but-fluo", null), 1)), "jaune");
});
test("Un ordi prend le cochonnet d’un coéquipier, sinon celui d’un autre joueur", () => {
  assert.equal(start(game("but-fluo", "ordi", "ordi", "but-rose"), 1).but, "but-rose");
  assert.equal(start(game("but-fluo", "ordi"), 1).but, "but-fluo");
  assert.equal(start(game("ordi", "ordi"), 0).but, undefined);
});
test("Les cochonnets se gagnent en multi, et chacun a sa vignette", () => {
  const wear = (stats) => ["but-fluo", "but-rose"].map((id) => wornIn("but", id, { numbers: numbersOf({ stats }), kept: [] }, "but-terrain"));
  assert.deepEqual(wear({}), ["but-terrain", "but-terrain"]);
  assert.deepEqual(wear({ games: 10 }), ["but-fluo", "but-terrain"]);
  assert.deepEqual(wear({ biberons: 15 }), ["but-terrain", "but-rose"]);
  for (const paint of ["rouge", "jaune", ...Object.values(jackets).flatMap((j) => j.paint ?? [])])
    assert.ok(existsSync(new URL(`../public/boules/but-${paint}.webp`, import.meta.url)), paint);
});
test("Les sacoches restent cachées tant que leur 3D manque", () => {
  assert.equal(inSlot("sac").length, 0);
  assert.equal(inSlot("sac", true).length, 5);
  assert.equal(skins["sac-chaussette"].how, undefined);
});
test("En ligne, tout le monde voit le cochonnet choisi, un inconnu est ignoré", async () => {
  const db = database(),
    [ana, ben] = ["a", "b"].map((c) => c.repeat(32));
  const call = async (token, op) =>
    (await serve(new Request("http://localhost/api/club", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, ...op }) }), db)).json();
  const { code } = await call(ana, { action: "create", size: 1, name: "Ana", level: 1, but: "but-rose" });
  let s = await call(ben, { action: "join", code, name: "Ben", level: 1, but: "toString" });
  assert.deepEqual(s.game.players.map((p) => p.but), ["but-rose", undefined]);
  s = await call(ana, { action: "start", code, version: s.version });
  assert.equal(s.game.but, s.game.turn ? undefined : "but-rose");
});
