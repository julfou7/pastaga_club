import { statsOf, tally, withGame } from "./stats.mjs";
import {
  clamp,
  dist,
  gap,
  simulate,
  legalAim,
  strain,
  sweetSpot,
  landing,
  reread,
  tuning,
  radius,
  isShot,
} from "./physics.mjs";
import { hitOdds, missOf, placeOdds, short, shortOdds } from "./plan.mjs";
import { callFor, calls, prized, rolledTo } from "./calls.mjs";
import { crown } from "./souvenirs.mjs";
import { circleAt, home, nextCircle, tracing } from "./circle.mjs";
import { faultOf, headTo, missesOf, placing, spotAt, thrownAt } from "./jack.mjs";
import { anyMap, drawMap, mapChoiceOf } from "./maps.mjs";
import { peak } from "./recap.mjs";
import { layRing } from "./news.mjs";
import { castMulti, equipCast } from "./multi-cast.mjs";
import { jacketOf } from "./jacks.mjs";
import { ringOwner } from "./rings.mjs";
import { holesOf } from "./holes.mjs";
import { boardsOf, newSoil, settle, soilOf, stonesOf } from "./ground.mjs";
import { slowExtra } from "./cameras.mjs";
import { askReplay, mayReplay } from "./replay.mjs";
import { performCent } from "./cent.mjs";
import { performDrill } from "./drill.mjs";
import { performTir, targetOf } from "./tir.mjs";
import { isLaidOut } from "./solo.mjs";
import { drawKidMap, isKid, kidMapOf, kidThrow } from "./kid.mjs";
import { moodOf, skillFor } from "./joueurs.mjs";
import { closeRound, dealRound, isCup, roundOf } from "./tournoi.mjs";
export const teams = ["Les Cigales", "Les Fadas"];
// One against one, the first names replace the names of the teams. The precision shooting and the
// daily challenge have their own screens.
export const isDuel = (g) => g.size === 1 && !g.tir && !isLaidOut(g);
export const sideName = (g, t) => (isDuel(g) && g.players[t]?.name) || teams[t];
export const bots = [
  "Marius",
  "Fanny",
  "Jo le Bar",
  "Zézette",
  "Tonton Jo",
  "Nine",
];
export const colors = ["#1283e9", "#ef572b"];
export const bot = (i) => ({
  name: bots[i],
  bot: true,
  kit: [0, 0, 2, 2, 1, 1][i],
});
// Formats, by players per team: name, boules of each player and roles of a team. A player's kit is
// also the role: 0 pointeur, 1 milieu, 2 tireur, in playing order. Alone, one points and shoots. They change
// together, see `roleOf`.
export const formats = {
  1: { name: "Tête-à-tête", boules: 3, roles: [1] },
  2: { name: "Doublette", boules: 3, roles: [0, 2] },
  3: { name: "Triplette", boules: 2, roles: [0, 1, 2] },
};
export const sizeOf = (n) => (Object.hasOwn(formats, n ?? "") ? Number(n) : 2);
export const rolesFor = (size) => formats[size].roles;
// Points that win the game, the default first. Absent from a game started before the choice existed.
export const goals = [13, 7];
// What the menu offers first: a full game in teams, a short one alone. A game without a goal is an old one: it goes on to 13.
export const usualGoal = (size) => (sizeOf(size) === 1 ? 7 : 13);
// Where a device keeps the goal picked by hand: one for the teams, one for one against one.
export const goalKey = (size) => (sizeOf(size) === 1 ? "goal" : "goal-equipe");
// The child mode, one against one, has its own, shorter.
export const kidGoal = 5;
// What the game is played to, as written under the score. In a tournament, where it stands: « Demi-finale en 13 ».
export const stageOf = (g) => (isCup(g) ? `${roundOf(g.cup).name} en ${goalOf(g.goal)}` : `Premier à ${goalOf(g.goal)}`);
export const goalOf = (n) => (goals.includes(n) || n === kidGoal ? n : goals[0]);
// Seconds given for the ring and for the jack, then for each boule, the same in every game (Julian, 2027-01-01).
export const paces = [60, 30];
// The time stops while a player moves the marker or runs a gauge, and this long (s) after. Online, where the others
// wait, a boule cannot stop it for more than `most` in all.
export const holding = { rest: 3, most: 30 };
// In the child mode there is all the time in the world: here, as long as a room lives. Among the others, a child keeps
// the long time. The trials on one's own have none, except the last of « Les 100 défis », which bring theirs.
export const turnTime = (g) =>
  g.kid ? 8 * 3600 : g.phase !== "play" || isKid(g) || g.tir ? paces[0] : isLaidOut(g) ? (g.cent && g.chrono) || paces[0] : paces[1];
// Least time left (s) to a player who takes the ring because the call has changed.
export const handOver = 15;
// From here on (s), the time left is shown in red.
export const hurry = (g) => (turnTime(g) < paces[0] ? 5 : 10);
// How well the computers play, from the easiest. Their settings are in `tuning.bots`.
export const levels = {
  apero: { name: "Apéro", note: "Pour débuter" },
  club: { name: "Club", note: "Classique" },
  national: { name: "National", note: "Costaud" },
};
// Absent from a game started before the choice existed.
export const levelOf = (id) => (Object.hasOwn(levels, id ?? "") ? id : "club");
// The computer standing in for a person, absent or gone, always plays at the usual level.
export const skillOf = (g, i) => {
  const { bot, standIn, name } = g.players[i];
  if (g.kid) return tuning.kid.bot;
  // In a tournament, each computer has its own way to play. The boule of someone out of time is a poor one: letting the
  // clock run must never be a good idea.
  if (isCup(g)) return bot && !standIn ? skillFor(name) : tuning.bots.apero;
  return tuning.bots[bot && !standIn ? levelOf(g.level) : "club"];
};
// Name of the chosen level, or null when no computer plays at it.
export const levelName = (g) =>
  !isCup(g) && g.players.some((p) => p?.bot && !p.standIn) ? levels[levelOf(g.level)].name : null;
