// Ce que font les vrais joueurs, pour régler le jeu sur des faits : lancers choisis, distances, réussite, terrains,
// buts nuls. Le jeu le note pendant la partie et l'envoie avec les phrases de Dédé (lib/audit.mjs), jamais qui joue.
// Ni les coups des ordis, ni une partie avec un enfant. Bilan : scripts/meta.mjs. Voir AGENTS.md.
import { cleanRender } from "./render-meter.mjs";
import { isHalted } from "./halt.mjs";
import { calls, limits } from "./calls.mjs";
import { forcerOf, goalOf, isAsked, jack, levelOf, points, votesOf, wasForced } from "./game.mjs";
import { faults } from "./jack.mjs";
import { mapOf, maps } from "./maps.mjs";
import { dist, gap, isShot, sweepOf, sweetSpot, tuning } from "./physics.mjs";
import { isLaidOut } from "./solo.mjs";
import { signed } from "./verdict.mjs";

export const devices = ["ordi", "tel", "tablette"];
export const callIds = ["", ...Object.keys(calls)];
export const jackFates = ["bon", ...Object.keys(faults)];
export const targets = ["point", "boule", "but", "autre"];
export const nulCauses = ["", "sorti", "court", "long"];
const rim = 0.25; // les distances se comptent du bord du rond

// Change dès qu'une valeur de difficulté ou de sol change, et seulement alors : sépare l'avant et l'après d'un réglage.
export const settingId = (() => {
  let h = 0x811c9dc5;
  for (const c of JSON.stringify([tuning, Object.values(maps).map((m) => m.ground ?? null)]))
    h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0;
  return h.toString(16).padStart(8, "0");
})();

// Une boule, en nombres entiers dans cet ordre. `force` et `ligne` : l'avance ou le retard de la main, en millisecondes.
// `avant` et `apres` : les points de son équipe au sol, négatifs quand c'est l'autre qui les tient.
// `vote` : 0 sans vote, sinon 1 + tirer + 4 × pointer + 16 × « Je sais pas ».
export const throwKeys = ["style", "role", "cible", "dm", "force", "ligne", "touche", "nom", "cm", "avant", "apres", "vote", "forcee"];
// Une mène. `nul` : 0 non, 1 but nul sans point, 2 but nul avec points. `style` : le lancer qui l'a finie, -1 pour un ordi.
export const endKeys = ["dm", "points", "nul", "cause", "style"];
const limitsOf = {
  style: [0, 4], role: [0, 2], cible: [0, 3], dm: [0, 200], force: [-3000, 3000], ligne: [-3000, 3000], touche: [0, 1],
  nom: [0, callIds.length - 1], cm: [-1, 2000], avant: [-12, 12], apres: [-12, 12], vote: [0, 64], forcee: [0, 1],
};
const endLimits = { dm: [-1, 200], points: [0, 12], nul: [0, 2], cause: [0, 3], style: [-1, 4] };

// Une partie que l'on mesure : contre des ordis ou en ligne, sans enfant ni épreuve en solo.
export const isMeasured = (g) => !g.kid && !g.helped && !g.tir && !isLaidOut(g) && !g.players.some((p) => p?.kid);

