let ctx,
  master,
  enabled = true,
  buffer,
  ambience,
  noise;
// Real pétanque sounds, cut from field recordings (see docs/GAMEPLAY.md).
const files = {
  hit: ["choc-1", "choc-2", "choc-3", "choc-4"],
  ground: ["sol-1", "sol-2", "sol-3"],
  wood: ["bois"],
};
const takes = {};
function load() {
  for (const [what, names] of Object.entries(files)) {
    takes[what] = [];
    for (const name of names)
      fetch(`/sons/${name}.wav`)
        .then((r) => {
          if (!r.ok) throw new Error(r.status);
          return r.arrayBuffer();
        })
        .then((data) => ctx.decodeAudioData(data))
        .then((take) => takes[what].push(take))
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
  o.start(ctx.currentTime + when);
}
function note(hz, len = 0.14, amp = 0.13, when = 0, type = "sine", end = hz) {
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator(),
    g = ctx.createGain();
  o.type = type;
  o.frequency.value = hz;
  o.frequency.exponentialRampToValueAtTime(end, t + len);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(amp, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + len + 0.01);
}
function hiss(freq, d, a, t, q = 0.8) {
  const o = ctx.createBufferSource(),
    g = ctx.createGain(),
    f = ctx.createBiquadFilter();
  o.buffer = buffer;
  f.type = "bandpass";
  f.frequency.value = freq;
  f.Q.value = q;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(a, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(f).connect(g).connect(master);
  o.start(t, Math.random());
  o.stop(t + d);
}
function summer() {
  if (!enabled || !ctx || document.hidden || ctx.state !== "running") return;
  const t = ctx.currentTime;
  // Cicadas of different pitches, interrupted by little pauses.
  for (let n = 0; n < 3; n++)
    for (let i = 0; i < 18; i++)
      hiss(
        4520 + n * 335,
        0.095,
        0.0065 * (1 + Math.sin(i * 0.18)),
        t + n * 1.07 + i * 0.047,
        11,
      );
  if (Math.random() > 0.72) {
    note(1040, 0.42, 0.019, 0.1, "sine", 690);
    note(925, 0.33, 0.009, 0.56, "sine", 785);
  }
}
export function audioOn(enabledNow) {
  enabled = enabledNow;
  if (enabled && !ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.connect(ctx.destination);
      buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      load();
      noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const wind = ctx.createBiquadFilter();
      wind.type = "lowpass";
      wind.frequency.value = 490;
      const v = ctx.createGain();
      v.gain.value = 0.032;
      noise.connect(wind).connect(v).connect(master);
      noise.start();
      ambience = setInterval(summer, 4300);
      summer();
      document.addEventListener("visibilitychange", () => {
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
// `s` describes a contact: speed `v` in m/s and set `k` (see `kits`).
export function fx(what, s) {
  if (!ctx || !enabled) return;
  const force = s?.v ? Math.min(1, s.v / 7) : 0;
  switch (what) {
    case "hit":
      play("hit", force ** 0.7, { bright: 3500 + 16500 * force });
      break;
    case "ground":
      play("ground", (s.k === 3 ? 0.12 : 0.65) * force ** 0.7);
      break;
    case "jack":
      // The jack is a small piece of wood: a boule on wood, played higher.
      play("wood", 0.6 * force ** 0.5, { rate: 1.9 });
      break;
    case "hand":
      // The two boules a player knocks together before playing.
      play("hit", 0.16, { bright: 6000 });
      play("hit", 0.11, { bright: 5000, when: 0.35 });
      break;
    case "win":
    case "score":
      (what === "win"
        ? [392, 494, 587, 784, 880, 988, 1175, 1568]
        : [523, 659, 784]
      ).forEach((hz, i) => note(hz, 0.45, 0.155, i * 0.092, "triangle"));
      break;
    default:
      note(550, 0.065, 0.09, 0, "sine", 770);
      note(810, 0.09, 0.065, 0.038);
      break;
  }
}
