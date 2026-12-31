// What a player has printed on their top (lib/flocage.mjs).
import assert from "node:assert/strict";
import { test } from "node:test";
import { backOf, crests, flocageGroups, numberOf } from "../lib/flocage.mjs";
import { backCloth } from "../lib/garde-robe.mjs";
import { dressOf, printsOf } from "../lib/people.mjs";
import { anyLook, groups, lookOf, sentLook, wornLook } from "../lib/perso.mjs";

const all = { nomdos: "prenom", numero: "n13", role: "tireur", ecusson: "cigale" },
  person = (name, perso = {}, more = {}) => ({ name, perso: { base: "homme", ...perso }, ...more }),
  bot = (i) => ({ name: ["Marius", "Fanny", "Jo", "Zézette"][i], bot: true }),
  game = (...players) => ({ id: "a", turn: 0, players }),
  words = (g, i) => { const { look, text } = dressOf(g, i); return backOf(look?.tenue, text)?.map(([one]) => one) ?? null; };

test("le dos dit le pseudo de celui qui le porte, son numéro et son rôle, dans cet ordre", () => {
  const g = game(person("Ludo", all), bot(1), person("Ana", { nomdos: "prenom" }), person("Zoé", { role: "milieu" }));
  assert.deepEqual([0, 2, 3].map((i) => words(g, i)), [["LUDO", "13", "TIREUR"], ["ANA"], ["MILIEU"]]);
  // Two people with the same character keep their own name.
  const twins = game(person("Ludo", all), person("Ana", all));
  assert.deepEqual([words(twins, 0)[0], words(twins, 1)[0]], ["LUDO", "ANA"]);
});
test("le Maillot de champion passe au-dessus, et reste comme avant tout seul", () => {
  const champion = { maillot: "maillot-prenom" };
  assert.deepEqual(words(game(person("Ludo", { numero: "n7" }, champion)), 0), ["CHAMPION DU PASTAGA", "LUDO", "7"]);
  const alone = game(person("Ludo", {}, champion));
  assert.equal(words(alone, 0), null);
  assert.deepEqual(printsOf(alone), [{ team: 0, text: "Ludo" }]);
  assert.deepEqual(printsOf(game(person("Ludo", { numero: "n7" }, champion), bot(1))), [{ team: 0, text: " " }, { team: 1, text: " " }]);
});
test("ni un enfant, ni quelqu’un sans choix, ni un ordi sans numéro n’a rien dans le dos", () => {
  const g = game({ ...person("Léo", all), kid: true }, bot(1), person("Ana"), bot(3));
  assert.deepEqual(words(g, 1), ["FANNY", "13"]);
  for (const i of [0, 2, 3]) {
    assert.equal(words(g, i), null);
    assert.equal(dressOf(g, i).look?.tenue.ecusson, undefined);
  }
});
test("le nom et les écussons se gagnent, le numéro et le rôle sont libres", () => {
  const nobody = { numbers: {}, kept: [] },
    look = lookOf({ base: "homme", ...all }, nobody);
  assert.deepEqual([look.nomdos, look.numero, look.role, look.ecusson], ["aucun", "n13", "tireur", "aucun"]);
  assert.deepEqual(wornLook({ base: "homme", ...all }, { numbers: {}, kept: ["nomdos:prenom", "ecusson:cigale"] }).perso, { base: "homme", ...all });
  assert.deepEqual(sentLook({ base: "homme", numero: "<b>", role: "roi", nomdos: "Autre", ecusson: "n13" }), { base: "homme" });
  for (let k = 0; k < 50; k++) for (const id of Object.keys(flocageGroups)) assert.equal(anyLook(nobody)[id], "aucun");
});
test("chaque écusson a son dessin, chaque numéro se lit, chaque haut a sa place pour les mots", () => {
  for (const id of Object.keys(groups.ecusson.options)) assert.ok(["aucun", "federation"].includes(id) || crests[id], id);
  for (const id of Object.keys(groups.numero.options)) if (id !== "aucun") assert.match(numberOf(id), /^\d{1,3}$/);
  const longest = backOf({ numero: "n730", role: "pointeur", nom: "x" }, "x").reduce((sum, [, high]) => sum + high + 0.013, 0.05);
  // The square of lib/sponsor-print.js, and the hem.
  assert.ok(longest < 0.29, String(longest));
  for (const haut of Object.keys(groups.haut.options)) {
    const { top, ink } = backCloth(haut);
    assert.ok(top > 1.1 && top <= 1.36 && /^#[0-9a-f]{6}$/.test(ink), `${haut} ${top}`);
  }
});
