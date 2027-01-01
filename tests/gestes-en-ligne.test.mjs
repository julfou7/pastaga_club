import test from "node:test";
import assert from "node:assert/strict";
import { gestures, libres, mains, motionOf, pointings, sentGestures, wordOf } from "../lib/gesture-profiles.mjs";
import { groups, hides, sentLook } from "../lib/perso.mjs";
import { dressOf } from "../lib/people.mjs";
import { serve } from "../lib/service.mjs";
import { database } from "./helpers.mjs";

test("Chaque style, chaque main et chaque main libre arrive chez les autres", () => {
  for (const { id: style } of gestures) for (const { id: main } of mains) for (const { id: libre } of libres) for (const { id: pointage } of pointings) {
    const geste = wordOf({ style, main, libre });
    assert.deepEqual(sentGestures({ geste, pointage }), { geste, pointage });
    const motion = motionOf({ geste, pointage });
    if (!geste && !pointage) { assert.equal(motion, null); continue; }
    assert.equal(motion, motionOf({ geste, pointage }), "le même objet d’une image à l’autre");
    if (main) assert.equal(motion.hand, main === "gauche" ? "left" : "right");
    // One player has one hand, whatever they do.
    for (const one of [motion.tire, motion.pointe]) if (one) assert.equal(one.hand, motion.hand, geste);
    assert.equal(motion.libre, libre);
    if (pointage) assert.equal(motion.pointe.clip, "point-" + pointage);
  }
});
test("Un geste inconnu redevient le classique", () => {
  for (const geste of [null, 3, {}, "constructor", "x+y+z", "__proto__"]) assert.deepEqual(sentGestures({ geste, pointage: geste }), { geste: "", pointage: "" });
});
test("Tout ce qui se choisit dans « Mon joueur » passe en ligne", () => {
  for (const [group, { options }] of Object.entries(groups)) {
    const [usual] = Object.keys(options);
    for (const id of Object.keys(options)) {
      if (hides(group, id) || options[id].how?.kind === "shop") continue;
      const sent = sentLook({ base: "homme", [group]: id });
      // What is usual is left out: the others draw it by themselves.
      if (sent[group] !== undefined) assert.equal(sent[group], id);
      else assert.ok(!options[id].how, `${group}:${id} (${usual})`);
    }
  }
});
test("En ligne, les gestes suivent le joueur : au salon, à la revanche, et un ancien jeu garde le classique", async () => {
  const db = database(), [ana, ben] = ["a", "b"].map((c) => c.repeat(32));
  const call = async (token, op) => (await serve(new Request("http://localhost/api/club", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, ...op }) }), db)).json();
  const motion = (v, i) => dressOf(v.game, i).look?.motion;
  const { code } = await call(ana, { action: "create", size: 1, name: "Ana", kit: 0, level: 1, geste: "phare+gauche+dos", pointage: "grue" });
  let v = await call(ben, { action: "join", code, name: "Ben", kit: 2, level: 1 });
  const a = v.game.players.findIndex((p) => p?.name === "Ana"), b = v.game.players.findIndex((p) => p?.name === "Ben");
  assert.equal(motion(v, a).hand, "left");
  assert.equal(motion(v, a).tire.clip, "phare");
  assert.equal(motion(v, a).pointe.clip, "point-grue");
  assert.equal(motion(v, b), undefined);
  v = await call(ben, { action: "kit", code, version: v.version, name: "Ben", kit: 2, level: 1, geste: "eclair", pointage: "" });
  v = await call(ana, { action: "poll", code });
  assert.equal(motion(v, v.game.players.findIndex((p) => p?.name === "Ben")).tire.clip, "eclair");
  // Back to the usual gesture for the return game.
  v = await call(ana, { action: "start", code, version: v.version });
  const row = await db.prepare("SELECT data FROM rooms WHERE code=?").bind(code).first(), room = JSON.parse(row.data);
  room.game.phase = "won";
  await db.prepare("UPDATE rooms SET data=? WHERE code=?").bind(JSON.stringify(room), code).run();
  await call(ana, { action: "again", code, name: "Ana", level: 1, geste: "", pointage: "" });
  v = await call(ben, { action: "again", code, name: "Ben", level: 1 });
  assert.notEqual(v.game.phase, "won");
  assert.equal(motion(v, v.game.players.findIndex((p) => p?.name === "Ana")), undefined);
  // His device is from before: it says nothing, he keeps what he came with.
  assert.equal(motion(v, v.game.players.findIndex((p) => p?.name === "Ben")).tire.clip, "eclair");
});
