import { jack } from "./game.mjs";
// A spot of the ground shown to one's teammates while one of them prepares a throw, or marked by the thrower.
// Nothing is stored, and the opponents never receive it.
export const pingFor = 6000; // time on screen, in ms. The mark of the thrower stays until the throw.
export const holdFor = 450; // how long the thrower presses to mark, in ms: a simple touch does nothing
export const pingPause = 1500; // between two of the same player
// `shoot`: an opposing boule or the jack to hit, rather than a place where to land. `off`: the thrower takes the mark away.
export const cleanPing = (p) =>
  [p?.x, p?.z].every((n) => Number.isFinite(n) && Math.abs(n) < 20)
    ? { x: Math.round(p.x * 1000) / 1000, z: Math.round(p.z * 1000) / 1000, shoot: p.shoot === true, ...(p.off === true && { off: true }) }
    : null;
// Whether the player in seat `me` watches a teammate, a person, get ready to throw a boule: the game stays in sight, and
// a touch shows a spot.
export const helping = (g, me) =>
  me >= 0 && g.phase === "play" && me !== g.turn && me % 2 === g.turn % 2 && !g.players[g.turn]?.bot;
// Whether there is something to judge: a boule in play this close to the jack, in metres. Further away, the view from
// above would only show the jack and bare ground.
export const nearby = 2.25;
export const hasGame = (g) => {
  const spot = jack(g);
  return !!spot && g.balls.some((p) => p.k !== 3 && !p.out && Math.hypot(p.x - spot.x, p.z - spot.z) < nearby);
};
// The marks of this boule. `only`: the one seat that shows, when the chat is off. That of a player who gave the turn away goes.
export const standing = (pings, { game, seq, turn, only }) =>
  Object.values(pings).filter(
    (p) => p?.game === game && p.seq === seq && (only === null || p.seat === only) && (!p.stays || p.seat === turn),
  );
// Two marks are one when they are on the same boule, or this close on the ground, in metres.
const close = 0.3,
  // Less than between the jack and a boule against it, 4.7 cm.
  touching = 0.02;
export const isSame = (a, b) => a.shoot === b.shoot && Math.hypot(a.x - b.x, a.z - b.z) < (a.shoot ? touching : close);
// The marks as drawn: those of teammates who agree become one, with their first names. That of the thrower keeps its
// place. Alone, `me` reads no name, and the thrower no text: they know what they have just marked.
// The jack reads « Tir au but ! », for everyone.
export function gather(pings, { turn, me, nameOf, goal }) {
  const groups = [];
  for (const p of [...pings].sort((a, b) => (b.seat === turn) - (a.seat === turn) || a.at - b.at)) {
    const group = groups.find(([first]) => isSame(first, p));
    if (group) group.push(p);
    else groups.push([p]);
  }
  return groups.map((all) => {
    const [first] = all,
      own = first.seat === turn,
      aimed = !!goal && first.shoot && isSame(first, { x: goal.x, z: goal.z, shoot: true }),
      names = all.map((p) => nameOf(p.seat)),
      who = names.join(" + "),
      told = names.length > 2 && who.length > 24 ? `${names[0]} + ${names.length - 1}` : who,
      what = aimed ? "Tir au but !" : own ? (all.length > 1 ? "On" : "Je") + (first.shoot ? " tire là" : " joue ici") : first.shoot ? "Tire là" : "Donne ici";
    return {
      ...first,
      at: Math.max(...all.map((p) => p.at)),
      text: all.length > 1 || first.seat !== me ? told + " · " + what : own && !aimed ? "" : what,
      goal: aimed,
    };
  });
}
