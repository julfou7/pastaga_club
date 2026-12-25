import test from "node:test";
import assert from "node:assert/strict";
import { serveFriends } from "../lib/friends.mjs";
import { serve } from "../lib/service.mjs";
import { database } from "./helpers.mjs";

const people = { Ana: "a", Ben: "b", Eve: "e", Zoé: "d" };
const seatOf = (name) => people[name].repeat(32),
  secretOf = (name) => people[name].repeat(64);
const post = (token, op) =>
  new Request("http://localhost/api", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, ...op }),
  });
async function club(t, named = Object.keys(people)) {
  t.mock.timers.enable({ apis: ["Date"], now: 1_800_000_000_000 });
  const db = database();
  const friends = async (name, action, op) =>
    (await serveFriends(post(secretOf(name), { action, ...op }), db, {})).json();
  for (const name of named) await friends(name, "create", { name });
  // A started game. The first of `names` is the captain, then Bleus and Oranges alternate.
  const table = async (size, ...names) => {
    const call = async (name, op) => (await serve(post(seatOf(name), { code, ...op }), db)).json();
    let code;
    ({ code } = await call(names[0], { action: "create", size, name: names[0], friend: secretOf(names[0]) }));
    for (const name of names.slice(1)) await call(name, { action: "join", name, friend: secretOf(name) });
    const poll = (name) => call(name, { action: "poll" });
    const lobby = await poll(names[0]);
    await call(names[0], { action: "start", fill: true, version: lobby.version });
    const edit = async (change) => {
      const row = await db.prepare("SELECT data FROM rooms WHERE code=?").bind(code).first(),
        room = JSON.parse(row.data);
      change(room.game, room);
      await db.prepare("UPDATE rooms SET data=? WHERE code=?").bind(JSON.stringify(room), code).run();
    };
    const threw = (g) => (g.deeds = g.players.map(() => ({ boules: 2, calls: {} })));
    // The side of `name` needs one point, and takes it with the last boule.
    const win = async (name) => {
      let seat;
      await edit((g, room) => {
        threw(g);
        seat = room.tokens.indexOf(seatOf(name));
        Object.assign(g, {
          phase: "play", turn: seat, call: false, lead: seat % 2, score: seat % 2 ? [3, 12] : [12, 3], goal: 13,
          left: g.players.map((_, i) => +(i === seat)),
          balls: [{ id: 0, k: 3, x: 0, z: 8, player: -1 }, { id: 1, k: 1, x: 0.1, z: 8, player: seat }],
        });
        room.ready = 0;
        room.deadline = Date.now() + 60000;
      });
      const { version } = await poll(name);
      return call(name, { action: "throw", version, aim: { x: 0, z: 4, style: 0, error: 0 } });
    };
    const rival = async (name, other) => {
      const s = await poll(name);
      const row = await db.prepare("SELECT data FROM rooms WHERE code=?").bind(code).first();
      return s.rivals?.[JSON.parse(row.data).tokens.indexOf(seatOf(other))] ?? null;
    };
    return { call, poll, edit, threw, win, rival, lobby };
  };
  return { db, friends, table };
}
const record = (duel, against = [0, 0], together = [0, 0]) => ({ duel, against, together });

test("Le tête-à-tête se compte des deux côtés, et la revanche s'ajoute", async (t) => {
  const { table } = await club(t);
  const one = await table(1, "Ana", "Ben");
  assert.deepEqual(one.lobby.rivals[1 - one.lobby.me], record([0, 0]));
  const end = await one.win("Ana");
  assert.equal(end.game.phase, "won");
  assert.deepEqual(await one.rival("Ana", "Ben"), record([1, 0]));
  assert.deepEqual(await one.rival("Ben", "Ana"), record([0, 1]));
  await one.call("Ana", { action: "again" });
  await one.call("Ben", { action: "again" });
  await one.win("Ben");
  assert.deepEqual(await one.rival("Ana", "Ben"), record([1, 1]));
  // Another room, already in its lobby.
  const two = await table(1, "Ben", "Ana");
  assert.deepEqual(two.lobby.rivals[1 - two.lobby.me], record([1, 1]));
});

