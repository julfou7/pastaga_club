import assert from "node:assert/strict";
import test from "node:test";
import { floorView, fromAbove, grandView, jackView, lensView, lowView, playView, readable, resultView, screenAt, topView, usualFov } from "../lib/cameras.mjs";
import { anyMap, drawMap, entranceOf, maps, nightOf } from "../lib/maps.mjs";
import { chances, handOf, isTelling } from "../lib/odds.mjs";
import { counted, floorNews, plates, reading } from "../lib/show.js";
import { era } from "../lib/stats.mjs";
import { cheerOf, headline, retake } from "../lib/stakes.mjs";

test("one against one, the floor shows the names of the players, not of the teams", () => {
  const players = ["Julian", "Fanny", "Marius", "Nine"].map((name) => ({ name, kit: 1 })),
    end = { phase: "end", round: 2, result: { team: 0, n: 1 }, history: [{ team: 1, n: 1 }, { team: 0, n: 5 }], deeds: Array(4).fill({ calls: {} }) };
  assert.deepEqual(floorNews(game([5, 1], { ...end, size: 1, players: players.slice(0, 2) })).names, ["JULIAN", "FANNY"]);
  assert.deepEqual(floorNews(game([5, 1], { ...end, players })).names, ["LES CIGALES", "LES FADAS"]);
});

const roles = { 1: [1], 2: [0, 2], 3: [0, 1, 2] },
  people = (size) => Array.from({ length: 2 * size }, (_, i) => ({ name: `J${i}`, bot: false, kit: roles[size][i >> 1] }));
const game = (score, more = {}) => ({ goal: 13, size: 2, score, history: [], players: people(more.size ?? 2), ...more });

test("indoors, the light never changes: no night to choose or to draw", () => {
  assert.equal(maps.masters.indoor, true);
  assert.equal(nightOf("masters"), undefined);
  const drawn = Array.from({ length: 200 }, (_, i) => drawMap(anyMap, () => (i + 0.5) / 200));
  assert.ok(drawn.includes("masters"));
  assert.ok(drawn.every((map) => Object.hasOwn(maps, map)));
});

test("a computer waits for the entrance, only before the first throw of a game", () => {
  assert.equal(entranceOf({ map: "masters", round: 1 }), 4800);
  assert.equal(entranceOf({ map: "masters", round: 1, last: {} }), 0);
  assert.equal(entranceOf({ map: "masters", round: 2 }), 0);
  assert.equal(entranceOf({ map: "masters", round: 1, tir: {} }), 0);
  assert.equal(entranceOf({ map: "port", round: 1 }), 0);
});

test("no chances to win at the start of a game: two mènes won, then 5 points in 13 or 3 in 7", () => {
  const at = (score, goal, menes = 2) =>
    game(score, { goal, phase: "end", round: menes, result: { team: 1, n: 1 }, history: Array(menes).fill({ team: 1, n: 1 }), deeds: Array(4).fill({ calls: {} }) });
  for (const [score, goal, menes, told] of [[[0, 1], 13, 1, false], [[0, 4], 13, 3, false], [[0, 5], 13, 1, false], [[0, 5], 13, 2, true], [[1, 2], 7, 3, false], [[0, 3], 7, 1, false], [[1, 3], 7, 3, true]]) {
    assert.equal(isTelling(at(score, goal, menes)), told, `${score} en ${goal}`);
    assert.equal(floorNews(at(score, goal, menes))?.kind, told ? "chances" : undefined);
  }
});

