import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { begin, automatic, autoplay, levelName, lobby, perform, skillOf, start, throwBall } from "../lib/game.mjs";
import { finalOf } from "../lib/final.mjs";
import { posterOf } from "../lib/intro.mjs";
import { moodOf, players, playersOf, skillFor } from "../lib/joueurs.mjs";
import { maps } from "../lib/maps.mjs";
import { newLook, sentLook } from "../lib/perso.mjs";
import { dressOf, people, personsOf, printsOf } from "../lib/people.mjs";
import { statsOf, withGame } from "../lib/stats.mjs";
import { keptWith, numbersOf, skins } from "../lib/skins.mjs";
import { dist, tuning } from "../lib/physics.mjs";
import { championOf, closeRound, drawCup, isThrough, matchesOf, rivalOf, rounds, seatRivals, starsOf } from "../lib/tournoi.mjs";
import { tracing } from "../lib/circle.mjs";
import { newSoil } from "../lib/ground.mjs";

const dice = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const person = (name, kit) => ({ name, bot: false, kit });
export function table(random = Math.random) {
  const g = lobby(2, "hasard");
  g.cup = drawCup(random);
  g.players = [person("Ana", 0), null, person("Ben", 2), null];
  seatRivals(g);
  return g;
}
// The game ends at once, `won` or not, as the last boule would end it.
function finish(g, won) {
  g.score = won ? [g.goal, 3] : [3, g.goal];
  g.lead = won ? 0 : 1;
  g.phase = "won";
  closeRound(g.cup, won);
}

test("Cinquante joueurs, chacun avec un nom, un niveau, un rôle, une phrase et une façon de jouer", () => {
  const all = Object.values(players);
  assert.equal(all.length, 50);
  assert.equal(new Set(all.map((p) => p.note)).size, 50);
  assert.equal(new Set(all.map((p) => JSON.stringify([p.stars, p.role, p.way]))).size, 50, "deux joueurs du même niveau jouent pareil");
  assert.equal(new Set(all.map((p) => p.body + JSON.stringify(p.tint ?? {}))).size, 50, "deux joueurs se ressemblent trait pour trait");
  for (const p of all) {
    assert.ok(p.name.length <= 16, p.name);
    assert.ok(people.includes(p.body), p.name);
    assert.ok([1, 2, 3, 4].includes(p.stars) && [0, 2].includes(p.role));
    // As many settings as a level of the usual computers, and none that makes no sense.
    const skill = skillFor(p.name);
    for (const key of Object.keys(tuning.bots.club)) assert.ok(key in skill && !Object.is(skill[key], NaN), `${p.name} ${key}`);
  }
  // Enough of them for a bracket.
  for (const [stars, need] of [[1, 5], [2, 5], [3, 3], [4, 2]]) for (const role of [0, 2]) assert.ok(playersOf(stars, role).length >= need);
});

test("Un joueur plus étoilé est plus précis, et celui qui fatigue l’est moins à la fin", () => {
  const usual = [1, 2, 3, 4].map((n) => skillFor(playersOf(n, 0).find((name) => !players[name].way.steady && !players[name].way.plus)).point);
  assert.deepEqual([...usual].sort((a, b) => b - a), usual);
  const at = (mine, theirs) => moodOf("Papi Gaston", { mine, theirs, goal: 13 }, () => 0.9).point;
  assert.ok(at(3, 9) > at(3, 8));
  assert.equal(at(0, 0), skillFor("Papi Gaston").point);
});

test("Tous jouent au moins au National, la finale nettement au-dessus, et personne n’est parfait", () => {
  const { national } = tuning.bots,
    usual = (stars) => skillFor(playersOf(stars, 2).find((name) => !players[name].way.plus && !players[name].way.steady) ?? playersOf(stars, 2)[0]);
  for (const { name } of Object.values(players)) {
    const { point, shot, spread } = skillFor(name);
    // A few points of margin for those whose way to play is worth more than their stars.
    assert.ok(point <= national.point * 1.05 && shot <= national.shot * 1.05, name);
    assert.ok(point > 0.02 && shot > 0.02 && Math.min(...spread) > 0.02, name);
  }
  assert.ok(usual(1).shot < national.shot);
  assert.ok(skillFor("Odette").shot < national.shot * 0.8);
});

