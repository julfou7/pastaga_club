import test from "node:test";
import assert from "node:assert/strict";
import { bot, lobby, perform, startKid } from "../lib/game.mjs";
import { coin, coinAt, coinJacks, drawOf, formShown, jackOf, isRedrawn, kindOf, kitOf, longest, lotAt, lots, lotTime, posterOf, rises, shortest, slowAfter } from "../lib/intro.mjs";
import { usualBag } from "../lib/bags.mjs";
import { jacketOf } from "../lib/jacks.mjs";
import { startDefi } from "../lib/defi.mjs";
import { era } from "../lib/stats.mjs";

const figures = { era, games: 10, wins: 6, boules: 90, shots: 20, hits: 9, points: 50, gap: 50 * 420, form: "VVDVDDV" };
const person = (name, more) => ({ name, bot: false, kit: 0, level: 3, ...more });
function match(size, players) {
  const g = lobby(size, "vague", 13);
  g.players = players;
  perform(g, { action: "start" }, 0);
  return g;
}

test("En tête-à-tête, l’affiche compare les deux joueurs ligne par ligne", () => {
  const g = match(1, [person("Ana", { stats: figures }), person("Ben", { level: 5, stats: { ...figures, wins: 3, gap: 50 * 300 } })]);
  const { sides, rows, record } = posterOf(g, { me: 1, own: { ...figures, wins: 3, gap: 50 * 300 }, rivals: [{ duel: [4, 1], against: [0, 0], together: [0, 0] }, null] });
  assert.deepEqual(rows.map((r) => [r.name, ...r.values, r.best]), [
    ["Niveau", "3", "5", 1],
    ["Gagnées", "60 %", "30 %", 0],
    ["Tirs réussis", "45 %", "45 %", -1],
    ["Écart au but", "42 cm", "30 cm", 1],
  ]);
  // Ben won four times: his figure stands on his side.
  assert.deepEqual(record, [1, 4]);
  assert.equal(sides[0][0].form.join(""), figures.form.slice(-formShown));
});
test("Un nouveau joueur, sans stats ni pseudo, a une affiche sans chiffre inventé", () => {
  const g = match(1, [person("Ana"), person("Ben", { stats: figures })]);
  const { sides, rows, record } = posterOf(g, { me: 0, own: undefined, rivals: null });
  assert.equal(record, null);
  assert.deepEqual(rows[1].values, ["–", "60 %"]);
  assert.ok(rows.slice(1).every((r) => r.best === -1));
  assert.deepEqual([sides[0][0].form, sides[0][0].figure], [[], null]);
  // Nobody has any: only the level is left.
  assert.equal(posterOf(match(1, [person("Ana"), person("Ben")]), { me: 0 }).rows.length, 1);
});
test("En équipe, une seule stat par joueur selon son rôle, et le bilan avec soi", () => {
  const g = match(2, [person("Ana", { kit: 0 }), person("Ben", { kit: 0, stats: figures }), person("Cam", { kit: 2, stats: figures }), bot(3)]);
  const record = { duel: [9, 9], against: [2, 1], together: [3, 0] };
  const { sides, rows } = posterOf(g, { me: 0, rivals: [null, record, record, null] });
  assert.equal(rows, null);
  const [cam, ben, ordi] = [sides[0][1], sides[1][0], sides[1][1]];
  assert.equal(cam.figure.name, "Tirs réussis");
  assert.deepEqual(cam.met, { won: 3, lost: 0, mate: true });
  assert.deepEqual(ben.met, { won: 2, lost: 1, mate: false });
  assert.ok(ordi.bot && !ordi.form && !ordi.figure);
});
test("D’un enfant, l’affiche ne dit ni niveau ni chiffre", () => {
  const g = match(1, [person("Ana", { stats: figures }), { name: "L’enfant", bot: false, kid: true, kit: 1, stats: figures }]);
  const { sides, rows } = posterOf(g, { me: 0, own: figures });
  assert.equal(rows, null);
  assert.deepEqual(Object.keys(sides[1][0]).sort(), ["bot", "i", "kid", "name", "role"]);
});
test("Les joueurs sont présentés au début d’une partie seulement", () => {
  const g = match(1, [person("Ana"), person("Ben")]);
  assert.equal(kindOf(g, false), "match");
  assert.equal(kindOf(g, true), "kid");
  assert.equal(kindOf({ ...g, last: { id: 3 } }, false), "plain");
  assert.equal(kindOf({ ...g, round: 2 }, false), "plain");
  assert.equal(kindOf(startDefi("Ana", "port"), false), "plain");
  assert.equal(kindOf(startKid("port", true), true), "kid");
});
test("Le terrain se montre quand il est prêt, et ne bloque jamais", () => {
  const at = (elapsed, more) => rises({ elapsed, settled: false, loaded: true, passed: false, least: 4000, most: longest.online, ...more });
  assert.equal(at(3900, { settled: true }), false);
  assert.equal(at(4000, { settled: true }), true);
  assert.equal(at(500, { settled: true, passed: true }), true, "Un appui passe");
  assert.equal(at(11900), false);
  assert.equal(at(longest.online), true, "Trop long : on entre quand même");
  assert.equal(at(slowAfter, { passed: true }), true);
  assert.equal(at(slowAfter - 1, { passed: true }), false);
  assert.equal(at(60000, { loaded: false }), false, "Sans terrain du tout, il n’y a rien à montrer");
  // The others wait for a slow device a little longer than it hides the terrain.
  assert.ok(longest.server > longest.online);
});
test("La pièce tombe sur l’équipe qui lance le cochonnet, une fois sur deux chacune", () => {
  const won = [0, 0];
  for (let i = 0; i < 400; i++) {
    const g = match(2, [person("Ana"), person("Ben"), person("Cam", { kit: 2 }), person("Dan", { kit: 2 })]),
      { team, name } = drawOf(g);
    won[team]++;
    assert.equal(team, g.lead);
    assert.equal(name, g.players[g.turn].name, "C’est le pointeur qui lance");
  }
  assert.ok(Math.min(...won) > 140, won.join(" / "));
});
test("Au tirage, l’affiche montre le cochonnet qui va être lancé, et dit à qui il est", () => {
  const told = (players, startTurn, me) => {
    const g = { ...match(players.length / 2, players), startTurn };
    return Object.values(jackOf({ ...g, but: jacketOf(g) }, me));
  };
  const ana = person("Ana", { but: "but-fluo" }),
    duo = [ana, person("Ben", { but: "but-rose" })];
  assert.deepEqual(told(duo, 0, 0), ["but-fluo", "Vert fluo", "son cochonnet"]);
  assert.deepEqual(told(duo, 1, 0), ["but-rose", "Rose fluo", "son cochonnet"]);
  // A computer throws the one of a person.
  assert.deepEqual(told([ana, bot(1)], 1, 0), ["but-fluo", "Vert fluo", "ton cochonnet"]);
  assert.equal(told([ana, bot(1)], 1, -1)[2], "le cochonnet d’Ana");
  assert.equal(told([bot(0), bot(1), duo[1], bot(3)], 0, -1)[2], "le cochonnet de Ben");
  assert.deepEqual(told([bot(0), bot(1)], 0, -1).slice(1), ["Le tout pourri", "le cochonnet"]);
  // A drink stays out of a game with a child: nobody brought the one that replaces it.
  assert.deepEqual(told([person("Ana", { but: "but-ricarreau" }), person("Lou", { kid: true })], 0, 1).slice(1), ["Le tout pourri", "le cochonnet"]);
});
test("Une revanche refait un tirage, pas une épreuve, une mène suivante ni un enfant", () => {
  const g = match(1, [person("Ana"), person("Ben")]);
  assert.equal(isRedrawn(g, false), true);
  assert.equal(isRedrawn(g, true), false);
  assert.equal(isRedrawn({ ...g, round: 2 }, false), false);
  assert.equal(isRedrawn({ ...g, last: { id: 1 } }, false), false);
  assert.equal(isRedrawn(startKid("port", true), false), false);
  assert.equal(isRedrawn(startDefi("Ana", "port"), false), false);
});
test("La pièce a le temps de tourner et le résultat d’être lu avant que l’écran s’ouvre", () => {
  for (const least of [shortest.online, shortest.local, shortest.again]) {
    assert.equal(coinAt(0, least), "");
    assert.equal(coinAt(least - coin.rest - 1, least), "spin");
    assert.equal(coinAt(least - coin.rest, least), "landed");
    assert.notEqual(coinAt(least - coin.rest - 1, least, true), "spin", "Sans animation, elle ne tourne pas");
  }
  // The server holds a return game for longer than the screens of the players.
  assert.ok(longest.again > shortest.again + 1000);
});
test("L’affiche montre les boules que chacun joue, et sa sacoche", () => {
  const duel = match(1, [person("Ana", { sac: "sac-cuir" }), bot(1)]);
  assert.deepEqual([kitOf(duel, 0), kitOf(duel, 1)], [{ boules: 3, bag: "sac-cuir" }, { boules: 3, bag: null }]);
  // From a game started before the bags, or an unknown one: the usual one.
  const trio = match(3, [0, 1, 2, 3, 4, 5].map((i) => person("P" + i, { kit: i >> 1, sac: i ? undefined : "sac-inconnu" })));
  for (const i of [0, 1, 5]) assert.deepEqual(kitOf(trio, i), { boules: 2, bag: usualBag });
});
test("Chaque face de la pièce montre le but de son équipe", () => {
  const keys = (players, startTurn) => {
    const g = { ...match(players.length / 2, players), startTurn };
    return coinJacks({ ...g, but: jacketOf(g) }).map((face) => face.key);
  };
  const ana = person("Ana", { but: "but-fluo" }),
    ben = person("Ben", { but: "but-rose" });
  for (const first of [0, 1]) assert.deepEqual(keys([ana, ben], first), ["but-fluo", "but-rose"]);
  // The pointeur of each side, whatever the seats.
  const team = [person("Cam", { kit: 2, but: "but-coq" }), ben, ana, person("Dan", { kit: 2, but: "but-coq" })];
  for (const first of [2, 1]) assert.deepEqual(keys(team, first), ["but-fluo", "but-rose"]);
  // A computer throws the one of a person: the same on both faces.
  for (const first of [0, 1]) assert.deepEqual(keys([ana, bot(1)], first), ["but-fluo", "but-fluo"]);
});

test("Les rôles tirés au sort se découvrent avant la pièce, et tout tient dans le temps d’attente", () => {
  const least = shortest.online + lotTime, falls = lots.wait + lots.spin;
  assert.equal(lotAt(0), "wait");
  assert.equal(lotAt(falls - 1), "spin");
  assert.equal(lotAt(falls), "landed");
  assert.equal(lotAt(falls - 1, true), "wait");
  assert.equal(coinAt(falls + lots.rest, least), "");
  assert.ok(least < longest.online);
});
