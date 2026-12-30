// The three contracts of the bar: small things to do in a normal game. One done brings a little experience and counts for
// what the contracts earn (`contrats` in lib/skins.mjs), then another takes its place. They are read in the finished game,
// so nothing has to be sent or checked while it goes on. None asks to lose, to miss or to leave, and a lost game counts
// too. Only for show. Documented in docs/GAMEPLAY.md.
import { mapOf } from "./maps.mjs";

export const gain = 5; // experience for each one
export const seats = 3;
const calls = (one, ...names) => names.reduce((n, name) => n + (one.deeds.calls?.[name] ?? 0), 0),
  at = (...places) => (one) => places.includes(one.map);
// `one`: what `playedIn` says of the finished game. The first ones are the easiest: they open the slate of a new player.
export const contracts = {
  fini: { text: "Finis une partie en 13 points", done: (one) => one.goal === 13 },
  mene: { text: "Gagne une mène de 3 points", done: (one) => one.best >= 3 },
  tirs: { text: "Réussis 3 tirs dans la partie", done: (one) => one.deeds.hits >= 3 },
  premiere: { text: "Gagne la première mène", done: (one) => one.menes[0] === true },
  suite: { text: "Gagne 2 mènes de suite", done: (one) => one.row >= 2 },
  bec: { text: "Fais un bec ou un contre", done: (one) => calls(one, "bec", "contre") > 0 },
  palet: { text: "Réussis un palet ou un carreau", done: (one) => calls(one, "palet", "carreau") > 0 },
  gagne: { text: "Gagne une partie", done: (one) => one.won },
  precis: { text: "Pointe à moins de 60 cm du but en moyenne", done: ({ deeds }) => deeds.points >= 5 && deeds.gap / deeds.points < 600 },
  propre: { text: "Finis une partie sans boule nulle ni nari", done: (one) => one.deeds.boules >= 6 && !calls(one, "nari", "dehors") },
  port: { text: "Finis une partie au Vieux-Port", done: at("port", "nuit") },
  candou: { text: "Finis une partie au parc du Candou", done: at("candou") },
  ciotat: { text: "Finis une partie à La Ciotat", done: at("finale") },
  vague: { text: "Finis une partie au terrain vague", done: at("vague") },
  masters: { text: "Finis une partie au Pastaga Masters", done: at("masters") },
  club: { text: "Bats des ordis Club ou National", done: (one) => one.won && one.machines },
  serie: { text: "Gagne 3 mènes de suite", done: (one) => one.row >= 3 },
  amis: { text: "Finis une partie en ligne avec quelqu’un", done: (one) => one.together },
};
const ids = Object.keys(contracts);
const isContract = (id) => typeof id === "string" && Object.hasOwn(contracts, id);

// A normal game only: neither training, nor what is played alone, nor a game where a child plays.
export const isCounted = (g, i) =>
  g.phase === "won" && !g.drill && !g.tir && !g.cent && !g.defi && !g.kid && !g.helped && !g.players.some((p) => p?.kid) && !!g.deeds?.[i]?.boules;
// `local`: a game on this device only.
export function playedIn(g, i, local) {
  const side = i % 2,
    menes = g.history.filter((one) => one.n > 0).map((one) => one.team === side),
    across = g.players.filter((p, k) => p && k % 2 !== side);
  let row = 0,
    run = 0;
  for (const won of menes) row = Math.max(row, (run = won ? run + 1 : 0));
  return {
    deeds: { hits: 0, points: 0, gap: 0, ...g.deeds[i] },
    won: g.lead === side,
    goal: g.goal ?? 13,
    map: mapOf(g.map),
    menes,
    row,
    best: Math.max(0, ...g.history.filter((one) => one.team === side).map((one) => one.n)),
    machines: ["club", "national"].includes(g.level) && across.every((p) => p.bot && !p.standIn),
    together: !local && g.deeds.filter((d) => d?.boules).length > 1,
  };
}

// The slate: `open`, three ids; `done`, how many so far; `past`, the latest ones, that do not come back at once; `spare`,
// true while one can be changed for another; `at`, where the next one is looked for in the list.
export function slateOf(raw) {
  const { open, done, past, spare, at } = raw && typeof raw === "object" ? raw : {},
    list = (Array.isArray(open) ? [...new Set(open.filter(isContract))] : []).slice(0, seats);
  return fill({
    open: list,
    done: Number.isInteger(done) && done > 0 ? Math.min(done, 1e6) : 0,
    past: Array.isArray(past) ? past.filter(isContract).slice(-6) : [],
    spare: spare !== false,
    at: Number.isInteger(at) && at > 0 ? at % ids.length : 0,
  });
}
// The next ones follow the order of the list: nothing is drawn, and a new player starts easy.
function fill(slate) {
  const open = [...slate.open];
  let { at } = slate;
  for (; open.length < seats; at = (at + 1) % ids.length) if (!open.includes(ids[at]) && !slate.past.includes(ids[at])) open.push(ids[at]);
  return { ...slate, open, at };
}
const without = (slate, gone) => ({ ...slate, open: slate.open.filter((id) => !gone.includes(id)), past: [...slate.past, ...gone].slice(-6) });
// After a finished game: the new slate, and the ids of what was done.
export function settle(slate, g, i, local) {
  if (!isCounted(g, i)) return { slate, met: [] };
  const one = playedIn(g, i, local),
    met = slate.open.filter((id) => contracts[id].done(one));
  return { slate: { ...fill({ ...without(slate, met), done: slate.done + met.length }), spare: true }, met };
}
// Changing one: once, then again after a finished game.
export const swap = (slate, id) => (slate.spare && slate.open.includes(id) ? { ...fill(without(slate, [id])), spare: false } : slate);
