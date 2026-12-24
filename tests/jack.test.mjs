import test from "node:test";
import assert from "node:assert/strict";
import { lobby, start, begin, bot, jack, throwBall, automatic, perform } from "../lib/game.mjs";
import { bounds, dist, tuning } from "../lib/physics.mjs";
import { faultOf, headTo, missesOf, placing, pullAt, range, runAt, spotAt, throwing } from "../lib/jack.mjs";
import { jackView, opposite } from "../lib/cameras.mjs";
import { tipFor } from "../lib/tips.mjs";

function match(size = 2, level = "club") {
  const g = lobby(size, "port", 13, level);
  g.players = g.players.map((_, i) => ({ ...bot(i), bot: false }));
  start(g, 0);
  g.soil = 1;
  return g;
}
const at = (d, x = 0) => ({ ...spotAt({ x, z: 8.25 }, d), style: 0, error: 0 });

test("Un cochonnet entre 6 et 10 m est bon et s’arrête où on l’a lâché", () => {
  for (const d of [6.01, 8, 9.99]) {
    const g = match();
    throwBall(g, at(d, 0.4));
    assert.ok(Math.abs(dist(jack(g)) - 0.25 - d) < 0.01);
    assert.equal(g.phase, "play");
    assert.equal(g.turn % 2, 0);
  }
});

for (const size of [1, 2, 3])
  test(`${size} contre ${size} · un cochonnet raté passe à l’équipe adverse, qui n’ouvre pas pour autant`, () => {
    const g = match(size);
    throwBall(g, at(5.2));
    assert.equal(g.last.fault, "court");
    assert.equal(g.phase, "jack");
    assert.equal(g.turn % 2, 1);
    assert.deepEqual(g.balls, []);
    assert.ok(throwing(g));
    throwBall(g, at(8));
    assert.equal(g.phase, "play");
    assert.equal(g.last.fault, undefined);
    // Art. 7 and 16: the team that opened the mène plays the first boule.
    assert.equal(g.turn % 2, 0);
    assert.ok(g.left.every((n, _, all) => n === all[0]));
  });

test("Raté par les deux équipes, il est posé par la première, toujours à une place valable", () => {
  for (const z of [1, 8, 15]) {
    const g = match();
    throwBall(g, at(5.4));
    throwBall(g, at(11));
    assert.equal(g.last.fault, "long");
    assert.ok(placing(g));
    assert.equal(g.turn % 2, 0);
    throwBall(g, { x: 0, z, style: 0, error: 0 });
    assert.equal(g.phase, "play");
    assert.equal(faultOf(g, jack(g)), null);
    assert.equal(g.turn % 2, 0);
    begin(g);
    assert.equal(missesOf(g), 0);
  }
});

test("Sorti sur le côté, ou à moins de 50 cm du fond : raté", () => {
  const g = match();
  throwBall(g, at(9.9, 1.9));
  assert.equal(g.last.fault, "sorti");
  const deep = match();
  deep.origin = { x: 0, z: 4.6 };
  throwBall(deep, at(9.9));
  assert.equal(deep.last.fault, "fond");
});

test("Un lancer de 10 m reste possible d’où que parte la mène", () => {
  const g = match();
  for (const z of [0.8, 4.2]) {
    g.origin = { x: 0, z };
    assert.equal(faultOf(g, spotAt({ x: 0, z: 8.25 }, range[1])), null);
  }
});

test("La direction reste dans le terrain", () => {
  const g = match();
  g.origin = { x: 1.6, z: 1 };
  for (const x of [-9, 0, 9]) {
    const p = headTo(g, { x, z: 6 }),
      b = bounds(g.origin);
    assert.ok(p.x > b.left && p.x < b.right);
  }
});

test("Le cochonnet file de plus en plus vite et dépasse la zone des deux côtés", () => {
  assert.ok(runAt(0) < range[0] && runAt(1) > range[1]);
  const when = (d) => ((d - tuning.jack.from) / (tuning.jack.to - tuning.jack.from)) ** (1 / tuning.jack.curve);
  assert.ok(Math.abs(runAt(when(8)) - 8) < 1e-9);
  assert.ok(when(6.5) - when(6) > 1.3 * (when(10) - when(9.5)));
});

test("Les ordis ratent parfois le cochonnet, moins souvent s’ils sont forts", () => {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const share = (level) => {
    let misses = 0;
    for (let i = 0; i < 1500; i++) {
      const g = match(2, level);
      g.players = g.players.map((p) => ({ ...p, bot: true }));
      throwBall(g, automatic(g, random), random);
      misses += !!g.last.fault;
    }
    return misses / 1500;
  };
  const [apero, club, national] = ["apero", "club", "national"].map(share);
  console.log("cochonnets ratés", { apero, club, national });
  assert.ok(apero > club && club > national && apero < 0.2 && national < 0.03);
});

test("Une partie commencée avant la règle continue", () => {
  const g = match();
  delete g.misses;
  assert.ok(throwing(g));
  perform(g, { action: "throw", aim: at(5) }, g.turn);
  assert.equal(g.misses, 1);
});

test("L’astuce explique le cochonnet qui change de main", () => {
  const g = match();
  throwBall(g, at(5));
  assert.match(tipFor(g).text, /aux Fadas de le lancer.*Les Cigales joueront/);
  throwBall(g, at(5));
  assert.match(tipFor(g).text, /aux Cigales de poser/);
});

test("Plus on tire en arrière, plus le cochonnet part loin, et revenir au départ annule", () => {
  for (const height of [390, 844, 1080]) {
    const { rest, full } = tuning.jack.pull,
      at = (share) => pullAt(0, share * height, height);
    assert.equal(at(0), null);
    assert.equal(at(rest * 0.9), null);
    assert.equal(pullAt(200, 0, height), null);
    assert.equal(pullAt(0, -200, height), null);
    assert.ok(at(rest) < range[0] && at(full) > range[1]);
    assert.equal(at(0.5), tuning.jack.to);
    for (let s = rest; s < full - 0.01; s += 0.01) assert.ok(at(s + 0.01) > at(s));
  }
});

test("Le cochonnet part à l’écran à l’opposé du geste", () => {
  for (const narrow of [false, true])
    for (const x of [-0.8, 0, 0.8]) {
      const view = jackView({ x, z: 8.25 }, narrow),
        screen = (px, pz) => {
          const deep = Math.cos(view.pitch) * (pz - view.z) + Math.sin(view.pitch) * view.y;
          return [(px - view.x) / deep, (Math.cos(view.pitch) * view.y - Math.sin(view.pitch) * (pz - view.z)) / deep];
        };
      for (const [dx, dy] of [[0, 100], [40, 120], [-60, 90]]) {
        const to = opposite(view, dx, dy),
          [x0, y0] = screen(0, 0),
          [x1, y1] = screen((to.x / to.z) * 8, 8);
        assert.ok(to.z > 0 && y1 < y0);
        assert.ok(Math.abs((x1 - x0) / (y1 - y0) - dx / dy) < 1e-9);
      }
    }
});
