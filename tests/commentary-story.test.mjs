import test from "node:test";
import assert from "node:assert/strict";
import { createCommentator, hintsOf, lines } from "../lib/commentary.mjs";
import { changesOf, guessOf, jackHintsOf, jackShotOf, pronosOf, situationsOf, swingOf } from "../lib/commentary-story.mjs";

const jack = { id: 1, k: 3, player: 0, x: 0, z: 8 };
const boule = (id, player, x, z = 8) => ({ id, k: 1, player, x, z });
// Une mène en cours : `before` avant le lancer, `balls` après. Le joueur 0 vient de jouer, à qui le tour : `turn`.
const play = (before, balls, more = {}) => ({
  phase: "play", size: 2, left: [2, 2, 2, 2], round: 1, turn: 1, score: [0, 0], map: "port",
  players: Array.from({ length: 4 }, () => ({ name: "Zoé", kit: 1, bot: false })),
  balls: [jack, ...balls],
  ...more,
  last: { id: 9, k: 1, actor: 0, aim: { style: 0, x: 0, z: 8 }, before: [jack, ...before], ...more.last },
});
const rival = boule(2, 1, 0.4);

test("Ce que le coup change est vrai : point repris, devant, derrière", () => {
  const took = changesOf(play([rival], [rival, boule(9, 0, 0, 7.85)]), {});
  assert.ok([1, 2, 3, 7, 11].every((n) => took.includes(n)), took.join());
  assert.ok(!took.includes(4));
  const beyond = changesOf(play([rival], [rival, boule(9, 0, 0, 8.7)], { turn: 0 }), {});
  assert.ok(beyond.includes(4) && !beyond.includes(1), beyond.join());
  // « Faut recommencer » : touchée, le point reste en face, et la même équipe rejoue.
  const kept = play([rival, boule(4, 1, 0.5)], [boule(4, 1, 0.5), boule(9, 0, 2)], { turn: 0, last: { aim: { style: 2, x: 0.4, z: 8 } } });
  assert.ok(changesOf(kept, { strike: "frappe" }).includes(5));
  assert.ok(!changesOf(kept, {}).includes(5));
  assert.deepEqual(changesOf({ ...kept, phase: "end" }, { strike: "frappe" }), []);
});

test("La situation compte les boules et les points du bon côté", () => {
  const g = (left, balls, turn = 0) => play([], balls, { left, turn });
  assert.ok(situationsOf(g([1, 0, 0, 0], [rival])).includes(6));
  assert.ok(situationsOf(g([1, 0, 0, 0], [rival])).includes(4));
  assert.ok(situationsOf(g([1, 1, 0, 0], [rival])).includes(3));
  assert.ok(situationsOf(g([2, 0, 0, 0], [boule(2, 0, 0.4)])).includes(5));
  assert.ok(situationsOf(g([2, 1, 1, 1], [rival])).includes(1));
  const three = situationsOf(g([2, 0, 0, 0], [rival, boule(4, 1, 0.5), boule(6, 1, 0.6)]));
  assert.ok(three.includes(13) && !three.includes(12));
  assert.equal(guessOf(g([2, 2, 2, 2], [boule(2, 1, 0.1)])), "tire");
  assert.equal(guessOf(g([2, 2, 2, 2], [boule(2, 1, 0.9)])), "pointe");
  assert.equal(guessOf(g([2, 2, 2, 2], [boule(2, 0, 0.1)])), null);
});

test("Le tir au bouchon se propose quand il sauve la mène, jamais quand il offre des points", () => {
  const down = [rival, boule(4, 1, 0.5), boule(6, 1, 0.6)],
    g = (left, balls = down, at = jack) => ({ ...play([], balls, { left, turn: 0 }), balls: [at, ...balls] });
  assert.deepEqual(jackHintsOf(g([1, 0, 0, 0])), ["indice-petit", "indice-sauver"]);
  assert.deepEqual(jackHintsOf(g([1, 0, 0, 0], down.slice(0, 2))), ["indice-sauver"]);
  // Dernière boule de l'équipe, mais il en reste en face : bouchon dehors, elles vaudraient un point chacune.
  assert.deepEqual(jackHintsOf(g([1, 1, 0, 0])), []);
  assert.deepEqual(jackHintsOf(g([1, 0, 0, 0], [boule(2, 0, 0.4)])), []);
  assert.deepEqual(jackHintsOf(g([1, 0, 0, 0], down, { ...jack, z: 9.8 })), []);
  assert.ok(hintsOf(g([2, 0, 0, 0])).includes("indice-but"));
});

