import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import { unpack } from "../lib/pack.mjs";
import { bounds } from "../lib/physics.mjs";
import { durationFor, pauseOf, perform } from "../lib/game.mjs";
import { acrossView, playerView, portrait, praiseAt, timing, watchShot } from "../lib/cameras.mjs";
import {
  fromHand,
  gestureFor,
  gestureOf,
  gestures,
  gladAt,
  idleAt,
  lead,
  momentAt,
  moments,
  nextGesture,
  shownAim,
  waitingAt,
} from "../lib/gesture.mjs";
import { botAim, first, open, startCent } from "../lib/cent.mjs";

const folder = new URL("../public/lanceur/", import.meta.url),
  read = async (name) => {
    const data = gunzipSync(await readFile(new URL(name + ".bin", folder)));
    return unpack(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength));
  };

test("Accroupi pour pointer, debout pour tirer, quel que soit le style", () => {
  assert.deepEqual([0, 1, 2, 3, 4].map((style) => gestureFor({ aim: { style } })), ["pointe", "pointe", "tire", "tire", "pointe"]);
  assert.deepEqual([false, true].map(gestureOf), ["pointe", "tire"]);
});

test("Dans les 100 défis, Dédé prend déjà la pose du coup qu’il va montrer", () => {
  let shots = 0;
  for (let n = first; n > first - open; n--) {
    const g = startCent("Marcel", n, 0, { mirror: true });
    while (g.phase === "play") {
      const gesture = nextGesture(g),
        aim = botAim(g);
      assert.deepEqual(shownAim(g), aim);
      perform(g, { action: "throw", aim }, () => 0.5);
      assert.equal(gestureFor(g.last), gesture, `défi ${n}`);
      if (gesture === "tire") shots++;
    }
    assert.equal(shownAim(g), null);
  }
  assert.ok(shots > 5, String(shots));
  // Everywhere else, `call` tells what comes next.
  assert.deepEqual([false, true].map((call) => nextGesture({ phase: "play", call })), ["pointe", "tire"]);
});

test("Un ordi a le bras derrière lui juste avant de lancer, même en retard", () => {
  for (const name of Object.keys(gestures))
    for (const due of [900, 1250, 1550, 3500]) {
      let last = -Infinity;
      for (let age = 0; age <= due; age += 10) {
        const t = waitingAt(name, age, due);
        assert.ok(t >= gestures[name].from && t <= -lead / 1000 + 1e-9);
        assert.ok(t >= last - 1e-9);
        last = t;
      }
      assert.ok(Math.abs(last + lead / 1000) < 1e-9);
      // The network is late: he waits, hardly moving, and never goes on without the throw.
      for (let age = due; age < due + 9000; age += 50) {
        const t = waitingAt(name, age, due);
        assert.ok(t <= -lead / 1000 + 1e-9 && t > -lead / 1000 - 0.13, String(t));
      }
    }
});

test("Une personne qui prend son temps vise sans jamais lancer", () => {
  for (const [name, { from, aims }] of Object.entries(gestures)) {
    assert.equal(waitingAt(name, 0), from);
    let last = from;
    for (let age = 0; age < 60000; age += 16) {
      const t = waitingAt(name, age);
      assert.ok(t >= from && t <= aims[1] + 1e-9);
      // No jump from one picture to the next.
      assert.ok(Math.abs(t - last) < 0.03);
      last = t;
    }
  }
});

test("Les gestes se suivent sans retour en arrière jusqu’à leur fin", () => {
  for (const at of [(age) => gladAt(age), (age) => gladAt(age, 2.3), ...Object.keys(moments).map((name) => (age) => momentAt(name, age))]) {
    let last = -Infinity;
    for (let age = 0; age < 20000; age += 100) {
      assert.ok(at(age) >= last);
      last = at(age);
    }
    assert.ok(last <= 4.75);
  }
  for (let age = 0; age < 20000; age += 100) assert.ok(idleAt(age) >= gestures.tire.from && idleAt(age) < gestures.tire.from + 1.81);
});

test("La boule quitte la main puis suit exactement sa vraie trajectoire", () => {
  const spot = { x: 0.2, y: 1.1, z: 0.9, id: 4 },
    gap = { x: 0.1, y: -0.3, z: 0.2 };
  assert.deepEqual(fromHand(spot, gap, 0), { x: 0.30000000000000004, y: 0.8, z: 1.1, id: 4 });
  for (const t of [0.3, 0.5, 3]) assert.deepEqual(fromHand(spot, gap, t), spot);
});

