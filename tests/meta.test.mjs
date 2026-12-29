import test from "node:test";
import assert from "node:assert/strict";
import { findings, measure, median, rate } from "../scripts/meta/calcul.mjs";
import { page } from "../scripts/meta.mjs";

const shot = (style, dm, hit) => [style, 2, 1, dm, 10, -5, hit, hit ? 0 : 7, -1, -1, hit ? 1 : -1, 0, 0],
  point = (style, dm, now) => [style, 0, 0, dm, -20, 4, 0, 0, 30, -1, now, 0, 0],
  many = (n, one) => Array.from({ length: n }, one),
  row = (more) => ({
    day: 20800, version: "", setting: "aaaaaaaa", device: "tel", sound: [1, 1, 0], mode: "ligne", map: "candou", drawn: 0, size: 1, goal: 7, short: 0,
    level: null, people: 2, lead: 1, first: 1, end: { score: [7, 3], won: 1, min: 12 }, late: 0, jacks: [3, 1, 0, 0, 0], ends: [], throws: [], ...more,
  });

test("Une part dit entre quoi et quoi se trouve la vraie valeur", () => {
  assert.equal(rate(0, 0).p, null);
  const few = rate(5, 10), lots = rate(500, 1000);
  assert.ok(few.lo < lots.lo && few.hi > lots.hi);
  assert.ok(few.lo > 0.2 && few.hi < 0.8);
  // Dix joueurs qui touchent tout ou rien disent moins que cent joueurs moyens.
  assert.ok(rate(50, 100, many(10, (_, i) => [i % 2 ? 10 : 0, 10])).lo < rate(50, 100).lo - 0.1);
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([]), null);
});

test("Le bilan compte par distance, et une partie en ligne une seule fois", () => {
  const throws = [shot(2, 80, 1), shot(2, 80, 0), shot(3, 60, 1), point(0, 80, 1), point(0, 80, -1)],
    m = measure([row({ throws, ends: [[80, 2, 0, 0, 2], [70, 0, 1, 1, 2]] }), row({ lead: 0, throws: [point(1, 100, 1)], drawn: 1 }), row({ map: "vague", mode: "local", lead: 1, first: 0, end: null })]);
  assert.deepEqual([m.begun, m.done, m.throws, m.ends], [1, 1, 6, 2]);
  assert.equal(m.shotsAt[0].at[2].p, 0.5);
  assert.equal(m.shotsAt[1].at[0].p, 1);
  assert.equal(m.pointsAt[0].at[2].p, 0.5);
  assert.equal(m.nul.p, 0.5);
  assert.deepEqual(m.causes, [1, 0, 0]);
  assert.equal(m.maps.find((x) => x.map === "candou").picked, 1);
  assert.equal(measure([row({ throws })], { map: "port" }).throws, 0);
  assert.equal(measure([row({ throws })], { role: "2" }).throws, 3);
});

test("Rien ne ressort de quelques boules, un écart net ressort", () => {
  assert.deepEqual(findings(measure([row({ throws: [shot(2, 80, 1), shot(3, 80, 0)] })])), []);
  const throws = [...many(100, () => shot(3, 80, 1)), ...many(100, (_, i) => shot(2, 80, i % 2))],
    said = findings(measure(many(8, () => row({ throws }))));
  // Les mêmes boules, d'une seule partie : c'est peut-être une seule bonne main.
  assert.deepEqual(findings(measure([row({ throws })])), []);
  assert.ok(said.some((s) => s.startsWith("À 8 m, « Tir court » réussit mieux que « Tir au fer »")), said.join());
});

test("La page contient ses données et rien d'extérieur", () => {
  const html = page([row({ throws: [shot(2, 80, 1)] })], []);
  assert.ok(!/\/\*(CALCUL|DONNEES)\*\/(null)?\n/.test(html) && !/(src|href)=/.test(html) && !/^export /m.test(html));
  assert.ok(page([], []).includes("Aucune partie comptée"));
});
