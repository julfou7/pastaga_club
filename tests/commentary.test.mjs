import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { opponent, recordings, serious, several } from "../lib/commentary-lines.mjs";
import { createCommentator, hintsOf, lines, momentOf } from "../lib/commentary.mjs";

const jack = { id: 1, k: 3, player: 0, x: 0, z: 8 };
const boule = (id, player, x, z = 8) => ({ id, k: 1, player, x, z });
const target = boule(2, 1, 0.3);
const play = (x, { id = 3, round = 1, actor = 0, before = [target], balls = before, call, shot = false } = {}) => ({
  phase: "play", size: 2, left: [2, 3, 3, 3],
  round,
  score: [0, 0],
  balls: [jack, ...balls, ...(x == null ? [] : [boule(id, actor, x)])],
  last: { id, k: 1, actor, aim: { style: shot ? 2 : 0 }, before: [jack, ...before], call, hit: shot ? "hit" : null },
});
const over = (n, score = [n, 0], goal = 13) => ({
  ...play(0.3, { call: "carreau", shot: true }),
  score, goal, phase: score.includes(goal) ? "won" : "end",
  result: { n, team: n ? 0 : -1 },
});

test("Chaque réplique a sa prise, son texte et assez de variantes pour ne pas lasser", () => {
  const files = Object.keys(lines).map((id) => id + ".mp3");
  assert.equal(new Set(Object.values(lines)).size, files.length);
  assert.deepEqual(readdirSync("public/sons/voix").sort(), files.sort());
  for (const moment of ["reprise", "manque", "trou", "carreau", "frappe", "un", "deux", "nari", "court"])
    assert.ok(recordings[moment].length >= 4, moment);
});

test("Ouverture, point de départ, sortie et tir manqué", () => {
  assert.equal(momentOf({ last: null }), null);
  const g = play(0.2);
  g.last.k = 3;
  assert.equal(momentOf(g), null);
  const first = play(0.1, { before: [] });
  assert.equal(momentOf(first), "entame");
  assert.equal(momentOf({ ...first, left: [2, 2, 2, 3] }), null);
  assert.equal(momentOf(play(0.6)), null);
  assert.equal(momentOf(play(null, { call: "dehors" })), "dehors");
  assert.equal(momentOf(play(2, { call: "nari" })), "nari");
  assert.equal(momentOf(play(2, { shot: true, call: "chien" })), "chien");
  assert.equal(momentOf(play(2, { shot: true, call: "trou" })), "trou");
});

test("Reprise seulement si le point était en face et si la nouvelle boule le prend", () => {
  assert.equal(momentOf(play(0.2)), "reprise");
  assert.equal(momentOf(play(0.2, { actor: 4 })), "reprise");
  assert.equal(momentOf(play(0.12)), "belle");
  assert.equal(momentOf(play(0.2, { call: "bec" })), "bec");
  assert.equal(momentOf(play(0.05, { call: "biberon" })), "biberon");
  assert.equal(momentOf(play(0.1, { before: [target, boule(4, 2, 0.2)] })), "rajout2");
  assert.equal(momentOf(play(0.5, { before: [target, boule(4, 2, 0.35)], balls: [boule(4, 2, 0.35)] })), null);
});

test("Une reprise pour la gagne reste provisoire dans les deux formats", () => {
  for (const goal of [7, 13]) {
    const g = { ...play(0.2), goal };
    assert.equal(momentOf({ ...g, score: [goal - 1, 0] }), "gagne");
    assert.equal(momentOf({ ...g, score: [0, goal - 1] }), "defense");
    assert.equal(momentOf({ ...g, score: [goal - 2, 0] }), "reprise");
  }
});

test("Un point serré concerne la boule jouée et la meilleure adverse, même derrière", () => {
  assert.equal(momentOf(play(-0.31)), "serre");
  assert.equal(momentOf(play(-0.29)), "serre");
  assert.equal(momentOf(play(-0.3)), "serre");
  assert.equal(momentOf(play(-0.33)), "manque");
  assert.equal(momentOf(play(0.9, { before: [target, boule(4, 0, -0.31)] })), null);
});

