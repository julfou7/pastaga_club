import test from "node:test";
import assert from "node:assert/strict";
import { clean, createTally, followed, keptDays, modeOf, mostPerDay, serveAudit, situationOf } from "../lib/audit.mjs";
import { lines } from "../lib/commentary.mjs";
import { callable } from "../lib/commentary-lines.mjs";
import { balance } from "../scripts/dede.mjs";
import { database } from "./helpers.mjs";

const post = (body) => new Request("http://jeu/api/dede", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) }),
  day = 86400000;

test("Chaque phrase du jeu est comptée, et aucun prénom ne part", () => {
  for (const id of Object.keys(lines)) {
    const tally = createTally();
    tally.note(id, "said");
    const [sent] = Object.keys(tally.take());
    assert.ok(situationOf(sent), id);
    if (!sent.startsWith("score-")) assert.ok(followed().has(sent), sent);
    const words = sent.split("-");
    for (const name of callable) assert.ok(!words.includes(name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()), sent);
  }
});

test("Le compte sépare les phrases dites, coupées et abandonnées, puis repart de zéro", () => {
  const tally = createTally();
  tally.note("carreau-1", "said");
  tally.note("carreau-1", "cut");
  tally.note("julian-bien-1", "dropped");
  assert.deepEqual(tally.take(), { "carreau-1": [1, 1, 0], "vanne-prenom-bien": [0, 0, 1] });
  assert.equal(tally.take(), null);
  assert.equal(modeOf({ cent: {} }, true), "cent");
  assert.equal(modeOf({}, false), "ligne");
});

test("Le serveur ne garde que des totaux connus, le jour, et rien d'autre", async () => {
  const db = database(),
    now = 20000 * day + 5000,
    rows = async () => (await db.prepare("SELECT * FROM dede WHERE ?=1").bind(1).all()).results;
  const body = { mode: "ligne", first: true, name: "Zoé", lines: { "carreau-1": [2, 0, 1], "inconnue-1": [1, 0, 0], "trou-1": [-1, 0, 0] } };
  assert.equal((await serveAudit(post(body), db, now)).status, 204);
  const [{ id, ...row }] = await rows();
  assert.ok(id);
  assert.deepEqual({ ...row }, { day: 20000, mode: "ligne", first: 1, lines: '{"carreau-1":[2,0,1]}' });
  for (const wrong of ["", "null", "[]", { ...body, mode: "autre" }, { ...body, lines: {} }, { ...body, lines: { "carreau-1": [1e9, 0, 0] } }, "x".repeat(50000)])
    assert.equal((await serveAudit(post(wrong), db, now)).status, 400);
  assert.equal(clean({ ...body, first: 1 }), null);
  assert.equal((await rows()).length, 1);
  // Un total trop vieux s'efface à l'envoi suivant.
  await serveAudit(post(body), db, now + (keptDays + 1) * day);
  assert.deepEqual((await rows()).map((one) => one.day), [20000 + keptDays + 1]);
});

test("Un jour très chargé ne remplit pas la base", async () => {
  const db = database(),
    body = { mode: "tir", first: false, lines: { "trou-1": [1, 0, 0] } };
  for (let i = 0; i < mostPerDay + 3; i++) assert.equal((await serveAudit(post(body), db, day)).status, 204);
  assert.equal((await db.prepare("SELECT COUNT(*) AS n FROM dede WHERE ?=1").bind(1).first()).n, mostPerDay);
});

test("Le bilan donne la part de chaque phrase et celles qu'on n'entend jamais", () => {
  const { games, total, lines: all, situations } = balance([
    { mode: "local", first: 1, lines: { "palet-1": [2, 1, 0], "palet-2": [1, 0, 0], "retiree-1": [9, 0, 0] } },
    { mode: "local", first: 0, lines: { "palet-3": [0, 0, 4] } },
  ]);
  assert.equal(games, 1);
  assert.equal(total, 4);
  const of = (id) => all.find((one) => one.id === id);
  assert.equal(of("palet-1").share, 0.75);
  assert.deepEqual([of("palet-3").said, of("palet-3").dropped, of("trou-1").said], [0, 4, 0]);
  assert.equal(situations[0].situation, "palet");
  assert.equal(situations[0].back, 1);
});
