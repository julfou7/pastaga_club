import { clamp } from "./physics.mjs";

// Portraits MakeHuman de visages.webp, du haut vers le bas. Teint et taille en
// mètres servent aussi pour les mains, le cou et les jambes en bermuda.
const cast = [
  ["#c89471", 1.74, "broad"], ["#d0a080", 1.64, "fitted"],
  ["#b68260", 1.78, "broad"], ["#cd987e", 1.82, "straight"],
  ["#704735", 1.86, "straight"], ["#deae91", 1.61, "fitted"],
  ["#b8856a", 1.77, "sailor"], ["#e6bca2", 1.69, "fitted"],
  ["#b57f59", 1.71, "straight"], ["#784834", 1.7, "fitted"],
  ["#c59579", 1.73, "straight"], ["#633d2c", 1.85, "straight"],
  ["#b3816d", 1.81, "straight"], ["#cd9777", 1.66, "fitted"],
  ["#d39e77", 1.68, "fitted"], ["#aa7357", 1.79, "straight"],
];
const tops = ["#ede6d9", "#325078", "#a14e38", "#6a8064", "#d0a044", "#6d96a6",
  "#354649", "#cfc1ac", "#985d6e", "#266660", "#935348", "#252c43", "#d6dadb"];
const bottoms = ["#415673", "#343842", "#a9a08c", "#635645", "#61768a", "#364453"];
const sandals = ["#385f78", "#6c4734", "#d1c9b0", "#414744"];
const pick = (arr, random) => arr[Math.floor(random() * arr.length)];

// Répartition stable, même après un redimensionnement ou une reconnexion.
// Les douze premiers sont visibles de près au Vieux-Port, et à La Ciotat.
const front = [6, 9, 0, 7, 5, 4, 13, 2, 10, 14, 11, 3];
const treats = { 0: "beer", 3: "water", 6: "sandwich", 7: "beer", 9: "sandwich" };

export function lineup(places) {
  let seed = 13480;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  const people = [];
  for (const [x, z, yaw, seat, row = 0] of places) {
    const near = people.length < front.length;
    if (!near && random() < 0.06) continue;
    const neighbors = people.filter((p) => Math.hypot(p.x - x, p.z - z) < 1.22);
    let id = front[people.length];
    if (!near) {
      const options = cast.map((_, i) => i).filter((i) => !neighbors.some((n) => n.id === i));
      id = pick(options, random);
    }
    const [skin, height, shape] = cast[id];
    const stocky = shape === "broad" || shape === "sailor";
    const shirt = shape === "sailor" ? "#fffaf0" :
      pick(tops.filter((color) => !neighbors.some((n) => color === n.shirt)), random);
    const chance = random();
    const item = near ? treats[people.length] : chance < .09 ? "beer" :
      chance < .18 ? "sandwich" : chance < .28 ? "water" : null;
    people.push({
      id, x, z, yaw, seat, row, skin, shape, shirt, item: item || null,
      pants: pick(bottoms, random), shorts: stocky || random() < .32,
      clogs: stocky ? pick(sandals, random) : null,
      size: (height / 1.77) * (.975 + random() * .05),
      width: (shape === "fitted" ? .92 : 1) * (.94 + random() * .12),
      phase: random() * Math.PI * 2, speed: .82 + random() * .41,
      delay: .07 + random() * .42, hand: random() < .36 ? -1 : 1,
      habit: Math.floor(random() * 4),
    });
  }
  return people;
}

const ease = (x) => {
  const v = clamp(x, 0, 1);
  return v * v * (3 - 2 * v);
};