test("Le tir tient compte des boules chassées et du point réellement obtenu", () => {
  const shot = { shot: true, balls: [boule(2, 1, 1.1)] };
  assert.equal(momentOf(play(2, shot)), "reste");
  assert.equal(momentOf(play(0.7, shot)), "tir-reprise");
  assert.equal(momentOf(play(2, { ...shot, balls: [target], call: "casquette" })), "casquette");
  const carreau = play(0.3, { ...shot, call: "carreau" });
  assert.equal(momentOf(carreau), "carreau");
  assert.equal(momentOf({ ...carreau, score: [12, 4] }), "place");
  assert.equal(momentOf(play(0.3, { ...shot, call: "carreau", balls: [...shot.balls, boule(4, 1, 0.1)] })), "carreau");
  assert.equal(momentOf(play(0.5, { ...shot, call: "palet" })), "palet");
  const two = { ...shot, before: [target, boule(4, 1, 0.5)], call: "carambolage" };
  assert.equal(momentOf(play(null, two)), "double");
  assert.equal(momentOf(play(null, { ...two, balls: [] })), "double");
});

test("Un seul verdict, même après un carreau ou la sortie du but, en 7 et en 13", () => {
  assert.equal(momentOf(over(1)), "un");
  assert.equal(momentOf(over(3)), "trois");
  assert.equal(momentOf(over(5)), "grosse");
  assert.equal(momentOf({ ...over(0), balls: [] }), "nulle");
  assert.equal(momentOf({ ...over(2), balls: [] }), "deux");
  assert.equal(momentOf(over(2, [13, 8])), "treize");
  assert.equal(momentOf(over(2, [13, 0])), "fanny");
  assert.equal(momentOf(over(2, [7, 0], 7)), "sept");
});

test("Égalité, seuils et victoire serrée suivent la marque réelle", () => {
  assert.equal(momentOf(over(2, [4, 4])), "egalite");
  assert.equal(momentOf(over(1, [12, 8])), "douze");
  assert.equal(momentOf(over(1, [6, 4], 7)), "six");
  assert.equal(momentOf(over(1, [6, 4])), "un");
  assert.equal(momentOf(over(1, [13, 12])), "victoire");
  assert.equal(momentOf(over(4)), "quatre");
});

test("Direction du raté et déplacement du but", () => {
  const pointed = (z) => {
    const g = play(0);
    g.balls.at(-1).z = z;
    return g;
  };
  assert.equal(momentOf(pointed(7.5)), "court");
  assert.equal(momentOf(pointed(8.5)), "long");
  const g = play(0.2);
  g.balls[0] = { ...jack, z: 8.6 };
  assert.equal(momentOf(g), "bouchon");
});

const all = (said) => said.filter(Boolean).flat();

test("Les reprises se suivent sans répétition, dans le même ordre sur tous les appareils", () => {
  const n = recordings.reprise.length;
  const game = Array.from({ length: n }, (_, i) => play(0.2, { id: 3 + 2 * i }));
  const spoken = game.map(createCommentator());
  assert.deepEqual(game.map(createCommentator()), spoken);
  assert.equal(new Set(all(spoken)).size, n);
  assert.ok(all(spoken).every((id) => lines[id] && id.startsWith("reprise-")));
  // Une autre partie, donc un autre sol, ne commence pas toujours par la même phrase.
  const first = Array.from({ length: 12 }, (_, i) => createCommentator()({ ...play(0.2), soil: { seed: i } })[0]);
  assert.ok(new Set(first).size > 2);
});

test("Une réaction forte peut suivre une reprise. La troisième attend, le verdict reste prioritaire", () => {
  const pick = createCommentator();
  assert.ok(pick(play(0.2)));
  assert.match(pick(play(0.05, { id: 4, call: "biberon" }))[0], /^biberon-/);
  assert.equal(pick(play(0.3, { id: 5, call: "carreau", shot: true })), null);
  const win = over(1, [13, 8]);
  win.last.id = 6;
  assert.match(pick(win)[1], /^treize-/); // après « Un point »
});

