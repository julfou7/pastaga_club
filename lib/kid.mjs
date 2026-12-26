// The child mode. The player in `g.players` marked `kid` has help that nobody else gets: the game picks the
// throw and aims it, and only one gauge is left, the force. The ground and the physics stay the same for
// everyone. Every setting is in `tuning.kid` (lib/physics.mjs). See docs/GAMEPLAY.md.
import { clamp, dist, forceOf, gap, isShot, landing, legalAim, reread, shotWindow, sweetSpot, tuning } from "./physics.mjs";
import { soilOf } from "./ground.mjs";

// `g.kid`: the whole game is one of the child mode. Without it, a child sits among the others in a usual game.
export const isKid = (g, i = g.turn) => !!g.players?.[i]?.kid;
// The most even terrains, the easiest first.
export const kidMaps = ["finale", "candou", "port"];
export const kidMapOf = (id) => (kidMaps.includes(id) ? id : kidMaps[0]);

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
// True when the game offers to shoot: a boule of the other side holds the point, too close to do better by
// rolling, and a boule of the child is there, or left, to take the point afterwards.
export function offersShot(g) {
  const [prey] = preys(g),
    jack = jackOf(g);
  if (!prey || gap(prey, jack) > tuning.kid.near) return false;
  const mine = g.balls.filter((p) => p.k !== 3 && p.player % 2 === g.turn % 2);
  return !mine.some((p) => gap(p, jack) <= gap(prey, jack)) && (mine.length > 0 || g.left[g.turn] > 1);
}
const onto = ({ x, z }, style) => ({ x, z, style, error: 0 });
// The aim of a throw, all made: the jack, or the best boule of the other side.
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
// What the child meant by touching the ground at `spot`: a boule to chase, the jack, or the spot itself.
// `away`: how far something lies from the finger, 1 at the edge of what a finger covers.
export function kidPick(g, spot, away = (p) => dist(p, spot) / tuning.kid.touch) {
  const [near] = [jackOf(g), ...preys(g)]
    .filter((p) => p && away(p) < 1)
    .sort((a, b) => away(a) - away(b));
  return near ? onto(near, near.k === 3 ? 0 : 2) : onto(kidAim(g, spot), 0);
}
// What the hand of the child does. The gauge gives `error`, from -1 to 1, and its middle is always the best
// spot. The aim is where the boule stops, or the boule it chases: the game works out where to land, for the
// speed and the lean of this ground, but not for its stones nor its waves.
export function kidThrow(g, raw) {
  const k = g.players[g.turn].kit,
    { ease, short } = tuning.kid,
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
    line: 0,
    error: clamp(sweetSpot(k, style, dist(spot)) + clamp(raw.error, -1, 1) * ease[+(style === 2)], -1, 1),
  };
}
// Green of the gauge of the child, [lo, hi], for a throw towards `aim`: the boule stops close to the circle, or
// chases the other one, on a bare ground.
export function kidWindow(k, { x, z, style }) {
  const { ease, green } = tuning.kid;
  if (!isShot(style)) {
    // The circle is where the boule stops: the hand answers for where it comes down.
    const len = dist(landing(k, style, { x, z })),
      half = clamp(green / (forceOf(style, k, len) * ease[0]), 0, 1);
    return [-half, half];
  }
  const len = dist({ x, z }),
    ideal = sweetSpot(k, style, len);
  return shotWindow(k, len, style).force.map((edge) => clamp((edge - ideal) / ease[1], -1, 1));
}
