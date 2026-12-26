import test from "node:test";
import assert from "node:assert/strict";
import { serve } from "../lib/service.mjs";
import { Salon } from "../lib/salon.mjs";
import { lateFor, leastPause, patience } from "../lib/pause.mjs";
import { database } from "./helpers.mjs";

globalThis.WebSocketRequestResponsePair ??= class {};
const ana = "a".repeat(32), ben = "b".repeat(32);

// A doublette online whose first mène has just ended, on a fake Durable Object.
async function table(t) {
  t.mock.timers.enable({ apis: ["Date"], now: 1_800_000_000_000 });
  const db = database(), sockets = new Set();
  let alarm = null;
  const salon = new Salon({
    setWebSocketAutoResponse() {},
    getWebSockets: () => [...sockets],
    getWebSocketAutoResponseTimestamp: (ws) => ws.ping,
    storage: { setAlarm: async (at) => { alarm = at; }, deleteAlarm: async () => { alarm = null; } },
  }, { DB: db });
  const post = (token, op) => new Request("http://localhost/api/club", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, ...op }),
  });
  const { code } = await (await serve(post(ana, { action: "create", size: 2, name: "Ana" }), db)).json();
  const call = async (token, op) => {
    const res = await salon.fetch(post(token, { code, ...op }));
    return { status: res.status, ...(await res.json()) };
  };
  await call(ben, { action: "join", name: "Ben" });
  const { version } = await call(ana, { action: "poll" });
  await call(ana, { action: "start", fill: true, version });
  // The mène ends here, 4 s before the boules stop on the screens.
  const { data } = await db.prepare("SELECT data FROM rooms WHERE code = ?").bind(code).first(),
    room = JSON.parse(data);
  Object.assign(room.game, { phase: "end", result: { team: 0, n: 1, reason: "Mesure" } });
  delete room.curtain;
  room.ready = Date.now() + 4550;
  await db.prepare("UPDATE rooms SET data = ? WHERE code = ?").bind(JSON.stringify(room), code).run();
  const connect = async (token) => {
    let note = { code };
    const ws = {
      ping: null, state: {}, alive: true,
      serializeAttachment: (v) => { note = structuredClone(v); },
      deserializeAttachment: () => structuredClone(note),
      send: (text) => { ws.state = { ...ws.state, ...JSON.parse(text) }; },
      close: () => sockets.delete(ws),
    };
    sockets.add(ws);
    await salon.webSocketMessage(ws, JSON.stringify({ token }));
    return ws;
  };
  const a = await connect(ana), b = await connect(ben);
  let ticks = 0;
  const wait = async (seconds) => {
    for (let i = 0; i < seconds * 10; i++) {
      t.mock.timers.tick(100);
      if (++ticks % 100 === 0) for (const ws of sockets) if (ws.alive) ws.ping = new Date();
      if (alarm && Date.now() >= alarm) {
        alarm = null;
        await salon.alarm();
      }
    }
  };
  return { a, b, call, wait };
}
const next = { action: "next" };

test("La mène suivante attend toutes les personnes, sans les ordis", async (t) => {
  const { a, b, call, wait } = await table(t);
  await wait(10);
  await call(ana, next);
  assert.equal(b.state.game.phase, "end");
  assert.deepEqual(lateFor(b.state.game, b.state.away), [b.state.me]);
  assert.equal(b.state.timeLeft, patience);
  await call(ana, next);
  assert.equal(a.state.game.phase, "end");
  // Ben answers with the version he knew before Ana: it does not matter.
  await call(ben, { ...next, version: 1 });
  assert.deepEqual([a.state.game.phase, a.state.game.round, a.state.game.keen], ["jack", 2, undefined]);
  // Too late, and no complaint.
  const late = await call(ana, next);
  assert.deepEqual([late.status, late.game.round], [200, 2]);
});

test("Le résultat reste 3 s, même si tout le monde est pressé", async (t) => {
  const { a, call, wait } = await table(t);
  await call(ana, next);
  await call(ben, next);
  await wait(4 + leastPause / 1000 - 0.3);
  assert.equal(a.state.game.phase, "end");
  await wait(0.5);
  assert.equal(a.state.game.phase, "jack");
});

test("Un joueur distrait est attendu 30 s", async (t) => {
  const { a, call, wait } = await table(t);
  await wait(60);
  assert.equal(a.state.game.phase, "end");
  await call(ana, next);
  await wait(29);
  assert.equal(a.state.game.phase, "end");
  await wait(1.5);
  assert.deepEqual([a.state.game.phase, a.state.game.round], ["jack", 2]);
});

test("Un joueur déconnecté ou parti n’est pas attendu", async (t) => {
  const { a, b, call, wait } = await table(t);
  await wait(10);
  b.alive = false;
  await wait(18);
  await call(ana, next);
  await wait(10);
  assert.deepEqual([a.state.game.phase, a.state.game.round], ["jack", 2]);
});

test("Quand l’autre s’en va, la mène part aussitôt ; quand le seul prêt s’en va, on attend toujours", async (t) => {
  const one = await table(t);
  await one.wait(10);
  await one.call(ana, next);
  await one.call(ben, { action: "leave" });
  assert.equal(one.a.state.game.phase, "jack");
  t.mock.timers.reset();
  const two = await table(t);
  await two.wait(10);
  await two.call(ben, next);
  await two.call(ben, { action: "leave" });
  await two.wait(40);
  assert.equal(two.a.state.game.phase, "end");
  await two.call(ana, next);
  assert.equal(two.a.state.game.phase, "jack");
});
