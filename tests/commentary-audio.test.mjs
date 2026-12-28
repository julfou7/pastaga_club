import test from "node:test";
import assert from "node:assert/strict";
import { audioOn, cancelPendingLine, onLine, quiet, speak } from "../lib/sound.mjs";

// A fake audio clock and a delayed response, without playing any sound.
test("Une annonce en retard, masquée ou coupée ne repart pas au coup suivant", async (t) => {
  const sources = [], starts = [], froms = [], stops = [], waiting = new Map();
  let hide;
  const gain = () => ({ setTargetAtTime() {}, cancelScheduledValues() {} });
  const node = () => ({
    connect: (dest) => dest,
    gain: gain(),
    playbackRate: {},
    start(at, from) { starts.push(at); froms.push(from); sources.push(this); },
    stop: (at) => stops.push(at),
  });
  let clock = 10, output = 0;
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
    get outputLatency() { return output; }
    baseLatency = 0;
    // 100 ms of silence, then a voice.
    decodeAudioData = async () => ({
      duration: 1.1, sampleRate: 1000, getChannelData: () => Array.from({ length: 1100 }, (_, i) => (i < 100 ? 0 : 0.5)),
    });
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
  // Le silence en tête du fichier est sauté, à 10 ms près.
  assert.ok(Math.abs(froms[0] - 0.09) < 1e-9);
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
  // Après un choc, la phrase en cours s'arrête au choc et la suivante lui laisse le temps de sonner.
  starts.length = stops.length = 0;
  clock = 25;
  await speak([say("reprise", 0), say("carreau", 0.75, { strong: true, hush: 0.35 })]);
  assert.deepEqual(starts, [25, 25.75]);
  assert.ok(Math.abs(stops[0] - (25.4 + 0.15)) < 1e-9);
  quiet();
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
  // Le calcul du lancer et le retard du haut-parleur sont rattrapés.
  starts.length = 0;
  clock = 40;
  output = 0.1;
  await speak([say("frappe", 1)], false, 0.2);
  assert.ok(Math.abs(starts[0] - 40.7) < 1e-9, `${starts}`);
  quiet();
  // Chaque phrase prévue finit d'une seule façon : dite, coupée ou jamais commencée.
  const fates = [];
  onLine((id, fate) => fates.push(`${id} ${fate}`));
  t.after(() => onLine(() => {}));
  sources.length = 0;
  clock = 60;
  output = 0;
  await speak([say("reprise", 0), say("carreau", 0.4, { strong: true }), say(["victoire", "frappe"], 5)]);
  assert.deepEqual(fates.splice(0), ["reprise cut"]);
  // Le lancer suivant annule la suite, et sa phrase attendrait trop.
  clock = 60.5;
  await speak([say("frappe", 0, { patience: 0.1 })]);
  assert.deepEqual(fates.splice(0), ["victoire dropped", "frappe dropped", "frappe dropped"]);
  clock = 61.5;
  for (const source of sources) source.onended();
  assert.deepEqual(fates, ["carreau said"]);
});
