import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { ageOf, applauseFor, isOver, moodOf } from "../lib/applause.mjs";
import { candou } from "../lib/candou.js";
import { ciotat } from "../lib/ciotat.js";
import { habits } from "../lib/gens.js";
import { maps } from "../lib/maps.mjs";
import { masters } from "../lib/masters.js";
import { nuit, port } from "../lib/port.js";
import { gesture, lineup } from "../lib/supporters.js";
import { vague } from "../lib/vague.js";
import { unpack } from "../lib/pack.mjs";

const sites = { port, nuit, candou, vague, finale: ciotat, masters },
  kinds = ["ole", "clap", "score", "win"],
  heats = [0, 0.1, 0.3, 0.5, 0.8, 1],
  heads = {},
  headOf = (wear = "gens") => {
    if (!heads[wear]) {
      const data = gunzipSync(readFileSync(new URL(`../public/gens/${wear}.bin`, import.meta.url)));
      heads[wear] = unpack(data.buffer.slice(data.byteOffset, data.byteOffset + data.length)).head;
    }
    return heads[wear];
  },
  crowdOf = (site) => site.people.map((p, i) => habits(p, i, headOf(site.wear).people[p.who].holds)),
  // How many clap at `now`, in ms.
  hands = (crowd, mood, now) =>
    crowd.filter((p) => gesture(p, { time: 5, calm: false, target: { x: 0, z: 8 }, mood: null, age: 9, ...ageOf(isOver(mood, now) ? null : mood, now) }, {}).clap > 0.3).length;

test("Sur chaque terrain, on applaudit du début à la fin du son, et seulement pendant le son", () => {
  assert.deepEqual(new Set(Object.keys(sites)), new Set(Object.keys(maps)));
  for (const [map, site] of Object.entries(sites))
    for (const crowd of [crowdOf(site), ...(site.supporters.length ? [lineup(site.supporters)] : [])])
      for (const kind of kinds)
        for (const heat of heats) {
          const plan = applauseFor(kind, heat, maps[map]),
            mood = moodOf(kind, heat, maps[map], 0),
            what = `${map} ${kind} ${heat}`;
          for (let at = 0; at < 14; at += 0.1) {
            const n = hands(crowd, mood, at * 1000);
            if (!plan || at > plan.long) assert.equal(n, 0, `${what} : des mains sans le son à ${at}`);
            else if (at > 0.7 && at < plan.long - 0.6) assert.ok(n >= 2 && n >= crowd.length * 0.12, `${what} : du son et ${n} personnes à ${at}`);
          }
        }
});

test("La fin de mène prolonge les applaudissements du dernier coup, sans que les mains s'arrêtent", () => {
  for (const [map, site] of Object.entries(sites)) {
    const crowd = crowdOf(site),
      place = maps[map];
    for (const [first, then] of [["ole", "score"], ["clap", "score"], ["ole", "win"]])
      for (const wait of [200, 1500, 3500]) {
        const before = moodOf(first, 1, place, 0),
          mood = moodOf(then, 1, place, wait, before),
          end = Math.max(applauseFor(first, 1, place).long, wait / 1000 + applauseFor(then, 1, place).long);
        assert.ok(Math.abs(wait / 1000 + mood.long - end) < 1e-9);
        for (let at = Math.max(wait, 800); at < (end - 0.7) * 1000; at += 100) assert.ok(hands(crowd, mood, at) >= 2, `${map} ${first} ${then} ${wait} ${at}`);
        assert.equal(hands(crowd, mood, end * 1000 + 50), 0);
      }
  }
});

test("Un raté juste après un beau coup arrête les mains en une demi-seconde", () => {
  const crowd = crowdOf(candou),
    mood = moodOf("aie", 0.8, maps.candou, 2000, moodOf("ole", 0.8, maps.candou, 0));
  assert.ok(hands(crowd, mood, 2000) > 2);
  assert.equal(hands(crowd, mood, 2550), 0);
});

test("Le son s'arrête avec les mains, à la fin, à une jauge, à un raté et en quittant le terrain", async (t) => {
  const started = [],
    param = () => ({ value: 1, setTargetAtTime() {}, cancelScheduledValues() {} }),
    node = () => ({
      connect: (to) => to, disconnect() {}, gain: param(), playbackRate: {}, frequency: {},
      start(at = 0) { started.push(Object.assign(this, { at })); },
      stop(at) { this.end = at; },
    });
  class Context {
    currentTime = 10;
    state = "running";
    sampleRate = 100;
    createGain = node;
    createBufferSource = node;
    createConvolver = node;
    createBiquadFilter = node;
    createDynamicsCompressor = () => ({ ...node(), threshold: {}, knee: {}, ratio: {}, attack: {}, release: {} });
    createBuffer = (_, length) => ({ getChannelData: () => new Float32Array(length) });
    decodeAudioData = async (url) => ({ url, duration: 30, sampleRate: 100, getChannelData: () => new Float32Array(3000) });
  }
  globalThis.window = { AudioContext: Context };
  globalThis.document = { hidden: false, addEventListener() {} };
  t.after(() => {
    delete globalThis.window;
    delete globalThis.document;
  });
  t.mock.method(globalThis, "fetch", async (url) => ({ ok: true, arrayBuffer: () => url }));
  const { audioOn, fx, setPlace } = await import("../lib/sound.mjs"),
    settled = async () => { for (let i = 0; i < 20; i++) await new Promise((done) => setImmediate(done)); },
    heard = () => started.filter((s) => /\/(clap|bravo|mains)-/.test(s.buffer?.url));
  audioOn(true);
  for (const map of Object.keys(maps)) {
    setPlace(map);
    await settled();
    for (const kind of kinds) {
      started.length = 0;
      fx("crowd", { mood: kind, heat: 0.9 });
      const plan = applauseFor(kind, 0.9, maps[map]);
      assert.equal(heard().length, plan.sounds.length, `${map} ${kind}`);
      for (const s of heard()) assert.ok(s.end >= 10 + plan.long && s.end <= 10 + plan.long + 0.5);
    }
    for (const stop of [() => fx("uncrowd"), () => fx("crowd", { mood: "aie", heat: 0.9 }), () => setPlace(null)]) {
      setPlace(map);
      started.length = 0;
      fx("crowd", { mood: "win" });
      stop();
      assert.ok(heard().length && heard().every((s) => s.end < 11), map);
    }
    // The page plays the tune, the court the applause: never twice.
    setPlace(map);
    started.length = 0;
    fx("score");
    fx("win");
    assert.equal(heard().length, 0);
  }
});