test("the hall celebrates a shot that takes the point back, and no other", () => {
  const boule = (id, player, z) => ({ id, player, k: 0, x: 0, z }),
    cochonnet = { id: 1, player: 0, k: 3, x: 0, z: 8 },
    // The boule of the other team was at 10 cm, mine at 50 cm.
    before = [cochonnet, boule(2, 1, 8.1), boule(3, 0, 8.5)],
    shot = (balls, more = {}, last = {}) =>
      game([2, 1], { map: "masters", phase: "play", turn: 1, size: 1, players: [{ name: "Julian" }, { name: "Fanny" }], balls, last: { id: 4, actor: 0, k: 0, aim: { style: 2 }, before, call: null, ...last }, ...more }),
    taken = [cochonnet, boule(2, 1, 11), boule(3, 0, 8.5), boule(4, 0, 9.5)];
  assert.equal(retake(shot(taken)).team, 0);
  assert.equal(cheerOf(shot(taken)), 2900);
  assert.equal(floorNews(shot(taken)).big, "POINT REPRIS");
  // The carreau keeps its own word on the floor.
  assert.equal(floorNews(shot(taken, {}, { call: "carreau" })).big, "CARREAU !");
  // Touched, but the point stays on the other side.
  assert.equal(retake(shot([cochonnet, boule(2, 1, 8.4), boule(3, 0, 8.5), boule(4, 0, 9.5)])), null);
  // Nothing driven away, a pointed boule, a point already held, another ground, a mène that is over.
  assert.equal(retake(shot([...before, boule(4, 0, 8.02)])), null);
  assert.equal(retake(shot(taken, {}, { aim: { style: 0 } })), null);
  assert.equal(retake(shot(taken, {}, { actor: 0, before: [cochonnet, boule(2, 1, 9), boule(3, 0, 8.5)] })), null);
  assert.equal(cheerOf(shot(taken, { map: "port" })), 0);
  assert.equal(retake(shot(taken, { phase: "end" })), null);
});

test("the chances to win follow the score", () => {
  for (const size of [1, 2, 3]) {
    const [a, b] = chances(game([0, 0], { size }));
    assert.ok(Math.abs(a - 0.5) < 1e-9 && Math.abs(a + b - 1) < 1e-9);
  }
  let last = 0;
  for (let n = 0; n <= 13; n++) {
    const [a] = chances(game([n, 6]));
    assert.ok(a > last, `${n} to 6`);
    last = a;
  }
  assert.equal(last, 1);
  assert.deepEqual(chances(game([4, 13])), [0, 1]);
  // The other side of the same score.
  assert.ok(Math.abs(chances(game([9, 5]))[0] - chances(game([5, 9]))[1]) < 1e-9);
});

test("the mènes already won count too, and the boules on the ground never do", () => {
  const history = Array.from({ length: 6 }, () => ({ team: 0, n: 1 }));
  assert.ok(chances(game([6, 6], { history }))[0] > 0.5);
  assert.deepEqual(chances(game([6, 6], { boules: [{ team: 0 }], phase: "play" })), chances(game([6, 6])));
});

// Figures of a player: shots, those that hit, pointed boules, and the sum of their gaps in mm.
const did = (shots, hits, points, gap) => ({ boules: shots + points, shots, hits, points, gap, calls: {} }),
  online = (...figures) => ({ era, games: 5, ...did(...figures) }),
  // One against one at 0-0, with what is known of the first player.
  duel = (first = {}, more = {}) => {
    const [a, b] = people(1);
    return chances(game([0, 0], { size: 1, players: [{ ...a, ...first }, b], ...more }))[0];
  };

test("the chances to win follow the shots and the gaps of the players", () => {
  assert.ok(Math.abs(duel() - 0.5) < 1e-9);
  // From the online figures: a good shooter, a bad one, a good pointeur, a bad one.
  const hits = [5, 15, 25].map((n) => duel({ stats: online(30, n, 0, 0) })),
    gaps = [900, 500, 250].map((mm) => duel({ stats: online(0, 0, 30, 30 * mm) }));
  for (const [low, mid, high] of [hits, gaps]) assert.ok(low < mid && mid < high && low < 0.5 && high > 0.5);
  // From the game in progress.
  assert.ok(duel({}, { deeds: [did(0, 0, 9, 9 * 200), did(0, 0, 9, 9 * 700)] }) > 0.6);
  // Figures from before the reset count for nothing.
  assert.ok(Math.abs(duel({ stats: { ...online(30, 25, 30, 6000), era: era - 1 } }) - 0.5) < 1e-9);
});

