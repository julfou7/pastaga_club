// Measures « Les 100 défis » (lib/cent.mjs) with simulated players, and finds boules that succeed.
//   node scripts/defis.mjs                       every challenge, then writes lib/cent-mesures.mjs (about 10 minutes)
//   node scripts/defis.mjs 11 20                 only these ones, nothing is written
//   node scripts/defis.mjs 11 20 --ecrire        these ones, written with the others already measured
//   node scripts/defis.mjs 11 20 --ms=50         another hand (standard error on each gauge, 35 ms by default)
// The simulated player places the marker by hand, judges the roll within 12 % and knows how fast the ground is.
import { writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import { measures } from "../lib/cent-mesures.mjs";
import { challengeOf, modelAim, outcomeOf, performCent, rightOf, startCent, total } from "../lib/cent.mjs";
import { automatic, foe, jack } from "../lib/game.mjs";
import { soilOf } from "../lib/ground.mjs";
import { short } from "../lib/plan.mjs";
import { dist, isShot, reread, sweepOf, sweetSpot } from "../lib/physics.mjs";

const styles = { pointe: 0, porte: 1, roule: 4, tire: 2, raspe: 2, but: 2 },
  kit = 1;
function player(ms, seed) {
  let s = seed;
  const random = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296),
    normal = () => (ms ? Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random()) : 0);
  // `off`: where to stop from the jack (m), for the search of a model.
  // `side`: where to hit the jack (m), to send it out on the other side.
  function aim(g, choice, off = [0, -0.05], side = 0) {
    const [kind, id] = choice.split(":"),
      style = styles[kind],
      slip = () => (normal() * 2 * ms) / sweepOf(style),
      j = jack(g);
    let spot;
    if (isShot(style)) {
      const t = kind === "but" ? j : g.balls.find((p) => p.id === Number(id));
      const share = kind === "raspe" ? 1 - short.back / dist(t) : 1;
      spot = { x: t.x + (kind === "but" && ms ? side : 0) + off[0] * !ms + normal() * 0.012, z: t.z + off[1] * !ms + normal() * 0.05 };
      spot = { x: share * spot.x, z: share * spot.z };
    } else {
      const goal = { x: j.x + off[0], z: j.z + off[1] },
        drop = reread(soilOf(g), g.origin, kit, style, goal, 1),
        roll = dist(goal) - dist(drop),
        share = 1 - (normal() * 0.12 * roll * (style === 4 ? 0.5 : 1)) / dist(drop);
      spot = { x: drop.x * share + normal() * 0.02, z: drop.z * share + normal() * 0.04 };
    }
    return { ...spot, style, line: slip(), error: sweetSpot(kit, style, dist(spot)) + slip() };
  }
  return { aim, random };
}
// A choice that is still possible: the boule may be gone.
const still = (g, choice) => {
  const [kind, id] = choice.split(":");
  if (isShot(styles[kind]) && !foe(g, 0)) return rightOf(g)[0];
  return id && !g.balls.some((p) => p.id === Number(id)) ? rightOf(g)[0] : choice;
};
// Out of 100 tries, how many succeed when the first boule is `choice`. `always`: the others too, otherwise the right one.
function rate(n, choice, ms, tries, always = false, side = 0) {
  const hand = player(ms, 878 - n);
  let won = 0;
  for (let i = 0; i < tries; i++) {
    const g = startCent("", n);
    for (let turn = 0; outcomeOf(g) === null; turn++)
      performCent(
        g,
        { action: "throw", aim: g.turn ? automatic(g, hand.random) : hand.aim(g, turn && !always ? rightOf(g)[0] : still(g, choice), undefined, side) },
        hand.random,
      );
    won += outcomeOf(g);
  }
  return Math.round((100 * won) / tries);
}
// Boules thrown with both gauges in the middle that reach the goal, following the right choices.
const steps = [0, -0.1, 0.1, -0.2, 0.2, -0.3, 0.3, -0.4, 0.4],
  spots = steps.flatMap((x) => steps.map((z) => [x, z - 0.05])).sort((a, b) => Math.hypot(...a) - Math.hypot(...b)),
  sides = [0, -0.02, 0.02, -0.035, 0.035].flatMap((x) => [0, -0.05, 0.05].map((z) => [x, z]));
