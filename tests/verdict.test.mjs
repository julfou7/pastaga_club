import test from "node:test";
import assert from "node:assert/strict";
import { createCommentator, momentOf, strikeOf } from "../lib/commentary.mjs";
import { playOf } from "../lib/commentary-live.mjs";
import * as game from "../lib/game.mjs";
import { isShot } from "../lib/physics.mjs";
import { verdictOf } from "../lib/verdict.mjs";

const jack = { id: 1, k: 3, player: 0, x: 0, z: 8 };
const boule = (id, player, x, z = 8) => ({ id, k: 1, player, x, z });
// Le joueur 0 vient de tirer la boule 2. Sa boule, la 9, est dans `balls` si elle est restée.
const shot = (before, balls, more = {}) => ({
  phase: "play", size: 2, left: [1, 1, 1, 1], round: 1, turn: 1, score: [0, 0],
  balls: [jack, ...balls],
  ...more,
  last: { id: 9, k: 1, actor: 0, hit: "hit", aim: { style: 2, x: 0.1, z: 8 }, before: [jack, ...before], ...more.last },
});
const rival = boule(2, 1, 0.1), second = boule(4, 0, 0.3), gone = boule(2, 1, 2);

test("Un tir qui ne reste pas prend quand même le point avec la boule en seconde", () => {
  const v = verdictOf(shot([rival, second], [gone, second, boule(9, 0, 3)]));
  assert.ok(v.took && v.better && v.second && !v.worse);
  // Avec sa propre boule, le point est repris, mais pas grâce à la seconde.
  const own = verdictOf(shot([rival], [gone, boule(9, 0, 0.2)]));
  assert.ok(own.took && !own.second);
});

test("Un point de moins en face est un progrès, et un tir peut aggraver la mène", () => {
  const other = boule(6, 1, 0.2);
  const same = verdictOf(shot([rival, other, second], [gone, other, second]));
  assert.equal(same.was, -2);
  assert.equal(same.now, -1);
  assert.ok(!same.took && same.better);
  const given = verdictOf(shot([second, boule(2, 1, 0.5)], [boule(4, 0, 4), boule(2, 1, 0.9)]));
  assert.ok(given.worse && !given.took);
});

test("Seuls les tirs d'une mène ont un verdict", () => {
  const g = shot([rival], [gone]);
  assert.equal(verdictOf({ ...g, tir: {} }), null);
  assert.equal(verdictOf({ ...g, last: { ...g.last, aim: { style: 0 } } }), null);
  assert.equal(verdictOf({ ...g, last: { ...g.last, k: 3 } }), null);
  // Bouchon dehors : ce sont les points de la règle qui comptent.
  const out = { ...g, balls: [gone], result: { reason: "But nul", team: -1, n: 0 } };
  assert.ok(verdictOf(out).better && !verdictOf(out).took);
});

