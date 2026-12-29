import test from "node:test";
import assert from "node:assert/strict";
import { askTime, detailOf, isReplayed, looksOf, mayReplay, perTeam, replaysLeft, replayTime, shownAt, timeAt, waitOf } from "../lib/replay.mjs";
import { automatic, automaticCircle, bot, isLive, lobby, perform, start, startKid, turnTime } from "../lib/game.mjs";
import { isShot, simulate } from "../lib/physics.mjs";
import { serve } from "../lib/service.mjs";
import { database } from "./helpers.mjs";

// A game against computers, stopped right after a shot that `wanted` accepts.
function shot(wanted = () => true) {
  for (let k = 0; k < 400; k++) {
    const g = lobby(2, "port", 13);
    g.players = g.players.map((_, i) => bot(i));
    start(g);
    g.players[0] = { ...g.players[0], bot: false };
    for (let i = 0; i < 40 && isLive(g); i++) {
      perform(g, g.tracing ? { action: "circle", spot: automaticCircle() } : { action: "throw", aim: automatic(g) }, g.turn);
      if (g.last?.k !== 3 && g.last && isShot(g.last.aim.style) && wanted(g)) return g;
    }
  }
  throw new Error("Aucun tir trouvé.");
}
const ask = (g, seat = 0) => perform(g, { action: "replay", shot: g.last.id }, seat);

test("Un ralenti montre le tir sans rien changer au jeu", () => {
  const g = shot(),
    before = structuredClone(g);
  assert.ok(mayReplay(g, 0));
  ask(g);
  assert.ok(isReplayed(g));
  assert.deepEqual([g.replays, g.replay], [[1, 0, 0, 0], { id: g.last.id, by: 0 }]);
  const after = structuredClone(g);
  for (const one of [before, after]) {
    delete one.replays;
    delete one.replay;
  }
  assert.deepEqual(after, before);
  // Seen once is enough, and only for the last shot.
  assert.throws(() => ask(g));
});

test("Trois ralentis par équipe, partagés, pour toute la partie", () => {
  const g = shot();
  g.players[2].bot = false;
  // Whoever asks, the whole team has one less.
  [0, 2, 0].forEach((seat, i) => {
    delete g.replay;
    ask(g, seat);
    assert.deepEqual([0, 1, 2, 3].map((n) => replaysLeft(g, n)), [2 - i, perTeam, 2 - i, perTeam]);
  });
  delete g.replay;
  for (const seat of [0, 2]) assert.throws(() => ask(g, seat));
  // A game started when each player had three.
  assert.equal(replaysLeft({ replays: [3, 0, 2, 1] }, 2), 0);
  // Three players share them too.
  assert.equal(replaysLeft({ replays: [1, 0, 0, 0, 1, 0] }, 2), 1);
  // A computer never asks, and no longer waits.
  assert.equal(mayReplay(g, 1), false);
  assert.equal(waitOf(g), 0);
  g.players[1].bot = false;
  assert.ok(mayReplay(g, 1));
  assert.ok(waitOf(g) > askTime);
  // The next mène keeps the count, the return game starts again.
  g.phase = "end";
  perform(g, { action: "next" }, 0);
  assert.equal(replaysLeft(g, 0), 0);
  g.phase = "won";
  perform(g, { action: "again" }, g.host);
  assert.equal(replaysLeft(g, 0), perTeam);
});

test("Ni pour une boule pointée, ni pour un enfant", () => {
  const g = shot();
  g.last.aim.style = 0;
  assert.throws(() => ask(g));
  g.last.aim.style = 2;
  assert.ok(mayReplay(g, 0));
  g.players[0].kid = true;
  assert.equal(mayReplay(g, 0), false);
  const child = startKid("port");
  child.last = g.last;
  assert.equal(mayReplay(child, 0), false);
});

