import { bank, cuts } from "./contact-takes.mjs";
import { maps } from "./maps.mjs";

let ctx,
  master, // everything goes through it: volume, then a limiter
  space, // the echo of the place, shared by every sound close to the player
  enabled = true,
  bed, // the background of the map: `air`, never silent, and `life`, the passages between the points
  moment = "play", // what the players are doing: see `scene`
  ambient = true, // the player wants the background and the crowd
  outside, // the background and the crowd: 0 when the player has turned them off
  distance, // the echo of the voices of the public: it follows their volume, unlike `space`
  aside, // the background and the crowd go through it, and step back while the commentator speaks
  under, // the background goes through it, and steps back when a boule lands
  map = "port", // the last map on screen: its ground and its echo
  onMap = false; // the menus have no background
// Real pétanque sounds, cut from field recordings (see docs/GAMEPLAY.md).
const files = {
  hit: ["choc-1.wav", "choc-2.wav", "choc-3.wav", "choc-4.wav", "choc-5.wav"],
  carreau: ["carreau.wav"],
  wood: ["bois.wav"],
  board: ["planche-1.wav", "planche-2.wav", "planche-3.wav", "planche-4.wav"],
  // The gesture of whoever throws, up close: the polo and the arm that go by, then the breath.
  cloth: ["polo-1.wav", "polo-2.wav", "polo-3.wav"],
  breath: ["souffle-1.wav", "souffle-2.wav"],
};
// How a boule sounds on each ground: `lob` falls from high, `soft` lands low and rolls. `hit`, if there is
// one, is a boule against another there, with the ground that crunches under it: `files.hit` otherwise.
// `step`: a sole on that ground.
// A new ground needs its recordings here, and its name in lib/maps.mjs.
export const grounds = {
  gravier: {
    hit: ["gravier-choc-1.wav", "gravier-choc-2.wav", "gravier-choc-3.wav", "gravier-choc-4.wav"],
    lob: ["gravier-chute-1.wav", "gravier-chute-2.wav", "gravier-chute-3.wav", "gravier-chute-4.wav"],
    soft: ["gravier-pointage-1.wav", "gravier-pointage-2.wav", "gravier-pointage-3.wav"],
    step: ["gravier-pas-1.wav", "gravier-pas-2.wav", "gravier-pas-3.wav"],
  },
  stabilise: {
    hit: ["stabilise-choc-1.wav", "stabilise-choc-2.wav", "stabilise-choc-3.wav"],
    lob: ["stabilise-chute-1.wav", "stabilise-chute-2.wav", "stabilise-chute-3.wav", "stabilise-chute-4.wav"],
    soft: ["stabilise-pointage-1.wav", "stabilise-pointage-2.wav", "stabilise-pointage-3.wav"],
    step: ["stabilise-pas-1.wav", "stabilise-pas-2.wav", "stabilise-pas-3.wav"],
  },
  // The same ground under a roof: the blows ring in the hall.
  salle: {
    hit: ["salle-choc-1.wav", "salle-choc-2.wav", "salle-choc-3.wav", "salle-choc-4.wav"],
    lob: ["salle-portee-1.wav", "salle-portee-2.wav", "salle-portee-3.wav"],
    soft: ["stabilise-pointage-1.wav", "stabilise-pointage-2.wav", "stabilise-pointage-3.wav"],
    step: ["stabilise-pas-1.wav", "stabilise-pas-2.wav", "stabilise-pas-3.wav"],
  },
};
// The full stands of a big final.
const final = {
  air: { throw: 0.15, play: 0.22, pause: 0.26 },
  passages: "murmur",
  life: { throw: 0, play: 0, pause: 0.42, after: 0.2 },
  echo: 0.2,
};
// Background of each map. `loops`: a light bed that never stops, each take with the seconds before it
// starts over. Two takes of different lengths take minutes to meet again. `passages`: people
// around a game, one take after another. `air` and `life` are their volumes for each `scene`. The
// commentator and the boules come first, even between the points.
const places = {
  port: { ...final, loops: { far: 47, quay: 26 } },
  nuit: { ...final, loops: { far: 47, night: 26 } },
  candou: { loops: { park: 26, birds: 23 }, echo: 0.12, air: { throw: 0.12, play: 0.17, pause: 0.26 } },
  vague: { loops: { waste: 26, mower: 23 }, echo: 0.12, air: { throw: 0.1, play: 0.15, pause: 0.22 } },
  finale: { loops: { cicadas: 36, village: 26 }, echo: 0.12, air: { throw: 0.16, play: 0.22, pause: 0.32 } },
  // The murmur of a seated hall. Between two mènes, the music takes over: see `tunes`.
  masters: { loops: { hall: 26, seats: 23 }, echo: 0.3, air: { throw: 0.12, play: 0.2, pause: 0.16 } },
};
// Every loop is loaded with its map only.
const beds = {
  far: ["public-loin.mp3"],
  quay: ["quai-1.mp3"],
  night: ["port-nuit-1.mp3"],
  park: ["parc-1.mp3"],
  birds: ["parc-2.mp3"],
  waste: ["vague-1.mp3"],
  mower: ["vague-2.mp3"],
  cicadas: ["cigales.mp3"],
  village: ["village-1.mp3"],
  hall: ["salle-1.mp3"],
  seats: ["salle-2.mp3"],
};
// The hall only: a boule against its boards, and the short airs that go with its lights.
const indoors = {
  slam: ["planche-salle-1.mp3"],
  entrance: ["entree-1.mp3", "entree-2.mp3", "entree-3.mp3", "entree-4.mp3"],
  point: ["point-1.mp3", "point-2.mp3", "point-3.mp3", "point-4.mp3"],
  triumph: ["triomphe-1.mp3", "triomphe-2.mp3", "triomphe-3.mp3", "triomphe-4.mp3"],
  // What the lights do: the lamps that come on, the beams that sweep, the floor that starts to shine.
  lamps: ["projecteurs-1.mp3", "projecteurs-2.mp3", "projecteurs-3.mp3"],
  sweep: ["faisceaux-1.mp3", "faisceaux-3.mp3"],
  glow: ["sol-lumiere-1.mp3", "sol-lumiere-3.mp3"],
};
// Seconds before the great blow of every entrance: it falls when the lights come on.
const blow = 2.1;
// The music of the hall between two mènes, and before a mène that can end the game.
const tunes = {
  dance: ["glitch-arena", "arena-pixel-hop", "mediterranean-sun-groove", "mediterranean-sunsplash", "arena-bounce",
    "accordion-bounce", "la-boule-dore", "le-cochonnet-bounce", "grand-arena", "championship-elegance"],
  tense: ["match-point-silence", "the-final-point"],
};
// The music heard while the terrain loads, behind the players: see `welcome`.
const welcoming = "/sons/musique-accordion-bounce.mp3";
// Loaded for a final only.
const reactions = {
  murmur: ["fond-1.mp3", "fond-2.mp3", "fond-3.mp3", "fond-4.mp3",
    "fond-5.mp3", "fond-6.mp3", "fond-7.mp3", "fond-8.mp3"],
  clap: ["clap-1.mp3", "clap-2.mp3", "clap-3.mp3"],
  bravo: ["bravo-1.mp3", "bravo-2.mp3"],
};
// Everywhere else, a village contest: a handful of people clap, and a « Bravo ! » comes from the far end.
const villagers = {
  hands: ["mains-1.mp3", "mains-2.mp3", "mains-3.mp3"],
  yonder: ["public/joli-m2.mp3", "public/joli-m4.mp3", "public/joli-f2.mp3", "public/joli-f4.mp3"],
};
// The commentator, above the crowd. Each line is fetched when it is first said, then kept.
const voices = new Map();
let report = () => {}, // told what became of each line: see `onLine`
  talk = [], // lines scheduled or being said, in order
  turn; // the throw whose lines are still loading
