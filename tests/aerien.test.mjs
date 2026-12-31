import test from "node:test";
import assert from "node:assert/strict";
import { breathAt, idleAt, lead, tensionAt } from "../lib/gesture.mjs";
import { ownView } from "../lib/cameras.mjs";
import { access, readFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import { gestures, handOf as playsWith, libres, mains, manyOf, pointerOf, pointers, pointings, profileOf, profiles, styleOf, wordOf } from "../lib/gesture-profiles.mjs";
import { freeArms } from "../lib/allure.js";
import { unpack } from "../lib/pack.mjs";
import { tablesOf } from "../lib/tables.mjs";

test("La réaction reste rare, après le lâcher, sur le dernier tir à score serré", () => {
  const shot = { actor: 0, id: 3, k: 1, aim: { style: 2 } };
  const lean = (t, changes = {}, left = [0], score = [6, 6]) => tensionAt(left, score, { ...shot, ...changes }, t);
  for (const t of [-1, 0, 0.32, 1.22, 3]) assert.equal(lean(t), 0);
  assert.equal(lean(0.77, { k: 3 }), 0);
  assert.equal(lean(0.77, { aim: { style: 0 } }), 0);
  assert.equal(lean(0.77, {}, [1]), 0);
  assert.equal(lean(0.77, {}, [0], [1, 7]), 0);
  assert.deepEqual([3, 4, 5, 6].map(id => lean(0.77, { id })), [-1, 0, 0, 1]);
});

test("La vue de dos passe au-dessus de l’autre épaule", () => {
  const view = (aerial) => ownView("tire", { x: 0, z: 7, y: 0 }, [], { left: 0, right: 390, top: 0, bottom: 800 }, 390, 800, 1, aerial);
  assert.equal(view(true).x, -view(false).x);
  assert.ok(Number.isFinite(view(true).fov));
});

test("Le souffle se termine avant la visée et ne revient pas en boucle", () => {
  assert.deepEqual([0, 100, 650, 800, 1350, 5000].map(t => breathAt(1, 0, t)), [0, 0, 1, 1, 0, 0]);
  assert.equal(breathAt(2, 0, 700), 0);
});

test("Un profil inconnu conserve le geste classique", () => {
  assert.equal(profileOf("inconnu"), null);
  assert.equal(profileOf(null), null);
  assert.equal(profileOf("aerien"), profiles.aerien);
  assert.equal(profiles.aerien.hand, "left");
});

test("À l’entraînement, la main libre est vide. Le cochonnet garde le petit balancier de tous", () => {
  const base = profiles.aerien;
  assert.equal(styleOf(null, {}, true), null);
  assert.equal(styleOf(base, null), base);
  assert.ok(!base.empty && styleOf(base, {}).empty);
  assert.equal(styleOf(base, {}).clip, base.clip);
  for (const drill of [null, {}]) {
    const jack = styleOf(base, drill, true);
    assert.ok(!jack.clip && !jack.empty);
    assert.equal(jack.hand, "left");
  }
});

const pack = tablesOf(unpack(new Uint8Array(gunzipSync(await readFile(new URL("../public/lanceur/gestes.bin", import.meta.url)))).buffer), async () => {});
// Where the boule is in the clip `name` at the time `t`, in metres: x, y up, z ahead.
async function handOf(name) {
  const { debut, ips } = pack.head.gestes[name], list = await pack.real(name + ".boule");
  return (t) => [0, 1, 2].map((k) => list[3 * Math.round((t - debut) * ips) + k]);
}

test("Le gaucher aérien a son propre geste, avec les mêmes instants que le tir", async () => {
  const { tire, aerien } = pack.head.gestes;
  assert.deepEqual(aerien, tire);
  const [usual, high] = [await handOf("tire"), await handOf(profiles.aerien.clip)];
  // At the top of the swing, his hand is far above the usual one: higher than his own head.
  assert.ok(high(-0.46)[1] > usual(-0.46)[1] + 0.2, `${high(-0.46)} ${usual(-0.46)}`);
  // The boule leaves from the same place: neither the way it flies nor its time depend on the style.
  assert.ok(Math.hypot(...high(0).map((v, k) => v - usual(0)[k])) < 0.05, `${high(0)} ${usual(0)}`);
});

test("Chaque style capté lâche la boule au même instant et au même endroit, et a son image", async () => {
  const { tire } = pack.head.gestes, usual = (await handOf("tire"))(0);
  const own = Object.values(profiles).filter(({ clip }) => !(clip in pack.head.gestes));
  assert.equal(own.length, 9);
  for (const { clip, hand } of own) {
    assert.ok(["left", "right"].includes(hand));
    const tables = tablesOf(unpack(new Uint8Array(gunzipSync(await readFile(new URL(`../public/lanceur/tirs/${clip}.bin`, import.meta.url)))).buffer), async () => {});
    assert.deepEqual(tables.head.gestes, { [clip]: tire });
    const list = await tables.real(clip + ".boule"), i = Math.round(-tire.debut * tire.ips);
    assert.ok(Math.hypot(...usual.map((v, k) => v - list[3 * i + k])) < 0.03, clip);
  }
  for (const { film } of gestures) await access(new URL(`../public/gestes/${film}.webp`, import.meta.url));
});

test("Le cochonnet garde la main de chaque style, sans son geste de tir", () => {
  for (const profile of Object.values(profiles)) {
    const jack = styleOf(profile, null, true);
    assert.equal(jack.hand, profile.hand);
    assert.equal(jack.clip, null);
  }
});

test("On reconnaît chaque style : son autre bras n’est celui d’aucun autre, avant comme après", async () => {
  const hands = {};
  for (const { clip } of Object.values(profiles)) {
    const own = clip in pack.head.gestes ? pack : tablesOf(unpack(new Uint8Array(gunzipSync(await readFile(new URL(`../public/lanceur/tirs/${clip}.bin`, import.meta.url)))).buffer), async () => {}),
      { debut, ips } = pack.head.gestes.tire,
      list = await own.real(clip + ".boule_g");
    // Where his other hand is at the top of the swing, then once the boule has gone.
    hands[clip] = [-0.46, 0.8].flatMap((t) => [0, 1, 2].map((k) => list[3 * Math.round((t - debut) * ips) + k]));
  }
  const names = Object.keys(hands);
  for (const a of names) for (const b of names) if (a < b) {
    assert.ok(Math.hypot(...hands[a].map((v, k) => v - hands[b][k])) > 0.08, `${a} ${b} ${Math.hypot(...hands[a].map((v, k) => v - hands[b][k]))}`);
  }
});

const pointed = await Promise.all(Object.keys(pointers).map(async (id) => {
  const { clip } = pointers[id];
  return { id, clip, tables: tablesOf(unpack(new Uint8Array(gunzipSync(await readFile(new URL(`../public/lanceur/tirs/${clip}.bin`, import.meta.url)))).buffer), async () => {}) };
}));

test("On pointe de la main avec laquelle on tire, et sans style choisi, rien ne change", () => {
  assert.equal(pointerOf("", null), null);
  assert.equal(pointerOf("inconnu", profiles.aerien), profiles.aerien);
  for (const id in pointers) {
    assert.equal(pointerOf(id).hand, "right");
    assert.equal(pointerOf(id, profiles.phare).hand, "right");
    assert.equal(pointerOf(id, profiles.aerien).hand, "left");
    // The same object each time: his file is asked for once, his pose goes on.
    assert.equal(pointerOf(id, profiles.aerien), pointerOf(id, profiles.plongeur));
    assert.equal(pointerOf(id).of, "pointe");
  }
});

test("Chaque style de pointage lâche la boule au même instant, d’où part celle d’un geste de même hauteur, et a son image", async () => {
  const { pointe } = pack.head.gestes;
  assert.equal(pointed.length, 7);
  for (const { id, clip, tables } of pointed) {
    // Who points standing lets it go where a shot leaves.
    const stands = !!pointers[id].head, usual = (await handOf(stands ? "tire" : "pointe"))(0),
      list = await tables.real(clip + ".boule"), i = Math.round(-pointe.debut * pointe.ips);
    assert.deepEqual(tables.head.gestes, { [clip]: { ...pointe, de: "pointe", plis: stands ? "tire" : "pointe" } });
    assert.ok(Math.hypot(...usual.map((v, k) => v - list[3 * i + k])) < 0.03, clip);
  }
  for (const { film } of pointings) await access(new URL(`../public/gestes/${film}.webp`, import.meta.url));
});

test("On reconnaît chaque style de pointage : ses deux mains ne sont celles d’aucun autre", async () => {
  const { debut, ips } = pack.head.gestes.pointe,
    // Both hands while he waits, at the top of the swing, then once the boule has gone.
    marks = (list) => [-5, -0.46].flatMap((t) => [0, 1, 2].map((k) => list[3 * Math.round((t - debut) * ips) + k])),
    after = (list) => [0, 1, 2].map((k) => list[3 * Math.round((1 - debut) * ips) + k]),
    seen = { usual: [...marks(await pack.real("pointe.boule")), ...after(await pack.real("pointe.boule_g"))] };
  for (const { id, clip, tables } of pointed) seen[id] = [...marks(await tables.real(clip + ".boule")), ...after(await tables.real(clip + ".boule_g"))];
  const names = Object.keys(seen);
  for (const a of names) for (const b of names) if (a < b) assert.ok(Math.hypot(...seen[a].map((v, k) => v - seen[b][k])) > 0.25, `${a} ${b}`);
});

test("En visant, chacun va de son attente à sa visée, et s’arrête avant de lancer", () => {
  const far = (until) => Math.max(...Array.from({ length: 400 }, (_, i) => idleAt(100 * i, "pointe", until)));
  assert.ok(Math.abs(far() + 3.2) < 0.01);
  for (const { calm } of Object.values(pointers)) {
    assert.ok(calm < -lead / 1000);
    assert.equal(idleAt(0, "pointe", calm), -7);
    assert.ok(Math.abs(far(calm) - calm) < 0.01);
  }
});

test("La main et la main libre se choisissent avec tous les styles, sans changer le geste", async () => {
  assert.deepEqual(manyOf("phare+gauche+dos"), { style: "phare", main: "gauche", libre: "dos" });
  assert.equal(wordOf(manyOf("+dos")), "+dos");
  // What a device kept before, and what nobody can choose.
  for (const id of ["", ...Object.keys(profiles)]) assert.equal(wordOf(manyOf(id)), id);
  for (const odd of [null, undefined, "inconnu", "inconnu+pied", "__proto__+constructor"]) assert.equal(profileOf(odd), null);
  assert.equal(profileOf("+droite"), null);
  assert.equal(profileOf("aerien+gauche"), profiles.aerien);
  for (const { id: style } of gestures) for (const { id: main } of mains) for (const { id: libre } of libres) {
    const kept = wordOf({ style, main, libre }), profile = profileOf(kept), hand = { droite: "right", gauche: "left" }[main] ?? profiles[style]?.hand ?? "right";
    assert.equal(playsWith(kept), hand, kept);
    // The same object each time: his file is asked for once.
    assert.equal(profileOf(kept), profile);
    if (!profile) continue;
    assert.equal(profile.hand, hand, kept);
    assert.equal(profile.clip, profiles[style]?.clip ?? null, kept);
    assert.equal(profile.libre ?? "", libre, kept);
    // The usual gesture has no habits of its own: neither the breath nor the last look.
    assert.equal(!!profile.ritual, !!style, kept);
    const jack = styleOf(profile, null, true), point = pointerOf("grue", profile);
    assert.deepEqual([jack.hand, jack.libre ?? "", jack.clip], [hand, libre, null], kept);
    assert.deepEqual([point.hand, point.libre ?? "", point.clip], [hand, libre, pointers.grue.clip], kept);
  }
  for (const { id } of libres) await access(new URL(`../public/gestes/libre${id && "-" + id}.webp`, import.meta.url));
});

test("Le bras libre va où on le demande, et ses os existent", async () => {
  const corps = tablesOf(unpack(new Uint8Array(gunzipSync(await readFile(new URL("../public/lanceur/corps.bin", import.meta.url)))).buffer), async () => {});
  assert.deepEqual(Object.keys(freeArms), libres.map(({ id }) => id).filter(Boolean));
  for (const { turns } of Object.values(freeArms)) for (const [bone, turn] of Object.entries(turns)) {
    // Never the arm that throws.
    assert.ok(corps.head.noms.includes(bone) && bone.endsWith("_l"), bone);
    assert.ok(Math.abs(Math.hypot(...turn) - 1) < 0.01, bone);
  }
});
