let ctx,
  master,
  enabled = true,
  buffer,
  ambience,
  noise;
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
export function fx(what, amp = 1) {
  if (!ctx || !enabled) return;
  switch (what) {
    case "hit":
      [990, 1680, 2395, 3704].forEach((n, i) =>
        note(n, 0.36 + i * 0.05, (0.29 * amp) / (i + 1)),
      );
      hiss(2450, 0.075, 0.36 * amp, ctx.currentTime);
      break;
    case "ground":
      hiss(850, 0.25, 0.3 * amp, ctx.currentTime);
      note(122, 0.14, 0.25 * amp, 0, "sine", 61);
      break;
    case "jack":
      note(570, 0.09, 0.19, 0, "triangle", 310);
      break;
    case "throw":
      hiss(1100, 0.29, 0.12, ctx.currentTime);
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
