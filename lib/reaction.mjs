// When the public reacts to a throw, and who speaks first, the public or the commentator. Everyone who watches a game gets
// the same answer. Described in docs/GAMEPLAY.md.
import { moodFor } from "./calls.mjs";
import { atBlow, playOf, ring, whenOf } from "./commentary-live.mjs";
import { isShot } from "./physics.mjs";
import { maps } from "./maps.mjs";
import { stakes } from "./stakes.mjs";

const later = 0.9; // seconds one leaves to the other, when they do not react together
const faint = 0.3; // under these stakes, a small public is hardly heard: the commentator never waits for it
// What each call is for the commentator, who already knows when it can be seen.
const named = { carambolage: "double" };

// The throw on screen, worked out once for the court and for the commentator.
let kept = {};
export function playSeen(g) {
  if (kept.last !== g.last) kept = { last: g.last, play: playOf(g) };
  return kept.play;
}

// `at`: seconds after the start of the throw when the public reacts, or null when only the stopped boules can tell: a boule
// that takes the point. `voiceAfter`: how long the commentator leaves to the public. `voiced`, `heard`: whether the player
// hears the commentator, and the public.
export function reactionOf(g, { voiced = true, heard = true } = {}) {
  const { last } = g;
  if (!last || last.k === 3 || !moodFor(last.call)) return { at: null, voiceAfter: 0 };
  const moment = named[last.call] ?? last.call,
    at = whenOf(g, moment, playSeen(g));
  if (!voiced || !heard || moodFor(last.call) !== "ole" || !isShot(last.aim.style) || !atBlow.has(moment)) return { at, voiceAfter: 0 };
  // One time out of three together, one time the public first, one time the commentator first.
  const first = (Math.imul(last.id, 0x9e3779b1) >>> 16) % 3,
    loud = maps[g.map]?.indoor || stakes(g) > faint;
  if (first === 1 && loud) return { at, voiceAfter: later };
  return { at: first === 2 ? at + later : at, voiceAfter: 0 };
}

// The lines of the commentator once he has let the public react first. A line already being said still stops at the blow.
export function giveWay(cues, { voiceAfter }, play) {
  if (!voiceAfter) return cues;
  const blow = (play.touch ?? play.jack) + ring,
    i = cues.findIndex((cue) => cue.strong && cue.at >= blow - 0.01);
  if (i < 0) return cues;
  const at = cues[i].at + voiceAfter;
  return cues.map((cue, k) => (k === i ? { ...cue, at, ...(cue.hush != null && { hush: cue.hush + voiceAfter }) } : k > i ? { ...cue, at: Math.max(cue.at, at) } : cue));
}
