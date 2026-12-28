import test from "node:test";
import assert from "node:assert/strict";
import { pitAt, reliefOf, soilOf } from "../lib/ground.mjs";
import { maps } from "../lib/maps.mjs";
import { dist, landing, radius, reread, simulate, sweetSpot, tuning } from "../lib/physics.mjs";

const { pit } = maps.vague.ground,
  origin = { x: 0, z: 1.05 },
  // Le sol du terrain vague, sans ses cailloux ni ses zones : il ne reste que la pente.
  bare = { ...maps.vague.ground, lean: [0, 0], slope: 0, stones: 0, gravel: 0, zones: undefined },
  play = ({ x, z = 6.5, style = 0, set = bare, side = 1, k = 1, seed = 5 }) =>
    simulate({
      before: [], actor: 0, k, origin, id: 1, soil: { seed, side, set },
      aim: { x, z, style, line: 0, error: k === 3 ? 0 : sweetSpot(k, style, dist({ x, z })) }, rolls: k === 3,
    });

test("Le trou du terrain vague est rond, profond de 9 cm au milieu, et le sol est plat autour", () => {
  assert.ok(Math.abs(pitAt(pit, pit.x, pit.z)[0] + 0.09) < 1e-9);
  for (const [dx, dz] of [[0.65, 0], [-0.65, 0], [0, 0.65], [0, -0.65], [2, 0], [0, -6]]) assert.ok(Math.abs(pitAt(pit, pit.x + dx, pit.z + dz)[0]) < 1e-9);
  let steepest = 0;
  for (let x = -1.5; x < 0.2; x += 0.05)
    for (let z = 8.7; z < 10.4; z += 0.05) {
      const [, dx, dz] = pitAt(pit, x, z),
        e = 1e-5,
        slope = (a, b) => (pitAt(pit, ...a)[0] - pitAt(pit, ...b)[0]) / 2 / e;
      assert.ok(Math.abs(dx - slope([x + e, z], [x - e, z])) < 1e-3 && Math.abs(dz - slope([x, z + e], [x, z - e])) < 1e-3, `${x} ${z}`);
      steepest = Math.max(steepest, Math.hypot(dx, dz));
    }
  assert.ok(Math.abs(steepest - 0.21) < 0.01, `${steepest}`);
});

test("Une boule tombe où elle est visée, dans la pente aussi, au point comme au tir au fer", () => {
  for (const side of [1, -1])
    for (const style of [0, 1, 2, 4])
      for (const x of [-1.1, -0.75, -0.4, 0.5]) {
        const { firstDrop } = play({ x, z: 8.4, style, side });
        assert.ok(dist(firstDrop, { x, z: 8.4 }) < 0.03, `${side} ${style} ${x} : ${dist(firstDrop, { x, z: 8.4 })}`);
      }
});

test("Une boule qui passe au bord du trou y descend. À côté et vu de l'autre bout, rien ne change", () => {
  const level = { ...bare, pit: undefined },
    away = (set) => dist(play({ ...landing(1, 0, { x: -0.35, z: 8.4 }), set }).end[0], { x: pit.x, z: pit.z - origin.z });
  assert.ok(away(bare) < away(level) - 0.1, `${away(bare)} ${away(level)}`);
  for (const spot of [{ x: 0.35, z: 7.1, side: -1 }, { x: 0.2, z: 7.1 }, { x: -1.6, z: 7.1 }, { x: -0.75, z: 5 }])
    assert.deepEqual(play(spot).end, play({ ...spot, set: level }).end);
});

test("Dans la pente, une boule n'en touche une autre que si elles se touchent vraiment, plus haut ou plus bas", () => {
  const soil = { seed: 5, side: 1, set: bare },
    height = reliefOf(soil, origin, tuning.ground);
  let hits = 0;
  for (const style of [0, 2, 3, 4])
    for (const x of [-0.4, -0.45, -1.1])
      for (const [dx, dz] of [[-0.06, 0], [-0.04, 0.08], [0, 0.08], [0.04, 0.08], [0.06, 0]]) {
        const aim = { x: x + dx, z: 8.42 + dz },
          { frames, contacts, end } = simulate({
            before: [{ id: 9, k: 1, player: 1, x, z: 8.42 }], actor: 0, k: 1, origin, id: 1, soil,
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

test("Un ordi qui lit bien le sol se sert du trou", () => {
  const target = { x: -0.6, z: 8.5 },
    off = (share) => dist(play({ ...reread({ seed: 5, side: 1, set: bare }, origin, 1, 0, target, share) }).end[0], target);
  assert.ok(off(1) < 0.05, `${off(1)}`);
  assert.ok(off(0) > 0.2, `${off(0)}`);
});

test("La hauteur du sol se compte depuis le rond, et seul le terrain vague est creusé", () => {
  const soil = { seed: 5, side: 1, set: maps.vague.ground },
    low = reliefOf(soil, { x: pit.x, z: pit.z }, tuning.ground);
  assert.equal(low(0, 0), 0);
  assert.ok(Math.abs(low(2, 0) - 0.09) < 1e-9);
  for (const [id, { ground }] of Object.entries(maps)) assert.equal(!!ground.pit, id === "vague");
  // Les défis gardent le sol sur lequel ils ont été réglés.
  const game = { map: "vague", soil: 5, round: 1 };
  assert.ok(soilOf(game).set.pit);
  assert.equal(soilOf({ ...game, cent: {} }).set.pit, undefined);
  assert.equal(soilOf({ ...game, defi: "defi-9" }).set, undefined);
});
