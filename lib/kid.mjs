// The child mode. The player in `g.players` marked `kid` has help that nobody else gets: the marker shows where the
// boule stops and is drawn to the jack or to a boule, and both gauges are kinder. The ground and the physics stay the
// same for everyone. Every setting is in `tuning.kid` (lib/physics.mjs). See docs/GAMEPLAY.md.
import { clamp, dist, forceOf, gap, isShot, landing, legalAim, pointWindow, reread, shotWindow, sweetSpot, tuning } from "./physics.mjs";
import { soilOf } from "./ground.mjs";
import { anyMap } from "./maps.mjs";

// `g.kid`: the whole game is one of the child mode. Without it, a child sits among the others in a usual game.
export const isKid = (g, i = g.turn) => !!g.players?.[i]?.kid;
// The most even terrains, the easiest first.
export const kidMaps = ["finale", "candou", "port"];
// « Au hasard » by default, drawn among those when the game starts.
export const kidMapOf = (id) => (kidMaps.includes(id) ? id : anyMap);
// `last`: the terrain just played, never drawn twice in a row.
export function drawKidMap(last, random = Math.random) {
  const open = kidMaps.filter((id) => id !== last);
  return open[Math.floor(random() * open.length)];
}

const jackOf = (g) => g.balls.find((p) => p.k === 3);
// Boules of the other side, the closest to the jack first.
export function preys(g) {
  const jack = jackOf(g);
  return jack
    ? g.balls
        .filter((p) => p.k !== 3 && p.player % 2 !== g.turn % 2)
        .sort((a, b) => gap(a, jack) - gap(b, jack))
    : [];
}
const onto = ({ x, z }, style) => ({ x, z, style, error: 0 });
// What the arrow of the child shows: the jack to point, the best boule of the other side to shoot.
export const kidTarget = (g, shoot) => {
  const [prey] = preys(g);
  return shoot && prey ? onto(prey, 2) : onto(jackOf(g), 0);
};
// The circle of a child stays past half the way to the jack: nobody aims shorter, a hand only slips there.
const nearest = (g) => dist(jackOf(g)) * tuning.kid.least;
export const isTooClose = (g, spot) => dist(spot) < nearest(g);
export function kidAim(g, spot) {
  const { x, z } = legalAim(g, spot),
    least = nearest(g);
  return { x, z: Math.hypot(x, z) < least ? Math.sqrt(Math.max(0, least ** 2 - x * x)) : z };
}
// What the child meant by touching the ground at `spot`: the game finishes the gesture. To point, the jack when it is
// near, or the spot itself. To shoot, the closest boule of the other side, or null when none is near.
// `away`: how far something lies from the finger, 1 at the edge of what a finger covers.
export function kidPick(g, spot, shoot, away = (p) => dist(p, spot) / tuning.kid.touch) {
  const [near] = (shoot ? preys(g) : [jackOf(g)])
    .filter((p) => p && away(p) < 1)
    .sort((a, b) => away(a) - away(b));
  if (near) return onto(near, shoot ? 2 : 0);
  return shoot ? null : onto(kidAim(g, spot), 0);
}
// With the arrow keys: the boule to shoot after the one aimed at, from left to right (`way`: 1 or -1).
export function kidNext(g, aim, way) {
  const row = preys(g).sort((a, b) => a.x - b.x),
    at = row.findIndex((p) => p.x === aim.x && p.z === aim.z);
  return at < 0 ? kidTarget(g, true) : onto(row[(at + way + row.length) % row.length], 2);
}
// What the hand of the child does. The gauges give `line` and `error`, from -1 to 1, and their middle is always the
// best spot. The aim is where the boule stops, or the boule it chases: the game works out where to land, for the
// speed and the lean of this ground, but not for its stones nor its waves.
export function kidThrow(g, raw) {
  const k = g.players[g.turn].kit,
    { ease, straight, short } = tuning.kid,
    prey = isShot(raw.style) && preys(g).sort((a, b) => dist(a, raw) - dist(b, raw))[0],
    style = prey ? 2 : 0,
    // Never next to a boule, nor out of the terrain, whatever the screen sent.
    at = prey || legalAim(g, raw),
    // On the jack itself, the boule would push it away.
    share = !prey && dist(at, jackOf(g)) < short ? 1 - short / dist(at) : 1,
    aim = { x: at.x * share, z: at.z * share },
    spot = prey ? aim : reread(soilOf(g), g.origin, k, style, aim, 1);
  return {
    ...spot,
    style,
    // Absent from a game still open from the time when a child had only one gauge.
    line: clamp(raw.line ?? 0, -1, 1) * straight[+(style === 2)],
    error: clamp(sweetSpot(k, style, dist(spot)) + clamp(raw.error, -1, 1) * ease[+(style === 2)], -1, 1),
  };
}
// Green of both gauges of the child, [lo, hi], for a throw towards `aim`: the boule stops close to the circle, or
// chases the other one, on a bare ground.
export function kidWindow(k, { x, z, style }) {
  const { ease, straight, green, widest } = tuning.kid,
    // Up close, nearly every throw would do: the green stops at `widest`, so that there is something to aim at.
    widen = (range, share) => range.map((edge) => clamp(edge / share, -widest, widest));
  if (!isShot(style)) {
    // The circle is where the boule stops: the hand answers for where it comes down.
    const len = dist(landing(k, style, { x, z })),
      half = green / forceOf(style, k, len);
    return { line: widen(pointWindow(k, style, len).line, straight[0]), force: widen([-half, half], ease[0]) };
  }
  const len = dist({ x, z }),
    ideal = sweetSpot(k, style, len),
    { line, force } = shotWindow(k, len, style);
  return { line: widen(line, straight[1]), force: widen(force.map((edge) => edge - ideal), ease[1]) };
}
