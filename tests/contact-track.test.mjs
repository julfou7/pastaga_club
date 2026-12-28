import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { bank, cuts } from "../lib/contact-takes.mjs";
import { contactTrack } from "../lib/contact-track.mjs";
import { maps } from "../lib/maps.mjs";
import { boardsOf, soilOf } from "../lib/ground.mjs";
import { simulate, sweetSpot, forceOf } from "../lib/physics.mjs";
import { callFor } from "../lib/calls.mjs";

function shot(map, style, z, seed, { k = 1, before = [], x = 0, force = 0 } = {}) {
  const g = { map, round: 1, soil: seed };
  const move = {
    id: 1,
    k,
    actor: 0,
    origin: { x: 0, z: 1 },
    before,
    rolls: k === 3,
    aim: { x, z, style, line: 0, error: sweetSpot(k, style, Math.hypot(x, z)) + force },
    soil: soilOf(g),
    boards: boardsOf(g),
  };
  const sim = simulate(move, true);
  if (k !== 3) move.call = callFor(move, sim);
  return { move, sim, track: (i) => contactTrack(map, move, sim, i) };
}
const target = [{ id: 2, k: 1, player: 1, x: 0, z: 8 }];

test("Les 71 prises mono du lancer sont distinctes et complètes", () => {
  const wav = readFileSync(new URL("../public/sons/" + bank, import.meta.url));
  assert.equal(wav.readUInt16LE(22), 1);
  assert.equal(wav.readUInt32LE(24), 48000);
  assert.equal(wav.readUInt16LE(34), 16);
  assert.equal(Object.keys(cuts).length, 71);
  let frame = 0;
  for (const { start, duration } of Object.values(cuts)) {
    assert.equal(Math.round(start * 48000), frame);
    const end = frame + Math.round(duration * 48000);
    assert.ok(wav.subarray(44 + 2 * frame, 44 + 2 * end).some(Boolean));
    frame = end + 240;
  }
  assert.equal(wav.length, 44 + 2 * frame);
});

test("Au terrain vague, les quatre pointages reprennent la chute B, sans claquement d'acier", () => {
  const { track } = shot("vague", 0, 6, 3);
  const variants = [0, 1, 2, 3].map((i) => track(i)[0].layers.map((s) => s.id));
  assert.deepEqual(variants, [
    ["gravier1", "poussiere0"],
    ["gravier1", "quai2"],
    ["gravier1", "poussiere2"],
    ["gravier1", "poussiere3"],
  ]);
});

test("Le choc doux, le carreau et le tir oblique se distinguent même sur le même sol", () => {
  const soft = shot("port", 0, 5.32, 2, {
    before: [{ ...target[0], x: -0.038083466756730196, z: 7.4634984123458645 }],
  });
  const hit = soft.track().find((s) => s.type === "hit");
  assert.ok(hit.v < 0.36 && hit.layers[0].id.startsWith("doux"));
  const full = shot("port", 2, 8, 3, { k: 2, before: target });
  const side = shot("port", 2, 8, 3, { k: 2, before: target, x: 0.055 });
  assert.equal(full.track()[0].call, "carreau");
  assert.ok(side.track()[0].layers.some((l) => l.id.startsWith("fin")));
  assert.ok(full.track()[0].layers[0].gain > side.track()[0].layers[0].gain);
  assert.deepEqual(full.track()[0], contactTrack("port", full.move, simulate(full.move, "fine"))[0]);
});

test("Au Vieux-Port, un même lancer passe de la terre au gravier puis à la terre", () => {
  const { track } = shot("port", 4, 4, 2);
  const ids = track()
    .filter((s) => s.type === "roll")
    .map((s) => s.layers[0].id);
  assert.ok(ids[0].startsWith("roulesourd") && ids.at(-1).startsWith("roulesourd"));
  assert.ok(ids.some((id) => id.startsWith("rouleclair")));
});

test("Un caillou arrête ou dévie la boule sans intervenir dans le score ou les contacts des caméras", () => {
  for (const [seed, z, stop] of [
    [63, 6.31, true],
    [1, 5.21, false],
  ]) {
    const { move, sim, track } = shot("port", 0, z, seed);
    const rock = track().findLast((s) => s.type === "rock");
    assert.equal(rock.stopped, stop);
    assert.ok(rock.layers[0].id.startsWith("pierre"));
    assert.ok(!sim.sounds.some((s) => s.type === "rock"));
    assert.deepEqual(sim.end, simulate(move).end);
    if (stop) assert.ok(!track().some((s) => s.t > rock.t && s.type === "roll"));
  }
});

test("Un seul bruit pour le double contact contre le bouchon, un son léger pour sa chute", () => {
  const jack = shot("port", 2, 8, 3, { k: 2, before: [{ ...target[0], k: 3 }] });
  const contacts = jack.track().filter((s) => s.type === "jack");
  assert.equal(contacts.length, 2);
  assert.equal(contacts.flatMap((s) => s.layers).length, 1);
  assert.ok(contacts[0].layers[0].id.startsWith("buis"));
  assert.ok(shot("candou", 0, 8.25, 3, { k: 3 }).track()[0].layers[0].id.startsWith("petit"));
});

test("Le rétro atténue le gravier. Les prises existent et sont rejouables sur chaque terrain", () => {
  for (const map of Object.keys(maps)) {
    const perfect = shot(map, 1, 8, 3, { k: 2 }).track();
    assert.match(perfect[0].layers[0].id, /^plante/);
    const long = shot(map, 1, 8, 3, { k: 2, force: 0.06 / forceOf(1, 2, 8) }).track();
    assert.ok(perfect[0].layers[1].gain < long[0].layers[1].gain);
    for (const list of [perfect, long, shot(map, 2, 8, 3, { k: 2, before: target }).track()]) {
      for (const [j, s] of list.entries()) {
        assert.ok(!j || s.t >= list[j - 1].t);
        for (const l of s.layers) {
          assert.ok(cuts[l.id] || /^lob[0-3]$/.test(l.id), l.id);
          assert.ok(l.gain >= 0 && l.rate > 0 && l.hz > 0 && l.delay >= 0 && Math.abs(l.pan) <= 0.69);
        }
      }
    }
  }
});
