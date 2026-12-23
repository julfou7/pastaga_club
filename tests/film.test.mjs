import test from "node:test";
import assert from "node:assert/strict";
import { simulate, sweetSpot } from "../lib/physics.mjs";
import { between } from "../lib/film.mjs";

const throws = {
  pointer: { style: 0, before: [{ id: 0, k: 3, player: 1, x: 0.4, z: 8.6 }] },
  porter: { style: 1, before: [{ id: 0, k: 3, player: 1, x: 0.4, z: 8.6 }] },
  tirer: { style: 2, before: [{ id: 0, k: 1, player: 1, x: 0, z: 8 }] },
};
const moveOf = ({ style, before }) => ({
  k: 1, actor: 0, id: 9, before, origin: { x: 0, z: 1.05 },
  aim: { x: 0, z: 8, style, line: 0, error: sweetSpot(1, style, 8) },
});
// The thrown boule on each picture of a screen at `hz`.
const watch = ({ frames, duration }, hz) =>
  Array.from({ length: Math.floor(duration * hz) }, (_, i) =>
    between(frames, i / hz / duration).find((p) => p.id === 9),
  ).filter(Boolean);
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

for (const [name, shot] of Object.entries(throws)) {
  const move = moveOf(shot), film = simulate(move, true);

  test(name + " · filmer un lancer ne change pas son résultat", () => {
    const { end, duration } = simulate(move);
    assert.deepEqual(film.end, end);
    assert.equal(film.duration, duration);
  });

  test(name + " · à 120 images par seconde, la boule avance à chaque image", () => {
    const all = watch(film, 120),
      stop = all.findIndex((p) => gap(p, all.at(-1)) < 0.05),
      seen = all.slice(0, stop);
    assert.ok(seen.length > 60);
    for (let i = 1; i < seen.length; i++) assert.ok(gap(seen[i], seen[i - 1]) > 1e-4, "image " + i);
  });

  test(name + " · au même instant, la boule est au même endroit à 60 et à 120", () => {
    const slow = watch(film, 60), fast = watch(film, 120);
    slow.forEach((p, i) => assert.ok(gap(p, fast[2 * i]) < 1e-9));
  });
}