test("Un tir au bouchon est reconnu à sa cible et raconté selon ce qu'il donne", () => {
  const down = [rival, boule(4, 1, 0.5)], aim = { style: 2, x: 0, z: 8 };
  const shot = (balls, more = {}) => jackShotOf({ ...play(down, [], { ...more, last: { aim, ...more.last } }), balls });
  assert.deepEqual(shot([jack, ...down]), { key: "petit-rate", takes: [1, 2, 3, 4] });
  assert.deepEqual(shot([{ ...jack, x: 0.05 }, ...down]), { key: "petit-bouge", takes: [1] });
  assert.deepEqual(shot([{ ...jack, x: 0.8 }, ...down]), { key: "petit-bouge", takes: [2, 4] });
  assert.deepEqual(shot([{ ...jack, x: -2 }, ...down, boule(8, 0, -2.1)], { last: { before: [jack, ...down, boule(8, 0, -2.1)] } }), { key: "petit-bouge", takes: [3] });
  // Il reprend le point, mais sa boule est à 3 m du bouchon : rien ne s'est collé.
  assert.deepEqual(shot([{ ...jack, x: -2 }, ...down.map((b) => ({ ...b, x: 6 })), boule(8, 0, -5)], { last: { before: [jack, ...down, boule(8, 0, -5)] } }), { key: "petit-bouge", takes: [] });
  // Dehors : « la mène est sauvée » seulement si l'autre équipe avait le point et n'en marque pas.
  const out = { phase: "end", result: { reason: "But nul", team: -1, n: 0 } };
  assert.deepEqual(shot(down, out).takes, [1, 3, 4, 2, 5]);
  assert.deepEqual(shot(down, { ...out, result: { reason: "But nul", team: 1, n: 2 } }).takes, [1, 3, 4]);
  // Il visait une boule, ou il pointait : ce n'est pas un tir au bouchon.
  assert.equal(shot([jack, ...down], { last: { aim: { style: 2, x: 0.4, z: 8 } } }), null);
  assert.equal(shot([jack, ...down], { last: { aim: { ...aim, style: 1 } } }), null);
  // Une boule d'en face près du bouchon : c'est elle qu'il tirait, même si le repère est plus près du bouchon.
  const close = [jack, boule(2, 1, 0.1)];
  for (const x of [0, 0.04, 0.09])
    assert.equal(shot([{ ...jack, x: 2 }], { last: { aim: { style: 2, x, z: 8 }, before: close, hit: "jack" } }), null);
  // La boule jouée a touché une boule en premier : le bouchon est parti par ricochet.
  assert.equal(shot([{ ...jack, x: 2 }, ...down], { last: { hit: "hit" } }), null);
});

test("Une remontée se remarque quand elle est vraie", () => {
  const h = (...menes) => menes.map(([team, n]) => ({ team, n }));
  assert.deepEqual(swingOf(h([0, 6], [1, 3])), [1]);
  assert.deepEqual(swingOf(h([0, 5], [1, 4])), [2]);
  assert.deepEqual(swingOf(h([0, 5], [1, 5])), [4]);
  assert.deepEqual(swingOf(h([0, 4], [1, 5])), [3]);
  assert.deepEqual(swingOf(h([0, 4], [0, 2])), []);
  assert.deepEqual(swingOf(h([0, 2], [1, 3])), []);
  assert.deepEqual(swingOf(h([0, 5], [-1, 0])), []);
});

test("Le terrain se présente avant le premier bouchon, une seule fois et avec ses propres phrases", () => {
  const start = (map, more) => ({ phase: "jack", size: 2, round: 1, turn: 0, score: [0, 0], balls: [], left: [2, 2, 2, 2], map, players: [], ...more });
  for (const map of ["port", "nuit", "candou", "finale", "vague", "masters"]) {
    const [id] = createCommentator().welcome(start(map));
    assert.ok(id.startsWith(`terrain-${map}-`) && lines[id], id);
  }
  assert.equal(createCommentator().welcome(start("port", { round: 2 })), null);
  assert.equal(createCommentator().welcome(start("port", { defi: { n: 1, most: 4 } })), null);
});

test("Dans un temps mort, il raconte une histoire, puis se retient plusieurs lancers", () => {
  const say = createCommentator(), g = play([], [rival]), at = (id, more) => ({ ...g, last: { ...g.last, id }, ...more });
  const [first] = say.idle(at(9));
  assert.match(first, /^temps-mort-/);
  assert.equal(say.idle(at(12)), null);
  assert.notEqual(say.idle(at(15))[0], first);
  // Ni dans une fin serrée, ni avant le premier lancer, ni sur une minute qui n'existe pas.
  assert.equal(createCommentator().idle(at(9, { score: [11, 11] })), null);
  assert.equal(createCommentator().idle({ ...g, last: null }), null);
  const quick = createCommentator(), heard = [];
  for (let id = 9; id < 200; id += 6) heard.push(quick.idle(at(id, { chrono: 20 }))?.[0]);
  assert.ok(!heard.includes("temps-mort-3") && !heard.includes("temps-mort-17"));
  assert.ok(heard.includes("temps-mort-1"));
});

