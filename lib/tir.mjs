// Solo precision shooting, after the official event. Rules and sources: docs/GAMEPLAY.md.
// Metric units, in the frame of the throwing circle: +z runs towards the target.
import { clamp, dist, edge, legalAim, lineMargin, radius, simulate, sweepOf, sweetSpot } from "./physics.mjs";
import { holesOf } from "./holes.mjs";
import { limits } from "./calls.mjs";
import { boardsOf } from "./ground.mjs";
import { mapOf } from "./maps.mjs";
import { levelOf, shotAt, standing } from "./campagne.mjs";

// Kits on the ground: the target boule is light, the obstacles are dark, as in the rules.
const light = 1,
  dark = 2,
  but = 3;
// The shooter always plays as a tireur, so that every record compares.
export const shooter = 2;
export const ring = 0.5; // radius of the target circle
const behind = 0.1, // free space between the target and the obstacle in front of it
  beside = 0.03, // and on each side of it
  print = 0.03; // half of the mark of an impact: it must not touch the line of the circle
export const distances = [6, 7, 8, 9]; // from the throwing circle to the target circle, edge to edge
export const stations = [
  { name: "Boule seule", note: "Rien devant, rien autour." },
  { name: "Boule derrière le but", note: "Le but est 10 cm devant : passe par-dessus." },
  { name: "Boule entre deux boules", note: "3 cm de chaque côté : tiens ta ligne." },
  { name: "Boule derrière une boule", note: "Une boule est 10 cm devant : passe par-dessus." },
  { name: "But seul", note: "Le bouchon, sans rien autour." },
];
export const shots = stations.length * distances.length;
// Best score of a shot, and of the whole event.
export const top = 5;
export const perfect = shots * top;

// Station and distance of a shot, from 0 to 19: the four distances of a station, then the next one.
export const placeOf = (shot) => ({
  station: Math.floor(shot / distances.length),
  metres: distances[shot % distances.length],
});
// Center of the target circle, and what lies in it. The target comes first.
export function layout(shot) {
  const { station, metres } = placeOf(shot),
    // Measured from the inside edge of the 50 cm throwing circle.
    spot = { x: 0, z: 0.25 + metres + ring },
    r = radius(light);
  const at = (k, x = 0, dz = 0) => ({ k, x, z: spot.z + dz });
  const things = [
    [at(light)],
    [at(light), at(but, 0, -(r + behind + radius(but)))],
    [at(light), ...[-1, 1].map((side) => at(dark, side * (r + beside + radius(dark))))],
    [at(light), at(dark, 0, -(r + behind + radius(dark)))],
    // The jack is 20 cm inside the edge that faces the shooter.
    [at(but, 0, 0.2 - ring)],
  ][station];
  return { spot, things };
}

// Points of a shot, and why. `sim` is the result of `simulate` for `move`.
export function judge({ before, id }, { end, contacts, sounds, firstDrop }, { spot, target }) {
  const at = (i) => end.find((p) => p.id === i),
    inside = (p) => !!p && dist(p, spot) <= ring,
    aim = before.find((p) => p.id === target),
    obstacles = before.filter((p) => p.id !== target);
  const first = contacts.find((c) => c.includes(id))?.find((i) => i !== id),
    hitAt = sounds.find((s) => s.type === "hit" || s.type === "jack")?.t;
  const verdict = (points, why) => ({ points, why });
  if (first === undefined) return verdict(0, "Rien touché.");
  if (first !== target) return verdict(0, "L’obstacle est touché en premier.");
  // Short: the boule hits the ground, then the target on the bounce.
  if (firstDrop && firstDrop.t < hitAt) {
    if (dist(firstDrop, spot) > ring - print) return verdict(0, "Impact hors du cercle.");
    if (obstacles.some((p) => p.x === aim.x && firstDrop.z < p.z))
      return verdict(0, "Impact devant l’obstacle.");
  }
  const left = !inside(at(target));
  if (aim.k === but)
    return left ? verdict(5, "Le but sort du cercle.") : verdict(3, "But touché, il reste dans le cercle.");
  const brushed = obstacles.filter((p) => contacts.some((c) => c.includes(p.id)));
  if (left && brushed.some((p) => p.x !== aim.x && !inside(at(p.id))))
    return verdict(0, "Un obstacle sort avec la cible.");
  if (brushed.length) return verdict(1, "Cible touchée, puis un obstacle.");
  if (!left) return verdict(1, "Touchée, mais elle reste dans le cercle.");
  return inside(at(id))
    ? verdict(5, "La cible sort, ta boule reste.")
    : verdict(3, "La cible sort, ta boule aussi.");
}
// Name of the shot in `calls`, for the sounds, the slow motion and the commentator.
function callOf(move, sim, points, target) {
  const from = move.before.find((p) => p.id === target),
    end = (id) => sim.end.find((p) => p.id === id);
  if (!sim.contacts.some((c) => c.includes(move.id)))
    return dist(from, move.aim) < limits.aimed ? "trou" : null;
  if (from.k === but || !points) return null;
  if (points === top) return dist(end(move.id), from) <= limits.carreau ? "carreau" : "palet";
  const now = end(target);
  return points === 1 && now && dist(now, from) < limits.casquette ? "casquette" : null;
}

// Level of the campaign being played (lib/campagne.mjs), or null in the official event.
export const levelIn = (g) => levelOf(g.tir?.level);
// Where the level stands, computer included.
export const standingOf = (g) => standing(levelIn(g), g.tir.marks, g.tir.rival);
// No shot is left: the event is over, or the level is passed or lost.
export const isPlayed = (g) =>
  levelIn(g) ? standingOf(g).passed !== null : g.tir.marks.length >= shots;
