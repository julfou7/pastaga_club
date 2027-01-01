import { federation } from "./federation.mjs";
// The hall of the Pastaga Masters: a bright court in the middle of a dark arena, LED boards at the edge of the floor,
// a giant screen at each end, full stands. Positions are in metres on the court: x to the right, z from the first
// circle to the far line. Modelled in art/masters, with its light already computed. See docs/MISE-EN-SCENE.md.
import { isLaidOut } from "./solo.mjs";
import { boardNews, createReel } from "./boards.mjs";
import { fmtGap, isLive, jack, points, ranking, scoreShown, sideName } from "./game.mjs";
import { fromAbove, readable } from "./cameras.mjs";
import { preloadPeople } from "./gens.js";
import { files as folder, floorOf, grained, meshes, painting, preloaded, reflecting, sized, small } from "./scenery.js";
import { maps } from "./maps.mjs";
import { msPastaga } from "./ms-pastaga.mjs";
import { logo, yellow } from "./obtus.mjs";
import { drawEpique } from "./epique.mjs";
import { drawPastagTv, pastagTv } from "./brands.mjs";
import { beams, counted, curtain, dusk, floorNews, mix, percent, phones, plates, ramp, reading, team } from "./show.js";
import { cheerTime, headline, retake } from "./stakes.mjs";
import { fx } from "./sound.mjs";
import { beam } from "./tele.js";
import * as T from "three";

const PI = Math.PI;
// Same numbers as in art/masters/hall.py. The rows follow a rectangle with round corners, further out each time.
const middle = 7.5,
  half = { x: 5.9, z: 12 },
  // `short`: how many rows run across the two ends, under the screens.
  low = { first: 1.1, depth: 0.82, base: 0.6, rise: 0.42, rows: 10, short: 3 },
  high = { first: 11.2, depth: 0.85, base: 6.3, rise: 0.52, rows: 8, short: 8 },
  screens = { half: 5.75, z: middle + half.z + 3.8, low: 2.95, high: 6.1, bend: 0.5 },
  ribbon = { out: 10.36, low: 5.5, high: 6.1 },
  // The round screen that hangs above the court.
  ringed = { r: 2.1, low: 7.1, high: 8.15 },
  // The part of the gravel that the floor lights up, in metres in front of the circle, and its half width.
  roof = 10.2,
  lamps = [-4.8, 4.8].flatMap((x) => [-3, 0, 3, 6, 9, 12, 15, 18].map((z) => ({ x, z }))),
  pitch = 0.58,
  aisles = [-4, 4];

// Seats of the row at the distance `out`: where they are, and the way out of the hall (`nx`, `nz`).
export function rowOf(out, ends = true, shift = 0) {
  const list = [],
    put = (x, z, nx, nz) => list.push({ x, z: middle + z, nx, nz }),
    straight = (long, make) => {
      const n = Math.floor((2 * long - 0.5) / pitch);
      for (let i = 0; i <= n; i++) make((i - n / 2 + shift) * pitch);
    };
  for (const s of [-1, 1]) {
    straight(half.z - 0.3, (z) => aisles.some((a) => Math.abs(a - z) < 0.45) || put(s * (half.x + out), s * z, s, 0));
    if (ends) straight(half.x - 0.3, (x) => put(-s * x, s * (half.z + out), 0, s));
    for (const t of [-1, 1]) {
      const n = Math.floor((out * PI) / 2 / pitch);
      for (let i = 0; i < n; i++) {
        const turn = ((i + 0.5) / n) * (PI / 2),
          [nx, nz] = [s * Math.cos(turn), t * Math.sin(turn)];
        // One aisle in the middle of each corner, once there is room for it.
        if (out > 2.5 && Math.abs(turn - PI / 4) * out < 0.45) continue;
        put(s * half.x + out * nx, t * half.z + out * nz, nx, nz);
      }
    }
  }
  return list;
}
// The rows of both tiers, from the front: a seat and its height.
const rows = [low, high].flatMap((tier, up) =>
  Array.from({ length: tier.rows }, (_, k) =>
    rowOf(tier.first + k * tier.depth, k < tier.short, k % 2 ? 0.25 : -0.25).map((p) => ({ ...p, y: tier.base + k * tier.rise, row: k + 10 * up })),
  ),
);
// Whoever sits there looks at the court.
const facing = ({ nx, nz }) => Math.atan2(-nx, nz);

// The first rows are the people of lib/gens.js. Those behind are pictures of the same people: see `gallery`.
const near = 3,
  crew = [
    // The referees, on their high chairs, and those who film.
    { who: "gerard", pose: "assis1", x: -4.72, z: middle, yaw: PI / 2, high: 1.06, busy: true },
    { who: "sylvie", pose: "assis1", x: 4.72, z: middle, yaw: -PI / 2, high: 1.06, busy: true },
    { who: "theo", x: -4.12, z: middle + 11.15, yaw: 0.35 },
    { who: "ines", x: 4.12, z: middle - 11.15, yaw: PI + 0.35 },
  ],
  people = [...crew];
{
  let seed = 11;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32,
    pick = (list) => list[Math.floor(random() * list.length)],
    cast = ["theo", "patrick", "ines", "karim", "moussa", "leo", "bruno", "rene", "mei", "manon", "marcel", "nadia", "gerard", "sylvie", "lucien", "aminata"],
    tops = [null, "#f4efe2", "#1f6f78", "#8fc1d9", "#f2cf63", "#2f4a6b", "#7fae9c", "#d9d3c4", "#3a3f4a"],
    bottoms = [null, "#33475f", "#2a2f38", "#59626b", "#cbbf9f"];
  for (const seat of rows.slice(0, near).flat()) {
    if (seat.row && random() < 0.05) continue;
    // Forward on the bench, as the pictures behind: otherwise the shins go through the step.
    const ahead = seat.row ? 0.14 : 0;
    let one;
    for (let tries = 0; tries < 12; tries++) {
      one = { who: pick(cast), pose: "assis" + (1 + Math.floor(3 * random())), x: seat.x + ahead * Math.sin(facing(seat)), z: seat.z + ahead * Math.cos(facing(seat)), yaw: facing(seat) + 0.3 * (random() - 0.5), high: seat.y - 0.02, row: seat.row, busy: random() < 0.05, dye: [pick(tops), pick(bottoms)] };
      if (!people.some((p) => p.who === one.who && Math.hypot(p.x - one.x, p.z - one.z) < 1.8)) break;
    }
    people.push(one);
  }
}
const supporters = rows.slice(0, 3).flat().map((p) => [p.x, p.z, facing(p), p.y + 0.42, p.row]);