test("Les chances de gagner : perdu, revenu, renversé, et le pronostic rappelé à la fin", () => {
  const keys = (path, more) => pronosOf(path, more).map(([key]) => key),
    takes = (path, key, more) => pronosOf(path, more).find(([k]) => k === key)?.[1];
  assert.deepEqual(keys([0.5]), []);
  assert.deepEqual(keys([0.5, 0.55]), []);
  // « Une chance sur cent » : seulement quand le sol affiche 1 %.
  assert.deepEqual(takes([0.4, 0.2, 0.04], "prono-bas"), [2, 3, 4]);
  assert.deepEqual(takes([0.6, 0.8, 0.99], "prono-bas"), [1, 2, 3, 4]);
  assert.deepEqual(keys([0.2, 0.04]), []); // une seule mène
  // Il ne rappelle que ce qu'il a dit, de la même équipe.
  const doomed = { team: 0, id: "prono-bas-2" };
  assert.deepEqual(takes([0.5, 0.04, 0.03], "prono-rappel", { doomed }), [1]);
  assert.deepEqual(keys([0.5, 0.96, 0.97], { doomed }), []);
  assert.deepEqual(takes([0.5, 0.04, 0.2, 0.4], "prono-remonte", { doomed }), [1, 2, 3]);
  assert.deepEqual(takes([0.5, 0.1, 0.2, 0.4], "prono-remonte"), [1, 3]);
  assert.deepEqual(keys([0.6, 0.75, 0.45]), ["prono-bascule", "prono-choc"]);
  assert.deepEqual(keys([0.5, 0.45, 0.52], { late: true }), ["prono-moitie"]);
  // La fin.
  assert.deepEqual(takes([0.5, 0.04, 0.3, 1], "prono-exploit", { doomed, winner: 0 }), [1, 2]);
  assert.deepEqual(takes([0.5, 0.04, 0], "prono-juste", { doomed, winner: 1 }), [1, 2]);
  assert.deepEqual(keys([0.5, 0.3, 0], { winner: 1 }), []);
  // Le chiffre n'est écrit par terre qu'au Pastaga Masters.
  assert.deepEqual(takes([0.5, 0.01], "prono-sol", { floor: true, doomed: { team: 0, id: "prono-bas-3" } }), [1, 2, 3, 4, 5]);
  assert.deepEqual(keys([0.5, 0.45], { floor: true, joked: true }), []);
  assert.ok(!keys([0.5, 0.01]).includes("prono-sol"));
});

test("Dans une partie en 7, Dédé ne parle jamais d'une partie en treize", () => {
  const g = play([], [rival]),
    told = (goal) => {
      const say = createCommentator(), heard = [];
      for (let id = 9; id < 400; id += 3) for (const said of [say.idle({ ...g, goal, last: { ...g.last, id } }), say.supporter({ ...g, goal, last: { ...g.last, id } }, "pique")]) heard.push(...(said ?? []));
      return heard.filter((id) => /treize/i.test(lines[id]));
    };
  assert.deepEqual(told(7), []);
  assert.deepEqual(told(13).toSorted(), ["supporter-5", "temps-mort-6"]);
});

test("« Pas une ratée depuis le début » : six boules vues, toutes propres", () => {
  const mine = (x) => boule(9, 0, x),
    run = (gaps, boules = (n) => n + 1) => {
      const say = createCommentator();
      return gaps.flatMap((x, n) => {
        const g = play([rival], [rival, mine(x)], { goal: 13, deeds: [{ boules: boules(n), calls: {} }, {}, {}, {}], last: { id: 9 + 4 * n } });
        g.balls = g.balls.map((b) => (b.id === 9 ? { ...b, id: g.last.id } : b));
        return say.live(g, { touch: null, drop: 0, jack: null, near: 1, stop: 1, over: 1, settled: 1, lost: null, exit: null, passed: null, depth: null, second: null, bounce: null }).flatMap(({ ids }) => ids);
      }).includes("fil-propre-1");
    },
    good = Array(12).fill(0.35);
  assert.equal(run(good), true);
  // Une seule boule à 45 cm, sans le point.
  assert.equal(run([0.5, ...good]), false);
  // Le jeu rouvert en route : les premières boules n'ont pas été vues.
  assert.equal(run(good, (n) => n + 4), false);
});
