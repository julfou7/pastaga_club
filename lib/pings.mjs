// A spot of the ground shown to one's teammates while one of them prepares a throw. Nothing is stored,
// and the opponents never receive it.
export const pingFor = 6000; // time on screen, in ms
export const pingPause = 1500; // between two of the same player
// `shoot`: an opposing boule to hit, rather than a place where to land.
export const cleanPing = (p) =>
  [p?.x, p?.z].every((n) => Number.isFinite(n) && Math.abs(n) < 20)
    ? { x: Math.round(p.x * 1000) / 1000, z: Math.round(p.z * 1000) / 1000, shoot: p.shoot === true }
    : null;
export const pingText = (p) => (p.shoot ? "Tire là" : "Donne ici");
