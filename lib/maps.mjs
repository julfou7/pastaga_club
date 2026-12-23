// The maps, in the order of the menu. The scenery of each one is in lib/court.js (`sites`).
export const maps = {
  port: { name: "Le Vieux-Port", note: "En plein soleil" },
  finale: { name: "La finale", note: "De nuit, tribunes pleines" },
};
export const mapOf = (id) => (Object.hasOwn(maps, id ?? "") ? id : "port");
