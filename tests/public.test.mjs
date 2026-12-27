import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import * as lib from "../lib/public.mjs";

const { castOf, underdog, voices } = lib;
// Toutes les sortes de voix, même celles dont les prises n'existent pas encore.
const all = Object.fromEntries(Object.entries(voices).map(([kind, n]) => [kind, n || 3]));
const createPublic = (takes = all) => lib.createPublic(Math.random, takes);

const jack = { id: 0, k: 3, x: 0, z: 8 },
  boule = (id, player, cm) => ({ id, k: 1, player, x: 0.05 + cm / 100, z: 8 });
// Une mène en cours : l'équipe 1 tient le point, l'équipe 0 va jouer.
const game = (score, more) => ({
  map: "masters", phase: "play", goal: 13, turn: 0, seq: 20, score, left: [2, 2], players: [{}, {}],
  balls: [jack, boule(1, 1, 20)], ...more,
});
const kindOf = (cue) => cue?.id.replace(/-[a-z]?\d+$/, "");
// Combien de fois sur mille le public parle.
const often = (say) => Array.from({ length: 1000 }, () => say(createPublic())).filter(Boolean).length;

test("Le public encourage surtout l'équipe menée, et plus quand la partie avance", () => {
  assert.equal(underdog({ score: [3, 9] }), 0);
  assert.equal(underdog({ score: [9, 3] }), 1);
  assert.equal(underdog({ score: [8, 9] }), null);
  const behind = often((p) => p.before(game([8, 11]))),
    ahead = often((p) => p.before(game([11, 8]))),
    early = often((p) => p.before(game([0, 0])));
  assert.ok(behind > 2 * ahead, `${behind} contre ${ahead}`);
  assert.ok(early < behind / 3);
});
test("Avant la boule qui peut finir la partie, on fait seulement chut", () => {
  const last = game([11, 12], { left: [1, 0] });
  for (let i = 0; i < 50; i++) assert.equal(kindOf(createPublic().before(last)), "chut");
});
test("Un raté n'est jamais fêté, et les meneurs n'ont pas de mot gentil", () => {
  const missed = (score) => game(score, { last: { id: 9, k: 1, actor: 0, call: "casquette", aim: { style: 2 }, hit: "hit", before: [] } });
  for (let i = 0; i < 300; i++) {
    assert.ok([undefined, "foule-oh", "dommage"].includes(kindOf(createPublic().after(missed([5, 9])))));
    assert.ok([undefined, "foule-oh"].includes(kindOf(createPublic().after(missed([9, 5])))));
  }
});
const last = (id, call, more) => ({ id, k: 1, actor: 0, call, aim: { style: 2 }, hit: call === "trou" ? null : "hit", before: [], ...more });
test("Un gros raté fait rire, une fois par joueur avec une moquerie, et un beau coup la rattrape", () => {
  let teased = 0;
  for (let i = 0; i < 200; i++) {
    const p = createPublic(),
      cues = [9, 15, 21, 27].map((id) => p.after(game([5, 5], { last: last(id, "trou") }))),
      jokes = cues.filter((cue) => cue?.answer === "pique");
    assert.ok(jokes.length <= 1);
    for (const cue of jokes) assert.equal(kindOf(cue.then), "rire-salle");
    const sorry = p.after(game([5, 5], { last: last(33, "carreau") }));
    assert.equal(sorry?.answer === "pardon", jokes.length === 1);
    // A single take can come back for another player.
    const other = (id, call) => p.after(game([5, 5], { last: { ...last(id, call), actor: 1 } }));
    if (other(39, "trou")?.answer) assert.match(other(45, "carreau").id, /^pardon-[mfh]1$/);
    teased += jokes.length;
  }
  assert.ok(teased > 180, `${teased}`);
});
test("Un petit raté ne fait rire qu'à la deuxième fois de suite", () => {
  for (let i = 0; i < 100; i++) {
    const p = createPublic();
    assert.notEqual(p.after(game([5, 5], { last: last(9, "casquette") }))?.answer, "pique");
    p.after(game([5, 5], { last: last(10, "carreau") }));
    assert.notEqual(p.after(game([5, 5], { last: last(11, "casquette") }))?.answer, "pique");
  }
  assert.ok(often((p) => {
    p.after(game([5, 5], { last: last(9, "casquette") }));
    return p.after(game([5, 5], { last: last(11, "casquette") }))?.answer;
  }) > 800);
});
test("On ne rit jamais d'un enfant, ni juste avant la boule qui peut finir la partie", () => {
  const laughs = (more) => often((p) => /^(pique|rire)/.test(p.after(game([5, 5], { last: last(9, "trou"), ...more }), ["gag-trou-1"])?.id));
  assert.ok(laughs() > 800);
  assert.equal(laughs({ players: [{ kid: true }, {}] }), 0);
  assert.equal(laughs({ score: [11, 12], left: [1, 0] }), 0);
});
test("Les voix du Vieux-Port ont l'accent, pas toutes celles des petits terrains", () => {
  const tease = (map) => {
    for (;;) {
      const cue = createPublic().after(game([5, 5], { map, last: last(9, "trou") }));
      if (cue?.answer) return cue;
    }
  };
  for (let i = 0; i < 50; i++) {
    assert.match(tease("port").id, /-[mf]\d$/);
    for (const map of ["candou", "vague"]) assert.match(tease(map).id, /-[fh]\d$/);
  }
});
test("La foule crie d'une seule voix dans les tribunes, jamais sur un petit terrain", () => {
  for (const map of ["candou", "vague", "finale"])
    for (let i = 0; i < 300; i++) {
      const p = createPublic(),
        carreau = last(9, "carreau");
      for (const cue of [p.before(game([10, 12], { map })), p.after(game([10, 12], { map, last: carreau }))])
        assert.ok(!cue || !/^(foule|chant)/.test(cue.id), cue?.id);
    }
  assert.ok(castOf("masters").sings && !castOf("port").sings);
});
test("Tir de précision et défis : personne n'encourage, le score ne compte pas", () => {
  assert.equal(often((p) => p.before(game([8, 11], { tir: {} }))), 0);
  assert.equal(often((p) => p.before(game([8, 11], { phase: "jack" }))), 0);
});
test("Toutes les prises passent avant qu'une seule revienne, jamais deux fois de suite", () => {
  const p = createPublic(),
    last = game([11, 12], { left: [1, 0] }),
    said = Array.from({ length: 30 }, () => p.before(last).id);
  assert.equal(new Set(said.slice(0, all.chut)).size, all.chut);
  said.forEach((id, i) => assert.notEqual(id, said[i - 1]));
});
test("Un rire n'est pas plus fort que les applaudissements d'un beau coup, et la salle du Pastaga Masters donne plus de voix", () => {
  const then = (map, score) => {
    for (;;) {
      const cue = createPublic().after(game(score, { map, last: last(9, "trou") }));
      if (cue?.answer) return cue.then;
    }
  };
  const early = then("port", [0, 0]),
    late = then("port", [10, 10]);
  assert.ok(early.gain < 0.08 && /^rire-(petit|moqueur)/.test(early.id));
  assert.ok(late.gain > 4 * early.gain && late.gain <= 0.5 && kindOf(late) === "rire-tribune");
  const hall = then("masters", [0, 0]).gain;
  assert.ok(hall > 2 * early.gain && hall < 0.28);
});
test("Une sorte sans prise ne fait rien dire, et la moquerie se passe de rires", () => {
  const none = { ...all, chut: 0, chant: 0, "foule-oh": 0, "foule-joli": 0, "rire-salle": 0, "rire-seul": 0, "rire-petit": 0 };
  assert.equal(createPublic(none).before(game([11, 12], { left: [1, 0] })), null);
  let teased = 0;
  for (let i = 0; i < 500; i++) {
    const p = createPublic(none);
    for (const [id, call] of [[9, "trou"], [15, "trou"], [21, "casquette"], [27, "carreau"]]) {
      const cue = p.after(game([5, 9], { last: last(id, call) }), ["gag-trou-1"]);
      if (!cue) continue;
      assert.ok(cue.id && !/^(foule|rire)/.test(cue.id), cue.id);
      if (cue.answer === "pique") teased += cue.then === null;
    }
  }
  assert.ok(teased > 400);
});
test("Chaque prise annoncée a son fichier, et rien ne traîne", () => {
  const files = readdirSync(new URL("../public/sons/public", import.meta.url)).sort(),
    wanted = Object.entries(voices).flatMap(([kind, n]) =>
      Object.entries(typeof n === "number" ? { "": n } : n).flatMap(([who, m]) => Array.from({ length: m }, (_, i) => `${kind}-${who}${i + 1}.mp3`)));
  assert.deepEqual(files, wanted.sort());
});