// `tell(id, fate)` is called once for each line that was to be said: "said" to its end, "cut" on the way, or
// "dropped" before its first word. Nothing is told while the sound is off.
export const onLine = (tell) => (report = tell);
function settle(line, fate) {
  if (line.settled) return;
  line.settled = true;
  report(line.id, fate);
}
const drop = (ids) => ids.forEach((id) => report(id, "dropped"));
// A loop is recorded with some time to spare after `length`, so that it has no gap.
const loopStart = 0.2;
const overlap = 4; // seconds shared by two passages: each fades in, then out
const takes = {};
// Une clé par fichier de chute, sans dépendre de l'ordre des réponses HTTP.
const falls = {};
let contacts;
function unpack(buffer) {
  const pcm = buffer.getChannelData(0), rate = buffer.sampleRate;
  const result = {};
  for (const [id, { start, duration }] of Object.entries(cuts)) {
    const from = Math.round(start * rate), length = Math.round(duration * rate);
    if (from + length > pcm.length) throw new Error("Banque de contacts incomplète");
    const clip = ctx.createBuffer(1, length, rate);
    clip.getChannelData(0).set(pcm.subarray(from, from + length));
    result[id] = clip;
  }
  return result;
}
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
          if (name === bank) {
            contacts = unpack(take);
            return;
          }
          if (what.endsWith("-lob")) falls[name] = take;
          takes[what].push(take);
          background();
        })
        .catch((e) => {
          if (name === bank) delete takes[what]; // nouvel essai au prochain terrain
          console.warn("Bruit indisponible :", name, e);
        });
  }
}
// Plays one take at random. A soft contact is quieter and duller than a hard one.
function play(what, gain, { rate = 1, bright = 20000, when = 0, to = master } = {}) {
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
  o.connect(f).connect(g).connect(to);
  if (to === master) g.connect(space);
  o.start(ctx.currentTime + when);
}
// The show of the hall, music and short airs: under the commentator, and silent with the crowd.
let band, // the music being played: { what, volume, source }
  airs = [], // the short airs being played
  heardTunes = [];