test("En équipe, jouer ensemble ne compte jamais comme jouer contre", async (t) => {
  const { table } = await club(t);
  const four = await table(2, "Ana", "Ben", "Eve", "Zoé");
  await four.win("Ana");
  assert.deepEqual(await four.rival("Ana", "Eve"), record([0, 0], [0, 0], [1, 0]));
  assert.deepEqual(await four.rival("Ana", "Ben"), record([0, 0], [1, 0]));
  assert.deepEqual(await four.rival("Ben", "Zoé"), record([0, 0], [0, 0], [0, 1]));
  assert.deepEqual(await four.rival("Zoé", "Eve"), record([0, 0], [0, 1]));
});

test("Quitter après un point est une défaite, une seule fois, et rien avec le partenaire", async (t) => {
  const { table } = await club(t);
  const early = await table(1, "Ana", "Ben");
  await early.edit((g) => early.threw(g));
  await early.call("Ben", { action: "leave" });
  const one = await table(1, "Ana", "Ben");
  assert.deepEqual(one.lobby.rivals[1 - one.lobby.me], record([0, 0]), "à 0-0, rien ne compte");
  await one.edit((g) => { one.threw(g); g.score = [1, 0]; });
  await one.call("Ben", { action: "leave" });
  await one.win("Ana"); // against the computer in the place of Ben
  const four = await table(2, "Ana", "Ben", "Eve", "Zoé");
  assert.deepEqual(four.lobby.rivals.filter((r) => r?.duel[0]), [record([1, 0])]);
  await four.edit((g) => { four.threw(g); g.score = [1, 0]; });
  await four.call("Ben", { action: "leave" });
  await four.win("Zoé");
  assert.deepEqual(await four.rival("Zoé", "Ana"), record([0, 0], [1, 0]));
  assert.deepEqual(await four.rival("Ana", "Eve"), record([0, 0], [0, 0], [0, 1]));
  const again = await table(2, "Ana", "Ben", "Eve", "Zoé");
  assert.deepEqual(await again.rival("Ana", "Ben"), record([1, 0], [1, 0]));
  assert.deepEqual(await again.rival("Ben", "Zoé"), record([0, 0]));
});

test("Sans pseudo, ou sans boule jouée par la personne, rien n'est compté", async (t) => {
  const { db, table } = await club(t, ["Ana", "Ben"]);
  const one = await table(1, "Ana", "Eve");
  await one.win("Ana");
  assert.equal(await one.rival("Ana", "Eve"), null);
  const two = await table(1, "Ana", "Ben");
  await two.edit((g) => { g.score = [1, 0]; g.deeds[1] = { boules: 0, calls: {} }; g.deeds[0] = { boules: 3, calls: {} }; });
  await two.call("Ana", { action: "leave" });
  assert.equal((await db.prepare("SELECT COUNT(*) AS n FROM results WHERE player > ?").bind(0).first()).n, 0);
});

test("Le salon ne montre ni le code des pseudos, ni le bilan des autres", async (t) => {
  const { table } = await club(t);
  const four = await table(2, "Ana", "Ben", "Eve", "Zoé");
  const seen = await four.poll("Ana");
  assert.equal(seen.rivals.length, 4);
  assert.ok(seen.rivals.every((r) => r === null || !Array.isArray(r)));
  assert.ok(!/people|"rivals":\[\[/.test(JSON.stringify(seen)));
});

test("Les amis voient leur bilan, qui disparaît avec le pseudo", async (t) => {
  const { db, friends, table } = await club(t);
  await friends("Ana", "add", { name: "Ben" });
  await friends("Ben", "accept", { name: "Ana" });
  await (await table(1, "Ana", "Ben")).win("Ben");
  assert.deepEqual((await friends("Ana", "list")).friends[0].rival, record([0, 1]));
  assert.deepEqual((await friends("Ben", "list")).friends[0].rival, record([1, 0]));
  await friends("Ben", "delete");
  assert.equal((await db.prepare("SELECT COUNT(*) AS n FROM results WHERE player > ?").bind(0).first()).n, 1);
});
