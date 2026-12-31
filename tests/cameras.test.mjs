import { readFileSync } from "node:fs";
import test from "node:test";
import { PerspectiveCamera, Vector3 } from "three";
import assert from "node:assert/strict";
import { bounds, landing, simulate } from "../lib/physics.mjs";
import { durationFor } from "../lib/game.mjs";
import { circleAt, home, room } from "../lib/circle.mjs";
import { between } from "../lib/film.mjs";
import { maps } from "../lib/maps.mjs";
import { outer } from "../lib/rings.mjs";
import {
  closeView,
  groundReach,
  groundView,
  childFoot,
  overHead,
  playView,
  resultView,
  ringView,
  jackFollow,
  jackView,
  lensView,
  zoomView,
  zoomReach,
  zoomTall,
  inLens,
  measureBox,
  planBox,
  planReach,
  planView,
  shotView,
  slowExtra,
  startAt,
  drawFrom,
  throwTime,
  timing,
  traceView,
  groundAt,
  screenAt,
  grandView,
  watchTurn,
  watched,
  nextView,
  drawOf,
  lasts,
  acrossView,
  lowView,
  sideView,
  strays,
  chaseView,
  gameView,
  holds,
  ownFollow,
  ownStay,
  ownView,
} from "../lib/cameras.mjs";
import { gestureFor } from "../lib/gesture.mjs";

// Where a point falls on the screen, from -1 to 1 on both axes, or null behind the camera.
function seen(cam, { x, y = 0, z }, aspect) {
  const dx = x - cam.x,
    dy = y - cam.y,
    dz = z - cam.z,
    right = dx * Math.cos(cam.yaw) - dz * Math.sin(cam.yaw),
    ahead = dx * Math.sin(cam.yaw) + dz * Math.cos(cam.yaw),
    depth = ahead * Math.cos(cam.pitch) - dy * Math.sin(cam.pitch),
    up = ahead * Math.sin(cam.pitch) + dy * Math.cos(cam.pitch);
  if (depth <= 0.05) return null;
  const f = 1 / Math.tan(((cam.fov ?? 42) * Math.PI) / 360);
  return { x: (right / depth) * (f / aspect), y: (up / depth) * f };
}
const inside = (p, m = 1) => p && Math.abs(p.x) < m && Math.abs(p.y) < m;
const spots = [];
for (const origin of [{ x: 0, z: 0.8 }, { x: 1.6, z: 4.2 }, { x: -1.6, z: 2.5 }])
  for (const x of [-1.7, 0, 1.7])
    for (const z of [6.3, 8, 10])
      if (z < bounds(origin).far - 0.5)
        spots.push({ b: bounds(origin), jack: { x: x - origin.x, z } });

test("Chaque caméra garde le cochonnet à l’image, sur ordinateur et sur téléphone", () => {
  for (const [narrow, aspect] of [[false, 16 / 9], [true, 390 / 844]])
    for (const { b, jack } of spots) {
      if (Math.abs(jack.x) > 2.2) continue;
      const views = {
        close: closeView(jack, 1, narrow),
        shot: shotView(jack, b, narrow),
        followed: shotView(jack, b, narrow, 1),
        result: resultView(jack, narrow),
        play: playView(jack, narrow),
      };
      for (const [name, cam] of Object.entries(views))
        assert.ok(inside(seen(cam, jack, aspect)), `${name} ${narrow} ${JSON.stringify(jack)}`);
    }
});

test("En « Pointer », on voit le cochonnet, l’endroit où tomber et un peu de sol avant", () => {
  for (const [narrow, aspect] of [[false, 16 / 9], [true, 390 / 844]])
    for (const { jack } of spots) {
      if (Math.abs(jack.x) > 2.2) continue;
      const cam = playView(jack, narrow, narrow ? 844 : 810);
      assert.ok(inside(seen(cam, jack, aspect)));
      for (const k of [0, 1, 2]) {
        const spot = landing(k, 0, jack),
          at = seen(cam, { x: spot.x, z: spot.z - 0.3 }, aspect);
        // Above the buttons.
        assert.ok(inside(at) && at.y > -0.48, `${narrow} ${k} ${JSON.stringify([jack, at])}`);
      }
    }
});

// The screens and what their banners leave free, as in lib/court.js.
const screens = [
  [412, 892, { left: 8, right: 404, top: 128, bottom: 752 }],
  [892, 412, { left: 8, right: 884, top: 56, bottom: 330 }],
  [1440, 810, { left: 8, right: 1432, top: 84, bottom: 718 }],
  [1887, 994, { left: 8, right: 1879, top: 84, bottom: 902 }],
];
const inArea = (cam, p, [W, H, area]) => {
  const at = seen(cam, p, W / H),
    x = ((at.x + 1) / 2) * W,
    y = ((1 - at.y) / 2) * H;
  return x > area.left - 1 && x < area.right + 1 && y > area.top - 1 && y < area.bottom + 1;
};

test("Le plan, quand un autre joue, montre le rond et le terrain jusqu’à 10 m au lancer du cochonnet", () => {
  for (const screen of screens)
    for (const { b } of spots) {
      const cam = planView(planBox(null, [], null, b), screen[2], screen[0], screen[1]);
      for (const p of [{ x: 0, z: -0.25 }, { x: 0, z: 10 }, { x: b.left, z: 8 }, { x: b.right, z: 8 }])
        assert.ok(inArea(cam, p, screen), JSON.stringify([screen, b, p]));
    }
});

