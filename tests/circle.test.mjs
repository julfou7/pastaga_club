import test from "node:test";
import assert from "node:assert/strict";
import { autoplay, automaticCircle, begin, bot, jack, lobby, perform, start, throwBall } from "../lib/game.mjs";
import { circleAt, home, nextCircle, room, tracing } from "../lib/circle.mjs";
import { faultOf, range, throwing } from "../lib/jack.mjs";
import { tipFor } from "../lib/tips.mjs";

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≠ ${b}`);
function game(computers = false) {
  const g = lobby(1);
  g.players = g.players.map((_, i) => ({ ...bot(i), bot: computers }));
  return start(g, 0);
}
// The jack `x`, `z` metres from the circle at the end of the mène.
function after(x, z, origin = { ...home }) {
  const g = game();
  Object.assign(g, { origin, phase: "end", tracing: false, balls: [{ id: 5, k: 3, player: 0, x, z }] });
  return begin(g);
}

test("À la première mène, l’équipe tirée au sort pose le rond, puis lance le cochonnet", () => {
  const g = game();
  assert.ok(tracing(g) && !throwing(g));
  assert.throws(() => perform(g, { action: "circle", spot: { x: 1, z: 3 } }, 1), /tour/);
  assert.throws(() => perform(g, { action: "circle", spot: { x: "1", z: 3 } }, 0), /invalide/);
  assert.throws(() => perform(g, { action: "circle" }, 0), /invalide/);
  const { seq } = g;
  perform(g, { action: "circle", spot: { x: 1, z: 3 } }, 0);
  assert.deepEqual(g.origin, { x: 1, z: 3 });
  assert.equal(g.turn, 0);
  assert.ok(g.seq > seq && throwing(g));
  assert.throws(() => perform(g, { action: "circle", spot: { x: 0, z: 3 } }, 0), /déjà posé/);
  perform(g, { action: "throw", aim: { x: -1, z: 8, style: 0, error: 0 } }, 0);
  assert.equal(g.phase, "play");
});
test("Le rond reste où un lancer de 10 m a la place, sans fausse note au fond", () => {
  assert.deepEqual(circleAt({ x: 9, z: 9 }), { x: room.side, z: room.far });
  assert.deepEqual(circleAt({ x: -9, z: -9 }), { x: -room.side, z: room.near });
  assert.equal(faultOf({ origin: circleAt({ x: 0, z: 9 }) }, { x: 0, z: range[1] + 0.25 }), null);
});
test("Le rond se pose là où était le cochonnet, dans l’autre sens", () => {
  const g = after(-0.8, 10.2, { x: 0.3, z: 3 });
  near(g.origin.x, 0.5);
  near(g.origin.z, 1.8);
  assert.equal(g.moved, null);
  assert.ok(!tracing(g) && throwing(g));
});
test("Sans la place de 10 m, il recule dans l’alignement de la mène précédente", () => {
  const from = { x: 0, z: 1.05 },
    ball = { x: 0.7, z: 7 },
    { origin, moved } = nextCircle(from, ball);
  assert.equal(moved, "recul");
  near(origin.z, room.far);
  // Old circle, jack and new circle on one line, seen from the first end.
  near((-origin.x - from.x) / (15 - origin.z - from.z), ball.x / ball.z);
});
test("Près du bord, il s’écarte", () => {
  const { origin, moved } = nextCircle({ x: 0, z: 4.2 }, { x: 1.9, z: 9 });
  assert.equal(origin.x, -room.side);
  assert.equal(moved, "bord");
});
test("Cochonnet sorti : on repart de l’endroit où il était avant", () => {
  const g = game();
  const spot = { id: 5, k: 3, player: 0, x: -0.4, z: 9 };
  Object.assign(g, { origin: { x: 0, z: 3 }, phase: "end", tracing: false, balls: [], last: { before: [spot] } });
  begin(g);
  near(g.origin.x, 0.4);
  near(g.origin.z, 3);
});
test("La revanche redonne le choix, du rond de départ", () => {
  const g = after(0, 9, { x: 1, z: 3 });
  Object.assign(g, { phase: "won", last: { before: g.balls } });
  start(g, 1);
  assert.ok(tracing(g));
  assert.deepEqual(g.origin, home);
});
test("Un ordi pose son rond, puis lance. Une personne hors délai le laisse où il est", () => {
  const g = game(true);
  autoplay(g);
  assert.ok(throwing(g) && !jack(g));
  autoplay(g);
  assert.ok(g.last);
  const late = game();
  autoplay(late);
  assert.ok(late.last && !tracing(late));
  assert.deepEqual(late.origin, home);
  for (let i = 0; i < 200; i++) {
    const spot = automaticCircle();
    assert.deepEqual(spot, circleAt(spot));
  }
});
test("Un jeu ouvert avant ce choix lance tout de suite, du rond de départ", () => {
  const g = game();
  throwBall(g, { x: 0, z: 8, style: 0, error: 0 });
  assert.ok(!tracing(g) && jack(g));
});
test("Les astuces disent qui pose le rond, puis pourquoi il a bougé", () => {
  const g = game();
  assert.equal(tipFor(g).id, "rond");
  assert.equal(tipFor(after(0, 7)).id, "mene");
  assert.match(tipFor(after(0, 7)).text, /reculé/);
  assert.match(tipFor(after(0, 10.2, { x: 0, z: 3 })).text, /là où était le cochonnet\./);
});
