// What the LED boards of a hall show between two throws: the ads, and a few short messages that take turns with them.
// Only what the state of the game already says. Drawn by lib/masters.js. See docs/GAMEPLAY.md.
import { isLaidOut } from "./solo.mjs";
import { fmtGap, isLive, sideName } from "./game.mjs";
import { liveOf, liveOfPlayer } from "./stats.mjs";

// How long each stays, in seconds, and how long one takes to roll away. `soon`: the wait before the first message,
// once the boules have stopped.
export const reelTiming = { ads: 6, message: 4.5, soon: 1.2, roll: 0.8 };

// One figure at most for each throw: those of whoever plays, or the best mène of the team.
function figure(g) {
  const i = g.turn,
    player = g.players[i],
    team = i % 2;
  if (!player || player.kid || g.kid) return null;
  const { boules, shots, hits, points, gap, carreaux } = liveOfPlayer(g, i),
    { best } = liveOf(g, team),
    name = player.name.toUpperCase(),
    list = [];
  // Nothing to say of a single boule.
  if (points > 1) list.push({ name, label: "AU POINT", big: `${fmtGap(gap)} EN MOYENNE` });
  if (shots > 1) list.push({ name, label: "AU TIR", big: `${hits} SUR ${shots}` });
  if (carreaux) list.push({ name, label: carreaux > 1 ? "CARREAUX" : "CARREAU", big: String(carreaux) });
  if (best > 1) list.push({ name: sideName(g, team).toUpperCase(), label: "MEILLEURE MÈNE", big: `+${best}` });
  return list.length ? { kind: "figure", team, ...list[boules % list.length] } : null;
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
