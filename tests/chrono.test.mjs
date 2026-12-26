import test from "node:test";
import assert from "node:assert/strict";
import { serve } from "../lib/service.mjs";
import {
  automatic, automaticCircle, autoplay, bot, chronoOf, handOver, isLive, lobby, perform, ranking, start, throwBall, turnTime,
} from "../lib/game.mjs";
import { sweetSpot, dist } from "../lib/physics.mjs";
import { tracing } from "../lib/circle.mjs";
import { database } from "./helpers.mjs";

const ana = "a".repeat(32), ben = "b".repeat(32);
const person = (name) => ({ name, kit: 1, bot: false });
// One against one, the jack on the ground and Ana's or Ben's boule to come.
function duel(chrono) {
  const g = { ...lobby(1, "port", 7), chrono };
  g.players = [person("Ana"), person("Ben")];
  start(g, 0);
  perform(g, { action: "circle", spot: automaticCircle() }, g.turn);
  while (g.phase === "jack") throwBall(g, automatic(g));
  return g;
}

test("Le chrono ne vaut que 20 s, et seulement pour les boules", () => {
  assert.equal(chronoOf(20), 20);
  for (const n of [undefined, null, 60, 1, "20", {}]) assert.equal(chronoOf(n), undefined);
  assert.equal(turnTime({ phase: "jack", chrono: 20 }), 60);
  assert.equal(turnTime({ phase: "play", chrono: 20 }), 20);
  assert.equal(turnTime({ phase: "play" }), 60);
  assert.deepEqual([handOver({ chrono: 20 }), handOver({})], [10, 30]);
});
test("Hors délai, l’ordi lance une boule moyenne : ni parfaite, ni ratée exprès", () => {
  for (let i = 0; i < 40; i++) {
    const g = duel(20),
      aim = automatic(g, Math.random, { average: true }),
      off = Math.abs(aim.error - sweetSpot(1, aim.style, dist(aim)));
    // Club level, whose errors go from 0 to 9 % (at the usual pace of the needle).
    assert.ok(Math.abs(aim.line) > 0.02 && Math.abs(aim.line) < 0.09, `${aim.line}`);
    assert.ok(off > 0.02 && off < 0.09, `${off}`);
  }
});
test("Tout le monde sait quand l’ordi a joué à la place de quelqu’un, et pourquoi", () => {
  const g = duel(20), actor = g.turn;
  autoplay(g);
  assert.deepEqual([g.last.actor, g.last.standIn, g.deeds[actor].boules], [actor, "time", 0]);
  autoplay(g, { away: true });
  assert.equal(g.last.standIn, "away");
  throwBall(g, automatic(g));
  assert.equal(g.last.standIn, undefined);
  // A computer that plays its own turn stands in for nobody.
  const h = duel();
  h.players[h.turn] = bot(h.turn);
  autoplay(h);
  assert.equal(h.last.standIn, undefined);
  assert.ok(ranking(h).length <= 1);
});
async function table(t, chrono) {
  t.mock.timers.enable({ apis: ["Date"], now: 1_800_000_000_000 });
  const db = database();
  const call = async (token, op) => {
    const res = await serve(
      new Request("http://localhost/api/club", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, ...op }),
      }),
      db,
    );
    return res.json();
  };
  const { code } = await call(ana, { action: "create", size: 1, name: "Ana", chrono });
  const poll = (token) => call(token, { action: "poll", code });
  // Both stay connected.
  const wait = async (seconds) => {
    for (let i = 0; i < seconds; i++) {
      t.mock.timers.tick(1000);
      await poll(ana);
      await poll(ben);
    }
    return poll(ana);
  };
  let s = await call(ben, { action: "join", code, name: "Ben" });
  await call(ana, { action: "start", code, version: s.version });
  // Both see the terrain at once.
  await call(ana, { action: "here", code });
  await call(ben, { action: "here", code });
  s = await poll(ana);
  const act = async (op) => {
    s = await poll(ana);
    return call(s.game.turn ? ben : ana, { code, version: s.version, ...op });
  };
  return { s, act, wait, poll };
}
test("En ligne, le rond et le cochonnet gardent 60 s, puis chaque boule a 20 s", async (t) => {
  const { s, act, wait } = await table(t, 20);
  assert.equal(s.game.chrono, 20);
  assert.ok(tracing(s.game));
  assert.equal(s.timeLeft, 60000);
  let now = await wait(30);
  assert.ok(tracing(now.game), "Le temps de la roulette et du rond n’est pas compté");
  now = await act({ action: "circle", spot: { x: 0, z: 0 } });
  while (now.game.phase === "jack") {
    assert.ok(now.timeLeft - now.readyIn === 60000);
    const { game } = now;
    now = await act({ action: "throw", aim: { x: -game.origin.x, z: 8, style: 0, error: 0 } });
    if (now.game.phase === "jack") await wait(6);
  }
  assert.equal(now.timeLeft - now.readyIn, 20000);
  const { version } = now;
  await wait(Math.ceil(now.readyIn / 1000));
  now = await wait(18);
  assert.equal(now.version, version, "Le joueur a ses 20 s");
  now = await wait(3);
  assert.equal(now.version, version + 1);
  assert.equal(now.game.last.standIn, "time");
  assert.ok(!isLive(now.game) || now.timeLeft - now.readyIn === 20000);
});
test("Sans le chrono, une boule garde 60 s en ligne", async (t) => {
  const { s } = await table(t, 5);
  assert.equal(s.game.chrono, undefined);
});
