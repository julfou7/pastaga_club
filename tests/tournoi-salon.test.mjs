import test from "node:test";
import assert from "node:assert/strict";
import { serve, ttl } from "../lib/service.mjs";
import { serveFriends } from "../lib/friends.mjs";
import { listing } from "../lib/hall.mjs";
import { isHalted } from "../lib/halt.mjs";
import { replaysLeft } from "../lib/replay.mjs";
import { Salon } from "../lib/salon.mjs";
import { offersOf, worthAsking } from "../lib/solos.mjs";
import { closeRound, cupLife, dealRound, drawCup } from "../lib/tournoi.mjs";
import { roleOf, stageOf } from "../lib/game.mjs";
import { database } from "./helpers.mjs";

globalThis.WebSocketRequestResponsePair ??= class {};
const ana = "a".repeat(32), ben = "b".repeat(32), cleo = "c".repeat(32),
  secrets = { [ana]: "1".repeat(64), [ben]: "2".repeat(64), [cleo]: "3".repeat(64) },
  names = { [ana]: "Ana", [ben]: "Ben", [cleo]: "Cléo" };

// A tournament on a fake Durable Object. `start`: false to stay in the room before the first round.
async function cup(t, { start = true } = {}) {
  t.mock.timers.enable({ apis: ["Date"], now: 1_800_000_000_000 });
  const db = database(), sockets = new Set(), sent = [];
  let alarm = null;
  const salon = new Salon({
    setWebSocketAutoResponse() {},
    getWebSockets: () => [...sockets],
    getWebSocketAutoResponseTimestamp: (ws) => ws.ping,
    waitUntil: (work) => { work.catch(assert.fail); },
    storage: { setAlarm: async (at) => { alarm = at; }, deleteAlarm: async () => { alarm = null; } },
  }, { DB: db });
  const post = (path, body) => new Request("http://localhost/api/" + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    read = async (res) => ({ status: res.status, ...(await res.json()) }),
    amis = async (who, action, more) => read(await serveFriends(post("amis", { token: secrets[who], action, ...more }), db, { contact: "http://localhost", send: async (...args) => { sent.push(args); return new Response(null, { status: 201 }); } })),
    open = async (who, more) => read(await serve(post("club", { token: who, action: "create", cup: true, name: names[who], kit: 0, friend: secrets[who], ...more }), db));
  for (const who of [ana, ben, cleo]) await amis(who, "create", { name: names[who] });
  await amis(ana, "add", { name: "Ben" });
  await amis(ben, "accept", { name: "Ana" });
  const first = await open(ana),
    { code } = first;
  const call = async (who, op) => read(await salon.fetch(post("club", { token: who, code, ...op })));
  const join = (who, more) => call(who, { action: "join", name: names[who], kit: 0, friend: secrets[who], ...more });
  const room = async () => JSON.parse((await db.prepare("SELECT data FROM rooms WHERE code = ?").bind(code).first())?.data ?? "null");
  const edit = async (change) => {
    const now = await room();
    change(now);
    await db.prepare("UPDATE rooms SET data = ?, version = version + 1 WHERE code = ?").bind(JSON.stringify(now), code).run();
  };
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
      if (++ticks % 100 === 0) for (const ws of sockets) ws.ping = new Date();
      if (alarm && Date.now() >= alarm) {
        alarm = null;
        await salon.alarm();
      }
    }
  };
  const table = { db, first, code, call, join, open, amis, room, edit, connect, cut, wait, sent, tick: (ms) => t.mock.timers.tick(ms) };
  if (!start) return table;
  await join(ben);
  const { version } = await call(ana, { action: "poll" });
  assert.equal((await call(ana, { action: "start", version })).status, 200);
  // Ana is about to play.
  await edit((r) => {
    delete r.curtain;
    Object.assign(r.game, { turn: 0, lead: 0, tracing: false });
    r.ready = Date.now();
    r.deadline = Date.now() + 60000;
  });
  return Object.assign(table, { a: await connect(ana), b: await connect(ben) });
}
// Their game ends now, `won` or not.
const finish = (won) => (room) => {
  const g = room.game;
  g.score = won ? [g.goal, 2] : [2, g.goal];
  g.lead = won ? 0 : 1;
  g.phase = "won";
  closeRound(g.cup, won);
};