function dice(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

test("Dédé ne reproche pas un tir qui prend le point, et ne félicite pas un tir qui aggrave la mène", () => {
  const blame = /^(fil-touche-\d|forme-bas|tir-moins|suite-retombe|gang-mal|pointeur-tire|apres-8$|chien-2$|appel-.*-mal|ludo-mal|nom-mal|deux-ratees|meme-erreur|cause-|force-mal|garde-tir)/,
    praise = /^(frappe-[12367]$|double-1$|cri-tir-[15]$|suite-rattrape|gang-bien|appel-.*-bien|ludo-bien|nom-bien|forme-haut|meilleur-tir|tir-mieux|apres-[69]$|raspe-bien-(1|6|11|15)$|force-bien)/;
  let second = 0, lucky = 0, spoken = 0;
  for (let seed = 1; seed <= 24; seed++) {
    const random = dice(seed),
      g = game.lobby(1 + (seed % 2), "port", 7),
      say = createCommentator();
    g.players = g.players.map((_, i) => (i ? game.bot(i) : { name: "Ludo", kit: 1, bot: false }));
    game.start(g, 0);
    g.soil = seed;
    for (let i = 0; i < 600 && g.phase !== "won"; i++) {
      if (g.phase === "end") {
        game.begin(g);
        continue;
      }
      if (g.phase === "play" && !g.players[g.turn].bot && random() < 0.6 && game.foe(g)) g.call = true;
      const aim = game.automatic(g, random);
      // Une partie des tirs se jouent courts.
      if (aim.style === 2 && Math.hypot(aim.x, aim.z) > 7 && random() < 0.3) Object.assign(aim, { x: aim.x * 0.7, z: aim.z * 0.7 });
      game.throwBall(g, aim, random);
      const play = playOf(g), cues = say.live(g, play), ids = cues.flatMap((cue) => cue.ids);
      if (g.last.k === 3 || !isShot(g.last.aim.style)) continue;
      const v = verdictOf(g);
      if (v.took) assert.ok(!ids.some((id) => blame.test(id)), `${seed} ${ids}`);
      if (v.worse) assert.ok(!ids.some((id) => praise.test(id)), `${seed} ${ids}`);
      // Touché, mais le point reste en face : pas de compliment, sauf pour un carreau ou un palet.
      if (v.behind && !["carreau", "palet"].includes(strikeOf(g)))
        assert.ok(!ids.some((id) => praise.test(id) && !/^(apres-6|raspe-)/.test(id)), `${seed} ${ids}`);
      if (v.second && strikeOf(g)) second++;
      // À qui est le point ne se dit jamais avant que les boules soient posées.
      for (const { ids, at } of cues)
        if (ids.some((id) => /^(tir-reprise|reste)-/.test(id)) && !g.result) {
          spoken++;
          assert.ok(at >= Math.max(play.touch ?? 0, play.settled) - 1e-9, `${ids} ${at}`);
        }
      if (v.took && !strikeOf(g) && !g.result && !["gagne", "defense"].includes(momentOf(g))) {
        lucky++;
        assert.ok(ids.some((id) => /^(emoji-chatte-[13]|apres-13|choix-chance-\d)$/.test(id)), `${seed} ${ids}`);
      }
    }
  }
  assert.ok(second > 10 && lucky > 0 && spoken > 10, `${second} ${lucky} ${spoken}`);
});

test("Un tir qui touche sans reprendre le point n'a aucun compliment, et une réaction mitigée le dit", () => {
  const compliment = /^(frappe-[12367]|cri-tir-[15]|double-1|reste-3|suite-rattrape|gang-bien|appel-.*-bien|prenom-.*-bien|nom-bien|forme-haut|meilleur-tir|tir-mieux|force-bien)/,
    mild = /^(reste-[12]|cri-rate-[58]|apres-5)$/,
    said = new Set();
  // La boule d'en face recule de 30 cm, puis de 12 cm : elle garde le point.
  for (const moved of [0.3, 0.12])
    for (let soil = 1; soil <= 60; soil++) {
      const g = shot([rival], [boule(2, 1, 0.1 + moved), boule(9, 0, 2)], {
        soil, turn: 0, players: [{ name: "Ludo", kit: 1 }, { name: "Zed", kit: 1 }], size: 1, left: [1, 1], score: [0, 0], goal: 13,
      });
      const ids = createCommentator().live(g, { touch: 1, jack: null, passed: 1, over: 3, stop: 3, near: 3, settled: 2, lost: null, exit: null, second: null, bounce: null, drop: 0, depth: null })
        .flatMap((cue) => cue.ids);
      assert.ok(!ids.some((id) => compliment.test(id)), `${moved} ${ids}`);
      assert.ok(ids.some((id) => mild.test(id) || id.startsWith("cause-tir")), `${moved} ${ids}`);
      ids.filter((id) => mild.test(id)).forEach((id) => said.add(id));
    }
  assert.ok(said.size >= 4, [...said].join());
});