test("Les fichiers du lanceur contiennent tout ce que le jeu lui demande", async () => {
  const { head: { gestes, tables } } = await read("gestes"),
    { head: corps } = await read("corps"),
    end = ({ debut, ips, images }) => debut + (images - 1) / ips;
  // Every second the game asks for is in the file, with the folds of both garments.
  for (const [name, { from, to }] of Object.entries(gestures)) {
    assert.ok(Math.abs(gestes[name].debut - from) < 1e-6 && Math.abs(end(gestes[name]) - to) < 1e-6, name);
    assert.ok(tables[name + ".polo"] && tables[name + ".bermuda"], name);
  }
  for (const [name, { gesture, from }] of Object.entries(moments)) {
    const g = gestes[gesture];
    assert.ok(g && from >= g.debut && momentAt(name, 1e6) <= end(g), name);
    assert.ok(tables[gesture + ".polo"] && tables[gesture + ".bermuda"], name);
  }
  for (const piece of ["peau", "yeux", "dents", "ombre_yeux", "cils", "sourcils"]) assert.ok(corps.tables[piece + ".faces"], piece);
});

// ---- The cameras around him
function seen(cam, { x, y = 0, z }, aspect) {
  const dx = x - cam.x,
    dy = y - cam.y,
    dz = z - cam.z,
    right = dx * Math.cos(cam.yaw) - dz * Math.sin(cam.yaw),
    ahead = dx * Math.sin(cam.yaw) + dz * Math.cos(cam.yaw),
    depth = ahead * Math.cos(cam.pitch) - dy * Math.sin(cam.pitch),
    up = ahead * Math.sin(cam.pitch) + dy * Math.cos(cam.pitch);
  if (depth <= 0.05) return null;
  const f = 1 / Math.tan((cam.fov * Math.PI) / 360);
  return { x: (right / depth) * (f / aspect), y: (up / depth) * f };
}
const screens = [
    [390, 844, { left: 10, right: 380, top: 120, bottom: 640 }],
    [844, 390, { left: 10, right: 834, top: 56, bottom: 270 }],
    [1600, 900, { left: 10, right: 1590, top: 84, bottom: 690 }],
    [1024, 768, { left: 10, right: 1014, top: 160, bottom: 560 }],
  ],
  places = [{ x: 0, z: 0.8 }, { x: 1.6, z: 4.2 }, { x: -1.6, z: 2.5 }],
  // What each camera keeps in the picture, in metres above the ground.
  body = [0, 1.8],
  crouched = [0, 1.15],
  cameras = {
    pointe: [crouched, crouched, crouched],
    tire: [body, body, body, [1.1, 1.8]],
    entrance: [body],
    carreau: [[0.9, 1.8]],
    victory: [[0.8, 2.3], [1.2, 1.8]],
  };

test("Sur chaque écran et partout où poser le rond, il tient dans la place laissée par les bandeaux", () => {
  for (const [W, H, area] of screens)
    for (const origin of places)
      for (const yaw of [-0.25, 0, 0.25])
        for (const [name, list] of Object.entries(cameras))
          list.forEach(([low, high], n) => {
            for (const push of [0, 1]) {
              const b = bounds(origin),
                cam = playerView(name, n, yaw, b, area, W, H, push),
                // On a phone held sideways, some cameras cut his legs so that he stays large.
                cut = H <= 550 && !low && high > 1.5,
                where = JSON.stringify([name, n, W, yaw, origin, push]);
              for (const y of [cut ? 0.5 : low, high]) {
                const at = seen(cam, { x: 0, y, z: 0 }, W / H);
                assert.ok(at, where);
                const [x, top] = [((at.x + 1) / 2) * W, ((1 - at.y) / 2) * H];
                assert.ok(x > area.left && x < area.right, `${where} x ${x}`);
                // Within a hundredth of the height: he is not in the middle of the picture.
                assert.ok(top > area.top - 0.01 * H && top < (cut ? H : area.bottom + 0.01 * H), `${where} y ${top}`);
              }
              // Never in the crowd, and never on him.
              assert.ok(cam.x < b.right + 0.45 && cam.x > b.left - 0.45, where);
              assert.ok(Math.hypot(cam.x, cam.z) > 1.4, where);
              assert.ok(cam.fov > 8 && cam.fov < 75, `${where} ${cam.fov}`);
            }
          });
});

