import test from "node:test";
import assert from "node:assert/strict";
import { tipFor, resultTip } from "../lib/tips.mjs";
import { lobby, start, begin, bot, adjudicate, sideName } from "../lib/game.mjs";

const jack = { id: 50, k: 3, player: 0, x: 0, z: 7 };
const boule = (id, player, x, z = 7) => ({ id, k: 1, player, x, z });
// A game in progress: team 0 opened, `actor` has just thrown the last boule of `balls`.
function game(balls = [], actor = 0, left = [2, 2, 2, 2]) {
  const g = lobby(2);
  g.players = g.players.map((_, i) => ({ ...bot(i), bot: false }));
  start(g, 0);
  if (!balls.length) return g;
  g.phase = "play";
  g.balls = balls;
  g.left = left;
  g.last = { actor, before: balls.slice(0, -1) };
  adjudicate(g, actor, () => 0.99);
  return g;
}
const seen = (...ids) => new Set(ids);

test("La première astuce présente le cochonnet, puis la première boule", () => {
  const g = game();
  assert.equal(tipFor(g).id, "rond");
  assert.equal(tipFor(g, { seen: seen("rond") }).id, "but");
  g.phase = "play";
  g.balls = [jack];
  g.last = { actor: 0, before: [] };
  assert.equal(tipFor(g, { seen: seen("but") }).id, "premiere");
  // No one has played yet: this is not a tie.
  assert.equal(tipFor(g, { seen: seen("but", "premiere") }), null);
});

test("L’astuce dit qui a le point et à qui c’est de jouer", () => {
  const tip = tipFor(game([jack, boule(1, 0, 0.5)], 0));
  assert.equal(tip.id, "point");
  assert.match(tip.title, /Les Cigales ont le point/);
  assert.match(tip.text, /aux Fadas de jouer/);
});

test("L’astuce explique pourquoi la même équipe rejoue", () => {
  const g = game([jack, boule(1, 0, 0.3), boule(2, 1, 0.8)], 1);
  assert.equal(g.turn % 2, 1);
  const tip = tipFor(g, { seen: seen("point") });
  assert.equal(tip.id, "rejoue");
  assert.match(tip.title, /encore aux Fadas/);
});

test("L’astuce explique pourquoi l’équipe qui a le point finit ses boules", () => {
  const g = game([jack, boule(1, 0, 0.3), boule(2, 1, 0.8)], 1, [1, 0, 1, 0]);
  const tip = tipFor(g);
  assert.equal(tip.id, "sec");
  assert.match(tip.text, /Les Fadas n’ont plus de boules/);
});

test("Égalité, cochonnet déplacé et plusieurs points ont leur astuce", () => {
  assert.equal(tipFor(game([jack, boule(1, 0, 0.5), boule(2, 1, -0.5)], 1)).id, "egalite");
  const g = game([jack, boule(1, 0, 0.5)], 0);
  g.last.before = [{ ...jack, z: 6.5 }];
  assert.equal(tipFor(g).id, "bouge");
  const two = game([jack, boule(1, 0, 0.3), boule(2, 2, 0.4), boule(3, 1, 0.8)], 1);
  const tip = tipFor(two, { seen: seen("point", "rejoue") });
  assert.equal(tip.id, "compte");
  assert.match(tip.text, /2 points/);
});

test("Pointer et tirer ne sont expliqués qu’à la personne qui joue", () => {
  const g = game([jack, boule(1, 0, 0.5)], 0),
    known = seen("point", "rejoue");
  assert.equal(tipFor(g, { seen: known }), null);
  assert.equal(tipFor(g, { seen: known, playing: true }).id, "choix");
  known.add("choix");
  assert.equal(tipFor(g, { seen: known, playing: true }).id, "gestes");
  known.add("gestes");
  assert.equal(tipFor(g, { seen: known, playing: true }).id, "tirs");
  known.add("tirs");
  assert.equal(tipFor(g, { seen: known, playing: true }), null);
});

test("L’explication de la mène suit le résultat compté par le jeu", () => {
  const none = [0, 0, 0, 0];
  const end = (balls, left = none) => game(balls, 1, left);
  assert.match(resultTip(end([jack, boule(1, 0, 0.3), boule(2, 1, 0.8)])), /Une seule boule des Cigales/);
  assert.match(resultTip(end([jack, boule(1, 0, 0.3), boule(2, 2, 0.4), boule(3, 1, 0.8)])), /2 boules des Cigales/);
  assert.match(resultTip(end([jack, boule(2, 1, 0.8)])), /n’ont plus de boule sur le terrain/);
  assert.match(resultTip(end([jack, boule(1, 0, 0.5), boule(2, 1, -0.5)])), /personne ne marque/);
  const out = [boule(1, 0, 0.3), boule(2, 1, 0.8)];
  assert.match(resultTip(end(out, [1, 0, 1, 0])), /Les Cigales étaient la seule équipe/);
  assert.match(resultTip(end(out, [1, 1, 1, 1])), /Personne ne marque/);
});

test("Une mène nulle ne dit pas que l’équipe a marqué", () => {
  const g = game([jack, boule(1, 0, 0.5), boule(2, 1, -0.5)], 1, [0, 0, 0, 0]);
  begin(g);
  assert.match(tipFor(g).text, /Personne n’a marqué/);
  g.round = 3;
  const next = () => tipFor(g, { seen: seen("mene") }).text;
  assert.match(next(), /arriver à 13 points/);
  g.goal = 7;
  assert.match(next(), /arriver à 7 points/);
});

test("En tête-à-tête, les prénoms remplacent les équipes", () => {
  const g = lobby(1);
  g.players = ["Julian", "Ludo"].map((name, i) => ({ ...bot(i), name, bot: false }));
  start(g, 0);
  assert.equal(sideName(g, 1), "Ludo");
  g.phase = "play";
  g.balls = [jack, boule(1, 0, 0.5)];
  g.left = [2, 3];
  g.last = { actor: 0, before: [jack] };
  adjudicate(g, 0, () => 0.99);
  const tip = tipFor(g);
  assert.equal(tip.title, "Julian a le point");
  assert.match(tip.text, /à Ludo de jouer/);
  g.result = { team: 0, n: 1, reason: "Mesure" };
  for (const text of [resultTip(g), resultTip({ ...g, result: { team: 0, n: 2, reason: "But nul" } })]) assert.doesNotMatch(text, /Cigales|Fadas|undefined/);
  assert.equal(sideName({ ...g, defi: {} }, 0), "Les Cigales");
});
