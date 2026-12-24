import { maps } from "./maps.mjs";

let ctx,
  master, // everything goes through it: volume, then a limiter
  space, // the echo of the place, shared by every sound close to the player
  enabled = true,
  bed, // the background of the map: its volume
  map = "port";
// Real pétanque sounds, cut from field recordings (see docs/GAMEPLAY.md).
const files = {
  hit: ["choc-1.wav", "choc-2.wav", "choc-3.wav", "choc-4.wav", "choc-5.wav"],
  carreau: ["carreau.wav"],
  wood: ["bois.wav"],
};
// How a boule sounds on each ground: `lob` falls from high, `soft` lands low and rolls.
// A new ground needs its recordings here, and its name in lib/maps.mjs.
export const grounds = {
  gravier: {
    lob: ["gravier-portee-1.wav", "gravier-portee-2.wav", "gravier-portee-3.wav"],
    soft: ["gravier-pointage-1.wav", "gravier-pointage-2.wav", "gravier-pointage-3.wav"],
  },
  stabilise: {
    lob: ["stabilise-portee-1.wav", "stabilise-portee-2.wav", "stabilise-portee-3.wav"],
    soft: ["stabilise-pointage-1.wav", "stabilise-pointage-2.wav", "stabilise-pointage-3.wav"],
  },
};
// Background of each map, the seconds before it loops, its volume at rest and while a player throws, and the share of echo.
const places = {
  port: { take: "cicadas", length: 36, rest: 0.44, hush: 0.3, echo: 0.1 },
  finale: { take: "murmur", length: 72, rest: 0.7, hush: 0.16, echo: 0.2 },
};
const cicadas = { cicadas: ["cigales.mp3"] };
// Loaded for a finale only.
const reactions = {
  murmur: ["petanque-fond.mp3"],
  ole: ["sud-ole.mp3"],
  bravo: ["sud-bravo.mp3"],
  aie: ["sud-aie.mp3"],
  clap: ["sud-clap.mp3"],
};
// The commentator, above the crowd. Each line is fetched when it is first said, then kept.
const voices = new Map();
let talk = [], // lines scheduled or being said, in order
  turn; // the throw whose lines are still loading
// The backgrounds are recorded with some time to spare after `length`, so that they loop without a gap.
const loopStart = 0.2;
const takes = {};
function load(files) {
  for (const [what, names] of Object.entries(files)) {
    if (takes[what]) continue;
    takes[what] = [];
    for (const name of names)
      fetch(`/sons/${name}`)
        .then((r) => {
          if (!r.ok) throw new Error(r.status);
          return r.arrayBuffer();
        })
        .then((data) => ctx.decodeAudioData(data))
        .then((take) => {
          takes[what].push(take);
          if (what === places[map].take) background();
        })
        .catch((e) => console.warn("Bruit indisponible :", name, e));
  }
}
// Plays one take at random. A soft contact is quieter and duller than a hard one.
function play(what, gain, { rate = 1, bright = 20000, when = 0 } = {}) {
  const list = takes[what];
  if (!list?.length) return;
  const o = ctx.createBufferSource(),
    f = ctx.createBiquadFilter(),
    g = ctx.createGain();
  o.buffer = list[Math.floor(Math.random() * list.length)];
  o.playbackRate.value = rate * (0.97 + 0.06 * Math.random());
  f.type = "lowpass";
  f.frequency.value = bright;
  g.gain.value = gain;
  o.connect(f).connect(g).connect(master);
  g.connect(space);
  o.start(ctx.currentTime + when);
}
// A little tune, knocked on wood. Each note is [rate, seconds].
const tune = (notes, gain) =>
  notes.forEach(([rate, when]) => play("wood", gain, { rate, when, bright: 6000 }));

