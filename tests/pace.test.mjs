import test from "node:test";
import assert from "node:assert/strict";
import { createPace, lighter, powerful, rested, watch } from "../lib/pace.mjs";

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
  for (const gap of [22, 33, 50, 100, 300]) {
    assert.ok(found([gap]) <= 1300, gap + " ms");
    assert.ok(found([gap], watch.gauge) <= Math.max(300, 4 * gap), gap + " ms, jauge");
  }
  // One picture out of two missed at 60 Hz.
  assert.ok(found([16.7, 33.3]) <= 1100);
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
