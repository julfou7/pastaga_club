// Le mauvais choix flagrant : pointer quand il fallait tirer, rouler dans un passage bouché, tirer
// une boule qui ne gêne personne. On juge la situation d'avant le lancer, jamais son résultat.
// Dans le doute, null. Les seuils sont expliqués et mesurés dans docs/GAMEPLAY.md.
import { isLaidOut } from "./solo.mjs";
import { caller, jack, laneBlocked, points, ranking, remaining, roleOf } from "./game.mjs";
import { dist, isShot, landing, simulate, sweetSpot } from "./physics.mjs";

export const plain = {
  tight: 0.1, // m : une boule adverse si près du bouchon ne se reprend presque pas au point
  far: 0.7, // m : une boule adverse si loin se reprend au point
  own: 0.35, // m : la nôtre, qui prend le point si celle d'en face s'en va
  reach: 9, // m : au-delà, un tir n'est évident pour personne
  lobbed: 0.7, // part des portées bien dosées qui prennent le point, quand aucune boule roulée n'y arrive
  long: 9, // m : au-delà, une portée est trop dispersée pour être un meilleur choix
};
// La partie telle que le joueur l'a trouvée.
export function beforeThrow(g) {
  const { last } = g,
    left = [...g.left];
  left[last.actor]++;
  return { ...g, balls: last.before, left, turn: last.actor, phase: "play", result: null };
}
// La boule jouée a-t-elle poussé une autre boule que le bouchon ?
const bumped = ({ balls, last }) =>
  last.before.some((b) => {
    const now = balls.find((p) => p.id === b.id);
    return b.k !== 3 && (!now || dist(now, b) > 0.02);
  });
// Part des lancers bien dosés qui prennent le point : on fait varier la direction et la longueur.
const tries = [-0.04, 0, 0.04].flatMap((side) => [-0.12, 0, 0.12, 0.24].map((long) => [side, long]));
function takes(g, style) {
  const { last, players, turn } = g,
    { kit: k } = players[turn],
    j = jack(g),
    len = dist(j);
  let good = 0;
  for (const [side, long] of tries) {
    const target = {
        x: j.x * (1 + long / len) + (side * j.z) / len,
        z: j.z * (1 + long / len) - (side * j.x) / len,
      },
      spot = landing(k, style, target),
      aim = { ...spot, style, line: 0, error: sweetSpot(k, style, dist(spot)) },
      // Un sol plat : personne ne peut reprocher un caillou.
      { end } = simulate({ before: g.balls, actor: turn, k, aim, origin: last.origin, id: last.id, soil: null });
    if (points({ balls: end }).team === turn % 2) good++;
  }
  return good / tries.length;
}
// « pointe » : il fallait tirer. « tire » : ce n'était pas la peine. « roule » : il fallait plomber.
export function badChoice(g) {
  const { last } = g;
  if (!last || last.k === 3 || last.fault || g.tir || isLaidOut(g) || g.players[last.actor].bot) return null;
  // Personne ne reproche un choix à un enfant : c'est le jeu qui le propose.
  if (g.players[last.actor].kid) return null;
  const was = beforeThrow(g),
    team = last.actor % 2,
    held = points(was),
    order = ranking(was),
    mine = order.find((p) => p.team === team),
    [rival, next] = order.filter((p) => p.team !== team);
  // Sans le point en face, pointer ou tirer se discute toujours.
  if (!rival || held.team !== 1 - team) return null;
  if (isShot(last.aim.style)) return held.n === 1 && rival.d >= plain.far ? "tire" : null;
  // Un pointeur n'a pas à tirer, et dans une équipe, il laisse ça au tireur.
  if (roleOf(was.players[last.actor]) > 0 && caller(was, true, team) === last.actor &&
      rival.d < plain.tight && dist(rival) < plain.reach &&
      mine?.d < plain.own && !(next?.d < mine.d) && remaining(was, 1 - team) <= remaining(was, team))
    return "pointe";
  // Le calcul coûte une vingtaine de lancers simulés : seulement quand la boule a vraiment buté.
  if (last.aim.style !== 1 && dist(jack(was)) < plain.long && points(g).team !== team && bumped(g) &&
      laneBlocked(was, last.aim.style) && !takes(was, last.aim.style) && !takes(was, 0) && takes(was, 1) >= plain.lobbed)
    return "roule";
  return null;
}