test("On forme l’équipe à deux, sans enfant et avec un pseudo", async (t) => {
  const { first, call, join, open, room } = await cup(t, { start: false });
  assert.equal(first.status, 200);
  assert.deepEqual(first.game.players.map((p) => p?.bot ?? null), [false, true, null, true]);
  assert.equal(first.game.cup.teams.length, 16);
  const seen = async () => listing(await room(), Date.now(), 1e9);
  assert.deepEqual(await seen(), { host: "Ana", size: 2, map: "hasard", free: 1, cup: true });
  assert.equal((await open(ana, { friend: undefined })).status, 403);
  assert.equal((await join(ben, { friend: undefined })).status, 403);
  assert.match((await join(ben, { friend: secrets[ana] })).error, /équipier/);
  assert.equal((await join(ben, { kid: true })).status, 400);
  const { version } = await call(ana, { action: "poll" });
  for (const op of [{ fill: true }, { gaps: true }, {}]) assert.match((await call(ana, { action: "start", version, ...op })).error, /équipier/);
  const joined = await join(ben);
  assert.equal(joined.me, 2);
  assert.equal(await seen(), null, "complet, il quitte la liste");
  // One points, the other shoots.
  assert.deepEqual([0, 2].map((i) => joined.game.players[i].kit).sort(), [0, 2]);
  for (const action of ["teams", "swap", "seat"]) assert.equal((await call(ana, { action, version: joined.version, from: 0, to: 1, index: 1 })).status, 400);
  assert.equal((await call(ana, { action: "remove", index: 1, version: joined.version })).status, 400);
  assert.equal((await join(cleo)).error, "Le salon est complet.");
  const { game } = await call(ana, { action: "start", version: joined.version });
  assert.equal(game.phase, "jack");
  assert.notEqual(game.map, "masters");
});

test("« Au hasard » : un seul tirage, au lancement, et rien ne le dit avant", async (t) => {
  const { call, join, room } = await cup(t, { start: false });
  const poll = (who) => call(who, { action: "poll" });
  const lot = async (who) => call(who, { action: "lot", version: (await poll(who)).version });
  const dress = async (more) => call(ana, { action: "kit", name: "Ana", friend: secrets[ana], version: (await poll(ana)).version, ...more });
  const kits = (g) => [0, 2].map((i) => g.players[i].kit);
  assert.equal((await lot(ana)).game.lot, true);
  await join(ben);
  // However many times it is asked for, nothing moves in the room.
  const before = kits((await poll(ben)).game);
  for (let n = 0; n < 20; n++) assert.deepEqual(kits((await lot(n % 2 ? ana : ben)).game), before);
  // New boules leave the draw, a role picked by hand takes its place, even the one they had.
  assert.equal((await dress({ kit: before[0], boules: "inox" })).game.lot, true);
  assert.equal((await dress({ kit: before[0], picked: true })).game.lot, undefined);
  await lot(ben);
  const { version } = await poll(ana);
  const { game } = await call(ana, { action: "start", version });
  assert.equal(game.lot, "drawn");
  assert.deepEqual(kits(game).sort(), [0, 2]);
  assert.deepEqual(kits((await poll(ben)).game), kits(game));
  assert.equal((await lot(ana)).status, 400);
  assert.deepEqual(kits((await room()).game), kits(game));
});

test("Le tirage des rôles : une chance sur deux, refait à chaque tour, et des rôles choisis restent", () => {
  const given = [0.2, 0.8].map((random) => {
    const g = { phase: "lobby", lot: true, cup: drawCup(), players: [{ name: "Ana", kit: 0 }, null, { name: "Ben", kit: 2 }, null] };
    dealRound(g, () => random);
    const kits = [0, 2].map((i) => g.players[i].kit);
    closeRound(g.cup, true);
    g.phase = "won";
    // Un échange pendant la partie ne vaut plus une fois les rôles tirés à nouveau.
    g.players[0].role = 2 - g.players[0].kit;
    dealRound(g, () => 1 - random);
    assert.equal(g.lot, "drawn");
    assert.equal(g.players[0].role, undefined);
    assert.deepEqual([0, 2].map((i) => g.players[i].kit), [...kits].reverse());
    // Le même tirage peut redonner le même rôle.
    closeRound(g.cup, true);
    g.phase = "won";
    dealRound(g, () => 1 - random);
    assert.deepEqual([0, 2].map((i) => g.players[i].kit), [...kits].reverse());
    delete g.lot;
    closeRound(g.cup, true);
    g.phase = "won";
    dealRound(g, () => random);
    assert.equal(g.lot, undefined);
    assert.deepEqual([0, 2].map((i) => g.players[i].kit), [...kits].reverse());
    return kits;
  });
  assert.deepEqual(given, [[0, 2], [2, 0]]);
});

