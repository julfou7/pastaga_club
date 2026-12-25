// What a player did in the games they finished. Everything counted here comes from boules thrown by
// the person, never by the computer in their place. Documented in docs/GAMEPLAY.md.
import { limits } from "./calls.mjs";
import { dist, gap, isShot } from "./physics.mjs";

const counts = [
  "games", "wins", "boules",
  "shots", "hits", // shots, and those that drove an opposing boule away
  "points", "gap", // pointed boules that stayed on the ground, and the sum of their gaps to the jack, in mm
  "carreaux", "biberons",
  "given", "taken", // Fannys
];
const most = 1e9; // beyond it, a number sent by a device makes no sense
const kept = 10; // latest games shown
const whole = (n) => (Number.isInteger(n) && n > 0 ? Math.min(n, most) : 0);
// Reads what a device or the account kept. `form`: latest games, V or D, the newest at the end.
// `since`: day of the first game counted, null before it.
export function statsOf(raw) {
  const { form, since } = raw ?? {};
  return {
    ...Object.fromEntries(counts.map((key) => [key, whole(raw?.[key])])),
    form: typeof form === "string" && /^[VD]*$/.test(form) ? form.slice(-kept) : "",
    since: Number.isSafeInteger(since) && since > 0 ? since : null,
  };
}
// Two devices of one account: the one that played the most is the latest, as for the experience.
export const isAhead = (a, b) => a.boules > b.boules;

// Adds one throw to the deeds of its player.
export function tally(deeds, { actor, id, aim, before }, { end }) {
  const add = (key, n = 1) => (deeds[key] = (deeds[key] ?? 0) + n);
  const at = (i) => end.find((p) => p.id === i);
  if (isShot(aim.style)) {
    add("shots");
    const driven = (p) => !at(p.id) || dist(p, at(p.id)) > limits.driven;
    if (before.some((p) => p.k !== 3 && p.player % 2 !== actor % 2 && driven(p))) add("hits");
    return;
  }
  const thrown = at(id),
    jack = end.find((p) => p.k === 3);
  if (!thrown || !jack) return;
  add("points");
  add("gap", Math.max(0, Math.round(1000 * gap(thrown, jack))));
}
// Sums the deeds of one or several players of the game in progress.
function figuresOf(list) {
  const all = list.filter(Boolean),
    total = (read) => all.reduce((n, one) => n + (read(one) ?? 0), 0),
    points = total((d) => d.points),
    great = (id) => total((d) => d.calls[id]);
  return {
    boules: total((d) => d.boules),
    shots: total((d) => d.shots),
    hits: total((d) => d.hits),
    points,
    // Mean gap to the jack in metres, or null before the first pointed boule.
    gap: points ? total((d) => d.gap) / points / 1000 : null,
    carreaux: great("carreau"),
    biberons: great("biberon"),
  };
}
// Figures of one seat. The computer that took the place of a person has its own.
export const liveOfPlayer = (g, i) => figuresOf([(g.players[i].bot ? g.botDeeds : g.deeds)?.[i]]);
// Figures of the game in progress for the side `t`, all its players together.
export function liveOf(g, t) {
  return {
    ...figuresOf(g.players.flatMap((_, i) => (i % 2 === t ? [g.deeds?.[i], g.botDeeds?.[i]] : []))),
    best: g.history.reduce((n, one) => (one.team === t ? Math.max(n, one.n) : n), 0),
  };
}
// The figures after a finished game. Precision shooting and the daily challenge have their own.
export function withGame(stats, g, i, now = Date.now()) {
  const deeds = g.deeds?.[i];
  if (g.tir || g.defi || g.phase !== "won" || !deeds?.boules) return stats;
  const won = g.lead === i % 2,
    fanny = g.score[won ? 1 - (i % 2) : i % 2] === 0;
  const more = {
    ...deeds,
    games: 1,
    wins: +won,
    carreaux: deeds.calls.carreau,
    biberons: deeds.calls.biberon,
    given: +(won && fanny),
    taken: +(!won && fanny),
  };
  return statsOf({
    ...Object.fromEntries(counts.map((key) => [key, stats[key] + (more[key] ?? 0)])),
    form: stats.form + (won ? "V" : "D"),
    since: stats.since ?? now,
  });
}