// Boules of a team at the start of a mène.
export const boulesOf = (g) => g.size * formats[g.size].boules;
// Seats taken in a team. Between people only, one team may be a player short.
export const crewOf = (g, t) => g.players.filter((p, i) => p && i % 2 === t).length;
// The boules of a team are shared between its players, so both teams have as many.
export const shareOf = (g, t) => boulesOf(g) / crewOf(g, t);
// Alone in a team, one points and shoots, without a role.
export const hasRole = (g, i) => (g.phase === "lobby" ? g.size : crewOf(g, i % 2)) > 1;
// The players and boules of a game, in a few words: « 3 contre 2 · 2 et 3 boules chacun ».
export function crewText(g) {
  const [a, b] = [0, 1].map((t) => crewOf(g, t)),
    total = boulesOf({ size: Math.max(a, b) }),
    each = a === b ? total / a : `${total / a} et ${total / b}`;
  return `${a} contre ${b} · ${each} boules chacun`;
}
export const formatName = (g) => {
  const [a, b] = [0, 1].map((t) => crewOf(g, t));
  return g.gaps && a !== b ? `${a} contre ${b}` : formats[g.size].name;
};
// Give every seat of a team its own role. On a clash, people keep theirs before computers.
// The player `who` goes first when `wins` is true (picks a role), last otherwise (just arrived).
export function assignRoles(g, who = -1, wins = false) {
  const rank = (i) => (i === who ? (wins ? 0 : 3) : g.players[i].bot ? 2 : 1);
  for (const t of [0, 1]) {
    const free = new Set(rolesFor(g.gaps ? crewOf(g, t) : g.size));
    g.players
      .map((_, i) => i)
      .filter((i) => i % 2 === t && g.players[i])
      .sort((a, b) => rank(a) - rank(b) || a - b)
      .filter((i) => !free.delete(g.players[i].kit))
      .forEach((i) => {
        const [kit] = free;
        free.delete(kit);
        g.players[i] = { ...g.players[i], kit };
      });
  }
  return g;
}
// Role of a player: who points, who shoots, and in which order. It comes with its boules (`kit`), which set the gauges.
// An exchange during a game gives both: a tireur who becomes pointeur has the boules and the gauges of any pointeur
// (Julian, 2027-01-01). `p.role` only holds a role taken once the game is over: the boules just played stay those of
// the result, and `start` gives the others.
export const roleOf = (p) => p.role ?? p.kit;
function withRole(player, role) {
  const p = { ...player };
  delete p.role;
  return role === p.kit ? p : { ...p, role };
}
const withBoules = (player, kit) => withRole({ ...player, kit }, kit);
// Roles may change from one mène to the next, or once the game is over, for the return game.
// `g.plans` keeps, by team, who would play what: { id, by, kits: { seat: kit }, yes: [seats], no: seat }. Everyone who
// changes says yes or no, computers and children take what they get. `kits`: the roles, only named after the boules.
// `no`: who refused it, or took it back.
// Absent when nobody ever asked.
// Between two rounds of a tournament, a role is taken at once instead: `pickRole`.
export const mayChangeRole = (g, i) =>
  !(isCup(g) && g.phase === "won") && !g.kid && !g.tir && !isLaidOut(g) && (isLive(g) || g.phase === "end" || g.phase === "won") &&
  !!g.players[i] && !g.players[i].bot && !isKid(g, i) && hasRole(g, i);
// Seat of the teammate who has the role `kit`, or -1.
export const holderOf = (g, i, kit) => g.players.findIndex((p, n) => p && n !== i && n % 2 === i % 2 && roleOf(p) === kit);
// What the team of the player `i` is deciding, answered or not. Null once it is done or refused.
export const planOf = (g, i) => {
  const plan = g.plans?.[i % 2];
  return plan && plan.no == null ? plan : null;
};
export const refusedPlan = (g, i) => {
  const plan = g.plans?.[i % 2];
  return plan?.no != null ? plan : null;
};
// Seats of the players whose role changes with `kits`.
export const movedBy = (g, kits) => Object.keys(kits).map(Number).filter((i) => g.players[i] && roleOf(g.players[i]) !== kits[i]);
// Seats of the people whose answer is still awaited.
export const awaitedFor = (g, plan) =>
  movedBy(g, plan.kits).filter((i) => !plan.yes.includes(i) && !g.players[i].bot && !isKid(g, i));
