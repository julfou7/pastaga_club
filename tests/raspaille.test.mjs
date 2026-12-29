import test from "node:test";
import assert from "node:assert/strict";
import { callFor } from "../lib/calls.mjs";
import { automatic, bot, lobby, pathBlocked, perform, start } from "../lib/game.mjs";
import { boardsOf, soilOf } from "../lib/ground.mjs";
import { short } from "../lib/plan.mjs";
import { dist, shotWindow, simulate, sweepOf, sweetSpot } from "../lib/physics.mjs";

// Tirer court : au fer, 2 à 3 m avant la boule, qui est touchée au rebond et en roulant. C'est la raspaille du jeu.
const fer = 2,
  maps = ["port", "candou", "vague", "finale", "masters"],
  origin = { x: 0, z: 1.05 };
function dice(seed) {
  return () => (seed = (seed * 48271) % 2147483647) / 2147483647;
}
// Out of 100 shots of a hand with this standard error (ms) on each gauge: hits and carreaux, on every map in turn.
function shots({ k, len, back, ms, before = [], n = 500 }) {
  const random = dice(11 + k),
    slip = () => (2 * ms * Math.sqrt(-2 * Math.log(random())) * Math.cos(2 * Math.PI * random())) / sweepOf(fer),
    z = len - back,
    foe = { id: 1, k: 1, player: 1, x: 0, z: len };
  let hits = 0, carreaux = 0, lost = 0;
  for (let i = 0; i < n; i++) {
    const g = { map: maps[i % 5], soil: 1 + i * 7919, origin, round: 1, players: [] },
      move = {
        k, actor: 0, id: 9, before: [foe, ...before], origin, soil: soilOf(g), boards: boardsOf(g),
        aim: { x: 0, z, style: fer, line: slip(), error: sweetSpot(k, fer, z) + slip() },
      },
      film = simulate(move),
      gone = (p) => !film.end.some((q) => q.id === p.id && dist(p, q) <= 0.2);
    hits += gone(foe);
    carreaux += callFor(move, film) === "carreau";
    lost += before.some(gone);
  }
  return { hits: (100 * hits) / n, carreaux: (100 * carreaux) / n, lost: (100 * lost) / n };
}

test("Tirer court : à 10 m, un pointeur touche nettement plus souvent que plein fer", () => {
  for (const ms of [20, 35]) {
    const straight = shots({ k: 0, len: 10, back: 0, ms, n: 1000 }),
      early = shots({ k: 0, len: 10, back: 2.5, ms, n: 1000 });
    assert.ok(early.hits > straight.hits + 5, `${ms} ms : ${early.hits} contre ${straight.hits}`);
    assert.ok(early.hits > 20 && early.hits < 55, `${early.hits}`);
  }
});

test("Tirer court : même un geste parfait ne touche pas à tous les coups, plein fer si", () => {
  for (const k of [0, 1, 2]) {
    assert.equal(shots({ k, len: 8, back: 0, ms: 0, n: 100 }).hits, 100);
    const { hits } = shots({ k, len: 8, back: 2.5, ms: 0 });
    assert.ok(hits > 35 && hits < 75, `${k} : ${hits}`);
  }
});

test("Tirer court : presque jamais de carreau", () => {
  for (const k of [0, 1, 2])
    for (const len of [8, 10])
      for (const back of [2, 3]) {
        const { carreaux } = shots({ k, len, back, ms: 20 });
        assert.ok(carreaux <= 1.5, `${k}, ${len} m, ${back} m avant : ${carreaux} %`);
      }
});

test("Plus la boule tombe près, plus les deux verts sont larges", () => {
  for (const k of [0, 1, 2]) {
    const [far, middle, near] = [10, 8, 7].map((len) => shotWindow(k, len)),
      width = ([lo, hi]) => hi - lo;
    for (const key of ["line", "force"]) assert.ok(width(far[key]) < 0.7 * width(middle[key]) && width(middle[key]) < width(near[key]), `${k} ${key}`);
  }
});

test("Tirer court : une boule à soi sur le passage part souvent avec, plein fer passe par-dessus", () => {
  const before = [{ id: 2, k: 1, player: 0, x: 0, z: 7.3 }];
  assert.ok(shots({ k: 1, len: 8, back: 2.5, ms: 0, before }).lost > 30);
  assert.equal(shots({ k: 1, len: 8, back: 0, ms: 0, before }).lost, 0);
});

const jack = { id: 0, k: 3, player: 0, x: 0.3, z: 8.1 },
  foe = { id: 1, k: 1, player: 1, x: 0, z: 8 };
function game(balls) {
  const g = lobby(2, "port");
  g.players = g.players.map((_, i) => bot(i));
  start(g, 0);
  // The tireur of team 0 is to play.
  return Object.assign(g, { phase: "play", balls, turn: 2, call: true, soil: 0 });
}

test("L’ancien lancer Raspaille est refusé, et une partie qui en garde un se relit comme un tir au fer", () => {
  const aim = { x: 0, z: 8, line: 0, error: 0 };
  assert.throws(() => perform(game([jack, foe]), { action: "throw", aim: { ...aim, style: 3 } }, 2));
  const move = { k: 1, actor: 0, id: 9, before: [foe], origin };
  assert.deepEqual(simulate({ ...move, aim: { ...aim, style: 3 } }).end, simulate({ ...move, aim: { ...aim, style: fer } }).end);
});

test("L’ordi ne tire court que si le passage est libre et que ça touche plus souvent", () => {
  const poor = (balls, z = 8) => Object.assign(game(balls), { level: "apero" }),
    open = poor([jack, foe]),
    shut = poor([jack, foe, { ...foe, id: 2, player: 0, x: 0.05, z: 7 }]);
  assert.ok(!pathBlocked(open, foe));
  assert.ok(pathBlocked(shut, foe));
  // Before the landing, a boule is flown over.
  assert.ok(!pathBlocked(poor([jack, foe, { ...foe, id: 2, player: 0, x: 0.05, z: 4 }]), foe));
  // Draws in turn: only for a blocked way, whether the computer sees it, then whether it likes to shoot short.
  const draws = (...list) => () => list.shift() ?? 0.5,
    early = (aim) => aim.style === fer && Math.abs(dist(aim) - (8 - short.back)) < 0.01;
  assert.ok(early(automatic(open, draws(0))));
  assert.equal(automatic(open, draws(0.99)).z, 8);
  assert.equal(automatic(shut, draws(0.99, 0)).z, 8);
  // Close enough, a good tireur has nothing to gain from it. From afar, it has.
  const good = (z) => automatic(Object.assign(game([{ ...jack, z: z + 0.1 }, { ...foe, z }]), { level: "national" }), draws(0)).z;
  assert.equal(good(7), 7);
  assert.ok(good(10) < 8);
});
