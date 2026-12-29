import test from "node:test";
import assert from "node:assert/strict";
import { createCommentator } from "../lib/commentary.mjs";
import * as game from "../lib/game.mjs";

function dice(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}
// Toutes les phrases d'une partie, avec le lancer qui les a fait dire.
function heard(seed, look, { child = false } = {}) {
  const random = dice(seed), g = game.lobby(1, "port", 7), said = [];
  g.players = [{ name: "Zoé", kit: 1, bot: false, ...look }, game.bot(1)];
  if (child) g.players[0].kid = true;
  game.start(g, seed % 2);
  g.soil = seed;
  const say = createCommentator();
  for (let i = 0; i < 400 && g.phase !== "won"; i++) {
    if (g.phase === "end") {
      game.begin(g);
      continue;
    }
    game.throwBall(g, game.automatic(g, random), random);
    for (const { ids } of say.live(g)) for (const id of ids) said.push({ id, round: g.round, actor: g.last.actor, k: g.last.k, boules: g.deeds[0].boules, shot: g.last.aim.style > 1 });
  }
  return said;
}
const seeds = Array.from({ length: 12 }, (_, i) => 101 + 37 * i);

test("Dédé annonce une seule fois les boules neuves, au premier lancer, et le rond neuf à sa première mène", () => {
  for (const seed of seeds) {
    const all = heard(seed, { level: 4, boules: "inox", rond: "rouge", boulesNew: true, rondNew: true }),
      boules = all.filter(({ id }) => id.startsWith("neuves-")), rond = all.filter(({ id }) => id.startsWith("rond-neuf-"));
    assert.equal(boules.length, 1);
    assert.match(boules[0].id, /^neuves-(inox-)?\d$/);
    assert.deepEqual([boules[0].actor, boules[0].boules], [0, 1]);
    assert.ok(rond.length <= 1 && rond.every(({ round, k }) => round === 1 && k === 3));
  }
  assert.ok(!heard(101, { level: 4, boules: "inox", rond: "rouge" }).some(({ id }) => /^(neuves|rond-neuf|plage)-/.test(id)));
});
test("Une vanne au plus par partie sur les boules de plage d'un niveau 1, jamais à un enfant", () => {
  const plage = { level: 1, boules: "plage" }, is = ({ id }) => /^plage-\d+$/.test(id);
  let games = 0;
  for (const seed of seeds) {
    const mine = heard(seed, plage).filter(is);
    assert.ok(mine.length <= 1 && mine.every(({ actor }) => actor === 0));
    for (const { id, boules, shot } of mine) {
      if (id === "plage-5") assert.equal(boules, 1);
      if (id === "plage-6") assert.ok(!shot);
    }
    games += mine.length;
    assert.ok(!heard(seed, plage, { child: true }).some(is));
    assert.ok(!heard(seed, { ...plage, level: 3 }).some(is));
  }
  assert.ok(games >= 5, `${games} parties sur ${seeds.length}`);
});
test("Dédé ne parle que de la sacoche qu'on voit au bord du terrain", () => {
  const told = (look) => seeds.flatMap((seed) => heard(seed, look)).map(({ id }) => id).filter((id) => /^plage-\d+$/.test(id)).map((id) => +id.slice(6));
  const beginner = { level: 1, boules: "plage" };
  assert.ok(told(beginner).every((n) => n <= 6 || n === 12));
  assert.ok(told({ ...beginner, sac: "sac-valisette" }).every((n) => n <= 8 || n === 12));
  const sock = told({ level: 5, boules: "inox", sac: "sac-chaussette" });
  assert.ok(sock.length && sock.every((n) => n >= 9 && n <= 11));
});
