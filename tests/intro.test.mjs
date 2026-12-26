import test from "node:test";
import assert from "node:assert/strict";
import { bot, lobby, perform, startKid } from "../lib/game.mjs";
import { formShown, kindOf, longest, posterOf, rises, slowAfter } from "../lib/intro.mjs";
import { startDefi } from "../lib/defi.mjs";
import { era } from "../lib/stats.mjs";

const figures = { era, games: 10, wins: 6, boules: 90, shots: 20, hits: 9, points: 50, gap: 50 * 420, form: "VVDVDDV" };
const person = (name, more) => ({ name, bot: false, kit: 0, level: 3, ...more });
function match(size, players) {
  const g = lobby(size, "vague", 13);
  g.players = players;
  perform(g, { action: "start" }, 0);
  return g;
}

test("En tête-à-tête, l’affiche compare les deux joueurs ligne par ligne", () => {
  const g = match(1, [person("Ana", { stats: figures }), person("Ben", { level: 5, stats: { ...figures, wins: 3, gap: 50 * 300 } })]);
  const { sides, rows, record } = posterOf(g, { me: 1, own: { ...figures, wins: 3, gap: 50 * 300 }, rivals: [{ duel: [4, 1], against: [0, 0], together: [0, 0] }, null] });
  assert.deepEqual(rows.map((r) => [r.name, ...r.values, r.best]), [
    ["Niveau", "3", "5", 1],
    ["Gagnées", "60 %", "30 %", 0],
    ["Tirs réussis", "45 %", "45 %", -1],
    ["Écart au but", "42 cm", "30 cm", 1],
  ]);
  // Ben won four times: his figure stands on his side.
  assert.deepEqual(record, [1, 4]);
  assert.equal(sides[0][0].form.join(""), figures.form.slice(-formShown));
});
test("Un nouveau joueur, sans stats ni pseudo, a une affiche sans chiffre inventé", () => {
  const g = match(1, [person("Ana"), person("Ben", { stats: figures })]);
  const { sides, rows, record } = posterOf(g, { me: 0, own: undefined, rivals: null });
  assert.equal(record, null);
  assert.deepEqual(rows[1].values, ["–", "60 %"]);
  assert.ok(rows.slice(1).every((r) => r.best === -1));
  assert.deepEqual([sides[0][0].form, sides[0][0].figure], [[], null]);
  // Nobody has any: only the level is left.
  assert.equal(posterOf(match(1, [person("Ana"), person("Ben")]), { me: 0 }).rows.length, 1);
});
test("En équipe, une seule stat par joueur selon son rôle, et le bilan avec soi", () => {
  const g = match(2, [person("Ana", { kit: 0 }), person("Ben", { kit: 0, stats: figures }), person("Cam", { kit: 2, stats: figures }), bot(3)]);
  const record = { duel: [9, 9], against: [2, 1], together: [3, 0] };
  const { sides, rows } = posterOf(g, { me: 0, rivals: [null, record, record, null] });
  assert.equal(rows, null);
  const [cam, ben, ordi] = [sides[0][1], sides[1][0], sides[1][1]];
  assert.equal(cam.figure.name, "Tirs réussis");
  assert.deepEqual(cam.met, { won: 3, lost: 0, mate: true });
  assert.deepEqual(ben.met, { won: 2, lost: 1, mate: false });
  assert.ok(ordi.bot && !ordi.form && !ordi.figure);
});
test("D’un enfant, l’affiche ne dit ni niveau ni chiffre", () => {
  const g = match(1, [person("Ana", { stats: figures }), { name: "L’enfant", bot: false, kid: true, kit: 1, stats: figures }]);
  const { sides, rows } = posterOf(g, { me: 0, own: figures });
  assert.equal(rows, null);
  assert.deepEqual(Object.keys(sides[1][0]).sort(), ["bot", "i", "kid", "name", "role"]);
});
test("Les joueurs sont présentés au début d’une partie seulement", () => {
  const g = match(1, [person("Ana"), person("Ben")]);
  assert.equal(kindOf(g, false), "match");
  assert.equal(kindOf(g, true), "kid");
  assert.equal(kindOf({ ...g, last: { id: 3 } }, false), "plain");
  assert.equal(kindOf({ ...g, round: 2 }, false), "plain");
  assert.equal(kindOf(startDefi("Ana", "port"), false), "plain");
  assert.equal(kindOf(startKid("port", true), true), "kid");
});
test("Le terrain se montre quand il est prêt, et ne bloque jamais", () => {
  const at = (elapsed, more) => rises({ elapsed, settled: false, loaded: true, passed: false, least: 4000, most: longest.online, ...more });
  assert.equal(at(3900, { settled: true }), false);
  assert.equal(at(4000, { settled: true }), true);
  assert.equal(at(500, { settled: true, passed: true }), true, "Un appui passe");
  assert.equal(at(11900), false);
  assert.equal(at(longest.online), true, "Trop long : on entre quand même");
  assert.equal(at(slowAfter, { passed: true }), true);
  assert.equal(at(slowAfter - 1, { passed: true }), false);
  assert.equal(at(60000, { loaded: false }), false, "Sans terrain du tout, il n’y a rien à montrer");
  // The others wait for a slow device a little longer than it hides the terrain.
  assert.ok(longest.server > longest.online);
});
