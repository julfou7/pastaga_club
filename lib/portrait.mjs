// The last picture of the player's own character, from head to toe, kept on the device: « Mon joueur » (app/Player.jsx) shows
// it at once, the time for the one in 3D to get ready. Taken by lib/mirror.js, as the first picture it draws when it opens.
const place = "pc-portrait";

// What it shows: another look, boule or ring, and it is no longer them.
export const keyOf = (look, called, { set, ring }) => JSON.stringify([look, look.nomdos === "prenom" ? called : "", set, ring]);
export function portraitOf(key, store = globalThis.localStorage) {
  try {
    const kept = JSON.parse(store.getItem(place));
    return kept?.key === key && /^data:image\/jpeg;base64,/.test(kept.src) ? kept.src : null;
  } catch {
    return null;
  }
}
export function keepPortrait(key, src, store = globalThis.localStorage) {
  try {
    store.setItem(place, JSON.stringify({ key, src }));
  } catch {
    // No room: nothing else may be lost for it.
  }
}
