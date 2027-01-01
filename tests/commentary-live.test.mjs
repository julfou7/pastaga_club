import test from "node:test";
import assert from "node:assert/strict";
import { screenTime, throwTime } from "../lib/cameras.mjs";
import { createCommentator, lines, strikeOf } from "../lib/commentary.mjs";
import { dropsWaiting, lasting, playOf, reveal, ring } from "../lib/commentary-live.mjs";
import { diary, keepGame, keepLines } from "../lib/diary.mjs";
import { isRaspe } from "../lib/calls.mjs";
import * as game from "../lib/game.mjs";
import { dist, sweetSpot } from "../lib/physics.mjs";

// Un tirage au sort qui se rejoue à l'identique.
function dice(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}
const zoe = { name: "Ludo", kit: 1, bot: false };
// Une partie à deux, contre un ordi. `then` reçoit la partie après chaque lancer.
function played(seed, then, { players = [zoe, game.bot(1)], goal = 7, roll = false, sure = false, first = 0 } = {}) {
  const random = dice(seed),
    g = game.lobby(1, "port", goal);
  g.players = structuredClone(players);
  game.start(g, first);
  // Le sol et les numéros viennent d'un vrai tirage : on les fixe.
  g.soil = seed;
  for (let i = 0; i < 400 && g.phase !== "won"; i++) {
    if (g.phase === "end") {
      game.begin(g);
      continue;
    }
    if (g.phase === "play" && !g.players[g.turn].bot && random() < 0.4 && game.foe(g)) g.call = true;
    const aim = game.automatic(g, random);
    // Tirer court : la boule tombe 2,50 m avant sa cible.
    if (roll && aim.style === 2) {
      const far = Math.hypot(aim.x, aim.z), share = far > 6.5 ? 1 - 2.5 / far : 1;
      Object.assign(aim, { x: aim.x * share, z: aim.z * share });
    }
    // Une main sûre : assez de carreaux en peu de parties.
    if (sure && aim.style === 2) Object.assign(aim, { line: aim.line / 3, error: sweetSpot(g.players[g.turn].kit, 2, Math.hypot(aim.x, aim.z)) });
    if (aim.style < 2 && !g.players[g.turn].bot) aim.error += (random() - 0.5) * 0.7;
    game.throwBall(g, aim, random);
    then(g);
  }
  return g;
}
const all = (cues) => cues.flatMap(({ ids }) => ids);

test("Le temps à l'écran et le temps du lancer se répondent, ralenti compris", () => {
  for (const impact of [null, 0.9, 0.05])
    for (const t of [0, 0.4, 0.9, 1, 1.4, 2])
      assert.ok(Math.abs(throwTime(screenTime(t, impact), impact) - t) < 1e-9, `${impact} ${t}`);
});

test("Dédé commente un tir au but sans boule adverse au sol", () => {
  let shots = 0, outs = 0;
  for (let seed = 1; seed <= 24; seed++) {
    const say = createCommentator(), random = dice(seed), g = game.lobby(1, "port", 13);
    g.players = structuredClone([zoe, game.bot(1)]);
    game.start(g, 0);
    g.soil = seed;
    while (g.phase === "jack") game.throwBall(g, game.automatic(g, random), random);
    g.left = [3, 0];
    g.turn = 0;
    const { x, z } = game.jack(g);
    game.perform(g, { action: "throw", aim: { x, z, style: 2, line: 0, error: sweetSpot(1, 2, Math.hypot(x, z)) } }, 0);
    shots++;
    if (g.result?.reason === "But nul") {
      outs++;
      assert.deepEqual([g.result.team, g.result.n], [0, 2]);
    }
    for (const id of all(say.live(g))) assert.ok(lines[id], id);
  }
  assert.ok(shots === 24 && outs > 0);
});

