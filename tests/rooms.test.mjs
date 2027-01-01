import test from "node:test";
import assert from "node:assert/strict";
import { era } from "../lib/stats.mjs";
import { isAsked } from "../lib/game.mjs";
import { serve, view } from "../lib/service.mjs";
import { database } from "./helpers.mjs";

const ana = "a".repeat(32), ben = "b".repeat(32), eve = "e".repeat(32);

async function table(t, options = {}) {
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
    return { status: res.status, ...(await res.json()) };
  };
  const { code } = await call(ana, { action: "create", size: 2, name: "Ana", ...options });
  await call(ben, { action: "join", code, name: "Ben" });
  const poll = (token) => call(token, { action: "poll", code });
  // Seconds go by while only the given players keep polling.
  const wait = async (seconds, ...present) => {
    for (let i = 0; i < seconds; i++) {
      t.mock.timers.tick(1000);
      for (const token of present) await poll(token);
    }
  };
  // Ana and Ben are alone in their teams; reach a turn that belongs to `token`.
  const start = async () => {
    const { version } = await poll(ana);
    await call(ana, { action: "start", fill: true, code, version });
    // Both see the terrain at once.
    for (const token of [ana, ben]) await call(token, { action: "here", code });
  };
  const turnOf = async (token) => {
    for (let i = 0; i < 400; i++) {
      const s = await poll(token);
      if (s.game.phase === "end")
        await call(ana, { action: "next", code, version: s.version });
      else if (s.game.turn === s.me && !s.readyIn) return s;
      else if (!s.readyIn && s.game.turn === (await poll(ana)).me)
        await call(ana, {
          action: "throw", code, version: s.version,
          aim: { x: 0, z: s.game.phase === "jack" ? 8 : 4, style: 0, error: 0 },
        });
      await wait(1, ana, ben);
    }
    assert.fail("Le tour attendu n’arrive jamais.");
  };
  return { call, poll, wait, start, turnOf, code };
}

test("Un joueur qui rouvre le lien retrouve sa place en pleine partie", async (t) => {
  const { call, start, wait, code } = await table(t);
  await start();
  await wait(40, ana);
  const back = await call(ben, { action: "join", code, name: "Ben" });
  assert.equal(back.status, 200);
  assert.equal(back.me, 1);
  assert.equal(back.game.players[1].name, "Ben");
  assert.equal(back.away[1], false);
  const stranger = await call(eve, { action: "join", code, name: "Eve" });
  assert.equal(stranger.status, 400);
});

test("Un joueur présent garde tout son temps", async (t) => {
  const { turnOf, start, wait, poll } = await table(t);
  await start();
  const { version, timeLeft } = await turnOf(ben);
  const full = Math.floor(timeLeft / 1000) - 1;
  assert.ok(full > 25);
  await wait(full, ana, ben);
  assert.equal((await poll(ana)).version, version);
  await wait(3, ana, ben);
  assert.ok((await poll(ana)).version > version);
});

test("L’ordi joue vite à la place d’un joueur absent, sans prendre sa place", async (t) => {
  const { turnOf, start, wait, poll } = await table(t);
  await start();
  const { version } = await turnOf(ben);
  // The stored presence can be 8 s old, so the 25 s absence is seen after 17 to 25 s of silence.
  await wait(16, ana);
  assert.equal((await poll(ana)).version, version);
  await wait(12, ana);
  const after = await poll(ana);
  assert.ok(after.version > version);
  assert.equal(after.away[1], true);
  assert.equal(after.game.players[1].bot, false);
});

test("Signaler sa présence ne périme pas le coup en préparation", async (t) => {
  const { call, turnOf, start, wait, code } = await table(t);
  await start();
  const { version, game } = await turnOf(ben);
  await wait(20, ana, ben);
  const played = await call(ben, {
    action: "throw", code, version,
    aim: { x: 0, z: 8, style: 0, error: 0 },
  });
  assert.equal(played.status, 200);
  assert.ok(played.game.seq > game.seq);
});

test("En ligne, chacun a son rôle et l’ordi remplaçant le garde", async (t) => {
  const { call, poll, start, code } = await table(t);
  const kits = (s) => s.game.players.map((p) => p && p.kit);
  // Ben moves to Ana's team, where the pointeur role is already hers.
  let s = await poll(ben);
  s = await call(ben, { action: "seat", index: 2, code, version: s.version });
  assert.deepEqual(kits(s), [0, null, 2, null]);
  s = await call(ben, { action: "kit", kit: 0, name: "Ben", code, version: s.version });
  assert.deepEqual(kits(s), [2, null, 0, null]);
  await start();
  await call(ana, { action: "leave", code });
  s = await poll(ben);
  assert.equal(s.game.players[0].bot, true);
  assert.deepEqual(kits(s), [2, 0, 0, 2]);
});

