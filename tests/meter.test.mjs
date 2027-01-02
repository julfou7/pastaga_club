import test from "node:test";
import assert from "node:assert/strict";
import * as G from "../lib/game.mjs";
import { serveAudit } from "../lib/audit.mjs";
import { cleanPlay, createMeter, isMeasured, throwKeys } from "../lib/meter.mjs";
import { mostPerDay } from "../lib/audit.mjs";
import { database } from "./helpers.mjs";

const about = { version: "abc123def456", device: "tel", sound: [1, 0, 1] },
  person = (name, kit = 1) => ({ name, kit, bot: false }),
  of = (row, key) => row[throwKeys.indexOf(key)],
  post = (body) => new Request("http://jeu/api/dede", { method: "POST", body: JSON.stringify(body) });
function dice(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}
function game(players, more = {}) {
  const g = { ...G.lobby(players.length / 2, "candou", 7, "club"), ...more };
  g.players = players;
  return G.start(g, 0);
}
// Joue la partie jusqu'au bout. `each` reçoit chaque nouvel état, comme un écran.
function finish(g, each, random = dice(7)) {
  for (let i = 0; i < 2000 && g.phase !== "won"; i++) {
    if (g.phase === "end") G.begin(g);
    else G.throwBall(g, G.automatic(g, random), random);
    each(g);
  }
}

test("Contre un ordi, seules les boules de la personne sont comptées, avec toutes les mènes", () => {
  const g = game([person("Zoé"), G.bot(1)]),
    meter = createMeter({ me: 0, local: true });
  let mine = 0, mènes = 0;
  meter.note(g);
  finish(g, () => {
    if (g.last?.k !== 3 && g.last?.actor === 0) mine++;
    if (g.result && g.phase !== "jack") mènes++;
    meter.note(g);
    meter.note(structuredClone(g)); // un même état affiché deux fois
  });
  const play = meter.take(about);
  assert.equal(play.throws.length, mine);
  assert.equal(play.ends.length, mènes);
  assert.deepEqual([play.first, play.lead, play.people, play.mode, play.level, play.map, play.drawn], [1, 1, 1, "local", "club", "candou", 0]);
  assert.deepEqual(play.end.score, [g.score[g.lead], g.score[1 - g.lead]]);
  assert.equal(play.end.won, +(g.lead === 0));
  assert.deepEqual(cleanPlay(JSON.parse(JSON.stringify(play))), play);
  assert.ok(!JSON.stringify(play).includes("Zoé"));
  assert.equal(meter.take(about), null);
});

test("En ligne, chaque appareil compte les siennes, et un seul compte la partie", () => {
  const g = game([person("A"), person("B")], { anywhere: true }),
    meters = [0, 1].map((me) => createMeter({ me, local: false })),
    thrown = [0, 0];
  const note = () => meters.forEach((m) => m.note(g));
  note();
  finish(g, () => {
    if (g.last && g.last.k !== 3) thrown[g.last.actor]++;
    note();
  });
  const [a, b] = meters.map((m) => m.take(about));
  assert.deepEqual([a.throws.length, b.throws.length], thrown);
  assert.deepEqual([a.lead, b.lead, a.drawn], [1, 0, 1]);
  assert.ok(a.ends.length);
  assert.equal(b.ends.length, 0);
  assert.equal(a.end.won + b.end.won, 1);
});

test("Une boule jouée par l'ordi à la place d'un joueur n'est pas la sienne", () => {
  const g = game([person("A"), G.bot(1)], { map: "candou" }),
    meter = createMeter({ me: 0, local: true });
  g.tracing = false;
  meter.note(g);
  G.autoplay(g);
  meter.note(g);
  g.turn = 0;
  G.autoplay(g);
  meter.note(g);
  const play = meter.take(about);
  assert.equal(play.throws.length, 0);
  assert.equal(play.late, 2);
});

test("Une page rechargée ne compte pas deux fois ce qui était joué", () => {
  const g = game([person("A"), G.bot(1)]),
    random = dice(3);
  while (!(g.phase === "play" && g.last?.k !== 3 && g.last?.actor === 0)) {
    if (g.phase === "end") G.begin(g);
    else G.throwBall(g, G.automatic(g, random), random);
  }
  const meter = createMeter({ me: 0, local: true });
  meter.note(g);
  assert.equal(meter.take(about), null);
});

