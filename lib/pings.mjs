// A spot of the ground shown to one's teammates while one of them prepares a throw. Nothing is stored,
// and the opponents never receive it.
export const pingFor = 6000; // time on screen, in ms
export const pingPause = 1500; // between two of the same player
// `shoot`: an opposing boule to hit, rather than a place where to land.
export const cleanPing = (p) =>
  [p?.x, p?.z].every((n) => Number.isFinite(n) && Math.abs(n) < 20)
    ? { x: Math.round(p.x * 1000) / 1000, z: Math.round(p.z * 1000) / 1000, shoot: p.shoot === true }
    : null;
// Whether the player in seat `me` watches a teammate, a person, get ready to throw a boule: the game stays in sight, and
// a touch shows a spot.
export const helping = (g, me) =>
  me >= 0 && g.phase === "play" && me !== g.turn && me % 2 === g.turn % 2 && !g.players[g.turn]?.bot;
export const pingText = (p) => (p.shoot ? "Tire là" : "Donne ici");
