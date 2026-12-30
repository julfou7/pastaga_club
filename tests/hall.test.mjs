import test from "node:test";
import assert from "node:assert/strict";
import { Hall } from "../lib/hall.mjs";
import { serveFriends } from "../lib/friends.mjs";
import { networkHeader } from "../lib/home.mjs";
import { Salon } from "../lib/salon.mjs";
import { serve } from "../lib/service.mjs";
import { database } from "./helpers.mjs";

globalThis.WebSocketRequestResponsePair ??= class {};
const id = (letter) => letter.repeat(32);

// The hall, its rooms and one visitor on fake Durable Objects. The test drives the clock.
async function village(t) {
  t.mock.timers.enable({ apis: ["Date"], now: 1_800_000_000_000 });
  const db = database(),
    objects = [];
  function host(make) {
    const kept = new Map(),
      o = { sockets: new Set(), alarm: null, wakes: 0 };
    o.self = make({
      setWebSocketAutoResponse() {},
      getWebSockets: () => [...o.sockets],
      getWebSocketAutoResponseTimestamp: (ws) => ws.ping,
      storage: {
        get: async (k) => structuredClone(kept.get(k)),
        put: async (k, v) => void kept.set(k, structuredClone(v)),
        delete: async (k) => kept.delete(k),
        setAlarm: async (at) => { o.alarm = at; },
        deleteAlarm: async () => { o.alarm = null; },
      },
    });
    objects.push(o);
    return o;
  }
  const hall = host((ctx) => new Hall(ctx)),
    halls = { hall },
    hallNamed = (name) => (halls[name] ??= host((ctx) => new Hall(ctx)));
  const net = { down: false };
  const env = {
    DB: db,
    HALL: {
      idFromName: (name) => name,
      get: (name) => ({
        fetch: (url, init) => {
          if (net.down) throw new Error("Panne");
          return hallNamed(name).self.fetch(new Request(url, init));
        },
      }),
    },
  };
  const enter = (name) => {
    const visitor = { lists: 0, games: [], send(text) { this.lists++; this.games = JSON.parse(text).games; } };
    hallNamed(name).sockets.add(visitor);
    return visitor;
  };
  const visitor = enter("hall");
  const post = (token, op) =>
    new Request("http://localhost/api/club", {
      method: "POST",
      headers: { "Content-Type": "application/json", [networkHeader]: "abc" },
      body: JSON.stringify({ token, ...op }),
    });
  async function open(token, op) {
    const { code } = await (await serve(post(token, { action: "create", draw: true, ...op }), db)).json();
    const room = host((ctx) => new Salon(ctx, env));
    const call = async (token, op) => {
      const res = await room.self.fetch(post(token, { code, ...op }));
      return { status: res.status, ...(await res.json()) };
    };
    const connect = async (token) => {
      let note = { code };
      const ws = {
        ping: null, every: 10, version: null,
        serializeAttachment: (v) => { note = structuredClone(v); },
        deserializeAttachment: () => structuredClone(note),
        send: (text) => { ws.version = JSON.parse(text).version ?? ws.version; },
        close: () => room.sockets.delete(ws),
        cut: async () => { room.sockets.delete(ws); await room.self.webSocketClose(ws); },
        hello: () => room.self.webSocketMessage(ws, JSON.stringify({ token, version: ws.version })),
      };
      room.sockets.add(ws);
      await ws.hello();
      return ws;
    };
    return { code, room, call, connect };
  }
  const wait = async (seconds) => {
    for (let i = 1; i <= seconds; i++) {
      t.mock.timers.tick(1000);
      for (const o of objects) {
        for (const ws of o.sockets) if (ws.every && i % ws.every === 0) ws.ping = new Date();
        if (o.alarm && Date.now() >= o.alarm) {
          o.alarm = null;
          o.wakes++;
          await o.self.alarm();
        }
      }
    }
  };
  return { open, wait, visitor, enter, hall, net, db };
}

