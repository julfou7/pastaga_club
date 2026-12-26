import test from "node:test";
import assert from "node:assert/strict";
import { bot, lobby, perform, start } from "../lib/game.mjs";
import { levels } from "../lib/collection.mjs";
import { newsIn, newsOf, shownBy, unlocked } from "../lib/news.mjs";
import { serve } from "../lib/service.mjs";
import { startTir } from "../lib/tir.mjs";
import { database } from "./helpers.mjs";

const at = (n) => levels[n - 1].from;
const ludo = (more) => ({ name: "Ludo", kit: 1, bot: false, level: 4, boules: "inox", rond: "rouge", ...more });
function game(...players) {
  const g = lobby(1, "port", 7);
  g.players = players;
  return start(g, 0);
}

test("Un niveau passé annonce ses boules et son rond, plusieurs niveaux d'un coup aussi", () => {
  assert.deepEqual(unlocked(at(4) - 1, at(4)), ["inox", "rouge"]);
  assert.deepEqual(unlocked(at(4), at(4) + 50), []);
  assert.deepEqual(unlocked(0, at(3)), ["tonton", "jaune", "pape", "vert"]);
  // D'anciennes boules remises ne sont pas une nouveauté.
  assert.deepEqual(newsOf(["inox"], { boules: "tonton", rond: "rouge" }), { boulesNew: undefined, rondNew: undefined });
  assert.equal(newsOf(["inox"], { boules: "inox", rond: "corail" }).boulesNew, true);
});
test("Le rond neuf se montre à sa première mène, puis les boules avant le premier lancer", () => {
  const g = game(ludo({ boulesNew: true, rondNew: true }), bot(1));
  assert.deepEqual(newsIn(g), { i: 0, kind: "rond" });
  assert.deepEqual(shownBy(g, 0), ["rouge"]);
  g.phase = "play";
  g.balls = [{ id: 1, k: 3, player: 0, x: 0, z: 8 }, { id: 2, k: 1, player: 1, x: 0, z: 7 }];
  assert.deepEqual(newsIn(g), { i: 0, kind: "boules" });
  g.deeds[0].boules = 1;
  assert.equal(newsIn(g), null);
  assert.deepEqual(shownBy(g, 0), ["inox", "rouge"]);
  // La mène suivante, le même rond n'est plus neuf.
  Object.assign(g, { round: 2, balls: [], phase: "jack" });
  assert.equal(newsIn(g), null);
});
test("Rien pour un ordi, ni au tir de précision", () => {
  const g = game({ ...bot(0), boules: "inox", boulesNew: true }, ludo());
  g.phase = "play";
  assert.equal(newsIn(g), null);
  const tir = startTir("Ludo", "port", 0);
  Object.assign(tir.players[0], { boulesNew: true, rondNew: 1 });
  assert.equal(newsIn(tir), null);
  assert.deepEqual(shownBy(tir, 0), []);
});
test("À la revanche, hors ligne, on joue avec ce qu'on vient de gagner", () => {
  const g = game(ludo({ level: 1, boules: "plage", rond: "corail", boulesNew: true }), bot(1));
  g.phase = "won";
  g.looks = { 0: { level: 2, boules: "tonton", rond: "corail", boulesNew: true } };
  perform(g, { action: "again" }, 0);
  assert.deepEqual([g.players[0].level, g.players[0].boules, g.players[0].boulesNew, g.looks], [2, "tonton", true, undefined]);
  // Celle d'après, plus rien n'est neuf.
  g.phase = "won";
  perform(g, { action: "again" }, 0);
  assert.deepEqual([g.players[0].boules, g.players[0].boulesNew], ["tonton", undefined]);
});
test("En ligne, les nouveautés arrivent à la revanche, vérifiées, et pas avant", async () => {
  const db = database(), [ana, ben] = ["a", "b"].map((c) => c.repeat(32));
  const call = async (token, op) =>
    (await serve(new Request("http://localhost/api/club", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, ...op }),
    }), db)).json();
  // Les boules du premier niveau, ou au-dessus du sien, ne sont jamais des nouveautés.
  const { code, game: opened } = await call(ana, { action: "create", size: 1, name: "Ana", level: 1, boules: "plage", rond: "rouge", boulesNew: true, rondNew: true });
  assert.deepEqual([opened.players[0].boulesNew, opened.players[0].rondNew], [undefined, undefined]);
  const { version } = await call(ben, { action: "join", code, name: "Ben", level: 1, boules: "plage" });
  await call(ana, { action: "start", code, version });
  const row = await db.prepare("SELECT data FROM rooms WHERE code=?").bind(code).first(), room = JSON.parse(row.data);
  room.game.phase = "won";
  await db.prepare("UPDATE rooms SET data=? WHERE code=?").bind(JSON.stringify(room), code).run();
  let s = await call(ana, { action: "again", code, level: 2, boules: "tonton", rond: "jaune", boulesNew: true, rondNew: true, name: "Pirate" });
  assert.equal(s.game.players[0].boules, "plage");
  s = await call(ben, { action: "again", code });
  const [a, b] = s.game.players;
  assert.deepEqual([a.name, a.level, a.boules, a.boulesNew, a.rond], ["Ana", 2, "tonton", true, "jaune"]);
  assert.deepEqual([b.boules, b.boulesNew], ["plage", undefined]);
  // Ana est la seule à avoir un rond : il sert dès la première mène.
  assert.deepEqual([s.game.rond, a.rondNew], ["jaune", 1]);
});