test("Le plan garde à l’image le cochonnet, les boules proches et la boule lancée, du rond à l’arrêt", () => {
  for (const screen of screens)
    for (const { b, jack } of spots) {
      const boules = [{ x: jack.x + 0.4, z: jack.z - 0.9 }, { x: jack.x - 1.6, z: jack.z + 1.2 }],
        still = planView(planBox(jack, boules, null, b), screen[2], screen[0], screen[1]);
      for (const p of [jack, ...boules]) assert.ok(inArea(still, p, screen));
      let last = Infinity;
      for (const z of [0, 2, 4, 6]) {
        const thrown = { x: 0, z },
          cam = planView(planBox(jack, boules, thrown, b), screen[2], screen[0], screen[1]);
        for (const p of [jack, thrown, ...boules]) assert.ok(inArea(cam, p, screen), JSON.stringify([screen, jack, z]));
        // It only gets closer as the boule comes.
        assert.ok(cam.y <= last + 1e-9);
        last = cam.y;
      }
    }
});

test("Une boule trop loin du cochonnet ou sortie du terrain n’éloigne pas le plan", () => {
  const b = bounds({ x: 0, z: 1 }),
    jack = { x: 0, z: 8 },
    alone = planBox(jack, [], null, b);
  assert.deepEqual(planBox(jack, [{ x: 0, z: 3 }], null, b), alone);
  assert.ok(planBox(jack, [], { x: 9, z: 30 }, b).far <= b.far + 0.4);
  assert.ok(planBox(jack, [], { x: 9, z: 30 }, b).right <= b.right + 0.4);
  assert.equal(planBox(jack, [], null, b, true).right, planReach.zoom);
  // For a teammate, the place where a pointed boule lands is there too, unless one asks for the boules.
  assert.deepEqual(planBox(jack, [], null, b, false, true), { ...alone, near: jack.z * planReach.landing });
  assert.deepEqual(planBox(jack, [], null, b, true, true), planBox(jack, [], null, b, true));
});

test("Le début de mène montre tout le rond de lancer", () => {
  for (const [narrow, aspect] of [[false, 16 / 9], [true, 390 / 844]])
    for (const [x, z] of [[outer, 0], [-outer, 0], [0, outer], [0, -outer]])
      assert.ok(inside(seen(ringView(narrow), { x, z }, aspect), 0.85), `${narrow} ${x} ${z}`);
});

test("Au lancer du cochonnet, on voit tout le rond et le terrain jusqu’à 12 m", () => {
  for (const [narrow, aspect] of [[false, 16 / 9], [true, 390 / 844]])
    for (const x of [-0.9, 0, 0.9]) {
      const cam = jackView({ x, z: 8.25 }, narrow);
      for (const p of [{ x: outer, z: 0 }, { x: -outer, z: 0 }, { x: 0, z: -outer }, { x: 0, z: 12 }]) {
        const at = seen(cam, p, aspect);
        // Between the banner at the top and the throw button at the bottom.
        assert.ok(inside(at) && at.y > -0.43 && at.y < 0.66, `${narrow} ${x} ${JSON.stringify([p, at])}`);
      }
    }
});

test("Quand un autre lance le cochonnet, il reste à l’image et la caméra ne recule jamais", () => {
  for (const [narrow, aspect] of [[false, 16 / 9], [false, 2.4], [true, 390 / 844]])
    for (const middle of [-0.9, 0, 0.9])
      for (const side of [-1.8, 0, 1.8]) {
        let last = -9;
        for (let z = 0; z <= 13; z += 0.25) {
          const ball = { x: (side * z) / 13, y: 1.4 * Math.max(0, Math.sin((Math.PI * z) / 6)) * (z < 6), z },
            cam = jackFollow({ x: middle, z: 8.25 }, ball, narrow),
            at = seen(cam, ball, aspect);
          assert.ok(inside(at, 0.9), JSON.stringify([narrow, aspect, middle, side, z, at]));
          assert.ok(cam.z >= last, `recule à ${z} m`);
          last = cam.z;
        }
      }
});

test("Derrière le lanceur, rien n’est dessiné, et personne n’est coupé dans les tribunes", () => {
  for (const [narrow, aspect] of [[false, 16 / 9], [false, 2.4], [true, 390 / 844]]) {
    const view = jackView({ x: 0.5, z: 8.25 }, narrow),
      cam = new PerspectiveCamera(42, aspect, 0.05, 110);
    cam.position.set(view.x, view.y, -view.z);
    cam.rotation.set(-view.pitch, -view.yaw, 0, "YXZ");
    cam.updateMatrixWorld();
    cam.updateProjectionMatrix();
    const before = cam.projectionMatrix.clone(),
      on = (p, m) => new Vector3(...p).applyMatrix4(cam.matrixWorldInverse).applyMatrix4(m);
    startAt(cam, 1.45);
    let kept = 0;
    for (let x = -8; x <= 8; x += 0.5)
      for (let y = 0; y <= 4; y += 0.5)
        for (let z = -3; z <= 25; z += 0.4) {
          const was = on([x, y, -z], before),
            now = on([x, y, -z], cam.projectionMatrix);
          if (Math.abs(was.x) > 1 || Math.abs(was.y) > 1 || was.z > 1) continue;
          assert.ok(Math.abs(was.x - now.x) + Math.abs(was.y - now.y) < 1e-6);
          assert.equal(Math.abs(now.z) <= 1, z > -1.45, `${narrow} ${[x, y, z]} ${now.z}`);
          kept++;
        }
    assert.ok(kept > 1000);
  }
});

