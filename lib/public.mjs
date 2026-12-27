import { moodFor } from "./calls.mjs";
import { slipOf } from "./commentary.mjs";
import { isLive, points, ranking } from "./game.mjs";
import { isLaidOut } from "./solo.mjs";
import { decisive, stakes } from "./stakes.mjs";

// What the public says out loud, on top of the applause of lib/sound.mjs. Nothing here changes the game.
// Each voice is a file of public/sons/public. What one person says is `<kind>-<who><n>.mp3`: `m` and `f` are a
// man and a woman of Marseille, `h` a man with no accent. The rest is `<kind>-<n>.mp3`. A new take only needs its
// number here. Without a take yet (0), nobody says it.
export const voices = {
  allez: { m: 14, f: 12, h: 2 }, // to someone: « Allez, mon petit ! »
  soutien: { m: 2, f: 4, h: 4 }, // to the team that is behind: « C'est pas fini, hein ! »
  dommage: { m: 6, f: 6, h: 2 }, // after a miss of the team they are behind
  joli: { m: 4, f: 4 }, // after a beau coup
  // Someone teases the player who has just missed: « Changez-le !!! ». Then takes it back after a beau coup.
  pique: { m: 7, f: 3, h: 5 },
  pardon: { m: 1, f: 1, h: 1 },
  chut: 4, // before the boule that can end the game
  "foule-oh": 4, // a gasp of many people, no words
  "foule-joli": 4, // the same, after a beau coup
  chant: 8, // supporters of a hall, invented for the game
  // Laughs, from one person to a whole hall. No words.
  "rire-seul": 4,
  "rire-petit": 4,
  "rire-moqueur": 4,
  "rire-tribune": 4,
  "rire-salle": 4,
};
// The same words from someone else: a public never says them twice.
const same = { "pique-h1": "pique-m1", "pique-h4": "pique-f1", "pique-h5": "pique-f3", "pardon-h1": "pardon-m1" };
// The public of each map. `talk`: how readily it speaks up. `many`: there are enough people for a crowd to
// shout as one. `sings`: supporters who know the songs. `far`, from 0 to 1: how far away the voices are, and their `echo`.
// `tease`: how readily it makes fun of a player, `most` times a game. `laugh`: who laughs then.
// `roar`: how loud its applause is at 0-0. `who`: the people who speak there.
const few = ["rire-petit", "rire-moqueur"],
  harbour = { talk: 0.8, many: true, far: 0.5, echo: 0.35, tease: 0.9, most: 4, laugh: ["rire-tribune"], who: "mf" };
const casts = {
  port: harbour,
  nuit: harbour,
  masters: { talk: 1, many: true, sings: true, far: 0.8, echo: 1.2, tease: 0.9, most: 4, laugh: ["rire-salle"], roar: 0.28, who: "mfh" },
  candou: { talk: 0.6, far: 0.3, echo: 0.2, tease: 0.5, most: 2, laugh: few, who: "fh" },
  vague: { talk: 0.4, far: 0.2, echo: 0.2, tease: 0.25, most: 1, laugh: ["rire-seul"], who: "fh" },
  finale: { talk: 0.6, far: 0.2, echo: 0.2, tease: 0.5, most: 2, laugh: few, who: "mfh" },
};
export const castOf = (map) => casts[map] ?? casts.port;

// How loud the applause for a beau coup is (`applaud`, lib/sound.mjs): light at 0-0, louder with what is at stake.
const applause = (g) => (castOf(g.map).roar ?? 0.08) + 0.42 * stakes(g);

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

// A miss that makes people laugh on its own.
const blunders = new Set(["dehors", "nari", "trou"]);
// What Dédé says that makes the public laugh: he teases someone, or goes on with a running joke.
const jokes = /^(gag|forme-bas|trou-encore|deux-ratees|meme-erreur|plage)-/;

