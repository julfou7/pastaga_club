import assert from "node:assert/strict";
import test from "node:test";
import { bot, lobby, start } from "../lib/game.mjs";
import { boardsOf } from "../lib/ground.mjs";
import { maps } from "../lib/maps.mjs";
import { createParty } from "../lib/pace.mjs";
import { bounds, faceAt } from "../lib/physics.mjs";
import { ownView, playView, resultView } from "../lib/cameras.mjs";
import { createSideline, masks, sideline, wayOf } from "../lib/sideline.mjs";

// Always the same draws.
const draws = (n = 7) => () => (n = (n * 16807) % 2147483647) / 2147483647;
function game(size, map = "masters", x = 0) {
  const g = lobby(size, map, 13, "club");
  g.players = g.players.map((_, i) => bot(i));
  start(g);
  g.origin = { x, z: 1.2 };
  g.phase = "play";
  g.balls = [{ id: 1, k: 3, x: 0.2, z: 8.2, r: 0.015 }];
  return g;
}
// Lives `seconds` of a game where each one throws in turn. `see(people, now)`: told of every picture.
function live(g, seconds, see) {
  const edge = createSideline(draws());
  for (let t = 0; t < seconds; t += 1 / 30) {
    const turn = Math.floor(t / 14) % g.players.length,
      flying = t % 14 > 11;
    see(edge.step({ g, dt: 1 / 30, ring: [turn], flying, ball: flying ? { x: 0, y: 0.5, z: 5 } : null }), { t, turn });
  }
  return edge;
}

test("Au bord du terrain, tout le monde est là sauf celui qui lance, chacun de son côté", () => {
  for (const size of [1, 2, 3])
    live(game(size), 90, (people, { turn }) => {
      assert.deepEqual(people.map((p) => p.seat).sort(), [...Array(size * 2).keys()].filter((i) => i !== turn));
      for (const p of people) assert.ok(p.x * wayOf(p.seat) > 0);
    });
});

test("Les joueurs qui attendent restent derrière les planches de chaque terrain, même quand le rond n'est pas au milieu", () => {
  for (const map of Object.keys(maps))
    for (const x of [-1.2, 0, 1.2]) {
      const g = game(3, map, x),
        b = bounds(g.origin),
        boards = boardsOf(g);
      live(g, 80, (people) => {
        for (const p of people) {
          assert.ok(p.z < b.far && Number.isFinite(p.x + p.z + p.yaw + p.head.yaw), `${map} ${b.far} ${JSON.stringify(p)}`);
          // Whoever has just thrown first leaves the court, beside the circle.
          if (p.z < 3) continue;
          const off = p.x * p.way - (p.way > 0 ? b.right : -b.left);
          assert.ok(off > faceAt(p.way > 0 ? boards.right : boards.left, p.z - b.near) + 0.1, `${map} ${off}`);
        }
      });
    }
});

test("Ils se déplacent, sans jamais se rentrer dedans", () => {
  let steps = 0,
    least = Infinity;
  live(game(3), 240, (people) => {
    for (const p of people) {
      if (p.speed > 0.5 && p.z > 6) steps++;
      for (const o of people) if (o !== p && o.way === p.way) least = Math.min(least, Math.hypot(o.x - p.x, o.z - p.z));
    }
  });
  assert.ok(steps > 150, `${steps} images de marche`);
  assert.ok(least > 0.45, `au plus près : ${least}`);
});

test("Deux partenaires qui attendent parlent ensemble, jamais pendant un lancer, et personne ne parle seul", () => {
  let talks = 0,
    faces = 0;
  const g = game(2),
    edge = createSideline(draws(3));
  for (let t = 0; t < 120; t += 1 / 30) {
    const flying = t % 20 > 17,
      people = edge.step({ g, dt: 1 / 30, ring: [0], flying });
    for (const p of people) {
      if (p.does !== "talk" && p.does !== "point") continue;
      assert.equal(p.seat % 2, 1);
      assert.ok(!flying);
      talks++;
      const mate = people.find((o) => o !== p && o.seat % 2 === 1);
      if (Math.cos(p.yaw) * (mate.z - p.z) > 0) faces++;
    }
  }
  assert.ok(talks > 600, `${talks}`);
  assert.ok(faces > 0.7 * talks);
  live(game(1), 60, (people) => people.forEach((p) => assert.ok(!["talk", "point"].includes(p.does))));
});