test("Chaque réplique existe, tombe pendant le lancer, et le verdict attend l'arrêt", () => {
  let early = 0, passes = 0;
  for (let seed = 1; seed <= 8; seed++) {
    const say = createCommentator();
    played(seed, (g) => {
      const play = playOf(g),
        cues = say.live(g, play);
      for (const { ids, at } of cues) {
        assert.ok(ids.every((id) => lines[id]), ids.join());
        assert.ok(at >= 0 && at <= play.over + reveal, `${ids} ${at} ${play.over}`);
        if (at < play.over) early++;
      }
      if (g.result) assert.ok(cues.some(({ at }) => at === play.over + reveal), "le résultat, avec le score");
      const pass = cues.find(({ ids }) => ids[0].startsWith("live-perdu"));
      if (!pass) return;
      passes++;
      // « Elle l'avait, elle l'a plus » : le point est en face à la fin, la boule était passée devant.
      assert.equal(game.points(g).team, 1 - (g.last.actor % 2));
      assert.ok(play.lost.to > play.lost.from && play.lost.to <= play.over);
    });
  }
  assert.ok(early > 50, `${early} répliques avant l'arrêt`);
  assert.ok(passes > 0);
});

test("Les chiffres annoncés sont ceux de la partie", () => {
  let figures = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const say = createCommentator();
    played(seed, (g) => {
      for (const id of all(say.live(g))) {
        const shots = id.match(/^tir-(\d)-(\d)-1$/),
          average = id.match(/^moyenne-(\d+)-1$/);
        const deeds = g.deeds[g.last.actor];
        if (shots || average) figures++;
        if (shots) assert.deepEqual([deeds.hits ?? 0, deeds.shots], shots.slice(1).map(Number));
        if (average) assert.ok(Math.abs(deeds.gap / deeds.points / 10 - average[1]) <= average[1] * 0.2);
      }
    }, { goal: 13 });
  }
  assert.ok(figures > 10, `${figures}`);
});

test("Le même déroulé sur tous les appareils, sauf le carnet privé du joueur", () => {
  const one = createCommentator(), two = createCommentator(),
    owner = createCommentator({ me: 0, stats: { boules: 200, shots: 10, hits: 1, form: "VDDD" } });
  let own = 0;
  played(4, (g) => {
    const said = one.live(g);
    assert.deepEqual(said, two.live(g));
    own += all(owner.live(g)).filter((id) => id.startsWith("profil-")).length;
    assert.ok(all(said).every((id) => !id.startsWith("profil-")));
  });
  assert.equal(own, 1, "une seule remarque sur le profil par partie");
});

test("Dédé se souvient de la partie d'avant", () => {
  const opening = (past, extra) => {
    let first;
    const say = createCommentator({ past });
    const g = played(9, (g) => (first ??= !g.last.fault && all(say.live(g))), extra);
    return { first, g };
  };
  const who = [[zoe.name], [game.bot(1).name]];
  assert.match(opening([{ who, lead: 1, score: [3, 7] }]).first[0], /^revanche-/);
  // Les camps ont changé de côté : c'est toujours la même affiche.
  assert.match(opening([{ who: [who[1], who[0]], lead: 0, score: [7, 3] }]).first[0], /^revanche-/);
  assert.deepEqual(opening([{ who, lead: 0, score: [7, 3] }]).first.map((id) => id.replace(/-\d$/, "")), ["hier-gagne"]);
  const other = [[zoe.name], ["Kévin"]];
  assert.deepEqual(opening([{ who: other, lead: 1, score: [0, 7] }]).first, ["hier-fanny-1"]);
  // L'ordi lance le bouchon : Ludo n'a rien fait, on ne lui parle pas.
  for (const past of [[{ who, lead: 0, score: [7, 3] }], [{ who: other, lead: 1, score: [0, 7] }]])
    assert.match(opening(past, { first: 1 }).first[0], /^accueil/);
  assert.match(opening([]).first[0], /^accueil/);
  // Rejouer dans la même partie garde la mémoire pour tout le monde.
  const { g } = opening([]);
  const { lead } = g;
  game.start(g, 0);
  assert.deepEqual(g.past.at(-1).who, who);
  assert.equal(g.past.at(-1).lead, lead);
});

