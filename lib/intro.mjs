// The players are introduced in front of the terrain while it loads: what the screen says, and when it goes.
// Drawn by app/Intro.jsx. See docs/GAMEPLAY.md.
import { crewOf, hasRole, isDraw, isDuel, levels as botLevels, levelOf, lineup, roleOf, shareOf } from "./game.mjs";
import { bringerOf, faceOf, jacketOf } from "./jacks.mjs";
import { isLaidOut } from "./solo.mjs";
import { isBag, usualBag } from "./bags.mjs";
import { levels } from "./collection.mjs";
import { players } from "./joueurs.mjs";
import { isCup } from "./tournoi.mjs";
import { statsOf } from "./stats.mjs";

// Shortest time on screen, in ms, to be able to read. A touch goes on as soon as the terrain is there.
// `again`: a return game on the same terrain, only there for the draw.
export const shortest = { online: 5500, local: 4200, again: 4000, kid: 1200, plain: 500 };
// The coin of the draw: how long it turns, then how long the result stays, in ms. It leaves so that both fit in the
// shortest time, whatever is still loading.
export const coin = { spin: 1500, rest: 2000 };
// Where the coin is after `elapsed` ms on a screen that lasts `least`: "" in hand, "spin", then "landed".
// Without animations (`calm`), the result comes at once when it would have left.
export function coinAt(elapsed, least, calm) {
  const leaves = least - coin.spin - coin.rest;
  return elapsed < leaves ? "" : calm || elapsed >= leaves + coin.spin ? "landed" : "spin";
}
// The roles drawn before a tournament, found out on the poster, before the coin: when the names of the roles start to turn,
// how long they do, then how long the result stays alone, in ms. All of it is added to the shortest time.
export const lots = { wait: 700, spin: 2000, rest: 1800 };
export const isLot = (g) => g.lot === "drawn";
export const lotTime = lots.wait + lots.spin + lots.rest;
// Where that draw is: "spin", then "landed". Without animations (`calm`), nothing turns: the roles are only awaited.
export const lotAt = (elapsed, calm) => (elapsed >= lots.wait + lots.spin ? "landed" : elapsed >= lots.wait && !calm ? "spin" : "wait");
// The draw, as the server or this device made it: the side that won, and who throws the jack for it.
export const drawOf = (g) => ({ team: g.startTurn % 2, name: g.players[g.startTurn].name });
// The two faces of the coin: the jack each team would throw, the one of the team that won being the real one.
export const coinJacks = (g) =>
  [0, 1].map((t) => faceOf(t === g.startTurn % 2 ? g : { map: g.map, but: jacketOf({ players: g.players, startTurn: lineup(g, t)[0] }) }));
// The jack that will be thrown: its picture, its name, and whose it is for the player in seat `me`.
export function jackOf(g, me) {
  const face = faceOf(g),
    seat = bringerOf(g),
    { name } = g.players[seat] ?? {};
  // A drink left out for a child is nobody's: see `jacketOf`.
  const whose =
    seat < 0 || (g.players[seat].but ?? "but-terrain") !== (g.but ?? "but-terrain") ? "le cochonnet"
    : seat === g.startTurn ? "son cochonnet"
    : seat === me ? "ton cochonnet"
    : `le cochonnet ${/^[aeiouhàâéèêëîïôöùû]/i.test(name) ? "d’" : "de "}${name}`;
  return { key: face.key, name: face.name, whose };
}
// Whether a game that starts on a terrain already on screen brings the curtain down again, for the draw. A child has none.
export const isRedrawn = (g, child) => !child && isDraw(g);
// Longest time, in ms, whatever has arrived. Alone, nobody waits. `server`: how long a computer and the clock wait for
// the others, from the start of the game: the reel of the terrains (7 s at most) may come first.
// `again`: the same for a return game on the same terrain, where there is nothing to load.
export const longest = { online: 12000, local: 30000, server: 20000, again: 6000 };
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

// What a player brings, put forward on the poster: their boules, as many as they throw in a mène, three at most, and
// their bag, the usual one in a game started before the bags. Only cast computers bring one.
export const mostBoules = 3;
export const kitOf = (g, i) => ({
  boules: crewOf(g, i % 2) ? Math.min(mostBoules, shareOf(g, i % 2)) : 0,
  bag: isBag(g.players[i].sac) ? g.players[i].sac : g.players[i].bot ? null : usualBag,
});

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
    base = { i, name: p.name, bot: !!p.bot, kid: !!p.kid, role: hasRole(g, i) ? roleOf(p) : null };
  if (p.kid) return base;
  // In a tournament, each computer has a level and a way of its own.
  if (p.bot && isCup(g)) return { ...base, stars: players[p.name].stars, note: players[p.name].note };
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