test("Le tableau : seize équipes, personne deux fois, et toujours plus fort en face", () => {
  const places = new Set();
  for (let seed = 0; seed < 300; seed++) {
    const random = dice(seed),
      cup = drawCup(random),
      names = cup.teams.flatMap((team) => team ?? []);
    places.add(cup.us);
    assert.equal(cup.teams.length, 16);
    assert.equal(cup.teams[cup.us], null);
    assert.equal(new Set(names).size, 30);
    for (const team of cup.teams.filter(Boolean)) {
      assert.deepEqual(team.map((name) => players[name].role), [0, 2]);
      assert.equal(players[team[0]].stars, players[team[1]].stars);
      assert.notEqual(players[team[0]].body, players[team[1]].body, team.join(" et "));
    }
    for (let round = 0; round < 4; round++) {
      assert.equal(starsOf(cup.teams[rivalOf(cup)]), round + 1);
      closeRound(cup, true, random);
      assert.equal(cup.wins[round].length, 8 >> round);
      assert.ok(cup.wins[round].includes(cup.us));
      if (round < 3) cup.round++;
    }
    assert.equal(cup.over, "title");
    assert.equal(championOf(cup), cup.us);
  }
  assert.equal(places.size, 16);
});

test("Une défaite élimine, et le tournoi se finit sans nous", () => {
  const cup = drawCup(dice(4));
  closeRound(cup, true);
  cup.round++;
  const rival = rivalOf(cup);
  closeRound(cup, false);
  assert.equal(cup.over, "out");
  assert.ok(cup.wins[1].includes(rival) && !cup.wins[1].includes(cup.us));
  assert.equal(cup.wins.length, 4);
  assert.ok(cup.teams[championOf(cup)]);
  for (const [a, b] of matchesOf(cup, 3)) assert.ok(a !== b);
});

test("Les quatre tours s’enchaînent avec la même équipe, la finale au Pastaga Masters", () => {
  const g = start(table()),
    seen = [];
  for (let round = 0; round < 4; round++) {
    assert.equal(g.cup.round, round);
    assert.equal(g.goal, rounds[round].goal);
    assert.deepEqual([g.players[0].name, g.players[2].name], ["Ana", "Ben"]);
    assert.deepEqual([g.players[1].name, g.players[3].name], g.cup.teams[rivalOf(g.cup)]);
    assert.equal(g.map === "masters", round === 3);
    assert.notEqual(maps[g.map].day ?? g.map, seen.at(-1));
    seen.push(maps[g.map].day ?? g.map);
    assert.equal(levelName(g), null);
    finish(g, true);
    assert.equal(isThrough(g), round < 3);
    if (round < 3) perform(g, { action: "again" }, 0);
  }
  // The same two people start again, in a new bracket.
  const { cup } = g;
  perform(g, { action: "again" }, 0);
  assert.notEqual(g.cup, cup);
  assert.deepEqual([g.cup.round, g.cup.over, g.score], [0, undefined, [0, 0]]);
});

test("Chaque ordi du tournoi joue à sa façon, et un vrai match va au bout", () => {
  const random = Math.random;
  Math.random = dice(11);
  try {
    const g = start(table());
    assert.equal(skillOf(g, 1), skillFor(g.players[1].name));
    // Whoever lets the clock run gets a poor boule.
    assert.equal(skillOf(g, 0), tuning.bots.apero);
    for (let n = 0; n < 600 && g.phase !== "won"; n++)
      if (g.phase === "end") begin(g);
      else autoplay(g);
    assert.equal(g.phase, "won");
    assert.equal(g.cup.wins[0].length, 8);
    assert.equal(g.cup.over, g.lead === 0 ? undefined : "out");
  } finally {
    Math.random = random;
  }
});

test("La raspaille de Nanar, les portées de La Cigogne et les roulades de Zézette se voient", () => {
  const count = (names, style, role) => {
    const random = dice(3);
    let n = 0;
    for (let i = 0; i < 150; i++) {
      const g = lobby(2, "candou");
      g.cup = drawCup(random);
      g.players = [person("Ana", 0), { name: names[0], bot: true, kit: 0 }, person("Ben", 2), { name: names[1], bot: true, kit: 2 }];
      Object.assign(g, { phase: "play", origin: { x: 0, z: 0 }, left: [2, 3, 3, 3], history: [], round: 1, soil: newSoil(), seq: 5, turn: role, call: role === 3 });
      g.balls = [{ id: 1, k: 3, x: 0, z: 8 }, { id: 2, k: 0, x: 0.35, z: 8.1, player: 0 }];
      const aim = automatic(g, random);
      if (style === "court" ? aim.style === 2 && dist(aim) < 7 : aim.style === style) n++;
    }
    return n / 150;
  };
  assert.ok(count(["La Cigogne", "Nine"], 1, 1) > count(["Le Notaire", "Nine"], 1, 1) + 0.2);
  assert.ok(count(["Zézette", "Nine"], 4, 1) > 0.5);
  assert.ok(count(["Fanny", "Nanar"], "court", 3) > 0.6);
  assert.ok(count(["Fanny", "Nine"], "court", 3) < 0.5);
});

