// Pourquoi une boule a raté : la donnée, la force, la ligne, une boule sur le passage ou le sol. On rejoue
// le lancer en corrigeant une seule chose à la fois. Si une seule correction le sauve, c'est la cause.
// Sinon, null : dans le doute, Dédé se tait. Rien ici ne choisit une phrase. Voir docs/GAMEPLAY.md.
import { settle, zoneAt } from "./ground.mjs";
import { isRaspe } from "./calls.mjs";
import { dist, isShot, radius, simulate, sweetSpot, tuning } from "./physics.mjs";

const saved = 0.4, // part de l'écart qui reste, au plus, quand la bonne chose est corrigée
  near = 0.3; // m : ou bien la boule finit si près que personne ne parlerait de raté

const perfect = ({ k, aim }) => ({ ...aim, line: 0, error: sweetSpot(k, aim.style, dist(aim)) });
// Le sol sans ses cailloux, sans ses pentes, ou ni dur ni mou. Les vagues du terrain restent les mêmes.
const without = {
  caillou: (set) => ({ ...set, stone: 0, hop: { ...set.hop, give: 0, big: Infinity } }),
  pente: (set) => ({ ...set, lean: [0, 0], fold: undefined, pit: undefined, slope: 0 }),
  allure: (set) => ({ ...set, speed: 1, bounce: 1, zones: undefined }),
};

function pointed(last, bouchon) {
  const { id, k, aim, soil, before } = last,
    // L'écart au bouchon tel qu'il était. Une boule sortie est loin de tout.
    miss = (change) => {
      const mine = simulate({ ...last, ...change }).end.find((b) => b.id === id);
      return mine ? dist(mine, bouchon) : Infinity;
    },
    // Courte ou longue : négatif devant le bouchon, positif derrière.
    depth = (change) => {
      const mine = simulate({ ...last, ...change }).end.find((b) => b.id === id);
      return mine ? dist(mine) - dist(bouchon) : 0;
    },
    wrong = miss({}),
    fixes = (change) => miss(change) <= Math.max(near, saved * wrong),
    clean = perfect(last);
  // Même bien dosée, sur un sol sans piège et sans personne devant, elle finissait loin.
  const alone = { aim: clean, soil: undefined, before: before.filter((b) => b.k === 3) };
  if (!fixes(alone)) return depth(alone) * depth({}) > 0 ? "donnee" : null;
  const ground = soil && settle(soil, tuning.ground),
    found = [
      fixes({ aim: { ...aim, error: clean.error } }) && "force",
      fixes({ aim: { ...aim, line: 0 } }) && "ligne",
      fixes({ before: before.filter((b) => b.k === 3) }) && "passage",
      ...(ground ? Object.entries(without) : []).map(([what, change]) => fixes({ soil: { ...soil, set: change(ground) } }) && what),
    ].filter(Boolean);
  if (found.length !== 1) return null;
  if (found[0] !== "allure") return found[0];
  const { x, z } = simulate(last).firstDrop ?? aim;
  return zoneAt(soil, last.origin, tuning.ground, x, z) === "soft" ? "mou"
    : ground.speed > 1.1 ? "rapide" : ground.speed < 0.97 ? "lent" : null;
}

// Un tir au fer qui n'a rien touché : devant, par-dessus ou à côté de la boule visée.
function shot(last) {
  const { aim, before, k } = last,
    target = before.filter((b) => b.k !== 3).sort((a, b) => dist(a, aim) - dist(b, aim))[0],
    { firstDrop } = simulate(last);
  if (!target || !firstDrop || dist(target, aim) > near) return null;
  const length = dist(target),
    along = (firstDrop.x * target.x + firstDrop.z * target.z) / length - length,
    aside = Math.abs(firstDrop.x * target.z - firstDrop.z * target.x) / length,
    wide = radius(k) + radius(target.k);
  if (aside > wide) return Math.abs(along) < 0.4 ? "ligne" : null;
  return along < -wide ? "devant" : along > 0 ? "dessus" : null;
}

// Une cause pour le dernier lancer, qui vient d'être raté. `jack` : le bouchon avant le lancer.
export function causeOf({ last }) {
  const bouchon = last?.before.find((b) => b.k === 3);
  if (!bouchon || last.k === 3 || !Number.isFinite(dist(last.aim))) return null;
  if (last.aim.style === 2) return last.hit || isRaspe(last) ? null : shot(last);
  return isShot(last.aim.style) ? null : pointed(last, bouchon);
}
