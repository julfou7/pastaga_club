// Where the bags of the players lie: at the side of the terrain, between the line and the boards, each team on its side.
// Seen from the circle, in metres. They change ends with the players. Documented in docs/SACOCHES-3D.md.
import { isBag, usualBag } from "./bags.mjs";
import { boardsOf } from "./ground.mjs";
import { bounds, faceAt } from "./physics.mjs";

// The first one from the circle, and the gap to the next. Closer, the edge of an upright phone cuts them.
const first = 9.3,
  gap = 1,
  // From the middle of a bag to the boards, and to the far line.
  room = 0.19,
  end = 0.4;
// Only the cast of classic multiplayer brings bags among the computers. A game opened before the bags does not say which one: its player has the usual one.
export function bagSpots(g) {
  const b = bounds(g.origin),
    boards = boardsOf(g) ?? { left: 0.5, right: 0.5 },
    rows = Math.max(1, Math.ceil(g.players.length / 2)),
    start = Math.min(first, b.far - end - (rows - 1) * gap);
  return g.players.flatMap((p, seat) => {
    if (!p || (p.bot && !p.cast)) return [];
    const right = seat % 2 === 1,
      z = start + Math.floor(seat / 2) * gap,
      off = faceAt(right ? boards.right : boards.left, z - b.near) - room;
    // Turned a little towards the court.
    return [{ seat, id: isBag(p.sac) ? p.sac : usualBag, x: right ? b.right + off : b.left - off, z, turn: right ? -0.3 : 0.3 }];
  });
}
