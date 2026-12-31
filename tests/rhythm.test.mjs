// The pace of what is won: never a heap at once, and nothing taken back from those who had it.
import assert from "node:assert/strict";
import { test } from "node:test";
import { formerly } from "../lib/formerly.mjs";
import { wardrobe } from "../lib/perso.mjs";
import { numbersOf, skins } from "../lib/skins.mjs";

// The clothes that still wait for their model count too: they will come one day.
const list = Object.values({ ...skins, ...wardrobe }).filter((one) => one.how && (!one.soon || wardrobe[one.id]) && !one.exclusive && one.how.kind !== "shop"),
  things = (some) => new Set(some.map((one) => (["poitrail", "dossard", "manches"].includes(one.slot) ? one.name : one.id))).size;
test("Un même palier donne une chose, deux au plus avec un niveau ou la campagne", () => {
  const steps = Map.groupBy(list, ({ how }) => `${how.kind} ${how.n}`);
  for (const [step, some] of steps) assert.ok(things(some) <= (step === "titres 1" ? 3 : /^(level|campagne)/.test(step) ? 2 : 1), step);
});
test("Deux paliers d’expérience ne tombent pas dans la même partie", () => {
  const steps = [...new Set(list.filter(({ how }) => how.kind === "xp").map(({ how }) => how.n))].sort((a, b) => a - b);
  steps.reduce((before, n) => (assert.ok(n - before >= 300, String(n)), n));
});
test("Ce qui était atteint avant le nouveau rythme reste gagné", () => {
  const kept = formerly(numbersOf({ xp: 1200, stats: { wins: 10 } }), ["but-obtus"]);
  for (const id of ["but-obtus", "chapeau:beret", "sac-decathlong", "poignet:eponge", "bas:survet"]) assert.ok(kept.includes(id), id);
  for (const id of ["sac-chaussette", "haut:survet", "haut:chemise", "bas:toile", "pieds:claquettes"]) assert.ok(!kept.includes(id), id);
  assert.deepEqual(formerly(numbersOf(), []), []);
  for (const id of formerly(numbersOf({ xp: 1e6, stats: { wins: 1e3 }, campagne: 24, cent: 100, defi: 365 }), [])) assert.ok(skins[id] ?? wardrobe[id], id);
});
