import test from "node:test";
import assert from "node:assert/strict";
import { bankAt, reliefOf, soilOf } from "../lib/ground.mjs";
import { maps } from "../lib/maps.mjs";
import { dist, radius, reread, simulate, sweetSpot, tuning } from "../lib/physics.mjs";

const { bank } = maps.vague.ground,
  origin = { x: 0, z: 1.05 },
  // Le sol du terrain vague, sans ses cailloux ni ses zones : il ne reste que la pente.
  bare = { ...maps.vague.ground, lean: [0, 0], slope: 0, stones: 0, gravel: 0, zones: undefined },
  middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1],
  play = ({ x, z = 6.5, style = 0, set = bare, side = 1, k = 1, seed = 5 }) =>
    simulate({
      before: [], actor: 0, k, origin, id: 1, soil: { seed, side, set },
      aim: { x, z, style, line: 0, error: k === 3 ? 0 : sweetSpot(k, style, dist({ x, z })) }, rolls: k === 3,
    });

test("La pente du terrain vague descend de 28 cm d'un seul côté, et rejoint les planches et les deux bouts sans marche", () => {
  assert.ok(Math.abs(bankAt(bank, bank.foot, 7.5)[0] + 0.28) < 1e-9);
  for (const [x, z] of [[0, 7.5], [1.9, 7.5], [-1.35, 1.9], [-1.35, 13.1], [-2.6, 7.5]]) assert.ok(Math.abs(bankAt(bank, x, z)[0]) < 1e-9, `${x} ${z}`);
  let steepest = 0;
  for (let x = -2.52; x < 0; x += 0.05)
    for (let z = 1.5; z < 13.5; z += 0.25) {
      const [, dx, dz] = bankAt(bank, x, z),
        e = 1e-5,
        slope = (a, b) => (bankAt(bank, ...a)[0] - bankAt(bank, ...b)[0]) / 2 / e;
      assert.ok(Math.abs(dx - slope([x + e, z], [x - e, z])) < 1e-3 && Math.abs(dz - slope([x, z + e], [x, z - e])) < 1e-3, `${x} ${z}`);
      steepest = Math.max(steepest, dx);
    }
  assert.ok(Math.abs(steepest - 0.4) < 0.01, `${steepest}`);
});

test("Une boule tombe où elle est visée, dans la pente aussi, au point comme au tir au fer", () => {
  for (const side of [1, -1])
    for (const style of [0, 1, 2, 4])
      for (const x of [-1.5, -0.8, 0.6, 1.5]) {
        const { firstDrop } = play({ x, style, side });
        assert.ok(dist(firstDrop, { x, z: 6.5 }) < 0.03, `${side} ${style} ${x} : ${dist(firstDrop, { x, z: 6.5 })}`);
      }
});

test("Une boule qui roule dans la pente finit au fond, sans quitter le terrain. À côté, rien ne change", () => {
  const { end } = play({ x: -0.8 });
  assert.ok(end[0].x < -1.3 && end[0].x > -2, `${end[0].x}`);
  // Une mène plus tard, la pente est de l'autre côté.
  assert.ok(play({ x: 0.8, side: -1 }).end[0].x > 1.3);
  const level = { ...bare, bank: undefined };
  assert.deepEqual(play({ x: 0.6 }).end, play({ x: 0.6, set: level }).end);
  const seeds = Array.from({ length: 40 }, (_, i) => i + 1),
    kept = seeds.map((seed) => play({ x: -1.1, set: maps.vague.ground, seed })).filter((r) => !r.out).length;
  assert.ok(kept >= 36, `${kept} sur 40`);
});

test("Dans la pente, une boule n'en touche une autre que si elles se touchent vraiment, plus haut ou plus bas", () => {
  const soil = { seed: 5, side: 1, set: bare },
    height = reliefOf(soil, origin, tuning.ground);
  let hits = 0;
  for (const style of [0, 2, 3, 4])
    for (const x of [-0.7, -0.8, -0.9])
      for (const [dx, dz] of [[-0.06, 0], [-0.04, 0.08], [0, 0.08], [0.04, 0.08], [0.06, 0]]) {
        const aim = { x: x + dx, z: 6.42 + dz },
          { frames, contacts, end } = simulate({
            before: [{ id: 9, k: 1, player: 1, x, z: 6.42 }], actor: 0, k: 1, origin, id: 1, soil,
            aim: { ...aim, style, line: 0, error: sweetSpot(1, style, dist(aim)) },
          }, "fine"),
          gap = Math.min(...frames.filter((list) => list.length === 2).map(([p, q]) =>
            Math.hypot(p.x - q.x, p.y + height(p.x, p.z) - q.y - height(q.x, q.z), p.z - q.z) - 2 * radius(1)));
        if (contacts.length) hits++;
        // Un frôlement (moins de 10 cm/s) ne compte pas comme un contact.
        assert.ok(contacts.length ? gap < 0.002 : gap > -0.002, `${style} ${x} ${dx} ${dz} : ${gap}`);
        // Écrasée contre le sol, une boule reste enfoncée dans l'autre le temps d'une image, sur le plat aussi.
        assert.ok(gap > -0.01 && end.every((p) => Number.isFinite(p.x + p.y + p.z)), `${gap}`);
      }
  assert.ok(hits > 10, `${hits}`);
});

test("Un cochonnet posé à la main reste où on le pose, dans la pente aussi", () => {
  const { end } = simulate({ before: [], actor: 0, k: 3, origin, id: 1, soil: { seed: 5, side: 1, set: maps.vague.ground }, aim: { x: -0.9, z: 7, style: 0, error: 0 } });
  assert.ok(dist(end[0], { x: -0.9, z: 7 }) < 0.02);
});

test("Un ordi qui lit bien le sol se sert de la pente", () => {
  const target = { x: -1.6, z: 7.2 },
    off = (share) => {
      const spot = reread({ seed: 5, side: 1, set: maps.vague.ground }, origin, 1, 0, target, share);
      return middle(Array.from({ length: 25 }, (_, i) => {
        const end = play({ ...spot, set: maps.vague.ground, seed: i + 1 }).end[0];
        return end ? dist(end, target) : 9;
      }));
    };
  assert.ok(off(1) < 0.3, `${off(1)}`);
});

test("La hauteur du sol se compte depuis le rond, et seul le terrain vague est creusé", () => {
  const soil = { seed: 5, side: 1, set: maps.vague.ground },
    low = reliefOf(soil, { x: -1.35, z: 4 }, tuning.ground);
  assert.equal(low(0, 0), 0);
  assert.ok(Math.abs(low(2, 0) - 0.28) < 1e-9);
  for (const [id, { ground }] of Object.entries(maps)) assert.equal(!!ground.bank, id === "vague");
  // Les défis gardent le sol sur lequel ils ont été réglés.
  const game = { map: "vague", soil: 5, round: 1 };
  assert.ok(soilOf(game).set.bank);
  assert.equal(soilOf({ ...game, cent: {} }).set.bank, undefined);
  assert.equal(soilOf({ ...game, defi: "defi-9" }).set, undefined);
});
