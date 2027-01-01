import test from "node:test";
import assert from "node:assert/strict";
import { begin, isPlanAgreed, lobby, mayChangeRole, perform, planFor, planOf, refusedPlan, roleOf, start, throwBall } from "../lib/game.mjs";
import { isAgreed, waitedFor } from "../lib/rematch.mjs";
import { serve, view } from "../lib/service.mjs";
import { database } from "./helpers.mjs";

const person = (name, kit) => ({ name, kit, bot: false }),
  robot = (name, kit) => ({ name, kit, bot: true });
function game(...players) {
  const g = lobby(players.length / 2, "port");
  g.players = players;
  return start(g, 0);
}
const kitsOf = (g) => g.players.map(roleOf),
  boulesOf = (g) => g.players.map((p) => p.kit);
const propose = (g, i, kits) => perform(g, { action: "role", kits, over: planOf(g, i)?.id }, i),
  answer = (g, i, yes) => perform(g, { action: "role", plan: planOf(g, i).id, yes }, i);
const duo = () => game(person("Ana", 0), robot("Fanny", 0), person("Ben", 2), robot("Nine", 2)),
  trio = () => game(person("Ana", 0), robot("a", 0), person("Ben", 1), robot("b", 1), person("Zoé", 2), robot("c", 2));

test("Avec un ordi, l’échange se fait à la mène suivante, pas avant", () => {
  const g = game(person("Ana", 0), robot("Fanny", 0), robot("Jo", 2), robot("Nine", 2));
  propose(g, 0, { 0: 2, 2: 0 });
  assert.ok(isPlanAgreed(g, planOf(g, 0)));
  assert.deepEqual(kitsOf(g), [0, 0, 2, 2]);
  begin(g);
  assert.deepEqual(kitsOf(g), [2, 0, 0, 2]);
  assert.equal(planOf(g, 0), null);
  // The new pointeur opens the mène.
  assert.equal(g.turn, 2);
});

test("Entre deux mènes, il se fait tout de suite, et la revanche le garde", () => {
  const g = game(person("Ana", 0), robot("Fanny", 0), robot("Jo", 2), robot("Nine", 2));
  g.phase = "end";
  propose(g, 0, { 0: 2, 2: 0 });
  assert.deepEqual(kitsOf(g), [2, 0, 0, 2]);
  g.phase = "won";
  start(g, 0);
  assert.deepEqual(kitsOf(g), [2, 0, 0, 2]);
});

test("Un échange pendant la partie donne aussi les boules, donc les jauges, du nouveau rôle", () => {
  const g = game(person("Ana", 0), robot("Fanny", 0), robot("Jo", 2), robot("Nine", 2));
  g.phase = "end";
  propose(g, 0, { 0: 2, 2: 0 });
  begin(g);
  assert.deepEqual(kitsOf(g), [2, 0, 0, 2]);
  assert.deepEqual(boulesOf(g), [2, 0, 0, 2]);
  // Jo points first now, with the boules of a pointeur.
  assert.equal(g.turn, 2);
  throwBall(g, { x: 0, z: 8, style: 0, error: 0 }, () => 0.5);
  g.turn = 2;
  throwBall(g, { x: 0, z: 6, style: 0, error: 0 }, () => 0.5);
  assert.equal(g.last.k, 0);
  g.phase = "won";
  start(g, 0);
  assert.deepEqual(boulesOf(g), [2, 0, 0, 2]);
  assert.ok(g.players.every((p) => !("role" in p)));
});

test("Une partie commencée avec l’ancienne règle donne les boules du rôle à la mène suivante", () => {
  const g = duo();
  g.players[0].role = 2;
  g.players[2].role = 0;
  begin(g);
  assert.deepEqual(boulesOf(g), [2, 0, 0, 2]);
  assert.ok(g.players.every((p) => !("role" in p)));
});

test("Un échange pour la revanche laisse au résultat les boules jouées", () => {
  const g = game(person("Ana", 0), robot("Fanny", 0), robot("Jo", 2), robot("Nine", 2));
  g.phase = "won";
  propose(g, 0, { 0: 2, 2: 0 });
  assert.deepEqual(kitsOf(g), [2, 0, 0, 2]);
  assert.deepEqual(boulesOf(g), [0, 0, 2, 2]);
});