test("Dédé n'appelle un joueur qu'après une boule qu'il a jouée lui-même", () => {
  const vannes = ["bien", "mal"].flatMap((mood) => ["", "appel-", "prenom-"].map((kind) => `${kind}ludo-${mood}`)),
    named = (ids) => ids.filter((id) => vannes.some((key) => id === key || id.startsWith(`${key}-`))),
    past = [{ who: [["Ludo"], ["Kévin"]], lead: 0, score: [7, 3] }],
    stats = { boules: 200, shots: 40, hits: 1, form: "VVVV" };
  let calls = 0;
  for (const first of [0, 1])
    for (let seed = 1; seed <= 12; seed++) {
      const say = createCommentator({ past, me: 0, stats }), away = createCommentator({ past, me: 0, stats });
      played(seed, (g) => {
        const mine = g.last.k !== 3 && g.last.actor === 0,
          ids = all(say.live(g));
        if (!mine) assert.deepEqual(named(ids), [], `${ids}`);
        if (g.last.actor !== 0) assert.ok(ids.every((id) => !id.startsWith("profil-") && !id.startsWith("hier-")), `${ids}`);
        calls += named(ids).length;
        // Temps écoulé ou joueur parti : l'ordi a joué à sa place.
        if (g.last.actor === 0) g.last.standIn = "time";
        const replaced = all(away.live(g));
        assert.deepEqual(named(replaced), [], `${replaced}`);
        assert.ok(replaced.every((id) => !id.startsWith("profil-") && !id.startsWith("hier-")), `${replaced}`);
        delete g.last.standIn;
      }, { first });
    }
  assert.ok(calls > 5, `${calls} prénoms`);
});

test("Les phrases déjà entendues sur l'appareil passent après les autres", () => {
  const openings = Object.keys(lines).filter((id) => /^accueil(-duel|-ordis)?-\d+$/.test(id)),
    fresh = "accueil-duel-1";
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    let first;
    const say = createCommentator({ heard: openings.filter((id) => id !== fresh) });
    played(seed, (g) => (first ??= !g.last.fault && all(say.live(g))));
    if (first[0].startsWith("accueil-duel")) assert.equal(first[0], fresh);
  }
});

test("Dédé répond au chat selon le coup, au plus une fois tous les trois lancers", () => {
  const good = new Set(["emoji-chatte-2", "emoji-chatte-3", "emoji-bravo-1"]),
    texts = [{ id: "chatte" }, { id: "rire" }, { id: "bravo" }, { text: "Quelle CHATTE sérieux" }, { text: "santé !" }, { text: "bof" }, { id: "inconnue" }];
  const heard = new Set();
  for (let seed = 1; seed <= 10; seed++) {
    const say = createCommentator();
    let last = -9;
    played(seed, (g) => {
      say.live(g);
      assert.equal(say.reply(g, g.last.id % 2, { text: "On tire ?" }), null, "Une question à son partenaire n’est pas pour lui");
      const ids = say.reply(g, g.last.id % 2, texts[g.last.id % texts.length]);
      if (!ids) return;
      assert.ok(g.last.id - last >= 3);
      last = g.last.id;
      assert.ok(lines[ids[0]], ids[0]);
      assert.match(ids[0], /^(emoji|chat)-/);
      if (g.last.call === "trou" || g.last.call === "dehors") assert.ok(!good.has(ids[0]));
      heard.add(ids[0]);
    });
  }
  assert.ok(heard.size >= 6, [...heard].join());
});

test("Le carnet de l'appareil garde les phrases récentes et compte chaque partie une fois", (t) => {
  const store = {};
  globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => (store[k] = v) };
  t.after(() => delete globalThis.localStorage);
  assert.deepEqual(diary(), { heard: [], past: [] });
  keepLines(["un-1", "un-2"]);
  keepLines(["un-1"]);
  assert.deepEqual(diary().heard, ["un-2", "un-1"]);
  const g = played(3, () => {});
  keepGame(g);
  keepGame(g);
  assert.equal(diary().past.length, 1);
  store["pc-dede"] = "{";
  assert.deepEqual(diary(), { heard: [], past: [] });
});

