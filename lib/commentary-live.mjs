// Ce que Dédé voit pendant que la boule roule. Le résultat du lancer est déjà connu : on cherche à
// quelle seconde, à l'écran, chaque chose devient visible. Voir docs/GAMEPLAY.md.
import { screenTime, slowExtra } from "./cameras.mjs";
import { durationFor, points, verdictOn } from "./game.mjs";
import { dist, gap, isShot, radius, simulate } from "./physics.mjs";

const every = 4; // une image sur quatre suffit, il y en a 120 par seconde
const near = 0.25; // il reste moins de 25 cm à rouler : on voit où la boule va s'arrêter
const glimpse = 0.3; // secondes pendant lesquelles une boule doit tenir le point pour qu'on le remarque
const setback = 0.3; // une boule courte ou longue d'au moins 30 cm
// Le score s'affiche 0,75 s après l'arrêt de toutes les boules : le résultat se dit à cet instant.
export const reveal = 0.75;
// Le choc d'un tir sonne seul pendant ce temps, en secondes : Dédé ne réagit qu'ensuite, sans couvrir le carreau.
export const ring = 0.35;
// Durée des phrases dites pendant le vol ou la roulade, en secondes : elles finissent avant la suivante.
export const lasting = {
  "live-avance-1": 1.4,
  "live-avance-2": 1.3,
  "live-avance-3": 1.4,
  "live-belle-1": 2,
  "live-belle-2": 1,
  "live-derniere-1": 0.9,
  "live-derniere-2": 1.2,
  "live-derniere-3": 2.2,
  "live-freine-1": 1.4,
  "live-freine-2": 1.8,
  "live-freine-3": 1.3,
  "live-freine-4": 2.7,
  "live-tir-1": 1.2,
  "live-tir-2": 1.2,
  "live-tir-3": 1.2,
  "live-vient-1": 1.9,
  "live-vient-2": 1.8,
  "live-vient-3": 1.7,
  "live-vient-4": 1.1,
  "live-vient-5": 1.1,
  "live-vient-6": 1.2,
};

// Les moments d'un lancer, en secondes à l'écran depuis le départ de la boule.
export function playOf(g) {
  const { last } = g,
    { frames, sounds, contacts, duration, firstDrop } = simulate(last, true),
    slow = last.call === "carreau",
    shown = (durationFor(g) - verdictOn(g) - reveal * 1000 - (slow ? slowExtra : 0)) / 1000,
    touch = sounds.find((s) => s.type === "hit")?.t ?? null,
    impact = slow ? touch : null,
    onScreen = (t) => (screenTime(t, impact) * shown) / duration,
    timeOf = (i) => (i / Math.max(1, frames.length - 1)) * duration,
    team = last.actor % 2,
    thrown = (balls) => balls.find((p) => p.id === last.id),
    // Chaque choc et les deux boules qui se touchent. Les bruits de choc sont notés dans le même ordre.
    blows = sounds.filter((s) => s.type === "hit" || s.type === "jack").map(({ t }, i) => ({ t: onScreen(t), ids: contacts[i] })),
    blow = (test) => blows.find(({ ids }) => test(ids))?.t ?? null,
    find = (id) => last.before.find((p) => p.id === id),
    adverse = (id) => find(id) && find(id).k !== 3 && find(id).player % 2 !== team,
    struck = blows.find(({ ids }) => ids.includes(last.id) && ids.some(adverse))?.ids.find(adverse),
    firsts = [...new Set(blows.flatMap(({ ids }) => ids.filter(adverse)))];

  // Le chemin qui reste à la boule jouée, image par image.
  const left = Array(frames.length).fill(0);
  for (let i = frames.length - 2; i >= 0; i--) {
    const a = thrown(frames[i]), b = thrown(frames[i + 1]);
    left[i] = left[i + 1] + (a && b ? Math.hypot(a.x - b.x, a.z - b.z) : 0);
  }
  const within = (d) => onScreen(timeOf(left.findIndex((rest) => rest <= d)));

  let state, settled = 0, held = null, lost = null, exit = null, passed = null, closest = Infinity;
  // Au fer, une raspaille se lance au sol, bien avant sa boule : elle n'est ratée qu'une fois passée devant.
  const target = isShot(last.aim.style) && (last.before.find((p) => p.id === last.raspe) ?? last.aim);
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
    // Le bouchon, la deuxième boule d'en face, puis ce que tape la boule chassée.
    jack: blow((ids) => ids.some((id) => find(id)?.k === 3)),
    second: firsts.length > 1 ? blow((ids) => ids.includes(firsts[1])) : null,
    bounce: struck == null ? null : blow((ids) => ids.includes(struck) && !ids.includes(last.id)),
    near: within(near),
    stop: within(0.01),
    over: onScreen(duration),
    settled, lost, exit, passed,
    depth: depth < -setback ? "court" : depth > setback ? "long" : null,
  };
}

// Un tir : ce qu'on voit au choc, et que Dédé dit une fois le choc entendu (`ring`). À qui est le point, repris ou laissé, ne se sait qu'une fois les boules posées.
export const atBlow = new Set(["carreau", "place", "palet", "double", "contre", "frappe", "chien", "casquette"]);
// Une boule pointée jugée sur sa place : elle doit être arrêtée.
const atStop = new Set(["serre", "biberon", "entame", "belle", "court", "manque", "nari"]);
// La seconde où une réplique devient vraie pour celui qui regarde.
export function whenOf(g, moment, play) {
  const { near, stop, over, settled, exit, passed, jack, second, bounce } = play,
    touch = play.touch ?? jack,
    shot = isShot(g.last.aim.style),
    heard = (blow) => (blow == null ? over : blow + ring);
  if (moment === "contre") return heard(bounce ?? touch);
  if (moment === "double") return heard(second ?? touch);
  if (atBlow.has(moment)) return heard(touch);
  if (moment.startsWith("trou")) return passed ?? over;
  if (g.tir) return over + reveal; // les points du tir
  if (moment === "bouchon") return shot ? heard(jack) : (jack ?? over);
  if (moment === "dehors") return exit ?? over;
  if (moment === "bec" || shot) return Math.max(touch == null ? 0 : heard(touch), settled);
  return Math.max(settled, atStop.has(moment) ? stop : near);
}

// Ce qui attend son tour se tait quand un joueur dose, ou quand une autre partie commence. Une nouvelle mène laisse
// finir le résultat et la marque : un joueur pressé appuie sur « Continuer » avant de les avoir entendus.
export const dropsWaiting = (g, charging) => Boolean(charging) || (!g.last && g.round <= 1);
