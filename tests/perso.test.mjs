import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { anyLook, groups, isOwned, lookOf, shortLook, tabs, tagOf, taskOf, usual, wardrobe } from "../lib/perso.mjs";

const all = { level: 9, wins: 1e3, campagne: 24, cent: 100, defi: 365 };

test("chaque emplacement est dans un seul onglet, ou sert de couleur à un autre", () => {
  const opened = Object.values(tabs).flatMap((t) => t.groups),
    tints = Object.values(groups).flatMap((g) => g.tint ?? []);
  assert.deepEqual([...opened, ...tints].sort(), Object.keys(groups).sort());
  for (const id of opened) assert.ok(groups[id].name, id);
});
test("le départ existe et il est libre partout", () => {
  for (const [id, { first, none, options }] of Object.entries(groups)) {
    assert.ok(options[first] && !options[first].how, id);
    if (none) assert.ok(options[none] && !options[none].how, id);
  }
});
test("le corps, le visage, les cheveux et les couleurs sont toujours libres", () => {
  const body = ["corps", "visage", "poil"].flatMap((t) => tabs[t].groups);
  for (const [id, g] of Object.entries(groups))
    if (body.includes(id) || g.colours) for (const o of Object.values(g.options)) assert.equal(o.how, undefined, id);
});
test("ce qui se gagne dit comment, et rien ne se vend encore", () => {
  for (const [id, { how }] of Object.entries(wardrobe)) {
    assert.ok(tagOf(how) && taskOf(how), id);
    assert.equal(isOwned({ how }, all), how.kind !== "shop", id);
    assert.equal(isOwned({ how }, {}), false, id);
  }
});
test("un choix inconnu ou pas gagné redevient celui de départ", () => {
  assert.deepEqual(lookOf(null, all), usual);
  assert.deepEqual(lookOf({ haut: "costume", chapeau: "toString", nez: 3, bidule: "x" }, {}), usual);
  assert.equal(lookOf({ haut: "costume" }, all).haut, "costume");
});
test("on ne garde que ce qui change, et on le retrouve", () => {
  assert.deepEqual(shortLook(usual), {});
  const look = anyLook(all);
  assert.deepEqual(lookOf(shortLook(look), all), look);
});
test("au hasard, seulement ce qu'on a", () => {
  for (let i = 0; i < 200; i++) {
    const look = anyLook({});
    assert.deepEqual(lookOf(look, {}), look);
  }
});
test("la liste donnée à la 3D nomme chaque emplacement et chaque variante", () => {
  const text = readFileSync(new URL("../docs/PERSO-3D.md", import.meta.url), "utf8");
  for (const [id, g] of Object.entries(groups))
    for (const [o, { color }] of Object.entries(g.options)) {
      const line = text.split("\n").find((l) => l.startsWith(`| \`${id}\` |`) && l.includes(`\`${o}\``));
      assert.ok(line && (!color || line.includes(color)), `${id} ${o}`);
    }
});
