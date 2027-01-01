import test from "node:test";
import assert from "node:assert/strict";
import { database } from "./helpers.mjs";
import { serve } from "../lib/service.mjs";
import { begin, bot, bots, lobby, skillOf, start } from "../lib/game.mjs";
import { tuning } from "../lib/physics.mjs";
import { castMulti, gearOf, legends, equipCast } from "../lib/multi-cast.mjs";
import { players } from "../lib/joueurs.mjs";
import { drawCup, rivalOf, seatRivals } from "../lib/tournoi.mjs";
import { cupLooks } from "../lib/cup-looks.mjs";
import { dressOf } from "../lib/people.mjs";
import { bagSpots } from "../lib/bag-spots.mjs";
import { isBag } from "../lib/bags.mjs";
import { isRing } from "../lib/rings.mjs";
import { isSeries, seriesFor, freeSeries } from "../lib/collection.mjs";
import { jackets } from "../lib/jacks.mjs";
import { kitOf } from "../lib/intro.mjs";

test("Les cinquante peuvent jouer en Multi avec leur équipement et leurs gestes, dans les deux camps", () => {
  const seen = [new Set(), new Set()], kits = new Set();
  for (const name of Object.keys(players)) {
    const gear = gearOf(name);
    kits.add(JSON.stringify(gear));
    assert.ok(isBag(gear.sac) && isSeries(gear.boules) && isRing(gear.rond) && jackets[gear.but] && !jackets[gear.but].grown, name);
  }
  assert.equal(kits.size, 50);
  for (let n = 1; n <= 200; n++) {
    const g = { id: n.toString(36), players: bots.map((_, i) => bot(i)) };
    const copy = structuredClone(g);
    castMulti(g, bots);
    castMulti(copy, bots);
    assert.deepEqual(g, copy);
    g.players.forEach((p, i) => {
      seen[i % 2].add(p.name);
      if (p.kit !== 1) assert.equal(players[p.name].role, p.kit);
      assert.equal(dressOf(g, i).look, cupLooks[p.name]);
    });
  }
  assert.deepEqual(seen.map((s) => s.size), [50, 50]);
});

const host = "a".repeat(32), guest = "b".repeat(32);
async function room(size, level, child = false) {
  const db = database();
  let code;
  async function call(token, action, op = {}) {
    const res = await serve(new Request("http://localhost/api/club", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, code, action, ...op }),
    }), db);
    const reply = await res.json();
    assert.equal(res.status, 200, reply.error);
    return reply;
  }
  const made = await call(host, "create", { name: "Fanny", size, level: 7, boules: "bronze", but: "but-ricarreau", rond: "corail" });
  code = made.code;
  const before = size > 1 ? await call(guest, "join", { name: "Ana", kid: child, level: 1, boules: "plage" }) : made;
  const { game } = await call(host, "start", { fill: true, level, version: before.version });
  return { game, call, db, code };
}
test("Le serveur équipe les places libres selon leur rôle, sans changer les niveaux ni les humains", async () => {
  for (const size of [1, 2, 3]) for (const level of ["apero", "club", "national"]) {
    const { game: g, call } = await room(size, level);
    assert.equal(g.players[0].boules, "bronze");
    assert.equal(new Set(g.players.map((p) => p.name)).size, size * 2);
    assert.deepEqual((await call(size > 1 ? guest : host, "poll")).game.players, g.players);
    assert.equal(bagSpots(g).length, size * 2);
    const worn = [];
    g.players.forEach((p, i) => {
      if (p.bot) {
        assert.equal(p.cast, true);
        assert.equal(skillOf(g, i), tuning.bots[level]);
        assert.equal(kitOf(g, i).bag, gearOf(p.name).sac);
        assert.ok(isSeries(p.boules));
        assert.equal(freeSeries(p.boules, worn), p.boules);
      } else assert.equal(p.cast, undefined);
      worn.push(seriesFor(g, i, p.kit));
    });
    for (const lead of [0, 1]) {
      g.lead = lead;
      begin(g);
      const opener = g.players[g.startTurn];
      assert.deepEqual([g.but, g.rond], [opener.but, opener.rond]);
    }
  }
});
test("Le remplaçant garde les boules et la revanche renouvelle uniquement les ordis de départ", async () => {
  const { game, call, db, code } = await room(3, "national");
  await call(guest, "leave");
  const after = (await call(host, "poll")).game;
  assert.ok(after.players[1].standIn && !after.players[1].cast);
  assert.equal(after.players[1].boules, game.players[1].boules);
  assert.equal(skillOf(after, 1), tuning.bots.club);
  assert.deepEqual(after.players.slice(2), game.players.slice(2));
  const row = await db.prepare("SELECT data FROM rooms WHERE code=?").bind(code).first();
  const saved = JSON.parse(row.data);
  Object.assign(saved.game, { phase: "won", score: [13, 0], lead: 0 });
  await db.prepare("UPDATE rooms SET data=? WHERE code=?").bind(JSON.stringify(saved), code).run();
  const next = (await call(host, "again")).game;
  assert.equal(next.phase, "jack");
  assert.equal(next.players[1].standIn, true);
  for (const p of next.players.slice(2)) assert.ok(!game.players.some((old) => old.name === p.name));
});
test("Un enfant, un ancien salon ou une partie hors ligne gardent les ordis habituels", async () => {
  const { game } = await room(2, "club", true);
  assert.ok(!game.players.some((p) => p.cast));
  assert.notEqual(game.but, "but-ricarreau");
  const old = lobby(2, "port");
  old.players = bots.slice(0, 4).map((_, i) => bot(i));
  start(old);
  assert.deepEqual(old.players.map((p) => p.name), bots.slice(0, 4));
  assert.equal(bagSpots(old).length, 0);
});

