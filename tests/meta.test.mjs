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

import { platformOf, createRenderMeter, cleanRender } from "../lib/render-meter.mjs";
import { cleanPlay } from "../lib/meter.mjs";

test("Famille seulement, sans modèle ni agent brut", () => {
  for (const [userAgent, family] of [["iPhone", "ios"], ["iPad", "ios"], ["Android SM-A356", "android"], ["X11", "ordinateur"], ["Console", "autre"], ["", "inconnu"]])
    assert.equal(platformOf({ userAgent }), family);
  assert.equal(platformOf({ userAgent: "Macintosh", maxTouchPoints: 5 }), "ios");
  const meter = createRenderMeter();
  meter.intro();
  meter.intro();
  meter.lost();
  for (let i = 0; i <= 60; i++) meter.sample(0, 0, 16.67);
  const render = meter.take("ios");
  assert.deepEqual([render.intros, render.losses], [1, 1]);
  assert.deepEqual(cleanPlay(row({ render: { ...render, ua: "interdit" } })).render, render);
  assert.deepEqual(meter.take("ios"), { platform: "ios", frames: [], losses: 0, intros: 0 });
  for (const bad of [{platform:"iPhone"}, {intros:256}, {losses:-1}, {frames: [[],[]]}, {frames: [...render.frames,...render.frames]}])
    assert.equal(cleanPlay(row({ render: { ...render, ...bad } })), null);
  assert.equal(cleanPlay(row()).render, undefined);
});

test("La moyenne pondère les durées et les anciens envois restent inconnus", () => {
  const meter = createRenderMeter();
  for (let i = 0; i <= 50; i++) meter.sample(0, 1, 20);
  const a = row({ version:"aaa", render: meter.take("ios") });
  for (let i = 0; i <= 20; i++) meter.sample(0, 1, 100);
  meter.sample(0, 1, 2000);
  meter.reset();
  meter.sample(0, 1, 600);
  meter.sample(2, 2, 90);
  meter.sample(2, 2, 20);
  const b = row({ version:"aaa", first:0, render: meter.take("ios") });
  const data = [a,b,row(),row({ render:meter.take("android") })];
  const out = measure(data, { platform:"ios", version:"aaa", step:"1" });
  assert.equal(out.begun, 1);
  assert.equal(out.rendering.samples.length, 1);
  const [s] = out.rendering.samples;
  assert.deepEqual([s.n,s.ms,s.minimum,s.p95,s.spikes], [70,3000,10,100,20]);
  assert.equal(s.fps, 70/3);
  assert.equal(measure(data,{platform:"inconnu"}).rendering.missing,1);
  assert.equal(measure(data,{platform:"android"}).rendering.samples.length,0);
  assert.equal(measure(data,{step:"2"}).rendering.samples[0].minimum,null);
});

test("Deux millions de passages gardent quinze histogrammes bornés", () => {
  const m = createRenderMeter();
  for (let j=0;j<15;j++) for (let i=0;i<140000;i++) m.sample(Math.floor(j/3),j%3,16.7);
  const render = m.take("android");
  assert.ok(cleanRender(render));
  assert.equal(render.frames.length,15);
  assert.ok(render.frames.every(r => r[4] === 100000));
  assert.ok(JSON.stringify(render).length < 1024);
});

test("Annuler la jauge après 500 ms ne crée pas de pic en visée", () => {
  const meter = createRenderMeter();
  meter.sample(0, 0, 16);
  meter.sample(0, 0, 16);
  meter.reset(); // entrée en jauge, aucun dessin
  meter.reset(); // annulation et retour à la même phase
  meter.sample(0, 0, 500);
  meter.sample(0, 0, 16);
  const { samples: [s] } = measure([row({ render: meter.take("ios") })]).rendering;
  assert.deepEqual([s.n, s.ms, s.spikes, s.fps], [2, 32, 0, 62.5]);
});