export const isPlanAgreed = (g, plan) => !awaitedFor(g, plan).length;
// Role this player takes at the next mène, once everyone agreed, or null.
export const plannedKit = (g, i) => {
  const plan = planOf(g, i);
  return plan && isPlanAgreed(g, plan) && movedBy(g, plan.kits).includes(i) ? plan.kits[i] : null;
};
// The plan this player has to answer, or null.
export const planFor = (g, i) => {
  const plan = mayChangeRole(g, i) ? planOf(g, i) : null;
  return plan && awaitedFor(g, plan).includes(i) ? plan : null;
};
// Same roles as now, each one once: what a plan may ask for.
function kitsAsked(g, i, asked) {
  const crew = g.players.flatMap((p, n) => (p && n % 2 === i % 2 ? [n] : [])),
    sorted = (list) => [...list].sort().join();
  requireThat(
    asked && typeof asked === "object" && sorted(crew.map((n) => asked[n])) === sorted(crew.map((n) => roleOf(g.players[n]))),
    "Ces rôles n’existent pas dans ton équipe.",
  );
  return Object.fromEntries(crew.map((n) => [n, asked[n]]));
}
// `op.kits` proposes roles, knowing the plan `op.over`, if any. `op.yes` answers the plan `op.plan`: false also takes
// back what was proposed or agreed.
function planRoles(g, i, op) {
  requireThat(mayChangeRole(g, i), "Impossible de changer de rôle maintenant.");
  const t = i % 2,
    open = planOf(g, i);
  g.plans ??= [null, null];
  if (op.kits === undefined) {
    requireThat(open && open.id === op.plan, "Cette proposition n’est plus d’actualité.");
    requireThat(open.by === i || movedBy(g, open.kits).includes(i), "Ton rôle ne change pas.");
    if (op.yes !== true) {
      open.no = i;
      return;
    }
    if (!open.yes.includes(i)) open.yes.push(i);
  } else {
    const kits = kitsAsked(g, i, op.kits),
      same = open && Object.keys(kits).every((n) => open.kits[n] === kits[n]);
    // Two people had the same idea at once: it is a yes.
    if (same) {
      if (!open.yes.includes(i)) open.yes.push(i);
    } else {
      requireThat(!open || open.id === op.over, `${g.players[open?.by]?.name} vient de proposer autre chose.`);
      requireThat(movedBy(g, kits).length, "Ces rôles sont déjà les vôtres.");
      g.plans[t] = { id: newId(), by: i, kits, yes: [i] };
    }
  }
  if (!isLive(g)) applyPlans(g);
}
// Makes the changes everyone agrees on. The others keep waiting for an answer. A no is forgotten once the mène `starts`.
function applyPlans(g, starts) {
  g.plans?.forEach((plan, t) => {
    if (!plan) return;
    if (plan.no == null) {
      if (!isPlanAgreed(g, plan)) return;
      for (const i of movedBy(g, plan.kits)) g.players[i] = (g.phase === "won" ? withRole : withBoules)(g.players[i], plan.kits[i]);
    } else if (!starts) return;
    g.plans[t] = null;
  });
}
// Between two rounds of a tournament, the choice of the room is back: the player `i` takes the role `kit`, and their teammate the
// other one, or null leaves both to the draw. Whoever was ready says so again, knowing what has changed.
export function pickRole(g, i, kit) {
  requireThat(isCup(g) && g.phase === "won" && g.players[i] && !g.players[i].bot, "Impossible de changer de rôle maintenant.");
  requireThat(kit === null || kit === 0 || kit === 2, "Ce rôle n’existe pas dans ton équipe.");
  if (kit === null ? g.lot : !g.lot && roleOf(g.players[i]) === kit) return;
  if (kit === null) g.lot = true;
  else {
    delete g.lot;
    for (const n of [0, 2]) g.players[n] = { ...withRole(g.players[n], n === i ? kit : 2 - kit), wish: n === i ? kit : 2 - kit };
  }
  g.answers = g.answers?.map((yes, n) => (yes && n !== i ? null : yes));
}
// Moves the players: `order` gives, for each seat, the one its player comes from, or -1 if it stays free.
// Returned so that the room moves what it keeps for each seat too.
export function reseat(g, order) {
  g.players = order.map((i) => g.players[i] ?? null);
  g.host = order.indexOf(g.host);
  return order;
}
// Draws the teams again. They stay even, or one player apart.
export function drawTeams(g, random = Math.random) {
  const seated = g.players.flatMap((p, i) => (p ? [i] : []));
  for (let i = seated.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [seated[i], seated[j]] = [seated[j], seated[i]];
  }
  const first = random() < 0.5 ? 0 : 1,
    order = g.players.map(() => -1);
  seated.forEach((from, n) => (order[2 * (n >> 1) + ((n + first) % 2)] = from));
  reseat(g, order);
  // Everyone gets back the role they asked for, if a former teammate had it.
  g.players = g.players.map((p) => p && { ...p, kit: p.wish ?? p.kit });
  assignRoles(g);
  return order;
}
// True when the people seated can play without filling the free seats.
export const canGather = (g) => {
  const [a, b] = [0, 1].map((t) => crewOf(g, t));
  return a > 0 && b > 0 && Math.abs(a - b) < 2;
};
// Leaves the free seats out. The format follows the number of players: four people in a triplette
// play a doublette. Only a missing teammate leaves a gap.
function gather(g) {
  requireThat(canGather(g), "Équilibre les équipes : un joueur d’écart au plus.");
  const seated = [0, 1].map((t) => g.players.flatMap((p, i) => (p && i % 2 === t ? [i] : [])));
  g.size = Math.max(...seated.map((s) => s.length));
  g.gaps = true;
  return reseat(g, Array.from({ length: g.size * 2 }, (_, i) => seated[i % 2][i >> 1] ?? -1));
}
// Seats of a team, in playing order.
export const lineup = (g, t) =>
  g.players
    .map((_, i) => i)
    .filter((i) => i % 2 === t && g.players[i])
    .sort((a, b) => roleOf(g.players[a]) - roleOf(g.players[b]) || a - b);
// Where a boule of the player's turn starts to roll towards the jack `j`, in metres from the circle.
const rollsFrom = (g, j, style) => dist(landing(g.players[g.turn].kit, style, j));
// True when a boule lies where a rolling one would pass, between its landing spot and the jack.
export function laneBlocked(g, style = 0) {
  const j = jack(g),
    len = dist(j),
    from = rollsFrom(g, j, style) - 0.05;
  return g.balls.some((p) => {
    if (p.k === 3) return false;
    const along = (p.x * j.x + p.z * j.z) / len,
      aside = Math.abs(p.x * j.z - p.z * j.x) / len;
    return along > from && along < len - 0.08 && aside < 0.1;
  });
}
// Stones that a boule of the player's turn would roll over on its way to the jack.
export function laneStones(g, style = 0) {
  const j = jack(g),
    len = dist(j),
    from = rollsFrom(g, j, style);
  return stonesOf(soilOf(g), g.origin, tuning.ground).filter((s) => {
    const along = (s.x * j.x + s.z * j.z) / len,
      aside = Math.abs(s.x * j.z - s.z * j.x) / len;
    return along > from && along < len && aside < s.r + 0.03;
  }).length;
}
// Where a computer thinks of Rouler: a smooth ground, that does not lean.
function smooth(g) {
  const { slope, lean, zones } = settle(soilOf(g), tuning.ground);
  return slope <= 0.03 && !lean.some(Boolean) && !zones;
}
// What each way to point is worth for the player `i`, a computer: its chances to stop within `gap` (m) of the jack, from
// what lies on the way. The best comes first.
function pointChoices(g, i, gap, { low = true, skill = skillOf(g, i) } = {}) {
  const j = jack(g),
    seen = { ...g, turn: i },
    { kit } = g.players[i],
    // Stones are looked at, but nobody counts on a clean lane: half of what the whole ground has.
    bed = settle(soilOf(g), tuning.ground).stones * 0.0014,
    styles = low && smooth(g) && !laneBlocked(seen, 4) ? [0, 1, 4] : [0, 1];
  return styles
    .map((style) => {
      const roll = dist(j) - rollsFrom(seen, j, style),
        stones = g.kid || !soilOf(g) ? 0 : (bed * roll + laneStones(seen, style)) / 2;
      return { style, odds: (skill.taste?.[style] ?? 1) * placeOdds(skill, kit, style, dist(j), gap + 0.05, { stones, shut: laneBlocked(seen, style) }) };
    })
    .sort((a, b) => b.odds - a.odds);
}
// True when a boule or the jack lies in the way of a shot that comes down early and rolls to `target`.
export function pathBlocked(g, target) {
  const len = dist(target);
  return g.balls.some((p) => {
    if (p.id === target.id) return false;
    const along = (p.x * target.x + p.z * target.z) / len,
      aside = Math.abs(p.x * target.z - p.z * target.x) / len;
    return along > len - short.back - 0.2 && along < len && aside < radius(p.k) + radius(2) + 0.02;
  });
}
// The team of the person holding the device, or -1 when people on this device play for both.
export function myTeam({ game, me, local }) {
  if (!local) return me >= 0 ? me % 2 : -1;
  const [a, b] = [0, 1].map((t) =>
    game.players.some((p, i) => i % 2 === t && p && !p.bot),
  );
  return a === b ? -1 : a ? 0 : 1;
}
export const newId = () => Math.random().toString(36).slice(2, 12);
export const isLive = (g) => g.phase === "jack" || g.phase === "play";
export const jack = (g) => g.balls.find((p) => p.k === 3);
export const remaining = (g, t) =>
  g.left.reduce((n, x, i) => n + (i % 2 === t ? x : 0), 0);
