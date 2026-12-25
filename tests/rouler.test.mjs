import test from "node:test";
import assert from "node:assert/strict";
import { automatic, bot, laneBlocked, lobby, perform, start } from "../lib/game.mjs";
import { maps } from "../lib/maps.mjs";
import { clamp, dist, isShot, landing, pointWindow, simulate, sweetSpot, types } from "../lib/physics.mjs";

const low = types.indexOf("Rouler"),
  origin = { x: 0, z: 1.3 };
const roll = ({ k = 1, z = 8, style = low, line = 0, off = 0, before = [], soil } = {}) => {
  const spot = landing(k, style, { x: 0, z });
  return simulate({
    actor: 0, id: 9, k, before, origin, soil,
    aim: { ...spot, style, line, error: clamp(sweetSpot(k, style, dist(spot)) + off, -1, 1) },
  });
};
// Écart médian au but d'un geste sans faute, une fois corrigé de l'arrêt habituel sur ce sol.
function scatter(set, style) {
  const ends = [];
  for (let i = 0; i < 160; i++) {
    const { end } = roll({ style, soil: { seed: 1 + 977 * i, side: i % 2 ? 1 : -1, set } });
    if (end[0]) ends.push(end[0]);
  }
  const mid = (list) => list.sort((a, b) => a - b)[list.length >> 1],
    x = mid(ends.map((p) => p.x)),
    z = mid(ends.map((p) => p.z));
  return mid(ends.map((p) => Math.hypot(p.x - x, p.z - z)));
}

test("Rouler : on vise où la boule tombe, un peu avant la moitié du chemin, et elle roule le reste, pour tous les rôles", () => {
  assert.ok(!isShot(low));
  for (const k of [0, 1, 2])
    for (const z of [6, 8, 10]) {
      const spot = landing(k, low, { x: 0, z }),
        { end, firstDrop } = roll({ k, z });
      assert.ok(Math.abs(firstDrop.z - spot.z) < 0.03, `${k} ${z} : ${firstDrop.z}`);
      assert.ok(spot.z > 0.38 * z && spot.z < 0.46 * z, `${k} ${z} : ${spot.z}`);
      assert.ok(Math.abs(end[0].z - z) < 0.03, `${k} ${z} : ${end[0].z}`);
    }
});
test("Rouler : le vert de la force tient la longueur, et plus on force, plus elle va loin", () => {
  for (const k of [0, 1, 2]) {
    const { force } = pointWindow(k, low, 8),
      ideal = sweetSpot(k, low, 8);
    for (const edge of force) assert.ok(Math.abs(roll({ k, off: edge - ideal }).end[0].z - 8) < 0.35);
  }
  const ends = [-0.4, -0.2, 0, 0.2, 0.4].map((off) => roll({ off }).end[0].z);
  assert.deepEqual(ends, ends.toSorted((a, b) => a - b));
});
test("Rouler : une boule sur le passage l’arrête, une portée passe au-dessus", () => {
  const before = [{ id: 1, k: 1, player: 1, x: 0, z: 4 }];
  assert.ok(roll({ before }).end.find((p) => p.id === 9).z < 6);
  assert.ok(Math.abs(roll({ before, style: 1 }).end.find((p) => p.id === 9).z - 8) < 0.1);
});
test("Rouler : bien plus sensible au sol que « Pointer », sur tous les terrains, et perdu dans les cailloux", () => {
  const of = (style) => ["candou", "finale", "port", "vague"].map((id) => scatter(maps[id].ground, style));
  const [mine, usual] = [of(low), of(0)];
  mine.forEach((d, i) => assert.ok(d > 1.3 * usual[i], `${i} : ${d} ${usual[i]}`));
  const [candou, , port, vague] = mine;
  assert.ok(port > 1.1 * candou && vague > 1.3 * port, `${mine}`);
});
test("Rouler : la visée ignore la vitesse du sol, elle file au Candou", () => {
  const { end } = roll({ soil: { seed: 5, side: 1, set: { ...maps.candou.ground, slope: 0, stones: 0, gravel: 0 } } });
  assert.ok(end[0].z > 8.6, `${end[0].z}`);
});
test("Rouler : seuls les ordis Apéro et Club y pensent, sur un sol lisse et libre", () => {
  const styles = (map, { shut, level = "apero" } = {}) => {
    const seen = new Set();
    for (let soil = 1; soil <= 40; soil++) {
      const g = lobby(1, map, 13, level);
      g.players = [bot(0), bot(1)];
      start(g);
      Object.assign(g, {
        phase: "play", turn: 0, call: false, soil: soil * 991, origin,
        balls: [{ id: 0, k: 3, player: 1, x: 0, z: 8 }, ...(shut ? [{ id: 1, k: 1, player: 1, x: 0, z: 4.5 }] : [])],
      });
      if (shut) assert.ok(laneBlocked(g, low) && !laneBlocked(g));
      seen.add(automatic(g).style);
    }
    return seen;
  };
  assert.ok(styles("candou").has(low));
  assert.ok(!styles("candou", { shut: true }).has(low));
  assert.ok(!styles("candou", { level: "national" }).has(low));
  assert.ok(!styles("port").has(low));
});
test("Rouler : le serveur l’accepte pour pointer, pas pour tirer", () => {
  const g = lobby(1, "candou", 13);
  g.players = [bot(0), bot(1)].map((p) => ({ ...p, bot: false }));
  start(g);
  Object.assign(g, { phase: "play", turn: 0, call: false, tracing: false, origin, balls: [{ id: 0, k: 3, player: 1, x: 0, z: 8 }] });
  perform(g, { action: "throw", aim: { x: 0, z: 2.3, style: low, line: 0, error: 0 } }, 0);
  assert.equal(g.last.aim.style, low);
  assert.equal(g.call, false);
});