test("Revenir à son premier rôle ne laisse pas de trace", () => {
  const g = game(person("Ana", 0), robot("Fanny", 0), robot("Jo", 2), robot("Nine", 2));
  g.phase = "end";
  propose(g, 0, { 0: 2, 2: 0 });
  propose(g, 0, { 0: 0, 2: 2 });
  assert.ok(g.players.every((p) => !("role" in p)));
});

test("Avant la revanche, on attend la réponse sur le rôle, et les boules suivent", () => {
  const g = duo();
  g.phase = "won";
  g.answers = [true, null, true, null];
  propose(g, 0, { 0: 2, 2: 0 });
  assert.deepEqual(waitedFor(g), [2]);
  assert.equal(isAgreed(g), false);
  assert.equal(isAgreed(g, [false, false, true, false]), false, "à une seule personne présente, on ne part pas");
  answer(g, 2, true);
  assert.deepEqual(kitsOf(g), [2, 0, 0, 2]);
  assert.ok(isAgreed(g));
  start(g, 0);
  assert.deepEqual(boulesOf(g), [2, 0, 0, 2]);
});

test("Sans réponse, rien ne change et la proposition reste ; un non la ferme", () => {
  const g = duo();
  propose(g, 0, { 0: 2, 2: 0 });
  assert.ok(planFor(g, 2));
  assert.equal(planFor(g, 0), null);
  begin(g);
  assert.deepEqual(kitsOf(g), [0, 0, 2, 2]);
  assert.ok(planFor(g, 2), "la demande attend toujours");
  answer(g, 2, false);
  assert.equal(planOf(g, 0), null);
  assert.equal(refusedPlan(g, 0).no, 2);
  propose(g, 0, { 0: 2, 2: 0 });
  answer(g, 2, true);
  begin(g);
  assert.deepEqual(kitsOf(g), [2, 0, 0, 2]);
});

test("Un accord peut être annulé avant la mène suivante, par l’un ou l’autre", () => {
  for (const who of [0, 2]) {
    const g = duo();
    propose(g, 0, { 0: 2, 2: 0 });
    answer(g, 2, true);
    answer(g, who, false);
    begin(g);
    assert.deepEqual(kitsOf(g), [0, 0, 2, 2]);
    assert.equal(refusedPlan(g, 0), null, "un non s’oublie à la mène suivante");
  }
});

test("Deux propositions en même temps : la même vaut un oui, une autre est refusée", () => {
  const g = duo();
  propose(g, 0, { 0: 2, 2: 0 });
  perform(g, { action: "role", kits: { 0: 2, 2: 0 } }, 2);
  assert.ok(isPlanAgreed(g, planOf(g, 0)));
  const h = trio();
  propose(h, 0, { 0: 1, 2: 0, 4: 2 });
  const seen = planOf(h, 0).id;
  assert.throws(() => perform(h, { action: "role", kits: { 0: 0, 2: 2, 4: 1 } }, 2), /Ana vient de proposer/);
  // Once seen, another one takes its place, and an answer to the first is too late.
  propose(h, 2, { 0: 0, 2: 2, 4: 1 });
  assert.throws(() => perform(h, { action: "role", plan: seen, yes: true }, 4), /plus d’actualité/);
  assert.ok(planFor(h, 4));
  assert.equal(planFor(h, 0), null, "son rôle ne change pas");
});

test("En triplette, les trois rôles tournent en une fois, quand tous ont dit oui", () => {
  const g = trio();
  g.phase = "end";
  propose(g, 0, { 0: 1, 2: 2, 4: 0 });
  answer(g, 2, true);
  assert.deepEqual(kitsOf(g), [0, 0, 1, 1, 2, 2]);
  answer(g, 4, true);
  assert.deepEqual(kitsOf(g), [1, 0, 2, 1, 0, 2]);
});

test("Pas de changement seul dans son équipe, pour un enfant, ni vers des rôles absents", () => {
  assert.equal(mayChangeRole(game(person("Ana", 1), robot("b", 1)), 0), false);
  const g = game(person("Ana", 0), robot("Fanny", 0), { ...person("L’enfant", 2), kid: true }, robot("Nine", 2));
  assert.equal(mayChangeRole(g, 2), false);
  for (const kits of [{ 0: 2, 2: 2 }, { 0: 2 }, { 0: 1, 2: 0 }, null, "x"])
    assert.throws(() => propose(g, 0, kits), /n’existent pas/);
  assert.throws(() => propose(g, 0, { 0: 0, 2: 2 }), /déjà les vôtres/);
  // The child takes the role that is left, as on arrival.
  propose(g, 0, { 0: 2, 2: 0 });
  assert.ok(isPlanAgreed(g, planOf(g, 0)));
});