test("Derrière le cochonnet, on voit le cochonnet et le lanceur en entier", () => {
  for (const [W, H, area] of screens)
    for (const origin of places)
      for (const x of [-1.2, 0, 1.2])
        for (const z of [6.4, 8, 9.6]) {
          const b = bounds(origin),
            spot = { x: x - origin.x * 0.5, z };
          if (spot.x < b.left + 0.3 || spot.x > b.right - 0.3 || z > b.far - 0.6) continue;
          const cam = acrossView(spot, b, area, W, H);
          for (const p of [spot, { x: 0, y: 0, z: 0 }, { x: 0, y: 1.75, z: 0 }]) {
            const at = seen(cam, p, W / H);
            assert.ok(at && Math.abs(at.x) < 1 && at.y < 1 && at.y > -1, JSON.stringify([W, spot, p, at]));
          }
        }
});

test("Trois fois sur quatre on le voit d’abord, et le plan garde sa place", () => {
  let first = 0;
  for (let id = 1; id <= 200; id++) {
    const names = Array.from({ length: 600 }, (_, i) => watchShot(id, i * 100, false, true).name);
    if (names[0] === "player") first++;
    // The view from above comes back at the same moments as without him.
    assert.deepEqual(names.map((n) => n === "plan"), Array.from({ length: 600 }, (_, i) => watchShot(id, i * 100).name === "plan"));
    assert.ok(!names.includes("circle"));
    assert.equal(watchShot(id, 0, true, true).name, "wide");
    for (const gesture of Object.keys(gestures))
      for (const person of [false, true]) {
        const [before, after] = [portrait(gesture, id, person, true), portrait(gesture, id, person, false)];
        assert.ok(before < cameras[gesture].length && after < 3);
        // Nobody knows when a person throws: the picture changes, so that the gesture can jump.
        if (person) assert.notEqual(before, after);
        else assert.equal(before, after);
      }
  }
  assert.ok(first >= 140 && first <= 160, String(first));
});

// What stays on screen of a throw, as in lib/court.js: the throw itself, then a pause.
const throwOf = (duration, call) => {
  const end = durationFor({ last: { duration, call } });
  return { duration, end, shown: end - 750 - (call === "carreau" ? durationFor({ last: { duration, call } }) - durationFor({ last: { duration } }) : 0) };
};

test("Le voir lancer ne rallonge jamais un tour", () => {
  // His arm swings during the pause at the end of the throw, which is longer.
  for (const duration of [0.4, 1.4, 2.6, 4, 9]) {
    const { end, shown } = throwOf(duration);
    assert.equal(end, durationFor({ last: { duration } }));
    assert.ok(end - lead >= shown, String(duration));
    // One's own gesture may also wait for a device slow to draw again after a gauge.
    assert.ok(end - lead - timing.own.late >= shown, String(duration));
  }
  // A computer still throws at the same time as before, and he is on screen well before.
  assert.equal(pauseOf({ last: null }), 1250);
  assert.equal(pauseOf({ last: {}, cent: { mirror: true } }), 1250);
  assert.equal(pauseOf({ last: null, cent: { mirror: true } }), 3500);
  assert.ok(lead < timing.swing && timing.swing < 1250);
});

test("Sur un carreau, il serre le poing après le ralenti et avant la fin du lancer", () => {
  let shows = 0;
  for (let duration = 1; duration <= 5; duration += 0.1)
    for (let impact = 0.7; impact < Math.min(1.6, duration); impact += 0.1) {
      const flight = { ...throwOf(duration, "carreau"), impact },
        at = praiseAt(flight),
        // The end of the slow motion on screen, in ms.
        slowed = (timing.before + timing.after) / timing.slow + impact - timing.before;
      if (at === null) continue;
      shows++;
      assert.ok(at >= (slowed * 1000 * flight.shown) / (duration * 1000), `${duration} ${impact}`);
      const left = flight.end - at;
      assert.ok(left <= timing.praise + 1e-6 && left >= 0.7 * timing.praise - 1e-6, `${duration} ${impact} ${left}`);
    }
  assert.ok(shows > 250, String(shows));
});