test("Entre deux tours, on choisit son rôle ou « Au hasard », comme dans le salon", async (t) => {
  const { call, edit, room } = await cup(t);
  const roles = (g) => [0, 2].map((i) => roleOf(g.players[i]));
  await edit(finish(true));
  const { version } = await call(ana, { action: "poll" });
  // Un rôle pris à la main donne l’autre à l’équipier, sans rien lui demander.
  for (const kit of [0, 2]) {
    const { game } = await call(ana, { action: "kit", kit, version });
    assert.deepEqual(roles(game), [kit, 2 - kit]);
    assert.equal(game.lot, undefined);
  }
  assert.equal((await call(ana, { action: "kit", kit: 1, version })).status, 400);
  // Ben était prêt : il le redit quand les rôles changent, pas quand rien ne change.
  await call(ben, { action: "again", version });
  await call(ana, { action: "kit", kit: 2, version });
  assert.equal((await room()).game.answers[2], true);
  const { game } = await call(ana, { action: "lot", version });
  assert.equal(game.lot, true);
  assert.equal(game.answers[2], null);
  assert.equal(game.phase, "won");
  await call(ana, { action: "again", version });
  const next = (await call(ben, { action: "again", version })).game;
  assert.equal(next.cup.round, 1);
  assert.equal(next.lot, "drawn");
  assert.deepEqual(roles(next).sort(), [0, 2]);
  assert.equal(stageOf(next), "Quart de finale en 7");
  // « Au hasard » reste, jusqu’à un choix à la main.
  await edit(finish(true));
  assert.equal((await room()).game.lot, "drawn");
  const fixed = (await call(ben, { action: "kit", kit: 0, version })).game;
  assert.equal(fixed.lot, undefined);
  await call(ana, { action: "again", version });
  const semi = (await call(ben, { action: "again", version })).game;
  assert.deepEqual(roles(semi), [2, 0]);
  assert.deepEqual([semi.players[0].kit, semi.lot, stageOf(semi)], [2, undefined, "Demi-finale en 13"]);
  assert.equal((await call(ana, { action: "lot", version: 0 })).status, 409);
});

test("Un joueur s’en va : la partie s’arrête d’elle-même, et repart quand les deux sont prêts", async (t) => {
  const { a, b, call, cut, connect, wait, room } = await cup(t);
  await cut(b);
  await wait(30);
  assert.ok(isHalted(a.state.game));
  const { seq } = a.state.game;
  await call(ana, { action: "halt", at: a.state.game.halt.at, yes: true });
  // Nobody can go on without the other, whatever the time.
  await wait(400);
  assert.equal(a.state.haltIn, null);
  assert.equal((await call(ana, { action: "halt", at: a.state.game.halt.at, yes: true, force: true })).status, 400);
  assert.equal((await room()).game.seq, seq);
  const back = await connect(ben);
  assert.ok(isHalted(back.state.game));
  await call(ben, { action: "halt", at: back.state.game.halt.at, yes: true });
  assert.ok(!isHalted(back.state.game));
  assert.ok(a.state.timeLeft > 55000);
});

test("Les deux ferment le jeu : trois semaines après, le tournoi les attend au même point", async (t) => {
  const { a, b, amis, cut, tick, connect, room, open } = await cup(t);
  const { seq, cup: before } = (await room()).game;
  await cut(a);
  await cut(b);
  tick(21 * 24 * 3600000);
  // Someone opens another room, which clears those that are too old.
  await open(cleo);
  const mine = await amis(ben, "list");
  assert.equal(mine.partie, null);
  assert.deepEqual(mine.tournois.map(({ cup, game, waiting, seat }) => [cup, game.replaceAll("\u00a0", " "), waiting, seat]), [[0, "Avec Ana · 0 à 0", false, ben]]);
  assert.deepEqual(offersOf(mine, []).length, 1);
  assert.equal(worthAsking(offersOf(mine, []), { local: true, played: 0 }), false);
  const back = await connect(ben);
  assert.equal(back.state.game.seq, seq);
  assert.ok(isHalted(back.state.game));
  assert.deepEqual(back.state.game.cup, before);
  back.close();
  tick(cupLife + 1000);
  assert.deepEqual((await amis(ben, "list")).tournois, []);
  await open(cleo);
  assert.equal(await room(), null);
});

test("Un tour gagné attend les deux joueurs, puis le suivant commence", async (t) => {
  const { a, b, call, cut, connect, edit, amis, wait } = await cup(t);
  await edit(finish(true));
  await cut(b);
  await wait(30);
  await call(ana, { action: "again" });
  await wait(60);
  assert.equal(a.state.game.phase, "won");
  assert.deepEqual((await amis(ana, "list")).tournois.map((one) => [one.cup, one.game]), [[1, "Avec Ben · Premier à 7"]]);
  await connect(ben);
  await call(ben, { action: "again" });
  await wait(1);
  assert.equal(a.state.game.phase, "jack");
  assert.equal(a.state.game.cup.round, 1);
  assert.deepEqual([0, 2].map((i) => a.state.game.players[i].name), ["Ana", "Ben"]);
});

