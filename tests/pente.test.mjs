import test from "node:test";
import assert from "node:assert/strict";
import { bankAt, reliefOf, soilOf } from "../lib/ground.mjs";
import { maps } from "../lib/maps.mjs";
import { dist, radius, reread, simulate, sweetSpot, tuning } from "../lib/physics.mjs";

const { bank } = maps.vague.ground,
  origin = { x: 0, z: 1.05 },
  // Le sol du terrain vague, sans ses cailloux ni ses zones : il ne reste que la pente.
  bare = { ...maps.vague.ground, lean: [0, 0], slope: 0, stones: 0, gravel: 0, zones: undefined },
  play = ({ x, z = 6.5, style = 0, set = bare, side = 1, k = 1, seed = 5 }) =>
    simulate({
      before: [], actor: 0, k, origin, id: 1, soil: { seed, side, set },
      aim: { x, z, style, line: 0, error: k === 3 ? 0 : sweetSpot(k, style, dist({ x, z })) }, rolls: k === 3,
    });

test("Le creux du terrain vague descend de 12 cm vers le milieu, sur une moitié de la longueur. Les bords restent plats", () => {
  assert.ok(Math.abs(bankAt(bank, bank.foot, 10)[0] + 0.12) < 1e-9);
  // Le long des planches, à droite, aux deux bouts et sur l'autre moitié de la longueur.
  for (const [x, z] of [[0.2, 10], [1.9, 10], [-1.65, 10], [-2.6, 10], [-0.7, 6.9], [-0.7, 13.1], [-0.7, 3]]) assert.ok(Math.abs(bankAt(bank, x, z)[0]) < 1e-9, `${x} ${z}`);
  let steepest = 0;
  for (let x = -2.52; x < 0.5; x += 0.05)
    for (let z = 1.5; z < 13.5; z += 0.25) {
      const [, dx, dz] = bankAt(bank, x, z),
        e = 1e-5,
        slope = (a, b) => (bankAt(bank, ...a)[0] - bankAt(bank, ...b)[0]) / 2 / e;
      assert.ok(Math.abs(dx - slope([x + e, z], [x - e, z])) < 1e-3 && Math.abs(dz - slope([x, z + e], [x, z - e])) < 1e-3, `${x} ${z}`);
      steepest = Math.max(steepest, dx);
    }
  assert.ok(Math.abs(steepest - 0.22) < 0.01, `${steepest}`);
});

test("Une boule tombe où elle est visée, dans la pente aussi, au point comme au tir au fer", () => {
  for (const side of [1, -1])
    for (const style of [0, 1, 2, 4])
      for (const x of [-1.3, -0.4, 0.4, 1.5]) {
        const { firstDrop } = play({ x, style, side });
        assert.ok(dist(firstDrop, { x, z: 6.5 }) < 0.03, `${side} ${style} ${x} : ${dist(firstDrop, { x, z: 6.5 })}`);
      }
});

test("Une boule qui roule dans le creux finit au fond, une mène sur deux. À côté, rien ne change", () => {
  const { end } = play({ x: -0.2, z: 7 });
  assert.ok(Math.abs(end[0].x - bank.foot) < 0.2, `${end[0].x}`);
  // Vu de l'autre bout, le creux est près du rond : au-delà, le sol est plat.
  const level = { ...bare, bank: undefined };
  for (const spot of [{ x: 0.2, z: 7, side: -1 }, { x: 0.6, z: 7 }, { x: -1.9, z: 7 }])
    assert.deepEqual(play(spot).end, play({ ...spot, set: level }).end);
  const seeds = Array.from({ length: 40 }, (_, i) => i + 1),
    kept = seeds.filter((seed) => !play({ x: -0.4, z: 7, set: maps.vague.ground, seed }).out).length;
  assert.equal(kept, 40);
});

test("Dans la pente, une boule n'en touche une autre que si elles se touchent vraiment, plus haut ou plus bas", () => {
  const soil = { seed: 5, side: 1, set: bare },
    height = reliefOf(soil, origin, tuning.ground);
  let hits = 0;
  for (const style of [0, 2, 3, 4])
    for (const x of [-0.2, -0.3, -1.1])
      for (const [dx, dz] of [[-0.06, 0], [-0.04, 0.08], [0, 0.08], [0.04, 0.08], [0.06, 0]]) {
        const aim = { x: x + dx, z: 7.42 + dz },
          { frames, contacts, end } = simulate({
            before: [{ id: 9, k: 1, player: 1, x, z: 7.42 }], actor: 0, k: 1, origin, id: 1, soil,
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

test("Un ordi qui lit bien le sol se sert du creux", () => {
  const target = { x: -0.6, z: 8 },
    off = (share) => dist(play({ ...reread({ seed: 5, side: 1, set: bare }, origin, 1, 0, target, share) }).end[0], target);
  assert.ok(off(1) < 0.05, `${off(1)}`);
  assert.ok(off(0) > 0.2, `${off(0)}`);
});

test("La hauteur du sol se compte depuis le rond, et seul le terrain vague est creusé", () => {
  const soil = { seed: 5, side: 1, set: maps.vague.ground },
    low = reliefOf(soil, { x: -0.7, z: 10 }, tuning.ground);
  assert.equal(low(0, 0), 0);
  assert.ok(Math.abs(low(2, 0) - 0.12) < 1e-9);
  for (const [id, { ground }] of Object.entries(maps)) assert.equal(!!ground.bank, id === "vague");
  // Les défis gardent le sol sur lequel ils ont été réglés.
  const game = { map: "vague", soil: 5, round: 1 };
  assert.ok(soilOf(game).set.bank);
  assert.equal(soilOf({ ...game, cent: {} }).set.bank, undefined);
  assert.equal(soilOf({ ...game, defi: "defi-9" }).set, undefined);
});