// Open air: a few reflections that die out in a third of a second.
function echo() {
  const length = Math.round(ctx.sampleRate * 0.45),
    wave = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let side = 0; side < 2; side++) {
    const data = wave.getChannelData(side);
    let last = 0;
    for (let i = Math.round(ctx.sampleRate * 0.011); i < length; i++) {
      last += 0.35 * (Math.random() * 2 - 1 - last);
      data[i] = last * Math.exp((-i / ctx.sampleRate) * 13);
    }
  }
  const room = ctx.createConvolver();
  room.buffer = wave;
  return room;
}
function background() {
  const place = places[map],
    take = takes[place.take]?.[0];
  if (bed || !take) return;
  const o = ctx.createBufferSource();
  bed = ctx.createGain();
  bed.gain.value = 0;
  bed.source = o;
  o.buffer = take;
  o.loop = true;
  o.loopStart = loopStart;
  o.loopEnd = loopStart + place.length;
  o.connect(bed).connect(master);
  o.start(0, loopStart + Math.random() * (place.length - 6));
  hush(false);
}
// The rules ask for silence while a player throws: the background goes quiet, then starts again.
export function hush(on) {
  const { rest, hush } = places[map];
  bed?.gain.setTargetAtTime(on ? hush : rest, ctx.currentTime, on ? 0.25 : 0.9);
}
function voice(id) {
  if (!voices.has(id))
    voices.set(
      id,
      fetch(`/sons/voix/${id}.mp3`)
        .then((r) => {
          if (!r.ok) throw new Error(r.status);
          return r.arrayBuffer();
        })
        .then((data) => ctx.decodeAudioData(data))
        .catch((e) => {
          console.warn("Commentaire indisponible :", id, e);
          voices.delete(id);
        }),
    );
  return voices.get(id);
}
const breath = 0.18; // seconds between two lines said in a row
const late = 1; // a line that is still loading a second after its moment is dropped
// How loud and how fast each mood is said, so that the voice does not stay flat.
const moods = {
  low: { gain: 0.85, rate: 0.99 }, // while the boule rolls
  calm: { gain: 1, rate: 1 }, // figures, memories, hints
  normal: { gain: 1.1, rate: 1.01 },
  high: { gain: 1.35, rate: 1.035 }, // a carreau, a win
};
// Says the cues of a throw, each at its second: { ids, at, patience, strong, mood }. The lines of a
// cue follow each other: a name then a joke, or a joke then the score. A cue waits for the end of the
// line being said, `patience` seconds at most, then is dropped. A strong one cuts the line short.
// `alongside`: added to what is planned, for an answer to the chat, instead of replacing it.
export async function speak(cues, alongside = false) {
  if (!alongside) cancelPendingLine();
  if (!cues?.length || !ctx || !enabled || document.hidden || ctx.state !== "running") return;
  const mine = (turn = (alongside && turn) || {}),
    asked = ctx.currentTime,
    loading = cues.map(({ ids }) => Promise.all(ids.map(voice)));
  for (const [i, cue] of cues.entries()) {
    const clips = (await loading[i]).filter(Boolean);
    // A new throw, mute or hidden tab cancels even a request still being decoded.
    if (turn !== mine) return;
    if (clips.length && ctx.state === "running") say(cue, clips, asked + cue.at);
  }
}
function say({ patience = 0, strong, mood = "normal" }, clips, wanted) {
  const now = ctx.currentTime,
    { gain, rate } = moods[mood],
    // Never exactly the same twice.
    speed = rate * (0.985 + 0.03 * Math.random());
  if (now - wanted > late + patience) return;
  let start = Math.max(wanted, now);
  const busy = talk.at(-1)?.end ?? -Infinity;
  if (busy > start) {
    if (strong) hushLines(start);
    else {
      start = busy + breath;
      if (start - wanted > patience) return;
    }
  }
  const volume = ctx.createGain();
  volume.gain.value = gain;
  volume.connect(master);
  for (const clip of clips) {
    const source = ctx.createBufferSource(),
      line = { source, volume, start, end: start + clip.duration / speed };
    source.buffer = clip;
    source.playbackRate.value = speed;
    source.connect(volume);
    source.start(start);
    source.onended = () => (talk = talk.filter((other) => other !== line));
    talk.push(line);
    start = line.end + breath;
  }
}
// Fades out what is being said at that time, and drops what should have followed.
function hushLines(at) {
  for (const { source, volume, start } of talk) {
    if (start < at) volume.gain.setTargetAtTime(0, at, 0.03);
    source.stop(start < at ? at + 0.15 : undefined);
  }
  talk = [];
}
// A line that has started may finish during the next throw. What was still to come belongs to the
// past one: the score, a joke, or a line still loading.
export function cancelPendingLine() {
  turn = null;
  const now = ctx?.currentTime;
  talk = talk.filter(({ source, start }) => {
    if (start <= now) return true;
    source.stop();
    return false;
  });
}
export function quiet() {
  turn = null;
  if (talk.length) hushLines(ctx.currentTime);
}
// The map on screen sets the background, the ground and the echo.
export function setPlace(next) {
  if (next !== map && bed) {
    bed.source.stop();
    bed.disconnect();
    bed = null;
  }
  map = next;
  if (!ctx) return;
  space.gain.value = places[map].echo;
  const { surface } = maps[map];
  load({ [`${surface}-lob`]: grounds[surface].lob, [`${surface}-soft`]: grounds[surface].soft });
  load(map === "finale" ? reactions : cicadas);
  background();
}
export function audioOn(enabledNow) {
  enabled = enabledNow;
  if (!enabled) quiet();
  if (enabled && !ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      // Keeps a carreau and the crowd from distorting when they add up.
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -5;
      limiter.knee.value = 4;
      limiter.ratio.value = 12;
      limiter.attack.value = 0.002;
      limiter.release.value = 0.12;
      master.connect(limiter).connect(ctx.destination);
      space = ctx.createGain();
      space.connect(echo()).connect(master);
      load(files);
      setPlace(map);
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) quiet();
        if (ctx) master.gain.value = enabled && !document.hidden ? 0.75 : 0;
      });
    } catch {
      ctx = null;
      return;
    }
  }
  if (ctx) {
    if (enabled && ctx.state === "suspended") ctx.resume().catch(() => {});
    master.gain.value = enabled ? 0.75 : 0;
  }
}
// `s` describes a contact: speed `v` in m/s, set `k` (see `kits`), `style` of the throw, and `call`
// when this very contact makes a beau coup.
export function fx(what, s) {
  if (!ctx || !enabled) return;
  const force = s?.v ? Math.min(1, s.v / 7) : 0;
  switch (what) {
    case "hit":
      if (s.call === "carreau") {
        play("carreau", 1);
        // Everything else steps back, so that the crack rings alone.
        bed?.gain.cancelScheduledValues(ctx.currentTime);
        bed?.gain.setTargetAtTime(places[map].hush * 0.3, ctx.currentTime, 0.02);
        bed?.gain.setTargetAtTime(places[map].rest, ctx.currentTime + 0.7, 0.5);
        navigator.vibrate?.([28, 40, 14]);
      } else play("hit", 0.85 * force ** 0.7, { bright: 3500 + 16500 * force });
      break;
    case "ground": {
      const { surface } = maps[map];
      // The jack is light. Then come the bounces, and the boules a blow lifts, whatever the throw.
      if (s.k === 3) play(`${surface}-soft`, 0.3 * force ** 0.7, { rate: 1.45 });
      else if (s.v < 4.5) play(`${surface}-soft`, 0.7 * force ** 0.7);
      // Pointed low, a boule brushes the ground. Thrown high, or missing its shot, it drops dead.
      else if (s.style === 0) play(`${surface}-soft`, 0.8 * force ** 0.7);
      else play(`${surface}-lob`, force ** 0.6);
      break;
    }
    case "jack":
      // The jack is a small piece of wood: a boule on wood, played higher.
      play("wood", 0.6 * force ** 0.5, { rate: 1.9 });
      break;
    case "hand":
      // The two boules a player knocks together before playing.
      play("hit", 0.16, { bright: 6000 });
      play("hit", 0.11, { bright: 5000, when: 0.35 });
      break;
    case "crowd":
      if (s.mood === "ole") {
        play("ole", 0.75);
        play("bravo", 0.8, { when: 0.35 });
      } else if (s.mood) play(s.mood, 0.6);
      break;
    case "win":
    case "score":
      if (map === "finale") {
        if (what === "score") play("clap", 0.7);
        else {
          play("ole", 0.9);
          play("bravo", 1, { when: 0.3 });
          play("bravo", 0.8, { when: 3, rate: 0.94 });
        }
      } else if (what === "score") tune([[1, 0], [1.26, 0.13], [1.5, 0.26]], 0.4);
      else {
        tune([[1, 0], [1.26, 0.14], [1.5, 0.28], [1.26, 0.42], [1.5, 0.56], [2, 0.7]], 0.45);
        play("hit", 0.5, { when: 0.98 });
      }
      break;
    case "talk":
      // Another player reacted: a quick double knock, higher than the contacts of the game.
      tune([[1.5, 0], [2.25, 0.09]], 0.3);
      break;
    default:
      // Buttons: a light knock on wood.
      play("wood", 0.16, { rate: 1.7, bright: 4500 });
      break;
  }
}