test("Les ratés ordinaires ne se commentent pas coup sur coup, le même tireur se fait chambrer", () => {
  const pick = createCommentator();
  const miss = (id, actor = 0) => play(null, { id, actor, before: [boule(2, 1 - (actor % 2), 0.3)], shot: true, call: "trou" });
  assert.match(pick(miss(3))[0], /^trou-\d/);
  assert.equal(pick(miss(4, 1)), null);
  assert.match(pick(miss(9))[0], /^(trou-encore|gag-trou)-/);
  assert.match(pick(miss(15, 2))[0], /^(trou|gag-trou)-\d/);
});

test("Le premier bouchon lance la partie, pas les suivants", () => {
  const thrown = (round) => {
    const g = play(0.2, { round });
    g.last.k = 3;
    return g;
  };
  assert.match(createCommentator()(thrown(1))[0], /^accueil-/);
  assert.equal(createCommentator()(thrown(2)), null);
  assert.equal(createCommentator()({ ...thrown(1), defi: { n: 1, most: 4 } }), null);
});

test("La marque suit la phrase de la mène, avec ou sans le nom de l'équipe", () => {
  const after = (g) => createCommentator()(g).find((id) => id.startsWith("score-"));
  for (let high = 1; high <= 12; high++)
    for (let low = 0; low <= 12; low++) {
      if (high === 12 && low === 12) continue;
      const id = after(over(1, [high, low]));
      const [a, b] = [Math.max(high, low), Math.min(high, low)];
      const team = high > low ? "cigales" : "fadas";
      assert.ok(lines[id], id);
      assert.ok([`score-${a}-${b}`, ...(a === b ? [] : [`score-${team}-${a}-${b}`])].includes(id), `${high}-${low} : ${id}`);
    }
  const drawn = (score) => createCommentator()({ ...over(0, score) });
  assert.equal(drawn([0, 0]).length, 1);
  assert.match(drawn([3, 5])[1], /^score-(fadas-)?5-3$/);
  // Une victoire en sept n'est pas un simple sept à trois.
  const seven = createCommentator()(over(1, [7, 3], 7));
  assert.match(seven[2], /^score-(cigales-7-3-fin|7-3)$/);
  // La fanny et le douze partout donnent déjà la marque.
  assert.ok(!createCommentator()(over(2, [13, 0])).some((id) => id.startsWith("score")));
  assert.equal(createCommentator()(over(1, [12, 12])).length, 2);
});

test("Le nombre de points de la mène se dit toujours, une seule fois, avant la marque", () => {
  const words = [, /\b(un|seul)\b|qu’un/i, /\bdeux\b/i, /\btrois\b/i, /\bquatre\b/i, /\bcinq\b/i],
    counts = (id) => /^(un|deux|trois|quatre|compte\d|solo3)-/.test(id) && id !== "deux-1",
    history = [1, 2, 1].map((n) => ({ n, team: 0 })),
    seen = new Set();
  for (const goal of [7, 13])
    for (const [a, b] of [[5, 5], [6, 2], [5, 0], [5, 3], [12, 4], [goal, 0], [goal, 3], [goal, goal - 1]])
      for (let n = 1; n <= Math.min(a, 5); n++)
        for (const reason of ["Mesure", "But nul"])
          for (let seed = 0; seed < 12; seed++) {
            if (a > goal) continue;
            const g = over(n, [a, b], goal),
              said = createCommentator()({ ...g, result: { ...g.result, reason }, history, soil: { seed } }),
              told = said.filter(counts),
              label = `${n} point(s), ${a}-${b} en ${goal} : ${said}`;
            assert.equal(told.length, 1, label);
            assert.match(lines[told[0]], words[n], label);
            const score = said.findIndex((id) => id.startsWith("score-"));
            if (score >= 0) assert.ok(said.indexOf(told[0]) < score, label);
            for (const id of said) seen.add(id);
          }
  for (const id of ["deux-1", "grosse-1", "but-nul-points-1", "egalite-1", "fanny-1", "compte5-1"]) assert.ok(seen.has(id), id);
  // Personne ne marque : rien à compter. Six points n'ont pas encore d'enregistrement.
  assert.ok(!createCommentator()(over(0, [3, 5])).some(counts));
  assert.ok(!createCommentator()(over(6, [6, 0])).some(counts));
});

test("Le but nul se distingue d'une égalité", () => {
  const nul = (n) => ({ ...over(n, [2, 1]), result: { n, team: n ? 0 : -1, reason: "But nul" } });
  assert.equal(momentOf(nul(0)), "but-nul");
  assert.equal(momentOf(nul(3)), "but-nul-points");
});

