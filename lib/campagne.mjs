// Campaign of precision shooting: levels passed one by one. Rules and difficulty: docs/GAMEPLAY.md.
// The targets, the points and the throw are those of lib/tir.mjs, which plays the levels.

// Shot number in the official event, from a station (1 to 5) and a distance (6 to 9 m).
const at = (station, metres) => (station - 1) * 4 + metres - 6,
  each = (station, ...metres) => metres.map((m) => at(station, m)),
  round = (metres) => [1, 2, 3, 4, 5].map((station) => at(station, metres));

// Goals. `count`: that many shots worth at least `from` points, in a row with `row`. `points`: a total.
// `beat`: more points than a computer, whose hand is off by `error` ms on each gauge.
const count = (n, from, text) => ({ kind: "count", n, from, text }),
  points = (n) => ({ kind: "points", n, text: `Marque ${n} points` }),
  beat = (name, error) => ({ kind: "beat", name, error, text: `Bats ${name}` });

// `rule`: what the official rules say, the first time it matters.
export const stages = [
  {
    name: "Boule seule",
    map: "finale",
    levels: [
      { shots: each(1, 6, 6, 6), goal: count(1, 1, "Touche la boule"), rule: "Au tir de précision, la cible est dans un cercle de 1 m. La toucher vaut déjà 1 point." },
      { shots: each(1, 6, 6, 7, 7), goal: count(2, 3, "Sors la boule 2 fois"), rule: "La cible sort du cercle : 3 points." },
      { shots: each(1, 6, 6, 6, 7, 7), goal: count(1, 5, "Réussis un tir à 5 points"), rule: "La cible sort et ta boule reste dans le cercle : 5 points." },
      { shots: each(1, 6, 7, 8, 9), goal: points(8), rule: "Aux championnats, chaque atelier se tire à 6, 7, 8 puis 9 m." },
    ],
  },
  {
    name: "Boule derrière le but",
    map: "candou",
    levels: [
      { shots: each(2, 6, 6, 6, 6), goal: count(1, 3, "Sors la boule"), rule: "Le but est 10 cm devant. Touché en premier, il annule le tir : 0 point." },
      { shots: each(2, 6, 6, 7, 7), goal: points(6) },
      { shots: each(2, 7, 7, 7, 7, 7), goal: { ...count(2, 3, "Sors la boule 2 fois de suite"), row: true } },
      { shots: each(2, 6, 7, 8, 9), goal: points(8) },
    ],
  },
  {
    name: "Boule entre deux boules",
    map: "port",
    levels: [
      { shots: each(3, 6, 6, 6, 6), goal: count(2, 1, "Marque 2 fois"), rule: "3 cm de chaque côté. Une voisine touchée après la cible : 1 point seulement. Si elle sort avec elle : 0." },
      { shots: each(3, 6, 6, 7, 7), goal: count(1, 3, "Sors la boule du milieu") },
      { shots: each(3, 6, 6, 7, 7, 7), goal: points(6) },
      { shots: each(3, 6, 7, 8, 9), goal: points(4) },
    ],
  },
  {
    name: "Boule derrière une boule",
    map: "vague",
    levels: [
      { shots: each(4, 6, 6, 6, 6), goal: count(1, 3, "Sors la boule de derrière"), rule: "Ta boule doit tomber dans le cercle, derrière l’obstacle. Sinon, 0 point." },
      { shots: each(4, 6, 6, 7, 7), goal: points(6) },
      { shots: each(4, 6, 6, 6, 7, 7), goal: count(1, 5, "Réussis un tir à 5 points") },
      { shots: each(4, 6, 7, 8, 9), goal: points(6) },
    ],
  },
  {
    name: "But seul",
    map: "finale",
    levels: [
      { shots: each(5, 6, 6, 6, 6), goal: count(1, 3, "Touche le but"), rule: "Le but touché vaut 3 points, et 5 s’il sort du cercle." },
      { shots: each(5, 6, 6, 7, 7), goal: points(8) },
      { shots: each(5, 8, 8, 8, 8, 8), goal: count(1, 3, "Touche le but à 8 m") },
      { shots: each(5, 6, 7, 8, 9), goal: points(8) },
    ],
  },
  {
    name: "Le championnat",
    map: "nuit",
    levels: [
      { name: "Qualification", shots: Array.from({ length: 20 }, (_, i) => i), goal: points(22), rule: "La vraie série des championnats : 5 ateliers, 4 distances, 20 tirs." },
      { name: "Quart de finale", shots: round(7), goal: beat("Toine", 50), rule: "Un tir par atelier, à 7 m. Vous tirez chacun votre tour. À égalité, on continue jusqu’à l’écart." },
      { name: "Demi-finale", shots: round(8), goal: beat("Mireille", 35) },
      { name: "Finale", shots: [...round(6), ...round(8)], goal: beat("Féfé", 35) },
    ],
  },
];
// Every level, in order. `n` starts at 1, `last` ends a stage.
export const campaign = stages.flatMap(({ name, map, levels }, stage) =>
  levels.map((l, i) => ({ name, ...l, map, stage, last: i === levels.length - 1 })),
).map((l, i) => ({ ...l, n: i + 1 }));
export const levelOf = (n) => campaign[n - 1] ?? null;
// Number of levels passed, from anything kept on a device or sent to the server.
export const passedOf = (n) => (Number.isInteger(n) && n > 0 ? Math.min(n, campaign.length) : 0);
export const isChampion = (passed) => passed >= campaign.length;

const sum = (marks) => marks.reduce((a, b) => a + b, 0);
// Shot to play at the place `i` of a level. A tied match goes on at 7 m, one station after the other.
export const shotAt = ({ shots }, i) => shots[i] ?? round(7)[(i - shots.length) % 5];

// Where a level stands: what is `done` out of `need`, and `passed`, null while it is still open. A level
// stops as soon as its goal is reached or out of reach.
export function standing({ shots, goal }, marks, theirs = []) {
  const left = Math.max(0, shots.length - marks.length),
    close = (done, most) => ({ done, need: goal.n, passed: done >= goal.n ? true : most < goal.n ? false : null });
  if (goal.kind === "points") return close(sum(marks), sum(marks) + 5 * left);
  if (goal.kind === "beat") {
    const lead = sum(marks) - sum(theirs);
    return { done: sum(marks), need: sum(theirs), passed: Math.abs(lead) > 5 * left ? lead > 0 : null };
  }
  const good = marks.map((n) => n >= goal.from);
  if (!goal.row) {
    const done = good.filter(Boolean).length;
    return close(done, done + left);
  }
  const run = good.length - 1 - good.lastIndexOf(false);
  let best = 0;
  good.reduce((n, ok) => ((best = Math.max(best, ok ? n + 1 : 0)), ok ? n + 1 : 0), 0);
  return best >= goal.n ? close(best, best) : close(run, run + left);
}
// What was missing, once a level is lost.
export function missing({ goal }, { done, need }) {
  const n = need - done,
    s = n > 1 ? "s" : "";
  if (goal.kind === "beat") return `${goal.name} gagne ${need} à ${done}.`;
  if (goal.kind === "points") return `Il te manquait ${n} point${s}.`;
  if (goal.row) return "Il fallait enchaîner sans rater.";
  return `Il te manquait ${n} tir${s} réussi${s}.`;
}
