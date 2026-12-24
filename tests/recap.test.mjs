import test from "node:test";
import assert from "node:assert/strict";
import { automatic, autoplay, begin, lobby, start, throwBall } from "../lib/game.mjs";
import { startDefi } from "../lib/defi.mjs";
import { inWords, peak, recapOf } from "../lib/recap.mjs";

const player = (name, bot = false) => ({ name, bot, kit: 1 });
function played(play = (g) => throwBall(g, automatic(g))) {
  const g = lobby(1, "port", 7);
  g.players = [player("Ana"), player("Ordi", true)];
  start(g, 0);
  while (g.phase !== "won") g.phase === "end" ? begin(g) : play(g);
  return g;
}
// A throw of Ana that stops `d` metres from the jack, edge to edge, or a shot.
function thrown(g, call, d = null) {
  const id = (g.seq = (g.seq ?? 0) + 1);
  g.last = { call };
  const end = [{ id: 0, k: 3, x: 0, z: 8 }];
  if (d !== null) end.push({ id, k: 1, player: 0, x: d + 0.037 + 0.015, z: 8 });
  peak(g, { actor: 0, id, aim: { style: d === null && call !== "dehors" ? 2 : 0 } }, { end });
}
const fresh = () => ({ players: [player("Ana"), player("Ben")], round: 2, peaks: {} });
const won = (more) => ({ ...fresh(), phase: "won", size: 1, map: "port", goal: 13, lead: 0, score: [13, 6], history: [], id: "abc", ...more });

test("Un beau coup passe devant une boule bien pointée, la plus près gagne à égalité", () => {
  const g = fresh();
  thrown(g, undefined, 0.2);
  thrown(g, undefined, 0.1);
  thrown(g, undefined, 0.3);
  assert.equal(g.peaks.best.id, 2);
  thrown(g, "biberon", 0.004);
  thrown(g, "palet");
  assert.equal(g.peaks.best.call, "biberon");
  thrown(g, "carreau");
  assert.equal(g.peaks.best.call, "carreau");
});
test("La pire boule : le chien, puis le nari le plus loin, puis la plus loin du bouchon", () => {
  const g = fresh();
  thrown(g, undefined, 0.3);
  assert.equal(g.peaks.worst, undefined);
  thrown(g, undefined, 0.9);
  assert.equal(g.peaks.worst.id, 2);
  thrown(g, "trou");
  thrown(g, "nari", 2);
  thrown(g, "nari", 1.6);
  thrown(g, "dehors");
  assert.equal(g.peaks.worst.id, 4);
  thrown(g, "chien");
  assert.equal(g.peaks.worst.call, "chien");
});
test("Une vraie partie donne un résumé complet, identique à chaque lecture", () => {
  const g = played(),
    recap = recapOf(g);
  assert.ok(recap.best && recap.jibe);
  assert.deepEqual(recapOf(JSON.parse(JSON.stringify(g))), recap);
  assert.match(inWords(recap), /gagne !/);
});
test("Un coup joué par l’ordi à la place d’une personne n’est pas le sien", () => {
  const { best, worst } = played(autoplay).peaks;
  for (const one of [best, worst]) assert.ok(!one || one.name === "Ordi");
});
test("Une Fanny, une partie d’avant et la revanche", () => {
  const fanny = recapOf(won({ score: [13, 0] }));
  assert.equal(fanny.fanny, true);
  assert.match(fanny.jibe, /zéro|chat|Fanny/i);
  const old = recapOf(won({ peaks: undefined }));
  assert.deepEqual([old.best, old.worst], [null, null]);
  assert.ok(old.jibe);
  const g = played();
  start(g);
  assert.deepEqual(g.peaks, {});
});
test("Chaque phrase de Dédé porte un prénom, jamais une place vide", () => {
  for (const call of [null, "chien", "nari", "dehors", "trou", "casquette"])
    for (let i = 0; i < 40; i++) {
      const g = won({ id: "partie" + i, peaks: { worst: { id: 1, name: "Zoé", bot: false, round: 1, call, d: 2 } } });
      const { jibe, worst } = recapOf(g);
      assert.doesNotMatch(jibe + worst.title, /[{}]|undefined|\bnull\b/);
    }
});
test("Pas de résumé pendant la partie, ni pour le défi du jour", () => {
  assert.equal(recapOf(won({ phase: "play" })), null);
  assert.equal(recapOf({ ...startDefi("Ana", "port", 5), phase: "won" }), null);
});
test("Une place vide, à 3 joueurs, n’apparaît pas dans le résumé", () => {
  const recap = recapOf(won({ size: 2, gaps: true, players: [player("Ana"), player("Ben"), player("Zoé"), null] }));
  assert.deepEqual(recap.sides.map((s) => s.players), [["Ana", "Zoé"], ["Ben"]]);
  assert.match(recap.about, /^2 contre 1 en 13/);
});
