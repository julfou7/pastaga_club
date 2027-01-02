import assert from "node:assert/strict";
import test from "node:test";
import { bot, lobby, start } from "../lib/game.mjs";
import { boardsOf } from "../lib/ground.mjs";
import { maps } from "../lib/maps.mjs";
import { createParty } from "../lib/pace.mjs";
import { bounds, faceAt } from "../lib/physics.mjs";
import { ownView, playView, resultView } from "../lib/cameras.mjs";
import { advance, depart, gesture, stance, stoop, turned } from "../lib/gait.mjs";
import { createSideline, masks, sidelineClock, sideline, wayOf } from "../lib/sideline.mjs";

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
          const off = p.x * p.way - (p.way > 0 ? b.right : -b.left);
          assert.ok(off > faceAt(p.way > 0 ? boards.right : boards.left, p.z - b.near) + 0.1, `${map} ${off}`);
        }
      });
    }
});

test("Personne ne se met en route pendant qu'on se prépare à lancer ni pendant un lancer", () => {
  let trips = 0,
    late = 0;
  const g = game(3),
    edge = createSideline(draws(5)),
    away = new Map();
  let freed = 0;
  for (let t = 0; t < 600; t += 1 / 30) {
    const turn = Math.floor(t / 14) % 6,
      flying = t % 14 > 11;
    if (t % 14 < 1 / 30) freed = t;
    const people = edge.step({ g, dt: 1 / 30, ring: [turn], flying, ball: flying ? { x: 0, y: 0.5, z: 5 } : null });
    for (const p of people) {
      if (p.trip && !away.get(p.seat)) {
        trips++;
        if (t > 2) late = Math.max(late, t - freed);
      }
      // Everyone is back on their two feet long before the end of the aim.
      if (t % 14 > 7) assert.equal(p.speed, 0);
      away.set(p.seat, !!p.trip);
    }
  }
  assert.ok(trips > 40, `${trips} trajets`);
  assert.ok(late < sideline.free + 1.4, `${late}`);
});

test("Ils ne se rentrent jamais dedans", () => {
  let least = Infinity;
  for (const size of [2, 3])
    live(game(size), 400, (people) => {
      for (const p of people) for (const o of people) if (o !== p && o.way === p.way) least = Math.min(least, Math.hypot(o.x - p.x, o.z - p.z));
    });
  assert.ok(least > 0.45, `au plus près : ${least}`);
});

test("Un pied posé ne glisse pas, à l'aller comme au retour, des deux côtés, et le trajet finit où il faut", () => {
  for (const way of [1, -1])
    for (const far of [-3.4, -1.8, -0.9, 0.9, 1.3, 2.2, 3.4]) {
      const yaw = (-way * Math.PI) / 2,
        p = { x: 3 * way, z: 9, yaw, seed: 0.4 };
      p.feet = stance(p, yaw);
      p.trip = depart(p, { x: 3 * way, z: 9 + far, yaw });
      let last = structuredClone(p.feet),
        time = 0;
      const { trip } = p;
      for (let more = true; more; time += 1 / 60) {
        more = advance(p, 1 / 60);
        for (const s of ["l", "r"]) {
          const moved = Math.hypot(p.feet[s].x - last[s].x, p.feet[s].z - last[s].z);
          if (!trip.air[s].some(([a, b]) => trip.at > a - 2 && trip.at < b + 2)) assert.ok(moved < 0.002, `${far} ${s} ${moved}`);
          assert.ok(moved < 0.1);
        }
        last = structuredClone(p.feet);
      }
      assert.ok(Math.abs(p.z - 9 - far) < 0.02 && Math.abs(turned(p.yaw - yaw)) < 0.05, `${p.z} ${p.yaw}`);
      assert.ok(time < 6.6, `${time}`);
    }
  const p = { x: 3, z: 9, yaw: 0, seed: 0.4 };
  p.feet = stance(p, 0);
  assert.equal(depart(p, { x: 3, z: 9.5, yaw: 0 }), null);
});