test("Un salon s’affiche chez les visiteurs, sans rien dire de plus que le nécessaire", async (t) => {
  const { open, visitor, wait } = await village(t);
  const { code, connect, call } = await open(id("a"), { size: 2, map: "candou", name: "Ana" });
  await connect(id("a"));
  assert.deepEqual(visitor.games, [{ code, host: "Ana", size: 2, map: "candou", free: 3 }]);
  await call(id("b"), { action: "join", name: "Ben" });
  assert.equal(visitor.games[0].free, 2);
  await wait(1);
  const other = await open(id("c"), { size: 1, map: "port", name: "Cléo" });
  await other.connect(id("c"));
  assert.deepEqual(visitor.games.map((g) => g.host), ["Cléo", "Ana"]);
});

test("Un salon complet quitte la liste, et y revient si une place se libère", async (t) => {
  const { open, visitor } = await village(t);
  const { connect, call } = await open(id("a"), { size: 1, name: "Ana" });
  await connect(id("a"));
  await call(id("b"), { action: "join", name: "Ben" });
  assert.deepEqual(visitor.games, []);
  await call(id("b"), { action: "leave" });
  assert.equal(visitor.games.length, 1);
});

test("Deux joueurs prennent la dernière place en même temps : un seul l’obtient", async (t) => {
  const { open, visitor } = await village(t);
  const { connect, call } = await open(id("a"), { size: 1, name: "Ana" });
  await connect(id("a"));
  const [b, c] = await Promise.all(["b", "c"].map((x) => call(id(x), { action: "join", name: x })));
  assert.deepEqual([b.status, c.status], [200, 400]);
  assert.equal(c.error, "Le salon est complet.");
  assert.deepEqual(visitor.games, []);
});

test("Une partie lancée quitte la liste et ne réveille plus le serveur pour elle", async (t) => {
  const { open, visitor } = await village(t);
  const { connect, call } = await open(id("a"), { size: 2, name: "Ana" });
  const a = await connect(id("a"));
  await call(id("a"), { action: "start", fill: true, version: a.version });
  assert.deepEqual(visitor.games, []);
});

test("Un salon quitté par son capitaine disparaît, ou change de nom", async (t) => {
  const { open, visitor, wait } = await village(t);
  const { room, connect, call } = await open(id("a"), { size: 2, name: "Ana" });
  await connect(id("a"));
  await call(id("b"), { action: "join", name: "Ben" });
  await connect(id("b"));
  await call(id("a"), { action: "leave" });
  assert.deepEqual(visitor.games.map((g) => [g.host, g.free]), [["Ben", 3]]);
  await call(id("b"), { action: "leave" });
  assert.deepEqual(visitor.games, []);
  await wait(200);
  assert.equal(room.alarm, null);
});

test("Un onglet fermé retire le salon en 25 s, un rechargement le laisse", async (t) => {
  const { open, visitor, wait } = await village(t);
  const { room, connect } = await open(id("a"), { size: 2, name: "Ana" });
  let a = await connect(id("a"));
  await a.cut();
  await wait(5);
  a = await connect(id("a"));
  await wait(60);
  assert.equal(visitor.games.length, 1);
  await a.cut();
  await wait(27);
  assert.deepEqual(visitor.games, []);
  await wait(300);
  assert.equal(room.alarm, null);
  await connect(id("a"));
  assert.equal(visitor.games.length, 1);
});

test("Un téléphone endormi retire le salon, un onglet caché le garde", async (t) => {
  const { open, visitor, wait } = await village(t);
  const { room, connect } = await open(id("a"), { size: 2, name: "Ana" });
  const a = await connect(id("a"));
  // A browser lets a hidden tab send one ping a minute.
  a.every = 60;
  const { lists } = visitor;
  await wait(600);
  assert.equal(visitor.games.length, 1);
  assert.equal(visitor.lists, lists);
  assert.ok(room.wakes <= 10, room.wakes + " réveils");
  a.every = 0;
  await wait(150);
  assert.deepEqual(visitor.games, []);
  await a.hello();
  assert.equal(visitor.games.length, 1);
});