test("Sur chaque terrain, les plans larges montrent le cochonnet, du début à la fin de leur mouvement", () => {
  for (const map of Object.keys(maps))
    for (const [narrow, aspect] of [[false, 16 / 9], [true, 390 / 844], [true, 360 / 640]])
      for (const origin of [{ x: 0, z: 0.8 }, { x: 1.6, z: 4.2 }, { x: -1.6, z: 2.5 }])
        for (let id = 1; id < 30; id++)
          for (const push of [0, 1])
            for (const z of [6.5, 9])
              for (const turned of [false, true])
                assert.ok(inside(seen(grandView(map, id, origin, { x: -origin.x, z }, narrow, push, turned), { x: -origin.x, z }, aspect)), JSON.stringify([map, narrow, origin, id, push, z, turned]));
});

test("Pendant qu’un autre se prépare, la vue du dessus ne vient qu’après deux vues du lieu", () => {
  const { scene, plan } = timing;
  for (const [age, n, top] of [[0, 0, false], [scene, 1, false], [2 * scene - 1, 1, false], [2 * scene, 2, true], [2 * scene + plan, 3, false], [4 * scene + plan, 5, true]])
    assert.deepEqual(watchTurn(age), { n, plan: top });
});

test("Les vues des lancers des autres ne se répètent pas, avec peu de gros plans et de vues du dessus", () => {
  let aired = [], n = 0;
  const count = {},
    air = (pool) => {
      const name = nextView(pool, aired, drawOf("partie", n++));
      assert.ok(pool.includes(name));
      if (new Set(pool).size > 1) assert.notEqual(name, aired[0]);
      aired = [name, ...aired].slice(0, 12);
      return name;
    },
    add = (key) => (count[key] = (count[key] ?? 0) + 1),
    throws = 1200;
  for (let i = 0; i < throws; i++) {
    const kind = i % 3 ? "point" : "shot",
      before = air(watched.ready),
      gesture = air(watched.throws[kind]),
      end = lasts(gesture) ? gesture : air(watched.ends[kind]);
    if (before === "player" || gesture === "player") add("player");
    if (end === "plan") add("plan");
    if (kind === "shot") {
      assert.notEqual(end, "plan");
      if (gesture === "face" || end === "face") add("face");
    }
  }
  assert.ok(count.player < 0.4 * throws, count.player);
  assert.ok(count.plan > 0 && count.plan < 0.1 * throws, count.plan);
  assert.ok(count.face > (0.35 * throws) / 3, count.face);
  // Two games do not begin alike.
  assert.ok(new Set(Array.from({ length: 40 }, (_, i) => nextView(watched.ready, [], drawOf(`partie${i}`, 0)))).size >= 4);
  for (const map of Object.keys(maps))
    assert.ok(new Set(Array.from({ length: 30 }, (_, id) => grandView(map, id, { x: 0, z: 1 }, null, true).x)).size >= 2);
});

test("De face et depuis un angle, la boule visée et le lanceur sont à l’image, de la tête aux pieds", () => {
  const b = { left: -2, right: 2, near: -1, far: 14 };
  for (const [W, H, area] of [[411, 891, { left: 8, right: 403, top: 128, bottom: 817 }], [891, 411, { left: 8, right: 883, top: 56, bottom: 329 }], [1440, 810, { left: 8, right: 1432, top: 84, bottom: 718 }]])
    for (const name of ["face", "corner"])
      for (const x of [-1.6, -0.6, 0, 0.6, 1.6])
        for (const z of [5.5, 8, 10.5]) {
          const view = acrossView({ x, z }, b, area, W, H, 0, name),
            [goal, feet, head] = [{ x, y: 0, z }, { x: 0, y: 0, z: 0 }, { x: 0, y: 1.86, z: 0 }].map((p) => {
              const q = seen(view, p, W / H);
              return { x: ((q.x + 1) * W) / 2, y: ((1 - q.y) * H) / 2 };
            }),
            what = JSON.stringify([W, H, name, x, z, goal, feet, head]);
          for (const p of [goal, feet, head]) assert.ok(p.x > 0 && p.x < W && p.y > area.top - 2 && p.y < area.bottom + 2, what);
          assert.ok(goal.y > feet.y && feet.y - head.y > 0.09 * H, what);
          assert.ok(view.x >= b.left && view.x <= b.right && view.z > z, what);
        }
});

test("Au ras du sol et de côté, le cochonnet et la boule qui arrive restent à l’image", () => {
  const b = { left: -2, right: 2, near: -1, far: 14 };
  for (const [narrow, aspect] of [[true, 0.46], [false, 1.78], [false, 2.2]])
    for (const x of [-1.4, 0, 1.4])
      for (const z of [6, 8, 10])
        for (const push of [0, 1]) {
          const spot = { x, z };
          assert.ok(inside(seen(lowView(spot, b, narrow, push), spot, aspect), 0.8), JSON.stringify(["low", narrow, spot, push]));
          for (const thrown of [null, { x, z: z - 0.8 }, { x, z: z + 0.8 }]) {
            const view = sideView(spot, b, narrow, push, thrown);
            for (const p of thrown ? [spot, thrown] : [spot])
              assert.ok(inside(seen(view, p, aspect)), JSON.stringify(["side", narrow, spot, push, p]));
          }
        }
});

