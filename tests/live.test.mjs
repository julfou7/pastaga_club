import test from "node:test";
import assert from "node:assert/strict";
import { follow } from "../lib/live.mjs";

function page(t, { up = true, poll = async () => ({ version: 1 }) } = {}) {
  t.mock.timers.enable({ apis: ["setTimeout", "setInterval"] });
  t.mock.method(Math, "random", () => 0.5);
  const events = {}, sockets = [], log = { polls: 0, got: [], reacted: [], told: [], typed: [], shown: [], gone: null, trouble: 0 };
  const net = { up, answers: true };
  globalThis.document = {
    hidden: false,
    addEventListener: (n, f) => { events[n] = f; },
    removeEventListener: (n) => { delete events[n]; },
  };
  globalThis.addEventListener = (n, f) => { events[n] = f; };
  globalThis.removeEventListener = (n) => { delete events[n]; };
  globalThis.location = { origin: "https://jeu.test" };
  globalThis.WebSocket = class {
    constructor(url) {
      Object.assign(this, { url, sent: [] });
      sockets.push(this);
      setTimeout(() => (net.up ? this.onopen?.() : this.onclose?.()), 10);
    }
    send(m) {
      this.sent.push(m);
      if (net.answers)
        setTimeout(() => this.onmessage?.({ data: m === "ping" ? "pong" : JSON.stringify(net.state ?? { version: 1 }) }), 10);
    }
    close() { this.closed = true; }
  };
  const room = { code: "ABCDEF", token: "a".repeat(32), version: 1 };
  const { stop, react, say, type, point } = follow({
    current: () => room,
    poll: async () => { log.polls++; return poll(); },
    receive: (s) => log.got.push(s),
    reacted: (by, id) => log.reacted.push([by, id]),
    told: (by, text) => log.told.push([by, text]),
    typed: (by, typing) => log.typed.push([by, typing]),
    shown: (by, spot) => log.shown.push([by, spot]),
    gone: (m) => { log.gone = m; },
    trouble: () => { log.trouble++; },
  });
  const wait = async (ms) => {
    for (let i = 0; i < ms; i += 10) {
      t.mock.timers.tick(10);
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    }
  };
  return { net, events, sockets, room, log, wait, stop, react, say, type, point };
}
const hellos = (ws) => ws.sent.filter((m) => m !== "ping").length;

test("Connecté, le jeu ne demande plus rien au serveur", async (t) => {
  const { sockets, log, wait, stop } = page(t);
  await wait(120000);
  assert.equal(sockets.length, 1);
  assert.equal(sockets[0].url, "wss://jeu.test/api/club?salon=ABCDEF");
  assert.equal(hellos(sockets[0]), 1);
  assert.equal(log.polls, 0);
  stop();
  assert.ok(sockets[0].closed);
});

test("Une connexion morte est remplacée sans attendre sa fermeture", async (t) => {
  const { net, sockets, wait, stop } = page(t);
  await wait(1000);
  net.answers = false;
  await wait(15000);
  net.answers = true;
  await wait(3000);
  assert.ok(sockets.length >= 2);
  assert.equal(hellos(sockets.at(-1)), 1);
  stop();
});

test("Sans connexion possible, le jeu redemande l’état puis se tait au retour", async (t) => {
  const { net, log, wait, stop } = page(t, { up: false });
  await wait(20000);
  assert.ok(log.polls >= 5);
  net.up = true;
  await wait(31000);
  const { polls } = log;
  await wait(20000);
  assert.equal(log.polls, polls);
  stop();
});

test("Hors ligne, les essais s’espacent et le joueur est prévenu une fois", async (t) => {
  const { log, wait, stop } = page(t, { up: false, poll: async () => { throw new Error("réseau"); } });
  await wait(300000);
  assert.ok(log.polls < 20);
  assert.equal(log.trouble, 1);
  stop();
});

test("Si un tour finit sans nouvelle, le jeu demande ce qui se passe", async (t) => {
  const { net, sockets, wait, stop } = page(t);
  net.state = {
    version: 1, readyIn: 2000, timeLeft: 62000,
    game: { phase: "play", turn: 0, players: [{ bot: true }] },
  };
  await wait(4000);
  assert.equal(hellos(sockets[0]), 1);
  await wait(2000);
  assert.equal(hellos(sockets[0]), 2);
  stop();
});

