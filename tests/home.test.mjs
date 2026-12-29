import { kidMaps } from "../lib/kid.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { drawSign, homeOf, mostMisses, networkHeader, networkOf, signs } from "../lib/home.mjs";
import { listing } from "../lib/hall.mjs";
import { Salon } from "../lib/salon.mjs";
import { serve } from "../lib/service.mjs";
import { database } from "./helpers.mjs";

globalThis.WebSocketRequestResponsePair ??= class {};
const kid = "a".repeat(32), dad = "b".repeat(32), eve = "e".repeat(32);
const aim = { x: 0, z: 7.5, style: 0, error: 0 };

// A child and a parent, each on their device. `from`: network of the request.
async function family(t, op = { kid: "kid" }) {
  t.mock.timers.enable({ apis: ["Date"], now: 1_800_000_000_000 });
  const db = database();
  const call = async (token, op, from = "home") => {
    const res = await serve(
      new Request("http://localhost/api/club", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(from && { [networkHeader]: from }) },
        body: JSON.stringify({ token, ...op }),
      }),
      db,
    );
    return { status: res.status, ...(await res.json()) };
  };
  const made = await call(kid, { action: "create", map: "candou", ...op }),
    { code, sign } = made;
  const stored = async () => {
    const row = await db.prepare("SELECT data FROM rooms WHERE code = ?").bind(code).first();
    return row && JSON.parse(row.data);
  };
  const join = (token = dad, op = {}, from) => call(token, { action: "join", code, sign, ...op }, from);
  return { db, call, made, code, sign, stored, join, poll: (token) => call(token, { action: "poll", code }) };
}

test("two devices of a home share an IPv4 address, or the first half of an IPv6 one", () => {
  assert.equal(homeOf("82.64.1.2"), "82.64.1.2");
  assert.equal(homeOf("::ffff:82.64.1.2"), "82.64.1.2");
  assert.notEqual(homeOf("82.64.1.2"), homeOf("82.64.1.3"));
  assert.equal(homeOf("2a01:e0a:12:3450:aaaa::1"), homeOf("2A01:0E0A:0012:3450:1:2:3:4"));
  assert.notEqual(homeOf("2a01:e0a:12:3450::1"), homeOf("2a01:e0a:12:3451::1"));
  assert.equal(homeOf("2a01:e0a::1"), "2a01:e0a:0:0");
  assert.equal(homeOf("::1"), "0:0:0:0");
  for (const odd of [null, "", "chez moi", "1.2.3", "1:2:3", "a:b:c:d:e:f:a:b:c"]) assert.equal(homeOf(odd), null);
});

test("only a fingerprint of the address goes further", async () => {
  const at = (ip) => networkOf(new Headers(ip ? { "CF-Connecting-IP": ip } : {}));
  assert.match(await at("82.64.1.2"), /^[a-f0-9]{32}$/);
  assert.equal(await at("2a01:e0a:12:3450::1"), await at("2a01:e0a:12:3450::2"));
  assert.notEqual(await at("82.64.1.2"), await at("82.64.1.3"));
  assert.equal(await at(null), null);
});

test("the worker writes the network itself, whatever the visitor sends", async () => {
  const text = await readFile(new URL("../app/api/club/route.js", import.meta.url), "utf8");
  assert.ok(text.indexOf("headers.delete(networkHeader)") > 0);
  assert.ok(text.indexOf("headers.delete(networkHeader)") < text.indexOf("headers.set(networkHeader, network)"));
});

test("a child waits, a parent of the same network touches the drawing, and the game starts", async (t) => {
  const { made, sign, join, stored } = await family(t);
  assert.ok(signs.includes(sign));
  assert.equal(made.game.phase, "lobby");
  assert.equal(made.me, 0);
  const both = await join();
  assert.equal(both.status, 200);
  assert.equal(both.me, 1);
  assert.equal(both.game.phase, "jack");
  assert.equal(both.game.turn, 0, "the child opens");
  assert.equal(both.game.goal, 5);
  assert.deepEqual(both.game.players.map((p) => [p.name, !!p.kid, p.bot]), [["L’enfant", true, false], ["Le parent", false, false]]);
  const room = await stored();
  assert.equal(room.network, undefined, "the fingerprint is forgotten once they are together");
  assert.equal(room.sign, undefined);
});

test("« Au hasard », the server draws one of the terrains of the child, the same for both", async (t) => {
  const { made, join, poll } = await family(t, { kid: "kid", map: "hasard" });
  assert.equal(made.game.map, "hasard");
  const both = await join();
  assert.ok(kidMaps.includes(both.game.map), both.game.map);
  assert.equal((await poll(kid)).game.map, both.game.map);
});

test("the parent may be the one who waits", async (t) => {
  const { made, join } = await family(t, { kid: "adult" });
  assert.equal(made.me, 1);
  const both = await join();
  assert.equal(both.me, 0);
  assert.equal(both.game.players[0].kid, true);
  assert.equal(both.game.turn, 0);
});