function modelOf(n) {
  const hand = player(0, 1),
    mm = (v) => Math.round(v * 1000) / 1000;
  let budget = 4000;
  function search(g, done) {
    // The other side answers as usual. The mirror plays the same answer again.
    while (g.turn && outcomeOf(g) === null) {
      const { style, ...aim } = automatic(g, hand.random),
        boule = [style, ...["x", "z", "line", "error"].map((key) => mm(aim[key]))];
      done = [...done, boule];
      performCent(g, { action: "throw", aim: modelAim(boule) }, () => 0.5);
    }
    if (outcomeOf(g) !== null) return outcomeOf(g) ? done : null;
    const kinds = rightOf(g).filter((c) => !c.startsWith("raspe"));
    for (const choice of kinds.slice(0, g.cent.choices.length ? 1 : 2))
      for (const off of isShot(styles[choice.split(":")[0]]) ? sides : spots) {
        if (!budget--) return null;
        const h = structuredClone(g),
          { style, x, z } = hand.aim(g, choice, off),
          list = [...done, [style, mm(x), mm(z)]];
        performCent(h, { action: "throw", aim: modelAim(list.at(-1)) }, () => 0.5);
        if (!h.cent.choices.at(-1).good || outcomeOf(h) === false) continue;
        if (outcomeOf(h) || progress(h) > progress(g)) {
          const rest = search(h, list);
          if (rest) return rest;
        }
      }
    return null;
  }
  return search(startCent("", n), []);
}
// The last step of a search is judged by the goal. Before that, a boule must bring something.
const progress = (g) => {
  const j = jack(g);
  if (!j) return -99;
  const { goal } = challengeOf(g.cent.no),
    gaps = (t) => g.balls.filter((p) => p.k !== 3 && p.player === t).map((p) => dist(p, j)).sort((a, b) => a - b),
    [mine, theirs] = [gaps(0), gaps(1)],
    limit = goal.kind === "near" ? goal.cm / 100 : (theirs[0] ?? 9);
  // Points that count against us first, when that is the goal.
  if (goal.kind === "hold") return -10 * (theirs.filter((d) => d < (mine[0] ?? 99)).length) + mine.filter((d) => d < 0.6).length;
  return 10 * mine.filter((d) => d < limit).length - 5 * theirs.filter((d) => d < 0.6).length;
};
function measure({ n, ms, tries, model }) {
  const g = startCent("", n),
    foes = g.balls.filter((p) => p.player === 1).map((p) => p.id),
    choices = ["pointe", "porte", "roule", ...foes.flatMap((id) => ["tire:" + id, "raspe:" + id]), ...(foes.length ? ["but"] : [])],
    // Near a line, a player hits the jack on one side or in the middle. The best one counts.
    inward = -Math.sign(jack(g).x) * (Math.abs(jack(g).x) > 1),
    odds = Object.fromEntries(choices.map((c) => [c, Math.max(...(inward ? [0, 0.02, 0.035] : [0]).slice(0, c === "but" || inward && rightOf(g)[0] === "but" ? 3 : 1).map((s) => rate(n, c, ms, tries, false, s * inward)))]).filter(([, v]) => v).sort((a, b) => b[1] - a[1])),
    same = challengeOf(n).boules > 1 ? Object.fromEntries(["pointe", "porte", "roule"].map((c) => [c, rate(n, c, ms, tries, true)])) : null;
  return { n, right: rightOf(g), odds, same, ...(model && { model: modelOf(n) }) };
}
if (!isMainThread) parentPort.on("message", (job) => parentPort.postMessage(measure({ ...workerData, n: job })));
else {
  const plain = process.argv.slice(2).filter((a) => !a.startsWith("--")).map(Number),
    option = (name, usual) => Number(process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1] ?? usual),
    [from = 1, to = plain.length ? from : total] = plain,
    ms = option("ms", 35),
    all = (!plain.length || process.argv.includes("--ecrire")) && ms === 35,
    jobs = Array.from({ length: to - from + 1 }, (_, i) => from + i),
    found = {};
  await Promise.all(
    cpus().map(
      () =>
        new Promise((resolve, reject) => {
          const worker = new Worker(new URL(import.meta.url), { workerData: { ms, tries: option("essais", 300), model: ms === 35 } }),
            next = () => (jobs.length ? worker.postMessage(jobs.shift()) : worker.terminate().then(resolve));
          worker.on("message", (m) => {
            found[m.n] = m;
            next();
          });
          worker.on("error", reject);
          next();
        }),
    ),
  );
  for (const { n, right, odds, same, model } of Object.values(found))
    console.log(
      String(n).padStart(3),
      Object.entries(odds).slice(0, 6).map(([c, v]) => (right.includes(c) ? "*" : "") + c + " " + v).join("  "),
      same ? "// toujours pareil : " + Object.entries(same).map(([c, v]) => c + " " + v).join(" ") : "",
      ms === 35 && !model ? "// SANS MODÈLE" : "",
    );
  if (all)
    writeFileSync(
      new URL("../lib/cent-mesures.mjs", import.meta.url),
      "// Written by scripts/defis.mjs: do not edit by hand. Measure again after a change of physics or of lib/cent.mjs.\nexport const measures = {\n" +
        Object.entries({ ...measures, ...found }).filter(([n]) => challengeOf(n)).map(([n, { odds, model }]) => `  ${n}: ${JSON.stringify({ odds, model })},\n`).join("") +
        "};\n",
    );
}
