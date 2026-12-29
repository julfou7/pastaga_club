// The slow motion, asked for like a challenge in tennis: after a shot, a player asks to see it again. It only shows:
// neither the score nor the boules change. Online, everybody sees the same pictures and the game waits. `g.replays`: how
// many each player has asked for, by seat: a team shares its three. `g.replay`: the shot seen again, { id, by }. Both are absent until someone asks.
import { between } from "./film.mjs";
import { reliefOf } from "./ground.mjs";
import { isShot, tuning } from "./physics.mjs";
import { isLaidOut } from "./solo.mjs";

export const perTeam = 3; // shared by the teammates, for a whole game
export const askTime = 4000; // ms to ask, once the boules have stopped
export const replayTime = 9000; // ms on screen, the same for everybody

// What is left to the team of this seat. Never below zero: in a game started when each player had three, a team may have used more.
export const replaysLeft = (g, seat) =>
  Math.max(0, perTeam - (g.replays ?? []).reduce((n, used, i) => n + (i % 2 === seat % 2 ? used : 0), 0));
// Whether the last throw was a shot that nobody has seen again yet. Not in the solo modes, nor with a child.
const isOpen = (g) =>
  !!g.last && g.last.k !== 3 && isShot(g.last.aim.style) && !isReplayed(g) && !g.kid && !g.tir && !isLaidOut(g);
export const mayReplay = (g, seat) => {
  const p = g.players[seat];
  return isOpen(g) && !!p && !p.bot && !p.kid && replaysLeft(g, seat) > 0;
};
// How long a computer that plays next leaves to ask, in ms.
export const waitOf = (g) => (g.players.some((_, i) => mayReplay(g, i)) ? askTime + 400 : 0);
export const isReplayed = (g) => !!g.last && g.replay?.id === g.last.id;
export function askReplay(g, seat) {
  g.replays = g.players.map((_, i) => (g.replays?.[i] ?? 0) + (i === seat ? 1 : 0));
  g.replay = { id: g.last.id, by: seat };
}

const sizeOf = (p) => (p.k === 3 ? 0.015 : 0.0375),
  flat = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
// What a shot did, from its film: `at`, the second and `spot`, the place to look at, `target`, the boule it was aimed at,
// and `text`, said during the slow motion. `move`: the throw, `sim`: `simulate(move, true)`.
export function detailOf(move, { frames, contacts, sounds, firstDrop, duration }) {
  const { aim, id, before } = move,
    target = before.reduce((a, p) => (!a || flat(p, aim) < flat(a, aim) ? p : a), null),
    hits = sounds.filter((s) => s.type === "hit" || s.type === "jack"),
    n = contacts.findIndex((pair) => pair.includes(id)),
    touch = n < 0 ? null : hits[n],
    // `y` is counted from the ground under each boule.
    relief = reliefOf(move.soil, move.origin, tuning.ground),
    high = (p) => (p.y ?? 0) + (relief ? relief(p.x, p.z) : 0),
    named = target?.k === 3 ? "le cochonnet" : "la boule",
    pair = (t) => {
      const list = between(frames, Math.max(0, Math.min(1, t / duration)));
      return [id, target?.id].map((i) => list.find((p) => p.id === i));
    };
  if (touch) {
    const other = contacts[n].find((i) => i !== id),
      result = { at: touch.t, spot: { x: touch.x, z: touch.z }, target };
    if (other !== target?.id)
      return { ...result, text: before.find((p) => p.id === other)?.k === 3 ? "Elle touche le cochonnet" : "Elle touche une autre boule que celle visée" };
    if (firstDrop && firstDrop.t < touch.t - 0.004) {
      const short = Math.max(0, flat(firstDrop, target) - 2 * sizeOf(target));
      return { ...result, text: `Elle tombe ${fmtCm(short)} avant, puis touche ${named}` };
    }
    // How far from the middle: the gap between the way of the boule and the centre of the other.
    const [a] = pair(touch.t - 0.03),
      [b] = pair(touch.t - 0.01),
      way = Math.hypot(b.x - a.x, b.z - a.z) || 1,
      aside = Math.abs((target.x - b.x) * (b.z - a.z) - (target.z - b.z) * (b.x - a.x)) / way;
    return { ...result, text: aside < 0.005 ? "En plein fer, pile au milieu" : `${aside < 0.04 ? "En plein fer" : "Sur le côté"}, à ${fmtCm(aside)} du milieu` };
  }
  // A miss: the moment when it was the closest, and what was missing.
  let best = { gap: Infinity, at: firstDrop?.t ?? duration / 2, spot: aim };
  if (target)
    for (let i = 0; i <= frames.length * 2; i++) {
      const at = (i / (frames.length * 2)) * duration,
        [p, q] = pair(at);
      if (!p || !q) continue;
      const gap = Math.hypot(p.x - q.x, high(p) - high(q), p.z - q.z) - sizeOf(p) - sizeOf(q);
      if (gap < best.gap - 1e-6) best = { gap, at, spot: { x: q.x, z: q.z } };
    }
  return { at: best.at, spot: best.spot, target, text: best.gap === Infinity ? "Elle passe à côté" : `Raté de ${fmtCm(Math.max(0, best.gap))}` };
}
const fmtCm = (m) => {
  const cm = m * 100;
  return cm < 100 ? cm.toFixed(cm < 10 ? 1 : 0).replace(".", ",") + " cm" : m.toFixed(2).replace(".", ",") + " m";
};
// The two looks, one after the other: `from` in ms on screen, and `keys`, [ms, second of the throw]. First level with the
// boules, slowest at the blow, then from above, to the end of the throw.
export function looksOf(at, duration) {
  const clip = (t) => Math.max(0, Math.min(duration, t));
  return [
    { name: "slow", from: 0, keys: [[0, at - 0.45], [1500, at - 0.06], [2900, at + 0.07], [4400, at + 0.5]].map(([ms, t]) => [ms, clip(t)]) },
    { name: "above", from: 4400, keys: [[4400, at - 0.3], [5300, at], [6200, at + 0.3], [7700, duration], [replayTime, duration]].map(([ms, t]) => [ms, clip(t)]) },
  ];
}
// Second of the throw on screen after `ms` of a look, then the other way round, or null for a moment it does not show.
export function timeAt({ keys }, ms) {
  const i = Math.max(1, keys.findIndex(([at]) => at >= ms));
  if (ms >= keys.at(-1)[0]) return keys.at(-1)[1];
  const [[a, s], [b, t]] = [keys[i - 1], keys[i]];
  return s + (t - s) * Math.max(0, Math.min(1, (ms - a) / (b - a)));
}
export function shownAt({ keys }, t) {
  for (let i = 1; i < keys.length; i++) {
    const [[a, s], [b, e]] = [keys[i - 1], keys[i]];
    if (e > s && t >= s && t <= e) return a + ((b - a) * (t - s)) / (e - s);
  }
  return null;
}
