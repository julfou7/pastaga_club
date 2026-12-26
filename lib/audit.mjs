// Combien de fois Dédé dit chaque phrase, pour les rééquilibrer. Le jeu compte pendant la partie et envoie
// des totaux, jamais qui joue. Bilan : scripts/dede.mjs. Voir AGENTS.md.
import { cleanPlay } from "./meter.mjs";
import { alone, callable, recordings, roasts } from "./commentary-lines.mjs";

// Dite en entier, coupée en route, ou prévue et jamais commencée.
export const fates = ["said", "cut", "dropped"];
export const modes = ["local", "ligne", "tir", "defi", "cent"];
export const keptDays = 90;
export const mostPerDay = 1000; // envois gardés par jour : bien assez pour un pourcentage
const most = { lines: 500, count: 1000 };

// La situation de chaque phrase, tirée des textes : une phrase ajoutée est comptée sans rien changer ici.
const situations = new Map(
  Object.entries(recordings).flatMap(([key, takes]) => takes.map((_, i) => [`${key}-${i + 1}`, key])),
);
// Ces phrases disent un prénom : toutes comptent ensemble, pour ne pas envoyer celui d'un joueur.
const named = new Set(Object.keys(roasts));
const byName = /^(.+)-(bien|mal)-\d+$/;
export const nameless = (id) => {
  const mood = id.match(byName);
  if (mood && named.has(mood[1])) return `vanne-prenom-${mood[2]}`;
  if (id.startsWith("prenom-")) return `prenom-seul-${id.endsWith("-bien") ? "bien" : "mal"}`;
  return id.startsWith("appel-") ? `appel-prenom-${id.endsWith("-bien") ? "bien" : "mal"}` : id;
};
const shared = ["vanne-prenom-bien", "vanne-prenom-mal", "appel-prenom-bien", "appel-prenom-mal", "prenom-seul-bien", "prenom-seul-mal"];
// La situation d'une phrase comptée, ou null si le jeu ne la connaît pas.
export const situationOf = (id) =>
  situations.get(id) ?? (shared.includes(id) ? id : /^score-(cigales-|fadas-)?\d+-\d+(-fin)?$/.test(id) ? "marque" : null);
// Toutes les phrases que le bilan suit une par une, avec le nombre d'enregistrements derrière chacune.
export const followed = () => new Map([
  ...[...situations.keys()].map((id) => [id, 1]),
  ...["bien", "mal"].flatMap((mood) => [
    [`vanne-prenom-${mood}`, Object.values(roasts).reduce((n, one) => n + one[mood].length, 0)],
    [`appel-prenom-${mood}`, callable.length],
    [`prenom-seul-${mood}`, alone.length],
  ]),
]);

export function createTally() {
  let lines = {};
  return {
    note(id, fate) {
      const one = (lines[nameless(id)] ??= fates.map(() => 0));
      one[fates.indexOf(fate)]++;
    },
    // Rend les totaux et repart de zéro, ou null si Dédé n'a rien eu à dire.
    take() {
      const all = lines;
      lines = {};
      return Object.keys(all).length ? all : null;
    },
  };
}
export const modeOf = (g, local) => (g.tir ? "tir" : g.defi ? "defi" : g.cent ? "cent" : local ? "local" : "ligne");

const isCount = (n) => Number.isInteger(n) && n >= 0 && n <= most.count;
// Ce qu'un appareil envoie, sans ce que le jeu ne connaît pas, ou null.
export function clean(body) {
  if (!body || !modes.includes(body.mode) || typeof body.first !== "boolean") return null;
  if (!body.lines || typeof body.lines !== "object") return null;
  const all = Object.entries(body.lines);
  if (all.length > most.lines) return null;
  const lines = all.filter(([id, counts]) =>
    situationOf(id) && Array.isArray(counts) && counts.length === fates.length && counts.every(isCount));
  return lines.length ? { mode: body.mode, first: body.first, lines: Object.fromEntries(lines) } : null;
}

// Un envoi porte les phrases de Dédé, ce que le joueur a fait (`play`, lib/meter.mjs), ou les deux.
// `day` : le jour seulement, jamais l'heure, le salon, l'adresse ni de quoi reconnaître l'appareil.
export async function serveAudit(request, db, now = Date.now()) {
  const text = await request.text();
  let body = null,
    play = null;
  if (text.length <= 40000)
    try {
      const sent = JSON.parse(text);
      body = clean(sent);
      play = cleanPlay(sent?.play);
    } catch {}
  if (!body && !play) return new Response(null, { status: 400 });
  const day = Math.floor(now / 86400000);
  await db.batch([
    ...(body ? [
      db.prepare("DELETE FROM dede WHERE day < ?").bind(day - keptDays),
      db
        .prepare("INSERT INTO dede (day,mode,first,lines) SELECT ?1,?2,?3,?4 WHERE (SELECT COUNT(*) FROM dede WHERE day = ?1) < ?5")
        .bind(day, body.mode, body.first ? 1 : 0, JSON.stringify(body.lines), mostPerDay),
    ] : []),
    ...(play ? [
      db.prepare("DELETE FROM parties WHERE day < ?").bind(day - keptDays),
      db
        .prepare("INSERT INTO parties (day,data) SELECT ?1,?2 WHERE (SELECT COUNT(*) FROM parties WHERE day = ?1) < ?3")
        .bind(day, JSON.stringify(play), mostPerDay),
    ] : []),
  ]);
  return new Response(null, { status: 204 });
}