// The number changes with the files: phones keep them for a year (public/_headers).
const files = folder("/masters/", 2),
  // The crushed gravel of the court, a photographed ground (art/port/gravel.py): metres that one picture covers, and
  // the colour that changes nothing.
  gravel = { wide: 1.3, mean: [0.235, 0.224, 0.196] },
  shown = ["gradins", "decor", "grill", "public", "mains"];
export const preload = () =>
  Promise.all([preloaded(files, ["piste.webp", "gravillon.webp", "sol.webp", "reflet.webp", "salle.bin", ...shown.map(sized)]), preloadPeople("gens")]);

const court = { x: 2.7, near: -1.2, far: 16.2 },
  onCourt = (x, z) => [(x + court.x) / (2 * court.x), (z - court.near) / (court.far - court.near)],
  onFloor = (x, z) => [(x + 13) / 26, (z + 5.5) / 26];

// The teams, a little darker, so that white words stay sharp on them.
const dressed = ["#0d62bf", "#d8431a"];
const ink = { deep: "#03262d", teal: "#0a6570", cream: "#f6efd9", pastis: "#f4d23e" },
  title = (size) => `400 ${size}px "Lilita One", "Nunito Variable", sans-serif`;
// A text that never gets wider than `wide`.
function write(c, text, x, y, size, color, wide = Infinity) {
  c.font = title(size);
  const w = c.measureText(text).width;
  if (w > wide) c.font = title((size * wide) / w);
  c.fillStyle = color;
  c.fillText(text, x, y);
}
// The same, with the capitals centred on `y`. The middle of a font counts the accents and the tails: letters sit off it.
function centred(c, text, x, y, size, color, wide = Infinity) {
  c.font = title(size);
  const k = Math.min(1, wide / c.measureText(text).width);
  c.font = title(size * k);
  c.fillStyle = color;
  c.textBaseline = "alphabetic";
  c.fillText(text, x, y + c.measureText("H").actualBoundingBoxAscent / 2);
  c.textBaseline = "middle";
}
// The logo of OBTUS, `tall` high, around the point (x, y).
function drawObtus(c, x, y, tall, color = yellow) {
  const k = tall / logo.height;
  c.save();
  c.translate(x - (k * logo.width) / 2, y - tall / 2);
  c.scale(k, k);
  c.fillStyle = color;
  c.fill(new Path2D(logo.path), "evenodd");
  c.restore();
}
// The middle of a board, above the golden line at its foot. Everything it shows is centred there.
const middleOf = (h) => 0.4875 * h;
// One brand of the boards. They are invented: no link with a real one.
function ad(c, brand, x, h, wide) {
  const y = middleOf(h);
  if (brand === "obtus") drawObtus(c, x, y, 0.66 * h);
  else if (brand === "ms") {
    c.save();
    c.translate(x, y - 0.04 * h);
    c.scale((0.74 * h) / 122, (0.74 * h) / 122);
    msPastaga(c, "#ffffff");
    c.restore();
  }
  else if (brand === "epique") drawEpique(c, x, y, 0.4 * h);
  else if (brand === "pastagtv") {
    const k = (0.6 * h) / pastagTv.height;
    c.save();
    c.translate(x - (k * pastagTv.width) / 2, y - 0.3 * h);
    c.scale(k, k);
    drawPastagTv(c);
    c.restore();
  }
  else centred(c, brand, x, y, 0.5 * h, ink.cream, 0.84 * wide);
}
// Words side by side around `x`, each [text, colour, size], all smaller together when they are wider than `wide`.
function line(c, words, x, y, wide) {
  const space = 0.3 * Math.min(...words.map(([, , size]) => size)),
    measured = words.map(([text, , size]) => ((c.font = title(size)), c.measureText(text).width)),
    long = measured.reduce((sum, w) => sum + w, space * (words.length - 1)),
    k = Math.min(1, wide / long);
  let at = x - (k * long) / 2;
  c.textAlign = "left";
  words.forEach(([text, color, size], i) => {
    centred(c, text, at, y, size * k, color);
    at += k * (measured[i] + space);
  });
  c.textAlign = "center";
}
// The boards around the floor: the brands, or what they announce instead, light on dark so that the boules stay easy to
// see. `page`: { news, color } for a great moment, repeated all along, or a message of lib/boards.mjs between two brands.
function boards(c, w, h, page) {
  const { news, color } = page ?? {};
  c.textAlign = "center";
  c.textBaseline = "middle";
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, color ?? "#04303a");
  g.addColorStop(0.55, color ?? ink.deep);
  g.addColorStop(1, color ?? "#010f13");
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  // Each one as wide as it needs, in heights of the board, with the same gap between all.
  if (!page) {
    const ads = [["PASTAGA MASTERS", 2.6], ["obtus", 1.42], ["epique", 2.78], ["ms", 1.2], ["pastagtv", 3]],
      gap = (w - h * ads.reduce((sum, [, wide]) => sum + wide, 0)) / ads.length;
    ads.reduce((at, [brand, wide]) => (ad(c, brand, at + (wide * h) / 2, h, (wide * h) / 0.84), at + wide * h + gap), gap / 2);
  }
  else if (news) for (let i = 0; i < 4; i++) centred(c, news, (i + 0.5) * (w / 4), 0.5 * h, 0.5 * h, color ? "#ffffff" : ink.pastis, 0.21 * w);
  else {
    ad(c, "obtus", w / 8, h, w / 4);
    const emblem = Math.min(h * .84, w * .058);
    federation(c, (7*w)/8 - 1.4*emblem, h/2, emblem, true);
    const { kind, team: t, name } = page,
      words = {
        turn: () => (page.jack ? [[name, team[t], 0.74 * h], ["LANCE LE COCHONNET", ink.cream, 0.58 * h]] : [["À", ink.cream, 0.58 * h], [name, team[t], 0.74 * h], ["DE JOUER", ink.cream, 0.58 * h]]),
        score: () => [[page.names[0], team[0], 0.6 * h], [String(page.score[0]), "#ffffff", 0.86 * h], ["-", ink.cream, 0.6 * h], [String(page.score[1]), "#ffffff", 0.86 * h], [page.names[1], team[1], 0.6 * h]],
        figure: () => [[name, team[t], 0.6 * h], [page.label, ink.pastis, 0.5 * h], [page.big, "#ffffff", 0.72 * h]],
      }[kind]();
    line(c, words, w / 2, middleOf(h), 0.46 * w);
    // A mark in the colour of each side.
    c.fillStyle = team[kind === "score" ? 0 : t];
    c.fillRect(0.25 * w, middleOf(h) - 0.34 * h, 0.04 * h, 0.68 * h);
    c.fillStyle = team[kind === "score" ? 1 : t];
    c.fillRect(0.75 * w - 0.04 * h, middleOf(h) - 0.34 * h, 0.04 * h, 0.68 * h);
  }
  c.fillStyle = color ? "#ffffff" : "#c9a227";
  c.fillRect(0, h - Math.max(2, 0.025 * h), w, h);
  if (news) c.fillRect(0, 0, w, Math.max(2, 0.025 * h));
}
function band(c, w, h, news, color) {
  c.fillStyle = color ?? ink.deep;
  c.fillRect(0, 0, w, h);
  c.textAlign = "center";
  c.textBaseline = "middle";
  centred(c, news || "PASTAGA MASTERS", w / 2, 0.5 * h, 0.6 * h, color ? "#ffffff" : news ? ink.pastis : "#cfe0da");
}
// The whole screen for the shot that takes the point back, in the colour of the team.
function poster(c, w, h, { team: t, name, gap, words }) {
  c.fillStyle = dressed[t];
  c.fillRect(0, 0, w, h);
  // Slanted bands, quiet enough for the words to stay sharp.
  c.fillStyle = "rgba(255, 255, 255, 0.09)";
  for (let x = -h; x < w + h; x += 0.42 * h) {
    c.beginPath();
    c.moveTo(x, h);
    c.lineTo(x + 0.14 * h, h);
    c.lineTo(x + 0.74 * h, 0);
    c.lineTo(x + 0.6 * h, 0);
    c.fill();
  }
  c.textAlign = "center";
  c.textBaseline = "middle";
  write(c, name, w / 2, 0.17 * h, 0.17 * h, "#ffffff", 0.8 * w);
  write(c, words, w / 2, 0.52 * h, 0.44 * h, "#ffffff", 0.9 * w);
  write(c, `LE POINT À ${gap}`, w / 2, 0.86 * h, 0.14 * h, "#ffffff", 0.8 * w);
}
// The giant screens: the real score, the mène, and who holds the point, once the boules have stopped.
function board(c, w, h, { score, names, round, point, news, versus, cheer }) {
  if (cheer) return poster(c, w, h, cheer);
  const g = c.createLinearGradient(0, 0, w, 0);
  for (const [at, color] of [[0, "#042a32"], [0.5, "#0b5d68"], [1, "#042a32"]]) g.addColorStop(at, color);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  c.textAlign = "center";
  c.textBaseline = "middle";
  if (versus) {
    // The entrance of the players.
    names.forEach((name, t) => {
      c.fillStyle = team[t];
      c.fillRect(t ? w - 0.018 * w : 0, 0, 0.018 * w, h);
      write(c, name, t ? w * 0.765 : w * 0.235, 0.6 * h, 0.4 * h, "#ffffff", 0.35 * w);
    });
    write(c, "PASTAGA MASTERS", w / 2, 0.2 * h, 0.17 * h, ink.pastis);
    write(c, "CONTRE", w / 2, 0.6 * h, 0.13 * h, "#9fd0cf");
    return;
  }
  write(c, news || "PASTAGA MASTERS", w / 2, 0.14 * h, 0.13 * h, ink.pastis, 0.3 * w);
  score.forEach((n, t) => {
    const x = t ? w * 0.81 : w * 0.19;
    c.fillStyle = team[t];
    c.fillRect(t ? w - 0.018 * w : 0, 0, 0.018 * w, h);
    write(c, names[t], x, 0.17 * h, 0.15 * h, ink.cream, 0.27 * w);
    write(c, String(n), x, 0.62 * h, 0.72 * h, "#ffffff");
  });
  write(c, `MÈNE ${round}`, w / 2, 0.34 * h, 0.12 * h, "#9fd0cf");
  if (!point) return;
  c.fillStyle = team[point.team];
  c.beginPath();
  c.roundRect(w * 0.345, 0.47 * h, w * 0.31, 0.42 * h, 0.05 * h);
  c.fill();
  write(c, point.label ?? "LE POINT", w / 2, 0.565 * h, 0.1 * h, "#ffffff");
  write(c, point.gap, w / 2, 0.75 * h, 0.23 * h, "#ffffff", 0.29 * w);
}

