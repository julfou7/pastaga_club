import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import {
  earned, isOpen, levelAt, levelTag, levels, progress, series, seriesFor, seriesOf, seriesOfBots, sum, unlockedAt,
} from "../lib/collection.mjs";
import { automatic, autoplay, begin, levels as skills, lobby, perform, start, throwBall } from "../lib/game.mjs";
import { startTir } from "../lib/tir.mjs";
import { startDefi } from "../lib/defi.mjs";
import { serve } from "../lib/service.mjs";
import { database } from "./helpers.mjs";

const duel = (...players) => {
  const g = lobby(1, "port", 7);
  g.players = players.map((p, i) => ({ name: "J" + i, bot: false, kit: 1, ...p }));
  return g;
};
const toTheEnd = (g, play = (x) => throwBall(x, automatic(x))) => {
  while (g.phase !== "won") g.phase === "end" ? begin(g) : play(g);
  return g;
};

test("Les niveaux se suivent, le premier est ouvert à zéro", () => {
  assert.equal(levels[0].from, 0);
  levels.slice(1).forEach((l, i) => assert.ok(l.from > levels[i].from, l.name));
  assert.equal(levelAt(levels[3].from - 1).n, 3);
  assert.equal(levelAt(levels[3].from).n, 4);
  assert.deepEqual([progress(0).share, progress(1e6).next], [0, null]);
});
test("Chaque niveau est nettement plus long que le précédent", () => {
  const steps = levels.slice(1).map((l, i) => l.from - levels[i].from);
  steps.slice(1).forEach((n, i) => assert.ok(n >= steps[i] * 1.3, levels[i + 2].name));
  // A won game of 13 points with some fine shots: four are not enough for level 2.
  const g = { goal: 13, lead: 0, deeds: [{ boules: 30, calls: { bec: 2 } }] };
  assert.equal(levelAt(4 * sum(earned(g, 0))).n, 1);
});
test("On commence avec les boules de plage, chaque série s’ouvre à son niveau", () => {
  assert.deepEqual(unlockedAt(1), ["plage"]);
  for (const [id, { level }] of Object.entries(series)) {
    // Won another way, or free for all: never open with a level.
    if (!level) {
      assert.ok(!isOpen(id, levels.at(-1).from), id);
      continue;
    }
    assert.ok(isOpen(id, levels[level - 1].from), id);
    if (level > 1) assert.ok(!isOpen(id, levels[level - 1].from - 1), id);
  }
  // Without a choice, the best one. A choice that is not open is ignored.
  assert.equal(seriesOf(null, levels[2].from), "pape");
  assert.equal(seriesOf("plage", levels[2].from), "plage");
  assert.equal(seriesOf("or", 0), "plage");
  assert.equal(seriesOf("constructor", 0), "plage");
});
test("Chaque série a ses vignettes, pour chaque rôle", () => {
  for (const id of Object.keys(series))
    for (const kit of [0, 1, 2])
      for (const end of id === "plage" ? ["", "-1"] : [""])
        assert.ok(existsSync(new URL(`../public/boules/${id}-${kit}${end}.webp`, import.meta.url)), id + kit);
});
test("Une série ne change rien au lancer", () => {
  const ends = Object.keys(series).map((boules) => {
    const g = duel({ boules, level: 9 }, {});
    start(g, 0);
    delete g.soil;
    throwBall(g, { x: 0, z: 8, style: 0, error: 0 });
    throwBall(g, { x: 0.1, z: 7.9, style: 0, line: 0.02, error: 0.1 });
    return JSON.stringify(g.balls);
  });
  assert.equal(new Set(ends).size, 1);
});
test("Une partie ne compte que les boules jouées par la personne", () => {
  const g = start(duel({}, { bot: true }), 0);
  toTheEnd(g);
  const [mine, bot] = g.deeds;
  assert.ok(mine.boules > 0);
  assert.deepEqual(bot, { boules: 0, calls: {} });
  assert.deepEqual(earned(g, 1), []);
  assert.ok(sum(earned(g, 0)) >= mine.boules);
  // The computer in the place of an absent player.
  const away = toTheEnd(start(duel({}, {}), 0), autoplay);
  assert.deepEqual(away.deeds.map((d) => d.boules), [0, 0]);
  assert.deepEqual(earned(away, 0), []);
});
test("La victoire et les beaux coups rapportent plus, un raté ne rapporte rien", () => {
  const g = { goal: 13, lead: 0, deeds: [{ boules: 30, calls: { carreau: 2, biberon: 1, trou: 4 } }, { boules: 30, calls: {} }] };
  assert.deepEqual(earned(g, 0).map(([, n]) => n), [30, 20, 13]);
  assert.equal(sum(earned(g, 1)), 30);
  assert.equal(sum(earned({ ...g, goal: 7 }, 0)), 53);
  // A game started before the experience existed.
  assert.deepEqual(earned({ goal: 13, lead: 0 }, 0), []);
});
test("La revanche est une autre partie, le tir de précision et le défi se comptent aussi", () => {
  const g = toTheEnd(start(duel({}, {}), 0)),
    first = g.id;
  perform(g, { action: "again" }, 0);
  assert.notEqual(g.id, first);
  assert.deepEqual(g.deeds.map((d) => d.boules), [0, 0]);
  const tir = startTir("Ana", "port");
  assert.ok(tir.id);
  tir.tir.marks = Array(20).fill(3);
  assert.equal(sum(earned(tir, 0)), 14);
  const defi = startDefi("Ana", "port", 5);
  assert.equal(defi.id, "defi-5");
  assert.equal(sum(earned({ ...defi, result: { team: 0, n: 3 } }, 0)), 19);
  assert.equal(sum(earned({ ...defi, result: { team: 1, n: 1 } }, 0)), 10);
});
test("Les ordis ont les boules de leur niveau, une ancienne partie garde l’aspect d’avant", () => {
  assert.deepEqual(Object.keys(seriesOfBots), Object.keys(skills));
  const g = { level: "apero", players: [{ bot: true, kit: 0 }, { bot: false, kit: 2 }, { bot: false, boules: "or" }] };
  assert.equal(seriesFor(g, 0, 0), "tonton");
  assert.equal(seriesFor(g, 1, 2), "noire");
  assert.equal(seriesFor(g, 2, 2), "or");
  assert.equal(seriesFor(g, 9, 1), "inox");
});
test("Un ordi n’a jamais des boules qui ressemblent à celles d’une personne, ni à celles des ordis d’en face", () => {
  const steel = ["tonton", "inox", "brosse", "damas", "brut", "miroir", "meteorite", "dimanche", "tendre"],
    gold = ["bronze", "or", "laiton"],
    black = ["noire", "mat", "lave", "verre", "treize"],
    alike = (a, b) => a === b || [steel, gold, black].some((l) => l.includes(a) && l.includes(b)),
    bot = { bot: true, kit: 0 };
  for (const level of Object.keys(skills))
    for (const boules of Object.keys(series)) {
      const g = { level, players: [{ kit: 1, boules }, bot, bot, bot] },
        [mine, foe, mate, other] = g.players.map((_, i) => seriesFor(g, i, 0));
      assert.equal(mine, boules);
      assert.equal(foe, other);
      assert.ok(!alike(mine, foe) && !alike(mine, mate) && !alike(foe, mate), [level, mine, foe, mate].join(" "));
      if (!alike(boules, seriesOfBots[level])) assert.equal(foe, seriesOfBots[level]);
    }
  // Without a series, a person has the usual look of their role.
  assert.equal(seriesFor({ level: "club", players: [{ kit: 1 }, bot] }, 1, 0), "noire");
  // A crowded game: no tone may be left, but never the same boules.
  const g = { level: "club", players: ["plage", "tonton", "pape", "noire", "or"].map((boules) => ({ kit: 0, boules })).concat(bot) };
  assert.ok(!g.players.some((p) => p.boules === seriesFor(g, 5, 0)));
  // The computer in the place of someone who left keeps their boules.
  assert.equal(seriesFor({ level: "club", players: [{ kit: 0, boules: "inox" }, { ...bot, standIn: true, boules: "inox" }] }, 1, 0), "inox");
});
test("En ligne, les autres voient les boules et le niveau, et ils restent quand l’ordi remplace", async () => {
  const db = database();
  const [ana, ben] = ["a".repeat(32), "b".repeat(32)];
  const call = async (token, action, op = {}) => {
    const res = await serve(
      new Request("http://localhost/api", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, action, ...op }),
      }),
      db,
    );
    return res.json();
  };
  const { code } = await call(ana, "create", { size: 1, name: "Ana", level: 7, boules: "bronze" });
  let room = await call(ben, "join", { code, name: "Ben", level: 2, boules: "or" });
  assert.deepEqual([room.game.players[0].boules, room.game.players[0].level], ["bronze", 7]);
  // Boules above the level are not taken.
  assert.deepEqual([room.game.players[1].boules, room.game.players[1].level], [undefined, 2]);
  room = await call(ben, "kit", { code, version: room.version, name: "Ben", kit: 1, level: 99, boules: "plage" });
  assert.deepEqual([room.game.players[1].boules, room.game.players[1].level], [undefined, undefined]);
  room = await call(ana, "start", { code, version: room.version });
  await call(ana, "leave", { code });
  room = await call(ben, "poll", { code });
  assert.equal(room.game.players[0].bot, true);
  assert.equal(room.game.players[0].boules, "bronze");
});

test("à côté d'un nom, le niveau s'écrit avec son numéro", () => {
  assert.equal(levelTag(1), "Niv.\u00a01 · Fanny");
  assert.equal(levelTag(9), "Niv.\u00a09 · Légende de la pétanque");
  assert.equal(levelTag(undefined), null);
  assert.equal(levelTag(10), null);
});
