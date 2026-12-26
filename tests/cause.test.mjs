import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { causeOf } from "../lib/cause.mjs";
import { createCommentator, lines } from "../lib/commentary.mjs";
import { recordings } from "../lib/commentary-lines.mjs";
import { maps } from "../lib/maps.mjs";
import { dist, landing, simulate, sweetSpot } from "../lib/physics.mjs";

const J = { id: 0, player: -1, k: 3, x: 0, z: 7.5 },
  ball = (id, player, x, z) => ({ id, player, k: 1, x, z });
// Un lancer bien dosé vers le bouchon, auquel on change une chose.
function thrown({ style = 0, target = J, spot = landing(1, style, target), before = [J, ball(1, 1, 0.6, 7.7)], soil, line = 0, error = 0 } = {}) {
  const aim = { ...spot, style, line, error: sweetSpot(1, style, dist(spot)) + error },
    last = { id: 9, actor: 0, k: 1, aim, before, soil, origin: { x: 0, z: 2 }, holes: [], gone: [], call: null },
    { end, firstHit, duration } = simulate(last);
  return { last: { ...last, hit: firstHit, duration }, balls: end };
}
const cause = (how) => causeOf(thrown(how)),
  near = (z) => landing(1, 0, { x: 0, z });

test("Chaque raté au point a sa cause : donnée, force ou ligne", () => {
  assert.equal(cause({ spot: near(6.2) }), "donnee");
  assert.equal(cause({ spot: near(8.9) }), "donnee");
  assert.equal(cause({ error: -0.7 }), "force");
  assert.equal(cause({ line: 0.5 }), "ligne");
  // Deux erreurs à la fois : il se tait.
  assert.equal(cause({ line: 0.5, error: -0.7 }), null);
});

test("Une boule sur le passage, un sol rapide", () => {
  assert.equal(cause({ before: [J, ball(1, 1, 0, 6.4)] }), "passage");
  const fast = { seed: 3, side: 1, set: { ...maps.finale.ground, speed: 1.5, stones: 0, lean: [0, 0], slope: 0 } };
  assert.equal(cause({ soil: fast }), "rapide");
});

test("Un tir au fer raté : devant, par-dessus ou à côté", () => {
  const target = ball(1, 1, 0, 7.2),
    shot = (how) => cause({ style: 2, spot: { x: 0, z: 7.2 }, before: [J, target], ...how });
  assert.equal(shot({}), null, "elle a touché");
  assert.equal(shot({ line: 1 }), "ligne");
  const long = [0.3, 0.45, 0.6, 0.8, 1].map((error) => shot({ error })),
    // Trop court, il touche souvent quand même en rebondissant : ici, il saute par-dessus.
    short = Array.from({ length: 60 }, (_, seed) =>
      shot({ error: -0.5, soil: { seed: seed + 1, side: 1, set: maps.finale.ground } })).filter(Boolean);
  assert.ok(long.includes("dessus") && !long.includes("devant"), `${long}`);
  assert.ok(short.includes("devant") && !short.includes("dessus"), `${short}`);
});

test("Dédé ne donne que la vraie cause, et chaque phrase a son fichier", () => {
  const heard = new Set();
  for (let seed = 1; seed <= 40; seed++) {
    const one = thrown({ spot: near(6.2), before: [J, ball(1, 1, 0.3, 7.6)] }),
      g = {
        ...one, size: 1, goal: 13, map: "port", phase: "play", round: 2, score: [2, 3], turn: 0, left: [1, 1], soil: seed,
        players: [{ name: "Zoé", kit: 1, bot: false }, { name: "Marius", kit: 1, bot: false }], deeds: [{ boules: 1 }, { boules: 0 }],
      };
    for (const { ids } of createCommentator().live(g)) ids.forEach((id) => heard.add(id));
  }
  assert.ok(heard.has("cause-court-1"), [...heard].join());
  assert.ok(![...heard].some((id) => /^cause-/.test(id) && id !== "cause-court-1"));
  for (const key of ["cause-court", "cause-long", "cause-cote", "cause-tir", "bien-vu", "garde-tir", "deux-ratees", "meme-erreur",
    "choix-tirer", "choix-pointer", "choix-plomber", "choix-chance"])
    recordings[key].forEach((_, i) => {
      assert.ok(lines[`${key}-${i + 1}`]);
      assert.ok(existsSync(new URL(`../public/sons/voix/${key}-${i + 1}.mp3`, import.meta.url)), `${key}-${i + 1}`);
    });
});
