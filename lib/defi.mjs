// Daily challenge: the same situation for everyone, computed from the date alone, without the server.
// Rules: docs/GAMEPLAY.md. Metric units, in the frame of the throwing circle.
import { bounds, gap, radius } from "./physics.mjs";
import { newSoil } from "./ground.mjs";
import { mapOf } from "./maps.mjs";

export const boules = 3; // left to the player
const first = Date.UTC(2026, 11, 23), // challenge number 1
  day = 86400000,
  zone = "Europe/Paris"; // friends abroad play the same challenge at the same time
const me = 0, // player and team: Les Cigales
  them = 1,
  // Nobody has a role, as in a tête-à-tête: everyone plays with the same boules.
  kit = 1,
  // First challenge with slopes and stones: the earlier ones were played on a flat ground.
  uneven = 4;
export const numberOf = (now = Date.now()) => {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" })
      .formatToParts(now)
      .map(({ type, value }) => [type, Number(value)]),
  );
  return Math.round((Date.UTC(parts.year, parts.month - 1, parts.day) - first) / day) + 1;
};

// One kind of situation per day of the week. `metres`: distance of the jack. `boules`: who, then the
// range of the gap to the jack (m), then the range of the direction (turns, 0 = behind the jack,
// 0.5 = in front of it, on the way of a rolling boule). `side`: the jack lies that close to the string.
const front = [0.46, 0.54],
  around = [0, 1];
export const situations = [
  {
    name: "La boule collée",
    metres: [6.8, 8.2],
    boules: [[them, [0.04, 0.09], around], [them, [0.5, 0.75], around], [me, [0.25, 0.4], around]],
  },
  {
    name: "Le verrou",
    metres: [7, 8.4],
    boules: [[them, [0.45, 0.6], front], [them, [0.28, 0.4], [-0.2, 0.2]], [me, [0.45, 0.6], [0.1, 0.4]]],
  },
  {
    name: "Le point à garnir",
    metres: [6.5, 8],
    boules: [[me, [0.1, 0.18], around], [them, [0.22, 0.32], around], [them, [0.4, 0.6], around]],
  },
  {
    name: "Les jumelles",
    metres: [6.8, 8.2],
    boules: [[them, [0.2, 0.3], [0.2, 0.3]], [them, [0.2, 0.3], [0.7, 0.8]], [me, [0.35, 0.5], around]],
  },
  {
    name: "La longue",
    metres: [9.1, 9.7],
    boules: [[them, [0.2, 0.32], around], [them, [0.5, 0.8], around], [me, [0.55, 0.8], around]],
  },
  {
    name: "Le bouchon au bord",
    metres: [6.8, 8.2],
    side: [0.35, 0.5],
    boules: [[them, [0.14, 0.24], around], [them, [0.4, 0.6], around], [me, [0.3, 0.5], around]],
  },
  {
    name: "Bien entouré",
    metres: [6.5, 7.8],
    boules: [
      [them, [0.32, 0.45], [0.05, 0.25]],
      [them, [0.35, 0.5], [0.4, 0.6]],
      [them, [0.32, 0.45], [0.75, 0.95]],
      [me, [0.5, 0.65], around],
    ],
  },
];
export const situationOf = (n) => situations[(((n - 1) % 7) + 7) % 7];

