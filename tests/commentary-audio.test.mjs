import test from "node:test";
import assert from "node:assert/strict";
import { audioOn, cancelPendingLine, quiet, reactionDelay, speak } from "../lib/sound.mjs";

// A fake audio clock and a delayed response, without playing any sound.
test("Une annonce en retard, masquée ou coupée ne repart pas au coup suivant", async (t) => {
  const starts = [], stops = [], waiting = new Map();
  let hide;
  const gain = () => ({ setTargetAtTime() {} });
  const node = () => ({
    connect: (dest) => dest,
    gain: gain(),
    start: (at) => starts.push(at),
    stop: (at) => stops.push(at),
  });
  let clock = 10;
  class Context {
    get currentTime() { return clock; }
    state = "running";
    sampleRate = 100;
    createGain = node;
    createBufferSource = node;
    createConvolver = node;
    createDynamicsCompressor = () => ({
      ...node(), threshold: {}, knee: {}, ratio: {}, attack: {}, release: {},
    });
    createBuffer = () => ({ getChannelData: () => [] });
    decodeAudioData = async () => ({ duration: 1 });
  }
  globalThis.window = { AudioContext: Context };
  globalThis.document = { hidden: false, addEventListener: (_, fn) => (hide = fn) };
  t.after(() => {
    delete globalThis.window;
    delete globalThis.document;
  });
  let now = 0;
  t.mock.method(performance, "now", () => now);
  t.mock.method(globalThis, "fetch", (url) =>
    new Promise((resolve) => waiting.set(url, () => resolve({ ok: true, arrayBuffer() {} }))),
  );
  audioOn(true);
  async function delayed(id, interrupt) {
    const done = speak([id]);
    interrupt();
    waiting.get(`/sons/voix/${id}.mp3`)();
    await done;
    assert.equal(starts.length, 0);
  }
  await delayed("frappe", cancelPendingLine);
  await delayed("carreau", () => { now += 1100; });
  await delayed("victoire", () => { audioOn(false); audioOn(true); });
  await delayed("reprise", () => {
    document.hidden = true;
    hide();
    document.hidden = false;
    hide();
  });
  await speak(["frappe"]);
  assert.deepEqual(starts, [10.22]);
  cancelPendingLine();
  assert.deepEqual(stops, [10.08]);
  await speak(["victoire"], true);
  assert.deepEqual(starts, [10.22, 10.48]);
  assert.deepEqual(stops, [10.08]);
  // Le prochain ordi joue 550 ms après la fin du coup.
  clock = 10.55;
  cancelPendingLine();
  assert.deepEqual(stops, [10.08], "pas de coupure une fois la phrase commencée");
  quiet();
  quiet();
  assert.deepEqual(stops, [10.08, clock + 0.08]);
  // La marque suit la phrase. Relancer entre les deux la retire, sans couper la phrase.
  clock = 20;
  starts.length = stops.length = 0;
  await speak(["victoire", "reprise"], true);
  assert.deepEqual(starts, [20.48, 20.48 + 1.18]);
  clock = 21;
  cancelPendingLine();
  assert.deepEqual(stops, [undefined]);
  quiet();
  assert.deepEqual(stops, [undefined, clock + 0.08]);
});

test("Le carreau fait réagir à chaud, le point litigieux laisse le temps de regarder", () => {
  assert.equal(reactionDelay("balle-match-1", true), 0.08);
  assert.equal(reactionDelay("carreau-2", false), 0.08);
  assert.equal(reactionDelay("reprise-1", false), 0.22);
  assert.equal(reactionDelay("serre-1", false), 0.4);
  assert.equal(reactionDelay("trou-1", false), 0.4);
  assert.equal(reactionDelay("douze-partout-1", true), 0.48);
});
