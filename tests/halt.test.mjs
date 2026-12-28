import test from "node:test";
import assert from "node:assert/strict";
import { serve, ttl } from "../lib/service.mjs";
import { Salon } from "../lib/salon.mjs";
import { askFor, awaited, cutFor, deciders, isAsked, isHalted, mayHalt, waitFor } from "../lib/halt.mjs";
import { expected } from "../lib/live.mjs";
import { database } from "./helpers.mjs";

globalThis.WebSocketRequestResponsePair ??= class {};
const ana = "a".repeat(32), ben = "b".repeat(32), cleo = "c".repeat(32);

// An online game on a fake Durable Object, once every device sees the terrain. `edit` changes the room first.
async function table(t, { size = 1, people = [ana, ben], chrono, edit } = {}) {
  t.mock.timers.enable({ apis: ["Date"], now: 1_800_000_000_000 });
  const db = database(), sockets = new Set();
  let alarm = null, wakes = 0;
  const salon = new Salon({
    setWebSocketAutoResponse() {},
    getWebSockets: () => [...sockets],
    getWebSocketAutoResponseTimestamp: (ws) => ws.ping,
    storage: { setAlarm: async (at) => { alarm = at; }, deleteAlarm: async () => { alarm = null; } },
  }, { DB: db });
  const post = (token, op) => new Request("http://localhost/api/club", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, ...op }),
  });
  const { code } = await (await serve(post(ana, { action: "create", size, name: "Ana", chrono }), db)).json();
  const call = async (token, op) => {
    const res = await salon.fetch(post(token, { code, ...op }));
    return { status: res.status, ...(await res.json()) };
  };
  for (const token of people.slice(1)) await call(token, { action: "join", name: { [ben]: "Ben", [cleo]: "Cléo" }[token] });
  const { version } = await call(ana, { action: "poll" });
  await call(ana, { action: "start", fill: true, version });
  const read = async () => JSON.parse((await db.prepare("SELECT data FROM rooms WHERE code = ?").bind(code).first()).data);
  const write = (room) => db.prepare("UPDATE rooms SET data = ? WHERE code = ?").bind(JSON.stringify(room), code).run();
  const room = await read();
  delete room.curtain;
  // Ana is about to play.
  Object.assign(room.game, { turn: 0, lead: 0 });
  room.ready = Date.now();
  room.deadline = Date.now() + 60000;
  edit?.(room);
  await write(room);
  const connect = async (token) => {
    let note = { code };
    const ws = {
      ping: new Date(), state: {}, alive: true,
      serializeAttachment: (v) => { note = structuredClone(v); },
      deserializeAttachment: () => structuredClone(note),
      send: (text) => { ws.state = { ...ws.state, ...JSON.parse(text) }; },
      close: () => sockets.delete(ws),
    };
    sockets.add(ws);
    await salon.webSocketMessage(ws, JSON.stringify({ token }));
    return ws;
  };
  const cut = async (ws) => { sockets.delete(ws); await salon.webSocketClose(ws); };
  let ticks = 0;
  const wait = async (seconds) => {
    for (let i = 0; i < seconds * 10; i++) {
      t.mock.timers.tick(100);
      if (++ticks % 100 === 0) for (const ws of sockets) if (ws.alive) ws.ping = new Date();
      if (alarm && Date.now() >= alarm) {
        alarm = null;
        wakes++;
        await salon.alarm();
      }
    }
  };
  const players = [];
  for (const token of people) players.push(await connect(token));
  const [a, b, c] = players;
  // Ana asks, everyone else says yes.
  const stop = async () => {
    await call(ana, { action: "halt" });
    const { at } = a.state.game.halt;
    for (const token of people.slice(1)) await call(token, { action: "halt", at, yes: true });
    return at;
  };
  return { a, b, c, call, wait, connect, cut, read, stop, wakes: () => wakes };
}