test("Ramasser se fait sur place, les deux pieds au sol, bien plus bas, en moins de 3 s", () => {
  const p = { x: 3, z: 9, yaw: -1.4, seed: 0.4 };
  p.feet = stance(p, p.yaw);
  p.trip = stoop(p);
  const feet = structuredClone(p.feet),
    { stood } = p.trip.gait;
  let time = 0,
    low = 9;
  for (let more = true; more; time += 1 / 60) {
    more = advance(p, 1 / 60);
    low = Math.min(low, p.trip.now[3]);
    assert.ok(Math.hypot(p.x - 3, p.z - 9) < 0.35);
    for (const s of ["l", "r"]) assert.ok(p.feet[s].x === feet[s].x && p.feet[s].z === feet[s].z);
  }
  assert.ok(low < stood - 0.1, `${low} ${stood}`);
  assert.ok(time < 3 && Math.abs(turned(p.yaw + 1.4)) < 0.05 && Math.hypot(p.x - 3, p.z - 9) < 0.05, `${time} ${p.yaw} ${p.x}`);
});

test("Un geste boucle sans à-coup, et chacun a le sien", () => {
  for (const does of ["hang", "hips", "fold", "talk"])
    for (const seed of [0.1, 0.4, 0.8]) {
      let last = gesture(does, 0, seed);
      for (let t = 1 / 60; t < 20; t += 1 / 60) {
        const now = gesture(does, t, seed);
        now.forEach((v, k) => assert.ok(Math.abs(v - last[k]) < 0.16, `${does} ${k} ${t} ${v - last[k]}`));
        last = now;
      }
    }
  assert.equal(gesture("back", 0, 0.5), null);
});

test("Pendant une mène, deux partenaires chuchotent sans bouger les mains, et se taisent pendant un lancer", () => {
  let words = 0;
  const g = game(2),
    edge = createSideline(draws(3));
  for (let t = 0; t < 240; t += 1 / 30) {
    const flying = t % 20 > 17,
      people = edge.step({ g, dt: 1 / 30, ring: [0], flying });
    for (const p of people) {
      assert.ok(!["talk", "point"].includes(p.does));
      if (p.whisper > 0.5) {
        assert.equal(p.seat % 2, 1);
        words++;
      }
      if (t % 20 > 18.5) assert.ok(p.whisper < 0.1);
    }
  }
  assert.ok(words > 200, `${words}`);
  live(game(1), 60, (people) => people.forEach((p) => assert.ok(p.whisper === 0)));
});

test("À la fin de la mène, tous viennent voir le jeu et en parlent, sans réagir au résultat", () => {
  const g = game(2),
    edge = live(g, 20, () => {});
  let people,
    talks = 0;
  for (let t = 0; t < 14; t += 1 / 30) {
    people = edge.step({ g, dt: 1 / 30, ring: [], over: true });
    for (const p of people) {
      assert.ok(["hang", "hips", "back", "fold", "talk", "point"].includes(p.does));
      if (p.does === "talk") talks++;
    }
  }
  assert.ok(talks > 60);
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

test("les deux jauges gardent les mêmes joueurs de côté, poses et ombres, sans retour en arrière", () => {
  const clock = sidelineClock();
  let steps = 0, poses = 0;
  const step = () => ({ people: [++steps] }), place = () => [++poses];
  clock.gauge(true, 100);
  const edge = clock.edge(step), figures = clock.figures(place);
  for (let now = 100; now < 2800; now += 33) {
    if (now > 1300) clock.gauge(true, now);
    assert.equal(clock.time(now), 100);
    assert.equal(clock.edge(step), edge);
    assert.equal(clock.figures(place), figures);
  }
  assert.deepEqual([steps, poses], [1, 1]);
  clock.gauge(false, 2800);
  assert.equal(clock.time(2816), 116);
  assert.notEqual(clock.edge(step), edge);
  assert.notEqual(clock.figures(place), figures);
  clock.gauge(true, 3000);
  assert.equal(clock.edge(() => null), null);
  assert.equal(clock.edge(step), null);
  clock.gauge(false, 3100);
  assert.equal(clock.time(3116), 316);
});
