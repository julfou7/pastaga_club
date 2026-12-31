// The co-op tournament (Julian, 2026-12-28): two people, always the same team, against fifteen teams of computers (lib/joueurs.mjs).
// Four rounds, one defeat and it is over, the final at the Pastaga Masters. Documented in docs/GAMEPLAY.md.
// It lives in the game itself, so in one online room from the first round to the last: `g.cup` = { teams, us, round, wins,
// over }. `teams`: sixteen places from the top of the bracket to the bottom, [pointeur, tireur] by name, null for `us`.
// `wins`: for each round played, the place of the team that won each match. `over`: "out", or "title".
import { anyMap, drawMap } from "./maps.mjs";
import { players, playersOf } from "./joueurs.mjs";

export const rounds = [
  { name: "Huitième de finale", short: "Huitième", play: "Jouer le huitième", goal: 7 },
  { name: "Quart de finale", short: "Quart", play: "Jouer le quart", goal: 7 },
  { name: "Demi-finale", short: "Demie", play: "Jouer la demie", goal: 13 },
  { name: "Finale", short: "Finale", play: "Jouer la finale", goal: 13 },
];
const size = 16,
  last = rounds.length - 1;
// Stars of the teams around ours, in the first place: whoever comes next is always stronger than the last one, whatever
// happens elsewhere. Only the other half keeps a surprise for its own end.
const strength = [0, 1, 2, 1, 3, 1, 2, 2, 4, 2, 3, 1, 4, 1, 3, 2];
// How often a four-star team falls before the semi-finals. Never both.
const upset = 0.4;

const shuffled = (list, random) => {
  const all = [...list];
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return all;
};
const lookAlike = ([a, b]) => players[a].body === players[b].body;
// As many teams of these stars as asked. Two players of a team never have the same head.
function pairs(stars, count, random) {
  for (let tries = 0; ; tries++) {
    const [points, shoots] = [0, 2].map((role) => shuffled(playersOf(stars, role), random)),
      teams = Array.from({ length: count }, (_, i) => [points[i], shoots[i]]);
    if (tries === 200 || !teams.some(lookAlike)) return teams;
  }
}
function drawTeams(random) {
  const left = [1, 2, 3, 4].map((stars) => pairs(stars, strength.filter((n) => n === stars).length, random));
  return strength.map((stars) => (stars ? left[stars - 1].pop() : null));
}
// The two halves of any part of the bracket may trade places: nobody meets anyone else for it.
function turned(teams, random) {
  let all = teams;
  for (let block = size; block > 1; block /= 2)
    all = Array.from({ length: size / block }, (_, i) => all.slice(i * block, (i + 1) * block)).flatMap((part) => {
      const half = block / 2;
      return random() < 0.5 ? part : [...part.slice(half), ...part.slice(0, half)];
    });
  return all;
}
export function drawCup(random = Math.random) {
  const teams = turned(drawTeams(random), random);
  return { teams, us: teams.indexOf(null), round: 0, wins: [] };
}
export const isCup = (g) => !!g?.cup;
export const starsOf = (team) => (team ? players[team[0]].stars : 0);
// The number they wear all along.
export const numberOf = (place) => place + 1;
// Who plays at a round: the places still in, two by two.
export const matchesOf = (cup, round) => {
  const still = round ? cup.wins[round - 1] : Array.from({ length: size }, (_, i) => i);
  return still ? Array.from({ length: still.length / 2 }, (_, i) => [still[2 * i], still[2 * i + 1]]) : null;
};
// Place of the team across from ours, now.
export const rivalOf = (cup) => matchesOf(cup, cup.round).find((match) => match.includes(cup.us)).find((place) => place !== cup.us);
export const roundOf = (cup) => rounds[cup.round];
export const isFinal = (cup) => cup.round === last;
// Won, and the next one waits.
export const isThrough = (g) => isCup(g) && g.phase === "won" && !g.cup.over;
// The result of our match, once our game is over: `won` or not. The others end with it, each by its level. Once we are out, the
// tournament goes on to its end without us.
export function closeRound(cup, won, random = Math.random) {
  const play = (us) => {
    let fallen = false;
    cup.wins.push(
      matchesOf(cup, cup.wins.length).map((match) => {
        if (match.includes(cup.us)) return us ? cup.us : match.find((place) => place !== cup.us);
        const [a, b] = [...match].sort((x, y) => starsOf(cup.teams[y]) - starsOf(cup.teams[x])),
          gap = starsOf(cup.teams[a]) - starsOf(cup.teams[b]);
        if (!gap) return random() < 0.5 ? a : b;
        // The strongest wins, but for one surprise in the half where it takes nothing away from the end.
        if (cup.wins.length === 1 && starsOf(cup.teams[a]) === 4 && !fallen && random() < upset) {
          fallen = true;
          return b;
        }
        return a;
      }),
    );
  };
  play(won);
  if (won) {
    if (cup.round === last) cup.over = "title";
    return;
  }
  cup.over = "out";
  while (cup.wins.length < rounds.length) play(false);
}
// The team that won it all, once it is over.
export const championOf = (cup) => cup.wins[last]?.[0] ?? null;
// Who points and who shoots, drawn once, when a round starts: nobody can try again, nor know before the poster of
// the players says it (Julian, 2026-12-29). Whoever starts with the draw stays with it: it is made again for each round, and
// may well give the same roles. Those picked by hand stay too, until someone decides otherwise between two rounds, see
// `pickRole` in lib/game.mjs (#355).
// `g.lot`: true when it is asked for, in the room or between two rounds, then "drawn" as long as the draw lasts.
export function drawRoles(g, random = Math.random) {
  const [a, b] = random() < 0.5 ? [0, 2] : [2, 0];
  [a, b].forEach((kit, n) => (g.players[2 * n] = { ...g.players[2 * n], kit, wish: kit }));
  for (const i of [0, 2]) delete g.players[i].role;
  g.lot = "drawn";
}
const seatsOf = [1, 3];
const botOf = (name) => ({ name, bot: true, kit: players[name].role });
// Seats the team across, for the round to come.
export function seatRivals(g) {
  g.cup.teams[rivalOf(g.cup)].forEach((name, n) => (g.players[seatsOf[n]] = botOf(name)));
  g.goal = roundOf(g.cup).goal;
}
// Called when a game starts: the first round, the next one, or a new tournament with the same two people.
export function dealRound(g, random = Math.random) {
  if (g.lot) drawRoles(g, random);
  if (g.phase === "won") {
    if (g.cup.over) g.cup = drawCup(random);
    else g.cup.round++;
  }
  seatRivals(g);
  g.map = isFinal(g.cup) ? "masters" : drawMap(anyMap, random, g.map, "masters");
}
// An open one is kept much longer than another room: nobody plays a tournament in one go.
export const cupLife = 30 * 24 * 3600000;
// How many a player may have open at once, each with another teammate.
export const mostCups = 5;
export const isOpenCup = (g) => isCup(g) && !g.cup.over;
// In a list or a notification: « Demi-finale ».
export const cupText = (round) => rounds[round].name;
