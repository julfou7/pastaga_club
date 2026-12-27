import test from "node:test";
import assert from "node:assert/strict";
import {
  attemptOf, bestOf, boules, daysBefore, daysOf, isDone, joinDays, layout, numberOf, playedOf, scoreOf, shareText, situationOf,
  situations, situationsOf, startDefi, withDay,
} from "../lib/defi.mjs";
import { automatic, fmtGap, foe, jack, myTeam, perform, points, throwBall } from "../lib/game.mjs";
import { dist, gap, sweetSpot } from "../lib/physics.mjs";

const days = Array.from({ length: 366 }, (_, i) => i + 1);
// The best of a few throws made without any error, one boule at a time.
function perfect(g) {
  const j = jack(g),
    aims = g.balls.filter((p) => p.k !== 3 && p.player === 1).map(({ x, z }) => ({ x, z, style: 2 }));
  for (const style of [0, 1])
    for (const [x, z] of [[0, -0.12], [0.12, -0.08], [-0.12, -0.08], [0, -0.05], [0, -0.25]])
      aims.push({ x: j.x + x, z: j.z + z, style });
  const tries = aims.map((aim) => {
    const next = structuredClone(g);
    throwBall(next, { ...aim, line: 0, error: sweetSpot(1, aim.style, dist(aim)) });
    const { team, n } = next.result ?? points(next);
    return { next, worth: (team === 0 ? n : -n) - (bestOf(next) ?? 1) / 10 };
  });
  return tries.sort((a, b) => b.worth - a.worth)[0].next;
}

test("Le défi change à minuit, heure de Paris, en hiver comme en été", () => {
  assert.equal(numberOf(Date.UTC(2026, 11, 23, 12)), 1);
  assert.equal(numberOf(Date.UTC(2026, 11, 23, 22, 59)), 1);
  assert.equal(numberOf(Date.UTC(2026, 11, 23, 23)), 2);
  const summer = numberOf(Date.UTC(2027, 6, 1, 21, 59));
  assert.equal(numberOf(Date.UTC(2027, 6, 1, 22)), summer + 1);
});

test("Un même jour donne toujours la même situation, et deux jours jamais la même", () => {
  assert.deepEqual(layout(12), layout(12));
  assert.equal(new Set(days.map((n) => JSON.stringify(layout(n)))).size, days.length);
  // Any change here changes the challenge of the day for those who have not played yet.
  assert.deepEqual(
    layout(1).map(({ k, player, x, z }) => [k, player, x, z]),
    [[3,0,0.074,7.693],[1,1,0.192,7.695],[1,1,-0.392,8.252],[1,0,0.242,7.361]],
  );
  assert.deepEqual(days.slice(0, 7).map(situationOf), situations);
});

test("Sur un an, le terrain est réglementaire et aucune boule n’en touche une autre", () => {
  for (const n of days) {
    const [j, ...rest] = layout(n);
    const far = dist(j) - 0.25;
    assert.ok(far >= 6 && far <= 10, `but à ${far} m, défi ${n}`);
    for (const p of [j, ...rest]) {
      assert.ok(Math.abs(p.x) < 2 && p.z < 13.95, `dans le terrain, défi ${n}`);
      for (const q of [j, ...rest]) assert.ok(p === q || gap(p, q) > 0.02, `défi ${n}`);
    }
    assert.ok(rest.some((p) => p.player === 1));
  }
});

test("Sur dix semaines, un geste sans erreur marque au moins deux points", () => {
  for (const n of days.slice(0, 70)) {
    let g = startDefi("Marcel", "port", n);
    while (!isDone(g)) g = perfect(g);
    assert.ok(scoreOf(g) >= 2, `défi ${n} : ${scoreOf(g)}`);
    assert.ok(scoreOf(g) <= g.defi.most);
  }
});

test("Trois boules, toutes au joueur, puis l’essai est fini", () => {
  const g = startDefi("Marcel", "finale", 3);
  assert.equal(myTeam({ game: g, local: true }), 0);
  assert.ok(foe(g));
  for (let i = 0; i < boules; i++) {
    assert.equal(g.turn, 0);
    assert.ok(!isDone(g));
    perform(g, { action: "call", shoot: true }, 0);
    perform(g, { action: "call", shoot: false }, 0);
    perform(g, { action: "throw", aim: { ...automatic(g, () => 0.5) } }, 0);
  }
  assert.ok(isDone(g));
  for (const action of ["throw", "next", "again", "start"])
    assert.throws(() => perform(g, { action, aim: { x: 0, z: 7, style: 0, error: 0 } }, 0));
});

test("Un point gardé par l’adversaire vaut zéro", () => {
  const g = startDefi("Marcel", "port", 1);
  g.phase = "end";
  g.result = { team: 1, n: 2 };
  assert.equal(scoreOf(g), 0);
  g.result = { team: -1, n: 0 };
  assert.equal(scoreOf(g), 0);
});

test("L’essai gardé ne vaut que pour son jour", () => {
  const g = startDefi("Marcel", "port", 5);
  assert.equal(attemptOf(g, 5), g);
  assert.equal(attemptOf(g, 6), null);
  for (const bad of [null, undefined, {}, 4, { defi: null }]) assert.equal(attemptOf(bad, 5), null);
});

test("Le texte à partager donne le résultat sans dévoiler la situation", () => {
  const g = startDefi("Marcel", "port", 1);
  g.phase = "end";
  g.result = { team: 0, n: 2 };
  const text = shareText(g, fmtGap);
  assert.match(text, /^Pastaga Club, défi n° 1\n🔵🔵⚪⚪ 2 points sur 4\nMa meilleure boule : [\d,]+ cm$/);
  assert.ok(!text.includes(situationOf(1).name));
  g.balls = g.balls.filter((p) => p.k !== 3);
  g.result = { team: -1, n: 0 };
  assert.match(shareText(g, fmtGap), /⚪⚪⚪⚪ 0 point sur 4$/);
});

test("Le jeu compte les défis joués et les situations où l’on a marqué", () => {
  let days = "";
  for (const [n, points] of [[1, 0], [3, 2], [8, 1], [10, 4], [3, 0]]) days = withDay(days, n, points, 20);
  assert.equal(days, "1020000202");
  assert.equal(daysOf(days, 5), "102");
  assert.equal(joinDays("12", "201", 20), "221");
  for (const bad of [null, 12, "3", "1x"]) assert.equal(daysOf(bad), "");
  const now = numberOf();
  const full = Array.from({ length: Math.min(now, 5) }, (_, i) => i + 1).reduce((d, n) => withDay(d, n, n % 2), "");
  assert.equal(playedOf(full), 5);
  assert.equal(situationsOf(full), 3);
  // The same situation, a week later, counts once.
  assert.equal(situationsOf(daysOf("20000002", 99)), 1);
});

test("Les défis joués avant ce compte sont retrouvés sur l’appareil", () => {
  assert.equal(daysBefore(["abc", "defi-1", "defi-3"], null), "101");
  assert.equal(daysBefore(null, null), "");
});