// The target changes with this shot: its station is worth presenting.
export function isNewStation(g) {
  const { marks, shot } = g.tir,
    before = levelIn(g) ? shotAt(levelIn(g), marks.length - 1) : shot - 1;
  return !marks.length || placeOf(before).station !== placeOf(shot).station;
}

const scoreOf = (marks) => marks.reduce((n, p) => n + p, 0);
export const total = (g) => scoreOf(g.tir.marks);
// Points of the four shots of a station. A shot not played yet is undefined.
export const marksOf = (g, station) =>
  distances.map((_, i) => g.tir.marks[station * distances.length + i]);

// Same shape as the state of a game, for the board and the court. `record`: best score so far.
// `level`: level of the campaign, on its own map, instead of the official event. `fresh`: never passed yet.
export function startTir(name, map, record = 0, seq = 0, { level, fresh = false } = {}) {
  const one = levelOf(level);
  return setUp(
    {
      id: Math.random().toString(36).slice(2, 12),
      map: mapOf(one?.map ?? map),
      size: 1,
      host: 0,
      players: [{ name, bot: false, kit: shooter }],
      turn: 0,
      call: true,
      score: [0, 0],
      left: [one?.shots.length ?? shots],
      history: [],
      origin: { x: 0, z: 1.05 },
      seq,
      tir: { marks: [], record, ...(one && { level, fresh, rival: [] }) },
    },
    one ? shotAt(one, 0) : 0,
  );
}
function setUp(g, shot) {
  const { spot, things } = layout(shot);
  g.seq++;
  g.phase = "play";
  g.round = g.tir.marks.length + 1;
  g.last = g.result = null;
  g.gone = [];
  g.holes = [];
  // Far from the ids of the throws, and never the same twice.
  g.balls = things.map((p, i) => ({ ...p, id: 1000 + 4 * g.seq + i, player: 1, y: radius(p.k) }));
  g.tir = { ...g.tir, shot, spot, target: g.balls[0].id };
  return g;
}
export const targetOf = (g) => g.balls.find((p) => p.id === g.tir.target);

export function performTir(g, { action, aim: raw }) {
  if (action === "throw" && g.phase === "play") return shoot(g, raw);
  if (action === "next" && g.phase === "end") {
    const level = levelIn(g);
    if (isPlayed(g)) g.phase = "won";
    else setUp(g, level ? shotAt(level, g.tir.marks.length) : g.tir.shot + 1);
    return;
  }
  if (action === "again" && g.phase === "won") {
    const { players, map, tir, seq } = g;
    const { level } = tir,
      next = level
        ? startTir(players[0].name, map, tir.record, seq, { level, fresh: tir.fresh && !standingOf(g).passed })
        : startTir(players[0].name, map, Math.max(tir.record, total(g)), seq);
    Object.assign(g, next, { players });
    return;
  }
  throw new Error("Ce n’est pas le moment.");
}
function shoot(g, raw) {
  if (![raw?.x, raw?.z, raw?.error, raw?.line ?? 0].every(Number.isFinite))
    throw new Error("Lancer impossible.");
  const aim = {
    ...legalAim(g, raw),
    style: 2,
    error: clamp(raw.error, -1, 1),
    line: clamp(raw.line ?? 0, -1, 1),
  };
  const move = { actor: 0, k: shooter, aim, before: g.balls, origin: g.origin, boards: boardsOf(g), id: ++g.seq },
    sim = simulate(move);
  g.result = judge(move, sim, g.tir);
  g.balls = sim.end;
  g.gone = sim.gone;
  g.holes = holesOf(sim.sounds, move.id);
  g.last = {
    ...move,
    hit: sim.firstHit,
    out: sim.out,
    duration: sim.duration,
    call: callOf(move, sim, g.result.points, g.tir.target),
  };
  g.left[0]--;
  g.tir = { ...g.tir, marks: [...g.tir.marks, g.result.points] };
  const { goal } = levelIn(g) ?? {};
  if (goal?.kind === "beat") g.tir.rival = [...g.tir.rival, rivalShot(g.tir.shot, goal.error)];
  g.phase = "end";
}
// Points of the computer on the same target. It throws a real boule, with a hand that is off by `ms` on
// each gauge and a marker placed about 1 cm to the side and 5 cm in length.
export function rivalShot(shot, ms, random = Math.random) {
  const { spot, things } = layout(shot),
    before = things.map((p, id) => ({ ...p, id, player: 1, y: radius(p.k) })),
    { x, z } = before[0],
    normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random()),
    slip = () => (normal() * 2 * ms) / sweepOf(2);
  const aim = {
    x: x + normal() * 0.012,
    z: z + normal() * 0.05,
    style: 2,
    line: clamp(slip(), -1, 1),
    error: clamp(sweetSpot(shooter, 2, z) + slip(), -1, 1),
  };
  const move = { actor: 0, k: shooter, id: 9, origin: { x: 0, z: 1.05 }, before, aim };
  return judge(move, simulate(move), { spot, target: 0 }).points;
}

// Green zones of the gauges: what scores here, for a shot aimed at the middle of the target.
export function tirWindow(shot) {
  const { spot, things } = layout(shot),
    before = things.map((p, id) => ({ ...p, id, player: 1 })),
    { x, z } = before[0],
    ideal = sweetSpot(shooter, 2, z);
  const pays = (line, error) => {
    const move = { actor: 0, k: shooter, id: 9, origin: { x: 0, z: 1.05 }, before, aim: { x, z, style: 2, line, error }, strict: true };
    return judge(move, simulate(move), { spot, target: 0 }).points > 0;
  };
  return {
    line: lineMargin((d) => pays(d, ideal)),
    force: [-1, 1].map((sign) => ideal + edge(sign, (d) => pays(0, ideal + d))),
  };
}