test("Le vote et le tir forcé suivent leur boule, même quand la suivante est votée aussi", () => {
  const g = game([person("A", 0), person("C"), person("B", 2), person("D")]),
    meter = createMeter({ me: 2, local: false });
  Object.assign(g, { phase: "play", tracing: false, turn: 0, call: false, origin: { x: 0, z: 1.05 } });
  g.balls = [{ id: 1, k: 3, player: 0, x: 0, z: 8 }, { id: 2, k: 1, player: 1, x: 0.1, z: 7.8 }];
  g.seq = 2;
  meter.note(g);
  G.perform(g, { action: "call", shoot: false }, 0);
  meter.note(g);
  G.perform(g, { action: "call", shoot: null }, 2);
  G.perform(g, { action: "call", shoot: true }, 2);
  assert.equal(G.forcerOf(g), 2);
  meter.note(g);
  // Un tir dans le vide : la même équipe rejoue, et vote encore.
  G.throwBall(g, { x: 1.5, z: 7.8, style: 2, error: 0, line: 0 });
  assert.ok(G.isAsked(g));
  meter.note(g);
  const [row] = meter.take(about).throws;
  assert.equal(of(row, "forcee"), 1);
  assert.equal(of(row, "vote"), 1 + 4 + 16);
  assert.equal(of(row, "touche"), 0);
  assert.equal(of(row, "avant"), -1);
});

test("Ni enfant, ni épreuve en solo", () => {
  const g = game([person("A"), person("B")]);
  assert.ok(isMeasured(g));
  assert.ok(!isMeasured(game([person("A"), { ...person("L’enfant"), kid: true }])));
  assert.ok(!isMeasured(G.startKid("candou")));
  assert.ok(!isMeasured({ ...g, tir: {} }));
  assert.ok(!isMeasured({ ...g, defi: {} }));
  const meter = createMeter({ me: 0, local: true });
  meter.note(G.startKid("candou", true));
  assert.equal(meter.take(about), null);
});

test("Le serveur garde la partie sans rien de plus, avec ou sans phrases, et refuse le reste", async () => {
  const db = database(),
    g = game([person("Zoé"), G.bot(1)]),
    meter = createMeter({ me: 0, local: true }),
    rows = async () => (await db.prepare("SELECT * FROM parties WHERE ?=1").bind(1).all()).results;
  meter.note(g);
  finish(g, meter.note);
  const play = meter.take(about),
    day = 86400000;
  assert.equal((await serveAudit(post({ play: { ...play, name: "Zoé" } }), db, 20000 * day)).status, 204);
  assert.equal((await serveAudit(post({ mode: "local", first: true, lines: { "trou-1": [1, 0, 0] }, play }), db, 20000 * day)).status, 204);
  assert.deepEqual((await rows()).map((r) => [r.day, JSON.parse(r.data)]), [[20000, play], [20000, play]]);
  for (const wrong of [{ map: "<b>" }, { version: "Zoé" }, { throws: [["Zoé"]] }, { throws: [[9, ...play.throws[0].slice(1)]] }, { sound: "111" }, { level: ["club"] }, { people: 1e9 }, { end: { score: [13, "x"] } }])
    assert.equal((await serveAudit(post({ play: { ...play, ...wrong } }), db, 20000 * day)).status, 400);
  // Un vieux jeu encore ouvert n'envoie que les phrases.
  assert.equal((await serveAudit(post({ mode: "local", first: true, lines: { "trou-1": [1, 0, 0] } }), db, 20000 * day)).status, 204);
  assert.equal((await rows()).length, 2);
  for (let i = 0; i < mostPerDay; i++) await serveAudit(post({ play }), db, 20000 * day);
  assert.equal((await rows()).length, mostPerDay);
  await serveAudit(post({ play }), db, 20100 * day);
  assert.equal((await rows()).length, 1);
});

test("L’envoi ordinaire garde le résumé sans modèle ni identifiant supplémentaire", async () => {
  const db = database(), meter = createMeter({ me: 0, local: true });
  meter.note(game([person("Zoé"), G.bot(1)]));
  const render = { platform: "ios", intros: 1, losses: 0, frames: [[0,0,1000,0,0,50,0,0,0,0,0,50]] };
  const play = meter.take({ ...about, render: { ...render, model: "interdit", userAgent: "interdit" } });
  assert.equal((await serveAudit(post({play}), db, 20000 * 86400000)).status, 204);
  const data = (await db.prepare("SELECT data FROM parties WHERE ?=1").bind(1).all()).results;
  assert.deepEqual(data.map(r => JSON.parse(r.data).render), [render]);
  assert.equal(meter.take(about), null);
});
