// What the player chose in « Mon joueur » beside the character: the boules and what is engraved on them, the ring, the jack,
// the shirt, the bag and the gestures. Kept on the device, one key each (« pc-rond »), and with the nickname or the account
// (`players.affaires`), so that a device that lost everything finds it again. What is won is checked when it is worn
// (`wornIn`, lib/skins.mjs), never here.
import { lettersOf, places } from "./atelier.mjs";
import { manyOf, pointers, wordOf } from "./gesture-profiles.mjs";
import { skins } from "./skins.mjs";

const worn = ["boules", "rond", "but", "maillot", "sac"];
export const choices = [...worn, "atelier", "geste", "pointage"];

function engravedIn(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const out = {};
  for (const slot in places) if (typeof raw[slot] === "string" && Object.hasOwn(places[slot], raw[slot])) out[slot] = raw[slot];
  for (const field of ["initiales", "surnom"]) if (lettersOf(raw[field])) out[field] = lettersOf(raw[field]);
  return Object.keys(out).length ? out : null;
}
// Only what the game knows, out of what a device or the account says: empty for who plays with the usual things, null for
// what is no list of choices.
export function affairesOf(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const out = {};
  for (const slot of worn) if (typeof raw[slot] === "string" && Object.hasOwn(skins, raw[slot]) && skins[raw[slot]].slot === slot) out[slot] = raw[slot];
  const atelier = engravedIn(raw.atelier),
    geste = typeof raw.geste === "string" ? wordOf(manyOf(raw.geste)) : "";
  if (atelier) out.atelier = atelier;
  if (geste) out.geste = geste;
  if (typeof raw.pointage === "string" && raw.pointage && Object.hasOwn(pointers, raw.pointage)) out.pointage = raw.pointage;
  return out;
}
