import test from "node:test";
import assert from "node:assert/strict";
import { createCommentator } from "../lib/commentary.mjs";

const jack = { id: 1, k: 3, player: 0, x: 0, z: 8 };
const boule = (id, player, x, z = 8) => ({ id, k: 1, player, x, z });
const names = ["Ana", "Fanny", "Ludo", "Zoé"].map((name, i) => ({ name, kit: i > 1 ? 2 : 0, bot: false }));
// Doublette en ligne : Ana pointe, Ludo tire, la boule d'en face est à 10 cm.
const table = (seq, by, more) => ({
  phase: "play", size: 2, round: 1, score: [0, 0], soil: { seed: 1 }, players: names, left: [2, 2, 3, 3], seq, turn: 0, call: false,
  balls: [jack, boule(2, 1, 0.1)],
  last: { id: seq, k: 1, actor: 1, aim: { style: 0 }, before: [jack] },
  votes: { seq, by }, ...more,
});
const forced = (seq) => table(seq, { 0: false, 2: true }, { turn: 2, call: true, forced: { seq, by: 2 } });
const said = (ids) => ids?.at(-1).replace(/-\d+$/, "");

test("Le premier désaccord se remarque toujours, une seule fois par boule", () => {
  const say = createCommentator();
  assert.equal(said(say.vote(table(5, { 0: false, 2: true }))), "vote-desaccord");
  assert.equal(say.vote(table(5, { 0: false, 2: true })), null);
});

test("Chaque vote a la phrase qui lui convient, et beaucoup passent en silence", () => {
  const cases = [
    [{ 2: true }, {}, "vote-tir"],
    [{ 0: true, 2: true }, { call: true, turn: 2 }, "vote-accord-tir"],
    [{ 0: false, 2: false }, {}, "vote-accord-point"],
    [{ 0: false }, {}, null],
    // « Je sais pas » n'est pas un désaccord, ni un accord.
    [{ 0: null }, {}, "vote-sais-pas"],
    [{ 0: null, 2: null }, {}, "vote-personne"],
    [{ 0: false, 2: null }, {}, null],
    [{ 0: null, 2: true }, { call: true, turn: 2 }, null],
    // L'autre n'a pas répondu à temps : ce n'est pas un accord.
    [{ 2: true }, { call: true, turn: 2 }, null],
    [{}, {}, null],
  ];
  for (const [by, more, key] of cases) {
    const say = createCommentator(),
      heard = Array.from({ length: 60 }, (_, i) => said(say.vote(table(5 + i, by, more)))).filter(Boolean);
    assert.deepEqual([...new Set(heard)], key ? [key] : []);
    assert.ok(heard.length < 40);
  }
});

test("À trois, « l’autre va devoir réfléchir pour deux » ne se dit pas", () => {
  const heard = new Set(), six = [...names, { ...names[2] }, { ...names[3] }];
  for (let seed = 1; seed <= 30; seed++) {
    const say = createCommentator();
    for (let seq = 5; seq < 65; seq++)
      for (const id of say.vote(table(seq, { 0: null }, { size: 3, players: six, left: [2, 2, 2, 2, 2, 2], soil: { seed } })) ?? []) heard.add(id);
  }
  assert.deepEqual([...heard], ["vote-sais-pas-1"]);
});

test("Un tir forcé se commente à chaque fois, pareil chez l’adversaire, et toutes les phrases passent", () => {
  const team = createCommentator({ me: 0 }), rival = createCommentator({ me: 1 }), heard = [];
  for (let seq = 5; seq < 13; seq++) {
    team.vote(table(seq, { 0: false, 2: true }));
    const mine = team.vote(forced(seq));
    // Le serveur ne lui envoie pas les votes.
    assert.deepEqual(rival.vote({ ...forced(seq), votes: undefined }), mine);
    assert.equal(said(mine), "force-tir");
    heard.push(mine.at(-1));
  }
  assert.equal(new Set(heard).size, 8);
});

test("Après un tir forcé, Dédé revient dessus selon le résultat, et ne met pas en garde en plus", () => {
  for (const [hit, key] of [[true, "force-bien"], [false, "force-mal"]]) {
    const before = [jack, boule(2, 1, 0.1)],
      g = {
        ...table(6, {}), balls: hit ? [jack, boule(2, 1, 3), boule(6, 2, 1)] : [...before, boule(6, 2, 2, 11)],
        forced: { seq: 5, by: 2 },
        last: { id: 6, k: 1, actor: 2, origin: { x: 0, z: 0 }, aim: { style: 2, x: 0.1, z: 8, line: 0, error: 0.2 }, before, hit: hit ? "hit" : null, call: hit ? null : "trou" },
      },
      play = { touch: hit ? 0.9 : null, drop: 0, near: 1, stop: 2, over: 2, settled: 1, passed: 0.9 },
      cues = createCommentator().live(g, play);
    assert.equal(said(cues.at(-1).ids), key);
    assert.ok(cues.at(-1).at > play.over);
    assert.ok(!cues.some(({ ids }) => /^(tension|live-derniere)-/.test(ids[0])));
    // Le même tir, sans vote contraire, n'en parle pas.
    const usual = createCommentator().live({ ...g, forced: undefined }, play);
    assert.ok(!usual.some(({ ids }) => said(ids)?.startsWith("force-")));
  }
});