const whole = (n) => Math.round(n) || 0; // jamais -0
function throwOf(g, votes) {
  const { last } = g,
    { before, aim, actor, id, k } = last,
    team = actor % 2,
    shot = isShot(aim.style),
    was = before.find((p) => p.k === 3),
    now = jack(g),
    at = (p) => g.balls.find((b) => b.id === p.id),
    driven = (p) => !at(p) || dist(p, at(p)) > limits.driven,
    raspe = before.find((p) => p.id === last.raspe),
    aimed = raspe ?? (shot && before.filter((p) => dist(p, aim) < limits.aimed).sort((a, b) => dist(a, aim) - dist(b, aim))[0]),
    target = !shot ? 0 : !aimed ? 3 : aimed.k === 3 ? 2 : aimed.player % 2 !== team ? 1 : 3,
    thrown = g.balls.find((p) => p.id === id),
    // L'aiguille va d'un bout à l'autre, de -1 à 1, en `sweep` millisecondes.
    late = (n) => whole((n * sweepOf(aim.style)) / 2),
    said = Object.values(votes ?? {}),
    count = (what) => Math.min(3, said.filter((one) => one === what).length);
  return [
    // 3, un tir au fer qui tombe bien avant sa boule : la raspaille d'avant le 29 décembre 2026 avait ce numéro aussi.
    raspe ? 3 : aim.style, k, target,
    whole(10 * Math.max(0, dist(shot ? (aimed || aim) : was) - rim)),
    late(aim.error - sweetSpot(k, aim.style, dist(aim))), late(aim.line ?? 0),
    +(shot && (target === 2 ? driven(aimed) : before.some((p) => p.k !== 3 && p.player % 2 !== team && driven(p)))),
    Math.max(0, callIds.indexOf(last.feat ?? last.call ?? "")),
    !shot && thrown && now ? whole(100 * gap(thrown, now)) : -1,
    signed(points({ balls: before }), team),
    signed(g.result?.reason === "But nul" ? g.result : points(g), team),
    votes ? 1 + count(true) + 4 * count(false) + 16 * count(null) : 0,
    +wasForced(g),
  ];
}
function endOf(g, dm) {
  const { result, last } = g,
    nul = result.reason === "But nul",
    j = jack(g),
    person = last && last.k !== 3 && !last.standIn && !g.players[last.actor]?.bot;
  return [dm, result.n, nul ? (result.n ? 2 : 1) : 0, !nul ? 0 : !j ? 1 : dist(j) - rim < 3 ? 2 : 3, person ? last.aim.style : -1];
}

// Suit une partie sur un appareil. `me` : la place du joueur en ligne ; hors ligne, toutes les personnes jouent ici.
// En ligne, chaque appareil ne compte que ses propres boules, et un seul compte la partie et ses mènes.
export function createMeter({ me, local, now = Date.now }) {
  let g, seen, round, began, first, opened, over, votes, rested, late, jacks, ends, throws;
  const clear = () => ((late = 0), (jacks = jackFates.map(() => 0)), (ends = []), (throws = []));
  const mine = (i) => (local ? !g.players[i].bot : i === me);
  const leads = () => local || g.players.findIndex((p) => p && !p.bot) === me;
  clear();
  return {
    // À appeler à chaque nouvel état de la partie. Ne compte rien deux fois.
    note(next) {
      if (!isMeasured(next)) return;
      const starts = !g;
      g = next;
      if (starts) {
        // Une page rechargée en cours de route : ce qui est déjà joué est déjà compté.
        first = g.round === 1 && !g.last;
        began = first ? now() : null;
        seen = g.last?.id;
        round = g.result ? g.round : 0;
        over = g.phase === "won";
      }
      // La durée d'une partie ne compte pas ses pauses.
      if (isHalted(g)) rested ??= now();
      else if (rested) {
        if (began) began += now() - rested;
        rested = null;
      }
      const { last } = g;
      if (last && last.id !== seen) {
        seen = last.id;
        if (last.k === 3 && !last.fault) opened = { round: g.round, dm: whole(10 * (dist(jack(g)) - rim)) };
        if (mine(last.actor)) {
          if (last.standIn) late += last.standIn === "time";
          else if (last.k === 3) jacks[jackFates.indexOf(last.fault ?? "bon")]++;
          else throws.push(throwOf(g, votes?.seq === last.id - 1 ? votes.by : null));
        }
      }
      // Les réponses pour la prochaine boule, une fois la dernière comptée : le salon ne les donne plus après le lancer.
      if (!local && g.phase === "play") {
        const by = votesOf(g);
        if (isAsked(g) || Object.keys(by).length || forcerOf(g) >= 0) votes = { seq: g.seq, by };
      }
      if (g.result && (g.phase === "end" || g.phase === "won") && round !== g.round) {
        round = g.round;
        if (leads()) ends.push(endOf(g, opened?.round === g.round ? opened.dm : -1));
      }
    },
    // Rend ce qui s'est passé depuis la dernière fois, ou null. `about` : ce que la partie ne sait pas de l'appareil.
    take(about) {
      if (!g) return null;
      const ended = g.phase === "won" && !over;
      if (!first && !ended && !late && !throws.length && !ends.length && !jacks.some(Boolean)) return null;
      const people = g.players.filter((p) => p && !p.bot),
        side = local ? new Set(g.players.flatMap((p, i) => (p && !p.bot ? [i % 2] : []))) : new Set([me % 2]),
        play = {
          ...about, setting: settingId,
          mode: local ? "local" : "ligne", map: mapOf(g.map), drawn: +!!g.anywhere, size: g.size, goal: goalOf(g.goal), short: 1, // 0 before 2027-01-01, when a boule had 60 s
         
          level: !g.cup && g.players.some((p) => p?.bot && !p.standIn) ? levelOf(g.level) : null,
          people: people.length, lead: +leads(), first: +first,
          end: ended
            ? { score: [g.score[g.lead], g.score[1 - g.lead]], won: side.size === 1 ? +side.has(g.lead) : null, min: began ? whole((now() - began) / 60000) : null }
            : null,
          late, jacks, ends, throws,
        };
      first = false;
      over ||= ended;
      clear();
      return play;
    },
  };
}