const people = (...names) => names.map((name, i) => ({ name, kit: i < 2 ? 0 : 2, bot: false }));
const samples = (make) =>
  all(Array.from({ length: 60 }, (_, i) => createCommentator()(make({ soil: { seed: i } }))));

test("Dédé chambre le joueur par son prénom, et félicite sur un beau coup", () => {
  const players = people("Victorien", "Kévin", "Zoé", "Marius");
  const missed = samples((g) => ({ ...play(null, { shot: true, call: "trou" }), players, ...g }));
  assert.ok(missed.some((id) => id.startsWith("victorien-mal-")));
  assert.ok(!missed.some((id) => id.includes("bien")));
  const good = samples((g) => ({ ...play(0.2), players, ...g }));
  assert.ok(good.some((id) => id.startsWith("victorien-bien-")));
  assert.ok(!good.some((id) => id.includes("-mal")));
  // Un prénom sans vanne à lui est interpellé, un prénom inconnu reste anonyme.
  const kevin = samples((g) => ({ ...play(0.12, { actor: 1, before: [boule(2, 0, 0.3)] }), players, ...g }));
  assert.ok(kevin.includes("appel-kevin-bien"));
  const zoe = samples((g) => ({ ...play(0.12, { actor: 2 }), players, ...g }));
  assert.ok(zoe.every((id) => /^(belle|gang-bien)-/.test(id)));
});

test("« Le petit truc rouge » ne se dit pas au Vieux-Port, où le cochonnet est jaune", () => {
  const players = people("Bastien", "Kévin", "Zoé", "Marius"),
    heard = (map) => samples((g) => ({ ...play(null, { shot: true, call: "trou" }), players, ...g, map }));
  assert.ok(heard("candou").includes("bastien-mal-2"));
  for (const map of ["port", "nuit"]) {
    assert.ok(heard(map).some((id) => id.startsWith("bastien-mal-")));
    assert.ok(!heard(map).includes("bastien-mal-2"));
  }
});

test("Une vanne à un prénom ne sert qu'une fois par partie", () => {
  const players = people("Victorien", "Ludo", "Théo", "William"), pick = createCommentator(), heard = [];
  for (let i = 0; i < 160; i++) heard.push(pick({ ...play(0.2, { id: 3 + 2 * i }), players }));
  const roasts = all(heard).filter((id) => id.startsWith("victorien-"));
  assert.ok(roasts.length > 3);
  assert.equal(new Set(roasts).size, roasts.length);
});

test("Le prénom vient toujours devant, et « Oh, Kévin ! » une seule fois par partie", () => {
  for (const [shot, mood] of [[false, "bien"], [true, "mal"]]) {
    const players = people("Kévin", "Sam", "Zoé", "Lou"), pick = createCommentator(), shared = [];
    let called = 0, ordinary = 0;
    for (let i = 0; i < 400; i++) {
      // Un tir touché entre deux ratés : deux ratés de suite ont leurs propres phrases.
      if (shot) pick({ ...play(0.2, { id: 13 + 20 * i, shot, before: [target], balls: [] }), players });
      const said = pick({ ...play(shot ? 2 : 0.2, { id: 23 + 20 * i, shot, call: shot ? "trou" : undefined }), players }) ?? [];
      if (said.some((id) => id.startsWith("appel-"))) called++;
      const at = said.indexOf(`prenom-kevin-${mood}`);
      if (at < 0) continue;
      assert.ok(said[at + 1], "une phrase suit le prénom");
      if (said[at + 1].startsWith(`nom-${mood}`)) shared.push(said[at + 1]);
      else ordinary++;
    }
    assert.ok(called <= 1);
    assert.ok(shared.length >= 4 && ordinary >= 4, `${mood} ${shared.length} ${ordinary}`);
    assert.equal(new Set(shared).size, shared.length);
    if (shot) assert.ok(!shared.includes("nom-mal-2"));
  }
});

