import { screenTime, throwTime } from "./cameras.mjs";
import { stonesOf, heapsOf, zoneAt } from "./ground.mjs";
import { maps } from "./maps.mjs";
import { tuning } from "./physics.mjs";

const profiles = {
  // grain au contact, vitesse du grain, hauteur de la retombée, friction, niveau de la retombée
  port: ["quai", 0.34, 1.04, 1.0, 0.089, 0.95],
  nuit: ["quai", 0.25, 0.93, 0.97, 0.107, 0.95],
  candou: ["terre", 0.305, 0.77, 0.86, 0.064, 0.85],
  vague: ["quai", 0.42, 0.78, 0.92, 0.126, 1.1],
  finale: ["terre", 0.14, 1.23, 1.16, 0.057, 1.19],
  masters: ["concasse", 0.32, 0.84, 0.83, 0.073, 0.78],
};
const clip = (x, l = 0, h = 1) => Math.max(l, Math.min(x, h));
function seeded(state) {
  return () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296;
}

// On conserve le temps du moteur pour le ralenti. Le dosage et les intervalles sont ceux
// du lancer à l'écran. Seule la copie audio voit les cailloux et les frottements.
export function contactTrack(map, move, sim, index = ((move.soil?.seed ?? 0) + move.id) & 3) {
  if (!sim.sounds.length && !sim.rocks?.length) return [];
  const { soil, origin, aim } = move,
    surface = maps[map].surface;
  const hit = sim.sounds.find((s) => s.type === "hit");
  const impact = move.call === "carreau" ? hit?.t : null;
  const scale = Math.round(clip(sim.duration * 970, 1450, 4000)) / 1000 / sim.duration;
  const time = (t) => screenTime(t, impact) * scale;
  const stones = stonesOf(soil, origin, tuning.ground);
  const heaps = heapsOf(soil, origin, tuning.ground);
  const loose = (b) =>
    heaps.reduce((w, s) => Math.max(w, clip(0.5 + (s.r - Math.hypot(s.x - b.x, s.z - b.z)) / 0.115)), 0);
  const sounds = [...sim.sounds, ...(sim.rocks ?? [])]
    .sort((a, b) => a.t - b.t)
    .map((s) => ({
      ...s,
      style: aim.style,
      call: s === hit && move.call,
      when: time(s.t),
      gravel: stones.reduce(
        (n, r) => n + (Math.max(0, 1 - Math.hypot(r.x - s.x, r.z - s.z) / 0.31) * r.r) / 0.014,
        0,
      ),
      zone: zoneAt(soil, origin, tuning.ground, s.x, s.z),
      layers: [],
    }));
  const frames = sim.frames;
  // Un ralenti enregistré à 360 Hz retrouve la même sélection de prises qu'à 120 Hz.
  const stride = frames.length > sim.duration * 240 + 2 ? 3 : 1;
  const frame = (t) => frames[Math.min(frames.length - 1, Math.round(120 * throwTime(t / scale, impact)) * stride)];
  let run = 0;
  if (aim.style === 1 && sim.firstDrop) {
    for (let i = stride; i < frames.length; i += stride) {
      if (i / (120 * stride) < sim.firstDrop.t) continue;
      const b = frames[i].find((p) => p.id === move.id),
        p = frames[i - stride].find((p) => p.id === move.id);
      if (b && p && Math.max(b.y, p.y) < 0.039) run += Math.hypot(b.x - p.x, b.z - p.z);
    }
  }
  const a = { map, move, heaps, loose, frame, sounds, stones, duration: time(sim.duration), surface, run };
  const rand = seeded(3231 + index * 83647 + Math.round(aim.x * 1e5) + Math.round((aim.line || 0) * 1e6));
  const track = [...sounds];
  mixContacts(a, index, rand);
  rolling(a, index, rand, track, scale, impact);
  return track.filter((s) => s.type !== "roll" || s.layers.length).sort((a, b) => a.t - b.t);
}

function layersOf(s) {
  return (id, gain, rate, t, pan = 0, hz = 19000) => {
    s.layers.push({ id, gain, rate, delay: t - s.when, pan: clip(pan, -0.69, 0.69), hz });
  };
}

