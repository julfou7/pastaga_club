// Stats shown as on television while another person, an opponent or a teammate, gets ready online. Each device chooses its own, from what the
// state of the game already says. Shown by app/OnAir.jsx, said by `say.figure` (lib/commentary.mjs). See docs/GAMEPLAY.md.
import { figuresOf } from "./boards.mjs";
import { goalOf } from "./game.mjs";
import { formShown } from "./intro.mjs";
import { maps } from "./maps.mjs";
import { chancesPath, isRated } from "./odds.mjs";
import { isLaidOut } from "./solo.mjs";
import { statsOf } from "./stats.mjs";

// `after`: ms of waiting before a stat. `lasts`: ms on screen. `every`: throws between two.
export const airTiming = { after: 4000, lasts: 9000, every: 3 };
// Boules, or games, needed before a figure means something: in this game, in the past, and latest results.
const least = { now: 3, past: 15, form: 3, mene: 3, menes: 2 };
// Kinds that look alike: one follows another only when nothing else is left.
const family = { usualShots: "past", usualGap: "past", form: "past", carreaux: "great", best: "great" };
const familyOf = ({ kind }) => family[kind] ?? kind;

// Whether the player in the seat `me` waits for another person to throw a boule. A hall has its own boards.
export const isAwaited = (g, me, away) => {
  const p = g.players[g.turn];
  return me >= 0 && g.phase === "play" && !g.tir && !isLaidOut(g) && !g.kid && !maps[g.map]?.indoor &&
    g.turn !== me && !!p && !p.bot && !p.kid && !away?.[g.turn];
};
// Everything true and worth showing about whoever plays. `rivals`: the records of `me` with each seat (lib/rivals.mjs).
export function statsNow(g, { me, rivals } = {}) {
  const i = g.turn,
    { stats } = g.players[i],
    past = statsOf(stats),
    duel = g.size === 1 && rivals?.[i]?.duel,
    menes = (g.history ?? []).filter(({ n }) => n > 0).length,
    late = Math.max(...g.score) >= goalOf(g.goal) * 0.6;
  return [
    ...figuresOf(g, i, { least: least.now, mene: least.mene }),
    menes >= least.menes && isRated(g) && { kind: "chances", path: chancesPath(g), once: `chances-${late ? "late" : "early"}` },
    past.shots >= least.past && { kind: "usualShots", rate: past.hits / past.shots, shots: past.shots },
    past.points >= least.past && { kind: "usualGap", gap: past.gap / past.points / 1000, points: past.points },
    past.form.length >= least.form && { kind: "form", form: past.form.slice(-formShown) },
    duel && duel[0] + duel[1] > 0 && { kind: "duel", won: duel[0], lost: duel[1] },
  ]
    .filter(Boolean)
    .map((one) => ({ seat: i, me, once: `${one.kind}-${one.kind === "best" ? i % 2 : i}`, ...one }));
}
// Remembers what a game has shown. `pick` gives the next stat, or null: never twice the same, never two in a row that
// look alike if it can be helped, and those seen least first.
export function createAir(random = Math.random) {
  const shown = new Set(),
    seen = {};
  let latest = -Infinity,
    before;
  return (g, more) => {
    if (!g.last || g.last.id - latest < airTiming.every) return null;
    const rank = (one) => (seen[familyOf(one)] ?? 0) + (familyOf(one) === before ? 100 : 0),
      [one] = statsNow(g, more)
        .filter(({ once }) => !shown.has(once))
        .map((one) => [rank(one), random(), one])
        .sort((a, b) => a[0] - b[0] || a[1] - b[1])
        .map(([, , one]) => one);
    if (!one) return null;
    shown.add(one.once);
    before = familyOf(one);
    seen[before] = (seen[before] ?? 0) + 1;
    latest = g.last.id;
    return one;
  };
}