test("Six légendes quatre étoiles, six finitions lisibles et leurs pièces Shiltonton", () => {
  const worn = [];
  assert.equal(legends.length, 6);
  assert.equal(new Set(legends.map((name) => gearOf(name).sac)).size, 6);
  for (const name of legends) {
    assert.equal(players[name].stars, 4);
    const { boules, sac } = gearOf(name);
    assert.equal(freeSeries(boules, worn), boules);
    worn.push(boules);
    assert.ok(["sac-carbone", "sac-club", "sac-cognac", "sac-elderape", "sac-obtus", "sac-ebene"].includes(sac));
    assert.ok(Object.values(cupLooks[name].tenue).some((id) => id.startsWith("shiltonton-")), name);
  }
});

test("En tournoi, le même matériel accompagne les adversaires sans toucher au tirage ni aux humains", () => {
  const g = lobby(2, "hasard");
  g.cup = drawCup();
  const rivals = ["Fanny", "Nine"];
  g.cup.teams[rivalOf(g.cup)] = rivals;
  g.players = [{ name: "Nine", kit: 0, boules: "plage" }, null, { name: "Ben", kit: 2, boules: "inox" }, null];
  seatRivals(g);
  start(g, 1);
  assert.equal(g.players[0].cast, undefined);
  for (const i of [1, 3]) {
    const p = g.players[i];
    assert.equal(p.name, rivals[(i - 1) / 2]);
    assert.equal(dressOf(g, i).look, cupLooks[p.name]);
    for (const [key, value] of Object.entries(gearOf(p.name))) assert.equal(p[key], value);
  }
  assert.deepEqual([g.but, g.rond], [g.players[1].but, g.players[1].rond]);
  assert.equal(bagSpots(g).length, 4);
});

test("Le matériel humain prime, puis les signatures, puis les teintes de secours", () => {
  const g = { players: [
    { kit: 0, boules: "bronze" }, { bot: true, name: "Titin" },
    { bot: true, name: "Nine" }, { bot: true, name: "Fanny" },
  ] };
  equipCast(g);
  assert.deepEqual(g.players.map((p) => p.boules), ["bronze", "pape", "lave", "damas"]);
  assert.equal(g.players[3].sac, gearOf("Fanny").sac);
});