function fade({ volume, source }, seconds) {
  volume.gain.cancelScheduledValues(ctx.currentTime);
  volume.gain.setTargetAtTime(0, ctx.currentTime, seconds / 3);
  source?.stop(ctx.currentTime + 1.5 * seconds);
}
// Someone plays: the show leaves the place at once.
function hush() {
  if (band) {
    clearTimeout(band.timer);
    fade(band, 0.6);
  }
  for (const air of airs) fade(air, 0.4);
  band = null;
  airs = [];
}
function air(what, gain, when = 0) {
  const list = takes[what];
  if (!list?.length) return;
  const source = ctx.createBufferSource(),
    volume = ctx.createGain(),
    mine = { source, volume };
  source.buffer = list[Math.floor(Math.random() * list.length)];
  volume.gain.value = gain;
  source.connect(volume).connect(aside);
  source.onended = () => (airs = airs.filter((other) => other !== mine));
  // Too late to start from the beginning: the blow still falls in time.
  source.start(ctx.currentTime + Math.max(0, when), Math.max(0, -when));
  airs.push(mine);
}
// Every tune is heard once before one comes back. A tune is fetched when it is needed, and not kept.
function music(what, after) {
  if (band?.what === what) return;
  const mine = (band = { what, volume: ctx.createGain() });
  mine.volume.gain.value = 0.34;
  mine.volume.connect(aside);
  async function next() {
    let left = tunes[what].filter((name) => !heardTunes.includes(name));
    if (!left.length) {
      left = tunes[what].filter((name) => name !== heardTunes.at(-1));
      heardTunes = heardTunes.filter((name) => !tunes[what].includes(name));
    }
    const name = left[Math.floor(Math.random() * left.length)];
    heardTunes.push(name);
    try {
      const answer = await fetch(`/sons/musique-${name}.mp3`);
      if (!answer.ok) throw new Error(answer.status);
      const take = await ctx.decodeAudioData(await answer.arrayBuffer());
      if (band !== mine) return;
      mine.source = ctx.createBufferSource();
      mine.source.buffer = take;
      mine.source.connect(mine.volume);
      mine.source.onended = () => band === mine && next();
      mine.source.start();
    } catch (e) {
      console.warn("Musique indisponible :", name, e);
    }
  }
  mine.timer = setTimeout(next, 1000 * after);
}
// While the terrain loads. Fetched from the menus, after everything else, so that it is there on time and never
// holds up the terrain. It loops, for a slow device.
let greeting, // the file, once asked for
  greeted; // the music being played: { volume, source }
const greet = () =>
  (greeting ??= fetch(welcoming, { priority: "low" })
    .then((r) => {
      if (!r.ok) throw new Error(r.status);
      return r.arrayBuffer();
    })
    .catch((e) => {
      greeting = null;
      console.warn("Musique indisponible :", welcoming, e);
    }));
