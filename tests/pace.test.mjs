import test from "node:test";
import assert from "node:assert/strict";
import { createGuest, createPace, createWindupPace, lighter, powerful, rested, visit, watch } from "../lib/pace.mjs";

// Time before the device is found slow, or null after 10 s.
function found(gaps, span) {
  const behind = createPace();
  for (let i = 0, time = 0; time < 10000; i++) {
    const gap = gaps[i % gaps.length];
    time += gap;
    if (behind(gap, span)) return time;
  }
  return null;
}

test("un appareil assez rapide garde toute sa netteté", () => {
  for (const hz of [60, 90, 120]) assert.equal(found([1000 / hz]), null);
});

test("un appareil trop lent est repéré en une seconde, et bien plus vite pendant une jauge", () => {
  // `null`, never found, would pass a plain comparison.
  const within = (time, most, what) => assert.ok(time !== null && time <= most, what);
  for (const gap of [22, 33, 50, 100, 300, 500, 900]) {
    within(found([gap]), Math.max(1300, 4 * gap), gap + " ms");
    within(found([gap], watch.gauge), Math.max(300, 4 * gap), gap + " ms, jauge");
  }
  // One picture out of two missed at 60 Hz.
  within(found([16.7, 33.3]), 1100);
});

test("un accroc isolé ne décide de rien", () => {
  const hitch = [...Array(55).fill(16.7), 180];
  assert.equal(found(hitch), null);
  assert.equal(found(hitch, watch.gauge), null);
});

test("une pause, page cachée, ne compte pas", () => {
  assert.equal(found([5000, 16.7, 16.7]), null);
});

test("un grand écran lent dessine moins de points, un téléphone garde la limite prévue", () => {
  assert.equal(lighter(411, 891, 1.75, 1.6e6), 1.75);
  const tablet = lighter(1280, 800, 1.75, 1.6e6);
  assert.ok(tablet > 1.2 && tablet < 1.3);
  assert.equal(lighter(1920, 1080, 1.75, 1.6e6), 1);
});

test("la belle image s'essaie sur un appareil puissant ou inconnu, pas sur un petit", () => {
  assert.ok(powerful({ deviceMemory: 8, hardwareConcurrency: 8 }));
  assert.ok(powerful({ deviceMemory: 32, hardwareConcurrency: 16 }));
  assert.ok(powerful({ hardwareConcurrency: 4 })); // an iPhone does not give its memory
  assert.ok(!powerful({ deviceMemory: 4, hardwareConcurrency: 8 }));
  assert.ok(!powerful({ deviceMemory: 8, hardwareConcurrency: 2 }));
});

test("un appareil trouvé trop lent réessaie la belle image après une semaine", () => {
  const day = 24 * 3600 * 1000, now = 1000 * day;
  assert.ok(rested(0, now));
  assert.ok(!rested(String(now - 6 * day), now));
  assert.ok(rested(String(now - 8 * day), now));
  assert.ok(rested("abc", now));
});

// The player in the ring over `throws` throws: 8 s of aim, 2 s from close by, then 3 s without him. `gap(there, n, near)`: ms
// between two pictures of the throw `n`, with him in them or not, from close by or not. Tells where he was: "always" in the
// ring, "never", or "leaves" in the middle of the aim. He never goes in the middle of a view from close by.
function visits(throws, gap) {
  const guest = createGuest();
  return Array.from({ length: throws }, (_, n) => {
    const { here } = guest.watched,
      comes = here && guest.aimed.here;
    let stays = comes;
    const pass = (time, there, place, near) => {
      for (let at = 0; at < time; ) {
        const seen = there(),
          ms = gap(seen, n, near);
        at += ms;
        if (seen) place.saw(ms);
        else guest.alone(ms);
      }
    };
    pass(8000, () => (stays &&= guest.aimed.here), guest.aimed);
    pass(2000, () => here, guest.watched, true);
    assert.equal(guest.watched.here, here);
    pass(3000, () => false);
    guest.next();
    return stays ? "always" : comes ? "leaves" : "never";
  });
}
// How many throws in a row he misses, each time.
const missed = (list) => list.join(" ").split(/always|leaves/).map((gone) => gone.split("never").length - 1).filter(Boolean);
const everywhere = (n) => Array(n).fill("always");