// What everyone looks at: the jack, or the target circle in precision shooting (`g.tir`).
export const focusOf = (g) => (g.tir ? g.tir.spot : jack(g));
// Nobody holds the point in precision shooting: the jack is a target or an obstacle there.
export const ranking = (g) => {
  const j = !g.tir && jack(g);
  return j
    ? g.balls
        .filter((p) => p.k !== 3)
        .map((p) => ({ ...p, team: p.player % 2, d: gap(p, j) }))
        .sort((a, b) => a.d - b.d)
    : [];
};
// The null boules of the mène, in the order they were thrown. They have no distance and never count.
export const nullBoules = (g) =>
  (g.tir ? [] : (g.gone ?? []).filter((p) => p.k !== 3))
    .map((p) => ({ ...p, team: p.player % 2 }))
    .sort((a, b) => a.id - b.id);
export function points(g) {
  let r = ranking(g),
    first = r[0];
  if (!first) return { team: -1, n: 0 };
  const other = r.find((p) => p.team !== first.team);
  if (!other) return { team: first.team, n: r.length };
  // Sub-millimetre differences are carried through; a numerical tie counts as equality.
  const n = r.filter((p) => p.d < other.d - 1e-7).length;
  return { team: n ? first.team : -1, n };
}
export function lobby(size, map, goal, level) {
  return {
    phase: "lobby",
    size,
    map: mapChoiceOf(map),
    goal: goalOf(goal),
    level: levelOf(level),
    players: Array(size * 2).fill(null),
    host: 0,
    turn: 0,
    score: [0, 0],
    round: 0,
    seq: 0,
    balls: [],
    left: [],
  };
}
function requireThat(v, msg) {
  if (!v) throw new Error(msg);
}
// What is worth remembering of a finished game: who played on each side, who won, the score.
export const memoryOf = (g) => ({
  who: [0, 1].map((team) => g.players.filter((p, i) => p && i % 2 === team).map((p) => p.name)),
  lead: g.lead,
  score: [...g.score],
});
const remembered = 5; // latest games kept by the room
// Who plays in the child mode, by seat: the child, then a grown-up or a computer (`bot`). The boules of the beach
// have the color of their side. Online, nobody brings a name, a level nor boules.
export const kidPlayer = (i, bot = false) => ({
  name: bot ? "L’ordi" : i ? "Le parent" : "L’enfant",
  bot,
  ...(!bot && !i && { kid: true }),
  kit: rolesFor(1)[0],
  boules: "plage",
});
// A game of the child mode that waits for its players, for two devices.
export const kidLobby = (map) => ({ ...lobby(1, kidMapOf(map), kidGoal), kid: true });
// The same on one screen, already started: a child against a computer, or against a grown-up (`adult`).
export function startKid(map, adult = false) {
  const g = kidLobby(map);
  g.players = [kidPlayer(0), kidPlayer(1, !adult)];
  return start(g);
}
// Whether the game has just started with a draw, that everyone sees (app/Coin.jsx). In the child mode, the child always
// opens, and nobody draws for a trial on one's own.
export const isDraw = (g) => g.phase === "jack" && g.round === 1 && !g.last && !g.kid && !g.tir && !isLaidOut(g);
// `team`: the winner of the draw (FIPJP rules 2027, art. 6). In the child mode, the child always opens the game.
export function start(g, team = g.kid || Math.random() < 0.5 ? 0 : 1) {
  requireThat(
    g.phase === "lobby" || g.phase === "won",
    "La partie est déjà lancée.",
  );
  requireThat(g.gaps || g.players.every(Boolean), "Il reste des places à remplir.");
  // The next round of a tournament is no return game: others are across.
  if (g.phase === "won" && !g.tir && !isLaidOut(g) && !isCup(g)) g.past = [...(g.past ?? []), memoryOf(g)].slice(-remembered);
  // Whoever left after the last game kept their name on its result. The computer now plays under its own.
  g.answers?.forEach((yes, i) => {
    if (yes === false) g.players[i] = { ...g.players[i], name: bot(i).name };
  });
  delete g.answers;
  delete g.plans;
  delete g.halt;
  // Everyone comes back with the boules and the ring they have now, and what was new no longer is.
  if (g.phase === "won")
    g.players.forEach((p, i) => {
      if (!p || p.bot) return;
      delete p.boulesNew;
      delete p.rondNew;
      Object.assign(p, g.looks?.[i]);
    });
  delete g.looks;
  // Everyone starts with the boules of their role.
  g.players = g.players.map((p) => p && withBoules(p, roleOf(p)));
  // Known by everyone from here on. Each return game then draws another place. A map picked by hand stays.
  if (isCup(g)) dealRound(g);
  else if (g.map === anyMap || g.anywhere) {
    g.map = g.kid ? drawKidMap(g.map) : drawMap(anyMap, Math.random, g.map);
    g.anywhere = true;
  }
  assignRoles(g);
  // Known until the end, even if the child leaves: such a game does not count in the figures of anyone.
  g.helped = g.players.some((p) => p?.kid);
  g.round = 0;
  g.score = [0, 0];
  g.lead = team;
  g.history = [];
  g.balls = [];
  g.last = null;
  delete g.soil;
  // Tells this game from the next one, so that its experience is only counted once.
  g.id = newId();
  if (isCup(g)) equipCast(g);
  else if (g.multiCast) castMulti(g, bots);
  // What each person threw themselves: the computer in their place earns them nothing.
  g.deeds = g.players.map(() => ({ boules: 0, calls: {} }));
  // The same for the computers, only for the live figures of the game.
  g.botDeeds = g.players.map(() => ({ boules: 0, calls: {} }));
  // The best and the worst throw, for the summary to share.
  g.peaks = {};
  // Three slow motions for each team, again.
  delete g.replays;
  return begin(g);
}
export function begin(g) {
  // One ground for the whole game. A game started before it existed gets one at its next mène.
  g.soil ??= newSoil();
  // The teams change ends. A jack that went out counts where it lay before the throw that sent it there.
  const j = jack(g) ?? g.last?.before.find((p) => p.k === 3),
    next = j && nextCircle(g.origin, j);
  applyPlans(g, true);
  // A game started when everyone kept their boules after an exchange.
  g.players = g.players.map((p) => p && (p.role === undefined ? p : withBoules(p, p.role)));
  g.origin = next?.origin ?? { ...home };
  g.moved = next?.moved ?? null;
  g.round++;
  g.seq++;
  g.phase = "jack";
  g.misses = 0;
  g.balls = [];
  g.gone = [];
  g.holes = [];
  g.last = null;
  g.result = null;
  delete g.keen;
  delete g.replay;
  delete g.tosser;
  g.tie = false;
  g.left = g.players.map((p, i) => (p ? shareOf(g, i % 2) : 0));
  g.call = false;
  g.turn = caller(g, false, g.lead);
  // A child has one thing less to do: the circle stays where it is.
  g.tracing = g.round === 1 && !g.kid && !isKid(g);
  g.startTurn = g.turn;
  const owner = ringOwner(g);
  g.rond = owner?.rond;
  g.but = jacketOf(g);
  layRing(g, owner);
  return g;
}
// Best placed opposing ball, seen from team `t`: without one, there is nothing to shoot.
export const foe = (g, t = g.turn % 2) =>
  g.tir ? targetOf(g) : ranking(g).find((p) => p.team !== t);
