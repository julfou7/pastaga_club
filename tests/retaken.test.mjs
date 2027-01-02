import test from "node:test";
import assert from "node:assert/strict";
import { retakenPoint } from "../lib/game.mjs";

const jack = { id: 1, k: 3, x: 0, z: 8 };
const old = { id: 2, player: 0, k: 0, x: 0.35, z: 8 };
const next = { id: 3, player: 3, k: 2, x: -0.15, z: 8 };
const g = {
  size: 2, players: ["Lou", "Jean", "Luc", "Zoé"].map(name => ({ name })),
  phase: "play", last: { k: 2, actor: 1, before: [jack, old], call: "carreau" }, balls: [jack, old, next],
};

test("un seul message identifie le point repris et le carreau, même si la boule gagnante est celle du partenaire", () => {
  assert.deepEqual(retakenPoint(g), { team: 1, ball: 3, text: ["Point repris", "Les Fadas · Zoé · Carreau !"] });
  const back = { ...old, x: 0.09 };
  assert.equal(retakenPoint({ ...g, balls: [jack, back, next], last: { actor: 3, k: 1, before: g.balls } }).team, 0);
});

test("aucune reprise sans changement certain ou en fin de mène", () => {
  for (const change of [
    { phase: "end" }, { phase: "won" }, { drill: {} }, { tir: {} }, { kid: true },
    { last: { ...g.last, before: [jack] } }, { last: { ...g.last, k: 3 } },
    { balls: [jack, old] }, { balls: [old, next] }, { balls: [{ ...jack, z: 1 }, next] },
    { balls: [jack, old, { ...next, k: old.k, x: -old.x }] },
  ]) assert.equal(retakenPoint({ ...g, ...change }), null);
});