test("Un prénom écrit autrement garde sa voix, et Johan ne se dit pas Yohann", () => {
  for (const [name, voice] of [["JEREMIE", "jeremy"], ["Rémy 13", "remi"], ["Johann", "johan"], ["Yoann", "yohann"], ["damien", "damien"]]) {
    const ids = createCommentator().ready({ ...play(0.2), turn: 0, players: people(name, "Sam", "Zoé", "Lou") });
    assert.ok(ids.includes(`prenom-${voice}-bien`), name);
  }
});

test("Les platanes n’applaudissent que sur les terrains qui en ont", () => {
  const heard = (map) => {
    const all = new Set();
    for (let seed = 1; seed <= 60; seed++) {
      const pick = createCommentator();
      for (let i = 0; i < 20; i++)
        for (const id of pick({ ...play(0.2, { id: 23 + 20 * i }), map, soil: { seed }, players: people("Kévin", "Sam", "Zoé", "Lou") }) ?? []) all.add(id);
    }
    return all.has("nom-bien-10");
  };
  assert.deepEqual(["candou", "finale", "port", "masters"].map(heard), [true, true, false, false]);
});

test("Perdre contre les ordis, revenir de loin et rester à zéro se font remarquer", () => {
  const bot = { bot: true, kit: 1 }, lone = { name: "Zoé", kit: 1 };
  const lost = { ...over(1, [4, 13]), result: { n: 1, team: 1 }, players: [lone, bot], size: 1 };
  assert.match(createCommentator()(lost)[1], /^defaite-\d/);
  assert.match(createCommentator()({ ...lost, level: "apero" })[1], /^defaite-apero-/);
  const history = [{ n: 6, team: 1 }, { n: 6, team: 0 }, { n: 7, team: 0 }];
  assert.match(createCommentator()({ ...over(1, [13, 6]), history })[1], /^remontee-/);
  const zero = samples((g) => ({ ...over(1, [8, 0]), history: [{ n: 8, team: 0 }], ...g }));
  assert.ok(zero.some((id) => id.startsWith("zero-")));
  const run = [1, 2, 1].map((n) => ({ n, team: 0 }));
  assert.ok(samples((g) => ({ ...over(1, [4, 2]), history: run, ...g })).some((id) => id.startsWith("serie-")));
});

test("Dans le défi du jour, on ne crédite pas le joueur des points adverses", () => {
  const defi = { n: 1, most: 4 };
  assert.equal(momentOf({ ...over(2), defi }), "deux");
  assert.equal(momentOf({ ...over(0), defi }), "defi-zero");
  assert.equal(momentOf({ ...over(4), defi }), "defi-max");
  const lost = { ...over(2, [0, 2]), result: { n: 2, team: 1 }, defi };
  assert.equal(momentOf(lost), "defi-zero");
  assert.equal(createCommentator()(lost).length, 1);
});

test("À douze partout, la gagne peut passer en face sans que la partie soit finie", () => {
  assert.equal(momentOf(over(1, [12, 12])), "douze-partout");
  assert.equal(momentOf(over(0, [12, 12])), "nulle");
  assert.equal(momentOf(over(1, [6, 6], 7)), "egalite");
  assert.equal(momentOf({ ...play(0.2), score: [12, 12] }), "gagne");
});

test("Le carreau de la gagne doit retourner le point et conclure la partie à la mesure", () => {
  const g = over(1, [13, 12]);
  g.balls[1] = boule(2, 1, 1.1);
  g.result.reason = "Mesure";
  assert.equal(createCommentator()(g)[1], "balle-match-1");
  assert.equal(momentOf({ ...g, score: [13, 0] }), "fanny");
  assert.equal(momentOf({ ...g, result: { ...g.result, reason: "But nul" } }), "victoire");
  assert.equal(momentOf({ ...g, last: { ...g.last, actor: 1 } }), "victoire");
  assert.equal(momentOf({ ...g, last: { ...g.last, call: "palet" } }), "victoire");
  g.last.before.push(boule(4, 2, 0.15));
  assert.equal(momentOf(g), "victoire");
});

test("Chaque réplique classée existe", () => {
  for (const list of [serious, several, opponent])
    for (const [key, takes] of Object.entries(list))
      for (const n of takes) assert.ok(lines[`${key}-${n}`], `${key}-${n}`);
});

