import test from "node:test";
import assert from "node:assert/strict";
import { audioOn, cancelPendingLine, quiet, speak } from "../lib/sound.mjs";

// A fake audio clock and a delayed response, without playing any sound.
test("Une annonce en retard, masquée ou coupée ne repart pas au coup suivant", async (t) => {
  const starts = [], stops = [], waiting = new Map();
  let hide;
  const gain = () => ({ setTargetAtTime() {}, cancelScheduledValues() {} });
  const node = () => ({
    connect: (dest) => dest,
    gain: gain(),
    playbackRate: {},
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
  t.mock.method(globalThis, "fetch", (url) =>
    new Promise((resolve) => waiting.set(url, () => resolve({ ok: true, arrayBuffer() {} }))),
  );
  audioOn(true);
  async function delayed(id, interrupt) {
    const done = speak([{ ids: [id], at: 0 }]);
    interrupt();
    waiting.get(`/sons/voix/${id}.mp3`)();
    await done;
    assert.equal(starts.length, 0);
  }
  await delayed("frappe", cancelPendingLine);
  await delayed("carreau", () => { clock += 1.1; });
  await delayed("victoire", () => { audioOn(false); audioOn(true); });
  await delayed("reprise", () => {
    document.hidden = true;
    hide();
    document.hidden = false;
    hide();
  });
  const say = (id, at, more) => ({ ids: [id].flat(), at, patience: 1.2, ...more });
  t.mock.method(Math, "random", () => 0.5);
  // Une réplique attend sa seconde. Doser avant elle l'annule.
  await speak([say("frappe", 2)]);
  assert.deepEqual(starts, [clock + 2]);
  cancelPendingLine();
  assert.deepEqual(stops, [undefined]);
  // Une phrase commencée se finit. Celle du lancer suivant prend son tour, sans la couper.
  starts.length = stops.length = 0;
  await speak([say("victoire", 0)]);
  clock += 0.5;
  await speak([say("frappe", 0)]);
  assert.equal(stops.length, 0);
  assert.ok(starts[1] > starts[0] + 1 && starts[1] < starts[0] + 1.3);
  // Trop d'attente : la phrase n'a plus de sens, elle est abandonnée.
  await speak([say("frappe", 0, { patience: 0.1 })]);
  assert.equal(starts.length, 2);
  quiet();
  // Un carreau coupe la phrase en cours.
  starts.length = stops.length = 0;
  clock = 20;
  await speak([say("reprise", 0), say("carreau", 0.4, { strong: true })]);
  assert.deepEqual(starts, [20, 20.4]);
  assert.deepEqual(stops, [20.4 + 0.15]);
  quiet();
  quiet();
  assert.equal(stops.length, 2, "les fins de phrase ne se coupent qu'une fois");
  // La marque suit la phrase. Relancer entre les deux la retire, sans couper la phrase.
  starts.length = stops.length = 0;
  clock = 30;
  await speak([say(["victoire", "reprise"], 0.5)]);
  assert.equal(starts[0], 30.5);
  assert.ok(starts[1] > 31.6 && starts[1] < 31.8);
  clock = 31;
  cancelPendingLine();
  assert.deepEqual(stops, [undefined]);
  quiet();
  assert.deepEqual(stops, [undefined, clock + 0.15]);
});
