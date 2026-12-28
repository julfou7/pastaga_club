import test from "node:test";
import assert from "node:assert/strict";
import { serveFriends } from "../lib/friends.mjs";
import { digest } from "../lib/google.mjs";
import { serve, ttl } from "../lib/service.mjs";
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