test("Les deux joueurs partagent trois ralentis par tour", async (t) => {
  const { a, b, call, edit, wait } = await cup(t);
  // The boules of a shot have just stopped.
  const ask = async (shot, ...who) => {
    await edit((r) => {
      Object.assign(r.game, { phase: "play", turn: 0, last: { id: shot, k: 0, actor: 1, aim: { style: 2 }, before: [] } });
      r.landed = r.ready = Date.now();
      r.deadline = Date.now() + 60000;
    });
    const all = await Promise.all(who.map((token) => call(token, { action: "replay", shot })));
    return all.map((one) => one.status).sort();
  };
  // Asked for at the same moment, a shot costs one.
  assert.deepEqual(await ask(101, ana, ben), [200, 409]);
  assert.deepEqual(await ask(102, ben), [200]);
  for (const ws of [a, b]) assert.equal(replaysLeft(ws.state.game, ws.state.me), 1);
  assert.deepEqual(await ask(103, ana), [200]);
  assert.deepEqual(await ask(104, ana, ben), [409, 409]);
  await edit(finish(true));
  await call(ana, { action: "again" });
  await call(ben, { action: "again" });
  await wait(1);
  assert.equal(a.state.game.cup.round, 1);
  assert.equal(replaysLeft(a.state.game, 2), 3);
});

test("Abandonner met fin au tournoi pour les deux, et l’autre l’apprend", async (t) => {
  const { a, b, call, room, amis } = await cup(t);
  assert.deepEqual(await call(ana, { action: "leave" }), { status: 200, left: true });
  assert.equal(await room(), null);
  assert.equal(b.state.error, "Ana a abandonné le tournoi.");
  assert.equal(a.state.error, undefined);
  assert.deepEqual((await amis(ben, "list")).tournois, []);
});

test("Perdu : le tournoi n’est plus proposé, et la même équipe peut en refaire un", async (t) => {
  const { a, call, edit, amis, room, db, code, wait } = await cup(t);
  await edit(finish(false));
  assert.deepEqual((await amis(ana, "list")).tournois, []);
  await call(ana, { action: "again" });
  await call(ben, { action: "again" });
  await wait(1);
  assert.deepEqual([a.state.game.cup.round, a.state.game.cup.over, a.state.game.phase], [0, undefined, "jack"]);
  // Once lost, the room lives as long as any other.
  await edit(finish(false));
  await db.prepare("UPDATE rooms SET updated = ? WHERE code = ?").bind(Date.now() - ttl - 1, code).run();
  assert.equal((await call(ana, { action: "poll" })).status, 404);
  assert.ok(await room());
});

test("On prévient son équipier en cours de tournoi, et personne d’autre", async (t) => {
  const { amis, code } = await cup(t);
  await amis(ana, "add", { name: "Cléo" });
  await amis(cleo, "accept", { name: "Ana" });
  assert.equal((await amis(ana, "invite", { name: "Ben", code, seat: ana })).status, 200);
  assert.match((await amis(ana, "invite", { name: "Cléo", code, seat: ana })).error, /ne joue pas ce tournoi/);
});

test("Supprimer son pseudo efface aussi ses tournois", async (t) => {
  const { amis, room } = await cup(t);
  await amis(ben, "delete");
  assert.equal(await room(), null);
});

test("Cinq tournois en cours au plus", async (t) => {
  const { open } = await cup(t, { start: false });
  for (let i = 1; i < 5; i++) assert.equal((await open("abcdef"[i] + "0".repeat(31), { friend: secrets[ana] })).status, 200);
  assert.equal((await open("f".repeat(32), { friend: secrets[ana] })).status, 409);
});

for (const [maillot, kept] of [["maillot-prenom", true], ["maillot-de-foot", false]])
  test(`Le maillot voyage avec son joueur : ${maillot}`, async (t) => {
    const { join, room } = await cup(t, { start: false });
    await join(ben, { level: 1, maillot });
    assert.equal((await room()).game.players[2].maillot, kept ? maillot : undefined);
  });
for (const [sac, kept] of [["sac-cuir", true], ["sac-carbone", true], ["sac-vichy", true], ["sac-a-dos", false]])
  test(`La sacoche voyage avec son joueur : ${sac}`, async (t) => {
    const { join, room } = await cup(t, { start: false });
    await join(ben, { level: 1, sac });
    assert.equal((await room()).game.players[2].sac, kept ? sac : undefined);
  });
