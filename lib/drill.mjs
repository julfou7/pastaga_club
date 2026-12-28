// Solo training: one boule after another, to point or to shoot, alone and without any limit. Nothing is won, and no
// figure of the player counts it. Rules: docs/GAMEPLAY.md. Metric units, in the frame of the throwing circle.
import { dist, gap, isShot, radius } from "./physics.mjs";
import { throwBall } from "./game.mjs";
import { limits } from "./calls.mjs";
import { newSoil } from "./ground.mjs";
import { mapOf } from "./maps.mjs";

const me = 0,
  them = 1,
  origin = { x: 0, z: 1.05 };
// From the edge of the circle, as for the jack in a game (m). 0: another distance each time the boules are picked up.
export const distances = [6, 7, 8, 9, 10];
export const anyDistance = 0;
export const crowd = 6; // boules pointed before they are picked up by themselves
export const close = 0.5; // a pointed boule this near the jack (m) is a good one
const rim = 0.25; // from the centre of the 50 cm circle to its edge
const strayed = 0.5; // the jack goes back to its place once it was pushed further than this (m)

// What the player works on, from anything kept on the device. `kit`: the boules, `role` when nothing was picked yet.
export function choiceOf(value, role = 1) {
  const { shoot, metres, kit } = value ?? {};
  return {
    shoot: shoot === true,
    metres: metres === anyDistance || distances.includes(metres) ? metres : 8,
    kit: [0, 1, 2].includes(kit) ? kit : role,
  };
}
// What is kept for the next time.
export const keptOf = (g) => choiceOf({ ...g.drill, kit: g.players[me].kit });

// Same shape as the state of a game. `soil`: the ground stays the same as long as the player trains there.
export function startDrill(name, map, choice, seq = 0, random = Math.random) {
  const { shoot, metres, kit } = choiceOf(choice);
  return lay(
    {
      id: "drill-" + Math.random().toString(36).slice(2, 10),
      map: mapOf(map),
      size: 1,
      host: me,
      players: [
        { name, bot: false, kit },
        { name: "Fanny", bot: true, kit: 1 },
      ],
      turn: me,
      startTurn: me,
      lead: me,
      tie: false,
      score: [0, 0],
      left: [2, 0],
      history: [],
      round: 1,
      origin,
      seq,
      soil: newSoil(random),
      drill: { shoot, metres, points: [], shots: [] },
    },
    random,
  );
}
// Picks everything up, and puts the jack, and the boule to shoot, in their place.
function lay(g, random = Math.random) {
  const { shoot, metres } = g.drill,
    any = metres === anyDistance,
    x = any ? random() * 1.6 - 0.8 : 0,
    away = (any ? 6 + 4 * random() : metres) + rim,
    spot = { x, z: Math.sqrt(away ** 2 - x ** 2) },
    side = random() < 0.5 ? -1 : 1,
    things = shoot
      ? // The boule is at the distance picked. The jack is behind it, off the way of both boules.
        [{ k: 3, player: me, x: x + side * 0.28, z: spot.z + 0.22 }, { k: 1, player: them, ...spot }]
      : [{ k: 3, player: me, ...spot }];
  g.seq++;
  // Far from the ids of the throws, and never the same twice.
  g.balls = things.map((p, i) => ({ ...p, id: 100000 + 2 * g.seq + i, y: radius(p.k) }));
  g.drill = { ...g.drill, spot: { x: things[0].x, z: things[0].z }, target: shoot ? g.balls[1].id : null, thrown: 0 };
  Object.assign(g, { phase: "play", turn: me, call: shoot, left: [2, 0], gone: [], holes: [], last: null, result: null });
  return g;
}

export const marksOf = (g) => (g.drill.shoot ? g.drill.shots : g.drill.points);
// What the last throw did: `good`, a few words, and the gap to the jack of a pointed boule, or null.
export const latest = (g) => marksOf(g).at(-1) ?? null;
// Of the throws made at this exercise: how many, how many good ones, and the best gap (m) or null.
export function tallyOf(marks) {
  const gaps = marks.flatMap((m) => (m.d == null ? [] : [m.d]));
  return { n: marks.length, good: marks.filter((m) => m.good).length, best: gaps.length ? Math.min(...gaps) : null };
}

function judgeShot(g) {
  const before = g.last.before.find((p) => p.id === g.drill.target),
    after = g.balls.find((p) => p.id === g.drill.target),
    moved = after ? dist(before, after) : Infinity;
  if (moved > limits.driven) return { good: true, text: "Boule chassée" };
  return { good: false, text: moved > 0.005 ? "À peine touchée" : "Manquée" };
}
function judgePoint(g) {
  const boule = g.balls.find((p) => p.id === g.last.id),
    jack = g.balls.find((p) => p.k === 3);
  if (!boule) return { good: false, d: null, text: "Sortie du terrain" };
  if (!jack) return { good: false, d: null, text: "Cochonnet sorti" };
  const d = Math.max(0, gap(boule, jack)),
    long = dist(boule) - dist(jack),
    // To the right of the line from the circle to the jack.
    aside = (boule.x * jack.z - boule.z * jack.x) / dist(jack),
    text =
      d <= 0.1 ? "Au cochonnet"
      : Math.abs(long) >= Math.abs(aside) ? (long > 0 ? "Trop longue" : "Trop courte")
      : aside > 0 ? "À droite" : "À gauche";
  return { good: d <= close, d, text };
}

export function performDrill(g, { action, aim, shoot, metres, kit }, random) {
  if (action === "throw" && g.phase === "play") {
    if (isShot(aim?.style) !== g.drill.shoot) throw new Error("Change d’abord d’exercice.");
    const { score, lead } = g;
    throwBall(g, aim, random);
    // A mène would end or change hands here. Training goes on.
    Object.assign(g, { phase: "play", turn: me, call: g.drill.shoot, left: [2, 0], score, lead, history: [], tie: false, result: null });
    const mark = g.drill.shoot ? judgeShot(g) : judgePoint(g),
      list = g.drill.shoot ? "shots" : "points",
      thrown = g.drill.thrown + 1,
      jack = g.balls.find((p) => p.k === 3);
    g.drill = { ...g.drill, thrown, style: aim.style, [list]: [...g.drill[list], mark] };
    // Everything goes back to its place before the next boule: after each shot, and now and then when pointing.
    if (g.drill.shoot || thrown >= crowd || !jack || dist(jack, g.drill.spot) > strayed) g.phase = "end";
    return;
  }
  // The boules are picked up, by themselves or because the player asks.
  if (action === "next") {
    lay(g, random);
    return;
  }
  if (action === "call" && typeof shoot === "boolean") {
    g.drill = { ...g.drill, shoot, style: undefined };
    lay(g, random);
    return;
  }
  // Another distance or other boules: the count starts again, since the throws no longer compare.
  if (action === "drill") {
    const next = choiceOf({ ...keptOf(g), ...(metres !== undefined && { metres }), ...(kit !== undefined && { kit }) });
    g.players[me] = { ...g.players[me], kit: next.kit };
    g.drill = { ...g.drill, metres: next.metres, points: [], shots: [] };
    lay(g, random);
    return;
  }
  throw new Error("Ce n’est pas le moment.");
}
