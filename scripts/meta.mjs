// Ce que font les vrais joueurs, et ce qui en ressort pour régler le jeu. Voir lib/meter.mjs.
//   node scripts/meta.mjs --parties=fichier --dede=fichier --page=meta.html   les vraies parties (.github/workflows/meta.yml)
//   node scripts/meta.mjs --exemple=80 --page=meta.html                       80 parties simulées, pour voir la page
// Les fichiers sont des exports `wrangler d1 execute --json` des tables `parties` et `dede`. Écrit aussi un court résumé.
import { readFileSync, writeFileSync } from "node:fs";
import * as G from "../lib/game.mjs";
import { lines as texts } from "../lib/commentary.mjs";
import { createMeter, settingId } from "../lib/meter.mjs";
import { maps } from "../lib/maps.mjs";
import { clamp, dist, sweepOf, sweetSpot } from "../lib/physics.mjs";
import { findings, measure } from "./meta/calcul.mjs";
import { balance } from "./dede.mjs";

const option = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1];
const mapNames = Object.fromEntries(Object.entries(maps).map(([id, { name }]) => [id, name.replace("\u00a0", " ")]));
const read = (file) => (file ? JSON.parse(readFileSync(file, "utf8"))[0].results : []);

// Des parties entre des personnes inventées, qui visent comme un ordi et dosent avec une main plus ou moins sûre.
export function example(count, random = Math.random) {
  const pick = (list) => list[Math.floor(random() * list.length)],
    normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random()),
    rows = [];
  for (let n = 0; n < count; n++) {
    const local = random() < 0.4, size = pick([1, 2, 2, 3]), g = G.lobby(size, random() < 0.5 ? "hasard" : pick(Object.keys(maps)), G.usualGoal(size), pick(Object.keys(G.levels)));
    g.players = g.players.map((_, i) => ((local ? i === 0 : i < 2 || random() < 0.6) ? { name: "Joueur", kit: i >> 1, bot: false } : G.bot(i)));
    G.start(g);
    let time = 0;
    const seats = g.players.map((p) => !p.bot && { hand: 22 + 30 * random(), device: pick(["ordi", "tel", "tel", "tablette"]), sound: [+(random() < 0.85), +(random() < 0.9), +(random() < 0.95)] }),
      meters = g.players.map((p, me) => !p.bot && createMeter({ me, local, now: () => time })),
      note = () => meters.forEach((m) => m && m.note(g));
    note();
    const stop = random() < 0.15 ? 20 + 60 * random() : Infinity;
    for (let i = 0; i < Math.min(2000, stop) && g.phase !== "won"; i++) {
      time += 14000;
      if (g.phase === "end") G.begin(g);
      const person = seats[g.turn];
      if (person && !local && G.isAsked(g)) {
        for (const seat of G.votersOf(g)) if (G.mayVote(g, seat)) G.perform(g, { action: "call", shoot: pick([true, true, false, null]) }, seat);
        const shooter = G.caller(g, true);
        if (!g.call && seats[shooter] && random() < 0.3) G.perform(g, { action: "call", shoot: true }, shooter);
      } else if (person && g.phase === "play" && G.foe(g) && random() < 0.4) g.call = true;
      note();
      const aim = G.automatic(g, random), hand = seats[g.turn]?.hand;
      if (hand && g.phase === "play") {
        const slip = () => (2 * hand * normal()) / sweepOf(aim.style);
        aim.error = clamp(sweetSpot(g.players[g.turn].kit, aim.style, dist(aim)) + slip(), -1, 1);
        aim.line = clamp(slip(), -1, 1);
      }
      G.throwBall(g, aim, random);
      note();
    }
    seats.forEach((one, i) => {
      const play = one && meters[i].take({ version: "", device: one.device, sound: one.sound });
      if (play) rows.push({ day: 20800 + Math.floor((16 * n) / count), ...play, setting: n < count / 2 ? "00000000" : settingId });
    });
  }
  return rows;
}

const percent = (r) => (r.p === null ? "–" : `${Math.round(100 * r.p)} %`);
export function summary(rows) {
  const m = measure(rows), said = findings(m, mapNames);
  return [
    "# Ce que font les vrais joueurs", "",
    `${m.begun} parties commencées, ${m.done} finies, ${m.throws} boules de vrais joueurs, ${m.ends} mènes dont ${percent(m.nul)} de buts nuls.`, "",
    "## Ce qui ressort", "",
    ...(said.length ? said.map((one) => `- ${one}`) : ["Rien de sûr pour le moment. Il faut au moins 30 boules et 8 parties dans une case pour en parler."]),
  ].join("\n");
}
export function page(rows, dede, { demo = false } = {}) {
  const calcul = readFileSync(new URL("./meta/calcul.mjs", import.meta.url), "utf8").replace(/^export /gm, ""),
    view = readFileSync(new URL("./meta/page.html", import.meta.url), "utf8"),
    talk = Object.fromEntries(["", "local", "ligne"].map((mode) => {
      const { games, total, lines, situations } = balance(dede.filter((row) => (mode ? row.mode === mode : ["local", "ligne"].includes(row.mode)))),
        known = lines.filter((one) => one.situation !== "marque"), begun = (one) => one.said + one.cut;
      return [mode, {
        games, total,
        fates: ["said", "cut", "dropped"].map((fate) => lines.reduce((n, one) => n + one[fate], 0)),
        top: known.filter(begun).slice(0, 20).map((one) => [texts[one.id] ?? `Phrases avec un prénom (${one.id})`, begun(one), one.games]),
        lost: known.filter((one) => begun(one) + one.dropped >= Math.max(5, games / 50) && one.said < (begun(one) + one.dropped) / 2)
          .sort((a, b) => b.cut + b.dropped - a.cut - a.dropped).slice(0, 15).map((one) => [texts[one.id] ?? one.id, begun(one) + one.dropped, one.said]),
        never: known.filter((one) => !begun(one)).map((one) => texts[one.id] ?? one.id),
        situations: situations.filter(begun).slice(0, 15).map((s) => [s.situation, s.takes, s.perGame, s.back]),
      }];
    })),
    // Dans un script, « < » pourrait fermer la balise.
    data = JSON.stringify({ rows, talk, mapNames, demo, made: Date.now() }).replaceAll("<", "\\u003c");
  return view.replace("/*CALCUL*/", () => calcul).replace("/*DONNEES*/null", () => data);
}

if (process.argv[1]?.endsWith("meta.mjs")) {
  const demo = Number(option("exemple") ?? 0),
    rows = demo ? example(demo) : read(option("parties")).map(({ day, data }) => ({ day, ...JSON.parse(data) })),
    dede = read(option("dede")).map((row) => ({ ...row, lines: JSON.parse(row.lines) }));
  if (option("page")) writeFileSync(option("page"), page(rows, dede, { demo: !!demo }));
  console.log(summary(rows));
}
