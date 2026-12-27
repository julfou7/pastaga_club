// What the LED boards of a hall show between two throws: the ads, and a few short messages that take turns with them.
// Only what the state of the game already says. Drawn by lib/masters.js. See docs/GAMEPLAY.md.
import { isLaidOut } from "./solo.mjs";
import { fmtGap, isLive, sideName } from "./game.mjs";
import { liveOf, liveOfPlayer } from "./stats.mjs";

// How long each stays, in seconds, and how long one takes to roll away. `soon`: the wait before the first message,
// once the boules have stopped.
export const reelTiming = { ads: 6, message: 4.5, soon: 1.2, roll: 0.8 };

// What is worth saying of the player `i` in this game, never of a child. Also used by lib/onair.mjs.
// `least`: boules needed before a mean or a rate means something. `mene`: points that make a fine mène.
export function figuresOf(g, i, { least = 2, mene = 2 } = {}) {
  const player = g.players[i];
  if (!player || player.kid || g.kid) return [];
  const { shots, hits, points, gap, carreaux } = liveOfPlayer(g, i),
    { best } = liveOf(g, i % 2);
  return [
    points >= least && { kind: "gap", gap },
    shots >= least && { kind: "shots", hits, shots },
    carreaux > 0 && { kind: "carreaux", n: carreaux },
    best >= mene && { kind: "best", n: best },
  ].filter(Boolean);
}
const onBoard = {
  gap: ({ gap }) => ["AU POINT", `${fmtGap(gap)} EN MOYENNE`],
  shots: ({ hits, shots }) => ["AU TIR", `${hits} SUR ${shots}`],
  carreaux: ({ n }) => [n > 1 ? "CARREAUX" : "CARREAU", String(n)],
  best: ({ n }) => ["MEILLEURE MÈNE", `+${n}`],
};
// One figure at most for each throw: those of whoever plays, or the best mène of the team.
function figure(g) {
  const i = g.turn,
    team = i % 2,
    list = figuresOf(g, i);
  if (!list.length) return null;
  const one = list[liveOfPlayer(g, i).boules % list.length],
    [label, big] = onBoard[one.kind](one);
  return { kind: "figure", team, name: (one.kind === "best" ? sideName(g, team) : g.players[i].name).toUpperCase(), label, big };
}
// The messages before the next throw, in order: who plays, the score, one figure. None without a real game.
export function boardNews(g) {
  if (!isLive(g) || g.tir || isLaidOut(g) || !g.players[g.turn]) return [];
  return [
    { kind: "turn", team: g.turn % 2, name: g.players[g.turn].name.toUpperCase(), jack: g.phase === "jack" },
    { kind: "score", names: [0, 1].map((t) => sideName(g, t).toUpperCase()), score: [...g.score] },
    figure(g),
  ].filter(Boolean);
}

// The order of the pages. The ads are on one side, the message on the other, and the board always rolls the same way.
// `paint(message)` draws the hidden side.
export function createReel(paint) {
  const { ads, message, soon, roll } = reelTiming;
  let key,
    side = 0,
    turn = 0,
    age = 0,
    n = 0;
  return {
    // `held`: an announcement that stays. `alive`: time goes by. `snap`: no movement at all, everything is in place.
    step(dt, { id, list, held, alive, snap }) {
      if (id !== key) {
        key = id;
        n = 0;
        age = ads - soon;
        if (held) {
          paint(held);
          side = 1;
        } else side = 0;
      } else if (alive && !held && turn === side) {
        age += dt;
        if (side === 0 && age >= ads && list.length) {
          paint(list[n++ % list.length]);
          side = 1;
          age = 0;
        } else if (side === 1 && age >= message) {
          side = 0;
          age = 0;
        }
      }
      // From 0 to 1 the message comes, from 1 to 2 the ads come back.
      if (turn !== side) {
        const end = side || 2;
        turn = snap ? end : Math.min(end, turn + dt / roll);
        if (turn === 2) turn = 0;
      }
      return turn;
    },
  };
}
