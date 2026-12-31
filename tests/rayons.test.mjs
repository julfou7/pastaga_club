import test from "node:test";
import assert from "node:assert/strict";
import { aisleOf, aisles, aislesOf, sorted } from "../lib/rayons.mjs";
import { goalFor, groups, offered, optionsIn } from "../lib/perso.mjs";
import { numbersOf } from "../lib/skins.mjs";

const facts = { numbers: numbersOf({ xp: 7000 }), kept: [] },
  tilesOf = (row) => optionsIn(row, offered).map(([id, o]) => ({ id, goal: o.how ? goalFor(row, id, facts) : null }));

test("every model of a long row is in one aisle, and only one", () => {
  for (const row of Object.keys(aisles)) {
    const some = aislesOf(row, tilesOf(row)).filter(({ id }) => aisles[row].some((one) => one.id === id));
    assert.equal(some.length, aisles[row].length, `${row}: an aisle is empty`);
    for (const [id] of optionsIn(row, offered)) {
      const n = some.filter((one) => one.tiles.some((t) => t.id === id)).length;
      assert.equal(n, id === groups[row].none ? 0 : 1, `${row}:${id}`);
    }
    for (const { id, look } of aisles[row]) assert.equal(aisleOf(row, look), id, `${row}: ${look} is not in ${id}`);
  }
});

test("a short row has no aisle, a long one starts with everything", () => {
  assert.deepEqual(aislesOf("sourcils", tilesOf("sourcils")), []);
  assert.deepEqual(aislesOf("haut", tilesOf("haut")).slice(0, 2).map(({ id }) => id), ["tout", "moi"]);
  // All the haircuts are free: nothing to tell apart.
  assert.ok(!aislesOf("coupe", tilesOf("coupe")).some(({ id }) => id === "moi"));
});

test("theirs first, then the closest to be won, and what cannot be won last", () => {
  const goal = (now, n) => ({ now, n, share: n ? now / n : 0 }),
    list = [{ id: "shop", goal: goal(0) }, { id: "far", goal: goal(0, 9) }, { id: "own", goal: null }, { id: "near", goal: goal(8, 9) }, { id: "far2", goal: goal(0, 4) }, { id: "own2", goal: null }];
  assert.deepEqual(sorted(list).map(({ id }) => id), ["own", "own2", "near", "far", "far2", "shop"]);
});
