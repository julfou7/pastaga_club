import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { begin, lobby, start } from "../lib/game.mjs";
import { coats, faceOf, facesOf, isJacket, jackets, jacketOf, tintsOf } from "../lib/jacks.mjs";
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
    for (const but of [undefined, "but-terrain", "toString"]) assert.equal(faceOf({ map, but }).key, "but-terrain-" + (maps[map].jack ?? "rouge"));
  assert.equal(faceOf({ map: "port", but: "but-fluo" }).key, "but-fluo");
});
test("Le cochonnet de la mène est celui du joueur qui le lance", () => {
  const g = game("but-fluo", "but-rose");
  assert.equal(start(g, 0).but, "but-fluo");
  g.lead = 1;
  assert.equal(begin(g).but, "but-rose");
  // Someone who keeps the usual one is not given the one of another player.
  assert.equal(faceOf(start(game("but-fluo", null), 1)).key, "but-terrain-jaune");
});
test("Un ordi prend le cochonnet d’un coéquipier, sinon celui d’un autre joueur", () => {
  assert.equal(start(game("but-fluo", "ordi", "ordi", "but-rose"), 1).but, "but-rose");
  assert.equal(start(game("but-fluo", "ordi"), 1).but, "but-fluo");
  assert.equal(start(game("ordi", "ordi"), 0).but, undefined);
});
test("Les cochonnets se gagnent en multi, et chacun a sa vignette", () => {
  const wear = (stats) => ["but-fluo", "but-rose"].map((id) => wornIn("but", id, { numbers: numbersOf({ stats }), kept: [] }, "but-terrain"));
  assert.deepEqual(wear({}), ["but-terrain", "but-terrain"]);
  assert.deepEqual(wear({ games: 59, biberons: 19 }), ["but-terrain", "but-terrain"]);
  assert.deepEqual(wear({ games: 60 }), ["but-fluo", "but-terrain"]);
  assert.deepEqual(wear({ biberons: 20 }), ["but-terrain", "but-rose"]);
  for (const { key } of Object.keys(jackets).flatMap(facesOf))
    assert.ok(existsSync(new URL(`../public/boules/${key}.webp`, import.meta.url)), key);
});
test("Un cochonnet gagné avant une condition plus dure reste gagné", () => {
  const numbers = numbersOf({ stats: { games: 10 } });
  assert.equal(wornIn("but", "but-fluo", { numbers, kept: ["but-fluo"] }, "but-terrain"), "but-fluo");
});
test("Là où sa couleur se perd dans le sol, un cochonnet prend celle du terrain", () => {
  assert.equal(faceOf({ map: "port", but: "but-tricolore" }).own, true);
  const { own, base, motif, red } = faceOf({ map: "masters", but: "but-tricolore" });
  assert.deepEqual([own, base, motif, red], [false, faceOf({ map: "masters" }).base, "tricolore", true]);
  for (const { dull = [] } of Object.values(jackets)) for (const map of dull) assert.ok(Object.hasOwn(maps, map), map);
});
test("OBTUS est jaune sur tous les terrains, ou rouge au choix", () => {
  for (const map of Object.keys(maps)) {
    const [yellow, red] = ["but-obtus", "but-obtus-rouge"].map((but) => faceOf({ map, but }));
    assert.deepEqual([yellow.base, yellow.red, red.base, red.red], [coats.jaune[0], false, coats.rouge[0], true], map);
  }
  assert.deepEqual(tintsOf("but-obtus-rouge"), ["but-obtus", "but-obtus-rouge"]);
  assert.deepEqual(tintsOf("but-fluo"), []);
  // Red is won with yellow, even with a condition of before.
  const wear = (games, kept) => wornIn("but", "but-obtus-rouge", { numbers: numbersOf({ stats: { games } }), kept }, "but-terrain");
  assert.deepEqual([wear(14, []), wear(15, []), wear(0, ["but-obtus"])], ["but-terrain", "but-obtus-rouge", "but-obtus-rouge"]);
});
test("RICARREAU ne sort pas quand un enfant joue", () => {
  const players = [{ but: "but-ricarreau" }, {}];
  assert.equal(jacketOf({ players, startTurn: 0 }), "but-ricarreau");
  assert.equal(jacketOf({ players: [players[0], { kid: true }], startTurn: 0 }), undefined);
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
