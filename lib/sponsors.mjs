// Clothing adapter for docs/MARQUES.md. Use the same goals as other wardrobe items.
export const placements = { poitrail: "Poitrine", dossard: "Dos", manches: "Manches" };
const rows = [
  ["tchatche", "TCHATCHE PIZZA", "Pizzeria de Carmaux", "#fff"],
  ["saint-pastaga", "SAINT-PASTAGA", "Fête de Carmaux", "#fff9ec", "xp", 2900],
  ["carreausserie", "S·N CARREAUSSERIE", "Garage près d’Albi", "#fff", "campagne", 5],
  ["vinoboulie", "VINOBOULIE", "Vignerons du Tarn", "#1b1a1d", "wins", 3, true],
  ["cochonnou", "COCHONNOU", "Saucisson", "#fff", "xp", 7000],
  ["oranginette", "ORANGINETTE", "Boisson à l’orange", "#fff", "campagne", 10],
  ["decathlong", "DÉCATHLONG", "Magasin de sport", "#fff", "wins", 10],
  ["ricarreau", "RICARREAU", "Pastis", "#fff", "xp", 18000, true],
  ["pastag-tv", "PASTAG TV", "Télévision du club", "#112542", "campagne", 16],
  ["epique", "L'ÉPIQUE", "Quotidien sportif", "#f7f2e4", "wins", 25],
  ["ms-pastaga", "MS PASTAGA", "Le rival d’OBTUS", "#f6f5f1", "boules", 7500],
  ["obtus", "OBTUS", "Équipementier de concours", "#112542", "titres", 1],
];
export const partners = Object.fromEntries(
  rows.map(([id, name, trade, paper, kind, n, adult = false]) => [
    id,
    { name, trade, paper, adult, src: `/ecussons/${id}.webp`, ...(kind && { how: { kind, n } }) },
  ]),
);
export function familyLook(look) {
  const safe = { ...look };
  for (const slot of Object.keys(placements)) if (partners[safe[slot]]?.adult) delete safe[slot];
  return safe;
}
export const sponsorOptions = { aucun: { name: "Sans sponsor" }, ...partners };
export const sponsorGroups = Object.fromEntries(
  Object.entries(placements).map(([id, name]) => [id, { name, first: "aucun", none: "aucun", options: sponsorOptions }]),
);