test("À la fin de la mène, l'équipe qui marque se réjouit et tous viennent voir le jeu", () => {
  const g = game(2),
    edge = live(g, 20, () => {}),
    seen = { 0: new Set(), 1: new Set() };
  let people;
  for (let t = 0; t < 12; t += 1 / 30) {
    people = edge.step({ g, dt: 1 / 30, ring: [], over: true, won: 1 });
    for (const p of people) if (p.act) seen[p.seat % 2].add(p.act);
  }
  assert.deepEqual([...seen[0]], ["sigh"]);
  assert.ok(seen[1].size && !seen[1].has("sigh"));
  assert.equal(people.length, 4);
  for (const p of people) assert.ok(Math.abs(p.z - 8.2) < 1.6, `${p.z}`);
});

test("Personne ne cache le jeu : ni depuis le rond, ni quand une caméra passe derrière", () => {
  for (const size of [1, 3])
    for (const x of [-1.2, 0, 1.2]) {
      const g = game(size, "masters", x),
        b = bounds(g.origin),
        spots = [];
      for (let z = 2; z < b.far; z += 0.7) for (let k = 0; k <= 8; k++) spots.push({ x: b.left + (k / 8) * 4, y: 0.04, z });
      live(g, 60, (people) => {
        for (const cam of [playView({ x: 0.2, z: 8.2 }, true), resultView({ x: 0.2, z: 8.2 }, true), ownView("tire", { x: 0.2, z: 8.2 }, [], { left: 0, right: 411, top: 100, bottom: 700 }, 411, 891)])
          for (const p of people) if (p.z > 6) assert.ok(!masks(cam, p, spots));
      });
    }
  assert.ok(masks({ x: 5, y: 1.5, z: 8 }, { x: 3, z: 8 }, [{ x: 0, y: 0, z: 8 }]));
  assert.ok(!masks({ x: 5, y: 6, z: 8 }, { x: 3, z: 8 }, [{ x: 0, y: 0, z: 8 }]));
  assert.ok(masks({ x: 2.2, y: 1, z: 8 }, { x: 3, z: 8.4 }, []));
});

test("Quand le rond bouge avant la première mène, ils ne bougent pas avec lui", () => {
  const g = game(1),
    edge = live(g, 5, () => {}),
    before = edge.people.map((p) => p.x + g.origin.x);
  g.origin = { x: 0.8, z: 1.5 };
  edge.step({ g, dt: 0.001, ring: [0] });
  edge.people.forEach((p, i) => assert.ok(Math.abs(p.x + g.origin.x - before[i]) < 0.02));
  assert.equal(sideline.aside, 3.05);
});

test("Sur un appareil trop lent, ceux du bord partent d'abord, et reviennent s'ils n'y sont pour rien", () => {
  const frames = (party, gap, n) => { for (let i = 0; i < n; i++) party.saw(gap); },
    good = createParty();
  frames(good, 16, 2000);
  assert.ok(good.here);
  const guilty = createParty();
  frames(guilty, 30, 200);
  assert.ok(!guilty.here);
  let missed = 0;
  for (; !guilty.here; missed++) {
    frames(guilty, 16, 100);
    guilty.next();
  }
  assert.equal(missed, 2 + 3);
  const innocent = createParty();
  frames(innocent, 30, 200);
  for (let i = 0; i < 2; i++) {
    frames(innocent, 30, 100);
    innocent.next();
  }
  assert.ok(innocent.here);
  frames(innocent, 30, 400);
  assert.ok(innocent.here);
});