const int = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
const rows = (list, most, limits) =>
  Array.isArray(list) && list.length <= most &&
  list.every((row) => Array.isArray(row) && row.length === Object.keys(limits).length && Object.values(limits).every(([lo, hi], i) => int(row[i], lo, hi)));
// Ce qu'un appareil envoie, réduit à ce que le jeu connaît, ou null.
export function cleanPlay(p) {
  if (!p || typeof p !== "object") return null;
  const { version, setting, device, sound, mode, map, drawn, size, goal, short, level, people, lead, first, end, late, jacks, ends, throws } = p,
    bit = (n) => int(n, 0, 1);
  if (!/^[0-9a-f]{0,12}$/.test(version) || !/^[0-9a-f]{8}$/.test(setting) || !devices.includes(device)) return null;
  if (!Array.isArray(sound) || sound.length !== 3 || !sound.every(bit)) return null;
  if (!["local", "ligne"].includes(mode) || !Object.hasOwn(maps, map) || ![drawn, short, lead, first].every(bit)) return null;
  if (!int(size, 1, 3) || ![7, 13].includes(goal) || !(level === null || (typeof level === "string" && levelOf(level) === level)) || !int(people, 1, 6)) return null;
  if (end !== null && !(end && Array.isArray(end.score) && end.score.length === 2 && end.score.every((n) => int(n, 0, 13)) &&
    (end.won === null || bit(end.won)) && (end.min === null || int(end.min, 0, 1000)))) return null;
  if (!int(late, 0, 200) || !Array.isArray(jacks) || jacks.length !== jackFates.length || !jacks.every((n) => int(n, 0, 200))) return null;
  if (!rows(ends, 60, endLimits) || !rows(throws, 400, limitsOf)) return null;
  const render = p.render === undefined ? undefined : p.render && cleanRender(p.render);
  if (p.render !== undefined && !render) return null;
  return {
    ...(render && { render }),
    version, setting, device, sound, mode, map, drawn, size, goal, short, level, people, lead, first,
    end: end && { score: end.score, won: end.won, min: end.min }, late, jacks, ends, throws,
  };
}

// Le joueur peut refuser, dans « Mon profil ». Rien ne part alors, phrases de Dédé comprises.
const key = "pc-mesures";
export function mayMeasure() {
  try {
    return localStorage.getItem(key) !== "false";
  } catch {
    return true;
  }
}
export function allowMeasure(yes) {
  try {
    localStorage.setItem(key, String(yes));
  } catch {}
}
export function deviceOf(win) {
  if (!win.matchMedia("(pointer: coarse)").matches) return "ordi";
  return Math.min(win.innerWidth, win.innerHeight) < 600 ? "tel" : "tablette";
}
