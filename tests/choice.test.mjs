import test from "node:test";
import assert from "node:assert/strict";
import { badChoice } from "../lib/choice.mjs";
import { createCommentator } from "../lib/commentary.mjs";
import { playOf } from "../lib/commentary-live.mjs";
import * as game from "../lib/game.mjs";
import { dist, landing, simulate, sweetSpot } from "../lib/physics.mjs";

const J = { id: 0, player: -1, k: 3, x: 0, z: 7.5 },
  ball = (id, player, x, z, k = 1) => ({ id, player, k, x, z });
// Une situation avant le lancer, puis la même une fois la boule `thrown` jouée.
function after(before, thrown, { style = 0, left = [1, 1], kit = 1, bot = false, balls } = {}) {
  const played = ball(9, 0, thrown.x, thrown.z);
  return {
    size: 1, goal: 13, map: "port", phase: "play", round: 2, score: [2, 3], turn: 1, left, soil: 7,
    players: [{ name: "Zoé", kit, bot }, { name: "Marius", kit: 1, bot: false }],
    deeds: [{ boules: 1 }, { boules: 0 }],
    balls: balls ?? [...before, played],
    last: { id: 9, actor: 0, k: 1, call: null, hit: null, origin: { x: 0, z: 0 }, before, aim: { style, x: 0, z: 7, line: 0, error: 0 } },
  };
}
const glued = [J, ball(1, 1, 0.05, 7.5), ball(2, 0, 0.2, 7.5)],
  wide = { x: 0.6, z: 7 };

test("Pointer sur une boule collée quand la sienne est bien placée : il fallait tirer", () => {
  assert.equal(badChoice(after(glued, wide)), "pointe");
  // Le résultat ne change rien au jugement.
  assert.equal(badChoice(after(glued, { x: 0, z: 7.49 })), "pointe");
  // Dans le doute, rien.
  const none = [
    after(glued, wide, { kit: 0 }),
    after(glued, wide, { bot: true }),
    after(glued, wide, { left: [0, 2] }),
    after([J, ball(1, 1, 0.2, 7.5), ball(2, 0, 0.3, 7.5)], wide),
    after([J, ball(1, 1, 0.05, 7.5), ball(2, 0, 0.9, 7.5)], wide),
    after([J, ball(1, 1, 0.05, 7.5), ball(3, 1, -0.1, 7.5), ball(2, 0, 0.2, 7.5)], wide),
    after([J, ball(1, 0, 0.05, 7.5), ball(2, 1, 0.2, 7.5)], wide),
    { ...after(glued, wide), defi: {} },
    { ...after(glued, wide), tir: {} },
  ];
  none.forEach((g, i) => assert.equal(badChoice(g), null, `cas ${i}`));
});

test("Tirer une boule loin du bouchon ne sert à rien, sauf si elle n'est pas seule", () => {
  const far = [J, ball(1, 1, 1, 7.5)];
  assert.equal(badChoice(after(far, wide, { style: 2 })), "tire");
  assert.equal(badChoice(after([J, ball(1, 1, 0.4, 7.5)], wide, { style: 2 })), null);
  assert.equal(badChoice(after([...far, ball(3, 1, -1, 7.5)], wide, { style: 2 })), null);
});

test("Rouler dans une boule en plein passage : il fallait plomber", () => {
  const shut = [J, ball(1, 1, 0, 6.7)],
    moved = [J, ball(1, 1, 0, 6.8), ball(9, 0, 0, 6.5)];
  assert.equal(badChoice(after(shut, wide, { balls: moved })), "roule");
  assert.equal(badChoice(after(shut, wide, { style: 1, balls: moved })), null, "elle est déjà portée");
  assert.equal(badChoice(after(shut, wide)), null, "elle n'a rien touché");
});

// La même situation, avec un vrai lancer vers `target`.
function thrown(target, id = 9, boules = 1) {
  const g = after(glued, wide),
    spot = landing(1, 0, target),
    aim = { ...spot, style: 0, line: 0, error: sweetSpot(1, 0, dist(spot)) },
    last = { ...g.last, id, aim, soil: null },
    { end, duration } = simulate(last);
  return { ...g, last: { ...last, duration }, balls: end, deeds: [{ boules }, { boules: 0 }] };
}
test("Dédé le dit après l'arrêt, une fois par partie, et parle de chance si ça passe", () => {
  const say = createCommentator(),
    told = (g, to = createCommentator()) => to.live(g).flatMap(({ ids }) => ids),
    short = { x: 0.5, z: 6.6 },
    first = thrown(short),
    scolds = (ids) => ids.some((id) => /^(choix-tirer|profil-pointe)-/.test(id)),
    cue = say.live(first).find(({ ids }) => scolds(ids));
  assert.ok(cue.at >= playOf(first).over);
  assert.ok(!told(thrown(short, 19, 2), say).includes(cue.ids[0]));
  // Un mauvais choix qui passe.
  const lucky = thrown({ x: 0, z: 7.5 });
  assert.equal(game.points(lucky).team, 0);
  assert.match(told(lucky)[0], /^choix-chance-\d$/);
  // Une boule jouée par l'ordi à la place du joueur n'est pas son choix.
  assert.ok(!scolds(told(thrown(short, 9, 0))));
});