// Starts it, and returns what ends it softly. `after`: seconds before it starts, none if it ends sooner.
export function welcome(after = 0) {
  if (!ctx || !enabled) return () => {};
  const mine = { volume: ctx.createGain() };
  let over = false;
  mine.volume.gain.value = 0.34;
  mine.volume.connect(aside);
  const timer = setTimeout(async () => {
    try {
      const data = await greet(),
        // Decoding empties the data: a copy, for the next game.
        take = data && (await ctx.decodeAudioData(data.slice(0)));
      if (!take || over) return;
      if (greeted) fade(greeted, 0.3);
      greeted = mine;
      mine.source = ctx.createBufferSource();
      mine.source.buffer = take;
      mine.source.loop = true;
      mine.source.connect(mine.volume);
      mine.source.start();
    } catch (e) {
      console.warn("Musique indisponible :", welcoming, e);
    }
  }, 1000 * after);
  return () => {
    if (over) return;
    over = true;
    clearTimeout(timer);
    if (greeted === mine) greeted = null;
    // The great blow of the hall falls two seconds later at the soonest.
    if (mine.source) fade(mine, 0.9);
  };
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
  if (!onMap) return;
  const place = places[map],
    { passages, loops } = place,
    list = takes[passages] ?? [];
  // Starts once its takes are there, two passages at least.
  if (bed || (passages && list.length < 2) || !Object.keys(loops).every((take) => takes[take]?.length)) return;
  const volume = () => {
    const node = ctx.createGain();
    node.gain.value = 0;
    node.connect(under);
    return node;
  };
  const mine = (bed = { air: volume(), life: volume(), sources: new Set() });
  const source = (take, to) => {
    const o = ctx.createBufferSource();
    o.buffer = take;
    o.connect(to);
    mine.sources.add(o);
    return o;
  };
  for (const [name, length] of Object.entries(loops)) {
    const o = source(takes[name][0], mine.air);
    o.loop = true;
    o.loopStart = loopStart;
    o.loopEnd = loopStart + length;
    o.start(0, loopStart + Math.random() * (length - 6));
  }
  // Every passage is heard once before one comes back, in a new order each time. One is always
  // planned ahead, over the end of the one before.
  let heard = [],
    end = ctx.currentTime;
  function next() {
    let left = list.filter((take) => !heard.includes(take));
    if (!left.length) {
      left = list.filter((take) => take !== heard.at(-1));
      heard = [];
    }
    const take = left[Math.floor(Math.random() * left.length)] ?? list[0],
      o = source(take, mine.life),
      at = Math.max(ctx.currentTime, end - overlap);
    heard.push(take);
    end = at + take.duration;
    o.onended = () => {
      mine.sources.delete(o);
      if (bed === mine) next();
    };
    o.start(at);
  }
  if (passages) {
    next();
    next();
  }
  scene(moment);
}
// Lowers `node` to `level` between two times. What was planned after `from` is dropped, so that
// two lines in a row keep it down.
function stepBack(node, from, to, level, back = 0.4) {
  node.gain.cancelScheduledValues(from);
  node.gain.setTargetAtTime(level, from, 0.06);
  node.gain.setTargetAtTime(1, to, back);
}
// "throw": a player measures out or the boule is on its way. The rules ask for silence: only a breath
// of the light bed is left. "play": a player looks and aims, over the light bed. "pause": between two
// mènes, people talk again. They also do for a few seconds when a boule has stopped.
// `tune`: the music of the hall for a pause, "dance" or "tense", and `after`, the seconds before it starts.
export function scene(next, tune, after = 0) {
  if (ctx) {
    if (next === "throw") hush();
    else if (!tune && band) {
      clearTimeout(band.timer);
      fade(band, 1.2);
      band = null;
    }
    if (tune && enabled && maps[map].indoor) {
      if (band && band.what !== tune) hush();
      music(tune, after);
    }
  }
  const landed = moment === "throw" && next === "play";
  moment = next;
  if (!bed) return;
  const now = ctx.currentTime,
    { air, life } = places[map],
    slow = next === "throw" ? 0.35 : 1.2;
  bed.air.gain.cancelScheduledValues(now);
  bed.air.gain.setTargetAtTime(air[next], now, slow);
  if (!life) return;
  bed.life.gain.cancelScheduledValues(now);
  bed.life.gain.setTargetAtTime(landed ? life.after : life[next], now, slow);
  if (landed) bed.life.gain.setTargetAtTime(life.play, now + 5, 1.5);
}
// Around a round of the tournament, others are played (Julian, 2026-12-28): now and then, a boule lands far away, and
// at times knocks another one. The same recordings, dull and hardly louder than the background they go through, so they
// step back with it. Never during a throw nor over a voice. `on`: whether there are others around this game.
const faraway = { least: 6000, most: 19000, gain: 0.09, bright: 1500 };
let neighbour = 0;
export function neighbours(on) {
  clearTimeout(neighbour);
  if (!on) return;
  neighbour = setTimeout(() => {
    neighbours(true);
    if (!ctx || !enabled || !ambient || document.hidden || moment === "throw" || talk.length || shouting) return;
    const { surface } = maps[map],
      side = ctx.createStereoPanner?.() ?? ctx.createGain(),
      // Not all of them are at the same place.
      near = 0.5 + 0.5 * Math.random(),
      more = { to: side, bright: faraway.bright * near };
    if (side.pan) side.pan.value = 1.6 * Math.random() - 0.8;
    side.connect(under);
    side.connect(distance);
    play(`${surface}-${Math.random() < 0.5 ? "lob" : "soft"}`, faraway.gain * near, more);
    if (Math.random() < 0.55) play(`${surface}-hit`, faraway.gain * near, { ...more, when: 0.05 + 0.5 * Math.random() });
    setTimeout(() => side.disconnect(), 6000);
  }, faraway.least + (faraway.most - faraway.least) * Math.random());
}
// Seconds of near silence before the first word. Every file has some, and each browser adds its own when
// it decodes an MP3: they are skipped, so that a line is heard at its moment.
function leadOf(clip) {
  const data = clip.getChannelData?.(0) ?? [],
    size = Math.round(clip.sampleRate * 0.005),
    level = [];
  for (let i = 0; i + size <= data.length; i += size) {
    let sum = 0;
    for (let k = i; k < i + size; k++) sum += data[k] ** 2;
    level.push(Math.sqrt(sum / size));
  }
  const top = level.reduce((a, b) => Math.max(a, b), 0),
    first = level.findIndex((v) => v > 0.05 * top);
  return Math.min(0.3, Math.max(0, first * 0.005 - 0.01));
}
// Seconds between a sound leaving the game and the ear: little on a computer, more on a phone, much
// more on wireless headphones. What is known in advance is played that much earlier. 0 if the browser
// does not say.
export const lag = () => Math.min(0.3, (ctx?.outputLatency && ctx.outputLatency + (ctx.baseLatency || 0)) || 0);
// Loads lines that may be needed at once.
export function prepare(ids) {
  if (ctx && enabled) ids.forEach(voice);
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
        .then((clip) => ({ id, clip, lead: leadOf(clip) }))
        .catch((e) => {
          console.warn("Commentaire indisponible :", id, e);
          voices.delete(id);
        }),
    );
  return voices.get(id);
}
const breath = 0.18; // seconds between two lines said in a row
const late = 0.25; // a line that is still loading that long after its moment is dropped
// How loud and how fast each mood is said, so that the voice does not stay flat.
const moods = {
  low: { gain: 0.85, rate: 0.99 }, // while the boule rolls
  calm: { gain: 1, rate: 1 }, // figures, memories, hints
  normal: { gain: 1.1, rate: 1.01 },
  high: { gain: 1.35, rate: 1.035 }, // a carreau, a win
};
// Says the cues of a throw, each at its second: { ids, at, patience, strong, hush, mood }. The lines of a
// cue follow each other: a name then a joke, or a joke then the score. A cue waits for the end of the
// line being said, `patience` seconds at most, then is dropped. A strong one cuts the line short,
// `hush` seconds before it starts: a blow is heard alone, then he speaks.
// `alongside`: added to what is planned, for an answer to the chat, instead of replacing it.
// `elapsed`: seconds since the boule left on screen, already spent working out the lines.
export async function speak(cues, alongside = false, elapsed = 0) {
  if (!alongside) cancelPendingLine();
  if (!cues?.length || !ctx || !enabled || document.hidden || ctx.state !== "running") return;
  const mine = (turn = (alongside && turn) || {}),
    asked = ctx.currentTime - elapsed - lag(),
    loading = cues.map(({ ids }) => Promise.all(ids.map(voice)));
  for (const [i, cue] of cues.entries()) {
    // A slow line must not hold up the next one, which may be about an impact.
    let timer;
    const wait = asked + cue.at + late + (cue.patience ?? 0) - ctx.currentTime,
      timeout = new Promise((done) => (timer = setTimeout(done, Math.max(0, wait * 1000), []))),
      clips = (await Promise.race([loading[i], timeout])).filter(Boolean);
    clearTimeout(timer);
    // A new throw, mute or hidden tab cancels even a request still being decoded.
    if (turn !== mine) return drop(cues.slice(i).flatMap(({ ids }) => ids));
    const said = ctx.state === "running" && clips.length > 0 && say(cue, clips, asked + cue.at);
    drop(cue.ids.filter((id) => !said || !clips.some((clip) => clip.id === id)));
  }
}
// Whether the cue found its place.
function say({ patience = 0, strong, hush = 0, mood = "normal" }, clips, wanted) {
  const now = ctx.currentTime,
    { gain, rate } = moods[mood],
    // Never exactly the same twice.
    speed = rate * (0.985 + 0.03 * Math.random());
  if (now - wanted > late + patience) return false;
  let start = Math.max(wanted, now);
  const busy = talk.at(-1)?.end ?? -Infinity;
  if (strong) {
    const from = Math.max(now, start - hush);
    if (busy > from) hushLines(from);
  } else if (busy > start) {
    start = busy + breath;
    if (start - wanted > patience) return false;
  }
  const volume = ctx.createGain();
  volume.gain.value = gain;
  volume.connect(master);
  for (const { id, clip, lead } of clips) {
    const source = ctx.createBufferSource(),
      line = { id, source, volume, start, end: start + (clip.duration - lead) / speed };
    source.buffer = clip;
    source.playbackRate.value = speed;
    source.connect(volume);
    source.start(start, lead);
    source.onended = () => {
      settle(line, "said");
      talk = talk.filter((other) => other !== line);
    };
    talk.push(line);
    stepBack(aside, Math.max(now, start - 0.15), line.end + breath + 0.1, 0.35);
    start = line.end + breath;
  }
  return true;
}
// Fades out what is being said at that time, and drops what should have followed.
function hushLines(at) {
  for (const line of talk) {
    const { source, volume, start, end } = line;
    if (end > at) settle(line, start < at ? "cut" : "dropped");
    if (start < at) volume.gain.setTargetAtTime(0, at, 0.03);
    source.stop(start < at ? at + 0.15 : undefined);
  }
  stepBack(aside, at, at + 0.3, 0.35);
  talk = [];
}
// A line that has started may finish during the next throw. What was still to come belongs to the
// past one: the score, a joke, or a line still loading.
export function cancelPendingLine() {
  turn = null;
  const now = ctx?.currentTime;
  talk = talk.filter((line) => {
    const { source, start } = line;
    if (start <= now) return true;
    settle(line, "dropped");
    source.stop();
    return false;
  });
  // The crowd no longer steps back for a line that will not be said.
  if (aside) stepBack(aside, now, (talk.at(-1)?.end ?? now) + breath, talk.length ? 0.35 : 1);
}
export function quiet() {
  turn = null;
  if (talk.length) hushLines(ctx.currentTime);
}
// The map on screen sets the background, the ground and the echo. null: back to the menus, in silence.
export function setPlace(next) {
  if (next !== map) hush();
  if (next !== map && bed) {
    const { air, life, sources } = bed;
    bed = null; // Before the stop, which would otherwise call the next passage.
    for (const node of [air, life]) node.disconnect();
    for (const o of sources) o.stop();
  }
  onMap = !!next;
  if (!onMap) return;
  map = next;
  hushPublic();
  if (!ctx) return;
  space.gain.value = places[map].echo;
  const { surface, televised, indoor } = maps[map];
  load({ contacts: [bank] });
  load(Object.fromEntries(Object.entries(grounds[surface]).map(([kind, names]) => [`${surface}-${kind}`, names])));
  load({ ...(televised ? reactions : villagers), ...(indoor && indoors) });
  load(Object.fromEntries(Object.keys(places[map].loops).map((take) => [take, beds[take]])));
  background();
}
// The player's choice for the background and the crowd. The boules and the commentator are not in it.
export function ambience(on) {
  ambient = on;
  outside?.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, 0.1);
}
export function audioOn(enabledNow) {
  enabled = enabledNow;
  if (!enabled) {
    quiet();
    hushPublic();
  }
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
      aside = ctx.createGain();
      outside = ctx.createGain();
      outside.gain.value = ambient ? 1 : 0;
      aside.connect(outside).connect(master);
      under = ctx.createGain();
      under.connect(aside);
      space = ctx.createGain();
      space.connect(echo()).connect(master);
      distance = ctx.createGain();
      distance.connect(echo()).connect(aside);
      load(files);
      if (onMap) setPlace(map);
      greet();
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
          quiet();
          hushPublic();
        }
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
// The public claps. `heat`, from 0 to 1, is what is at stake: see lib/stakes.mjs. A missed
// throw is met with silence. The harder they clap, the longer and the more there are. A full hall never claps
// lightly: `hall` is what it adds. A laugh is a little softer (`laugh`, lib/public.mjs).
// Outside the finals, a handful of people, at the same volumes, and at times a « Bravo ! » from far away.
function applaud(mood, heat = 0) {
  const hall = maps[map].indoor ? 0.2 : 0;
  const crowd = (what, gain, more) => play(what, gain, { to: aside, ...more });
  if (!maps[map].televised) {
    const won = mood === "win";
    if (won) crowd("hands", 0.5);
    else if (mood === "ole") crowd("hands", 0.08 + 0.42 * heat);
    else if (mood === "score") crowd("hands", 0.06 + 0.5 * heat);
    else if (mood === "clap" && heat > 0.2) crowd("hands", 0.45 * heat);
    if (won || (mood === "ole" && Math.random() < 0.5))
      crowd("yonder", won ? 0.3 : 0.1 + 0.2 * heat, { bright: 2200, when: 0.8 + Math.random() });
    return;
  }
  if (mood === "win") {
    crowd("bravo", 0.85);
    crowd("clap", 0.6, { when: 0.5 });
    crowd("bravo", 0.7, { when: 4 });
    return;
  }
  if (mood === "ole") {
    // Even at 0-0, a few people clap a beau coup.
    crowd("clap", 0.08 + hall + 0.42 * heat);
    if (heat > 0.4) crowd("bravo", 0.75 * heat, { when: 0.2 });
    if (heat > 0.75) crowd("bravo", 0.55 * heat, { when: 2.5 });
  } else if (mood === "score") crowd("clap", 0.06 + hall + 0.5 * heat);
  else if (mood === "clap" && (hall || heat > 0.2)) crowd("clap", hall + 0.45 * heat);
}
// Someone in the public speaks up: a cue of lib/public.mjs. It goes through the same volume as the crowd, so
// it steps back while the commentator speaks. With words, it waits for the end of his line, `patience`
// seconds at most, then is dropped. One voice at a time. `then`: the cue that follows it, a laugh. Tells
// whether everything was heard to the end, once it is over.
const shouts = new Map();
const takeOf = (id) => {
  if (!shouts.has(id))
    shouts.set(
      id,
      fetch(`/sons/public/${id}.mp3`)
        .then((r) => {
          if (!r.ok) throw new Error(r.status);
          return r.arrayBuffer();
        })
        .then((data) => ctx.decodeAudioData(data))
        .catch((e) => {
          console.warn("Voix du public indisponible :", id, e);
          shouts.delete(id);
        }),
    );
  return shouts.get(id);
};
let shouting = null; // { source, volume, end }, or the cue still waited for
export async function shout({ id, at = 0, gain = 0.6, side = 0, far = 0, echo: reflected = 0, patience = null, then }) {
  if (!ctx || !enabled || !ambient || document.hidden || ctx.state !== "running") return false;
  hushPublic();
  const mine = (shouting = {}),
    wanted = ctx.currentTime + at;
  if (then) takeOf(then.id);
  const clip = await takeOf(id);
  // Someone has started to throw, or something else is said.
  if (shouting !== mine) return false;
  shouting = null;
  const now = ctx.currentTime,
    free = patience === null ? 0 : (talk.at(-1)?.end ?? 0) + 0.15,
    start = Math.max(now, wanted, free);
  if (!clip || ctx.state !== "running" || start - wanted > (patience ?? 0) + 0.6) return false;
  const source = ctx.createBufferSource(),
    air = ctx.createBiquadFilter(),
    volume = ctx.createGain(),
    // Some browsers cannot place a sound on one side.
    place = ctx.createStereoPanner?.();
  source.buffer = clip;
  source.playbackRate.value = 0.97 + 0.06 * Math.random();
  // Far away, a voice loses its sharpness.
  air.type = "lowpass";
  air.frequency.value = 12000 - 7000 * far;
  volume.gain.value = gain;
  source.connect(air).connect(volume);
  let out = volume;
  if (place) {
    place.pan.value = side;
    out = volume.connect(place);
  }
  out.connect(aside);
  const echoed = ctx.createGain();
  echoed.gain.value = reflected;
  out.connect(echoed).connect(distance);
  source.start(start);
  const one = (shouting = { source, volume });
  await new Promise((done) => (source.onended = done));
  if (shouting !== one) return false;
  shouting = null;
  return then ? shout(then) : true;
}
// Silence for a throw: the voice in progress fades out, one still to come is dropped.
export function hushPublic() {
  const { source, volume } = shouting ?? {};
  shouting = null;
  if (!source) return;
  const now = ctx.currentTime;
  volume.gain.setTargetAtTime(0, now, 0.12);
  source.stop(now + 0.6);
}
// Le gain et la hauteur des prises du lancer dépendent déjà de son déroulement.
// Sans la banque ou sans la chute demandée, on garde le son de secours de la surface.
function playContact(layers, at) {
  if (!contacts) return false;
  const buffers = layers.map(({ id }) =>
    id.startsWith("lob") ? falls[grounds[maps[map].surface].lob[Number(id.slice(3))]] : contacts[id],
  );
  if (buffers.some((b) => !b)) return false;
  layers.forEach(({ gain, rate, delay, pan, hz }, i) => {
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), level = ctx.createGain();
    source.buffer = buffers[i];
    source.playbackRate.value = rate;
    filter.type = "lowpass";
    filter.frequency.value = hz;
    level.gain.value = gain;
    source.connect(filter).connect(level);
    const out = ctx.createStereoPanner ? level.connect(ctx.createStereoPanner()) : level;
    if (out.pan) out.pan.value = pan;
    out.connect(master);
    out.connect(space);
    source.start(at + delay);
  });
  return true;
}
// `s` describes a contact: speed `v` in m/s, set `k` (see `kits`), `style` of the throw, and `call`
// when this very contact makes a beau coup. `when`: seconds from now, for a contact known in advance.
export function fx(what, s) {
  if (!ctx || !enabled) return;
  const force = s?.v ? Math.min(1, s.v / 7) : 0,
    when = s?.when ?? 0,
    at = ctx.currentTime + when;
  if (what === "hit" || what === "ground") stepBack(under, at, at + 0.6, 0.3);
  if (s?.layers && what !== "board" && playContact(s.layers, at)) {
    if (s.call === "carreau") stepBack(under, at, at + 0.7, 0.05, 0.5);
    return;
  }
  switch (what) {
    // Ces deux événements n'ont pas d'ancien équivalent. Ne pas jouer le clic des boutons.
    case "rock":
    case "roll":
      break;
    case "hit":
      if (s.call === "carreau") {
        play("carreau", 1, { when });
        // Everything else steps back, so that the crack rings alone.
        stepBack(under, at, at + 0.7, 0.05, 0.5);
      } else {
        const own = `${maps[map].surface}-hit`;
        play(takes[own]?.length ? own : "hit", 0.85 * force ** 0.7, { bright: 3500 + 16500 * force, when });
      }
      break;
    // The phone shakes with the picture: it has no delay to make up for.
    case "shake":
      navigator.vibrate?.([28, 40, 14]);
      break;
    // Two soft beats, like a heart: the boule in hand can end the game.
    case "pulse":
      navigator.vibrate?.([30, 120, 45]);
      break;
    case "ground": {
      const { surface } = maps[map];
      // The jack is light. Then come the bounces, and the boules a blow lifts, whatever the throw.
      if (s.k === 3) play(`${surface}-soft`, 0.3 * force ** 0.7, { rate: 1.45, when });
      else if (s.v < 4.5) play(`${surface}-soft`, 0.7 * force ** 0.7, { when });
      // Pointed low, a boule brushes the ground. Thrown high, or missing its shot, it drops dead.
      else if (s.style === 0 || s.style === 4) play(`${surface}-soft`, 0.8 * force ** 0.7, { when });
      else play(`${surface}-lob`, force ** 0.6, { when });
      break;
    }
    case "board": {
      // A boule that left the terrain meets the boards. In the hall, the blow rings.
      const gain = (s.k === 3 ? 0.35 : 0.9) * force ** 0.6;
      play(maps[map].indoor ? "slam" : "board", gain, { rate: s.k === 3 ? 1.6 : 1, bright: 3000 + 17000 * force, when });
      break;
    }
    // `when`: seconds before the lights come on.
    case "entrance":
      air("entrance", 0.55, when - blow);
      air("lamps", 0.4, when);
      break;
    case "triumph":
      air("triumph", 0.45);
      air("sweep", 0.3);
      break;
    // It comes back often: hardly more than a breath.
    case "glow":
      air("glow", 0.2);
      break;
    case "hush":
      hush();
      break;
    case "jack":
      // The jack is a small piece of wood: a boule on wood, played higher.
      play("wood", 0.6 * force ** 0.5, { rate: 1.9, when });
      break;
    case "hand":
      // The two boules a player knocks together before playing.
      play("hit", 0.16, { bright: 6000 });
      play("hit", 0.11, { bright: 5000, when: 0.35 });
      break;
    // The gesture of whoever throws (#67): `near`, from 0 to 1, is how close he looks. Hardly more than the background of a
    // throw, and always under the boules and the commentator. The polo is played slower: an arm that goes by takes its time.
    case "step":
      play(`${maps[map].surface}-step`, 0.16 * s.near, { bright: 7000, when });
      break;
    case "cloth":
      play("cloth", 0.21 * s.near, { rate: 0.75, bright: 5000, when });
      break;
    // Nobody blows hard at pétanque: it is guessed more than heard.
    case "breath":
      play("breath", 0.08 * s.near, { bright: 3800, when });
      break;
    // The draw: a flick, then the coin rings and settles. The steel of the boules, played much higher.
    case "coin":
      play("hit", 0.1, { rate: 3.4 });
      break;
    case "coindown":
      [[0.2, 2.9, 0], [0.12, 3.2, 0.13], [0.07, 3.5, 0.22]].forEach(([gain, rate, when]) => play("hit", gain, { rate, when }));
      break;
    case "crowd":
      applaud(s.mood, s.heat);
      break;
    case "win":
    case "score":
      // Without the crowd, a final has the same tunes as the other maps.
      if (maps[map].televised && ambient) {
        applaud(what, s?.heat);
        if (maps[map].indoor) {
          air(what === "win" ? "triumph" : "point", 0.45);
          air("sweep", 0.3);
        }
      }
      else if (what === "score") tune([[1, 0], [1.26, 0.13], [1.5, 0.26]], 0.4);
      else {
        tune([[1, 0], [1.26, 0.14], [1.5, 0.28], [1.26, 0.42], [1.5, 0.56], [2, 0.7]], 0.45);
        play("hit", 0.5, { when: 0.98 });
      }
      if (!maps[map].televised && ambient) applaud(what, s?.heat);
      break;
    // A child celebrates: a second, longer tune after the one of the win, on every terrain, crowd or not.
    case "party":
      tune([[1, 1.3], [1, 1.5], [1, 1.7], [1.33, 1.9], [1.68, 2.2], [1.33, 2.5], [1.68, 2.7], [2, 2.9], [2.67, 3.2]], 0.4);
      break;
    case "warn":
      // Little time left to play: three quick high notes, unlike any contact of the game.
      tune([[2, 0], [2, 0.14], [2.67, 0.28]], 0.5);
      break;
    case "tick":
      // The last seconds of a turn: a dry little knock, under the sounds of the game.
      play("wood", 0.22, { rate: 2.3, bright: 6000 });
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
