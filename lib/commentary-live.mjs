// Ce que Dédé voit pendant que la boule roule. Le résultat du lancer est déjà connu : on cherche à
// quelle seconde, à l'écran, chaque chose devient visible. Voir docs/GAMEPLAY.md.
import { screenTime, slowExtra } from "./cameras.mjs";
import { durationFor, points } from "./game.mjs";
import { dist, gap, isShot, radius, simulate } from "./physics.mjs";

const every = 4; // une image sur quatre suffit, il y en a 120 par seconde
const near = 0.25; // il reste moins de 25 cm à rouler : on voit où la boule va s'arrêter
const glimpse = 0.3; // secondes pendant lesquelles une boule doit tenir le point pour qu'on le remarque
const setback = 0.3; // une boule courte ou longue d'au moins 30 cm

// Les moments d'un lancer, en secondes à l'écran depuis le départ de la boule.
export function playOf(g) {
  const { last } = g,
    { frames, sounds, duration, firstDrop } = simulate(last, true),
    slow = last.call === "carreau",
    shown = (durationFor(g) - 750 - (slow ? slowExtra : 0)) / 1000,
    touch = sounds.find((s) => s.type === "hit")?.t ?? null,
    impact = slow ? touch : null,
    onScreen = (t) => (screenTime(t, impact) * shown) / duration,
    timeOf = (i) => (i / Math.max(1, frames.length - 1)) * duration,
    team = last.actor % 2,
    thrown = (balls) => balls.find((p) => p.id === last.id);

  // Le chemin qui reste à la boule jouée, image par image.
  const left = Array(frames.length).fill(0);
  for (let i = frames.length - 2; i >= 0; i--) {
    const a = thrown(frames[i]), b = thrown(frames[i + 1]);
    left[i] = left[i + 1] + (a && b ? Math.hypot(a.x - b.x, a.z - b.z) : 0);
  }
  const within = (d) => onScreen(timeOf(left.findIndex((rest) => rest <= d)));

  let state, settled = 0, held = null, lost = null, exit = null, passed = null, closest = Infinity;
  const target = isShot(last.aim.style) && last.aim;
  for (let i = 0; i < frames.length; i += every) {
    const t = onScreen(timeOf(i)),
      mine = thrown(frames[i]),
      balls = frames[i].filter((p) => !p.out),
      jack = balls.find((p) => p.k === 3);
    if (mine?.out) exit ??= t;
    if (target && mine) {
      const d = dist(mine, target);
      if (d < closest) [closest, passed] = [d, t];
    }
    if (last.k === 3 || !jack) continue;
    // En l'air, une boule n'a encore le point sur personne.
    const down = balls.filter((p) => p.k === 3 || p.id !== last.id || p.y <= radius(p.k) + 0.01),
      { team: leader, n } = points({ balls: down }),
      now = `${leader} ${n}`;
    if (now !== state) [state, settled] = [now, t];
    const best = down.reduce((a, p) => (p.k !== 3 && (!a || gap(p, jack) < gap(a, jack)) ? p : a), null),
      rivals = down.some((p) => p.k !== 3 && p.player % 2 !== team);
    if (best?.id === last.id && rivals) held ??= t;
    else if (held != null) {
      lost = t - held >= glimpse ? { from: held, to: t } : lost;
      held = null;
    }
  }
  // Elle l'avait pour de bon, ou un partenaire l'a encore : rien n'est perdu.
  if (held != null || points(g).team !== 1 - team) lost = null;

  const mine = thrown(g.balls), jack = g.balls.find((p) => p.k === 3),
    depth = mine && jack ? dist(mine) - dist(jack) : 0;
  return {
    touch: touch == null ? null : onScreen(touch),
    drop: firstDrop ? onScreen(firstDrop.t) : 0,
    near: within(near),
    stop: within(0.01),
    over: onScreen(duration),
    settled, lost, exit, passed,
    depth: depth < -setback ? "court" : depth > setback ? "long" : null,
  };
}

const atStop = new Set(["serre", "biberon", "bec"]);
// La seconde où une réplique devient vraie pour celui qui regarde.
export function whenOf(g, moment, play) {
  const { touch, near, stop, over, settled, exit, passed } = play;
  if (g.tir) return moment === "trou" || moment === "trou-encore" ? passed + 0.2 : over + 0.2;
  if (moment === "bouchon") return over;
  if (moment === "dehors") return (exit ?? over) + 0.1;
  if (isShot(g.last.aim.style)) {
    if (moment.startsWith("trou")) return passed + 0.2;
    if (["reste", "tir-reprise", "gagne", "defense"].includes(moment)) return Math.max((touch ?? 0) + 0.5, settled + 0.1);
    return (touch ?? near) + 0.35;
  }
  return Math.max(settled, atStop.has(moment) ? stop : near) + 0.05;
}