test("another network is refused, even with the right drawing, and so is an unknown one", async (t) => {
  const { join, stored, call } = await family(t);
  for (const from of ["elsewhere", null]) {
    const res = await join(eve, {}, from);
    assert.equal(res.status, 403);
    assert.match(res.error, /même wifi/);
    assert.equal(res.game, undefined);
  }
  assert.equal((await stored()).tokens[1], null);
  assert.match((await call(eve, { action: "create", kid: "kid" }, null)).error, /wifi/);
});

test("a wrong drawing changes it, and the third one closes the game", async (t) => {
  const { sign, join, poll, stored } = await family(t);
  let now = sign;
  for (let i = 1; i <= mostMisses; i++) {
    const res = await join(eve, { sign: signs.find((s) => s !== now) });
    assert.equal(res.status, 400);
    assert.equal(res.sign, undefined, "the right one is never told");
    if (i === mostMisses) break;
    const next = (await poll(kid)).sign;
    assert.notEqual(next, now);
    now = next;
  }
  assert.equal(await stored(), null);
  assert.equal((await poll(kid)).status, 404);
});

test("the invitation link of the usual rooms does not lead into the game of a child", async (t) => {
  const { join, stored } = await family(t);
  assert.match((await join(eve, { sign: undefined, name: "Eve" })).error, /dessin/);
  assert.equal((await stored()).tokens[1], null);
});

test("nothing personal enters the game, and nobody changes it before it starts", async (t) => {
  const { join, call, code, made, stored } = await family(t, { kid: "kid", name: "Léo", level: 4, stats: {}, friend: "f".repeat(64) });
  assert.match((await call(kid, { action: "start", fill: true, code, version: made.version })).error, /pas encore là/);
  assert.match((await call(kid, { action: "kit", name: "Léo", code, version: made.version })).error, /pas encore là/);
  await join(dad, { name: "Ludo", friend: "d".repeat(64), level: 9, stats: {} });
  assert.doesNotMatch(JSON.stringify(await stored()), /Léo|Ludo|stats|level":[49]/);
  assert.equal((await stored()).people, undefined);
});

test("the list of everyone never shows it, and the one of the home only says who is missing", async (t) => {
  const { stored } = await family(t);
  assert.deepEqual(listing(await stored(), Date.now(), 1000), { kid: "adult" });
});

test("no clock: a child who thinks, or whose device is cut off, is never replaced", async (t) => {
  const { join, poll } = await family(t);
  await join();
  t.mock.timers.tick(20 * 60000);
  const later = await poll(dad);
  assert.equal(later.game.phase, "jack");
  assert.equal(later.game.turn, 0);
  assert.deepEqual(later.away, [true, false]);
  assert.equal(later.game.last, null);
});

test("each plays only at their turn, the child with the help and the parent without", async (t) => {
  const { join, call, poll, code } = await family(t);
  await join();
  const go = async (token, op) => call(token, { ...op, code, version: (await poll(token)).version });
  assert.match((await go(dad, { action: "throw", aim })).error, /pas ton tour/);
  let s = await go(kid, { action: "throw", aim });
  assert.equal(s.game.phase, "play");
  t.mock.timers.tick(10000);
  s = await go(kid, { action: "throw", aim: { ...aim, error: 0.1 } });
  assert.equal(s.game.turn, 1);
  t.mock.timers.tick(10000);
  s = await go(dad, { action: "throw", aim: { x: 0, z: 5.5, style: 0, error: 0, line: 0 } });
  assert.equal(s.status, 200);
  assert.equal(s.game.last.actor, 1);
});

test("the one who stays goes on with the easy computer", async (t) => {
  const { join, call, code, poll } = await family(t);
  await join();
  await call(dad, { action: "leave", code });
  const s = await poll(kid);
  assert.equal(s.game.players[1].bot, true);
  assert.equal(s.game.players[1].name, "L’ordi");
  assert.equal(s.game.kid, true);
});

test("who leaves after the game keeps their name and face on its result", async (t) => {
  const { db, join, call, code } = await family(t);
  await join();
  await db.prepare("UPDATE rooms SET data=json_set(data,'$.game.phase','won') WHERE code=?").bind(code).run();
  await call(dad, { action: "leave", code });
  const s = await call(kid, { action: "again", code });
  assert.equal(s.game.phase, "won", "nobody is left to play again with");
  assert.equal(s.game.players[1].name, "Le parent");
  assert.equal(s.game.players[1].gone, "adult");
});

test("the server passes on no message in the game of a child", async (t) => {
  const { db, code, join } = await family(t);
  await join();
  const sockets = [];
  const salon = new Salon(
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
  const a = await connect(kid), b = await connect(dad);
  a.got.length = 0;
  await salon.webSocketMessage(b, JSON.stringify({ say: "Coucou" }));
  await salon.webSocketMessage(b, JSON.stringify({ react: "chatte" }));
  assert.deepEqual(a.got, []);
});

test("a new drawing is always another one", () => {
  for (const s of signs) for (let i = 0; i < 20; i++) assert.notEqual(drawSign(s), s);
});