// One quarter of the round screen: the score, or the name of the tournament while there is none.
function crown(c, w, h, { score, names, versus, cheer }) {
  c.fillStyle = cheer ? dressed[cheer.team] : "#010f13";
  c.fillRect(0, 0, w, h);
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = "#c9a227";
  c.fillRect(0, 0, w, 0.03 * h);
  c.fillRect(0, 0.97 * h, w, 0.03 * h);
  if (cheer) return write(c, cheer.words, w / 2, 0.53 * h, 0.5 * h, "#ffffff", 0.86 * w);
  if (versus) return write(c, "PASTAGA MASTERS", w / 2, 0.53 * h, 0.46 * h, ink.cream, 0.86 * w);
  score.forEach((n, t) => {
    const x = t ? w * 0.74 : w * 0.26;
    c.fillStyle = team[t];
    c.fillRect(t ? 0.5 * w : 0.04 * w, 0.12 * h, 0.46 * w, 0.24 * h);
    write(c, names[t], x, 0.25 * h, 0.18 * h, "#ffffff", 0.42 * w);
    write(c, String(n), x, 0.68 * h, 0.58 * h, "#ffffff");
  });
}
// The floor of light, read from the circle. Everything it says is centred there. `share`: the chances as they count up.
function carpet(c, w, h, news, share) {
  const edge = 0.02 * w,
    middle = w / 2,
    most = 0.86 * w,
    say = (text, y, size, color) => centred(c, text, middle, y * h, size * h, color, most);
  c.clearRect(0, 0, w, h);
  c.fillStyle = "rgba(1, 18, 23, 0.86)";
  c.beginPath();
  c.roundRect(edge, edge, w - 2 * edge, h - 2 * edge, 0.05 * w);
  c.fill();
  c.lineWidth = 0.012 * w;
  c.strokeStyle = news.ink ?? "#c9a227";
  c.stroke();
  c.textAlign = "center";
  c.textBaseline = "middle";
  if (news.kind === "chances") {
    say("CHANCES DE GAGNER", 0.13, 0.085, ink.pastis);
    share.forEach((v, t) => {
      const y = t ? 0.7 : 0.33;
      c.textAlign = "left";
      centred(c, news.names[t], middle - most / 2, y * h, 0.095 * h, ink.cream, 0.5 * most);
      c.textAlign = "right";
      centred(c, percent(v), middle + most / 2, y * h, 0.17 * h, "#ffffff", 0.42 * most);
      c.fillStyle = "#12343c";
      c.fillRect(middle - most / 2, (y + 0.1) * h, most, 0.065 * h);
      c.fillStyle = team[t];
      c.fillRect(middle - most / 2, (y + 0.1) * h, most * v, 0.065 * h);
    });
  } else if (news.kind === "figure") {
    say(news.name, 0.17, 0.11, ink.cream);
    say(news.label, 0.32, 0.1, ink.pastis);
    say(news.big, 0.57, 0.36, "#ffffff");
    say(news.small, 0.84, 0.09, "#9fd0cf");
  } else {
    say(news.big, 0.42, 0.4, news.ink);
    if (news.small) say(news.small, 0.72, 0.14, "#ffffff");
  }
}
// When the lights come on during the entrance, from 0 to 1.
export const lightsOn = 0.7;
// A strip standing along `pts` ([x, z] on the court), its picture laid `times` times from the first point to the last.
function strip(pts, bottom, top, times = 1) {
  const g = new T.BufferGeometry(),
    position = [],
    uv = [],
    index = [];
  let long = 0;
  const along = pts.map(([x, z], i) => (long += i ? Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1]) : 0));
  pts.forEach(([x, z], i) => {
    position.push(x, bottom, -z, x, top, -z);
    uv.push((along[i] / long) * times, 0, (along[i] / long) * times, 1);
    if (i) index.push(2 * i - 2, 2 * i, 2 * i + 1, 2 * i - 2, 2 * i + 1, 2 * i - 1);
  });
  g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return g;
}
// What shines at the edge of the floor, seen again in its varnish: the strip upside down, fading with the depth.
// It is drawn right after the floor and before everything else, so that whatever stands there hides it.
function mirrorOf(map, tall, force, reel) {
  return new T.ShaderMaterial({
    uniforms: { map: { value: map }, ...reel },
    blending: T.AdditiveBlending,
    depthTest: false,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `varying vec2 at;
      varying float deep;
      void main() {
        at = uv;
        deep = position.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x, -position.y, position.z, 1.0);
      }`,
    fragmentShader: `uniform sampler2D map;
      varying vec2 at;
      varying float deep;
      ${reel ? pages : ""}
      void main() {
        vec3 c = ${reel ? "pageAt(at, 2.5)" : "texture2D(map, at, 2.5)"}.rgb;
        gl_FragColor = vec4(c * ${force.toFixed(2)} * exp(-deep * ${(2.2 / tall).toFixed(3)}), 1.0);
        #include <colorspace_fragment>
      }`,
  });
}
// The boards hold two pages, the ads and a message, that roll upwards one after the other. The card does it all: a
// page is only drawn when its words change. `turn`: from 0 to 1 the message comes, from 1 to 2 the ads come back.
// `slide`: how far the words of each page have run along the boards. `gleam`: where the light on the ads is.
const pages = `uniform sampler2D other;
  uniform vec2 slide;
  uniform float turn, gleam;
  vec4 pageAt(vec2 p, float soft) {
    float up = smoothstep(0.0, 1.0, fract(turn));
    bool leaves = p.y >= up;
    float y = leaves ? p.y - up : p.y - up + 1.0;
    // Both are read everywhere, so that the edge between them stays clean.
    vec4 ads = texture2D(map, vec2(p.x + slide.x, p.y - up), soft),
      message = texture2D(other, vec2(p.x + slide.y, p.y - up), soft);
    float far = (fract(p.x + 0.03 * y - gleam) - 0.5) * 14.0;
    ads.rgb *= 1.0 + 0.6 * exp(-far * far);
    return leaves == (turn < 1.0) ? ads : message;
  }`;