test("Une boule qui finit loin du cochonnet ou de la cible reste à l’image, de sa chute à son arrêt", () => {
  const origin = { x: 0, z: 1 },
    b = bounds(origin),
    soil = { seed: 7, side: 1 },
    at = (list) => list.find((p) => p.id === 9);
  let gone = 0;
  for (const style of [0, 1, 2, 3])
    for (const error of [-1, -0.5, 0, 0.5, 1])
      for (const line of [-1, 0, 1])
        for (const z of [6.5, 8, 10]) {
          const jack = { id: 1, k: 3, player: 0, x: 0.1, z },
            foe = { id: 2, k: 1, player: 1, x: -0.3, z: z + 0.4 },
            shot = style >= 2,
            aim = { ...(shot ? { x: foe.x, z: foe.z } : { x: 0.1, z: z - (style ? 0.9 : 4) }), style, error, line },
            goal = shot ? aim : jack,
            { frames, sounds, firstDrop, duration } = simulate({ before: [jack, foe], actor: 0, k: 1, aim, origin, id: 9, soil }, true);
          if (sounds.some((s) => s.type === "hit")) continue;
          const away = strays(at(frames.at(-1)), goal);
          if (away) gone++;
          for (const [narrow, aspect] of [[true, 0.46], [false, 1.78]]) {
            let far = -Infinity;
            for (let i = 0; i <= 40; i++) {
              const t = firstDrop.t / duration,
                p = at(between(frames, t + ((1 - t) * i) / 40));
              far = Math.max(far, p.z);
              const view = away ? chaseView(firstDrop, p, far, narrow) : shot ? shotView(aim, b, narrow) : closeView(jack, 1, narrow);
              if (away || i === 40) assert.ok(inside(seen(view, p, aspect)), JSON.stringify([style, error, line, z, narrow, i, p, away]));
            }
          }
        }
  assert.ok(gone > 60, gone);
});

test("Après un tir qui touche, le but et la boule qui a le point sont à l’image à la fin, où que parte la boule tirée", () => {
  const origin = { x: 0, z: 1 },
    soil = { seed: 7, side: 1 };
  let hits = 0,
    away = 0,
    pushed = 0;
  // Straight at the boule, then 2.50 m short of it.
  for (const short of [0, 2.5])
    for (const z of [6.5, 8, 10])
      for (const beside of [-0.5, 0.05, 0.9])
        for (const error of [-0.1, 0, 0.1])
          for (const line of [-0.3, -0.15, -0.05, 0, 0.05, 0.15, 0.3]) {
            const jack = { id: 1, k: 3, player: 0, x: 0.1, z },
              foe = { id: 2, k: 1, player: 1, x: jack.x + beside, z: z - 0.25 },
              mine = { id: 3, k: 1, player: 0, x: -0.6, z: z + 0.6 },
              share = 1 - short / Math.hypot(foe.x, foe.z),
              aim = { x: share * foe.x, z: share * foe.z, style: 2, error, line },
              { frames, sounds } = simulate({ before: [jack, foe, mine], actor: 0, k: 1, aim, origin, id: 9, soil }, true),
              end = frames.at(-1),
              spot = end.find((p) => p.k === 3 && !p.out);
            if (!sounds.some((s) => s.type === "hit") || !spot) continue;
            hits++;
            const far = (p) => Math.hypot(p.x - spot.x, p.z - spot.z),
              boules = end.filter((p) => p.k !== 3 && !p.out),
              first = boules.toSorted((a, b) => far(a) - far(b))[0],
              thrown = end.find((p) => p.id === 9);
            if (thrown && far(thrown) > 2) away++;
            if (Math.hypot(spot.x - jack.x, spot.z - jack.z) > 1) pushed++;
            for (const aspect of [0.46, 0.75, 1.78, 2.1]) {
              const view = gameView(spot, boules, aspect);
              // Under the score, above the message.
              for (const p of [spot, first]) {
                const at = seen(view, p, aspect);
                assert.ok(inside(at, 0.9) && Math.abs(at.y) < 0.7, JSON.stringify([short, z, beside, error, line, aspect, at]));
                assert.ok(holds(view, p, aspect));
              }
            }
          }
  assert.ok(hits > 60 && away > 20 && pushed > 0, JSON.stringify({ hits, away, pushed }));
  // Not a boule beside the picture, nor one behind the camera.
  const view = gameView({ x: 0, z: 8 }, [{ player: 0, x: 0.3, z: 8 }], 0.46);
  assert.ok(!holds(view, { x: 3, z: 8 }, 0.46) && !holds(view, { x: 0, z: 1 }, 0.46));
});

test("Le ralenti du carreau ne perd ni ne répète aucune image", () => {
  let last = -1;
  for (let age = 0; age < 4; age += 0.01) {
    const t = throwTime(age, 0.8);
    assert.ok(t > last && t - last < 0.0101 + (last < 0 ? 1 : 0));
    last = t;
  }
  assert.equal(throwTime(1.3, null), 1.3);
  assert.ok(Math.abs(throwTime(4, 0.8) - (4 - slowExtra / 1000)) < 0.002);
  assert.ok(timing.slow > 0 && timing.slow < 1);
});

test("Le tour suivant attend la fin du ralenti", () => {
  const last = { duration: 2, call: "palet" };
  const extra = (map) =>
    durationFor({ map, last: { ...last, call: "carreau" } }) - durationFor({ map, last });
  assert.equal(extra("finale"), slowExtra);
  assert.equal(extra("port"), slowExtra);
  assert.equal(durationFor({ last: null }), 0);
});

