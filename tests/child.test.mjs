import test from "node:test";
import assert from "node:assert/strict";
import { badChoice } from "../lib/choice.mjs";
import { lobby, start, startAim, throwBall, turnTime, perform, bot } from "../lib/game.mjs";
import { listing } from "../lib/hall.mjs";
import { Salon } from "../lib/salon.mjs";
import { serve } from "../lib/service.mjs";
import { isQuit, statsOf, withGame } from "../lib/stats.mjs";
import { database } from "./helpers.mjs";

globalThis.WebSocketRequestResponsePair ??= class {};
const ana = "a".repeat(32), kid = "b".repeat(32), cleo = "c".repeat(32);

// Ana opens a usual room, and a child comes in.
async function room(t, op = { size: 1 }) {
  t.mock.timers.enable({ apis: ["Date"], now: 1_800_000_000_000 });
  const db = database();
  const call = async (token, op) => {
    const res = await serve(
      new Request("http://localhost/api/club", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, code, ...op }),
      }),
      db,
    );
    return { status: res.status, ...(await res.json()) };
  };
  let code;
  ({ code } = await call(ana, { action: "create", name: "Ana", map: "port", ...op }));
  const joined = await call(kid, { action: "join", kid: true, name: "Léo", level: 5, stats: {}, friend: "f".repeat(64) });
  const stored = async () => JSON.parse((await db.prepare("SELECT data FROM rooms WHERE code = ?").bind(code).first()).data);
  const go = async (token, op) => call(token, { ...op, version: (await call(token, { action: "poll" })).version });
  return { db, call, go, code, joined, stored };
}

test("a child joins a usual game without a network, a name nor figures", async (t) => {
  const { joined, stored } = await room(t);
  assert.equal(joined.status, 200);
  const p = joined.game.players[joined.me];
  assert.equal(p.kid, true);
  assert.equal(p.name, "L’enfant");
  assert.equal(joined.game.kid, undefined, "the game stays a usual one");
  assert.doesNotMatch(JSON.stringify(await stored()), /Léo/);
  assert.equal((await stored()).people, undefined);
});

test("only the child is helped, and never held by the short time", async (t) => {
  const { go, joined } = await room(t, { size: 1, chrono: 20, goal: 7 });
  const g = (await go(ana, { action: "start" })).game;
  assert.equal(g.goal, 7);
  for (let i = 0; i < 2; i++) {
    const child = i === joined.me,
      at = { ...g, phase: "play", turn: i, balls: [{ x: 0, z: 8, k: 3, id: 0 }] };
    assert.equal(!!startAim(at).idle, !child);
    assert.equal(turnTime(at), child ? 60 : 20);
  }
});

test("the child who opens does not choose the circle, and places the jack", () => {
  for (const team of [0, 1]) {
    const g = lobby(1, "port");
    g.players = [{ name: "L’enfant", kid: true, kit: 1 }, { name: "Ana", kit: 1 }];
    start(g, team);
    assert.equal(g.tracing, team === 1);
  }
});

test("in a team, a child points or shoots whenever they have the turn", () => {
  const g = lobby(2, "port");
  g.players = [{ name: "Ana", kit: 0 }, bot(1), { name: "L’enfant", kid: true, kit: 2 }, bot(3)];
  start(g, 0);
  g.phase = "play";
  g.balls = [{ x: 0, z: 8, k: 3, id: 90 }, { x: 0.1, z: 8, k: 1, player: 1, id: 91 }];
  g.turn = 2;
  const point = { action: "throw", aim: { x: 0.5, z: 7, style: 0, error: 0 } };
  assert.throws(() => perform({ ...structuredClone(g), turn: 0 }, { ...point, aim: { ...point.aim, style: 2 } }, 0), /tirer/);
  for (const style of [0, 2]) {
    const one = structuredClone(g);
    perform(one, { ...point, aim: { ...point.aim, style } }, 2);
    assert.equal(one.last.actor, 2);
    assert.equal(one.last.aim.line, 0);
    assert.equal(badChoice(one), null);
  }
});