// Les valeurs sont des poids de pose. Une réaction interrompt le geste en cours
// et s'efface progressivement, sans modifier la simulation de la partie.
// `share`: how many of them clap, from 0 to 1, for `long` seconds, or null for a reaction without applause. The sound
// follows the same values: see lib/applause.mjs. `past`: the reaction before this one, when it is not over.
export function gesture(p, { time, mood, heat = 1, age, long, share = null, past = null, calm, target, attention = 0 }, out) {
  const { phase, speed, delay, habit, hand } = p;
  const t = calm ? 0 : time * speed + phase;
  const a = age - delay;
  // Peu d'enjeu : seuls quelques-uns réagissent. En fin de partie serrée, tout le monde.
  const waveOf = (w) => {
    const since = w.age - delay, claps = w.share != null;
    if (!w.mood || phase / (Math.PI * 2) > (claps ? w.share : .12 + (w.heat ?? 1))) return 0;
    if (calm) return 1;
    // Les mains s'arrêtent les unes après les autres, les dernières avec le son.
    const left = claps ? w.long - w.age - habit * .2 : Math.min(2.26 - habit * .13 - since, (w.long ?? 9) - w.age);
    return ease(since / .31) * ease(left / .56);
  };
  const now = { mood, heat, age, long, share };
  const waves = past && !calm ? [now, past] : [now];
  const most = (kinds, of = waveOf) => Math.max(0, ...waves.map((w) => (kinds.includes(w.mood) ? of(w) : 0)));
  // Les bras levés, les verres et les hochements de tête ne durent qu'un moment. Les applaudissements, eux, continuent.
  const first = (w) => waveOf(w) * (calm ? 1 : ease((2.4 - w.age + delay) / .6));
  const reaction = most(["ole", "win", "aie", "clap", "score"]);
  const win = most(["ole", "win"]);
  const miss = most(["aie"]);
  const point = most(["clap", "score"], first);
  const idle = calm ? 0 : (1 - reaction);
  const focus = calm ? 0 : attention;
  const accent = calm ? 0 : Math.sin(a * 12 * speed);
  const pause = idle * ease((Math.cos(t * .49 + phase) - .81) / .16);
  const chat = idle * (1 - focus) * (1 - pause) * ease((Math.sin(t * .77) - .53) / .45);
  const drinks = p.item && p.item !== "sandwich";
  const lift = p.item ? pause : 0;
  // Un sur quatre lève les bras avant d'applaudir. Un verre se lève, il n'applaudit pas.
  const glad = most(["ole", "win"], first);
  const cheer = p.item || habit === 0 ? glad : 0;
  const clap = p.item ? 0 : Math.max(0, most(["ole", "win", "clap", "score"], (w) => (w.share != null ? waveOf(w) : 0)) - cheer);
  const look = Math.atan2(target.x - p.x, p.z - target.z) - p.yaw;
  const track = calm ? 0 : clamp(Math.atan2(Math.sin(look), Math.cos(look)), -.94, .94);
  out.turn = track * (1 - .75 * lift) + hand * (chat * .75 + miss * accent * .36);
  out.nod = focus * .087 + idle * .05 * Math.sin(2.6 * t) + point * .17 * accent + .32 * miss
    - (drinks ? .23 : -.13) * lift - .14 * cheer;
  const bend = p.seat ? [.24, .085, .16, .02][habit] : .014;
  out.lean = bend * (1 - .67 * win) + idle * .08 * Math.sin(.93 * t) + .16 * miss - .087 * win + focus * .106;
  out.roll = .045 * idle * Math.sin(1.46 * t) + hand * (chat * .075 - .06 * miss);
  out.breath = calm ? 0 : Math.sin(t * 2.67) * .007 + win * accent * .014;
  out.clap = clap;
  out.gap = .02 + (calm || !clap ? 0 : .092 * (1 - Math.cos(a * 19 * speed)) / 2);
  out.cheer = cheer;
  out.wave = calm || !cheer ? 0 : cheer * .058 * Math.sin(a * 9 * speed);
  out.sip = lift;
  out.toast = drinks ? glad * (.81 + .08 * accent) + point * .41 : 0;
  out.temple = miss * (habit === 2 ? 0 : habit === 1 ? .54 : 1) + (!p.item && habit === 2 ? pause : 0);
  out.talk = Math.min(1, chat * (.78 + .22 * Math.sin(6 * t))
    + (!p.item && habit !== 2 ? pause : 0));
  out.shift = idle * Math.sin(t * 1.57) * .029;
  return out;
}

// Secours sans WebGL. Même distribution et horloge que le terrain en 3D.
// On ne dessine que les premiers rangs sur ce terrain sans gradins.
export function createFlatCrowd(places, redraw) {
  const people = lineup(places).filter((p) => !p.row).sort((a, b) => b.z - a.z);
  const faces = new Image();
  faces.onload = redraw;
  faces.src = "/visages.webp";
  const s = {};
  return (ctx, project, origin, state) => {
    function stroke(color, width, ...points) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], -points[i + 1]);
      ctx.stroke();
    }
    for (const p of people) {
      const q = project(p.x - origin.x, 0, p.z - origin.z);
      if (q.scale <= 0 || q.x < -q.scale || q.x > ctx.canvas.width + q.scale) continue;
      gesture(p, state, s);
      ctx.save();
      ctx.translate(q.x, q.y);
      ctx.scale(q.scale * p.size, q.scale * p.size);
      ctx.lineCap = "round";
      const hip = p.seat ? .55 : .91;
      for (const sign of [-1, 1]) {
        stroke(p.pants, .15, sign * .09, hip, sign * .13, .11);
        stroke(p.clogs || "#423f39", .086, sign * .13, .07, sign * .18, .05);
      }
      ctx.translate(0, -hip - s.breath);
      ctx.rotate(-s.roll);
      stroke(p.shirt, p.clogs ? .4 : .32, 0, .1, 0, .34);
      for (const sign of [-1, 1]) {
        const holds = sign === p.hand && p.item;
        const x = sign * (holds ? .21 - .19 * s.sip : .228 - s.clap * (.21 - s.gap) - .11 * s.temple);
        const y = holds ? .22 + .39 * s.sip + .61 * s.toast :
          .08 + .36 * s.clap + .86 * s.cheer + .52 * s.temple + .26 * s.talk;
        stroke(p.skin, .081, sign * .17, .423, sign * .27, .19 + y * .38, x, y);
        stroke(p.shirt, .135, sign * .163, .421, sign * .217, .303 + y * .2);
        if (holds) {
          ctx.fillStyle = { beer: "#d69332", water: "#87bfd1", sandwich: "#d5a565" }[p.item];
          ctx.fillRect(x - .044, -y - .07, .088, .15);
        }
      }
      if (faces.naturalWidth) {
        const angle = p.yaw + s.turn;
        ctx.scale(angle < 0 ? 1 : -1, 1);
        ctx.drawImage(faces, Math.min(4, Math.round(Math.abs(angle) / .384)) * 64, p.id * 64,
          64, 64, -.21, -.88 + s.nod * .046, .42, .42);
      }
      ctx.restore();
    }
  };
}