test("La simulation donne l’instant de l’impact aux caméras", () => {
  const sim = simulate({
    actor: 0, k: 2, id: 1, origin: { x: 0, z: 1 },
    before: [{ id: 0, k: 1, player: 1, x: 0, z: 8 }],
    aim: { x: 0, z: 8, style: 2, line: 0, error: 0 },
  });
  const hit = sim.sounds.find((s) => s.type === "hit").t;
  assert.ok(hit > timing.lead && hit < sim.duration);
});

test("Quand on vise, on voit tout le rond et le cochonnet, au-dessus des boutons", () => {
  for (const [narrow, w, h] of [[false, 1887, 994], [false, 1280, 720], [false, 1000, 1000], [false, 844, 390], [true, 390, 844], [true, 360, 640], [true, 430, 932]])
    for (const x of [-3, -1.2, 0, 1.2, 3])
      for (const z of [6, 8, 10]) {
        const floor = h - (narrow ? 184 : h > 550 ? 175 : 100);
        // Also while the camera draws in for a boule that can end the game.
        for (const press of [0, 0.5, 1]) {
          const cam = playView({ x, z }, narrow, h, 0, press);
          for (const p of [{ x, z }, { x: outer, z: 0 }, { x: -outer, z: 0 }, { x: 0, z: -outer }, { x: 0, z: outer }]) {
            const at = seen(cam, p, w / h);
            assert.ok(inside(at) && at.y < 0.6 && (0.5 - at.y / 2) * h < floor, JSON.stringify([w, h, x, z, press, p, at]));
          }
        }
      }
});

test("Sur la boule décisive, la vue se resserre sans déplacer le cochonnet à l’écran", () => {
  for (const [narrow, w, h] of [[false, 1280, 720], [true, 390, 844]])
    for (const z of [6, 8, 10]) {
      const at = (press, x) => seen(playView({ x: 0, z }, narrow, h, 0, press), { x, z }, w / h);
      assert.ok(Math.abs(at(1, 0).y - at(0, 0).y) < 0.01);
      const grown = at(1, 0.5).x / at(0, 0.5).x;
      assert.ok(grown > 1.1 && grown < 1.25, JSON.stringify([w, h, z, grown]));
    }
});

test("Quand on joue, le décor garde le haut de l’écran, à toutes les distances", () => {
  // The horizon, and the far end of the terrain, where the barriers and the people stand.
  for (const [narrow, w, h, foot, sky, end] of [[true, 411, 891, 0, 0.13, 0.3], [true, 411, 891, 58, 0.13, 0.3], [true, 360, 640, 0, 0.13, 0.3], [false, 1440, 810, 0, 0.03, 0.21], [false, 891, 411, 0, 0.03, 0.21]])
    for (const z of [6, 8, 10]) {
      const cam = playView({ x: 0, z }, narrow, h, foot),
        down = (p) => 0.5 - seen(cam, p, w / h).y / 2;
      assert.ok(down({ x: 0, y: cam.y, z: 1000 }) > sky, JSON.stringify([w, h, z, down({ x: 0, y: cam.y, z: 1000 })]));
      assert.ok(down({ x: 0, z: 14 }) > end, JSON.stringify([w, h, z, down({ x: 0, z: 14 })]));
    }
});

test("Le gros plan garde à l’image une boule pointée 2,20 m trop court, au-dessus du message", () => {
  for (const [narrow, aspect] of [[false, 16 / 9], [true, 411 / 891]])
    for (const push of [0, 1]) {
      // As in lib/court.js: the view leans towards a boule that is far.
      const at = seen(closeView({ x: 0, z: 8 - 2.2 * 0.35 }, push, narrow), { x: 0, z: 5.8 }, aspect);
      assert.ok(at && at.y > -0.82, JSON.stringify([narrow, push, at]));
    }
});

test("Avec le champ du chat en bas, on voit encore tout le rond et le cochonnet au-dessus des boutons", () => {
  for (const [w, h] of [[390, 844], [360, 640], [411, 891]])
    for (const x of [-3, 0, 3])
      for (const z of [6, 8, 10]) {
        const cam = playView({ x, z }, true, h, 58);
        for (const p of [{ x, z }, { x: outer, z: 0 }, { x: -outer, z: 0 }, { x: 0, z: -outer }]) {
          const at = seen(cam, p, w / h);
          assert.ok(inside(at) && at.y < 0.6 && (0.5 - at.y / 2) * h < h - 184 - 58, JSON.stringify([w, h, x, z, p, at]));
        }
      }
});

test("La loupe montre toutes les boules qui comptent autour du cochonnet", () => {
  const jack = { x: 0.4, z: 8 },
    around = (d) => Array.from({ length: 12 }, (_, i) => ({ x: 0.4 + d * Math.sin(i / 1.9), z: 8 + d * Math.cos(i / 1.9) }));
  for (const d of [0.05, 0.3, 0.6, 0.85]) {
    const cam = lensView(jack, around(d));
    for (const p of [jack, ...around(d)]) {
      const at = seen(cam, p, 1);
      assert.ok(Math.abs(at.x) < 0.96 && Math.abs(at.y) < 0.96, `${d} ${JSON.stringify(at)}`);
    }
  }
  // A boule far away does not shrink the others, unless it holds the point.
  assert.equal(lensView(jack, [{ x: 0.5, z: 8 }, { x: 0.4, z: 11 }]).span, 0.7);
  for (const [x, z] of [[1.57, 8], [0.4, 9.3], [-1.6, 5], [0.4, 14]]) {
    const cam = lensView(jack, [{ x, z }, { x: 8, z: 14 }]);
    for (const p of [jack, { x, z }]) {
      const at = seen(cam, p, 1);
      assert.ok(Math.abs(at.x) < 0.97 && Math.abs(at.y) < 0.97, `${x} ${z} ${JSON.stringify(at)}`);
    }
  }
});