// Whether the player `i` may shoot: with no opposing boule left on the ground, there is still the jack to send out. A child only
// shoots at boules, and « Les 100 défis » judge a shot by its boule.
export const canShoot = (g, i = g.turn) => !!(isKid(g, i) || g.cent || g.tir ? foe(g, i % 2) : jack(g));
// Who plays if team `t` points or shoots. Pointing goes pointeur, milieu, tireur among those
// who still have balls, shooting goes the other way round.
export function caller(g, shoot, t = g.turn % 2) {
  const order = lineup(g, t).filter((i) => g.left[i] > 0);
  return (shoot && (jack(g) || foe(g, t)) ? order.at(-1) : order[0]) ?? -1;
}
// Before a boule, the people of a team who play online each say whether to point or to shoot (`g.votes`). Further than
// this (m) from the jack, the best opposing boule is not worth a question: pointing takes the point back.
export const worthAsking = 1;
// Seats of the people of the playing team who can answer. `away`, by seat: who is no longer there.
export const votersOf = (g, away) =>
  lineup(g, g.turn % 2).filter((i) => !g.players[i].bot && !isKid(g, i) && !away?.[i]);
// False when there is nothing to decide together: no boule worth a shot, the same player either way, or a single person
// to answer. The one who has the turn then chooses alone.
export const isAsked = (g, away) =>
  g.phase === "play" && !g.tir && !isLaidOut(g) && ranking(g).find((p) => p.team !== g.turn % 2)?.d <= worthAsking &&
  caller(g, false) !== caller(g, true) && votersOf(g, away).length > 1;
// What each teammate said for this boule, by seat: true to shoot, null for « Je sais pas ». Absent from a game started before this existed.
export const votesOf = (g) => (g.votes?.seq === g.seq ? g.votes.by : {});
// True until everyone has answered, enough of them to shoot, or their time is up (`closed`). Afterwards, as when nothing is asked, the players
// that each call designates may still change it alone.
export const isVoting = (g, away) =>
  isVoted(g, away) && !(g.votes?.seq === g.seq && g.votes.closed) && votersOf(g, away).some((i) => !(i in votesOf(g)));
export const mayVote = (g, i, away) => isVoting(g, away) && votersOf(g, away).includes(i);
// Whether they point because of the vote, over or not: nobody has changed the call alone.
export const isVoted = (g, away) => isAsked(g, away) && !g.call && !(g.votes?.seq === g.seq && g.votes.done);
// Whether the player `i` can change the call alone.
export const mayCall = (g, i, away) => !mayVote(g, i, away) && (i === g.turn || caller(g, !g.call) === i);
// Seat of the player who took the turn to shoot although a teammate had answered to point, or -1. Everyone sees it.
export const forcerOf = (g) => (g.forced?.seq === g.seq && g.call && g.turn === g.forced.by ? g.forced.by : -1);
// Whether the last throw is the shot of that player.
export const wasForced = ({ last, forced }) =>
  Boolean(last && forced && last.id === forced.seq + 1 && last.actor === forced.by && isShot(last.aim.style) && !last.standIn);
// They shoot when more than half of those who can answer want to, leaving out those who do not know. A tie, or no
// answer, and they point.
function vote(g, i, shoot, away) {
  const by = { ...votesOf(g), [i]: shoot },
    all = votersOf(g, away);
  g.votes = { seq: g.seq, by };
  return all.filter((n) => by[n]).length > all.filter((n) => by[n] !== null).length / 2;
}
// Once someone wants to point or to shoot, the others have this long (s) to answer. The clock is the server's.
export const answerTime = 5;
export const hasChoice = (g) => Object.values(votesOf(g)).some((shoot) => shoot !== null);
// Whether they would shoot if nobody else answered: only the choices already made count. A tie, and they point.
export const wouldShoot = (g, away) => {
  const by = votesOf(g),
    said = votersOf(g, away).map((i) => by[i]);
  return said.filter((shoot) => shoot).length > said.filter((shoot) => shoot === false).length;
};
// The call becomes `shoot`, and the turn goes to who plays it.
function settleCall(g, shoot, away) {
  if (isAsked(g, away)) g.votes = { seq: g.seq, by: votesOf(g), done: true };
  g.call = shoot;
  g.turn = caller(g, shoot);
}
// Their time is up: those who have not answered leave it to the others.
export function closeVote(g, away) {
  if (!isVoting(g, away)) return;
  if (wouldShoot(g, away)) {
    delete g.forced;
    settleCall(g, true, away);
  } else g.votes = { ...g.votes, seq: g.seq, by: votesOf(g), closed: true };
}
// The distances to the jack that count for team `t`: the boule to beat, the one behind it, and its own best.
function stakes(g, t) {
  const order = ranking(g),
    [first, second] = order.filter((p) => p.team !== t),
    mine = order.find((p) => p.team === t);
  return { first, next: second?.d ?? Infinity, mine: mine?.d ?? Infinity };
}
// Chances of a computer that shoots short at `target`. Too close, there is no room for it.
const shortOf = (g, skill, k, target) =>
  dist(target) - short.back < 3 ? 0 : shortOdds(skill, k, dist(target), settle(soilOf(g), tuning.ground).stones);