test("À un contre un, jamais « ils » ni le nom d'une équipe", () => {
  const zoe = { name: "Zoé", kit: 1, bot: false }, bot = { ...zoe, name: "Nine", bot: true };
  const history = [1, 2, 1].map((n) => ({ n, team: 0 }));
  const heard = (players, size) => new Set([[1, 0], [2, 1], [4, 2], [6, 0], [8, 0], [10, 9], [12, 11], [13, 2], [13, 12], [2, 13]].flatMap((score) =>
    [1, 2, 4, 5].flatMap((n) => samples((s) => {
      const g = over(n, score);
      g.result.team = score[0] > score[1] ? 0 : 1;
      g.last.call = null;
      return { ...g, players, size, history, ...s };
    })),
  ));
  const plural = /\b(ils|eux|leur|ordis|équipe)\b|(pour les|des) (Cigales|Fadas)|Y en a qui/i;
  for (const players of [[zoe, bot], [zoe, zoe]])
    for (const id of heard(players, 1)) assert.doesNotMatch(lines[id], plural);
  assert.ok([...heard([zoe, bot, zoe, bot], 2)].some((id) => plural.test(lines[id])));
});

test("Dans une fin serrée, plus de vannes. Quand c'est plié, elles reviennent", () => {
  const players = people("Victorien", "Ludo", "Théo", "William");
  const missed = (score) =>
    samples((g) => ({ ...play(null, { shot: true, call: "trou" }), players, score, ...g }));
  assert.ok(missed([11, 10]).every((id) => id === "trou-3" || id === "appel-victorien-mal"));
  assert.ok(missed([11, 2]).some((id) => id.startsWith("victorien-mal-")));
  assert.ok(!missed([11, 2]).includes("trou-3"));
  const after = (score) => samples((g) => ({ ...over(1, score), ...g }));
  assert.ok(after([11, 10]).some((id) => id.startsWith("tension-")));
  assert.ok(!after([11, 2]).some((id) => id.startsWith("tension-")));
  assert.ok(!after([5, 4]).some((id) => id.startsWith("tension-")));
});

test("Après une blague, une phrase sérieuse, et inversement", () => {
  const pick = createCommentator(), n = serious.reprise.length;
  const said = all(Array.from({ length: 6 }, (_, i) => pick(play(0.2, { id: 3 + 2 * i }))));
  const tones = said.map((id) => serious.reprise.includes(+id.split("-").at(-1)));
  assert.ok(n >= 3);
  assert.deepEqual(tones, [false, true, false, true, false, true]);
});

test("L'accueil et la fin s'adaptent aux ordis, aux amis et au tête-à-tête", () => {
  const bot = { name: "Nine", bot: true, kit: 1 }, zoe = { name: "Zoé", kit: 1, bot: false };
  const hello = (players, size) => {
    const g = play(0.2);
    g.last.k = 3;
    return new Set(samples((s) => ({ ...g, players, size, ...s })).map((id) => id.replace(/-\d+$/, "")));
  };
  assert.deepEqual(hello([zoe, bot], 1), new Set(["accueil", "accueil-duel"]));
  assert.deepEqual(hello([zoe, zoe], 1), new Set(["accueil", "accueil-duel"]));
  assert.deepEqual(hello([zoe, zoe, zoe, bot], 2), new Set(["accueil", "accueil-amis"]));
  assert.deepEqual(hello([zoe, bot, bot, bot], 2), new Set(["accueil"]));
  assert.deepEqual(hello([zoe, bot, zoe, bot], 2), new Set(["accueil", "accueil-ordis"]));
  const won = samples((s) => ({ ...over(1, [13, 8]), players: [zoe, bot, zoe, bot], ...s }));
  assert.ok(won.some((id) => id.startsWith("bat-ordis-")));
});