test("Toute la zone où poser le rond se voit, au-dessus des commandes", () => {
  for (const [narrow, aspect] of [[false, 16 / 9], [false, 844 / 390], [true, 390 / 844]])
    for (const origin of [home, { x: room.side, z: room.far }])
      for (const x of [-room.side - outer, room.side + outer])
        for (const z of [room.near - outer, room.far + outer]) {
          const at = seen(traceView(bounds(origin), narrow), { x: x - origin.x, z: z - origin.z }, aspect);
          assert.ok(inside(at) && at.y > -0.42 && at.y < 0.5, JSON.stringify({ narrow, x, z, at }));
        }
});

test("Le plan bas montre la boule et le cochonnet, sans boule devant ni caméra sur le chemin", () => {
  for (const aspect of [16 / 9, 390 / 844])
    for (const x of [-1.5, 0, 1.2])
      for (let turn = 0; turn < 6.2; turn += 0.7)
        for (const gap of [0.06, 0.4, groundReach]) {
          const jack = { x, z: 8 },
            last = { x: x + gap * Math.sin(turn), z: 8 - gap * Math.cos(turn) },
            path = Array.from({ length: 30 }, (_, i) => ({ x: (last.x * i) / 29, z: (last.z * i) / 29 })).filter((p) => p.z > 4),
            cam = groundView(jack, last, path, [], aspect);
          for (const p of [jack, last]) assert.ok(inside(seen(cam, { ...p, y: 0.04 }, aspect)), JSON.stringify({ aspect, x, turn, gap }));
          for (const p of path) assert.ok(Math.hypot(p.x - cam.x, p.z - cam.z) > 0.2, JSON.stringify({ aspect, x, turn, gap }));
        }
  // A boule right between the camera and the jack makes it go elsewhere.
  const jack = { x: 0, z: 8 }, last = { x: 0.3, z: 8 },
    free = groundView(jack, last, [], [], 1),
    other = { x: (free.x + jack.x) / 2, z: (free.z + jack.z) / 2 };
  assert.notDeepEqual(groundView(jack, last, [], [other], 1), free);
});

test("Le rond suit le doigt, et repart d’un bord dès que le doigt revient", () => {
  for (const [narrow, W, H] of [[true, 412, 891], [false, 1366, 768], [false, 844, 390]]) {
    const view = traceView(bounds({ x: 0, z: 0 }), narrow),
      slide = (spot, dx, dy) => {
        const p = screenAt(view, spot, W, H);
        return circleAt(groundAt(view, p.x + dx, p.y + dy, W, H));
      },
      near = (a, b) => assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 1e-6, JSON.stringify([a, b]));
    // The same point as the camera draws.
    const at = seen(view, home, W / H),
      p = screenAt(view, home, W, H);
    assert.ok(Math.abs(p.x - (W / 2) * (1 + at.x)) < 1e-6 && Math.abs(p.y - (H / 2) * (1 - at.y)) < 1e-6);
    // Ten small moves or one large one: the same place.
    let spot = home;
    for (let i = 0; i < 10; i++) spot = slide(spot, 5, -4);
    near(spot, slide(home, 50, -40));
    // Pushed far beyond an edge, then back by 20 points.
    const edge = slide(home, 5000, 0);
    assert.equal(edge.x, room.side);
    assert.ok(room.side - slide(edge, -20, 0).x > 0.05);
    // A wild gesture towards the sky stays in the zone.
    assert.equal(slide(home, 0, -5000).z, room.far);
  }
});

test("Au tir, la loupe est un zoom de la vue de jeu, centré sur le repère", () => {
  for (const narrow of [true, false])
    for (const x of [-3, 0, 2])
      for (const z of [4, 6, 8, 10]) {
        const from = playView({ x, z }, narrow),
          at = { x: x + 0.4, z: z + 0.3 },
          view = zoomView(from, at),
          lens = { x: 8, y: 400, w: 200, h: 138, view },
          p = inLens(lens, at),
          points = lens.h / zoomTall;
        // Same eye as the game: a boule hides here what it hides there.
        assert.deepEqual([view.x, view.y, view.z], [from.x, from.y, from.z]);
        assert.ok(Math.abs(p.x - 108) < 0.01 && p.y > 469 && p.y < 469 + 0.07 * points, JSON.stringify([x, z, p]));
        // The scale is right across the way of the throw, and what is behind is higher.
        const side = inLens(lens, { x: at.x + 0.1 * Math.cos(view.yaw), z: at.z - 0.1 * Math.sin(view.yaw) });
        assert.ok(Math.abs(side.x - p.x - 0.1 * points) < 0.5, JSON.stringify([side, p]));
        assert.ok(inLens(lens, { x: at.x, z: at.z + 0.2 }).y < p.y);
      }
});