test("Le ralenti dit ce qui s’est passé", () => {
  const read = (g) => detailOf(g.last, simulate(g.last, "fine"));
  // The boule it was aimed at takes the blow, and leaves.
  const { last: hit, balls } = shot((g) => g.last.call === "carreau" && read(g).text.startsWith("En plein fer")),
    { target } = detailOf(hit, simulate(hit, "fine")),
    now = balls.find((p) => p.id === target.id);
  assert.ok(!now || Math.hypot(now.x - target.x, now.z - target.z) > 0.1);
  assert.match(read(shot((g) => !g.last.hit)).text, /^Raté de \d/);
  // Filmed closer, the throw stays the same.
  const { last } = shot();
  assert.deepEqual(simulate(last, "fine").end, simulate(last, true).end);
});

test("Le ralenti dure le même temps pour tous les tirs", () => {
  for (const [at, duration] of [[0.2, 1], [1, 2], [1.6, 8]]) {
    const looks = looksOf(at, duration);
    assert.equal(looks.at(-1).keys.at(-1)[0], replayTime);
    looks.forEach((look, i) => {
      assert.equal(look.from, i ? looks[i - 1].keys.at(-1)[0] : 0);
      let last = -1;
      for (let ms = look.from; ms <= look.keys.at(-1)[0]; ms += 50) {
        const t = timeAt(look, ms);
        assert.ok(t >= last && t >= 0 && t <= duration);
        last = t;
      }
      // The blow is seen, at its moment.
      assert.ok(Math.abs(timeAt(look, shownAt(look, at)) - at) < 1e-9);
    });
  }
});

test("En ligne, le ralenti arrête la partie pour tout le monde", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: 1_800_000_000_000 });
  const db = database(),
    [ana, ben] = ["a".repeat(32), "b".repeat(32)],
    send = async (token, op) => {
      const res = await serve(new Request("http://localhost/api/club", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, ...op }) }), db);
      return { status: res.status, ...(await res.json()) };
    },
    { code } = await send(ana, { action: "create", size: 1, name: "Ana" });
  await send(ben, { action: "join", code, name: "Ben" });
  let s = await send(ana, { action: "poll", code });
  s = await send(ana, { action: "start", code, version: s.version });
  for (const token of [ana, ben]) await send(token, { action: "here", code, version: s.version });
  const turn = async (op) => {
    t.mock.timers.tick(s.readyIn + 1);
    const token = s.game.turn ? ben : ana;
    s = await send(token, { ...op, code, version: s.version });
    assert.equal(s.status, 200);
  };
  const isShotOver = () => s.game.last && s.game.last.k !== 3 && isShot(s.game.last.aim.style);
  for (let i = 0; i < 80 && !(isShotOver() && s.game.phase === "play"); i++) {
    if (s.game.phase === "end") {
      t.mock.timers.tick(s.readyIn + 5000);
      await send(ana, { action: "next", code });
      s = await send(ben, { action: "next", code });
      continue;
    }
    if (s.game.tracing) await turn({ action: "circle", spot: automaticCircle() });
    else {
      const g = structuredClone(s.game);
      if (g.phase === "play") g.call = true;
      await turn({ action: "throw", aim: automatic(g) });
    }
  }
  assert.ok(isShotOver());
  const id = s.game.last.id,
    request = { action: "replay", code, shot: id };
  // Not while the boules roll.
  assert.equal((await send(ana, request)).status, 409);
  t.mock.timers.tick(s.readyIn + 500);
  // An older version does not matter.
  const seen = await send(ana, { ...request, version: 1 });
  assert.equal(seen.status, 200);
  assert.deepEqual([seen.game.replays, seen.game.replay], [[1, 0], { id, by: 0 }]);
  assert.ok(seen.readyIn >= replayTime);
  assert.equal(seen.timeLeft, seen.readyIn + turnTime(seen.game) * 1000);
  assert.equal((await send(ben, request)).status, 409);
  const throws = () => send(seen.game.turn ? ben : ana, { action: "throw", aim: automatic(seen.game), code, version: seen.version });
  assert.equal((await throws()).status, 400);
  t.mock.timers.tick(replayTime + 100);
  const next = await throws();
  assert.equal(next.status, 200);
  // Too late for the shot before, or once a while has passed.
  assert.equal((await send(ben, request)).status, 409);
});