test("a game with a child counts in the figures of nobody, even once they left", async (t) => {
  const { go, stored } = await room(t);
  const g = (await go(ana, { action: "start" })).game;
  assert.equal(g.helped, true);
  const over = { ...g, phase: "won", lead: 0, score: [7, 3], deeds: g.players.map(() => ({ boules: 5, calls: {} })) },
    before = statsOf(null);
  assert.deepEqual(withGame(before, over, 0), before);
  assert.equal(isQuit({ ...over, phase: "play" }, 0), false);
  await go(kid, { action: "leave" });
  assert.equal((await stored()).game.helped, true);
});

test("the other players keep their figures when no child plays", () => {
  const g = start({ ...lobby(1, "port"), players: [{ name: "Ana", kit: 1 }, { name: "Ben", kit: 1 }] }, 0);
  assert.equal(g.helped, false);
  const over = { ...g, phase: "won", lead: 0, score: [7, 3], deeds: g.players.map(() => ({ boules: 5, calls: {} })) };
  assert.equal(withGame(statsOf(null), over, 0).games, 1);
});

test("a grown-up in the room hands the device over, but not the captain", async (t) => {
  const { call, go, stored } = await room(t, { size: 2 });
  const { me } = await call(cleo, { action: "join", name: "Cléo", friend: "d".repeat(64) });
  const s = await go(cleo, { action: "kit", kid: true });
  assert.equal(s.game.players[me].kid, true);
  assert.doesNotMatch(JSON.stringify(await stored()), /Cléo/);
  assert.deepEqual(Object.keys((await stored()).people ?? {}), []);
  assert.match((await go(ana, { action: "kit", kid: true })).error, /capitaine/);
  assert.match((await go(cleo, { action: "kit", name: "Cléo" })).error, /enfant/);
});

test("a child becomes captain only when nobody else is left, and is then not shown to everyone", async (t) => {
  const { call, stored } = await room(t, { size: 2 });
  await call(cleo, { action: "join", name: "Cléo" });
  await call(ana, { action: "leave" });
  let now = await stored();
  assert.equal(now.game.players[now.game.host].name, "Cléo");
  assert.ok(listing(now, Date.now(), 1000));
  await call(cleo, { action: "leave" });
  now = await stored();
  assert.equal(now.game.players[now.game.host].kid, true);
  assert.equal(listing(now, Date.now(), 1000), null);
});

test("the chat goes on between the others, and never reaches nor leaves the child", async (t) => {
  const { db, code, call } = await room(t, { size: 2 });
  await call(cleo, { action: "join", name: "Cléo" });
  const sockets = [],
    salon = new Salon(
      {
        setWebSocketAutoResponse() {},
        getWebSockets: () => sockets,
        getWebSocketAutoResponseTimestamp: () => null,
        storage: { setAlarm: async () => {}, deleteAlarm: async () => {} },
      },
      { DB: db },
    );
  const connect = async (token) => {
    let note = { code };
    const ws = { got: [], serializeAttachment: (v) => { note = v; }, deserializeAttachment: () => note, send: (m) => ws.got.push(JSON.parse(m)), close() {} };
    sockets.push(ws);
    await salon.webSocketMessage(ws, JSON.stringify({ token, chat: true, spots: true }));
    return ws;
  };
  const [a, b, c] = [await connect(ana), await connect(kid), await connect(cleo)];
  for (const ws of [a, b, c]) ws.got.length = 0;
  const tell = (ws, m) => salon.webSocketMessage(ws, JSON.stringify(m));
  await tell(a, { say: "Coucou" });
  await tell(a, { react: "chatte" });
  assert.equal(b.got.length, 0);
  assert.equal(c.got.length, 2);
  for (const m of [{ say: "Salut" }, { react: "chatte" }, { spot: { x: 0, z: 8 } }]) await tell(b, m);
  assert.equal(a.got.length, 0);
  assert.equal(c.got.length, 2);
});

test("someone late is replaced as in any online game, the child too", () => {
  const g = start({ ...lobby(1, "port"), players: [{ name: "L’enfant", kid: true, kit: 1 }, { name: "Ana", kit: 1 }] }, 0);
  throwBall(g, startAim(g), Math.random, { auto: true });
  assert.equal(g.phase, "play");
});
