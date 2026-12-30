import test from "node:test";
import assert from "node:assert/strict";
import { ring } from "../lib/commentary-live.mjs";
import { createCommentator } from "../lib/commentary.mjs";
import { durationFor, lobby, perform } from "../lib/game.mjs";
import { giveWay, playSeen, reactionOf } from "../lib/reaction.mjs";

// A shot at a boule 8 m away, right on it. `id`: the number of the throw, which decides who reacts first.
function shot(call, id, map = "masters") {
  const g = lobby(1, map, 7, "club");
  g.players = ["Ana", "Léo"].map((name) => ({ name, bot: false, kit: 1, level: 1 }));
  perform(g, { action: "start" }, 0);
  for (let i = 0; i < 6 && g.phase === "jack"; i++) perform(g, { action: "throw", aim: { x: 0.6, z: 8.6, style: 0, error: 0 } }, g.turn);
  const jack = g.balls.find((b) => b.k === 3);
  g.balls = [jack, { ...jack, id: 90, k: 1, player: 1, x: 0, z: 8 }];
  g.turn = 0;
  g.seq = id;
  perform(g, { action: "throw", aim: { x: 0, z: 8, style: 2, error: 0 } }, 0);
  g.last.call = call;
  return g;
}

test("Sur un beau tir, quelqu'un réagit 0,35 s après le choc : le public, Dédé ou les deux", () => {
  for (const call of ["carreau", "palet"]) {
    const orders = new Set();
    for (let id = 10; id < 60; id++) {
      const g = shot(call, id),
        play = playSeen(g),
        reaction = reactionOf(g),
        cues = giveWay(createCommentator().live(g, play), reaction, play),
        voice = cues.find((cue) => cue.strong && cue.at > play.touch).at - play.touch,
        crowd = reaction.at - play.touch;
      assert.ok(Math.abs(Math.min(voice, crowd) - ring) < 1e-6, `${call} ${id} ${voice} ${crowd}`);
      assert.ok(Math.max(voice, crowd) < 1.3);
      assert.ok(reaction.at * 1000 < durationFor(g) - 750, "avant l'arrêt des boules");
      assert.deepEqual(reactionOf(g), reaction);
      orders.add(Math.sign(voice - crowd < 1e-6 && voice - crowd > -1e-6 ? 0 : voice - crowd));
    }
    assert.equal(orders.size, 3);
  }
});

test("Si Dédé ou le public est coupé, l'autre n'attend pas", () => {
  for (let id = 10; id < 30; id++) {
    const g = shot("carreau", id);
    for (const cut of [{ voiced: false }, { heard: false }]) {
      const { at, voiceAfter } = reactionOf(g, cut);
      assert.ok(Math.abs(at - playSeen(g).touch - ring) < 1e-6 && voiceAfter === 0);
    }
  }
});

test("À 0-0, Dédé n'attend jamais un petit public qu'on entend à peine", () => {
  for (let id = 10; id < 40; id++) assert.equal(reactionOf(shot("carreau", id, "candou")).voiceAfter, 0);
});

test("Une boule qui prend seulement le point garde son suspens jusqu'à l'arrêt", () => {
  assert.equal(reactionOf(shot(null, 10)).at, null);
});
