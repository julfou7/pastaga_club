import test from "node:test";
import assert from "node:assert/strict";
import { serve } from "../lib/service.mjs";
import { asked, isAgreed, isRefused, waitedFor } from "../lib/rematch.mjs";
import { database } from "./helpers.mjs";

const [ana, ben, eve] = ["a", "b", "e"].map((c) => c.repeat(32));
// A finished game, with the given people around the ground.
async function finished(t, size, ...others) {
  t.mock.timers.enable({ apis: ["Date"], now: 1_800_000_000_000 });
  const db = database();
  const call = async (token, op) => {
    const res = await serve(
      new Request("http://localhost/api/club", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, ...op }),
      }), db);
    return { status: res.status, ...(await res.json()) };
  };
  const { code } = await call(ana, { action: "create", size, name: "Ana" });
  for (const [token, name] of others) await call(token, { action: "join", code, name });
  const poll = (token) => call(token, { action: "poll", code });
  let s = await poll(ana);
  await call(ana, { action: "start", fill: true, code, version: s.version });
  const row = await db.prepare("SELECT data FROM rooms WHERE code=?").bind(code).first(),
    room = JSON.parse(row.data);
  Object.assign(room.game, { phase: "won", score: [7, 3], lead: 0 });
  await db.prepare("UPDATE rooms SET data=? WHERE code=?").bind(JSON.stringify(room), code).run();
  const wait = async (seconds, ...present) => {
    for (let i = 0; i < seconds; i++) {
      t.mock.timers.tick(1000);
      for (const token of present) await poll(token);
    }
  };
  return { call: (token, action) => call(token, { action, code }), poll, wait };
}
test("La revanche part quand les deux ont dit oui, le capitaine n'a pas le dernier mot", async (t) => {
  const { call, poll } = await finished(t, 1, [ben, "Ben"]);
  let s = await call(ben, "again");
  assert.equal(s.game.phase, "won");
  s = await poll(ana);
  assert.equal(s.game.answers[1 - s.me], true);
  assert.equal(s.game.answers[s.me], null);
  s = await call(ana, "again");
  assert.deepEqual([s.game.phase, s.game.score, s.game.answers], ["jack", [0, 0], undefined]);
});
test("Un refus en tête-à-tête se voit, avec le prénom, et la partie ne repart pas contre un ordi", async (t) => {
  const { call, poll } = await finished(t, 1, [ben, "Ben"]);
  await call(ana, "again");
  await call(ben, "leave");
  const { game } = await poll(ana),
    seat = game.answers.indexOf(false);
  assert.equal(game.players[seat].name, "Ben");
  assert.equal(game.phase, "won");
  assert.ok(isRefused(game));
  assert.equal((await call(ana, "again")).game.phase, "won");
});
test("À trois, celui qui dit non laisse les autres rejouer, l'ordi à sa place", async (t) => {
  const { call } = await finished(t, 2, [ben, "Ben"], [eve, "Eve"]);
  await call(ana, "again");
  await call(eve, "leave");
  const { game } = await call(ben, "again");
  assert.equal(game.phase, "jack");
  assert.ok(!game.players.some((p) => p.name === "Eve"));
  assert.equal(game.players.filter((p) => p.bot).length, 2);
});
test("Le dernier attendu dit non : la partie repart aussitôt", async (t) => {
  const { call, poll } = await finished(t, 2, [ben, "Ben"], [eve, "Eve"]);
  await call(ana, "again");
  await call(ben, "again");
  await call(eve, "leave");
  assert.equal((await poll(ana)).game.phase, "jack");
});
test("Un joueur déconnecté ne bloque pas deux joueurs d'accord, mais un seul l'attend", async (t) => {
  const three = await finished(t, 2, [ben, "Ben"], [eve, "Eve"]);
  await three.call(ana, "again");
  await three.call(ben, "again");
  await three.wait(20, ana, ben);
  assert.equal((await three.poll(ana)).game.phase, "won");
  await three.wait(10, ana, ben);
  assert.equal((await three.poll(ana)).game.phase, "jack");
  t.mock.timers.reset();
  const two = await finished(t, 1, [ben, "Ben"]);
  await two.call(ana, "again");
  await two.wait(40, ana);
  assert.equal((await two.poll(ana)).game.phase, "won");
  await two.call(ben, "again");
  assert.equal((await two.poll(ana)).game.phase, "jack");
});
test("Seul avec des ordis, la revanche part tout de suite", async (t) => {
  const { call } = await finished(t, 2);
  assert.equal((await call(ana, "again")).game.phase, "jack");
});
test("À la revanche sur le même terrain, rien ne se joue pendant le tirage", async (t) => {
  const { call, poll, wait } = await finished(t, 1, [ben, "Ben"]);
  await call(ana, "again");
  await call(ben, "again");
  await wait(3, ana, ben);
  const first = await poll(ana),
    thrower = first.me === first.game.turn ? ana : ben,
    s = await call(thrower, "here");
  assert.equal(s.timeLeft, 60_000, "Le temps part quand le joueur voit le terrain");
  assert.equal((await poll(ana)).game.startTurn, (await poll(ben)).game.startTurn);
});
test("À la revanche, un jeu resté ouvert qui n’annonce pas le terrain ne bloque pas l’ordi", async (t) => {
  const { call, poll, wait } = await finished(t, 1);
  t.mock.method(Math, "random", () => 0.9); // the computer wins the draw
  await call(ana, "again");
  t.mock.restoreAll();
  await wait(5, ana);
  assert.equal((await poll(ana)).game.tracing, true, "L’ordi attend la fin du tirage");
  await wait(3, ana);
  assert.equal((await poll(ana)).game.tracing, false);
});
test("Une partie finie avant cette version n'a pas encore de réponse", () => {
  const g = { phase: "won", players: [{ name: "Ana" }, { name: "Ben" }] };
  assert.deepEqual([asked(g), waitedFor(g), isRefused(g), isAgreed(g)], [[0, 1], [0, 1], false, false]);
});
