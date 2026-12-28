import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { simulate } from "../lib/physics.mjs";
import { audioOn, fx, scene, setPlace } from "../lib/sound.mjs";

const settled = () => new Promise((done) => setImmediate(done));

test("La musique du Masters joue entre deux mènes et se tait dès qu'on joue", async (t) => {
  const started = [],
    param = () => ({ value: 1, setTargetAtTime(v) { this.value = v; }, cancelScheduledValues() {} }),
    node = () => ({
      connect: (to) => to, disconnect() {}, gain: param(), playbackRate: {}, frequency: {},
      start(at = 0, from = 0) { started.push(Object.assign(this, { at, from })); },
      stop() { this.stopped = true; },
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
  const asked = [];
  t.mock.method(globalThis, "fetch", async (url) => (asked.push(url), { ok: true, arrayBuffer: () => url }));
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const playing = (name) => started.filter((s) => s.buffer?.url.includes(name) && !s.stopped),
    after = async (ms) => {
      t.mock.timers.tick(ms);
      await settled();
      await settled();
    };
  audioOn(true);

  setPlace("candou");
  scene("pause", "dance", 1);
  await after(1000);
  assert.equal(playing("musique-").length, 0, "pas de musique hors de la salle");

  setPlace("masters");
  await settled();
  scene("pause", "dance", 2);
  await after(1900);
  assert.equal(playing("musique-").length, 0, "elle attend la fin de l'air court");
  await after(100);
  assert.equal(playing("musique-").length, 1);
  scene("pause", "dance", 2);
  await after(2000);
  assert.equal(playing("musique-").length, 1, "la même continue");

  fx("score", { heat: 0.5 });
  assert.equal(playing("/point-").length, 1);
  scene("throw");
  assert.equal(playing("musique-").length + playing("/point-").length, 0, "tout se tait pendant un lancer");

  // Left before it started: it never does.
  scene("pause", "tense", 2);
  scene("play");
  await after(5000);
  assert.equal(playing("musique-").length, 0);

  // The great blow falls with the lights, even when the air starts late.
  fx("entrance", { when: 3 });
  fx("entrance", { when: 1 });
  const [early, late] = playing("entree-");
  assert.ok(Math.abs(early.at - 10.9) < 1e-9 && early.from === 0);
  assert.ok(late.at === 10 && Math.abs(late.from - 1.1) < 1e-9);
  const [lamps] = playing("projecteurs-");
  assert.ok(Math.abs(lamps.at - 13) < 1e-9, "les projecteurs claquent quand la salle s'allume");
  fx("hush");
  assert.equal(playing("entree-").length + playing("projecteurs-").length, 0);
  fx("glow");
  fx("triumph");
  assert.deepEqual(["sol-lumiere-", "triomphe-", "faisceaux-"].map((name) => playing(name).length), [1, 1, 1]);

  // Every tune comes once before one comes back.
  const before = asked.length;
  for (let i = 0; i < 9; i++) {
    scene("pause", "dance");
    await after(0);
    scene("play");
  }
  const heard = asked.slice(before).filter((url) => url.includes("musique-"));
  assert.equal(new Set(heard).size, 9);
});

test("Chaque son nommé dans le jeu existe", () => {
  const code = readFileSync(new URL("../lib/sound.mjs", import.meta.url), "utf8"),
    names = [...code.matchAll(/"([a-z0-9-]+\.(?:mp3|wav))"/g)].map((m) => m[1]),
    lists = [...code.slice(code.indexOf("const tunes = {")).matchAll(/^ {2}(?:dance|tense): \[([^\]]+)\]/gm)],
    tunes = lists.flatMap((m) => [...m[1].matchAll(/"([^"]+)"/g)].map((n) => `musique-${n[1]}.mp3`));
  assert.equal(tunes.length, 12);
  for (const name of [...names, ...tunes]) assert.ok(existsSync(new URL(`../public/sons/${name}`, import.meta.url)), name);
});

test("Une boule sortie tape la planche, sans rien changer au jeu", () => {
  const thrown = (x) => simulate({ k: 1, actor: 0, id: 1, origin: { x: 0, z: 1.05 }, before: [], aim: { x, z: 9, style: 3, error: 0 } }),
    out = thrown(1.9),
    wide = [1.9, -1.9, 1.7, -1.7].map(thrown);
  assert.ok(wide.some((sim) => sim.sounds.some((s) => s.type === "board" && s.v > 0.5)));
  for (const sim of wide)
    if (sim.sounds.some((s) => s.type === "board")) assert.ok(sim.out);
  assert.deepEqual(out.sounds.map((s) => s.t), out.sounds.map((s) => s.t).toSorted((a, b) => a - b));
  assert.ok(!simulate({ k: 1, actor: 0, id: 1, origin: { x: 0, z: 1.05 }, before: [], aim: { x: 0, z: 7, style: 0, error: 0 } }).sounds.some((s) => s.type === "board"));
});
