import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { audioOn, setPlace, welcome } from "../lib/sound.mjs";

const settled = async () => {
  for (let i = 0; i < 4; i++) await new Promise((done) => setImmediate(done));
};

test("Le menu est silencieux, la musique joue pendant le chargement du terrain", async (t) => {
  const started = [],
    param = () => ({ value: 1, setTargetAtTime(v) { this.value = v; }, cancelScheduledValues() {} }),
    node = () => ({
      connect: (to) => to, disconnect() {}, gain: param(), playbackRate: {}, frequency: {},
      start() { started.push(this); },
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
  const playing = () => started.filter((s) => !s.stopped).map((s) => s.buffer.url),
    after = async (ms) => {
      t.mock.timers.tick(ms);
      await settled();
    };

  welcome()(); // no sound yet: nothing to start, nothing to end
  audioOn(true);
  await settled();
  assert.deepEqual(playing(), [], "aucun fond dans le menu");
  assert.ok(!asked.some((url) => /public-loin|quai/.test(url)), "le Vieux-Port n'est pas chargé pour le menu");
  const tune = asked.filter((url) => url.includes("musique-"));
  assert.equal(tune.length, 1, "la musique est chargée d'avance");
  assert.ok(existsSync("public" + tune[0]));

  const end = welcome();
  await after(0);
  assert.deepEqual(playing(), tune);
  end();
  assert.deepEqual(playing(), [], "elle s'arrête quand l'écran s'ouvre");

  // A trial that loads fast: no music at all.
  const quick = welcome(1.5);
  await after(1000);
  quick();
  await after(3000);
  assert.deepEqual(playing(), []);

  setPlace("port");
  await settled();
  assert.ok(playing().length >= 2, "le fond du terrain, une fois en jeu");
  setPlace(null);
  assert.deepEqual(playing(), [], "retour au menu : plus aucun fond");

  setPlace("port");
  await settled();
  assert.ok(playing().length >= 2, "le même terrain retrouve son fond");
  setPlace(null);
  audioOn(false);
  welcome();
  await after(0);
  assert.deepEqual(playing(), [], "son coupé : pas de musique");
});
