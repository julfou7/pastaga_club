import test from "node:test";
import assert from "node:assert/strict";
import { audioOn, quiet, speak } from "../lib/sound.mjs";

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
  class Context {
    currentTime = 10;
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
    const done = speak(id);
    interrupt();
    waiting.get(`/sons/voix/${id}.mp3`)();
    await done;
    assert.equal(starts.length, 0);
  }
  await delayed("frappe", quiet);
  await delayed("carreau", () => { now += 1100; });
  await delayed("victoire", () => { audioOn(false); audioOn(true); });
  await delayed("reprise", () => {
    document.hidden = true;
    hide();
    document.hidden = false;
    hide();
  });
  await speak("frappe");
  assert.deepEqual(starts, [10.32]);
  await speak("victoire", true);
  assert.deepEqual(starts, [10.32, 10.65]);
  assert.deepEqual(stops, [10.08]);
  quiet();
  quiet();
  assert.deepEqual(stops, [10.08, 10.08]);
});
