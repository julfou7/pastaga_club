// The players are introduced in front of the terrain while it loads: what the screen says, and when it goes.
// Drawn by app/Intro.jsx. See docs/GAMEPLAY.md.
import { hasRole, isDuel, levels as botLevels, levelOf } from "./game.mjs";
import { isLaidOut } from "./solo.mjs";
import { levels } from "./collection.mjs";
import { statsOf } from "./stats.mjs";

// Shortest time on screen, in ms, to be able to read. A touch goes on as soon as the terrain is there.
export const shortest = { online: 4000, local: 2500, kid: 1200, plain: 500 };
// Longest time, in ms, whatever has arrived. Alone, nobody waits. `server`: how long a computer and the clock wait for
// the others, from the start of the game: the reel of the terrains (7 s at most) may come first.
export const longest = { online: 12000, local: 30000, server: 20000 };
export const slowAfter = 6000; // the player can then enter without waiting for the scenery
export const formShown = 5; // latest results shown

// What the screen shows: the two sides at the start of a game ("match"), faces for a child ("kid"), or only the
// terrain ("plain"), for a game on one's own or one that is already under way.
export function kindOf(g, child) {
  if (child) return "kid";
  return g.tir || isLaidOut(g) || g.last || g.round > 1 || !["jack", "play"].includes(g.phase) ? "plain" : "match";
}
// Whether it is time to show the terrain. `settled`: everything is there. `loaded`: the terrain at least exists.
// `passed`: the player asked to go on.
export function rises({ elapsed, settled, loaded, passed, least, most }) {
  if (!loaded) return false;
  if (settled) return passed || elapsed >= least;
  return elapsed >= most || (passed && elapsed >= slowAfter);
}

const share = (n, all) => (all ? Math.round((100 * n) / all) : null);
// The figures compared, with how to say them. A smaller gap is better.
const figures = {
  won: { name: "Gagnées", unit: " %", of: (s) => share(s.wins, s.games) },
  hits: { name: "Tirs réussis", unit: " %", of: (s) => share(s.hits, s.shots) },
  gap: { name: "Écart au but", unit: " cm", low: true, of: (s) => (s.points ? Math.round(s.gap / s.points / 10) : null) },
};
const told = (value, unit = "") => (value == null ? "–" : value + unit);
// The one figure that matters for each role: pointeur, milieu, tireur.
const main = ["gap", "won", "hits"];

// Everything said about one player. `own`: figures kept on this device, for its player. `rival`: their record with this
// player. `mate`: they play on the same side.
function card(g, i, { own, rival, mate }) {
  const p = g.players[i],
    base = { i, name: p.name, bot: !!p.bot, kid: !!p.kid, role: hasRole(g, i) ? p.kit : null };
  if (p.kid) return base;
  if (p.bot) return { ...base, level: "Niveau " + botLevels[p.standIn ? "club" : levelOf(g.level)].name };
  const stats = statsOf(own ?? p.stats),
    figure = figures[main[base.role ?? 1]],
    [won, lost] = (rival && (mate ? rival.together : isDuel(g) ? null : rival.against)) || [0, 0];
  return {
    ...base,
    rank: levels[p.level - 1] ?? null,
    stats,
    form: [...stats.form].slice(-formShown),
    // Nothing to say about someone who has not finished an online game yet.
    figure: stats.games ? { name: figure.name, text: told(figure.of(stats), figure.unit) } : null,
    met: won + lost ? { won, lost, mate } : null,
  };
}
// The poster of the match. `me`: seat of this player, `own`: their figures, `rivals`: their record with each seat.
export function posterOf(g, { me, own, rivals }) {
  const sides = [0, 1].map((t) =>
    g.players.flatMap((p, i) =>
      p && i % 2 === t ? [card(g, i, { own: i === me ? own : null, rival: i === me ? null : rivals?.[i], mate: me >= 0 && i % 2 === me % 2 })] : [],
    ),
  );
  const [[a], [b]] = sides,
    duel = isDuel(g) && !!a.stats && !!b.stats;
  if (!duel) return { sides, rows: null, record: null };
  // One against one, between two people: a comparison line by line. `best`: the side that does better, or -1.
  const line = (name, x, y, unit, low) => ({
    name,
    values: [told(x, unit), told(y, unit)],
    best: x == null || y == null || x === y ? -1 : x > y === !low ? 0 : 1,
  });
  const rival = me >= 0 && rivals?.[1 - me],
    [won, lost] = rival?.duel ?? [0, 0];
  return {
    sides,
    rows: [
      line("Niveau", a.rank?.n, b.rank?.n),
      // Without a finished game on either side, there is nothing to compare.
      ...(a.stats.games || b.stats.games
        ? Object.values(figures).map(({ name, unit, low, of }) => line(name, of(a.stats), of(b.stats), unit, low))
        : []),
    ],
    // Games won by each side, in the order of the screen. Null when one of the two has no nickname.
    record: rival ? (me === 0 ? [won, lost] : [lost, won]) : null,
  };
}