test("Chaque raspaille est chambrée, même dans une fin serrée, et les phrases tournent", () => {
  let rolled = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const say = createCommentator(), other = createCommentator(), said = [];
    played(seed, (g) => {
      const play = playOf(g),
        cues = say.live(g, play);
      assert.deepEqual(cues, other.live(g, play), "la même phrase chez tous les joueurs");
      if (g.last.k === 3 || !isRaspe(g.last) || g.phase === "won") return;
      rolled++;
      const cue = cues.find(({ ids }) => /^(raspe|trou)-/.test(ids.at(-1)));
      assert.ok(cue, `raspaille sans moquerie : ${g.last.call}`);
      const id = cue.ids.at(-1);
      assert.equal(id.startsWith("raspe-bien"), Boolean(g.last.hit), id);
      assert.ok(cue.at <= play.over + 0.3, "pendant le lancer");
      assert.notEqual(id, said.at(-1), "jamais deux fois de suite");
      said.push(id);
    }, { roll: true });
  }
  assert.ok(rolled > 30, `${rolled} raspailles`);
});

test("Un tir réussi se dit toujours juste après le choc, même sur la dernière boule, et rien ne parle par-dessus", () => {
  let hits = 0, last = 0, crowns = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const say = createCommentator();
    played(seed, (g) => {
      const play = playOf(g),
        cues = say.live(g, play);
      for (const { ids, at } of cues)
        if (lasting[ids[0]])
          assert.ok(cues.every((next) => next.at <= at || next.at >= at + lasting[ids[0]]), `${ids} déborde`);
      if (!strikeOf(g)) return;
      hits++;
      const first = cues.find(({ at }) => at >= play.touch);
      assert.ok(first && first.at - play.touch >= ring - 1e-9 && first.at - play.touch <= ring + 0.2 + 1e-9, `${g.last.call} ${first?.at} ${play.touch}`);
      assert.ok(first.strong, "coupe la phrase en cours");
      assert.ok(Math.abs(first.at - first.hush - play.touch) < 1e-9, "et la coupe au choc");
      if (g.last.call === "carreau") {
        crowns++;
        assert.equal(first.at, play.touch + ring);
      }
      // La mène se termine : le choc d'abord, le résultat avec le score.
      if (g.result) {
        last++;
        assert.ok(!/^(score|un|deux|trois|treize|sept)-/.test(first.ids[0]), first.ids[0]);
        assert.ok(cues.some(({ at }) => at === play.over + reveal));
      }
    }, { goal: 13, sure: seed % 2 === 0 });
  }
  assert.ok(hits > 20 && last > 0 && crowns > 0, `${hits} ${last} ${crowns}`);
});

test("Ce qu'un tir va faire dire est chargé pendant que le joueur vise", () => {
  let shots = 0, ready = 0;
  for (let seed = 1; seed <= 14; seed++) {
    const say = createCommentator();
    let loaded = new Set();
    played(seed, (g) => {
      const play = playOf(g),
        cue = say.live(g, play).find(({ at }) => at === play.touch + ring);
      if (cue && strikeOf(g)) {
        shots++;
        if (cue.ids.every((id) => loaded.has(id))) ready++;
      }
      loaded = new Set([...loaded, ...(g.phase === "play" ? say.ready(g) : [])]);
      assert.ok([...loaded].every((id) => lines[id]));
    }, { goal: 13 });
  }
  assert.ok(shots > 12 && ready / shots > 0.9, `${ready} / ${shots}`);
});

test("Deux boules ratées de suite font toujours parler Dédé, et un tir raté appelle une mise en garde", () => {
  let twice = 0, warnings = 0;
  for (let seed = 1; seed <= 15; seed++) {
    const say = createCommentator(), other = createCommentator();
    let missed = [], quiet = 0;
    played(seed, (g) => {
      const play = playOf(g),
        cues = say.live(g, play),
        ids = all(cues),
        { last } = g,
        team = last.actor % 2;
      assert.deepEqual(cues, other.live(g, play), "la même phrase chez tous les joueurs");
      if (last.k === 3) return (missed = []);
      const mine = g.balls.find((b) => b.id === last.id),
        failed = last.aim.style > 1 ? last.call === "trou" : !mine || (dist(mine, game.jack(g) ?? mine) > 0.5 && game.points(g).team !== team),
        again = missed.includes(team);
      missed = missed.filter((t) => t !== team);
      if (failed) missed.push(team);
      const caution = cues.find((cue) => /^(tension-[12]|live-derniere-2|garde-tir-\d)$/.test(cue.ids[0]) && cue.at > play.over);
      if (caution && !g.result) {
        warnings++;
        assert.equal(last.call, "trou");
        assert.equal(g.turn % 2, team, "la même équipe rejoue");
        assert.equal(game.points(g).team, 1 - team, "le point est en face");
      }
      if (!again || !failed || g.result) return;
      twice++;
      if (!ids.length) quiet++;
    });
    assert.equal(quiet, 0, "silence après deux boules ratées");
  }
  assert.ok(twice > 3, `${twice} doubles ratés`);
  assert.ok(warnings > 5, `${warnings} mises en garde`);
});