test("La partie s’arrête quand les deux joueurs sont d’accord, et repart de même", async (t) => {
  const { a, b, call, wait, stop } = await table(t);
  await wait(50);
  await call(ana, { action: "halt" });
  assert.ok(isAsked(b.state.game) && !isHalted(b.state.game));
  assert.equal(b.state.haltIn, askFor);
  const { at } = b.state.game.halt;
  await call(ben, { action: "halt", at, yes: true });
  assert.ok(isHalted(a.state.game) && isHalted(b.state.game));
  assert.equal(expected(a.state), null);
  const { seq } = a.state.game;
  await wait(600);
  assert.equal(a.state.game.seq, seq);
  await call(ana, { action: "halt", at, yes: true });
  assert.ok(isHalted(a.state.game));
  await call(ben, { action: "halt", at, yes: true });
  assert.deepEqual([a.state.game.halt, a.state.game.seq], [undefined, seq]);
  // A whole turn for Ana, who had 10 s left.
  assert.equal(b.state.timeLeft, 60000);
  // And the clock runs again.
  await wait(62);
  assert.ok(a.state.game.seq > seq);
});

test("Rien ne se joue pendant la pause", async (t) => {
  const { a, call, stop } = await table(t);
  await stop();
  for (const op of [{ action: "play", aim: { x: 0, z: 8, style: 0 } }, { action: "next" }, { action: "call", shoot: true }]) {
    const res = await call(ana, { ...op, version: a.state.version });
    assert.deepEqual([res.status, res.error], [409, "La partie est en pause."]);
  }
});

test("Un non suffit, et on ne redemande pas pour la même boule", async (t) => {
  const { a, call, wait } = await table(t, { size: 2, people: [ana, ben, cleo] });
  await call(ana, { action: "halt" });
  const { at } = a.state.game.halt;
  await call(ben, { action: "halt", at, yes: false });
  assert.ok(!isAsked(a.state.game));
  // Cléo answers too late: neither an error nor a pause.
  const late = await call(cleo, { action: "halt", at, yes: true });
  assert.deepEqual([late.status, isHalted(late.game)], [200, false]);
  assert.equal((await call(ana, { action: "halt" })).status, 400);
  // Someone else may.
  await wait(1);
  assert.equal((await call(ben, { action: "halt" })).status, 200);
  assert.equal(a.state.game.halt.by, a.state.game.players.findIndex((p) => p.name === "Ben"));
});

test("Sans réponse en 30 s, la partie continue", async (t) => {
  const { a, call, wait } = await table(t);
  await call(ana, { action: "halt" });
  const { at } = a.state.game.halt;
  await wait(askFor / 1000 + 1);
  await call(ben, { action: "halt", at, yes: true });
  assert.ok(!isHalted(a.state.game));
});

test("La question ne gêne pas un lancer envoyé au même moment", async (t) => {
  const { a, call } = await table(t);
  const { version } = a.state;
  await call(ben, { action: "halt" });
  assert.notEqual(a.state.version, version);
  const { error } = await call(ana, { action: "call", shoot: false, version });
  assert.notEqual(error, "La partie vient de changer. Réessaie.");
});

test("Un absent n’empêche pas la pause, mais il est attendu à la reprise, 5 min au plus", async (t) => {
  const { a, b, call, wait, cut, connect, stop } = await table(t, { edit: (room) => { room.deadline += 60000; } });
  await cut(b);
  await wait(27);
  assert.equal(a.state.away[a.state.game.players.findIndex((p) => p.name === "Ben")], true);
  await call(ana, { action: "halt" });
  assert.ok(isHalted(a.state.game));
  const { at } = a.state.game.halt;
  await call(ana, { action: "halt", at, yes: true });
  assert.equal(a.state.haltIn, waitFor);
  assert.equal((await call(ana, { action: "halt", at, yes: true, force: true })).status, 400);
  await wait(waitFor / 1000 + 1);
  // Nothing happens without her.
  assert.ok(isHalted(a.state.game));
  await call(ana, { action: "halt", at, yes: true, force: true });
  assert.ok(!isHalted(a.state.game));
  // He finds his seat, and asks nothing.
  const again = await connect(ben);
  assert.equal(again.state.game.players[again.state.me].name, "Ben");
});