function paged(material, reel) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, reel);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <map_pars_fragment>", `#include <map_pars_fragment>\n${pages}`)
      .replace("#include <map_fragment>", "diffuseColor *= pageAt(vMapUv, 0.0);");
  };
  material.customProgramCacheKey = () => "boards";
  return material;
}

// The public of the back rows: pictures of the people of lib/gens.js, taken from five sides by art/masters/crowd.py.
// Each card turns towards the camera, and shows the side that the camera would see.
const cells = { across: 16, people: 16, poses: 2, wide: 1, tall: 1.375, foot: -0.02 },
  sides = 5,
  // How many rows of cells a picture has, with `n` attitudes for each person.
  down = (n) => (cells.people * sides * n) / cells.across;
// `mains`: the same people clapping, hands together, half open and open in place of the two attitudes. One melts into the
// next: hands that jump from one to the other would jerk. They follow the same applause as the first rows and the sound
// (lib/applause.mjs): age, length and share, for the one now and the one before.
const beats = 3;
const holding = [0, 3, 9, 10, 11]; // those of the pictures whose hands are taken
const beat = (w) => (w?.share != null ? [w.age, w.long, w.share] : [0, 0, 0]);
function gallery(map, mains, few) {
  const seats = rows.slice(near).flat(),
    chance = (i, k) => { const v = Math.sin((i + 1) * 12.9898 * k) * 43758.5453; return v - Math.floor(v); },
    // Some seats stay empty, more at the very top.
    taken = seats.filter((p, i) => chance(i, 1) > (p.row > 14 ? 0.16 : 0.06)),
    g = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1).translate(0, 0.5, 0)),
    spot = new Float32Array(4 * taken.length),
    own = new Float32Array(4 * taken.length),
    // When each one starts and stops, how fast, and from which share he claps.
    hands = new Float32Array(4 * taken.length),
    time = { value: 0 },
    clap = { value: new T.Vector3() },
    past = { value: new T.Vector3() },
    moves = { value: 1 };
  let last = -1;
  taken.forEach((p, i) => {
    // Nobody sits quite in line with the others.
    const aside = 0.14 * (chance(i, 8) - 0.5);
    spot.set([p.x + aside * p.nz, p.y - 0.05 * chance(i, 9), -(p.z - aside * p.nx), facing(p) + 0.5 * (chance(i, 2) - 0.5)], 4 * i);
    let one = Math.floor(chance(i, 3) * cells.people);
    if (one === last) one = (one + 5) % cells.people;
    last = one;
    // Light falls from the court: the higher, the darker.
    const light = p.row < 10 ? 0.23 * 0.82 ** (p.row - 2) : 0.03 * 0.85 ** (p.row - 10);
    own.set([one * cells.poses + (chance(i, 4) < 0.5 ? 0 : 1), light * (0.75 + 0.5 * chance(i, 5)), chance(i, 6), chance(i, 7)], 4 * i);
    hands.set([0.2 + 0.42 * chance(i, 10), 0.25 + 0.6 * chance(i, 11), 14 + 8 * chance(i, 12), holding.includes(one) ? 2 : chance(i, 13)], 4 * i);
  });
  g.instanceCount = taken.length;
  g.setAttribute("spot", new T.InstancedBufferAttribute(spot, 4));
  g.setAttribute("own", new T.InstancedBufferAttribute(own, 4));
  g.setAttribute("hands", new T.InstancedBufferAttribute(hands, 4));
  const mesh = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms: { map: { value: map }, mains: { value: mains }, time, clap, past, moves },
      alphaToCoverage: !few,
      vertexShader: `attribute vec4 spot, own, hands;
        uniform float time, moves;
        uniform vec3 clap, past;
        varying vec2 at, from, to;
        varying vec3 tint;
        varying float claps, opens;
        // How much of him claps, from 0 to 1: nobody starts nor stops in one picture.
        float joins(vec3 w) { return hands.w < w.z ? smoothstep(hands.x, hands.x + 0.3, w.x) * (1.0 - smoothstep(w.y - hands.y - 0.35, w.y - hands.y, w.x)) : 0.0; }
        vec2 cellAt(float n, float rows) { return (vec2(mod(n, ${cells.across}.0), rows - 1.0 - floor(n / ${cells.across}.0)) + uv) / vec2(${cells.across}.0, rows); }
        void main() {
          vec3 eye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
          vec2 way = normalize(eye.xz - spot.xz);
          float turn = atan(way.x, way.y) - spot.w;
          turn = mod(turn + 3.14159, 6.28318) - 3.14159;
          float side = clamp(floor(turn / 0.6109 + 2.5), 0.0, 4.0);
          at = cellAt(own.x * ${sides}.0 + side, ${down(cells.poses)}.0);
          claps = max(joins(clap), joins(past));
          // The same swing as in lib/supporters.js.
          float wide = moves * ${beats - 1}.0 * (0.5 - 0.5 * cos(time * hands.z + 40.0 * own.w)), one = min(floor(wide), ${beats - 2}.0), first = floor(own.x / ${cells.poses}.0) * ${beats}.0 + one;
          opens = wide - one;
          from = cellAt(first * ${sides}.0 + side, ${down(beats)}.0);
          to = cellAt((first + 1.0) * ${sides}.0 + side, ${down(beats)}.0);
          // They breathe, and lean a little to see better.
          float lean = 0.02 * sin(time * (0.5 + 0.6 * own.z) + 40.0 * own.w) * uv.y;
          vec3 p = spot.xyz + vec3(sin(spot.w), 0.0, cos(spot.w)) * 0.12;
          p += vec3(way.y, 0.0, -way.x) * (position.x * ${cells.wide.toFixed(3)} + lean) + vec3(0.0, ${cells.foot} + position.y * ${cells.tall}, 0.0);
          // Clothes of a winter evening: less bright than those of the pictures.
          tint = own.y * mix(vec3(0.72, 0.95, 1.05), vec3(1.05, 0.98, 0.9), own.z);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: `uniform sampler2D map, mains;
        varying vec2 at, from, to;
        varying vec3 tint;
        varying float claps, opens;
        void main() {
          vec4 c = texture2D(map, at, -0.5);
          if (claps > 0.0) c = mix(c, mix(texture2D(mains, from, -0.5), texture2D(mains, to, -0.5), opens), claps);
          if (c.a < 0.4) discard;
          float grey = dot(c.rgb, vec3(0.3, 0.59, 0.11));
          gl_FragColor = vec4(mix(vec3(grey), c.rgb, 0.6) * tint, ${few ? "1.0" : "smoothstep(0.4, 0.75, c.a)"});
          #include <colorspace_fragment>
        }`,
    }),
  );
  mesh.frustumCulled = false;
  return {
    mesh, time,
    // What the public is doing: see `ageOf` in lib/applause.mjs.
    follow(mood, calm) {
      clap.value.fromArray(beat(mood));
      past.value.fromArray(beat(calm ? null : mood?.past));
      // In reduced motion, joined hands, still, for as long as the sound lasts.
      if (calm && mood?.share != null) clap.value.x = Math.min(1, mood.long / 2);
      moves.value = calm ? 0 : 1;
    },
  };
}

export const masters = {
  turns: true,
  intro: maps.masters.intro,
  // For the simple drawing, without WebGL.
  supporters,
  night: true,
  high: true,
  people,
  wear: "gens",
  steps: [7, 15],
  // Indoors, the lamps reach everybody: the picture of the ground says nothing of it, hence a `gap` under zero.
  air: {
    ground: files("sol.webp"), corner: [13, 5.5, 26], gap: [-1, -0.5], stands: 0, shade: 0.4, patch: { x: 6, near: 4.4, far: 19.4 },
    sun: [0.15, 1, 0.1], sunny: "#fff1dc", sky: "#9fd3e0", sand: "#3d8f98", force: [0.22, 0.12, 0.13],
  },
  sun: [-0.3, 0.16],
  towel: { x: -2.62, z: 8.7, side: -1, width: 0.05, height: 0.2 },
  // Lamps on both sides of the court, at both ends: four soft shadows under each boule, as in a stadium.
  lights(target) {
    for (const [x, z, force] of [[5, 7, 1.5], [-5, 7, 0.8], [-5, -7, 1.1], [5, -7, 0.7]]) {
      const lamp = new T.DirectionalLight("#fff3e0", force);
      lamp.position.set(x, 10, z);
      target.add(lamp);
    }
    target.add(new T.HemisphereLight("#8fc4d2", "#c9bda6", 1.1));
  },
  // What the boules reflect, until the picture of the hall arrives.
  sky(c, w, h) {
    const g = c.createLinearGradient(0, 0, 0, h);
    for (const [v, col] of [[0, "#04090c"], [0.42, "#06181d"], [0.48, "#0b5d68"], [0.52, "#0a4a52"], [0.6, "#cdbfa6"], [1, "#a89a82"]]) g.addColorStop(v, col);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  },
  reflect: reflecting(files("reflet.webp")),
  build({ make, plain, arena, texture, bitmap, redraw, engine, high: fine }) {
    const { picture, hold, ready, share } = painting(files, engine, redraw),
      few = small(),
      // On the high picture, anything brighter spreads a halo that blurs the words.
      bright = (v) => (fine ? new T.Color(v, v, v) : "#ffffff"),
      drawn = (paint, w, h) => {
        const map = texture(bitmap(w, h, (c) => paint(c, w, h)));
        map.anisotropy = Math.min(8, engine.capabilities.getMaxAnisotropy());
        return map;
      };
    // Around it, nothing: the black of a hall whose walls one never sees.
    make(new T.SphereGeometry(70, 16, 8), plain("#010405", { side: T.BackSide }), 0, 0, middle);

    const ground = plain("#ffffff", { map: picture("sol.webp") }),
      floor = floorOf(make, onFloor);
    for (const [x0, x1, z0, z1] of [[-6.6, -court.x, -5.2, 20.2], [court.x, 6.6, -5.2, 20.2], [-court.x, court.x, -5.2, court.near], [-court.x, court.x, court.far, 20.2]])
      floor([z0, z1].map((z) => [x0, x1].map((x) => [x, 0, z])), ground).renderOrder = -30;
    const earth = grained(picture("piste.webp"), picture("gravillon.webp", true), [1 / gravel.wide, 1 / gravel.wide], gravel.mean, 0.62, fine);
    // Grey as crushed stone: the picture of the light is made for a paler, warmer gravel.
    earth.color.setRGB(0.79, 0.87, 0.96).multiplyScalar(fine ? 0.86 : 1.12);
    floorOf(make, onCourt)([court.near, court.far].map((z) => [-court.x, court.x].map((x) => [x, 0, z])), earth).renderOrder = -10;

    // Boards, ribbon and screens: the game draws their pictures.
    const [w, h] = few ? [2048, 145] : [4096, 290],
      led = drawn(boards, w, h),
      loop = drawn(band, 1024, 44),
      wall = drawn(() => {}, few ? 896 : 1792, few ? 256 : 512);
    const message = drawn(boards, w, h),
      reel = { other: { value: message }, slide: { value: new T.Vector2() }, turn: { value: 0 }, gleam: { value: 0 } };
    for (const map of [led, message]) map.wrapS = map.wrapT = T.RepeatWrapping;
    loop.wrapS = T.RepeatWrapping;
    const shining = [];
    const lit = (geometry, map, light, tall, force) => {
      const own = map === led ? reel : undefined,
        material = plain(bright(light), { map, transparent: true }),
        ob = make(geometry, own ? paged(material, own) : material, 0, 0, 0);
      // Drawn after the curtain: the dark of the show does not reach the screens.
      ob.renderOrder = 51;
      shining.push({ color: ob.material.color, full: ob.material.color.clone() });
      if (force) make(geometry, mirrorOf(map, tall, force, own), 0, 0, 0).renderOrder = -20;
      return ob;
    };
    for (const s of [-1, 1]) {
      // Read from the court, from left to right.
      lit(strip([[s * 5.88, middle + s * 11.6], [s * 5.88, middle - s * 11.6]], 0.06, 0.86, 2), led, 0.8, 0.86, 0.5);
      lit(strip([[-s * 5.5, middle + s * 11.98], [s * 5.5, middle + s * 11.98]], 0.06, 0.86), led, 0.8, 0.86, 0.5);
      const across = Array.from({ length: 17 }, (_, i) => (i / 8 - 1) * s);
      lit(strip(across.map((t) => [t * screens.half, middle + s * (screens.z - middle - screens.bend * t * t)]), screens.low, screens.high), wall, 0.66, 6, 0.45);
    }
    const around = [];
    for (const [cx, cz, from] of [[half.x, half.z, 0], [-half.x, half.z, 1], [-half.x, -half.z, 2], [half.x, -half.z, 3]])
      for (let i = 0; i <= 8; i++) {
        const t = ((from + i / 8) * PI) / 2;
        around.push([cx + ribbon.out * Math.cos(t), middle + cz + ribbon.out * Math.sin(t)]);
      }
    lit(strip([...around, around[0]].reverse(), ribbon.low, ribbon.high, 10), loop, 0.7);

    // The round screen, held by the roof. All of it leaves the views from above: see `update`.
    const halo = drawn(() => {}, few ? 640 : 1280, few ? 192 : 384),
      steel = plain("#0a1013", { side: T.DoubleSide }),
      round = Array.from({ length: 49 }, (_, i) => [ringed.r * Math.cos((i / 24) * PI), middle + ringed.r * Math.sin((i / 24) * PI)]);
    halo.wrapS = T.RepeatWrapping;
    const hung = [lit(strip(round, ringed.low, ringed.high, 4), halo, 0.72)];
    hung.push(make(new T.CylinderGeometry(ringed.r - 0.05, ringed.r - 0.05, ringed.high - ringed.low + 0.12, 48, 1, true), steel, 0, (ringed.low + ringed.high) / 2, middle));
    for (const y of [ringed.low - 0.04, ringed.high + 0.04]) hung.push(make(new T.TorusGeometry(ringed.r, 0.05, 8, 64).rotateX(PI / 2), steel, 0, y, middle));
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) hung.push(make(new T.CylinderGeometry(0.018, 0.018, roof - ringed.high, 6), steel, x * 1.42, (roof + ringed.high) / 2, middle + z * 1.42));

    // The name of the tournament painted on the hard court: pale at the two ends, tone on tone along the sides.
    const painted = drawn((c, wide, tall) => {
        c.textAlign = "center";
        c.textBaseline = "middle";
        write(c, "PASTAGA MASTERS", wide / 2, 0.54 * tall, 0.98 * tall, "#ffffff", 0.98 * wide);
      }, 1024, 160),
      paintedAt = (x, z, long, tall, turn, color, opacity) => {
        const ob = make(new T.PlaneGeometry(long, tall).rotateX(-PI / 2).rotateY(turn), plain(color, { map: painted, transparent: true, opacity, depthWrite: false }), x, 0.006, z);
        ob.layers.enable(1);
        ob.renderOrder = -25;
      };
    for (const s of [-1, 1]) {
      paintedAt(0, middle + s * 9.62, 7.6, 1.15, s > 0 ? 0 : PI, "#f1ead6", 0.62);
      paintedAt(s * 3.56, middle, 9, 1.1, -s * (PI / 2), "#2fb4bd", 0.15);
    }

    // The floor of light.
    const [cw, ch] = few ? [512, 672] : [896, 1176],
      screen = drawn(() => {}, cw, ch),
      lightFloor = make(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), plain("#ffffff", { map: screen, transparent: true, opacity: 0, depthWrite: false }), 0, 0.008, 0);
    lightFloor.layers.enable(1);
    lightFloor.renderOrder = -5;
    lightFloor.visible = false;

    const arrived = hold("salle.bin");
    meshes(files("salle.bin")).then((parts) => {
      for (const name of ["gradins", "decor", "grill"]) {
        const part = parts[name],
          ob = make(part.geometry, plain("#ffffff", { map: picture(sized(name)), side: T.DoubleSide }), 0, 0, 0);
        ob.position.set(...part.at);
        ob.scale.set(...part.size);
      }
      arrived();
      redraw();
    });
    const crowd = gallery(picture(sized("public")), picture(sized("mains")), few);
    arena.add(crowd.mesh);

    // The lit face of the lamps, and their halo.
    const glow = new T.SpriteMaterial({
        map: texture(bitmap(128, 128, (c) => {
          const g = c.createRadialGradient(64, 64, 2, 64, 64, 64);
          for (const [v, col] of [[0, "#ffffffff"], [0.1, "#eafcffd0"], [0.22, "#bfeef540"], [1, "#7fd6e400"]]) g.addColorStop(v, col);
          c.fillStyle = g;
          c.fillRect(0, 0, 128, 128);
        })),
        transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      });
    for (const { x, z } of lamps) {
      const halo = new T.Sprite(glow);
      halo.position.set(x * 0.985, roof - 0.9, -z);
      halo.scale.setScalar(1.7);
      arena.add(halo);
    }
    // Their light in the air, towards the court.
    if (fine)
      for (const { x, z } of lamps.filter((_, i) => i % 4 === 1))
        arena.add(beam(new T.Vector3(x, roof - 0.8, -z), new T.Vector3(x * 0.12, 0, -(middle + (z - middle) * 0.82)), 1.9));

    // The show: the dark, the beams, the phones.
    const dark = curtain(fine),
      sweep = beams([0, 2, 5, 7, 8, 10, 13, 15].map((i) => new T.Vector3(lamps[i].x, roof - 0.75, -lamps[i].z)), glow.map, fine),
      up = phones(rows.slice(1).flat().map((p) => ({ x: p.x - 0.3 * p.nx, y: p.y + 0.72, z: -(p.z - 0.3 * p.nz) })), few),
      size = new T.Vector2();
    arena.add(dark.mesh, sweep.group, up.mesh);

    // The letters of the game may arrive after the hall.
    const paint = (map, draw) => {
      const { canvas, width, height } = { canvas: map.image, width: map.image.width, height: map.image.height };
      draw(canvas.getContext("2d"), width, height);
      map.needsUpdate = true;
    };
    let told = "",
      held = null,
      news = "",
      color,
      at = 0,
      level = 1,
      spread = 0,
      // The floor: what it says, since when, what the player aimed at then, and how much it shines.
      said = "",
      words = null,
      laid = "",
      // Where the camera goes to read it, or null.
      open = null,
      since = 0,
      aimed = null,
      shine = 0,
      hue = null,
      cheered = false,
      // The shot being celebrated, until someone aims.
      taken = null;
    // How fast the boards move, from 0 to 1, the page that rolls, and the last state seen with every boule at rest.
    let pace = 0,
      shown = null,
      still = { id: "", list: [] };
    const show = (page) => {
        shown = page;
        reel.slide.value.y = 0;
        paint(message, (c, wide, tall) => boards(c, wide, tall, page));
      },
      pager = createReel(show);
    // Between two throws only. They stop as soon as someone aims, and nothing moves during a gauge or a throw.
    const roll = ({ g, rolling, gauging, calm, aim, now }, dt, over) => {
      const busy = isLive(g) && aimed !== null && aim !== aimed,
        alive = !rolling && !gauging && !calm && !busy;
      if (!rolling) still = news ? { id: `${news}/${color}`, list: [], held: { news, color } } : { id: `${g.id}/${g.round}/${g.phase}/${g.turn}/${g.last?.id}`, list: boardNews(g) };
      // Someone played before the end of the cheers: the ads come back before the boule arrives.
      else if (still.held && !news) still = { id: "rest", list: [] };
      reel.turn.value = pager.step(dt, { ...still, alive, snap: gauging || calm });
      pace = gauging || calm ? 0 : pace + ((alive ? 1 : 0) - pace) * (1 - Math.exp(-dt * 4));
      const step = 0.03 * pace * dt;
      reel.slide.value.x = (reel.slide.value.x + step) % 1;
      loop.offset.x = (loop.offset.x + step) % 1;
      // The message holds still to be read, except during the lights at the end of a mène.
      if (over) reel.slide.value.y = (now * 0.03) % 1;
      reel.gleam.value = (reel.gleam.value + 0.16 * pace * dt) % 1;
    };
    const announce = () => {
      paint(loop, (c, wide, tall) => band(c, wide, tall, news, color));
    };
    // The floor shows once everything has stopped, for a few seconds. It goes out as soon as someone aims.
    const floorOn = ({ g, rolling, now, turned, gauging, entry, plan, aim, yaw, calm }, dt) => {
      const key = rolling || entry < 1 ? "" : `${g.id}/${g.round}/${g.phase}/${g.last?.id}`;
      if (key !== said) {
        said = key;
        since = now;
        aimed = null;
        const shot = key ? retake(g) : null;
        taken = shot && { team: shot.team, name: shot.name.toUpperCase(), gap: fmtGap(shot.gap), words: shot.carreau ? "CARREAU !" : "POINT REPRIS !" };
        words = key ? floorNews(g) : null;
        laid = "";
        lightFloor.userData.on = !!words;
      }
      if (words && !gauging) {
        // Always in the middle of the width, wherever the circle is.
        const plate = plates[g.phase === "jack" ? "jack" : "ring"],
          { near: from, far, half: aside } = plate,
          z = g.origin.z + (from + far) / 2,
          share = words.share && (calm ? words.share : counted(words.share, now - since)),
          // Drawn again when the ring moves, and at each step of the figures.
          place = [from, z, turned, ...(share ?? []).map((v) => Math.round(250 * v))].join("/");
        if (laid !== place) {
          // The end of a mène and a great shot already have their own air.
          if (!laid && isLive(g) && !taken) fx("glow");
          laid = place;
          paint(screen, (c, wide, tall) => carpet(c, wide, tall, words, share));
          lightFloor.scale.set(2 * aside, 1, far - from);
          lightFloor.position.set(0, 0.008, -(turned ? 2 * middle - z : z));
          lightFloor.rotation.y = turned ? PI : 0;
        }
      }
      const age = now - since;
      // The marker finds its place just after the turn begins: that is not the player yet.
      if (age > 0.4 && isLive(g)) {
        aimed ??= aim;
        if (aim !== aimed) {
          lightFloor.userData.on = false;
          taken = null;
        }
      }
      if (gauging || age * 1000 > cheerTime) taken = null;
      const on = lightFloor.userData.on && !rolling && !gauging && !plan && (!isLive(g) || age < 5);
      open = on && isLive(g) && age < (words.kind === "chances" ? reading.chances : reading.other) ? plates[g.phase === "jack" ? "jack" : "ring"] : null;
      shine = gauging || rolling ? 0 : shine + ((on ? 1 : 0) - shine) * (1 - Math.exp(-dt * (on ? 5 : 9)));
      if (shine < 0.01) shine = 0;
      // Some views of someone else's turn look back at the thrower, or across: the words would be upside down.
      lightFloor.visible = shine > 0 && readable(yaw);
      lightFloor.material.opacity = shine;
      // Under the shadows of the boules, but above the dark of the show.
      lightFloor.renderOrder = level < 1 ? 51 : -5;
    };
    // The entrance in the dark, then the lights at the end of each mène. Never during a turn.
    const play = ({ g, rolling, now, calm, plan, gauging, entry, wide, turned }, dt) => {
      const enters = !calm && entry < 1,
        over = !calm && !rolling && !plan && !isLive(g) && !g.tir && !isLaidOut(g) && g.result?.n > 0,
        cheer = rolling ? null : taken,
        glad = !!cheer && !calm && !plan;
      let dim = 1,
        force = 0,
        lights = 1,
        held = 0;
      if (enters) {
        dim = entry < lightsOn ? 0.16 : 1;
        force = ramp(0.1, 0.24, entry) * (1 - ramp(0.8, 0.98, entry));
        lights = ramp(0.3, 0.42, entry);
        held = ramp(0.02, 0.2, entry) * (1 - ramp(0.74, 0.9, entry));
      } else if (over) {
        dim = wide ? 0.36 : 0.66;
        force = wide ? 1 : 0.6;
        held = g.phase === "won" ? 1 : 0;
      } else if (glad) {
        dim = wide ? 0.36 : 0.6;
        force = wide ? 1 : 0.7;
      }
      const quick = gauging ? 1 : 1 - Math.exp(-dt * (enters && entry < lightsOn ? 60 : over ? 3.5 : glad ? 9 : 7));
      level += (dim - level) * quick;
      spread += (force - spread) * (gauging ? 1 : 1 - Math.exp(-dt * (over ? 3 : 9)));
      if (level > 0.99) level = 1;
      dark.set(level);
      // The beams keep the colour of the team while they go out.
      if (over || glad) hue = team[over ? g.result.team : cheer.team];
      else if (enters) hue = null;
      const ink = hue ?? "#2a55ff",
        goal = glad && jack(g),
        age = now - since;
      sweep.set(spread, (i) => {
        const side = i < 4 ? -1 : 1,
          rank = i % 4;
        if (goal) {
          // All at once, from the stands to a ring around the jack.
          const k = ramp(0, 0.55, age),
            turn = (i * PI) / 4 + 0.5 * age,
            // Every other mène, the hall has turned around the players.
            flip = turned ? -1 : 1,
            z = middle + flip * (g.origin.z + goal.z - middle),
            x = flip * (g.origin.x + goal.x);
          return { x: mix(side * 8.5, x + 1.5 * Math.sin(turn), k), z: mix(middle + (rank - 1.5) * 6, z + 1.5 * Math.cos(turn), k), ink: i % 2 ? "#cfe4ff" : ink, share: i % 2 ? 0.45 : 1 };
        }
        if (!over && !hue) {
          // They search the stands, then all meet on the court.
          const k = ramp(0.25, 0.7, entry),
            turn = now * 0.9 + rank * 1.7 + side;
          return { x: mix(side * (7.5 + 1.5 * Math.sin(turn)), 0.5 * side, k), z: middle + mix((rank - 1.5) * 6 + 2 * Math.cos(turn), (rank - 1.5) * 2.4, k), ink: rank % 2 ? "#2a55ff" : "#5b8cff" };
        }
        // Wide circles across the court and the first rows, one beam out of two in white.
        const turn = now * 1.15 + (rank * PI) / 2 + (side > 0 ? 0.8 : 0);
        return { x: side * 1.2 + 4.6 * Math.sin(turn), z: middle + (rank - 1.5) * 3 + 5.5 * Math.cos(0.8 * turn), ink: i % 2 ? "#cfe4ff" : ink, share: i % 2 ? 0.45 : 1 };
      }, mix(1, 0.2, level));
      up.set(held, now, engine.getDrawingBufferSize(size).y);
      for (const { color: one, full } of shining) one.copy(full).multiplyScalar(lights);
      return { enters, over, cheer };
    };
    document.fonts?.load(title(40)).then(() => {
      announce();
      paint(led, boards);
      if (shown) show(shown);
      told = "";
      redraw();
    });
    const dimmed = new T.Color(),
      hang = (on) => hung.forEach((ob) => (ob.visible = on));
    let above = false;
    return {
      ready,
      share,
      // The part of the ground that the camera goes and reads now, or null: see `plates`, lib/show.js.
      reads: () => open,
      // The magnifier is there for the boules: the floor says nothing in it. `on`: while its picture is drawn.
      magnified(on) {
        lightFloor.material.visible = !on;
        // It looks from above, sometimes from higher than the round screen.
        hang(!on && !above);
      },
      // What the show leaves of the light, for whoever is drawn after the curtain, or null when it leaves it all.
      dark() {
        if (level === 1) return null;
        return dimmed.setRGB(...dusk(level).map((v) => v ** 2.2), T.LinearSRGBColorSpace);
      },
      // Nothing between the lamps and the court: no shade.
      court: { map: earth.map, shade: texture(bitmap(4, 4, (c) => { c.fillStyle = "#fff"; c.fillRect(0, 0, 4, 4); })), court, open: [0.3, 0.8] },
      update(now) {
        const { g, rolling, time, calm, plan } = now,
          dt = Math.min(0.1, Math.max(0, now.now - at));
        at = now.now;
        floorOn(now, dt);
        const { enters, over, cheer } = play(now, dt);
        crowd.mesh.visible = !plan;
        above = fromAbove(now.pitch);
        hang(!above);
        if (!calm) crowd.time.value = time;
        crowd.follow(now.mood, calm);
        // Someone played before the end of the cheers: the boards go back to rest before the boule arrives.
        if (rolling && cheered) {
          news = "";
          color = undefined;
          announce();
        }
        cheered = !rolling && !!cheer;
        // While a boule rolls, the state already knows how it ends: the screens wait.
        if (!rolling) {
          const best = isLive(g) && points(g).n ? ranking(g)[0] : null;
          held = best && { team: best.team, gap: fmtGap(best.d) };
          // A great moment takes the boards once everything has stopped, and stays.
          const { result } = g,
            won = !isLive(g) && !g.tir && !isLaidOut(g) && result?.n > 0,
            next = cheer ? cheer.words : won ? `${sideName(g, result.team).toUpperCase()} ${g.phase === "won" ? "GAGNE" + (g.size > 1 ? "NT" : "") : "+" + result.n}` : headline(g),
            dress = cheer ? dressed[cheer.team] : won ? dressed[result.team] : undefined;
          if (won) held = { team: result.team, label: g.phase === "won" ? "VICTOIRE" : "LA MÈNE", gap: `+${result.n}` };
          if (next !== news || dress !== color) {
            news = next;
            color = dress;
            announce();
          }
        }
        roll(now, dt, over);
        const next = {
            score: scoreShown(g, rolling),
            names: [0, 1].map((t) => g.players.filter((p, i) => p && i % 2 === t).map((p) => p.name).join(" · ").toUpperCase()),
            round: g.round,
            point: held,
            news: over ? "" : news,
            versus: enters,
            cheer,
          },
          key = JSON.stringify(next);
        if (key === told) return;
        told = key;
        paint(wall, (c, wide, tall) => board(c, wide, tall, next));
        paint(halo, (c, wide, tall) => crown(c, wide, tall, next));
      },
    };
  },
};