test("On ne change pas la règle de mise hors du tournoi : un ordi du même nom garde son niveau", () => {
  const g = lobby(2, "port", 13, "apero");
  g.players = [person("Ana", 0), { name: "Fanny", bot: true, kit: 0 }, person("Ben", 2), { name: "Nine", bot: true, kit: 2 }];
  start(g);
  assert.equal(skillOf(g, 1), tuning.bots.apero);
  if (tracing(g)) perform(g, { action: "circle", spot: { x: 0, z: 1 } }, g.turn);
  throwBall(g, { x: 0, z: 8, style: 0, error: 0 });
});

// Up to the end of `round`, won, or lost for the last one.
function upTo(round, won) {
  const g = table(dice(5));
  start(g);
  for (let r = 0; r < round; r++) {
    finish(g, true);
    start(g);
  }
  finish(g, won);
  g.deeds = g.players.map((p) => (p.bot ? null : { boules: 9, calls: {} }));
  return g;
}
test("La finale donne le rond, le titre donne le maillot, et une demi-finale ne donne rien", () => {
  const wonWith = (g) => keptWith([], numbersOf({ xp: 0, stats: withGame(statsOf(), g, 2, 1000) }), Object.values(skins));
  for (const [round, won, gifts] of [[2, true, []], [2, false, []], [3, false, ["finaliste"]], [3, true, ["finaliste", "maillot-prenom"]]]) {
    const kept = wonWith(upTo(round, won));
    assert.deepEqual(["finaliste", "maillot-prenom"].filter((id) => kept.includes(id)), gifts, `tour ${round} ${won}`);
  }
});

test("L’écran de fin dit où en est le tournoi", () => {
  const title = (round, won) => finalOf(upTo(round, won), 0).title;
  assert.deepEqual([0, 1, 2, 3].map((r) => title(r, true)), ["En quart !", "En demie !", "En finale !", "Champions !"]);
  assert.deepEqual([0, 1, 2, 3].map((r) => title(r, false)), ["Éliminés…", "Éliminés…", "Éliminés…", "Finalistes !"]);
});

test("À chaque tour, chacun garde son perso, les deux ordis sont différents, et le nom du champion dans son dos", () => {
  const random = dice(11);
  for (let n = 0; n < 40; n++) {
    const g = table(random);
    start(g);
    g.players[2].maillot = "maillot-prenom";
    const [ana, ben] = [0, 2].map((i) => {
      g.players[i].perso = sentLook(newLook());
      return dressOf(g, i).look;
    });
    for (let r = 0; ; r++) {
      const looks = g.players.map((_, i) => dressOf(g, i));
      assert.equal(looks[0].look, ana);
      assert.equal(looks[2].look, ben);
      assert.notEqual(looks[1].name, looks[3].name);
      assert.equal(personsOf(g).length, new Set(looks.map((l) => l.name)).size);
      assert.deepEqual(looks.map((l) => l.text), ["", "", "Ben", ""]);
      // En face, un joueur à quatre étoiles a son nom à lui.
      assert.deepEqual(printsOf(g).filter(({ team }) => !team), [{ team: 0, text: "Ben" }]);
      assert.ok(printsOf(g).every(({ team, text }) => !team || text === " "));
      if (r === 3) break;
      finish(g, true);
      start(g);
    }
  }
});

test("L’affiche présente chaque adversaire avec ses étoiles et sa façon de jouer", () => {
  const g = table(dice(3));
  start(g);
  const shown = JSON.stringify(posterOf(g, 0));
  for (const i of [1, 3]) assert.ok(shown.includes(JSON.stringify(players[g.players[i].name].note)));
});

test("L’écran de jeu se reconstruit quand le terrain change, même sans roulette", () => {
  // The court is built once per Board, and the final comes without the reel that closes it: the key is what changes the scenery.
  const club = readFileSync(new URL("../app/Club.jsx", import.meta.url), "utf8");
  assert.match(club, /<Board\s(?:\s*\/\/.*\n)*\s*key=\{mapOf\(g\.map\)\}/);
});
