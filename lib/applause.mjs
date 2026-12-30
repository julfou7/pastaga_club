// The applause of the public: what is heard and who claps come from here, so that both start and end together.
// Described in docs/MISE-EN-SCENE.md.

// Seconds during which each recording is heard as a crowd that claps, before its own end dies out.
const heard = { clap: 4.4, hands: 4.4, bravo: 6 };

// `kind`: "ole" for a beau coup, "clap" for a boule that takes the point, "score" for the end of a mène, "win".
// `heat`, from 0 to 1, is what is at stake: see lib/stakes.mjs. The harder they clap, the longer and the more there are.
// `place`: the map. A full hall never claps lightly. Outside the finals, a handful of people.
// Returns null when nobody claps, or `sounds`, `long`, the seconds until the last hands stop, and `share`, how many of
// the public take part, from 0 to 1.
export function applauseFor(kind, heat = 0, { televised, indoor } = {}) {
  const hall = indoor ? 0.2 : 0,
    sounds = [],
    add = (what, gain, when = 0) => sounds.push({ what, gain, when });
  if (!televised) {
    if (kind === "win") add("hands", 0.5);
    else if (kind === "ole") add("hands", 0.08 + 0.42 * heat);
    else if (kind === "score") add("hands", 0.06 + 0.5 * heat);
    else if (kind === "clap" && heat > 0.2) add("hands", 0.45 * heat);
  } else if (kind === "win") {
    add("bravo", 0.85);
    add("clap", 0.6, 0.5);
    add("bravo", 0.7, 4);
  } else if (kind === "ole") {
    // Even at 0-0, a few people clap a beau coup.
    add("clap", 0.08 + hall + 0.42 * heat);
    if (heat > 0.4) add("bravo", 0.75 * heat, 0.2);
    if (heat > 0.75) add("bravo", 0.55 * heat, 2.5);
  } else if (kind === "score") add("clap", 0.06 + hall + 0.5 * heat);
  else if (kind === "clap" && (hall || heat > 0.2)) add("clap", hall + 0.45 * heat);
  if (!sounds.length) return null;
  // The regulars of a small terrain are too few for some to clap and others not: whoever has free hands does.
  const least = !televised ? 1 : indoor ? 0.85 : 0.45;
  return {
    sounds,
    long: Math.max(...sounds.map(({ what, when }) => when + heard[what])),
    share: kind === "win" ? 1 : least + (1 - least) * heat,
  };
}

const quiet = 2.8; // seconds of a reaction without a sound: a nod, a hand on the temple
const giveUp = 0.5; // seconds for the hands to stop when something else happens

// The mood of the public: what it is doing now, and what it was doing just before (`past`), so that nobody stops
// clapping for an instant between a beau coup and the end of the mène. Times in ms.
export function moodOf(kind, heat, place, now, before = null) {
  const plan = applauseFor(kind, heat, place),
    next = { kind, heat, start: now, long: plan?.long ?? quiet, share: plan?.share ?? null };
  if (before && !isOver(before, now)) {
    const age = (now - before.start) / 1000,
      joined = plan && before.share !== null;
    // Whoever still claps for the beau coup goes on to the end of the longer of the two, as the sound does.
    if (joined) next.long = Math.max(next.long, before.long - age);
    next.past = { ...before, past: null, long: joined ? Math.max(before.long, age + 1.5) : Math.min(before.long, age + giveUp) };
  }
  return next;
}
export const isOver = (mood, now) => now - mood.start > 1000 * mood.long;
// The same, as the gestures read it: ages in seconds.
export const ageOf = (mood, now) =>
  mood && { mood: mood.kind, heat: mood.heat, long: mood.long, share: mood.share, age: (now - mood.start) / 1000, past: ageOf(mood.past, now) };
