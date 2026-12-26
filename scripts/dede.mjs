// Le bilan des phrases de Dédé : lesquelles sortent trop, lesquelles jamais. Voir lib/audit.mjs.
//   node scripts/dede.mjs                      fait jouer 120 parties sans son et compte (environ une minute)
//   node scripts/dede.mjs --joueurs=48         plus d'appareils, 10 parties chacun : pour juger les phrases rares
//   node scripts/dede.mjs --lignes=fichier     lit un export de la table `dede`, les vraies parties (.github/workflows/dede.yml)
//   … --json=fichier                           écrit aussi tous les chiffres
// Les parties simulées passent par le vrai commentateur et le vrai lecteur de sons, avec une horloge qui avance toute
// seule et la durée de chaque MP3 : les phrases coupées ou abandonnées sont celles du jeu.
import { readFileSync, statSync, writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import { createTally, fates, followed, situationOf } from "../lib/audit.mjs";
import { createCommentator, lines as texts } from "../lib/commentary.mjs";
import { tracing } from "../lib/circle.mjs";
import * as G from "../lib/game.mjs";
import { onLine, audioOn, cancelPendingLine, quiet, speak } from "../lib/sound.mjs";

const perPlayer = 10, // parties à la suite sur un appareil, qui retient les phrases entendues
  bitrate = 64000, // celui de tous les fichiers de public/sons/voix
  option = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1];
// D'abord les parties les plus courantes. Les gens jouent aux places données, les ordis aux autres.
const tables = [
  { mode: "local", size: 1, people: [0] },
  { mode: "local", size: 2, people: [0] },
  { mode: "local", size: 3, people: [0] },
  { mode: "ligne", size: 1, people: [0, 1] },
  { mode: "ligne", size: 2, people: [0, 1, 2, 3] },
  { mode: "ligne", size: 2, people: [0, 2] },
];
const maps = ["port", "candou", "finale", "masters", "ciotat", "vague"];