test("a stranger starts from the usual figures, and leaves them little by little", () => {
  const after = (n) => duel({}, { deeds: [did(0, 0, n, n * 200), null] });
  assert.ok(after(2) - 0.5 < 0.12, "two good boules are not a level");
  assert.ok(after(2) < after(6) && after(6) < after(20));
});

test("near the end only the score counts, and a clear lead is never given as lost", () => {
  for (const size of [1, 2, 3]) {
    const weak = people(size).map((p, i) => (i % 2 ? { ...p, bot: true } : p)),
      deeds = weak.map((_, i) => (i % 2 ? null : did(20, 0, 40, 40 * 1800))),
      at = (score, goal = 13) => chances(game(score, { size, goal, level: "national", players: weak, deeds }))[0];
    assert.ok(at([0, 0]) < 0.3, "the level counts at the start");
    assert.ok(Math.round(100 * at([11, 5])) >= 90, `11 to 5, ${size} a side`);
    assert.ok(Math.abs(at([11, 5]) - chances(game([11, 5], { size }))[0]) < 1e-9);
    for (const goal of [7, 13])
      for (let b = 0; b < goal; b++)
        for (let a = 0; a < goal; a++) {
          assert.ok(at([a + 1, b], goal) >= at([a, b], goal), `${a} to ${b} in ${goal}`);
          if (a - b >= 5) assert.ok(at([a, b], goal) > 0.5, `${a} to ${b} in ${goal}`);
        }
  }
});

test("nothing is certain before the last point", () => {
  const players = people(1).map((p, i) => ({ ...p, stats: i ? online(30, 0, 30, 45000) : online(30, 29, 30, 3000) }));
  assert.deepEqual(chances(game([12, 0], { size: 1, players })).map((v) => Math.round(100 * v)), [99, 1]);
  assert.deepEqual(chances(game([13, 0], { size: 1, players })), [1, 0]);
});

test("many online games never silence the game in progress", () => {
  const gapOf = (n) => handOf(game([0, 0], { size: 1, players: [{ ...people(1)[0], stats: online(0, 0, n, n * 300) }, people(1)[1]], deeds: [did(0, 0, 20, 20 * 900), null] }), 0).gap;
  assert.ok(gapOf(5000) > 0.4);
  assert.ok(Math.abs(gapOf(5000) - gapOf(60)) < 1e-9);
});

test("the level of the computers counts, and a computer in the place of a person has none of their figures", () => {
  const against = (level) => duel({}, { level, players: [people(1)[0], { name: "Fanny", bot: true, kit: 1 }] });
  assert.ok(against("apero") > against("club") && against("club") > against("national"));
  assert.ok(Math.abs(against("club") - 0.5) < 1e-9);
  assert.ok(Math.abs(duel({ bot: true, standIn: true, stats: online(30, 28, 30, 3000) }) - 0.5) < 1e-9);
});

test("a team counts its shooter for the shots and its pointeur for the pointed boules, even with a free seat", () => {
  const team = (seat, stats) => chances(game([0, 0], { players: people(2).map((p, i) => (i === seat ? { ...p, stats } : p)) }))[0];
  assert.ok(team(2, online(30, 28, 0, 0)) > team(0, online(30, 28, 0, 0)));
  assert.ok(team(0, online(0, 0, 30, 3000)) > team(2, online(0, 0, 30, 3000)));
  const [a, b] = chances(game([3, 2], { players: [...people(2).slice(0, 3), null] }));
  assert.ok(a > 0 && a < 1 && Math.abs(a + b - 1) < 1e-9);
});

test("the boards announce the mène that can end the game", () => {
  assert.equal(headline(game([12, 3], { phase: "jack" })), "MÈNE DE MATCH");
  assert.equal(headline(game([11, 3], { phase: "jack" })), "");
  assert.equal(headline(game([12, 3], { phase: "jack", tir: {} })), "");
});