test("Une panne ne laisse ni salon fantôme ni salon oublié", async (t) => {
  const { open, visitor, wait, net, hall } = await village(t);
  net.down = true;
  const { room, connect } = await open(id("a"), { size: 2, name: "Ana" });
  await connect(id("a"));
  assert.deepEqual(visitor.games, []);
  net.down = false;
  await wait(61);
  assert.equal(visitor.games.length, 1);
  // The room itself dies: it will never say that it has closed.
  room.sockets.clear();
  room.alarm = null;
  await wait(181);
  assert.deepEqual(visitor.games, []);
  assert.equal(hall.alarm, null);
});

test("Une partie du mode enfant ne s’affiche que sur son réseau, jusqu’à l’arrivée du deuxième", async (t) => {
  const { open, visitor, enter } = await village(t),
    same = enter("enfant abc"),
    next = enter("enfant def");
  const { code, connect, call } = await open(id("a"), { kid: "adult", map: "port" });
  await connect(id("a"));
  assert.deepEqual(same.games, [{ code, kid: "kid" }]);
  const { sign } = await call(id("a"), { action: "poll" });
  await call(id("b"), { action: "join", sign });
  assert.deepEqual(same.games, []);
  assert.equal(visitor.lists + next.lists, 0);
});

test("Trois mauvais dessins ferment la partie, et l’appareil qui attend le sait", async (t) => {
  const { open, enter } = await village(t),
    same = enter("enfant abc");
  const { room, connect, call } = await open(id("a"), { kid: "kid" });
  await connect(id("a"));
  for (let i = 0; i < 3; i++) await call(id("b"), { action: "join", sign: "rien" });
  assert.equal(room.sockets.size, 0);
  assert.deepEqual(same.games, []);
});

test("Un tournoi qui cherche un équipier s’affiche comme tel, jusqu’à ce qu’il soit complet, lancé ou abandonné", async (t) => {
  const { open, visitor, wait, db } = await village(t),
    [ana, ben] = ["1", "2"].map((n) => n.repeat(64));
  for (const [token, name] of [[ana, "Ana"], [ben, "Ben"]])
    await serveFriends(new Request("http://localhost/api/amis", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, action: "create", name }) }), db);
  const { code, connect, call } = await open(id("a"), { cup: true, name: "Ana", friend: ana }),
    listed = [{ code, host: "Ana", size: 2, map: "hasard", free: 1, cup: true }],
    join = () => call(id("b"), { action: "join", name: "Ben", friend: ben });
  let a = await connect(id("a"));
  assert.deepEqual(visitor.games, listed);
  // Without a nickname, nobody comes in and the place stays free.
  assert.equal((await call(id("c"), { action: "join", name: "Zoé" })).status, 403);
  assert.deepEqual(visitor.games, listed);
  // The one who opened it closes the game, then comes back.
  await a.cut();
  await wait(27);
  assert.deepEqual(visitor.games, []);
  a = await connect(id("a"));
  assert.deepEqual(visitor.games, listed);
  // The place of the teammate, straight from the list.
  const joined = await join();
  assert.equal(joined.me, 2);
  assert.ok(joined.game.cup);
  assert.deepEqual(visitor.games, []);
  await call(id("b"), { action: "leave" });
  assert.deepEqual(visitor.games, listed);
  await join();
  const { version } = await call(id("a"), { action: "poll" });
  assert.equal((await call(id("a"), { action: "start", version })).status, 200);
  await wait(120);
  assert.deepEqual(visitor.games, []);
  // Another one, given up before anyone comes.
  const other = await open(id("d"), { cup: true, name: "Ana", friend: ana });
  await other.connect(id("d"));
  assert.equal(visitor.games.length, 1);
  await other.call(id("d"), { action: "leave" });
  assert.deepEqual(visitor.games, []);
});
