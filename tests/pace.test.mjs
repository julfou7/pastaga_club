import test from "node:test";
import assert from "node:assert/strict";
import { createQuality, createPace, lighter, powerful, rested, showSideline, watch } from "../lib/pace.mjs";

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

test("à 20–30 Hz le terrain s’allège par paliers sans interrompre la visée ni le lancer", () => {
  for (const hz of [20, 25, 30]) {
    const q = createQuality();
    for (let i = 0; i < hz * 2; i++) {
      q.observe(1000 / hz);
      assert.ok(!q.lower(true));
    }
    assert.equal(q.ratio(390, 844, 2.5), 2.5);
    assert.ok(q.lower(false));
    assert.equal(q.ratio(390, 844, 2.5), 1.75);
    assert.ok(!q.lower(false));
    for (let i = 0; i < 600; i++) q.observe(1000 / 60);
    assert.ok(!q.lower(false));
    for (let i = 0; i <= hz; i++) q.observe(1000 / hz);
    assert.ok(q.lower(false));
    assert.equal(q.ratio(390, 844, 2.5), 1.25);
    assert.equal(q.ratio(390, 844, 1), 1);
    for (let i = 0; i < 3600; i++) {
      q.observe(1000 / hz);
      assert.ok(!q.lower(false));
    }
  }
});

test("un écran fluide ou un seul accroc garde la qualité initiale", () => {
  for (const hz of [60, 90, 120]) {
    const q = createQuality();
    for (let i = 0; i < 600; i++) {
      q.observe(i === 60 ? 200 : 1000 / hz);
      assert.ok(!q.lower(false));
    }
    assert.equal(q.level, 0);
  }
});

test("l’allègement restaure les pièces déjà visibles du lanceur après chaque préparation", async () => {
  const { warmPiece } = await import("../lib/lanceur.js");
  const parts = [true, false, true].map(visible => ({ visible }));
  const seen = () => parts.map(mesh => mesh.visible);
  for (const piece of [...parts, null]) {
    warmPiece(parts, piece, () => assert.deepEqual(seen(), parts.map(mesh => piece === null || piece === mesh)));
    assert.deepEqual(seen(), [true, false, true]);
  }
  assert.throws(() => warmPiece(parts, parts[1], () => { throw new Error("contexte perdu"); }));
  assert.deepEqual(seen(), [true, false, true]);
});

test("les joueurs de côté restent sur ordinateur, jamais sur téléphone même après rotation", () => {
  for (const [width, height] of [[390, 844], [844, 390], [360, 780], [780, 360]]) {
    for (const nav of [{ userAgent: "iPhone" }, { userAgent: "Android 14 Mobile" }, { userAgentData: { mobile: true } }, {}])
      assert.equal(showSideline(nav, { width, height }, true), false);
    assert.ok(showSideline({ userAgent: "Linux" }, { width, height }, false));
  }
  assert.ok(showSideline({ userAgent: "Windows" }, { width: 1366, height: 768 }, true));
  assert.ok(showSideline({ userAgent: "iPad" }, { width: 820, height: 1180 }, true));
  assert.ok(!showSideline({ userAgent: "iPhone" }, { width: 1024, height: 768 }, false));
});
