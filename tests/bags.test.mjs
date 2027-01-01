import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { bags, isBag, usualBag } from "../lib/bags.mjs";
import { bagSpots } from "../lib/bag-spots.mjs";
import { boardsOf } from "../lib/ground.mjs";
import { maps } from "../lib/maps.mjs";
import { bounds, faceAt } from "../lib/physics.mjs";
import { inSlot, isOwned, numbersOf, skins } from "../lib/skins.mjs";

const seats = (n) => Array.from({ length: n }, (_, i) => ({ name: "J" + i, sac: Object.keys(bags)[i] }));
const game = (map, round = 1, players = seats(6), origin = { x: 0, z: 1.05 }) => ({ map, round, players, origin });

test("Chaque sacoche a son image, et se voit dans le menu", () => {
  assert.equal(inSlot("sac").length, Object.keys(bags).length);
  for (const id of Object.keys(bags)) assert.ok(existsSync(new URL(`../public/sacs/${id}.webp`, import.meta.url)), id);
  assert.ok(isBag(usualBag) && !isBag("constructor") && !isBag(3));
});
test("Chaque sacoche s’ouvre à sa condition", () => {
  const owned = (stats, xp = 0) => inSlot("sac").filter((s) => isOwned(s, numbersOf({ stats, xp }))).map((s) => s.id);
  assert.deepEqual(owned({}), ["sac-porte-boules", "sac-valisette", "sac-coffret"]);
  for (const [id, xp] of [["sac-decathlong", 3600], ["sac-chaussette", 9000], ["sac-toile", 25000]])
    assert.ok(!owned({}, xp - 1).includes(id) && owned({}, xp).includes(id), id);
  for (const [id, wins] of [["sac-concours", 60], ["sac-cuir", 130]])
    assert.ok(!owned({ wins: wins - 1 }).includes(id) && owned({ wins }).includes(id), id);
  // Won under the first conditions: it stays.
  assert.ok(isOwned(skins["sac-toile"], { level: 4 }, ["sac-toile"]));
  assert.equal(skins["sac-cuir"].slot, "sac");
});
test("Une sacoche reste entre la ligne et la bordure, avant la ligne du fond, sur tous les terrains", () => {
  for (const map of Object.keys(maps))
    for (const round of [1, 2])
      for (const origin of [{ x: 0, z: 1.05 }, { x: -1.2, z: 1 }, { x: 1.2, z: 5 }]) {
        const g = game(map, round, seats(6), origin),
          b = bounds(origin),
          boards = boardsOf(g) ?? { left: 0.5, right: 0.5 };
        const spots = bagSpots(g);
        assert.equal(spots.length, 6);
        for (const { seat, x, z, turn } of spots) {
          // Half the room a bag of 30 by 12 cm takes, once turned.
          const half = 0.15 * Math.cos(turn) + 0.06 * Math.abs(Math.sin(turn)),
            right = seat % 2 === 1,
            [line, face] = right ? [b.right, b.right + faceAt(boards.right, z - b.near)] : [-b.left, -b.left + faceAt(boards.left, z - b.near)],
            side = right ? x : -x;
          assert.ok(side - half > line && side + half < face + 0.001, `${map} ${round} ${seat}`);
          assert.ok(z + 0.15 < b.far, `${map} ${seat}`);
        }
      }
});
test("Un ordi n’a pas de sacoche, un ancien jeu ouvert a le porte-boules", () => {
  const g = game("port", 1, [{ name: "A", sac: "sac-cuir" }, { name: "Ordi", bot: true }, { name: "B" }, null, { name: "C", sac: "sac-volee" }]);
  assert.deepEqual(bagSpots(g).map(({ seat, id }) => [seat, id]), [[0, "sac-cuir"], [2, usualBag], [4, usualBag]]);
});

test("Les sept éditions sont disponibles au seuil annoncé et se posent au bord du terrain", () => {
  assert.equal(Object.keys(bags).length, 15);
  for (const id of Object.keys(bags).slice(8)) {
    const { kind, n } = bags[id].how;
    const owned = (k) => isOwned(skins[id], numbersOf(kind === "xp" ? { xp: k } : { stats: { [kind]: k } }));
    assert.equal(owned(n - 1), false, id);
    assert.equal(owned(n), true, id);
    assert.equal(bagSpots(game("port", 1, [{ sac: id }]))[0].id, id);
  }
});