// Mulberry32: integers only, so that every browser draws the same numbers.
function generator(seed) {
  let a = Math.imul(seed, 0x9e3779b1) | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const origin = { x: 0, z: 1.05 };
// Whole millimetres: the last digits of a sine may differ between browsers.
const mm = (v) => Math.round(v * 1000) / 1000;

// The jack, then the boules on the ground.
export function layout(n) {
  const random = generator(n),
    pick = ([lo, hi]) => lo + (hi - lo) * random(),
    { metres, side, boules: list } = situationOf(n),
    b = bounds(origin);
  for (;;) {
    const x = side ? (random() < 0.5 ? -1 : 1) * (b.right - pick(side)) : pick([-0.8, 0.8]),
      z = Math.sqrt((pick(metres) + 0.25) ** 2 - x * x);
    const jack = { k: 3, player: me, x: mm(x), z: mm(z), y: radius(3) };
    const things = [jack];
    for (const [player, range, turn] of list) {
      const angle = pick(turn) * 2 * Math.PI,
        d = pick(range) + radius(kit) + radius(3);
      things.push({
        k: kit,
        player,
        x: mm(jack.x + d * Math.sin(angle)),
        z: mm(jack.z + d * Math.cos(angle)),
        y: radius(kit),
      });
    }
    const clear = things.every(
      (p, i) =>
        Math.min(p.x - b.left, b.right - p.x, b.far - p.z) > 0.1 &&
        things.slice(0, i).every((q) => gap(p, q) > 0.02),
    );
    if (clear) return things;
  }
}

// The ground also comes from the date alone. It has its own draw: the situation does not depend on it.
export const soilFor = (n) => newSoil(generator(n + 1e6));

// The boules left and those already on the ground.
export const mostOf = (n) => boules + situationOf(n).boules.filter(([player]) => player === me).length;

// Same shape as the state of a game, once the opponents have played all their boules.
export function startDefi(name, map, n = numberOf()) {
  const balls = layout(n).map((p, i) => ({ ...p, id: i + 1 }));
  return {
    id: "defi-" + n,
    phase: "play",
    map: mapOf(map),
    size: 1,
    host: me,
    players: [
      { name, bot: false, kit },
      { name: "Fanny", bot: true, kit },
    ],
    turn: me,
    startTurn: me,
    lead: me,
    call: false,
    tie: false,
    score: [0, 0],
    left: [boules, 0],
    history: [],
    round: 1,
    origin,
    seq: balls.length + 1,
    balls,
    holes: [],
    ...(n >= uneven && { soil: soilFor(n) }),
    last: null,
    result: null,
    defi: { n, most: mostOf(n) },
  };
}
export const isDone = (g) => g.phase !== "play";
// Points of the attempt, once it is over.
export const scoreOf = (g) => (g.result?.team === me ? g.result.n : 0);
// Gap between the jack and the best boule of the player, or null.
export function bestOf({ balls }) {
  const jack = balls.find((p) => p.k === 3),
    gaps = jack ? balls.filter((p) => p.k !== 3 && p.player === me).map((p) => gap(p, jack)) : [];
  return gaps.length ? Math.min(...gaps) : null;
}
// The attempt of the day kept on this device, or null.
export const attemptOf = (saved, n = numberOf()) => (saved?.defi?.n === n ? saved : null);

// Text for the friends: the result, never what was on the ground or how it was played.
export function shareText(g, format) {
  const { n, most } = g.defi,
    score = scoreOf(g),
    best = bestOf(g);
  return [
    `Pastaga Club, défi n° ${n}`,
    `${"🔵".repeat(score)}${"⚪".repeat(most - score)} ${score} point${score > 1 ? "s" : ""} sur ${most}`,
    ...(best === null ? [] : [`Ma meilleure boule : ${format(best)}`]),
  ].join("\n");
}

// Every challenge played so far, one digit each from number 1: 0 not played, 1 played without a point, 2 with points.
// Kept on the device and on the account. It counts the gifts of the daily challenge (docs/GAMEPLAY.md).
export const daysOf = (value, today = numberOf()) =>
  typeof value === "string" && /^[012]*$/.test(value) ? value.slice(0, Math.max(0, today)).replace(/0+$/, "") : "";
// Two devices add up: a day keeps its best mark.
export function joinDays(a, b, today) {
  const [one, two] = [daysOf(a, today), daysOf(b, today)];
  return Array.from({ length: Math.max(one.length, two.length) }, (_, i) => Math.max(one[i] ?? 0, two[i] ?? 0)).join("");
}
export const withDay = (days, n, points, today) =>
  n > 0 ? joinDays(days, "0".repeat(n - 1) + (points > 0 ? 2 : 1), today) : daysOf(days, today);
export const playedOf = (days) => daysOf(days).replaceAll("0", "").length;
// How many of the seven kinds of situation brought at least a point.
export const situationsOf = (days) => new Set([...daysOf(days)].flatMap((mark, i) => (mark === "2" ? [i % 7] : []))).size;
// What a device from before this count still knows: the last games that brought experience, and the last attempt.
export function daysBefore(done, saved) {
  const numbers = (Array.isArray(done) ? done : []).map((id) => Number(/^defi-(\d{1,5})$/.exec(id)?.[1] ?? 0)),
    days = numbers.reduce((days, n) => withDay(days, n, 0), "");
  return saved?.defi && isDone(saved) ? withDay(days, saved.defi.n, scoreOf(saved)) : days;
}
