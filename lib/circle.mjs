// Where the throwing circle goes. FIPJP rules 2027, art. 6 and 7: the team that wins the draw puts it
// where it likes for the first mène. Then it goes around the place of the jack, moved only as far as
// needed. See docs/GAMEPLAY.md. Metric units, on the terrain seen by the team that plays: `x` from the
// middle, `z` from the line behind the circle.
import { clamp } from "./physics.mjs";

// Within reach of the boards behind and beside, and with room ahead for a jack thrown at 10 m.
export const room = { side: 1.6, near: 0.8, far: 4.2 };
// Where it lies until someone moves it.
export const home = { x: 0, z: 1.05 };

export const circleAt = ({ x, z }) => ({
  x: clamp(x, -room.side, room.side),
  z: clamp(z, room.near, room.far),
});
// True while the team that opens the game chooses its place. Absent from a game started before the choice existed.
export const tracing = (g) => g.phase === "jack" && !!g.tracing;

// The circle of the next mène, played the other way. `jack` lies in the frame of the old circle, `from`.
// `moved`: why the circle is not where the jack was, "recul" or "bord", or null.
export function nextCircle(from, jack) {
  const spot = { x: -(from.x + jack.x), z: 15 - from.z - jack.z },
    back = Math.max(0, spot.z - room.far),
    // No room for 10 m: straight back, in line with the mène that just ended.
    lined = { x: spot.x - (back * jack.x) / Math.max(1, jack.z), z: spot.z - back },
    origin = circleAt(lined);
  return {
    origin,
    moved: back ? "recul" : Math.hypot(origin.x - spot.x, origin.z - spot.z) > 0.01 ? "bord" : null,
  };
}