// True when the player `i` does better to shoot at the best opposing boule than to point: its chances to hit, and what
// comes next, against those of the pointeur to take the point back.
const threat = (g, i) => {
  const t = i % 2,
    { first, next, mine } = stakes(g, t);
  if (!first || mine <= first.d) return false;
  const pointer = caller(g, false, t),
    take = (gap) => pointChoices(g, pointer, Math.min(gap, 1), { low: false })[0].odds,
    skill = skillOf(g, i),
    direct = hitOdds(skill, g.players[i].kit, 2, dist(first)),
    // Those who think of shooting short count on it.
    hit = direct + (pathBlocked(g, first) ? 0 : skill.roll * Math.max(0, shortOf(g, skill, g.players[i].kit, first) - direct)),
    // Once it is gone: the point is ours, or another boule has to take it. Without one, a shot only saves points.
    after = mine < next ? 1 : remaining(g, t) > 1 ? take(next) : 0;
  return hit * after > take(first.d);
};
// Whether a computer shoots: when it is worth it, unless its role holds it back, and sometimes by mistake at a boule that
// is not far from the jack.
function tempted(g, i, random) {
  const { shoot, misread, keen } = skillOf(g, i),
    { first } = stakes(g, i % 2),
    worth = threat(g, i) || (keen && first.d < keen);
  return (worth ? random() < 1 - misread : first.d < 0.4 && random() < misread) && random() < shoot[roleOf(g.players[i])];
}
// Opening call of team `t` before each ball. The player it designates may change it.
function decide(g, t, random) {
  const pointer = caller(g, false, t),
    shooter = caller(g, true, t);
  g.call = false;
  if (foe(g, t) && g.players[pointer].bot)
    // A person is never left out of the choice: they get the turn before a computer points.
    g.call =
      !g.players[shooter].bot ||
      tempted(g, shooter, random);
  g.turn = g.call ? shooter : pointer;
}
function end(g, t, n, reason) {
  const goal = goalOf(g.goal);
  g.result = { team: t, n, reason };
  if (n > 0) {
    g.score[t] = Math.min(goal, g.score[t] + n);
    g.lead = t;
  }
  g.history.push({ ...g.result });
  g.phase = g.score.includes(goal) ? "won" : "end";
  if (g.phase === "won" && isCup(g)) closeRound(g.cup, g.lead === 0);
}
// Score to show. `rolling`: the last throw is still on screen. The points of the mène it ends,
// already counted in the state, must not give the result away.
export function scoreShown(g, rolling) {
  if (!rolling || isLive(g) || !g.result) return g.score;
  const score = [0, 0];
  for (const { team, n } of g.history.slice(0, -1)) if (n > 0) score[team] += n;
  return score;
}
// Same for who has the point: while the boules roll, the game as it was before the throw.
export const standingShown = (g, rolling) => (rolling && g.last ? { ...g, balls: g.last.before } : g);
// The points beside the score, as { team, n }. Once a mène is over, those it really brings: a jack gone out can bring some too.
export const pointsShown = (g, rolling) => (!rolling && g.result && !isLive(g) ? g.result : points(standingShown(g, rolling)));
// Whether the jack still counts: neither out, nor too close to the circle, nor too far.
const isJackAlive = (j) => Boolean(j) && dist(j) - 0.25 >= 3 && dist(j) - 0.25 <= 20;
// Only the settled result of a live mène. A shot may even give the point
// to the other side, so use the winning boule, not the thrower's team.
export function retakenPoint(g) {
  if (g.phase !== "play" || g.kid || g.tir || isLaidOut(g) || !g.last?.before || g.last.k === 3 || !isJackAlive(jack(g))) return null;
  const was = points(standingShown(g, true)).team, team = points(g).team;
  if (was < 0 || team < 0 || was === team) return null;
  const best = ranking(g)[0], call = calls[g.last.call]?.[0];
  return {
    team, ball: best.id,
    text: ["Point repris", [sideName(g, team), !isDuel(g) && g.players[best.player].name, call].filter(Boolean).join(" · ")],
  };
}
export function adjudicate(g, actor, random = Math.random) {
  const rest = [remaining(g, 0), remaining(g, 1)],
    j = jack(g),
    t = actor % 2;
  if (!isJackAlive(j)) {
    let win = rest[0] && !rest[1] ? 0 : rest[1] && !rest[0] ? 1 : -1;
    end(g, win, rest[win] || 0, "But nul");
    return;
  }
  const p = points(g);
  // Against a team without boules, the points on the ground are enough once they win the game: the rest is not played.
  // Not in a situation laid out in advance: its own goal decides.
  const won = p.n > 0 && !rest[1 - p.team] && g.score[p.team] + p.n >= goalOf(g.goal) && !isLaidOut(g);
  if ((!rest[0] && !rest[1]) || won) {
    end(g, p.team, p.n, p.team < 0 ? "Égalité" : "Mesure");
    return;
  }
  let toPlay;
  if (p.team === -1) {
    const noBall = g.balls.length === 1,
      first = rest[0] + rest[1] === 2 * boulesOf(g) - 1;
    toPlay = g.tie || (noBall && first) ? 1 - t : t;
    g.tie = true;
  } else {
    toPlay = 1 - p.team;
    g.tie = false;
  }
  if (!rest[toPlay]) toPlay = 1 - toPlay;
  decide(g, toPlay, random);
}
export function throwBall(g, raw, random = Math.random, { auto = false } = {}) {
  requireThat(
    isLive(g) &&
      raw &&
      Number.isFinite(raw.x) &&
      Number.isFinite(raw.z) &&
      Number.isFinite(raw.error) &&
      [0, 1, 2, 4].includes(raw.style) &&
      (raw.line === undefined || Number.isFinite(raw.line)),
    "Lancer impossible.",
  );
  // A game opened before the choice of the circle throws at once: the circle stays where it lies.
  g.tracing = false;
  const actor = g.turn,
    isJack = g.phase === "jack",
    k = isJack ? 3 : g.players[actor].kit;
  const aim = !isJack && isKid(g) && !auto ? kidThrow(g, raw) : {
    ...(isJack && !placing(g) ? thrownAt(raw) : legalAim(g, raw)),
    style: isJack ? 0 : raw.style,
    error: isJack ? 0 : clamp(raw.error, -1, 1),
  };
  if (!isJack && aim.line === undefined) aim.line = clamp(raw.line ?? 0, -1, 1);
  const move = {
    actor,
    k,
    aim,
    before: g.balls,
    origin: g.origin,
    // The ground as the boule finds it, so that the film of the throw is the same everywhere.
    soil: soilOf(g),
    holes: g.holes ?? [],
    // Where its scenery has its boards: a boule meets them, and is heard, where they are seen.
    boards: boardsOf(g),
    // The null boules of the mène, only to be seen. Absent from a game started before this field existed.
    gone: g.gone ?? [],
    id: ++g.seq,
    // A jack that is thrown bounces and rolls with the ground. Placed by hand, it stays where it is put.
    ...(isJack && !placing(g) && { rolls: true }),
  };
  const sim = simulate(move);
  g.balls = sim.end;
  g.gone = sim.gone;
  // Absent from a game started before this field existed.
  g.holes = [...(g.holes ?? []), ...holesOf(sim.sounds, move.id)];
  g.last = { ...move, hit: sim.firstHit, out: sim.out, duration: sim.duration };
  if (!isJack) {
    const rolled = rolledTo(move, sim);
    // Played short, a shot that touches nothing is a « trou » too, although nothing lay where it was aimed.
    const call = callFor(move, sim) ?? (rolled && !sim.firstHit ? "trou" : null);
    // Without the point, or once the jack is null, a fine shot is not celebrated: neither named, nor slowed down, nor cheered.
    // `feat` keeps what it was, for the figures.
    if (prized.has(call) && !(isJackAlive(jack(g)) && points(g).team === actor % 2)) Object.assign(g.last, { call: null, feat: call });
    else g.last.call = call;
    if (rolled) g.last.raspe = rolled.id;
  }
  if (isJack) {
    const fault = placing(g) ? null : faultOf(g, jack(g));
    if (fault) {
      // One attempt for each team: the jack goes to the other one.
      g.last.fault = fault;
      g.misses = missesOf(g) + 1;
      g.balls = [];
      g.gone = [];
      g.turn = caller(g, false, 1 - (actor % 2));
      return;
    }
    // Shown beside their name for the whole mène. Absent from a mène started before this field existed.
    g.tosser = actor;
    // Whoever threw it, the team that opened the mène plays the first boule (art. 7 and 16).
    g.phase = "play";
    decide(g, g.lead, random);
    return;
  }
  g.left[actor]--;
  // Absent from a game started before this field existed.
  const deeds = g.players[actor].bot ? g.botDeeds?.[actor] : !auto && g.deeds?.[actor];
  if (deeds) {
    deeds.boules++;
    const call = g.last.feat ?? g.last.call;
    if (call) deeds.calls[call] = (deeds.calls[call] ?? 0) + 1;
    tally(deeds, move, sim);
    crown(deeds, call, move, sim);
  }
  if (!auto || g.players[actor].bot) peak(g, move, sim);
  adjudicate(g, actor, random);
  // The figures that people brought into the room count this game too, for the profile the others see.
  if (g.phase === "won")
    g.players.forEach((p, i) => {
      if (p?.stats) p.stats = withGame(statsOf(p.stats), g, i);
    });
}
// The circle is on the ground. Everything is then measured from it, and the same player throws the jack.
function trace(g, spot) {
  requireThat(Number.isFinite(spot?.x) && Number.isFinite(spot?.z), "Endroit invalide.");
  g.origin = circleAt(spot);
  g.tracing = false;
  g.seq++;
}
// Where a computer puts it: anywhere, more often near the end of the terrain, as people do.
export const automaticCircle = (random = Math.random) =>
  circleAt({ x: (random() * 2 - 1) * 1.2, z: 0.8 + 3.4 * random() ** 2 });