test("La loupe donne le milieu d'une boule, pas l'endroit où elle touche le sol", () => {
  // Same picture as the camera that draws the magnifier.
  for (const [x, z] of [[-1.5, 6.5], [0, 8], [1.6, 10]]) {
    const at = { x: x + 0.1, y: 0.037, z: z + 0.1 };
    for (const view of [zoomView(playView({ x, z }, true), at), lensView({ x, z }, [at])]) {
      const box = { x: 8, y: 400, w: 200, h: 138, view },
        lens = new PerspectiveCamera(view.fov, box.w / box.h, 0.05, 60);
      lens.position.set(view.x, view.y, -view.z);
      lens.rotation.set(-view.pitch, -view.yaw, 0, "YXZ");
      lens.updateMatrixWorld();
      const seen = new Vector3(at.x, at.y, -at.z).project(lens),
        p = inLens(box, at);
      assert.ok(Math.abs(p.x - (box.x + ((seen.x + 1) * box.w) / 2)) < 0.01, JSON.stringify([at, p]));
      assert.ok(Math.abs(p.y - (box.y + ((1 - seen.y) * box.h) / 2)) < 0.01, JSON.stringify([at, p]));
    }
  }
});

test("Au tir, la loupe ne zoome que si une boule est dans l'image", () => {
  // As wide as on screen: 1.45 times its height. A boule is 37 mm in radius.
  assert.ok(zoomReach - 0.037 <= (zoomTall * 1.45) / 2 + 0.002);
});

test("Le cochonnet arrêté, le plan garde les lignes de 6 et 10 m avec lui", () => {
  for (const screen of screens)
    for (const { b, jack } of spots) {
      const cam = planView(planBox(jack, [], null, b, false, false, true), screen[2], screen[0], screen[1]);
      for (const z of [6, Math.min(10.25, b.far)]) assert.ok(inArea(cam, { x: jack.x, z }, screen), JSON.stringify([screen, jack, z]));
    }
});

test("Au tir, un drapeau planté derrière le joueur ne bouche pas la loupe", () => {
  // Vieux-Port, one mène out of two: the ring near the right edge, the jack on the left (#510).
  const jack = { x: -2, z: 8.6 },
    origin = { x: 1.6, z: 0.8 },
    from = playView(jack, true),
    view = zoomView(from, jack),
    lens = new PerspectiveCamera(view.fov, 1.45, 0.05, 60);
  lens.position.set(view.x, view.y, -view.z);
  lens.rotation.set(-view.pitch, -view.yaw, 0, "YXZ");
  lens.updateMatrixWorld();
  lens.updateProjectionMatrix();
  // The flag stands on the way from the eye to the jack, 2.6 m behind the end of the court.
  const z = -2.6 - origin.z,
    share = (z - view.z) / (jack.z - view.z),
    flag = { x: view.x + (jack.x - view.x) * share, y: view.y + (0.06 - view.y) * share, z },
    drawn = (p) => {
      const on = new Vector3(p.x, p.y, -p.z).applyMatrix4(lens.matrixWorldInverse).applyMatrix4(lens.projectionMatrix);
      return Math.abs(on.x) < 1 && Math.abs(on.y) < 1 && Math.abs(on.z) <= 1;
    },
    passes = [];
  assert.ok(share > 0 && drawn(flag), "Le drapeau est devant la loupe");
  drawFrom(
    { render: (_, cam) => passes.push({ floor: cam.layers.mask === 2, flag: drawn(flag), jack: drawn({ ...jack, y: 0.06 }) }), clearDepth: () => passes.push("depth") },
    null,
    lens,
    origin.z + 1.45,
  );
  // The floor alone first, then everything from the end of the court.
  assert.deepEqual(passes, [{ floor: true, flag: true, jack: true }, "depth", { floor: false, flag: false, jack: true }]);
});

