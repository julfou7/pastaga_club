import test from "node:test";
import assert from "node:assert/strict";
import { clockOf, fannyOf, moves, scene, wordsOf } from "../lib/fanny.mjs";
import { inWords, recapOf } from "../lib/recap.mjs";

const player = (name, bot = false) => ({ name, bot, kit: 1 });
const won = (more) => ({
  phase: "won", size: 1, map: "port", goal: 7, lead: 1, score: [0, 7], history: [], id: "abc",
  players: [player("Ana"), player("Ben")], ...more,
});
const three = ["Ana", "Ben", "Cloé", "Dan", "Eve", "Fred"].map((name) => player(name));

test("Une Fanny, c’est une partie finie sans un point, en 7 comme en 13", () => {
  assert.deepEqual(fannyOf(won()), { team: 0, lose: [0], win: [1] });
  assert.ok(fannyOf(won({ goal: 13, score: [0, 13] })));
  assert.equal(fannyOf(won({ score: [1, 7] })), null);
  assert.equal(fannyOf(won({ phase: "end" })), null);
  assert.equal(fannyOf(won({ tir: {} })), null);
  assert.equal(fannyOf(won({ defi: {} })), null);
});
test("Une place vide n’embrasse personne", () => {
  const g = won({ size: 3, lead: 0, score: [7, 0], players: [...three.slice(0, 5), null] });
  assert.deepEqual(fannyOf(g), { team: 1, lose: [1, 3], win: [0, 2, 4] });
});
test("Les phrases suivent l’ordre de la scène et disent « tu » au perdant", () => {
  const g = won();
  assert.match(wordsOf(g, 0, clockOf(1)).at(-1)[1], /^Tu as embrassé Fanny/);
  assert.match(wordsOf(g, 1, clockOf(1)).at(-1)[1], /^Ana a embrassé Fanny/);
  const team = won({ size: 3, players: three }),
    words = wordsOf(team, -1, clockOf(3));
  assert.deepEqual(words.map(([, text]) => text).filter((text) => /à toi/.test(text)), ["Ana, à toi !", "Cloé, à toi !", "Eve, à toi !"]);
  assert.match(words.at(-1)[1], /^Les Cigales ont embrassé/);
  for (const [i, [ms]] of words.entries()) assert.ok(!i || ms > words[i - 1][0]);
  assert.ok(words.at(-1)[0] < clockOf(3).ends);
});
test("Un pseudo ne passe jamais dans le dessin, posé tel quel dans la page", () => {
  const cast = fannyOf(won({ players: [player("<img src=x>"), player("Ben")] }));
  assert.doesNotMatch(scene(cast), /<img|Ben/);
});
test("Chaque mouvement vise une partie du dessin, avec des temps dans l’ordre", () => {
  for (const n of [1, 2, 3]) {
    const cast = { team: 0, lose: Array(n).fill(0), win: Array(4 - n).fill(1) },
      drawing = scene(cast);
    for (const { select, frames, total } of moves(cast)) {
      for (const [, name] of select.matchAll(/\.(fy-[a-z]+)/g))
        assert.match(drawing, new RegExp(`class="[^"]*${name}[ "]`), select);
      frames.forEach(({ offset }, i) => assert.ok(offset >= (frames[i - 1]?.offset ?? 0) && offset <= 1, `${select} ${n}`));
      assert.ok(frames[0].offset === 0 && frames.at(-1).offset === 1 && total === clockOf(n).ends);
      assert.doesNotMatch(JSON.stringify(frames), /NaN|undefined/);
    }
  }
});
test("Le résumé montre la scène à la place des deux coups", () => {
  const recap = recapOf(won());
  assert.deepEqual(recap.cast, { team: 0, lose: [0], win: [1] });
  assert.match(inWords(recap), /Dessin/);
  assert.equal(recapOf(won({ score: [3, 7] })).cast, null);
});
