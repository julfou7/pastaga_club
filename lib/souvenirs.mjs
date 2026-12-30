// Where and how something was won: the day, the terrain, the score, the best throw of the player. Kept on the device
// with the object, since nothing could find it again later. Only for show. Documented in docs/GAMEPLAY.md.
import { calls } from "./calls.mjs";
import { mapOf, maps } from "./maps.mjs";
import { dist, isShot } from "./physics.mjs";

// From the least to the most remarkable.
const great = ["bec", "contre", "palet", "biberon", "carambolage", "carreau"];
// Keeps the best throw of a player in their deeds, as the game goes: { call, far }. `far`: metres from the circle, of the
// boule shot at or of the one that stopped by the jack.
export function crown(deeds, call, { id, aim }, { end }) {
  const rank = great.indexOf(call);
  if (rank < 0) return;
  const spot = isShot(aim.style) ? aim : end.find((p) => p.id === id),
    far = spot && Math.round(10 * dist(spot)) / 10;
  if (!deeds.top || rank > great.indexOf(deeds.top.call) || (call === deeds.top.call && far > deeds.top.far)) deeds.top = { call, far };
}
// { at, map, score: [mine, theirs], call, far }, or { at, map, mode } for what is played alone.
export function souvenirOf(g, i, at = Date.now()) {
  const mode = g.tir ? "tir" : g.cent ? "cent" : g.defi ? "defi" : null,
    { top } = g.deeds?.[i] ?? {},
    base = { at, map: mapOf(g.map) };
  if (mode) return { ...base, mode };
  return { ...base, score: [g.score[i % 2], g.score[1 - (i % 2)]], ...(top && { call: top.call, far: top.far }) };
}
// What the device kept, whatever is in it.
export const souvenirsOf = (raw) =>
  Object.fromEntries(Object.entries(raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {}).filter(([, one]) => Number.isFinite(one?.at) && Object.hasOwn(maps, one.map)));
const modes = { tir: "Tir de précision", cent: "Les 100 défis", defi: "Défi du jour" };
const place = (map) => maps[map].name.replace(/^Le /, "");
// In one line: « Vieux-Port · 13-11 · Carreau à 9,2 m ». Null for what was won before souvenirs existed.
export function tellSouvenir(one) {
  if (!one) return null;
  const { map, mode, score, call, far } = one;
  return [
    mode ? modes[mode] : place(map),
    Array.isArray(score) && score.join("-"),
    Object.hasOwn(calls, call ?? "") && calls[call][0].replace(/\s?!$/, "") + (far > 0 ? ` à ${far.toLocaleString("fr-FR")} m` : ""),
  ].filter(Boolean).join(" · ");
}
