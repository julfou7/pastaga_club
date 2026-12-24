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
let talk; // Pending download, scheduled source or current line.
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
// Réagir à chaud sur une frappe spectaculaire, laisser le temps de juger un écart.
export function reactionDelay(id, result) {
  if (/^(carreau|place|balle-match|biberon)-/.test(id)) return 0.08;
  if (result) return 0.48;
  if (/^(serre|court|manque|trou)-/.test(id)) return 0.4;
  return 0.22;
}
const breath = 0.18; // seconds between two lines said in a row
// Says the lines one after the other: a name then a joke, or a joke then the score.
export async function speak(ids, result = false) {
  quiet();
  if (!ids?.length || !ctx || !enabled || document.hidden || ctx.state !== "running") return;
  const mine = (talk = {}),
    asked = performance.now(),
    when = ctx.currentTime + reactionDelay(ids.at(result ? 0 : -1), result),
    clips = (await Promise.all(ids.map(voice))).filter(Boolean);
  // A new throw, mute or hidden tab cancels even a request still being decoded.
  if (talk !== mine) return;
  if (!clips.length || performance.now() - asked > 1000 || ctx.state !== "running") {
    talk = null;
    return;
  }
  mine.volume = ctx.createGain();
  mine.volume.gain.value = 1.1;
  mine.volume.connect(master);
  mine.start = Math.max(when, ctx.currentTime);
  let start = mine.start;
  mine.lines = clips.map((clip) => {
    const source = ctx.createBufferSource(),
      line = { source, start };
    source.buffer = clip;
    source.connect(mine.volume);
    source.start(start);
    start += clip.duration + breath;
    return line;
  });
  finishWith(mine);
}
// The commentator is free again once the last line kept is over.
function finishWith(mine) {
  mine.lines.at(-1).source.onended = () => {
    if (talk === mine) talk = null;
  };
}
// Un ordi peut rejouer après 550 ms. Laisser finir une phrase audible sans
// retarder le lancer. Une prise encore en attente appartient déjà au coup passé.
export function cancelPendingLine() {
  if (!talk) return;
  if (!talk.lines || ctx.currentTime < talk.start) return quiet();
  // Le score ou la vanne qui devait suivre n'a plus lieu d'être.
  const now = ctx.currentTime,
    late = talk.lines.filter((line) => line.start > now);
  if (!late.length) return;
  late.at(-1).source.onended = null;
  talk.lines = talk.lines.filter((line) => line.start <= now);
  finishWith(talk);
  for (const { source } of late) source.stop();
}
export function quiet() {
  const current = talk;
  talk = null;
  if (!current?.lines) return;
  current.volume.gain.setTargetAtTime(0, ctx.currentTime, 0.015);
  for (const { source } of current.lines) source.stop(ctx.currentTime + 0.08);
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