test("La vue de jeu et la loupe se dessinent toutes les deux par `drawFrom`", () => {
  const code = readFileSync(new URL("../lib/court.js", import.meta.url), "utf8");
  assert.doesNotMatch(code, /engine\.render\(scene,/);
  assert.match(code, /drawFrom\(engine, scene, cam, back\)/);
  assert.match(code, /drawFrom\(engine, scene, lensCam, back\)/);
});

// ---- One's own throw, seen from behind: what the banners and the stopped gauges leave free, as in lib/court.js.
const behind = [
  [390, 844, { left: 8, right: 382, top: 128, bottom: 648 }],
  // With the line of the chat, then a small phone.
  [390, 844, { left: 8, right: 382, top: 128, bottom: 596 }],
  [360, 640, { left: 8, right: 352, top: 128, bottom: 444 }],
  [844, 390, { left: 290, right: 674, top: 12, bottom: 278 }],
  [1440, 900, { left: 8, right: 1432, top: 76, bottom: 702 }],
  [1024, 768, { left: 8, right: 1016, top: 166, bottom: 570 }],
];

test("Dans le dos de son joueur, on le voit en entier à gauche, et rien ne cache le jeu à sa droite", () => {
  const origin = { x: 0, z: 1 },
    soil = { seed: 7, side: 1 };
  for (const style of [0, 1, 2, 4])
    for (const x of [-1.6, -0.6, 0, 0.6, 1.6])
      for (const z of [6.2, 8, 10])
        for (const line of [-0.4, 0, 0.4]) {
          const spot = { id: 1, k: 3, player: 0, x, z },
            foe = { id: 2, k: 1, player: 1, x: x - 0.3, z: z + 0.4 },
            goal = style === 2 ? foe : spot,
            k = [0.72, 0.95, 1, 1, 0.53][style],
            aim = { x: goal.x * k, z: goal.z * k, style, error: 0, line },
            { frames, firstDrop, duration } = simulate({ before: [spot, foe], actor: 0, k: 1, aim, origin, id: 9, soil }, true),
            way = [0.15, 0.3, 0.45, 0.6, 0.8, 1].map((part) => between(frames, (part * firstDrop.t) / duration).find((p) => p.id === 9)),
            gesture = gestureFor({ aim }),
            far = Math.hypot(goal.x, goal.z),
            // Across the way he throws, `m` metres on his right.
            beside = (m, y) => ({ x: (m * goal.z) / far, y, z: (-m * goal.x) / far });
          // The usual man, then the tallest of lib/people.mjs.
          for (const [[W, H, area], tall] of behind.flatMap((screen) => [[screen, 1], [screen, 1.09]])) {
            const cam = ownView(gesture, goal, way, area, W, H, tall),
              where = JSON.stringify([style, x, z, line, W, tall]),
              on = (p) => {
                const at = seen(cam, p, W / H);
                assert.ok(at, where);
                return { x: ((at.x + 1) / 2) * W, y: ((1 - at.y) / 2) * H };
              },
              feet = on(beside(0, 0)),
              head = on(beside(0, (gesture === "tire" ? 1.9 : 1.65) * tall)),
              shoulder = on(beside(0.22, 1));
            assert.ok(feet.y < area.bottom && head.y > area.top, `${where} ${feet.y} ${head.y}`);
            assert.ok(on(beside(-0.42, 1)).x > area.left, where);
            // The jack or the boule to hit is beside him. So is the thrown one once it is past his arm, or above his head.
            [goal, ...way].forEach((p, i) => {
              const at = on(p);
              assert.ok(at.x < area.right && at.y > area.top - 1 && at.y < area.bottom, `${where} ${i} ${JSON.stringify(at)}`);
              if (i === 0 || i > 2) assert.ok(at.x > shoulder.x || (i && at.y < head.y), `${where} ${i} ${JSON.stringify([at, shoulder, head])}`);
            });
            // He is large. The highest « Portée » on a small phone opens the picture the most.
            assert.ok(feet.y - head.y > 0.35 * (area.bottom - area.top), `${where} tall ${feet.y - head.y}`);
            assert.ok(cam.fov > 15 && cam.fov < 90, `${where} fov ${cam.fov}`);
          }
        }
});

test("On quitte le dos de son joueur avec le plan suivant, ou plus tôt si ce plan est loin", () => {
  assert.deepEqual([0.3, 1.2, 1.4].map(ownStay), [0.3, 1.2, 1.4]);
  assert.deepEqual([1.41, 2.5, 4].map(ownStay), [1, 1, 1]);
});

test("Ailleurs, la caméra le laisse finir son geste, puis rejoint sans à-coup celle qui suit la boule", () => {
  const { hold, join } = timing.own;
  let last = 0;
  for (let time = 0; time <= 2; time += 1 / 120) {
    const follow = Math.min(1, time / 1.2),
      own = ownFollow(follow, time);
    if (time <= hold) assert.equal(own, 0);
    if (time >= join) assert.equal(own, follow);
    assert.ok(own <= follow && own >= last && own - last < 0.04, `${time} ${own} ${last}`);
    last = own;
  }
});

test("Les mesures gardent à l’image tout le cercle et les boules, sans s’ouvrir pour une boule très loin", () => {
  for (const [W, H, area] of screens)
    for (const { jack } of spots) {
      const boules = [{ x: jack.x + 0.4, z: jack.z - 0.9 }, { x: jack.x - 1.6, z: jack.z + 1.2 }],
        r = 0.9,
        cam = planView(measureBox(jack, boules, r), area, W, H);
      for (const p of [...boules, { x: jack.x + r, z: jack.z }, { x: jack.x, z: jack.z - r }]) assert.ok(inArea(cam, p, [W, H, area]));
      assert.deepEqual(measureBox(jack, [...boules, { x: jack.x, z: jack.z - 5 }], r), measureBox(jack, boules, r));
    }
});

test("En mode enfant, le rond reste au-dessus des gros boutons, et l’enfant ne cache pas le cochonnet", () => {
  // `console`: the top of the buttons of app/kid.css above the bottom of the screen, measured in the browser.
  for (const [w, h, console] of [[390, 844, 299], [411, 891, 304], [360, 640, 277], [1280, 800, 306], [1100, 650, 290]])
    for (const x of [-1, 0, 1])
      for (const z of [6, 7, 10]) {
        const narrow = w / h < 0.83,
          foot = childFoot(narrow, h),
          tall = 1.55,
          y = overHead({ x, z }, narrow, h, foot, 0, tall, [{ x, z }]),
          cam = playView({ x, z }, narrow, h, foot, 0, y),
          from = (p) => ((1 + seen(cam, p, w / h).y) / 2) * h;
        for (const p of [{ x: outer, z: 0 }, { x: -outer, z: 0 }, { x: 0, z: -outer }]) assert.ok(from(p) > console - 4, JSON.stringify([w, h, x, z, p, from(p)]));
        assert.ok(from({ x, z }) > from({ x: 0, y: tall, z: 0 }), JSON.stringify([w, h, x, z]));
      }
  assert.equal(childFoot(false, 390), 0);
});