test("the words on the floor never show upside down, nor lying on their side", () => {
  const spot = { x: 0.3, z: 8 },
    b = { left: -2, right: 2, near: -0.6, far: 14 };
  for (const narrow of [true, false]) {
    assert.ok(readable(playView(spot, narrow).yaw));
    assert.ok(readable(resultView(spot, narrow).yaw));
    assert.ok(!readable(lowView(spot, b, narrow).yaw), "from behind the jack");
    for (const turned of [false, true])
      for (let id = 0; id < 40; id++) {
        const { yaw } = grandView("masters", id, { x: 0, z: 0 }, spot, narrow, 0, turned),
          across = Math.abs(yaw) > 1.2;
        assert.equal(readable(yaw), !across);
      }
  }
});

test("the words on the floor are large, and the camera sees all of them", () => {
  // Never over the boards, 2.7 m from the middle, nor past the end, even from the furthest ring.
  for (const { near, far, half } of Object.values(plates)) assert.ok(near < far && half < 2.7 && far + 4.2 < 15);
  // For the jack, over the lines of 6 and 10 m.
  assert.ok(plates.jack.near < 6 && plates.jack.far > 10);
  for (const [W, H, area] of [[1887, 994, { left: 8, right: 1879, top: 84, bottom: 796 }], [390, 844, { left: 8, right: 382, top: 128, bottom: 704 }], [844, 390, { left: 8, right: 836, top: 56, bottom: 278 }]])
    for (const plate of Object.values(plates)) {
      const view = floorView(plate, 0.8, area, W, H);
      for (const x of [0.8 - plate.half, 0.8 + plate.half])
        for (const z of [plate.near, plate.far]) {
          const at = screenAt(view, { x, z }, W, H);
          assert.ok(at.x >= area.left - 1 && at.x <= area.right + 1 && at.y >= area.top - 1 && at.y <= area.bottom + 1, `${W}x${H}`);
        }
      // Under the roof.
      assert.ok(view.y < 10, `${view.y}`);
    }
});

test("the round screen above the court is not drawn before it can come between the camera and the ground", () => {
  for (const [W, H, area] of [[1887, 994, { left: 8, right: 1879, top: 160, bottom: 854 }], [412, 915, { left: 8, right: 404, top: 128, bottom: 775 }], [844, 390, { left: 8, right: 836, top: 56, bottom: 278 }]]) {
    const narrow = W / H < 0.83;
    for (const [plate, from] of [[plates.jack, jackView({ x: 0, z: 8.25 }, narrow)], [plates.ring, playView({ x: 0, z: 8 }, narrow, H)]]) {
      const to = floorView(plate, 0, area, W, H);
      for (let u = 0; u <= 1; u += 0.02) {
        const [y, pitch, fov] = ["y", "pitch", "fov"].map((k) => (from[k] ?? usualFov) + (to[k] - (from[k] ?? usualFov)) * u);
        // The bottom of that screen is 7 m high: a camera lower than that has it over the ground only when it looks up.
        assert.ok(y < 7 || fromAbove(pitch), `${W}x${H} ${u}`);
        // It never goes away in plain sight: the picture is already under the height of the camera.
        if (fromAbove(pitch)) assert.ok(pitch > (fov * Math.PI) / 360, `${W}x${H} ${u}`);
      }
      assert.ok(fromAbove(to.pitch));
    }
    // The magnifier, in full screen or in its corner, looks from above too.
    assert.ok(fromAbove(topView({ x: 0, z: 8.25 }, false, narrow).pitch));
  }
  assert.ok(fromAbove(lensView({ x: 0, z: 8 }, [{ x: 2, z: 9 }]).pitch));
  // The views of the hall keep it.
  for (const narrow of [true, false])
    for (let n = 0; n < 4; n++) assert.ok(!fromAbove(grandView("masters", n, { x: 0, z: 1.05 }, null, narrow, 0, false).pitch));
});

test("the chances count from 50 / 50 to the real figure, before the camera leaves", () => {
  assert.deepEqual(counted([0.8, 0.2], 0), [0.5, 0.5]);
  const [a, b] = counted([0.8, 0.2], reading.wait + reading.count / 3);
  assert.ok(a > 0.5 && a < 0.8 && Math.abs(a + b - 1) < 1e-9);
  assert.deepEqual(counted([0.8, 0.2], reading.chances - 1).map((v) => Math.round(100 * v)), [80, 20]);
});