test("En ligne, une demande n’empêche pas le lancer en cours, et un départ laisse le rôle", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: 1_800_000_000_000 });
  const db = database(),
    [ana, ben] = ["a".repeat(32), "b".repeat(32)],
    call = async (token, op) => {
      const res = await serve(new Request("http://localhost/api/club", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, ...op }),
      }), db);
      return { status: res.status, ...(await res.json()) };
    },
    { code } = await call(ana, { action: "create", size: 2, name: "Ana", kit: 0 });
  await call(ben, { action: "join", code, name: "Ben", kit: 2 });
  let s = await call(ben, { action: "poll", code });
  s = await call(ben, { action: "seat", index: 2, code, version: s.version });
  await call(ana, { action: "start", fill: true, code, version: s.version });
  for (const token of [ana, ben]) await call(token, { action: "here", code });
  for (let i = 0; i < 20; i++) {
    s = await call(ana, { action: "poll", code });
    if (s.game.turn === 0 && !s.readyIn) break;
    t.mock.timers.tick(1000);
  }
  assert.equal(s.game.turn, 0);
  const kits = { 0: 2, 2: 0 },
    asked = await call(ben, { action: "role", kits, code });
  assert.equal(asked.status, 200);
  assert.equal(asked.version, s.version + 1);
  assert.ok(asked.game.plans[0]);
  const again = await call(ben, { action: "role", kits, code });
  assert.equal(again.timeLeft, s.timeLeft, "le temps du tour ne bouge pas");
  const op = s.game.tracing ? { action: "circle", spot: { x: 0, z: 1 } } : { action: "throw", aim: { x: 0, z: 8, style: 0, error: 0 } },
    thrown = await call(ana, { ...op, code, version: s.version });
  assert.equal(thrown.status, 200);
  // The state before that move is really too old.
  assert.equal((await call(ana, { ...op, code, version: s.version })).status, 409);
  await call(ana, { action: "leave", code });
  const { game: g } = await call(ben, { action: "poll", code });
  assert.ok(g.players[0].bot && isPlanAgreed(g, planOf(g, 2)));
});

test("En ligne, après la partie, la revanche attend la réponse sur le rôle puis part toute seule", async () => {
  const db = database(),
    [ana, ben] = ["a".repeat(32), "b".repeat(32)],
    call = async (token, op) => {
      const res = await serve(new Request("http://localhost/api/club", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, ...op }),
      }), db);
      return { status: res.status, ...(await res.json()) };
    },
    { code } = await call(ana, { action: "create", size: 2, name: "Ana", kit: 0 });
  await call(ben, { action: "join", code, name: "Ben", kit: 2 });
  let s = await call(ben, { action: "poll", code });
  s = await call(ben, { action: "seat", index: 2, code, version: s.version });
  await call(ana, { action: "start", fill: true, code, version: s.version });
  const { data } = await db.prepare("SELECT data FROM rooms WHERE code=?").bind(code).first(),
    room = JSON.parse(data);
  room.game.phase = "won";
  await db.prepare("UPDATE rooms SET data=? WHERE code=?").bind(JSON.stringify(room), code).run();
  await call(ben, { action: "again", code });
  s = await call(ana, { action: "role", kits: { 0: 2, 2: 0 }, code });
  assert.equal(s.status, 200);
  s = await call(ana, { action: "again", code });
  assert.equal(s.game.phase, "won", "Ben n’a pas répondu");
  s = await call(ben, { action: "role", plan: s.game.plans[0].id, yes: true, code });
  assert.equal(s.game.phase, "jack");
  assert.deepEqual(boulesOf(s.game), [2, 0, 0, 2]);
});

test("L’autre équipe ne voit pas ce qui se propose", () => {
  const g = duo();
  propose(g, 0, { 0: 2, 2: 0 });
  const room = { game: g, tokens: ["a", "b", "c", "d"], seen: [0, 0, 0, 0], ready: 0 },
    seenBy = (token) => view(room, { version: 1, code: "X", token, now: 0 }).game.plans;
  assert.ok(seenBy("c")[0]);
  assert.deepEqual(seenBy("b"), [null, null]);
  assert.deepEqual(seenBy("inconnu"), [null, null]);
});