test("Un téléphone qui se rallume vérifie aussitôt sa connexion", async (t) => {
  const { events, sockets, wait, stop } = page(t);
  await wait(1000);
  events.visibilitychange();
  assert.equal(hellos(sockets[0]), 2);
  stop();
});

test("Un joueur retiré du salon ne se reconnecte pas", async (t) => {
  const { net, log, sockets, wait } = page(t);
  net.state = { status: 403, error: "Tu as quitté le salon." };
  await wait(60000);
  assert.equal(log.gone, "Tu as quitté le salon.");
  assert.equal(sockets.length, 1);
});

test("Une réaction passe par la connexion ouverte, sans requête", async (t) => {
  const { net, sockets, log, wait, stop, react } = page(t);
  assert.equal(react("rire"), false);
  await wait(100);
  const got = log.got.length;
  net.state = { react: "pouce", by: 1 };
  assert.equal(react("rire"), true);
  assert.equal(sockets[0].sent.at(-1), '{"react":"rire"}');
  await wait(100);
  assert.deepEqual(log.reacted, [[1, "pouce"]]);
  assert.equal(log.got.length, got);
  assert.equal(log.polls, 0);
  stop();
  assert.equal(react("rire"), false);
});

test("Un message écrit passe par la même connexion", async (t) => {
  const { net, sockets, log, wait, stop, say } = page(t);
  assert.equal(say("Salut"), false);
  await wait(100);
  assert.equal(JSON.parse(sockets[0].sent[0]).chat, true);
  const got = log.got.length;
  net.state = { say: "Bien joué", by: 1 };
  assert.equal(say("Salut"), true);
  assert.equal(sockets[0].sent.at(-1), '{"say":"Salut"}');
  await wait(100);
  assert.deepEqual(log.told, [[1, "Bien joué"]]);
  assert.equal(log.got.length, got);
  stop();
});

test("Dire qu’on écrit passe par la même connexion, sans toucher à l’état de la partie", async (t) => {
  const { net, sockets, log, wait, stop, type } = page(t);
  assert.equal(type(true), false);
  await wait(30);
  assert.equal(JSON.parse(sockets[0].sent[0]).typists, true);
  const states = log.got.length;
  net.state = { typing: true, by: 1 };
  assert.equal(type(true), true);
  assert.equal(sockets[0].sent.at(-1), '{"typing":true}');
  await wait(20);
  net.state = { typing: false, by: 1 };
  type(false);
  await wait(20);
  assert.deepEqual(log.typed, [[1, true], [1, false]]);
  assert.equal(log.got.length, states);
  stop();
});

test("Un endroit montré passe par la connexion ouverte, sans toucher à l’état de la partie", async (t) => {
  const { net, sockets, log, wait, stop, point } = page(t),
    spot = { x: 0.2, z: 8, shoot: false };
  assert.equal(point(spot), false);
  await wait(30);
  assert.equal(JSON.parse(sockets[0].sent[0]).spots, true);
  const states = log.got.length;
  net.state = { spot, by: 2 };
  assert.equal(point(spot), true);
  await wait(20);
  assert.deepEqual(log.shown, [[2, spot]]);
  assert.equal(log.got.length, states);
  stop();
});

test("Un salon laissé de côté le dit au serveur, une partie en cours non", async (t) => {
  const { events, sockets, room, wait, stop } = page(t);
  room.game = { phase: "lobby" };
  await wait(100);
  const said = () => sockets[0].sent.filter((m) => m !== "ping").map((m) => JSON.parse(m).hidden);
  document.hidden = true;
  events.visibilitychange();
  await wait(100);
  document.hidden = false;
  events.visibilitychange();
  await wait(100);
  assert.deepEqual(said(), [false, true, false]);
  room.game = { phase: "play", turn: 0, players: [{}] };
  document.hidden = true;
  events.visibilitychange();
  assert.equal(said().length, 3);
  stop();
});