function dice(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Un haut-parleur sans son, dont l'horloge avance quand on le lui dit.
function speaker() {
  let now = 0;
  const playing = new Set(),
    param = () => ({ setTargetAtTime() {}, cancelScheduledValues() {} }),
    node = () => ({ connect: (to) => to, gain: param(), playbackRate: {}, threshold: {}, knee: {}, ratio: {}, attack: {}, release: {} });
  function source() {
    const one = {
      ...node(),
      start(at, from) {
        one.end = at + (one.buffer.duration - from) / one.playbackRate.value;
        playing.add(one);
      },
      stop: (at = now) => (one.end = Math.min(one.end, at)),
    };
    return one;
  }
  class Context {
    state = "running";
    sampleRate = 100;
    get currentTime() {
      return now;
    }
    createGain = node;
    createConvolver = node;
    createDynamicsCompressor = node;
    createBufferSource = source;
    createBuffer = () => ({ getChannelData: () => [] });
    decodeAudioData = async (duration) => ({ duration, sampleRate: 1000 });
  }
  globalThis.window = { AudioContext: Context };
  globalThis.document = { hidden: false, addEventListener() {} };
  globalThis.fetch = async (address) => {
    const file = new URL(`../public${address}`, import.meta.url);
    return { ok: true, arrayBuffer: () => (statSync(file).size * 8) / bitrate };
  };
  return (seconds) => {
    now += seconds;
    for (const one of [...playing].sort((a, b) => a.end - b.end))
      if (one.end <= now) {
        playing.delete(one);
        one.onended();
      }
  };
}

// Dix parties de suite sur un appareil. Rend un total par partie.
async function evening(seed, wait) {
  const random = dice(seed * 7919),
    pick = (list) => list[Math.floor(random() * list.length)],
    { mode, size, people } = tables[seed % tables.length],
    local = mode === "local",
    level = pick(Object.keys(G.levels)),
    names = ["Camille", "Sam", "Théo", "Zoé"].sort(() => random() - 0.5), // deux connus de Dédé, deux inconnus
    hand = 0.05 + 0.2 * random(), // de quoi rater plus ou moins qu'un ordi
    games = [];
  let heard = [], past = [];
  Math.random = random;
  const g = G.lobby(size, pick(maps), random() < 0.5 ? 7 : 13, level);
  g.players = g.players.map((_, i) =>
    people.includes(i) ? { name: names[people.indexOf(i)], kit: Math.floor(random() * 3), bot: false } : G.bot(i));
  for (let n = 0; n < perPlayer; n++) {
    G.start(g);
    const tally = createTally(),
      say = createCommentator(local ? { heard, past, me: 0 } : { me: people[0] });
    onLine(tally.note);
    for (let i = 0; i < 2000 && g.phase !== "won"; i++) {
      if (g.phase === "end") {
        wait(5 + 4 * random());
        G.begin(g);
      }
      if (tracing(g)) G.perform(g, { action: "circle", spot: G.automaticCircle(random) }, g.turn);
      const person = !g.players[g.turn].bot;
      // Un joueur regarde, vise, puis dose. L'appareil qui dose fait taire ce qui n'a pas commencé.
      if (person) {
        const voters = !local && G.isAsked(g) ? G.votersOf(g) : [],
          // Un appareil n'entend que le vote de son équipe, et tous les tirs forcés.
          hear = () => (g.turn % 2 === people[0] % 2 || G.forcerOf(g) >= 0) && say.vote(g),
          answer = async (i, shoot) => {
            wait(1 + 3 * random());
            G.perform(g, { action: "call", shoot }, i);
            const ids = hear();
            if (ids) await speak([{ ids, at: 0.2, patience: 2 }], true);
          };
        for (const i of voters) if (G.mayVote(g, i)) await answer(i, random() < 0.15 ? null : random() < 0.5);
        const shooter = G.caller(g, true);
        if (voters.includes(shooter) && !g.call && random() < 0.3) await answer(shooter, true);
        if (!voters.length && g.phase === "play" && G.foe(g) && random() < 0.4) g.call = true;
        wait(4 + 8 * random());
        if (!local && g.turn !== people[0]) wait(3);
        else {
          cancelPendingLine();
          wait(3);
        }
      } else wait(G.pauseOf(g) / 1000);
      const aim = G.automatic(g, random);
      if (person) aim.error += (random() + random() - 1) * hand;
      G.throwBall(g, aim, random);
      const cues = say.live(g);
      await speak(cues);
      heard = [...heard.filter((id) => !cues.some(({ ids }) => ids.includes(id))), ...new Set(cues.flatMap(({ ids }) => ids))].slice(-400);
      wait(G.durationFor(g) / 1000);
    }
    past = [...past, G.memoryOf(g)].slice(-10);
    wait(15);
    quiet();
    games.push({ mode, first: 1, lines: tally.take() ?? {} });
  }
  return games;
}

const sum = (list) => list.reduce((a, b) => a + b, 0);
// `rows` : ce que contient la table `dede`, ou ce que rend une simulation.
export function balance(rows) {
  const known = new Map([...followed(), ...Object.keys(texts).filter((id) => id.startsWith("score-")).map((id) => [id, 1])]),
    lines = new Map([...known].map(([id, takes]) => [id, { id, situation: situationOf(id), takes, said: 0, cut: 0, dropped: 0, games: 0 }]));
  for (const row of rows)
    for (const [id, counts] of Object.entries(row.lines)) {
      if (!lines.has(id)) continue; // retirée du jeu depuis
      const one = lines.get(id);
      fates.forEach((fate, i) => (one[fate] += counts[i]));
      if (counts[0] + counts[1]) one.games++;
    }
  const all = [...lines.values()],
    games = rows.filter((row) => row.first).length,
    begun = (one) => one.said + one.cut,
    total = sum(all.map(begun)),
    situations = new Map();
  for (const one of all) {
    const s = situations.get(one.situation) ?? { situation: one.situation, takes: 0, said: 0, cut: 0, dropped: 0 };
    s.takes += one.takes;
    for (const fate of fates) s[fate] += one[fate];
    situations.set(one.situation, s);
  }
  for (const one of all) {
    one.share = begun(one) / total || 0;
    one.within = begun(one) / begun(situations.get(one.situation)) || 0;
  }
  return {
    games, total,
    lines: all.sort((a, b) => begun(b) - begun(a)),
    situations: [...situations.values()]
      // Le nombre de parties avant de réentendre le même enregistrement.
      .map((s) => ({ ...s, share: begun(s) / total || 0, perGame: begun(s) / games || 0, back: (s.takes * games) / begun(s) }))
      .sort((a, b) => begun(b) - begun(a)),
  };
}

const percent = (n, digits = 1) => `${(100 * n).toFixed(digits).replace(".", ",")} %`,
  number = (n) => n.toFixed(n < 10 ? 1 : 0).replace(".", ",");
function print({ games, total, lines, situations }) {
  const row = (...cells) => `| ${cells.join(" | ")} |`,
    head = (...cells) => [row(...cells), row(...cells.map(() => "---"))],
    begun = (one) => one.said + one.cut,
    planned = (one) => begun(one) + one.dropped,
    alone = lines.filter((one) => one.situation !== "marque"),
    [said, cut, dropped] = fates.map((fate) => sum(lines.map((one) => one[fate])));
  return [
    "# Les phrases de Dédé", "",
    `${games} parties, ${total} phrases entendues, soit ${number(total / games)} par partie.`,
    `Sur ${said + cut + dropped} phrases prévues : ${percent(said / (said + cut + dropped))} dites en entier, ${percent(cut / (said + cut + dropped))} coupées, ${percent(dropped / (said + cut + dropped))} jamais commencées.`, "",
    "## Par situation", "",
    ...head("Situation", "Enregistrements", "Par partie", "% des phrases", "Le même revient toutes les", "Coupées", "Jamais commencées"),
    ...situations.filter(planned).map((s) => row(s.situation, s.takes, number(s.perGame), percent(s.share), begun(s) ? `${number(s.back)} parties` : "", percent(s.cut / planned(s), 0), percent(s.dropped / planned(s), 0))),
    "", "## Les 40 phrases qui sortent le plus", "",
    ...head("Phrase", "Fois", "% du total", "% de sa situation", "Parties où elle sort"),
    ...alone.slice(0, 40).map((one) => row(`${one.id} : ${texts[one.id] ?? "(prénoms)"}`, begun(one), percent(one.share, 2), percent(one.within, 0), percent(one.games / games, 0))),
    "", "## Prévues, mais surtout coupées ou jamais commencées", "",
    ...head("Phrase", "Prévue", "Dite en entier", "Coupée", "Jamais commencée"),
    ...alone.filter((one) => planned(one) >= games / 50 && one.said < planned(one) / 2)
      .sort((a, b) => planned(b) - planned(a)).slice(0, 40)
      .map((one) => row(`${one.id} : ${texts[one.id] ?? "(prénoms)"}`, planned(one), percent(one.said / planned(one), 0), percent(one.cut / planned(one), 0), percent(one.dropped / planned(one), 0))),
    "", "## Jamais entendues", "",
    ...alone.filter((one) => !begun(one)).map((one) => `- ${one.id} : ${texts[one.id] ?? "(prénoms)"}${one.dropped ? ` (prévue ${one.dropped} fois)` : ""}`),
  ].join("\n");
}

async function simulate(players) {
  const threads = Math.min(cpus().length, players);
  const parts = await Promise.all(Array.from({ length: threads }, (_, i) =>
    new Promise((done, fail) => {
      const seeds = Array.from({ length: players }, (_, n) => n).filter((n) => n % threads === i);
      new Worker(new URL(import.meta.url), { workerData: seeds }).on("message", done).on("error", fail);
    })));
  return parts.flat();
}

if (!isMainThread) {
  const wait = speaker(),
    rows = [];
  audioOn(true);
  for (const seed of workerData) rows.push(...(await evening(seed, wait)));
  parentPort.postMessage(rows);
} else if (process.argv[1]?.endsWith("dede.mjs")) {
  const file = option("lignes"),
    rows = file
      ? JSON.parse(readFileSync(file, "utf8"))[0].results.map((row) => ({ ...row, lines: JSON.parse(row.lines) }))
      : await simulate(Number(option("joueurs") ?? 12));
  const report = balance(rows);
  if (option("json")) writeFileSync(option("json"), JSON.stringify({ ...report, rows }));
  console.log(rows.length ? print(report) : "Aucune partie comptée pour le moment.");
}
