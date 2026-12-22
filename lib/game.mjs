import {
  clamp,
  dist,
  gap,
  simulate,
  legalAim,
  sweetSpot,
  tuning,
} from "./physics.mjs";
export const teams = ["Les Cigales", "Les Fadas"];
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
// A player's kit is also the role: 0 pointeur, 1 milieu, 2 tireur, in playing order.
export const rolesFor = (size) => (size === 2 ? [0, 2] : [0, 1, 2]);
// Give every seat of a team its own role. On a clash, people keep theirs before computers.
// The player `who` goes first when `wins` is true (picks a role), last otherwise (just arrived).
export function assignRoles(g, who = -1, wins = false) {
  const rank = (i) => (i === who ? (wins ? 0 : 3) : g.players[i].bot ? 2 : 1);
  for (const t of [0, 1]) {
    const free = new Set(rolesFor(g.size));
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
// Seats of a team, in playing order.
export const lineup = (g, t) =>
  g.players
    .map((_, i) => i)
    .filter((i) => i % 2 === t)
    .sort((a, b) => g.players[a].kit - g.players[b].kit || a - b);
export const isLive = (g) => g.phase === "jack" || g.phase === "play";
export const jack = (g) => g.balls.find((p) => p.k === 3);
export const remaining = (g, t) =>
  g.left.reduce((n, x, i) => n + (i % 2 === t ? x : 0), 0);
export const ranking = (g) => {
  const j = jack(g);
  return j
    ? g.balls
        .filter((p) => p.k !== 3)
        .map((p) => ({ ...p, team: p.player % 2, d: gap(p, j) }))
        .sort((a, b) => a.d - b.d)
    : [];
};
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
export function lobby(size) {
  return {
    phase: "lobby",
    size,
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
export function start(g, team = Math.random() < 0.5 ? 0 : 1) {
  requireThat(
    g.phase === "lobby" || g.phase === "won",
    "La partie est déjà lancée.",
  );
  requireThat(g.players.every(Boolean), "Il reste des places à remplir.");
  assignRoles(g);
  g.round = 0;
  g.score = [0, 0];
  g.lead = team;
  g.history = [];
  g.balls = [];
  return begin(g);
}
export function begin(g) {
  const j = jack(g);
  // Reverse the playing direction. Move the circle back only to leave room for a 10 m throw.
  g.origin = j
    ? {
        x: clamp(-(g.origin.x + j.x), -1.6, 1.6),
        z: clamp(15 - g.origin.z - j.z, 0.8, 4.2),
      }
    : { x: 0, z: 1.05 };
  g.round++;
  g.seq++;
  g.phase = "jack";
  g.balls = [];
  g.last = null;
  g.result = null;
  g.tie = false;
  g.left = g.players.map(() => (g.size === 2 ? 3 : 2));
  g.turn = select(g, g.lead);
  g.startTurn = g.turn;
  return g;
}
// Pointeur, then milieu, then tireur: each one plays all their balls before the next.
const select = (g, t) => lineup(g, t).find((i) => g.left[i] > 0) ?? -1;
function end(g, t, n, reason) {
  g.result = { team: t, n, reason };
  if (n > 0) {
    g.score[t] = Math.min(13, g.score[t] + n);
    g.lead = t;
  }
  g.history.push({ ...g.result });
  g.phase = g.score.includes(13) ? "won" : "end";
}
export function adjudicate(g, actor) {
  const rest = [remaining(g, 0), remaining(g, 1)],
    j = jack(g),
    t = actor % 2;
  if (!j || dist(j) - 0.25 < 3 || dist(j) - 0.25 > 20) {
    let win = rest[0] && !rest[1] ? 0 : rest[1] && !rest[0] ? 1 : -1;
    end(g, win, rest[win] || 0, "But nul");
    return;
  }
  const p = points(g);
  if (!rest[0] && !rest[1]) {
    end(g, p.team, p.n, p.team < 0 ? "Égalité" : "Mesure");
    return;
  }
  let toPlay;
  if (p.team === -1) {
    const noBall = g.balls.length === 1;
    toPlay =
      g.tie || (noBall && g.left.reduce((a, b) => a + b) === 11) ? 1 - t : t;
    g.tie = true;
  } else {
    toPlay = 1 - p.team;
    g.tie = false;
  }
  if (!rest[toPlay]) toPlay = 1 - toPlay;
  g.turn = select(g, toPlay);
}
export function throwBall(g, raw) {
  requireThat(
    isLive(g) &&
      raw &&
      Number.isFinite(raw.x) &&
      Number.isFinite(raw.z) &&
      Number.isFinite(raw.error) &&
      [0, 1, 2].includes(raw.style) &&
      (raw.line === undefined || Number.isFinite(raw.line)),
    "Lancer impossible.",
  );
  const actor = g.turn,
    isJack = g.phase === "jack",
    k = isJack ? 3 : g.players[actor].kit;
  const aim = {
    ...legalAim(g, raw),
    style: isJack ? 0 : raw.style,
    error: isJack ? 0 : clamp(raw.error, -1, 1),
  };
  if (aim.style === 2) aim.line = clamp(raw.line ?? 0, -1, 1);
  const move = {
    actor,
    k,
    aim,
    before: g.balls,
    origin: g.origin,
    id: ++g.seq,
  };
  const sim = simulate(move);
  g.balls = sim.end;
  g.last = { ...move, hit: sim.firstHit, out: sim.out, duration: sim.duration };
  if (isJack) {
    g.phase = "play";
    g.turn = select(g, g.lead);
    return;
  }
  g.left[actor]--;
  adjudicate(g, actor);
}
export function automatic(g, random = Math.random) {
  const f = () => random() * 2 - 1;
  if (g.phase === "jack")
    return {
      ...legalAim(g, { x: f() * 0.65 - g.origin.x, z: 8.2 + f() * 1.65 }),
      style: 0,
      error: 0,
    };
  const j = jack(g),
    near = ranking(g)[0],
    k = g.players[g.turn].kit;
  const shoot =
    near &&
    near.team !== g.turn % 2 &&
    near.d < tuning.shot.bot.range &&
    random() < [0, 0.54, 0.86][k];
  if (shoot)
    return {
      style: 2,
      x: near.x,
      z: near.z,
      line: f() * tuning.shot.bot.error,
      error: f() * tuning.shot.bot.error + sweetSpot(k, 2, dist(near)),
    };
  const spread = k === 0 ? 0.175 : 0.23;
  const style = random() < 0.33 ? 1 : 0;
  return {
    x: j.x + spread * f(),
    z: j.z - 0.07 + spread * f(),
    style,
    error: f() * 0.14 + sweetSpot(k, style, dist(j)),
  };
}
export function defaultAim(g) {
  const j = jack(g);
  return {
    ...legalAim(
      g,
      j
        ? { x: j.x + (g.turn % 2 ? 0.085 : -0.085), z: j.z - 0.15 }
        : { x: -g.origin.x * 0.8, z: 8.25 },
    ),
    style: 0,
    error: 0,
  };
}
export function perform(g, op, who) {
  const { action } = op;
  if (action === "start" || action === "again") {
    requireThat(who === g.host, "Seul le capitaine peut lancer la partie.");
    requireThat(
      g.phase === (action === "again" ? "won" : "lobby"),
      "La partie a déjà commencé.",
    );
    if (op.fill) g.players = g.players.map((p, i) => p || bot(i));
    start(g);
    return;
  }
  if (action === "next") {
    requireThat(g.phase === "end", "La mène a déjà commencé.");
    begin(g);
    return;
  }
  requireThat(isLive(g), "La mène est terminée.");
  requireThat(action === "throw" && who === g.turn, "Ce n’est pas ton tour.");
  throwBall(g, op.aim);
}
export const fmtM = (n) => n.toFixed(2).replace(".", ",") + " m";
export const fmtGap = (n) =>
  n < 1 ? (n * 100).toFixed(1).replace(".", ",") + " cm" : fmtM(n);
export const durationFor = (g) =>
  g.last ? Math.round(clamp(g.last.duration * 970, 1450, 4000) + 750) : 0;