test("Un prénom ne revient pas avant vingt lancers", () => {
  const named = (id) => /Ludo/.test(lines[id]);
  let heard = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const say = createCommentator();
    let last = -Infinity;
    played(seed, (g) => {
      for (const id of all(say.live(g)).filter(named)) {
        assert.ok(g.last.id - last >= 20, `${id} après ${g.last.id - last} lancers`);
        last = g.last.id;
        heard++;
      }
    }, { goal: 13 });
  }
  assert.ok(heard > 5, `${heard} prénoms`);
});

test("La marque survit au passage à la mène suivante, pas au dosage", () => {
  const g = game.lobby(1, "port", 7);
  g.players = [zoe, game.bot(1)];
  game.start(g, 0);
  assert.ok(dropsWaiting(g, ""), "une nouvelle partie repart de zéro");
  Object.assign(g, { phase: "end", result: { team: 0, n: 1 } });
  game.begin(g);
  assert.equal(g.last, null);
  assert.equal(dropsWaiting(g, ""), false);
  assert.ok(dropsWaiting(g, "force"));
});

test("Au fer, tomber au moins 1 m avant la boule visée est une raspaille pour Dédé", () => {
  const len = 8;
  const shoot = (back, { x = 0, seed = 1, mine, map = "port" } = {}) => {
    const g = game.lobby(1, map);
    g.players = [structuredClone(zoe), game.bot(1)];
    game.start(g, 0);
    Object.assign(g, {
      phase: "play", turn: 0, call: true, soil: seed, origin: { x: 0, z: 1.05 },
      balls: [{ id: 0, k: 3, player: 0, x: 0.9, z: len }, { id: 1, k: 1, player: 1, x: 0, z: len }, ...(mine ? [{ id: 2, k: 1, player: 0, x: 0, z: mine }] : [])],
      seq: 5,
    });
    const z = len - back;
    game.perform(g, { action: "throw", aim: { x, z, style: 2, line: 0, error: sweetSpot(g.players[0].kit, 2, Math.hypot(x, z)) } }, 0);
    return g;
  };
  // Plein fer, ou juste devant : un tir au fer.
  for (const back of [0, 0.5, 0.9]) assert.ok(!isRaspe(shoot(back).last), `${back} m`);
  for (const map of ["port", "candou", "vague", "finale", "masters"]) for (const back of [1.2, 2, 3]) assert.equal(shoot(back, { map }).last.raspe, 1, `${map}, ${back} m`);
  // Le repère est sur la boule : par-dessus, elle peut en toucher une autre plus loin sans être une raspaille.
  assert.ok(!isRaspe(shoot(-0.25).last));
  // Personne sur la ligne : un tir dans le vide.
  assert.ok(!isRaspe(shoot(3, { x: 1.2 }).last));
  // Chambrée, touchée ou ratée, et jamais avant que la boule soit passée devant sa cible.
  let hit = 0, missed = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const g = shoot(3, { seed: seed * 7919, x: seed % 3 ? 0 : 0.12 }), play = playOf(g);
    if (g.phase !== "play") continue;
    const cue = createCommentator().live(g, play).find(({ ids }) => /^(raspe|trou)-/.test(ids.at(-1)));
    assert.ok(cue, `raspaille sans moquerie : ${g.last.call}`);
    assert.ok(!["raspe-bien-12", "raspe-mal-13"].includes(cue.ids.at(-1)));
    assert.ok(cue.at > play.drop + 0.2, "pas au moment où elle tombe");
    g.last.hit ? hit++ : missed++;
  }
  assert.ok(hit > 3 && missed > 3, `${hit} touchées, ${missed} ratées`);
});
