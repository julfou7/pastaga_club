// The chances of each team to win the game, shown between two mènes. Documented in docs/GAMEPLAY.md.
import { goalOf, roleOf, skillOf } from "./game.mjs";
import { clamp } from "./physics.mjs";
import { usualGap, usualHits } from "./plan.mjs";
import { liveOfPlayer, statsOf } from "./stats.mjs";

// Share of the mènes that bring 1, 2, 3... points, for each size of team. Measured on 589 games in 13
// between computers of the same level, 6,876 mènes with a winner.
const brings = {
  1: [0.552, 0.336, 0.112],
  2: [0.518, 0.292, 0.13, 0.048, 0.009, 0.003],
  3: [0.484, 0.282, 0.155, 0.059, 0.018, 0.002],
};
// Fitted on 2,474 simulated games between players of all levels, all but `most` and `late`.
export const weights = {
  // Shots, and pointed boules, that the usual figures of a player are worth before theirs take over. A computer is no
  // stranger: its level says nearly everything.
  person: 10,
  computer: 150,
  // Most shots, and most pointed boules, that count from the online figures: beyond, the game in progress would no
  // longer be heard.
  past: 60,
  // Part of each role in the shots and in the pointed boules of a team: pointeur, milieu, tireur.
  shots: [0.05, 0.5, 1],
  points: [1, 0.7, 0.4],
  // What makes a team win: more hits, a smaller gap, the mènes already won (as if each team had `equal` more).
  hits: 1.3,
  gap: 2.9,
  won: 0.3,
  equal: 4,
  // The gap between two teams is trusted in full when their figures are known, less when they are guessed.
  doubt: 3,
  // The score comes first (Julian, 2026-12-28): the level and the mènes won never weigh more than `most`, and less and
  // less until the leader has `late` of the goal. From there on, only the score counts.
  most: 0.5,
  late: 0.75,
};

// What a player is thought to do from now on: share of the shots that hit, and mean gap (m) of the pointed boules. The
// figures move from the usual ones to their own, boule after boule.
// `guess`: how much of it is still guessed, from 1 for a stranger down to 0.
export function handOf(g, i) {
  const p = g.players[i],
    skill = skillOf(g, i),
    trust = p.bot ? weights.computer : weights.person,
    past = statsOf(p.bot ? null : p.stats),
    now = liveOfPlayer(g, i),
    mean = (usual, n, sum, more, moreSum) => {
      const kept = Math.min(1, weights.past / Math.max(1, n));
      return (usual * trust + kept * sum + moreSum) / (trust + kept * n + more);
    };
  return {
    hits: mean(usualHits(skill, p.kit), past.shots, past.hits, now.shots, now.hits),
    gap: mean(usualGap(skill, p.kit), past.points, past.gap / 1000, now.points, now.points * now.gap),
    guess: p.bot ? 0 : trust / (trust + Math.min(weights.past, past.shots + past.points) + now.shots + now.points),
  };
}
// The same for a team: its shooter counts more for the shots, its pointeur for the pointed boules.
function teamOf(g, t) {
  const seats = g.players.flatMap((p, i) => (p && i % 2 === t ? [i] : [])),
    hands = seats.map((i) => handOf(g, i)),
    mean = (part, key) => {
      const parts = seats.map((i) => part[roleOf(g.players[i])]);
      return hands.reduce((sum, hand, n) => sum + parts[n] * hand[key], 0) / parts.reduce((a, b) => a + b, 0);
    };
  return { hits: mean(weights.shots, "hits"), gap: mean(weights.points, "gap"), guess: hands.reduce((sum, hand) => sum + hand.guess, 0) / hands.length };
}
// Chances of the first team in one mène.
function mene(g) {
  const [a, b] = [teamOf(g, 0), teamOf(g, 1)],
    won = [0, 0];
  for (const { team, n } of g.history ?? []) if (n > 0) won[team]++;
  const edge =
    (weights.hits * (a.hits - b.hits) + weights.gap * Math.log(b.gap / a.gap)) / Math.sqrt(1 + weights.doubt * (a.guess + b.guess)) +
    (weights.won * (won[0] - won[1])) / (won[0] + won[1] + 2 * weights.equal);
  const left = clamp(1 - Math.max(...g.score) / (weights.late * goalOf(g.goal)), 0, 1);
  return 1 / (1 + Math.exp(-left * weights.most * Math.tanh(edge / weights.most)));
}

// Whether there is enough to work them out: the role of each player, and the count of their throws.
export const isRated = (g) => !!g.deeds && !!g.players?.every((p, i) => !p || (p.kit >= 0 && g.deeds[i]?.calls));
// Whether the chances say something yet: after two mènes won, once a team has 5 points in a game in 13, or 3 in 7. Before, they
// only repeat that the game has just begun.
const telling = { menes: 2, share: 0.35 };
export const isTelling = (g) =>
  isRated(g) && (g.history ?? []).filter(({ n }) => n > 0).length >= telling.menes && Math.max(...g.score) >= telling.share * goalOf(g.goal);
// The chances of the first team after each mène won, from 0-0 to now, as one sees them today.
export function chancesPath(g) {
  const score = [0, 0],
    history = [],
    path = [chances({ ...g, score, history })[0]];
  for (const mene of g.history ?? []) {
    history.push(mene);
    if (!(mene.n > 0)) continue;
    score[mene.team] += mene.n;
    path.push(chances({ ...g, score, history })[0]);
  }
  return path;
}

// From the score first, then from what each player has shown: never from the boules on the ground, so that they say nothing of
// what to play. They only change between two mènes.
export function chances(g) {
  const goal = goalOf(g.goal),
    shares = brings[g.size] ?? brings[2],
    p = mene(g),
    known = new Map();
  const wins = (a, b) => {
    if (a >= goal) return 1;
    if (b >= goal) return 0;
    const key = a * 100 + b;
    if (!known.has(key)) known.set(key, shares.reduce((sum, share, i) => sum + share * (p * wins(a + i + 1, b) + (1 - p) * wins(a, b + i + 1)), 0));
    return known.get(key);
  };
  const over = g.score.some((n) => n >= goal),
    first = over ? wins(...g.score) : clamp(wins(...g.score), 0.01, 0.99); // never « 100 % » before the end
  return [first, 1 - first];
}
