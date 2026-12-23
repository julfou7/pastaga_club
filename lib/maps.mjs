// The maps, in the order of the menu. The scenery of each one is in lib/court.js (`sites`).
// `surface` is the ground, for the sounds: see `grounds` in lib/sound.mjs.
export const maps = {
  port: { name: "Le Vieux-Port", note: "En plein soleil", surface: "gravier" },
  finale: { name: "La finale", note: "De nuit, tribunes pleines", surface: "stabilise" },
};
export const mapOf = (id) => (Object.hasOwn(maps, id ?? "") ? id : "port");
