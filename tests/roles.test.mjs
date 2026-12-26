import test from "node:test";
import assert from "node:assert/strict";
import { askerOf, begin, isSwapAgreed, lobby, mayChangeRole, perform, roleAsked, start } from "../lib/game.mjs";
import { serve } from "../lib/service.mjs";
import { database } from "./helpers.mjs";

const person = (name, kit) => ({ name, kit, bot: false }),
  robot = (name, kit) => ({ name, kit, bot: true });
function game(...players) {
  const g = lobby(players.length / 2, "port");
  g.players = players;
  return start(g, 0);
}
const kitsOf = (g) => g.players.map((p) => p.kit);
const ask = (g, i, kit) => perform(g, { action: "role", kit }, i);

test("Avec un ordi, l’échange se fait à la mène suivante, pas avant", () => {
  const g = game(person("Ana", 0), robot("Fanny", 0), robot("Jo", 2), robot("Nine", 2));
  ask(g, 0, 2);
  assert.ok(isSwapAgreed(g, 0));
  assert.deepEqual(kitsOf(g), [0, 0, 2, 2]);
  begin(g);
  assert.deepEqual(kitsOf(g), [2, 0, 0, 2]);
  assert.equal(roleAsked(g, 0), null);
  // The new pointeur opens the mène.
  assert.equal(g.turn, 2);
});

test("Entre deux mènes, il se fait tout de suite, et la revanche le garde", () => {
  const g = game(person("Ana", 0), robot("Fanny", 0), robot("Jo", 2), robot("Nine", 2));
  g.phase = "end";
  ask(g, 0, 2);
  assert.deepEqual(kitsOf(g), [2, 0, 0, 2]);
  g.phase = "won";
  assert.throws(() => ask(g, 0, 0), /changer de rôle/);
  start(g, 0);
  assert.deepEqual(kitsOf(g), [2, 0, 0, 2]);
});

test("Une personne garde son rôle tant qu’elle n’a pas dit oui", () => {
  const g = game(person("Ana", 0), robot("Fanny", 0), person("Ben", 2), robot("Nine", 2));
  ask(g, 0, 2);
  assert.equal(askerOf(g, 2), 0);
  begin(g);
  assert.deepEqual(kitsOf(g), [0, 0, 2, 2]);
  assert.equal(askerOf(g, 2), 0, "la demande attend toujours");
  ask(g, 2, 2);
  assert.equal(roleAsked(g, 0), null);
  ask(g, 0, 2);
  ask(g, 2, 0);
  assert.equal(askerOf(g, 2), -1);
  begin(g);
  assert.deepEqual(kitsOf(g), [2, 0, 0, 2]);
  assert.deepEqual(g.swaps, []);
});

test("Celui qui a demandé peut changer d’avis, même après l’accord", () => {
  const g = game(person("Ana", 0), robot("Fanny", 0), person("Ben", 2), robot("Nine", 2));
  ask(g, 0, 2);
  ask(g, 2, 0);
  ask(g, 0, 0);
  begin(g);
  assert.deepEqual(kitsOf(g), [0, 0, 2, 2]);
});

test("En triplette, chaque rôle reste unique et une seule personne demande le même", () => {
  const g = game(person("Ana", 0), robot("a", 0), person("Ben", 1), robot("b", 1), robot("Jo", 2), robot("c", 2));
  ask(g, 0, 2);
  assert.throws(() => ask(g, 2, 2), /Ana a déjà demandé/);
  begin(g);
  assert.deepEqual([0, 2, 4].map((i) => g.players[i].kit), [2, 1, 0]);
});

test("Pas de changement seul dans son équipe, pour un enfant, ni vers un rôle absent", () => {
  assert.equal(mayChangeRole(game(person("Ana", 1), robot("b", 1)), 0), false);
  const g = game(person("Ana", 0), robot("Fanny", 0), { ...person("L’enfant", 2), kid: true }, robot("Nine", 2));
  assert.equal(mayChangeRole(g, 2), false);
  assert.throws(() => ask(g, 0, 1), /n’existe pas/);
  assert.throws(() => ask(g, 0, "x"), /n’existe pas/);
  // The child takes the role that is left, as on arrival.
  ask(g, 0, 2);
  assert.ok(isSwapAgreed(g, 0));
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
  const asked = await call(ben, { action: "role", kit: 0, code });
  assert.equal(asked.status, 200);
  assert.equal(asked.version, s.version + 1);
  const again = await call(ben, { action: "role", kit: 0, code });
  assert.equal(again.timeLeft, s.timeLeft, "le temps du tour ne bouge pas");
  const op = s.game.tracing ? { action: "circle", spot: { x: 0, z: 1 } } : { action: "throw", aim: { x: 0, z: 8, style: 0, error: 0 } },
    thrown = await call(ana, { ...op, code, version: s.version });
  assert.equal(thrown.status, 200);
  // The state before that move is really too old.
  assert.equal((await call(ana, { ...op, code, version: s.version })).status, 409);
  await call(ana, { action: "leave", code });
  const { game: g } = await call(ben, { action: "poll", code });
  assert.ok(g.players[0].bot && isSwapAgreed(g, 2));
});
