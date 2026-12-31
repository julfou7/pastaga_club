// What some things asked for until 30 December 2026, when levels brought up to ten of them at once. Whoever had reached it
// keeps them: read once on each device (app/Collection.jsx), then never again.
import { wardrobe } from "./perso.mjs";
import { keptOf } from "./skins.mjs";

const former = [
  ["campagne", 3, ["poitrail:carreausserie", "dossard:carreausserie", "manches:carreausserie"]],
  ["campagne", 8, ["poitrail:oranginette", "dossard:oranginette", "manches:oranginette"]],
  ["campagne", 16, ["ceinture:aimant"]],
  ["cent", 30, ["haut:retro"]],
  ["level", 2, ["chapeau:beret", "haut:mariniere", "lunettes:rondes", "poitrail:saint-pastaga", "dossard:saint-pastaga", "manches:saint-pastaga"]],
  ["level", 3, ["but-decathlong", "sac-decathlong", "lunettes:soleil", "cou:serviette"]],
  ["level", 4, ["poitrail:cochonnou", "dossard:cochonnou", "manches:cochonnou", "poignet:eponge", "ceinture:banane"]],
  ["level", 5, ["sac-chaussette", "haut:fleurs", "but-oranginette", "poignet:montre", "cou:foulard", "victoire:danse"]],
  ["level", 6, ["poitrail:ricarreau", "dossard:ricarreau", "manches:ricarreau"]],
  ["level", 7, ["but-epique", "ceinture:metre"]],
  ["level", 8, ["sac-toile", "cou:medaille"]],
  ["wins", 10, ["bas:survet"]],
  ["wins", 25, ["ceinture:sacoche", "haut:survet"]],
  ["wins", 50, ["but-tricolore", "sac-concours", "cou:chaine", "victoire:glissade"]],
  ["wins", 75, ["poignet:or"]],
  ["wins", 100, ["sac-cuir", "haut:costume"]],
];
// What still waits for its model was never theirs, and what got one since is not listed. `numbers`: see `numbersOf` in lib/skins.mjs.
export const formerly = (numbers, kept) => keptOf([...kept, ...former.flatMap(([kind, n, ids]) => ((numbers[kind] ?? 0) >= n ? ids.filter((id) => !wardrobe[id]?.soon) : []))]);