// Ana is the pointeur and Ben the tireur, before a boule where the other team has the point.
async function toDecide(t) {
  const { call, poll, start, wait, code } = await table(t);
  let s = await poll(ben);
  await call(ben, { action: "seat", index: 2, code, version: s.version });
  await start();
  for (let i = 0; i < 400; i++) {
    s = await poll(ana);
    if (s.game.phase === "end")
      await call(ana, { action: "next", code, version: s.version });
    else if (!s.readyIn && s.game.turn === 0 && isAsked(s.game)) break;
    else if (!s.readyIn && [0, 2].includes(s.game.turn))
      await call(s.game.turn ? ben : ana, {
        action: "throw", code, version: s.version,
        aim: { x: 0, z: s.game.phase === "jack" ? 8 : 4, style: 0, error: 0 },
      });
    await wait(1, ana, ben);
  }
  assert.equal(s.game.turn, 0);
  const { seq } = s.game,
    say = async (who, shoot) => call(who, { action: "call", shoot, seq, vote: true, code, version: (await poll(who)).version });
  return { call, poll, wait, code, say };
}

test("Un choix fait, les autres ont 5 secondes pour répondre, et il l’emporte", async (t) => {
  const { poll, wait, say } = await toDecide(t);
  assert.equal((await poll(ana)).voteIn, null);
  // Not knowing starts nothing.
  assert.equal((await say(ana, null)).voteIn, null);
  await wait(7, ana, ben);
  assert.equal((await poll(ana)).game.turn, 0);
  // Pointing does.
  assert.equal((await say(ana, false)).voteIn, 5000);
  await wait(3, ana, ben);
  assert.equal((await poll(ben)).voteIn, 2000, "le même temps pour tous");
  await wait(3, ana, ben);
  let s = await poll(ben);
  assert.deepEqual([s.voteIn, s.game.turn, s.game.call, s.game.votes.closed], [null, 0, false, true]);
  // Too late to be an answer: he does not take the boule by accident.
  s = await say(ben, true);
  assert.deepEqual([s.status, s.game.turn], [200, 0]);
});

test("Sans réponse au bout de 5 secondes, on tire si c’est le choix déjà fait", async (t) => {
  const { call, poll, wait, say, code } = await toDecide(t);
  const { version } = await poll(ana);
  await say(ben, true);
  await wait(4, ana, ben);
  // Changing one's mind does not start the time again.
  await say(ben, false);
  assert.equal((await say(ben, true)).voteIn, 1000);
  assert.equal((await poll(ana)).game.turn, 0);
  await wait(2, ana, ben);
  const s = await poll(ana);
  assert.deepEqual([s.game.turn, s.game.call, s.game.forced], [2, true, undefined]);
  assert.ok(s.timeLeft >= 14000, "le tireur a le temps de jouer");
  const late = await call(ana, { action: "throw", code, version, aim: { x: 0, z: 8, style: 0, error: 0 } });
  assert.equal(late.status, 409);
});

test("En ligne, deux coéquipiers d’accord pour tirer passent la main au tireur", async (t) => {
  const { call, poll, wait, code } = await toDecide(t);
  await wait(20, ana, ben);
  let s = await poll(ben);
  // Both answer without knowing what the other said. Neither the time nor the throw being prepared is touched.
  const { seq } = s.game,
    before = s,
    say = (who, shoot, at = seq) => call(who, { action: "call", shoot, seq: at, code, version: before.version });
  assert.equal((await say(ben, true, seq - 1)).status, 409, "trop tard : une autre boule");
  assert.equal((await say(ben, true)).status, 200);
  s = await poll(ana);
  assert.deepEqual([s.game.turn, s.game.votes.by[2]], [0, true]);
  assert.ok(s.timeLeft <= before.timeLeft);
  s = await say(ana, true);
  assert.equal(s.status, 200);
  assert.equal(s.game.turn, 2);
  assert.ok(s.timeLeft >= 14000 && s.timeLeft <= 15000);
  await wait(8, ana, ben);
  s = await poll(ben);
  s = await call(ben, { action: "call", shoot: false, code, version: s.version });
  assert.equal(s.game.turn, 0);
  assert.ok(!s.game.forced, "ils étaient d’accord");
  assert.ok(s.timeLeft <= 7000);
});

test("En ligne, un tête-à-tête en 7 garde son format au retour et pour la revanche", async (t) => {
  const { call, poll, start, wait, turnOf, code } = await table(t, { size: 1, goal: 7 });
  const full = await call(eve, { action: "join", code, name: "Eve" });
  assert.equal(full.status, 400);
  await start();
  await turnOf(ben);
  await wait(40, ana);
  let s = await call(ben, { action: "join", code, name: "Ben" });
  assert.equal(s.me, 1);
  assert.deepEqual([s.game.size, s.game.goal, s.game.players.length], [1, 7, 2]);
  assert.deepEqual(s.game.players.map((p) => p.kit), [1, 1]);
  // Everyone goes away: the computer finishes the game.
  for (let i = 0; i < 4000 && s.game.phase !== "won"; i++) {
    s = await poll(ana);
    if (s.game.phase === "end")
      s = await call(ana, { action: "next", code, version: s.version });
    await wait(5);
  }
  assert.equal(Math.max(...s.game.score), 7);
  await call(ben, { action: "again", code });
  s = await call(ana, { action: "again", code });
  assert.deepEqual([s.game.size, s.game.goal, s.game.score], [1, 7, [0, 0]]);
});

