import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, statSync } from "node:fs";
import { bottomOf } from "../lib/garde-robe-bas.mjs";
import { shoesOf, socksOf } from "../lib/garde-robe-pieds.mjs";
import { habitOf, waysOf } from "../lib/garde-robe.mjs";
import { players } from "../lib/joueurs.mjs";
import { dressOf, people } from "../lib/people.mjs";
import { anyLook, groups, has, hides, newLook, optionsIn } from "../lib/perso.mjs";
import { placements } from "../lib/sponsors.mjs";
import { airsOf, dressed, outfit } from "../lib/tenues.mjs";

const slots = ["haut", "bas", "pieds", "chaussettes", "chapeau"],
  ids = (slot) => optionsIn(slot).map(([id]) => id).filter((id) => id !== "aucun"),
  brand = (id) => /^(fede|ms|elderape|shiltonton|petard|fer|obtus|decathlong)-/.exec(id)?.[1],
  nobody = { numbers: {}, kept: [] };

test("chacun des cinquante a une tenue faite de pièces du jeu, et toutes les coupes de haut servent", () => {
  assert.deepEqual(Object.keys(dressed), Object.keys(players));
  for (const [name, worn] of Object.entries(dressed)) {
    for (const slot of ["haut", "porthaut", "bas", "pieds", "chaussettes"]) assert.ok(groups[slot].options[worn[slot]] && !hides(slot, worn[slot]), `${name} ${slot}`);
    if (worn.numero) assert.ok(groups.numero.options[worn.numero], name);
    // Aucun sponsor : un enfant peut être là.
    for (const slot of Object.keys(placements)) assert.equal(worn[slot], "aucun");
    assert.equal(!!worn.nom, players[name].stars === 4, name);
  }
  // Il y aura plus de hauts que de joueurs : chaque coupe est portée, et on voit plus de quarante hauts différents.
  const cutsOf = (list) => [...new Set(list.map((haut) => habitOf({ tenue: { haut } })?.coupe ?? haut))].sort(),
    tops = Object.values(dressed).map(({ haut }) => haut);
  assert.deepEqual(cutsOf(tops), cutsOf(ids("haut")));
  assert.ok(new Set(tops).size > 40);
  assert.equal(new Set(Object.values(dressed).map((worn) => JSON.stringify([worn.haut, worn.bas, worn.pieds]))).size, 50);
});
test("deux joueurs qui ont le même haut ne se rencontrent jamais", () => {
  const bodies = {};
  for (const [name, { haut }] of Object.entries(dressed)) assert.equal((bodies[haut] ??= players[name].body), players[name].body, `${name} ${haut}`);
});
test("une façon de porter n’est donnée qu’à un haut qui la permet", () => {
  for (const [name, { haut, porthaut }] of Object.entries(dressed)) if (porthaut !== "droit") assert.ok(waysOf(haut).includes(porthaut), name);
});
test("les six ordis habituels ont leur tenue, sans rien changer à leur tête", () => {
  const g = { turn: 0, players: ["Marius", "Fanny", "Jo le Bar", "Zézette", "Tonton Jo", "Nine"].map((name) => ({ name, bot: true })) };
  g.players.forEach(({ name }, i) => {
    const { name: body, look, tint } = dressOf(g, i);
    assert.deepEqual([body, tint, look.tenue], [people[i], null, dressed[name]]);
    assert.deepEqual(Object.keys(look), ["key", "tenue"]);
    assert.equal(dressOf(g, i).look, look);
  });
  assert.equal(new Set(g.players.map((_, i) => dressOf(g, i).look.tenue.haut)).size, 6);
});
test("une tenue ne pèse pas trop à télécharger", () => {
  const dir = new URL("../public/lanceur/habits/", import.meta.url),
    files = readdirSync(dir),
    weigh = (name) => files.filter((f) => f === name + ".bin" || f.startsWith(name + "_")).reduce((sum, f) => sum + statSync(new URL(f, dir)).size, 0) / 1024;
  for (const [name, tenue] of Object.entries(dressed)) {
    const cuts = [[habitOf, ""], [bottomOf, "bas-"], [shoesOf, "pieds-"], [socksOf, "chaussette-"]].flatMap(([of, start]) => (of({ tenue }) ? [start + of({ tenue }).coupe] : [])),
      all = cuts.reduce((sum, cut) => sum + weigh(cut), 0);
    assert.ok(all < (players[name].tint ? 760 : 370), `${name} ${Math.round(all)} Ko`);
  }
});
test("chaque pièce a un air, et toutes peuvent sortir au dé", () => {
  const mine = Object.fromEntries(slots.map((slot) => [slot, ids(slot)])),
    seen = new Set();
  for (const slot of slots) for (const id of mine[slot]) assert.ok(airsOf(slot, id).length, `${slot} ${id}`);
  for (let i = 0; i < 30000; i++) {
    const worn = outfit(mine, Math.random);
    for (const slot of slots) seen.add(`${slot} ${worn[slot]}`);
    // Une seule marque, et un air commun à toutes les pièces.
    assert.ok(new Set(Object.values(worn).map(brand).filter(Boolean)).size <= 1, JSON.stringify(worn));
    assert.ok(["sport", "ville", "plage"].some((air) => slots.every((slot) => airsOf(slot, worn[slot]).includes(air))), JSON.stringify(worn));
  }
  for (const slot of slots) for (const id of mine[slot]) assert.ok(seen.has(`${slot} ${id}`), `${slot} ${id}`);
});
test("un nouveau et le dé ne portent que ce qu’ils ont, et le dé garde qui n’a pas de chapeau", () => {
  const tops = new Set();
  let bare = 0;
  for (let i = 0; i < 500; i++) for (const look of [newLook(), anyLook(nobody)]) {
    for (const slot of slots) assert.ok(has(slot, look[slot], nobody), `${slot} ${look[slot]}`);
    tops.add(look.haut);
    bare += look.chapeau === "aucun";
  }
  assert.deepEqual([...tops].sort(), ["calanque", "marcel", "polo", "tshirt"]);
  assert.ok(bare > 300);
});
test("quelqu’un sans perso garde la tenue tirée de son prénom", () => {
  let n = 0;
  const { haut, bas, pieds, chaussettes } = newLook(() => (n = (n + 0.37) % 1), false);
  assert.deepEqual([haut, bas, pieds, chaussettes], ["polo", "bermuda", "baskets", "basses"]);
});