test("Un indice est vrai, dit une fois par mène, et réservé aux joueurs", () => {
  const tight = [boule(2, 1, 0.3), boule(4, 3, 0.4)];
  const there = { turn: 2, players: Array(4).fill({ kit: 1 }) };
  const g = { ...play(1, { before: tight }), ...there };
  assert.deepEqual(hintsOf(g), ["indice-double"]);
  assert.deepEqual(hintsOf({ ...g, turn: 1 }), []);
  assert.deepEqual(hintsOf({ ...g, left: [2, 0, 1, 0] }), ["indice-double", "indice-but"]);
  assert.deepEqual(hintsOf({ ...play(0.1, { before: [boule(2, 1, 0.9)] }), ...there, left: [2, 0, 1, 0] }), ["indice-garnir"]);
  assert.deepEqual(hintsOf({ ...play(1, { before: [boule(2, 1, 0, 8.15)] }), ...there }), ["indice-appui"]);
  assert.deepEqual(hintsOf({ ...play(1, { before: [boule(2, 1, 0, 7.5)] }), ...there }), ["indice-devant"]);
  assert.deepEqual(hintsOf({ ...g, defi: { n: 1, most: 4 } }), []);
  const hints = (players) => samples((s) => ({ ...g, players, ...s })).filter((id) => id.startsWith("indice-"));
  const zoe = { name: "Zoé", kit: 1, bot: false }, bot = { ...zoe, bot: true };
  const heard = hints([zoe, zoe, zoe, zoe]).length;
  assert.equal(heard, 60);
  assert.equal(hints([zoe, zoe, bot, zoe]).length, 0);
  const pick = createCommentator(), mene = all(Array.from({ length: 30 }, (_, i) => pick({ ...g, players: [zoe, zoe, zoe, zoe], last: { ...g.last, id: 5 + 3 * i } })));
  assert.equal(mene.filter((id) => id.startsWith("indice-")).length, 1);
});

test("Le pastis se raconte en épisodes, et une remontée ramène Dédé", () => {
  const pick = createCommentator();
  const after = (id, score) => {
    const g = over(1, score);
    g.last.id = id;
    return pick(g).at(-1);
  };
  assert.match(after(10, [3, 0]), /^score-/);
  assert.equal(after(20, [5, 0]), "gag-pastis-1");
  assert.equal(after(30, [6, 0]), "gag-pastis-2");
  assert.equal(after(40, [6, 4]), "gag-pastis-retour-1");
  assert.doesNotMatch(after(50, [12, 4]), /pastis/);
  assert.equal(createCommentator()({ ...over(1, [5, 0]), defi: { n: 1, most: 4 } }).length, 1);
});

test("La phrase répétée exprès avance dans l'ordre, jamais deux fois la même", () => {
  const heard = [];
  for (let seed = 0; seed < 20; seed++) {
    const pick = createCommentator();
    const said = all(Array.from({ length: 20 }, (_, i) =>
      pick({ ...play(null, { id: 3 + 6 * i, shot: true, call: "trou" }), soil: { seed } }),
    )).filter((id) => id.startsWith("gag-trou"));
    assert.deepEqual(said, [1, 2, 3, 4].map((n) => `gag-trou-${n}`).slice(0, said.length));
    heard.push(said.length);
  }
  assert.ok(Math.max(...heard) === 4);
});

test("Dédé se souvient du coup d'avant", () => {
  const miss = (id) => play(null, { id, shot: true, call: "trou" });
  const carreau = (id) => play(0.3, { id, shot: true, call: "carreau", before: [target], balls: [] });
  let pick = createCommentator();
  pick(miss(3));
  assert.match(pick(carreau(9))[0], /^suite-rattrape-/);
  assert.match(pick(miss(15))[0], /^suite-retombe-/);
  const short = (id, actor) => {
    const g = play(0, { id, actor, before: [boule(2, 1 - (actor % 2), 0.3)] });
    g.balls.at(-1).z = 7.5;
    return g;
  };
  pick = createCommentator();
  assert.match(pick(short(3, 0))[0], /^court-/);
  assert.match(pick(short(4, 1))[0], /^suite-court-/);
  // Pas d'enchaînement si un autre lancer est passé entre les deux.
  assert.match(pick(short(9, 0))[0], /^court-/);
});

test("La raspaille a ses moqueries, le tir plein fer ne les entend pas", () => {
  const miss = (raspe) => samples((s) => {
    const g = { ...play(null, { shot: true, call: "trou" }), ...s };
    g.last = { ...g.last, aim: { style: 2 }, ...(raspe && { raspe: 1 }) };
    return g;
  });
  assert.ok(miss(true).some((id) => id.startsWith("raspe-mal-")));
  assert.ok(!miss(false).some((id) => id.startsWith("raspe-")));
});