function mixContacts(a, index, rand) {
  const [grit, amount, pitch, drop, , weight] = profiles[a.map];
  const wobble = () => rand() * 2 - 1,
    hard = a.surface === "gravier";
  let last = -2,
    n = 0,
    h = 0,
    lastBounce = -2,
    lastWood = -2,
    lastRock = -2;
  const lob = a.move.aim.style === 1,
    slide = lob ? clip((a.run - 0.1) / 0.6) : 1;
  const quiet = lob ? 0.1 + 0.9 * slide : 1;

  for (let [j, s] of a.sounds.entries()) {
    if (s.type === "board") continue;
    const tap = layersOf(s);
    const { v, when: t, x, zone } = s,
      pan = x * 0.24;
    if (s.type === "rock") {
      const impact = clip(s.blow / 1.7),
        g = (0.15 + impact * 0.42) * (s.stopped ? 1.09 : 0.94);
      const sr = (1.34 - s.r * 17) * (0.96 + wobble() * 0.09);
      tap("pierre" + ((index + j) % 4), g, sr, t, pan, 4600 + 4700 * impact);
      tap(
        (hard ? "clair" : "sourd") + ((index + j + 1) % 4),
        g * (s.stopped ? 0.35 : 0.64),
        pitch * (s.stopped ? 1.41 : 1.04),
        t + 0.009,
        pan,
      );
      lastRock = t;
      continue;
    }
    const density =
      (zone === "grass" ? 0.36 : zone === "soft" ? 0.65 : zone === "hard" ? 1.18 : 1) *
      (1 + Math.min(s.gravel * 0.21, 0.65));
    if (s.type === "jack") {
      // Le pas physique peut produire deux contacts acier-bois à 2,8 ms d'écart.
      if (t - lastWood < 0.019) continue;
      const p = clip(v / 10);
      tap(
        "buis" + ((index + h++) % 4),
        0.84 * p ** 0.5,
        (1 + wobble() * 0.04) * (0.91 + 0.14 * p),
        t,
        pan,
        3900 + p * 11500,
      );
      lastWood = t;
      continue;
    }
    if (s.type === "ground" && s.k === 3) {
      const f = clip(v / 5.15),
        g = 0.44 * f ** 0.96 * weight;
      tap("petit" + ((index + n) % 4), g, 1.25 * (0.84 + drop * 0.16) + 0.09 * wobble(), t, pan, 4000 + 6500 * f);
      tap(
        (a.heaps.length && a.loose(s) < 0.5 ? "terre" : grit) + ((index + n + 1) % 4),
        g * amount * 0.83 * density,
        pitch * 1.52,
        t + 0.004,
        pan,
      );
      n++;
      continue;
    }
    if (s.type === "hit" && s.v < 1.1) {
      const f = clip(v / 1.1),
        side = Math.sin((s.angle * Math.PI) / 180);
      tap(
        "doux" + ((index + h++) % 4),
        (0.12 + 0.2 * Math.sqrt(f)) * (1 - side * 0.17),
        0.968 + side * 0.046 + wobble() * 0.024,
        t,
        pan,
        3350 + f * 2400,
      );
      last = t;
      continue;
    }
    if (s.type === "hit") {
      const i = (index + h++) % 4,
        side = Math.sin((s.angle * Math.PI) / 180),
        power = clip(v / 10.27, 0, 1.25);
      const flush = s.call === "carreau",
        bite = clip((side - 0.1) / 0.83);
      const gain = (flush ? 1.19 : 1.04) * power ** 0.68 * (1 - 0.27 * bite);
      const r =
        (a.map === "candou" ? 0.947 : a.map === "finale" ? 1.046 : a.map === "vague" ? 0.973 : 1) *
        (1 + 0.09 * (power - 1) + 0.071 * side + 0.017 * wobble()) *
        (a.move.k === 0 ? 0.97 : a.move.k === 1 ? 0.99 : 1);
      const cut = 2950 + 15400 * clip(power) ** 0.77;
      const body = a.map === "masters" ? "salle" : "franc";
      tap(body + i, gain * (1 - 0.54 * bite), r, t, pan, cut);
      if (bite > 0) tap("fin" + ((i + 2) % 4), gain * 0.68 * bite, r * 1.03, t + 0.0009, pan, cut);
      const scatter = amount * density * (1 + 0.94 * side) * gain * 1.86;
      tap(
        grit + ((index + j) % 4),
        scatter,
        pitch * (1 + 0.17 * side + 0.08 * wobble()),
        t + 0.003 + 0.004 * rand(),
        pan + 0.1 * wobble(),
      );
      if (a.map === "port" || s.gravel > 0.35 || a.map === "vague" || side > 0.38)
        tap(
          (hard ? "clair" : "sourd") + ((index + j + 1) % 4),
          scatter * 0.59,
          pitch * (0.82 + 0.23 * rand()),
          t + 0.028 + 0.049 * rand(),
          pan + 0.15 * wobble(),
        );
      last = t;
    } else if (s.type === "ground") {
      const f = Math.min(1, v / 7),
        skip = Math.hypot(s.vx, s.vz),
        slope = skip / (skip + v);
      const after = t - last,
        squash = after < 0.135 ? 0.37 : after < 0.25 ? 0.68 : 1;
      const shock = zone === "grass" ? 0.45 : zone === "soft" ? 0.68 : zone === "hard" ? 1.19 : 1;
      const v1 = clip((v - 0.72) / 5.7) ** 0.7,
        burst = (n + index) % 3;
      const gain =
        weight *
        shock *
        squash *
        v1 *
        (t - lastBounce < 0.095 ? 0.54 : 1) *
        (t - lastWood < 0.04 ? 0.52 : 1) *
        (t - lastRock < 0.05 ? 0.53 : 1);
      const r = drop * (1 + 0.16 * (slope - 0.47) + wobble() * 0.065);
      // Même chute de référence que B sur terre sèche. Le frottement varie indépendamment.
      if (a.map === "vague" && s.style === 0 && n === 0 && v >= 4.5 && index !== 1) {
        const [tune, level, lag, grain] = [
          [0.97, 0.86, 0.01, 0.95],
          null,
          [0.93, 0.81, 0.014, 0.96],
          [1.08, 0.88, 0.01, 0.99],
        ][index];
        tap("gravier1", gain * level, r * tune, t, pan, 4400 + f * 11300);
        tap("poussiere" + index, gain * amount * density * (1 + slope) * 0.92, r * grain, t + lag, pan);
      } else if (v >= 4.5 && (lob || (a.surface === "stabilise" && s.style !== 0 && s.style !== 4))) {
        const i = (index + n) % 4;
        const planted = lob && slide < 0.45;
        const pitchFall = (0.62 + 0.38 * drop) * (1 + wobble() * 0.045) * (planted ? 0.93 : 1);
        tap((planted ? "plante" : "chute") + i, gain * 0.93, pitchFall, t, pan, planted ? 4100 : 9800);
        tap(grit + ((i + 1) % 4), amount * density * gain * (1 + slope) * quiet, r * 0.94, t + 0.009, pan);
      } else if (v >= 4.5 && s.style !== 0 && s.style !== 4) {
        const count = a.surface === "salle" ? 3 : 4;
        tap("lob" + ((index + n) % count), 0.82 * gain, r, t, pan);
      } else {
        tap(
          (hard ? "gravier" : "stabilise") + burst,
          gain * (v >= 4.5 ? 0.92 : 0.78) * (lob ? 0.54 + 0.46 * slide : 1),
          r,
          t,
          pan,
          4400 + f * 11300,
        );
        if (v >= 2)
          tap(grit + ((index + n + 1) % 4), gain * amount * density * (1 + slope) * quiet, r * 0.92, t + 0.012, pan);
      }
      lastBounce = t;
      n++;
    }
  }
}
function rolling(a, index, rand, track, scale, impact) {
  const [, , pitch, , roll] = profiles[a.map],
    hard = a.surface === "gravier",
    wobble = () => rand() * 2 - 1;
  const quiet = a.move.aim.style === 1 ? 0.1 + 0.9 * clip((a.run - 0.1) / 0.6) : 1;
  // Frotter seulement sur les portions où la boule roule effectivement sur la piste.
  let k = 0;
  for (let t = a.sounds[0].when + 0.08; t < a.duration - 0.018; t += (hard ? 0.087 : 0.051) + rand() * 0.028) {
    const cue = { type: "roll", t: throwTime(t / scale, impact), when: t, layers: [] };
    const tap = layersOf(cue);
    track.push(cue);
    let next = a.frame(t + 0.018),
      pick,
      fast = 0.36;
    for (const p of a.frame(t)) {
      const q = next.find((q) => q.id === p.id);
      if (!q) continue;
      if (p.k === 3) {
        const vel = Math.hypot(q.x - p.x, q.z - p.z) / 0.018;
        if (!p.out && vel > 0.38 && Math.max(p.y, q.y) < 0.0175)
          tap(
            (hard ? "clair" : "sourd") + ((index + k++) % 4),
            0.027 * clip(vel / 3),
            pitch * (1.41 + wobble() * 0.19),
            t,
            p.x * 0.23,
          );
        continue;
      }
      if (p.y > 0.042 || q.y > 0.042 || p.out) continue;
      const speed = Math.hypot(q.x - p.x, q.z - p.z) / 0.018;
      if (speed > fast) {
        fast = speed;
        pick = p;
      }
    }
    if (!pick) continue;
    const speed = clip(fast / 6),
      d = a.stones.some((pt) => Math.hypot(pt.x - pick.x, pt.z - pick.z) < 0.108);
    const near = a.sounds.find(
      (s) => s.when >= t && s.when - t < 0.18 && (s.type === "hit" || s.type === "rock" || s.type === "board"),
    );
    if (near?.stopped && near.when - t < 0.13) continue;
    const g = roll * quiet * speed ** 0.76 * (0.73 + rand() * 0.48) * (d ? 1.67 : 1) * (near ? 0.47 : 1);
    if (a.heaps.length) {
      const mix = a.loose(pick),
        i = (index + k++) % 3;
      if (mix < 1)
        tap(
          "roulesourd" + i,
          g * 0.88 * Math.sqrt(1 - mix),
          (0.59 + speed * 0.37 + wobble() * 0.09) * pitch,
          t,
          pick.x * 0.24,
          2900 + speed * 3000,
        );
      if (mix > 0)
        tap(
          "rouleclair" + i,
          g * 2.32 * Math.sqrt(mix),
          (0.84 + speed * 0.4 + wobble() * 0.14) * pitch,
          t,
          pick.x * 0.24,
          10500,
        );
      continue;
    }
    tap(
      "roule" + (hard ? "clair" : "sourd") + ((index + k++) % 3),
      g,
      (0.54 + speed * 0.41 + wobble() * 0.08) * pitch,
      t,
      pick.x * 0.24,
      3800 + speed * 8600,
    );
  }
}
