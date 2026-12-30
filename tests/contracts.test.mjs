import test from "node:test";
import assert from "node:assert/strict";
import { autoplay, lobby, perform } from "../lib/game.mjs";
import { contracts, isCounted, playedIn, seats, settle, slateOf, swap } from "../lib/contracts.mjs";
import { crown, souvenirOf, souvenirsOf, tellSouvenir } from "../lib/souvenirs.mjs";
import { leftText, nearest, numbersOf, skins } from "../lib/skins.mjs";
import { wardrobe } from "../lib/perso.mjs";
import { levels } from "../lib/collection.mjs";

const game = (more = {}) => ({
  phase: "won", size: 1, map: "candou", goal: 7, level: "club", lead: 0, score: [7, 2],
  players: [{ name: "Ludo", kit: 1, bot: false }, { name: "Marius", kit: 1, bot: true }],
  history: [{ team: 0, n: 3 }, { team: 0, n: 0 }, { team: 1, n: 2 }, { team: 0, n: 4 }],
  deeds: [{ boules: 9, calls: { palet: 1 }, hits: 3, points: 6, gap: 3000, top: { call: "palet", far: 8.2 } }, { boules: 0, calls: {} }],
  ...more,
});

test("L’ardoise a toujours trois contrats différents, même abîmée ou après des centaines", () => {
  for (const raw of [null, "x", { open: ["mene", "mene", "constructor", 3], done: -4, past: "a" }]) {
    const { open, done } = slateOf(raw);
    assert.equal(open.length, seats);
    assert.equal(new Set(open).size, seats);
    assert.ok(open.every((id) => Object.hasOwn(contracts, id)) && done === 0);
  }
  let slate = slateOf(null);
  const met = new Set();
  for (let k = 0; k < 400; k++) {
    met.add(slate.open[k % 3]);
    slate = { ...swap(slate, slate.open[k % 3]), spare: true };
    assert.equal(new Set(slate.open).size, seats);
  }
  assert.equal(met.size, Object.keys(contracts).length, "chaque contrat finit par venir");
});
test("Un contrat rempli compte, même dans une partie perdue, et un autre prend sa place", () => {
  const start = slateOf({ open: ["mene", "palet", "gagne"] }),
    lost = settle(start, game({ lead: 1, score: [3, 7] }), 0, true);
  assert.deepEqual(lost.met, ["mene", "palet"]);
  assert.equal(lost.slate.done, 2);
  assert.ok(lost.slate.open.includes("gagne") && !lost.slate.open.includes("mene") && lost.slate.open.length === 3);
  assert.deepEqual(settle(start, game(), 0, true).met, ["mene", "palet", "gagne"]);
});
test("Rien ne compte à l’entraînement, seul dans une épreuve, avec un enfant ou sans avoir joué", () => {
  assert.ok(isCounted(game(), 0));
  for (const more of [{ drill: {} }, { tir: {} }, { cent: {} }, { defi: {} }, { kid: true }, { helped: true }, { phase: "end" }]) assert.ok(!isCounted(game(more), 0));
  assert.ok(!isCounted(game(), 1));
  assert.ok(!isCounted(game({ players: [{ name: "Ludo" }, { name: "Lou", kid: true }] }), 0));
});
test("Une mène nulle ne coupe pas une série, une mène perdue si", () => {
  assert.equal(playedIn(game(), 0, true).row, 1);
  const history = [{ team: 0, n: 1 }, { team: -1, n: 0 }, { team: 0, n: 2 }];
  assert.equal(playedIn(game({ history }), 0, true).row, 2);
  assert.ok(!playedIn(game(), 0, false).together);
});
test("On change un contrat une fois, puis de nouveau après une partie", () => {
  const slate = slateOf({ open: ["mene", "palet", "gagne"] }),
    once = swap(slate, "palet");
  assert.ok(!once.open.includes("palet") && !once.spare);
  assert.equal(swap(once, "mene"), once);
  assert.ok(settle(once, game(), 0, true).slate.spare);
});
test("Une vraie partie garde le plus beau coup, et le souvenir le raconte", () => {
  const deeds = {},
    end = [{ id: 4, x: 0, z: 8 }, { id: 5, x: 0, z: 6 }];
  crown(deeds, "bec", { id: 5, aim: { x: 0, z: 5, style: 0 } }, { end });
  assert.deepEqual(deeds.top, { call: "bec", far: 6 });
  crown(deeds, "carreau", { id: 4, aim: { x: 0, z: 9.24, style: 2 } }, { end });
  crown(deeds, "trou", { id: 4, aim: { x: 0, z: 9.9, style: 2 } }, { end });
  assert.deepEqual(deeds.top, { call: "carreau", far: 9.2 });
  assert.equal(tellSouvenir(souvenirOf(game({ deeds: [deeds] }), 0, 5)), "Parc du Candou · 7-2 · Carreau à 9,2 m");
  assert.equal(tellSouvenir({ at: 1, map: "port", mode: "tir" }), "Tir de précision");
  assert.equal(tellSouvenir(undefined), null);
  assert.deepEqual(Object.keys(souvenirsOf({ a: { at: 1, map: "port" }, b: { at: 1, map: "lune" }, c: null })), ["a"]);
});
test("Une partie entière entre ordis se relit sans erreur, des deux côtés", () => {
  const g = lobby(2, "port", 7, "club");
  g.players = g.players.map((_, i) => ({ name: "B" + i, bot: true, kit: (i >> 1) * 2 }));
  perform(g, { action: "start" }, 0);
  for (let k = 0; k < 900 && g.phase !== "won"; k++) g.phase === "end" ? perform(g, { action: "next" }, 0) : autoplay(g);
  g.deeds = g.botDeeds;
  for (const i of [0, 1]) for (const { done } of Object.values(contracts)) assert.equal(typeof done(playedIn(g, i, true)), "boolean");
  assert.ok(souvenirOf(g, 0).score.includes(7));
});
test("« Plus que » montre le plus proche, sans cadeau secret ni récompense de défaite", () => {
  const all = [...Object.values(skins), ...Object.values(wardrobe)],
    facts = { numbers: numbersOf({ xp: levels[4].from - 50, stats: { carreaux: 13, taken: 2, wins: 24 } }), kept: [] },
    near = nearest(facts, levels[4].from - 50, all);
  assert.ok(near.every(({ item, share }) => !item.exclusive && !item.soon && item.how.kind !== "taken" && share < 1));
  assert.equal(near[0].left, "50 points d’expérience");
  assert.equal(near.find(({ item }) => item.id === "but-ricarreau").left, "2 carreaux");
  assert.equal(leftText(near.find(({ item }) => item.id === "but-ricarreau")), "Plus que 2 carreaux");
  assert.equal(leftText({ item: { how: { kind: "wins" } }, left: "1 victoire" }), "Plus qu’une victoire");
  assert.equal(leftText({ item: { how: { kind: "carreaux" } }, left: "1 carreau" }), "Plus qu’un carreau");
  assert.equal(new Set(near.slice(0, 3).map(({ item }) => item.how.kind)).size, 3);
  assert.equal(near.filter(({ item }) => item.name === "L'ÉPIQUE").length, 1);
  assert.equal(nearest({ numbers: numbersOf(), kept: all.map((one) => one.id) }, 0, all).length, 0);
});