// What a team did so far in this game, as everyone saw it: share of its shots that hit, and mean gap (m) of its pointed
// boules. Null before it has played enough to tell.
function seen(g, t) {
  const all = g.players.map((_, i) => i % 2 === t && (g.deeds?.[i]?.boules ? g.deeds[i] : g.botDeeds?.[i])).filter(Boolean),
    total = (key) => all.reduce((n, d) => n + (d[key] ?? 0), 0);
  return {
    hits: total("shots") >= 4 ? total("hits") / total("shots") : null,
    gap: total("points") >= 6 ? total("gap") / total("points") / 1000 : null,
  };
}
// How far a computer wants the jack. The team that opens gains from a long one, because the answer is a shot or a lobbed
// boule, both hard from afar. It goes further against good shooters, and closer when its own side points worse than the
// other: mistakes cost less there. A beginner has no idea. `most`: the furthest it dares.
function jackWish(g, f, most) {
  const { long } = skillOf(g, g.turn);
  if (!long) return 8 + f() * 1.3;
  const t = g.turn % 2,
    us = seen(g, t),
    them = seen(g, 1 - t);
  let wish = long;
  if (them.hits > 0.6) wish += 0.6;
  if (us.gap && them.gap && us.gap > 1.3 * them.gap) wish -= 1.5;
  return clamp(wish + 0.4 * f(), 6.8, most);
}
// What the player whose turn it is can do with this boule. Only those of a tournament have good and bad days.
function throwOf(g, random) {
  const { name, bot, standIn } = g.players[g.turn],
    [mine, theirs] = [g.turn % 2, 1 - (g.turn % 2)].map((t) => g.score[t]);
  return isCup(g) && bot && !standIn ? moodOf(name, { mine, theirs, goal: goalOf(g.goal) }, random) : skillOf(g, g.turn);
}
// `average`: neither a feat nor a blunder. The errors stay around the middle of what the level allows, and
// the throw suits the ground.
export function automatic(g, random = Math.random, { average = false } = {}) {
  const f = () => {
    const n = random() * 2 - 1;
    return average ? Math.sign(n) * (0.35 + 0.3 * Math.abs(n)) : n;
  };
  if (g.phase === "jack") {
    const line = headTo(g, { x: f() * 0.65 - g.origin.x, z: 8.25 }),
      off = placing(g) ? 0 : skillOf(g, g.turn).jack;
    // The ground carries a thrown jack about 50 cm away: a computer keeps clear of 6 and 10 m.
    return { ...spotAt(line, jackWish(g, f, placing(g) ? 9.75 : 9.4 - off) + f() * off), style: 0, error: 0 };
  }
  const j = jack(g),
    near = foe(g),
    { kit: k, bot: computer } = g.players[g.turn],
    skill = { ...throwOf(g, random), ...(average && { misread: 0 }) };
  // The call is already made. For a person who ran out of time, only shoot when it is worth it.
  if (g.call && near && (computer || threat(g, g.turn))) {
    const seen = pathBlocked(g, near) && random() >= skill.misread,
      len = dist(near),
      // Short of the boule, it bounces and rolls there: when that hits more often, and for those who like it.
      odds = shortOf(g, skill, k, near),
      early = !seen && odds > 0 && (odds > hitOdds(skill, k, 2, len) || skill.rasp) && random() < skill.roll,
      share = early ? 1 - short.back / len : 1,
      miss = missOf(skill, 2);
    return {
      style: 2,
      x: share * near.x,
      z: share * near.z,
      line: f() * miss,
      error: f() * miss + sweetSpot(k, 2, share * len),
    };
  }
  const spread = skill.spread[k === 0 ? 0 : 1] * strain(dist(j));
  // The way to point that suits the distance and what lies on the way. Now and then a computer takes the next one.
  const goal = near && ranking(g)[0].team !== g.turn % 2 ? Math.min(near.d, 0.5) : 0.3,
    low = random() < skill.low,
    [best, other] = pointChoices(g, g.turn, goal, { low, skill }),
    { style } = random() < skill.misread ? other : best,
    miss = missOf(skill, style);
  const target = { x: j.x + spread * f(), z: j.z - 0.07 + spread * f() },
    spot = reread(soilOf(g), g.origin, k, style, target, skill.read);
  return {
    ...spot,
    style,
    line: f() * miss,
    error: f() * miss + sweetSpot(k, style, dist(spot)),
  };
}
// Plays the turn of a computer, or for a person who is absent (`away`) or out of time. That boule is an
// average one (Julian, 2026-12-25), and `g.last.standIn` tells everyone why the computer threw it.
export function autoplay(g, { away = false } = {}) {
  // Someone out of time leaves the circle where it lies, and the jack goes at once.
  if (tracing(g) && g.players[g.turn].bot) {
    trace(g, automaticCircle());
    return;
  }
  const pointer = caller(g, false);
  if (
    g.phase === "play" &&
    !g.players[g.turn].bot &&
    g.players[pointer].bot &&
    !threat(g, g.turn)
  ) {
    g.call = false;
    g.turn = pointer;
  }
  const person = !g.players[g.turn].bot;
  throwBall(g, automatic(g, Math.random, { average: person && g.phase === "play" }), Math.random, { auto: true });
  if (person) g.last.standIn = away ? "away" : "time";
}
// Before the player has aimed. Placing the marker is their job, for a point and for a shot: it is not
// on the ground yet (`idle`). The spot is only where the arrow keys start from, the same for every
// throw, far from anything worth aiming at. In training, the throw stays the one of the last boule. The jack is thrown or placed, and keeps its own start.
export function startAim(g) {
  // The jack of a child is placed already, and they always start by pointing.
  if (isKid(g) && g.phase === "jack")
    return { ...legalAim(g, { x: -g.origin.x * 0.8, z: tuning.kid.jack }), style: 0, error: 0 };
  if (g.phase === "jack") return { ...legalAim(g, { x: -g.origin.x * 0.8, z: 8.25 }), style: 0, error: 0 };
  return { x: 0, z: 3, style: g.drill?.style ?? (g.call && !isKid(g) ? 2 : 0), error: 0, idle: true };
}
// Returns the new order of the seats when the players have moved (see `reseat`).
// `away`, by seat: who is no longer there, online.
export function perform(g, op, who, away) {
  const { action } = op;
  if (g.tir) return performTir(g, op);
  if (g.cent) return performCent(g, op);
  if (g.drill) return performDrill(g, op);
  // One attempt at the daily challenge: no other mène, no second try.
  requireThat(!g.defi || action === "throw" || action === "call", "Un seul essai par jour.");
  if (action === "start" || action === "again") {
    requireThat(who === g.host, "Seul le capitaine peut lancer la partie.");
    requireThat(
      g.phase === (action === "again" ? "won" : "lobby"),
      "La partie a déjà commencé.",
    );
    let order;
    if (action === "start" && op.gaps && !g.players.every(Boolean)) order = gather(g);
    else if (op.fill) {
      g.players = g.players.map((p, i) => p || bot(i));
      g.level = levelOf(op.level);
    }
    start(g);
    return order;
  }
  if (action === "next") {
    requireThat(g.phase === "end", "La mène a déjà commencé.");
    begin(g);
    return;
  }
  if (action === "role") {
    planRoles(g, who, op);
    return;
  }
  // Even once the shot has ended the mène or the game.
  if (action === "replay") {
    requireThat(op.shot === g.last?.id && mayReplay(g, who), "Trop tard pour le ralenti.");
    askReplay(g, who);
    return;
  }
  requireThat(isLive(g), "La mène est terminée.");
  if (action === "call") {
    // Null: « Je sais pas », only among the answers of a vote.
    const unsure = op.shoot === null,
      together = mayVote(g, who, away);
    let shoot = op.shoot === true;
    requireThat(g.phase === "play" && (together || (!unsure && mayCall(g, who, away))), "Ce n’est pas à toi de décider.");
    requireThat(!shoot || canShoot(g, who), "Il n’y a pas de boule à tirer.");
    if (together) {
      if (!vote(g, who, unsure ? null : shoot, away)) return;
      // Not knowing can leave the choice to those who want to shoot.
      shoot = true;
    }
    const asked = isAsked(g, away),
      by = votesOf(g);
    // Not when the vote itself decides to shoot, nor when the pointeur leaves the boule to the tireur.
    if (asked && shoot && !together && who === caller(g, true) && votersOf(g, away).some((i) => i !== who && by[i] === false))
      g.forced = { seq: g.seq, by: who };
    else delete g.forced;
    settleCall(g, shoot, away);
    return;
  }
  requireThat((action === "throw" || action === "circle") && who === g.turn, "Ce n’est pas ton tour.");
  if (action === "circle") {
    requireThat(tracing(g), "Le rond est déjà posé.");
    trace(g, op.spot);
    return;
  }
  if (g.phase === "play") {
    const shoot = isShot(op.aim?.style),
      // A child who has the turn plays, whatever the throw: nobody has to explain who points and who shoots.
      next = isKid(g) ? who : caller(g, shoot);
    requireThat(!shoot || canShoot(g, who), "Il n’y a pas de boule à tirer.");
    requireThat(
      next === who,
      `Pour ${shoot ? "tirer" : "pointer"}, c’est à ${g.players[next].name}.`,
    );
  }
  throwBall(g, op.aim);
}
export const fmtM = (n) => n.toFixed(2).replace(".", ",") + " m";
export const fmtGap = (n) =>
  n < 1 ? (n * 100).toFixed(1).replace(".", ",") + " cm" : fmtM(n);
// Once the last boule of a mène has stopped, its points stay alone on screen for that long before the end screen, in ms.
export const verdictTime = 900;
export const verdictOn = (g) => (g.result && !isLive(g) && !g.tir && !g.kid && !isLaidOut(g) ? verdictTime : 0);
export const durationFor = (g) =>
  g.last
    ? Math.round(clamp(g.last.duration * 970, 1450, 4000) + 750) +
      verdictOn(g) +
      (g.last.call === "carreau" ? slowExtra : 0)
    : 0;
// How long a computer then takes to throw, in ms, on one device. It shows its gesture (lib/gesture.mjs) in the meantime.
export const pauseOf = (g) => (g.cent?.mirror && !g.last ? 3500 : 1250);