test("Celui qui ferme le jeu pendant la pause est attendu, et retrouve sa place", async (t) => {
  const { a, b, call, wait, cut, connect, stop } = await table(t);
  const at = await stop();
  await cut(b);
  await wait(100);
  await call(ana, { action: "halt", at, yes: true });
  assert.ok(isHalted(a.state.game));
  assert.deepEqual(awaited(a.state.game, a.state.away), [b.state.me]);
  await connect(ben);
  assert.ok(isHalted(a.state.game));
  await call(ben, { action: "halt", at, yes: true });
  assert.ok(!isHalted(a.state.game));
});

test("Quand l’autre quitte pendant la pause, celui qui était prêt repart aussitôt", async (t) => {
  const { a, call, stop } = await table(t);
  const at = await stop();
  await call(ana, { action: "halt", at, yes: true });
  await call(ben, { action: "leave" });
  assert.ok(!isHalted(a.state.game));
  assert.equal(a.state.game.players.filter((p) => p.bot).length, 1);
});

test("Entre deux mènes, la pause retient aussi « Continuer »", async (t) => {
  const { a, call, wait, stop } = await table(t, {
    edit: ({ game }) => Object.assign(game, { phase: "end", result: { team: 0, n: 1, reason: "Mesure" } }),
  });
  await call(ana, { action: "next" });
  const at = await stop();
  await wait(120);
  assert.equal(a.state.game.phase, "end");
  await call(ana, { action: "halt", at, yes: true });
  await call(ben, { action: "halt", at, yes: true });
  assert.equal(a.state.game.phase, "end");
  await wait(5);
  await call(ben, { action: "next" });
  assert.equal(a.state.game.phase, "jack");
});

test("Avec le chrono, le tour repart à 20 s", async (t) => {
  const { a, b, call, wait, stop } = await table(t, {
    chrono: 20,
    edit: (room) => { Object.assign(room.game, { phase: "play", balls: [{ id: 1, k: 3, player: 0, x: 0, z: 4 }] }); room.deadline = Date.now() + 20000; },
  });
  await wait(12);
  const at = await stop();
  await wait(60);
  await call(ben, { action: "halt", at, yes: true });
  await call(ana, { action: "halt", at, yes: true });
  assert.equal(b.state.timeLeft, 20000);
});

test("Une longue pause ne réveille le salon qu’une fois par minute, puis plus du tout", async (t) => {
  const { a, b, wait, cut, stop, wakes } = await table(t);
  await stop();
  const before = wakes();
  await wait(600);
  assert.ok(wakes() - before <= 11, `${wakes() - before} réveils`);
  await cut(a);
  await cut(b);
  await wait(120);
  const quiet = wakes();
  await wait(1200);
  assert.equal(wakes(), quiet);
  assert.equal(ttl, 8 * 3600000);
});

test("Un enfant suit les adultes, le mode enfant n’a pas de pause", () => {
  const g = { phase: "play", players: [{ name: "Ana" }, { name: "L’enfant", kid: true }, { bot: true }] };
  assert.deepEqual(deciders(g), [0]);
  assert.deepEqual(deciders({ ...g, players: [{ bot: true }, g.players[1]] }), [1]);
  assert.equal(mayHalt({ ...g, kid: true }), false);
  assert.equal(mayHalt({ ...g, phase: "won" }), false);
});

test("Partir pendant la pause compte, même si l’autre a fermé le jeu", () => {
  const away = [false, true];
  assert.equal(cutFor({ phase: "play", halt: { on: true } }, away), null);
  assert.equal(cutFor({ phase: "play" }, away), away);
});