export function createPublic(random = Math.random, takes = voices) {
  const heard = {};
  let spoke = -Infinity, // number of the throw before which someone last encouraged
    laughed = -Infinity; // the last throw that made the public laugh
  const misses = {}, // boules missed in a row by each player
    teased = new Map(); // the players someone made fun of, once a game: true once it has been taken back
  // Every take of a kind is heard once before one comes back, and never twice in a row.
  function pick(kind, who) {
    const count = takes[kind],
      all = (typeof count === "number" ? [["", count]] : Object.entries(count).filter(([one]) => who.includes(one)))
        .flatMap(([one, n]) => Array.from({ length: n }, (_, i) => `${kind}-${one}${i + 1}`)),
      past = (heard[kind] ??= []),
      wordsOf = (id) => same[id] ?? id;
    let left = all.filter((id) => !past.includes(wordsOf(id)));
    if (!left.length) {
      past.splice(0, all.length > 1 ? past.length - 1 : 1);
      left = all.filter((id) => !past.includes(wordsOf(id)));
    }
    const id = left[Math.floor(random() * left.length)];
    past.push(wordsOf(id));
    return id;
  }
  const cue = (g, kind, at, gain) => {
    if (!takes[kind]) return null;
    const crowd = /^(foule|chant|rire-tribune|rire-salle)/.test(kind);
    return {
      id: pick(kind, castOf(g.map).who),
      at,
      gain,
      far: castOf(g.map).far,
      echo: castOf(g.map).echo,
      // One person sits somewhere, a crowd is all around.
      side: crowd ? 0 : 1.6 * random() - 0.8,
      // A gasp has no words to understand: it goes under the commentator. The rest waits for him, or is dropped.
      patience: kind === "foule-oh" ? null : 2.5,
    };
  };
  // A little softer than the applause, on every map. A stand only bursts out laughing in the second half of a game: before, a few people do.
  const laugh = (g, at, who = castOf(g.map).laugh) => {
    const heat = stakes(g),
      gain = 0.8 * applause(g),
      known = (who.includes("rire-tribune") && heat < 0.4 ? few : who).filter((kind) => takes[kind]);
    if (!known.length) return null;
    laughed = g.last.id;
    // They laugh at what they have just heard: the laugh waits for the end of it.
    return { ...cue(g, known[Math.floor(random() * known.length)], at, gain), patience: 4 };
  };
  // Nobody laughs at a child, nor in the silence before the boule that can end the game.
  const laughs = (g) => !g.players.some((p) => p?.kid) && !(isLive(g) && decisive(g));
  // Someone makes fun of a player who misses twice in a row, or by a lot, and the others laugh. `answer`: what
  // the commentator may reply to.
  function tease(g) {
    const { last } = g,
      { actor } = last,
      { tease: dose, most } = castOf(g.map),
      missed = !!slipOf(g) || moodFor(last.call) === "aie",
      blunder = blunders.has(last.call);
    misses[actor] = missed ? (misses[actor] ?? 0) + 1 : 0;
    if (!laughs(g)) return null;
    if (!missed) {
      if (teased.get(actor) !== false || moodFor(last.call) !== "ole") return null;
      teased.set(actor, true);
      return { ...cue(g, "pardon", 0.6, 0.4 + 0.4 * stakes(g)), patience: 4, answer: "pardon" };
    }
    if (!blunder && misses[actor] < 2) return null;
    if (!teased.has(actor) && teased.size < most && random() < dose) {
      teased.set(actor, false);
      return { ...cue(g, "pique", 0.5, 0.4 + 0.4 * stakes(g)), patience: 4, then: laugh(g, 0.1), answer: "pique" };
    }
    // Nobody finds a new word: people only laugh, and not at every miss.
    return blunder && last.id - laughed > 3 && random() < dose / 2 ? laugh(g, 0.4) : null;
  }
  return {
    // Once the boules of a throw have stopped, or null. `said`: the lines the commentator has just said about it.
    after(g, said = []) {
      const { last } = g;
      if (!last || last.k === 3) return null;
      if (!g.tir && !isLaidOut(g)) {
        const joke = tease(g);
        if (joke) return joke;
        // A good word of the commentator makes the closest ones laugh.
        const funny = laughs(g) && said.some((id) => jokes.test(id));
        if (funny && last.id - laughed > 3 && random() < castOf(g.map).tease / 2) {
          const heard = laugh(g, 0.2, ["rire-seul", "rire-petit"]);
          if (heard) return heard;
        }
      }
      const mood = moodFor(last.call, g.tir ? g.result?.points >= 3 : ranking(g)[0]?.id === last.id),
        { talk, many } = castOf(g.map),
        heat = stakes(g),
        team = last.actor % 2,
        love = g.tir || isLaidOut(g) ? 1 : favour(g, team),
        gain = 0.45 + 0.45 * heat;
      if (!mood || random() > talk * love * (mood === "clap" ? 0.6 * heat : 0.35 + 0.65 * heat)) return null;
      if (mood === "aie") {
        // Nobody is glad of a miss: a gasp for anyone, a kind word only for the team they are with.
        if (many && takes["foule-oh"] && (love < 1 || random() < 0.6)) return cue(g, "foule-oh", 0, applause(g));
        return love < 1 ? null : cue(g, "dommage", 0.4, gain);
      }
      if (mood === "clap") return cue(g, love > 1 ? "allez" : "joli", 0.5, gain);
      return many && takes["foule-joli"] && heat > 0.4 && random() < 0.6
        ? cue(g, "foule-joli", 0.3, applause(g))
        : cue(g, "joli", 0.3, gain);
    },
    // Before the throw of the player whose turn it is, or null. The boule that can end the game gets silence.
    before(g) {
      if (!isLive(g) || g.phase !== "play" || g.tir || isLaidOut(g)) return null;
      if (decisive(g)) return cue(g, "chut", 0.3, 0.6);
      const { talk, sings } = castOf(g.map),
        heat = stakes(g),
        team = g.turn % 2,
        love = favour(g, team),
        gain = 0.4 + 0.5 * heat,
        opening = !g.balls.some((b) => b.k !== 3);
      // Not at every turn, except when it gets hot.
      if (g.seq - spoke < (heat > 0.75 ? 1 : 2)) return null;
      if (sings && takes.chant && opening && heat > 0.35 && random() < 0.5) {
        spoke = g.seq;
        return cue(g, "chant", 0.6, gain);
      }
      // A team that already holds the point needs no help.
      const needs = points(g).team === team ? 0.5 : 1;
      if (random() > talk * love * needs * (0.12 + 0.5 * heat)) return null;
      spoke = g.seq;
      return cue(g, love > 1 && random() < 0.5 ? "soutien" : "allez", 0.6, gain);
    },
  };
}
