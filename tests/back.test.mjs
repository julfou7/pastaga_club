import test from "node:test";
import assert from "node:assert/strict";
import { serveFriends } from "../lib/friends.mjs";
import { digest } from "../lib/google.mjs";
import { serve, ttl } from "../lib/service.mjs";
import { assignRoles, autoplay, bot, isLive, lobby, perform } from "../lib/game.mjs";
import { isKept, momentOf, offersOf, soloLife, worthAsking } from "../lib/solos.mjs";
import { database } from "./helpers.mjs";

const computer = "a".repeat(64), phone = "b".repeat(64), ben = "c".repeat(64);
const anaSeat = "a".repeat(32), benSeat = "c".repeat(32);
const post = (body) =>
  new Request("http://localhost/api", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

// Ana, on a computer and a phone with the same account, and Ben. Ana opens a room.
async function club(t) {
  t.mock.timers.enable({ apis: ["Date"], now: 1_800_000_000_000 });
  const db = database();
  const friends = async (token, action, op) => (await serveFriends(post({ token, action, ...op }), db, {})).json();
  await friends(computer, "create", { name: "Ana" });
  await friends(ben, "create", { name: "Ben" });
  const { player } = await db.prepare("SELECT player FROM devices WHERE secret=?").bind(await digest(computer)).first();
  await db.prepare("INSERT INTO devices (secret,player,seen) VALUES (?,?,?)").bind(await digest(phone), player, Date.now()).run();
  let code;
  const play = async (token, op) => (await serve(post({ token, code, ...op }), db)).json();
  ({ code } = await play(anaSeat, { action: "create", size: 1, map: "port", name: "Ana", friend: computer }));
  const found = async (device) => (await friends(device, "list")).partie;
  const start = async () => {
    const { version } = await play(benSeat, { action: "join", name: "Ben", friend: ben });
    return play(anaSeat, { action: "start", version });
  };
  const edit = async (change) => {
    const row = await db.prepare("SELECT data FROM rooms WHERE code=?").bind(code).first(), room = JSON.parse(row.data);
    change(room.game, room);
    await db.prepare("UPDATE rooms SET data=? WHERE code=?").bind(JSON.stringify(room), code).run();
  };
  return { db, code, play, found, start, edit, friends };
}

test("Une partie commencée sur l’ordinateur se reprend sur le téléphone, à la même place", async (t) => {
  const { code, play, found, start, edit } = await club(t);
  await start();
  await edit((g, room) => { g.score = room.tokens.indexOf(anaSeat) ? [5, 7] : [7, 5]; });
  const mine = await found(phone);
  assert.deepEqual([mine.code, mine.waiting], [code, false]);
  assert.match(mine.game, /^Tête-à-tête · .+ · 7\u00a0à\u00a05$/);
  assert.match((await found(ben)).game, /5\u00a0à\u00a07$/);
  const [there, here] = [await play(anaSeat, { action: "poll" }), await play(mine.seat, { action: "poll" })];
  assert.equal(here.me, there.me);
  assert.equal(here.game.players[here.me].name, "Ana");
  // The computer is still in: it never lost the seat.
  assert.equal(there.error, undefined);
});

test("Un salon qui attend se reprend aussi, sans prendre une deuxième place", async (t) => {
  const { play, found } = await club(t);
  const mine = await found(phone);
  assert.equal(mine.waiting, true);
  const { game } = await play(mine.seat, { action: "poll" });
  assert.equal(game.players.filter(Boolean).length, 1);
});

test("Chacun ne reçoit que sa propre place", async (t) => {
  const { found, start, db } = await club(t);
  assert.equal(await found(ben), null);
  await start();
  assert.equal((await found(ben)).seat, benSeat);
  // Signed out, the phone no longer reaches it.
  await db.prepare("DELETE FROM devices WHERE secret=?").bind(await digest(phone)).run();
  assert.equal(await found(phone), undefined);
});

test("Une partie quittée, finie ou trop ancienne n’est plus proposée", async (t) => {
  const one = await club(t);
  await one.start();
  await one.edit((g) => { g.phase = "won"; });
  assert.equal(await one.found(phone), null);
  await one.edit((g) => { g.phase = "play"; });
  assert.ok(await one.found(phone));
  await one.play(anaSeat, { action: "leave" });
  assert.equal(await one.found(phone), null);
  assert.ok(await one.found(ben));
  t.mock.timers.tick(ttl + 1);
  assert.equal(await one.found(ben), null);
});

const solo = (id = "abc123", more) => ({ id, phase: "play", size: 3, map: "port", score: [5, 3], round: 2, seq: 7, turn: 0, players: [{ name: "Ana" }, { bot: true }], ...more });
async function account(t) {
  const c = await club(t);
  await c.db.prepare("UPDATE players SET google='g1' WHERE name='Ana'").bind().run();
  const keep = (device, version, game = solo()) => c.friends(device, "solo", { id: game.id, version, game });
  return { ...c, keep };
}

test("Une partie contre les ordis se retrouve sur l’autre appareil, où elle en était", async (t) => {
  const { friends, keep } = await account(t);
  assert.deepEqual(await keep(computer, 4), { saved: true });
  const { solos, partie } = await friends(phone, "list");
  assert.ok(partie, "la partie en ligne reste proposée à côté");
  assert.match(solos[0].game, /^Solo · Triplette · .+ · 5\u00a0à\u00a03$/);
  assert.equal(solos[0].data, undefined);
  assert.deepEqual(await friends(phone, "open", { id: "abc123" }), { version: 4, game: solo() });
  // The phone goes on. The computer, left open, does not put it back.
  await keep(phone, 6, solo("abc123", { seq: 9 }));
  assert.deepEqual(await keep(computer, 6), { version: 6 });
  assert.equal((await friends(computer, "open", { id: "abc123" })).game.seq, 9);
});

test("Deux parties différentes sont gardées toutes les deux, la plus récente en premier", async (t) => {
  const { friends, keep } = await account(t);
  await keep(computer, 4);
  t.mock.timers.tick(1000);
  await keep(phone, 2, solo("def456"));
  assert.deepEqual((await friends(phone, "list")).solos.map((s) => s.id), ["def456", "abc123"]);
  const offers = offersOf(await friends(phone, "list"), ["def456"]);
  assert.equal(offers.length, 2);
  assert.ok(offers[0].code, "d’abord la partie en ligne");
  assert.equal(offers[1].id, "abc123");
});

test("Une partie finie ne revient plus, et l’autre appareil le sait", async (t) => {
  const { friends, keep } = await account(t);
  await keep(computer, 4);
  await friends(phone, "solo", { id: "abc123", game: null });
  const { solos, ended } = await friends(computer, "list");
  assert.deepEqual([solos, ended], [[], ["abc123"]]);
  assert.deepEqual(await keep(computer, 9), { over: true });
  t.mock.timers.tick(soloLife + 1);
  assert.deepEqual((await friends(computer, "list")).ended, []);
});

test("Rien n’est gardé sans compte Google, pour un enfant, ni pour une épreuve", async (t) => {
  const { friends, keep, db } = await account(t);
  assert.ok((await keep(ben, 1)).error);
  for (const more of [{ kid: true }, { tir: {} }, { drill: {} }, { phase: "won" }, { name: "x".repeat(20000) }])
    assert.ok((await keep(computer, 1, solo("abc123", more))).error, JSON.stringify(more).slice(0, 30));
  await keep(computer, 1);
  assert.deepEqual(await friends(ben, "open", { id: "abc123" }).then((r) => r.game), undefined);
  await friends(computer, "delete");
  assert.equal(await db.prepare("SELECT 1 FROM solos").bind().first(), null);
});

test("Un enregistrement par boule jouée au plus", () => {
  for (const size of [1, 2, 3]) {
    const g = lobby(size, "port", 13);
    g.players = g.players.map((_, i) => (i ? bot(i) : { name: "Ana", bot: false, kit: 0 }));
    assignRoles(g, 0, true);
    perform(g, { action: "start" }, 0);
    let balls = 0, most = 0;
    const saves = new Set();
    for (let i = 0; i < 400 && g.phase !== "won"; i++) {
      if (isKept(g) && momentOf(g)) saves.add(momentOf(g));
      most = Math.max(most, JSON.stringify(g).length);
      if (isLive(g)) { autoplay(g); balls++; } else perform(g, { action: "next" }, 0);
    }
    assert.ok(saves.size <= balls, `${size} : ${saves.size} enregistrements, ${balls} lancers`);
    assert.ok(most < 12000, `${most} octets`);
  }
});

test("L’appareil qui rouvre sa partie ne demande que si l’autre est plus récente ou attend du monde", () => {
  const at = 1_000_000;
  assert.equal(worthAsking([{ id: "a", at }], { local: true, played: at + 1 }), false);
  assert.equal(worthAsking([{ id: "a", at }], { local: true, played: at - 120000 }), true);
  assert.equal(worthAsking([{ code: "ABCDEF" }], { local: true, played: at }), true);
  assert.equal(worthAsking([], { local: true, played: 0 }), false);
});