test("En ligne, un ancien jeu ouvert crée une doublette en 13", async (t) => {
  const { poll } = await table(t);
  const { game } = await poll(ana);
  assert.deepEqual([game.size, game.goal], [2, 13]);
});

test("En ligne, le capitaine choisit le niveau des ordis, gardé pour la revanche", async (t) => {
  const { call, poll, code } = await table(t);
  let s = await poll(ana);
  assert.equal(s.game.level, "club");
  s = await call(ana, { action: "start", fill: true, level: "national", code, version: s.version });
  assert.equal(s.game.level, "national");
  await call(ben, { action: "leave", code });
  s = await poll(ana);
  assert.deepEqual(s.game.players.map((p) => !!p.standIn), [false, true, false, false]);
  for (let i = 0; i < 4000 && s.game.phase !== "won"; i++) {
    t.mock.timers.tick(5000);
    s = await poll(ana);
    if (s.game.phase === "end")
      s = await call(ana, { action: "next", code, version: s.version });
  }
  s = await call(ana, { action: "again", code, version: s.version });
  assert.deepEqual([s.status, s.game.level, s.game.score], [200, "national", [0, 0]]);
});

test("Un niveau d’ordi inconnu envoyé au serveur vaut Club", async (t) => {
  const { call, poll, code } = await table(t);
  const { version } = await poll(ana);
  const s = await call(ana, { action: "start", fill: true, level: "__proto__", code, version });
  assert.deepEqual([s.status, s.game.level], [200, "club"]);
});

test("En ligne, celui que le sort désigne pose le rond et tout le monde voit le même", async (t) => {
  const { call, poll, start, wait, code } = await table(t, { size: 1 });
  await start();
  const s = await poll(ana),
    [mine, other] = s.game.turn === s.me ? [ana, ben] : [ben, ana],
    spot = { x: -1, z: 3 };
  const put = (token, version) => call(token, { action: "circle", code, version, spot });
  assert.equal((await put(other, s.version)).status, 400);
  assert.equal((await put(mine, s.version)).status, 200);
  const seen = await poll(other);
  assert.deepEqual(seen.game.origin, spot);
  assert.equal(seen.game.phase, "jack");
  assert.ok(seen.timeLeft >= 60000);
  assert.equal((await put(mine, seen.version)).status, 400);
  // Out of time: the jack goes from there.
  await wait(65, ana, ben);
  const { game } = await poll(ana);
  assert.deepEqual(game.origin, spot);
  assert.ok(game.last);
});
test("En ligne, chacun voit les stats des autres, relues par le serveur", async (t) => {
  const stats = { era, games: 12, wins: 7, boules: 100, form: "VDV<b>", secret: "x" };
  const { ana, ben, call, code, poll, start } = { ana: "a".repeat(32), ben: "b".repeat(32), ...(await table(t, { level: 3, stats })) };
  let s = await poll(ben);
  const at = (name) => s.game.players.find((p) => p?.name === name);
  assert.deepEqual([at("Ana").stats.games, at("Ana").stats.wins, at("Ana").stats.form], [12, 7, ""]);
  assert.equal("secret" in at("Ana").stats, false);
  // A game opened before the profiles sends none.
  assert.equal(at("Ben").stats, undefined);
  // A change of role does not send them again.
  s = await call(ana, { action: "kit", code, version: s.version, name: "Ana", kit: 2, level: 3 });
  assert.equal(at("Ana").stats.games, 12);
  await start();
  s = await call(ana, { action: "leave", code });
  s = await poll(ben);
  const standIn = s.game.players.find((p) => p.standIn);
  assert.equal(standIn.bot && standIn.stats === undefined, true);
});

test("L’autre équipe ne reçoit pas les réponses des coéquipiers", () => {
  const room = { game: { turn: 0, votes: { seq: 1, by: { 2: true } } }, tokens: ["a", "b"], seen: [null, null], ready: 0, deadline: 0 },
    seenBy = (token) => view(room, { version: 1, code: "ABCDEF", token, now: 0, known: null }).game;
  assert.ok(seenBy("a").votes);
  assert.ok(!("votes" in seenBy("b")));
  // Who shoots against a teammate's advice is no secret: the turn changed in front of everyone.
  room.game.forced = { seq: 1, by: 2 };
  assert.ok(seenBy("b").forced);
});