test("un ralenti passager ne fait pas disparaître le joueur du rond", () => {
  // One slow throw out of twelve, whatever the frequency of the screen.
  for (const hz of [60, 120, 240]) assert.deepEqual(visits(60, (_, n) => (n % 12 === 5 ? 45 : 1000 / hz)), everywhere(60));
  // It only shows while he is there.
  assert.deepEqual(visits(60, (there, n) => (there && n % 12 === 5 ? 45 : 8.3)), everywhere(60));
  // From the throw 6 on, everything is slow: another program has started.
  assert.deepEqual(visits(60, (_, n) => (n < 6 ? 8.3 : 45)), everywhere(60));
});

test("un appareil aussi lent sans lui le garde", () => {
  // A phone or a browser that saves its battery shows 30 pictures a second, and misses some.
  assert.deepEqual(visits(60, () => 33.3), everywhere(60));
  assert.deepEqual(visits(60, (there, n) => (there && n % 2 ? 38 : 33.3)), everywhere(60));
});

test("trop lourd pour l'appareil, il laisse la place à la visée, mais il revient toujours", () => {
  const list = visits(200, (there, _, near) => (there && !near ? 45 : 16.7));
  // Nothing is known of the device before the end of the first throw, and the next one only makes him suspect.
  // He never leaves in the middle of a throw (#271).
  assert.deepEqual(list.slice(0, 7), ["always", "always", "always", "never", "never", "never", "always"]);
  assert.ok(!list.includes("leaves"));
  assert.deepEqual(missed(list).slice(0, 5), [3, 9, 27, 27, 27]);
  // From close by, he misses whole throws.
  assert.deepEqual(missed(visits(200, (there, _, near) => (there && near ? 45 : 16.7))).slice(0, 5), [3, 9, 27, 27, 27]);
});

test("l'appareil a de nouveau la place : le joueur revient et reste", () => {
  // Slow because of him until the throw 20.
  const list = visits(80, (there, n) => (there && n < 20 ? 45 : 16.7)),
    back = list.lastIndexOf("never") + 1;
  assert.ok(back > 20 && back <= 20 + 1 + Math.max(...visit.misses));
  assert.deepEqual(list.slice(back), everywhere(80 - back));
});

test("La préparation attend une visée fluide et cède dès le premier gros retard", () => {
  for (const hz of [60, 90, 120]) {
    const pace = createWindupPace();
    assert.equal(pace.ready(0), false);
    for (let i = 0; i < hz; i++) pace.frame(i * 1000 / hz);
    assert.equal(pace.ready(1000), true);
    // A delayed worker message or a busy renderer can leave us without a new frame.
    assert.equal(pace.ready(1100), false);
    pace.frame(1100);
    assert.equal(pace.ready(1100), false);
    for (let t = 1116; t < 1360; t += 16) pace.frame(t);
    assert.equal(pace.ready(1360), true);
    for (let t = 1860; t < 4000; t += 500) {
      pace.frame(t);
      assert.equal(pace.ready(t), false);
    }
  }
});

test("Une baisse durable du 120 Hz pendant l’armement épargne la seconde jauge", () => {
  for (const [aim, shot, accepted] of [[120, 120, true], [120, 115, true], [120, 80, false], [120, 74, false], [120, 60, false], [90, 60, false], [60, 60, true]]) {
    const pace = createWindupPace();
    let t = 0;
    for (let i = 0; i < 20; i++) pace.frame(t += 1000 / aim);
    for (let i = 0; i < 20; i++) pace.frame(t += (i === 8 ? 35 : 1000 / aim), true);
    assert.ok(pace.ready(t), "un seul retard ne coupe pas le geste");
    for (let i = 0; i < 8; i++) pace.frame(t += 1000 / shot, true);
    assert.equal(pace.ready(t), accepted, aim + " → " + shot);
    for (let i = 0; i < 20; i++) pace.frame(t += 1000 / aim, true);
    assert.equal(pace.ready(t), accepted, "pas de reprise au milieu des jauges");
    for (let i = 0; i < 20; i++) pace.frame(t += 1000 / aim);
    assert.ok(pace.ready(t), "le lancer suivant retrouve sa préparation");
  }
});
