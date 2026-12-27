// The arrow over the jack: it hops three times to show where the jack is, then goes away. Nothing stays over it.
import { jack } from "./game.mjs";
import { dist } from "./physics.mjs";

// `beat`: one hop. `fade`: how long it takes to go away. In ms. `far`: how far a boule must push the jack for the
// arrow to come back, in metres.
export const hop = { times: 3, beat: 600, fade: 250, height: 18, still: 2000, far: 0.3 };
const lasts = (calm) => (calm ? hop.still : hop.times * hop.beat + hop.fade);

/**
 * When to show it. `see` is called at each picture with what happens: `g`, `now` in ms, `running` while a throw is on
 * screen, `stopped` once a good jack has just stopped, `mine` when the player of this device can get ready. Returns
 * null, or how high the arrow is, in points, and how solid, from 0 to 1.
 */
export function createHop() {
  let since = -Infinity,
    seen = "",
    turn = "",
    at = null;
  return (g, { now, running, stopped = false, mine = false, gauging = false, calm = false }) => {
    const start = () => {
      // Already hopping: the jack has just stopped, and the turn begins.
      if (now - since >= lasts(calm)) since = now;
    };
    if (stopped && seen !== g.last.id) {
      seen = g.last.id;
      start();
    }
    if (!running) {
      const spot = jack(g) ?? null;
      if (spot && at && dist(spot, at) > hop.far) start();
      at = spot && { x: spot.x, z: spot.z };
      const next = g.id + ":" + g.seq + ":" + g.turn;
      if (mine && spot && turn !== next) {
        turn = next;
        start();
      }
      if (!spot) since = -Infinity;
    }
    // The needle comes first.
    if (gauging) since = -Infinity;
    const age = now - since;
    if (!(age >= 0 && age < lasts(calm))) return null;
    if (calm) return { up: 0, solid: 1 };
    const hops = hop.times * hop.beat;
    return age < hops
      ? { up: hop.height * Math.abs(Math.sin((Math.PI * age) / hop.beat)), solid: 1 }
      : { up: 0, solid: 1 - (age - hops) / hop.fade };
  };
}
