import { moodFor } from "./calls.mjs";
import { isLive, points, ranking } from "./game.mjs";
import { isLaidOut } from "./solo.mjs";
import { decisive, stakes } from "./stakes.mjs";

// What the public says out loud, on top of the applause of lib/sound.mjs. Nothing here changes the game.
// Each voice is a file of public/sons/public, `<kind>-<n>.mp3`. A new take only needs its number here.
export const voices = {
  allez: 8, // one person, « Alleeeez ! », long and drawn out
  soutien: 8, // one person to the team that is behind: « C'est pas fini ! »
  joli: 8, // one person, after a beau coup
  dommage: 6, // one person, after a miss of the team they are behind
  chut: 3, // before the boule that can end the game
  "foule-allez": 4, // many people together
  "foule-oh": 4, // a gasp, no words
  "foule-joli": 3,
  chant: 3, // supporters of a hall, invented for the game
};
// The public of each map. `talk`: how readily it speaks up. `many`: there are enough people for a crowd to
// shout as one. `sings`: supporters who know the songs. `far`, from 0 to 1: how far away the voices are.
const casts = {
  port: { talk: 0.8, many: true, far: 0.5 },
  nuit: { talk: 0.8, many: true, far: 0.5 },
  masters: { talk: 1, many: true, sings: true, far: 0.8 },
  candou: { talk: 0.6, far: 0.3 },
  vague: { talk: 0.4, far: 0.2 },
  finale: { talk: 0.6, far: 0.2 },
};
export const castOf = (map) => casts[map] ?? casts.port;

// The team the public is behind: the one losing by two points or more. Null when the score is close.
export function underdog({ score }) {
  const gap = score[0] - score[1];
  return Math.abs(gap) < 2 ? null : gap > 0 ? 1 : 0;
}
// How much the public is with a team: 1 at a close score, more for the one behind, less for the one ahead.
export const favour = (g, team) => {
  const behind = underdog(g);
  return behind === null ? 1 : behind === team ? 1.6 : 0.4;
};

export function createPublic(random = Math.random) {
  const heard = {};
  let spoke = -Infinity; // number of the throw before which someone last encouraged
  // Every take of a kind is heard once before one comes back, and never twice in a row.
  function pick(kind) {
    const all = Array.from({ length: voices[kind] }, (_, i) => `${kind}-${i + 1}`),
      past = (heard[kind] ??= []);
    if (past.length >= all.length) past.splice(0, past.length - 1);
    const left = all.filter((id) => !past.includes(id)),
      id = left[Math.floor(random() * left.length)];
    past.push(id);
    return id;
  }
  const cue = (g, kind, at, gain) => {
    const crowd = kind.startsWith("foule") || kind === "chant";
    return {
      id: pick(kind),
      at,
      gain,
      far: castOf(g.map).far,
      // One person sits somewhere, a crowd is all around.
      side: crowd ? 0 : 1.6 * random() - 0.8,
      // A gasp has no words to understand: it goes under the commentator. The rest waits for him, or is dropped.
      patience: kind === "foule-oh" ? null : 2.5,
    };
  };
  return {
    // Once the boules of a throw have stopped, or null.
    after(g) {
      const { last } = g;
      if (!last || last.k === 3) return null;
      const mood = moodFor(last.call, g.tir ? g.result?.points >= 3 : ranking(g)[0]?.id === last.id),
        { talk, many } = castOf(g.map),
        heat = stakes(g),
        team = last.actor % 2,
        love = g.tir || isLaidOut(g) ? 1 : favour(g, team),
        gain = 0.45 + 0.45 * heat;
      if (!mood || random() > talk * love * (mood === "clap" ? 0.6 * heat : 0.35 + 0.65 * heat)) return null;
      if (mood === "aie") {
        // Nobody is glad of a miss: a gasp for anyone, a kind word only for the team they are with.
        if (many && (love < 1 || random() < 0.6)) return cue(g, "foule-oh", 0, gain);
        return love < 1 ? null : cue(g, "dommage", 0.4, gain);
      }
      if (mood === "clap") return cue(g, love > 1 ? "allez" : "joli", 0.5, gain);
      return cue(g, many && heat > 0.4 && random() < 0.6 ? "foule-joli" : "joli", 0.3, gain);
    },
    // Before the throw of the player whose turn it is, or null. The boule that can end the game gets silence.
    before(g) {
      if (!isLive(g) || g.phase !== "play" || g.tir || isLaidOut(g)) return null;
      if (decisive(g)) return cue(g, "chut", 0.3, 0.6);
      const { talk, many, sings } = castOf(g.map),
        heat = stakes(g),
        team = g.turn % 2,
        love = favour(g, team),
        gain = 0.4 + 0.5 * heat,
        opening = !g.balls.some((b) => b.k !== 3);
      // Not at every turn, except when it gets hot.
      if (g.seq - spoke < (heat > 0.75 ? 1 : 2)) return null;
      if (sings && opening && heat > 0.35 && random() < 0.5) {
        spoke = g.seq;
        return cue(g, "chant", 0.6, gain);
      }
      // A team that already holds the point needs no help.
      const needs = points(g).team === team ? 0.5 : 1;
      if (random() > talk * love * needs * (0.12 + 0.5 * heat)) return null;
      spoke = g.seq;
      if (many && heat > 0.45 && random() < 0.5) return cue(g, "foule-allez", 0.6, gain);
      return cue(g, love > 1 && random() < 0.5 ? "soutien" : "allez", 0.6, gain);
    },
  };
}
