import { partners } from "./sponsors.mjs";
// The bag of a player, on the ground at the side of the terrain: only for show. Models in lib/bag-models.js, places in
// lib/bag-spots.mjs, pictures of the menu in public/sacs (node scripts/sacs.mjs). Documented in docs/SACOCHES-3D.md.
// Invented brands only. Neither blue nor orange, the colors of the teams, except the
// boules of the beach, which are those of the game (Julian, 29 December 2026).
export const bags = {
  "sac-porte-boules": { name: "Le porte-boules de la plage", note: "Quatre bleues, quatre rouges. Le troisième cochonnet est resté dans le sable." },
  "sac-valisette": { name: "Valisette « Jeu de boules »", note: "C’est écrit dessus. Au cas où on les prendrait pour des melons." },
  "sac-coffret": { name: "Le coffret en bois", note: "Cadeau des collègues. Il a fait tout le salon, jamais le terrain." },
  "sac-decathlong": { name: "Trousse DÉCATHLONG", note: "Achetée en venant. L’étiquette est encore dessus.", how: { kind: "xp", n: 3600 } },
  "sac-chaussette": { name: "La chaussette de foot", note: "Trois boules, un nœud. L’autre chaussette n’a jamais été retrouvée.", how: { kind: "xp", n: 9000 } },
  "sac-toile": { name: "Toile OBTUS", note: "Elle sent la poussière et le saucisson.", how: { kind: "xp", n: 25000 } },
  "sac-concours": { name: "Mallette de concours", note: "Tu arrives avec, et en face ça se tait.", how: { kind: "wins", n: 60 } },
  "sac-cuir": { name: "Sacoche en cuir du papé", note: "Il te la prête. Il te regarde.", how: { kind: "wins", n: 130 } },
  "sac-vichy": { name: "Le casse-croûte " + partners.cochonnou.name, note: "Trois boules et une baguette. Pour le reste, voir le boucher.", how: { kind: "xp", n: 7900 } },
  "sac-elderape": { name: "Sac à dos ELDÉRAPE", note: "Les boules en bas, le maillot au sec. Les excuses dans la petite poche.", how: { kind: "wins", n: 38 } },
  "sac-club": { name: "Le vestiaire " + partners["ms-pastaga"].name, note: "Il a fait tous les déplacements du club. Même ceux annulés.", how: { kind: "boules", n: 8500 } },
  "sac-obtus": { name: "Housse " + partners.obtus.name, note: "Le cochonnet a enfin sa chambre.", how: { kind: "titres", n: 2 } },
  "sac-cognac": { name: "Sellerie SHILTONTON", note: "Surpiqué à la main. Tonton a encore le dé au doigt.", how: { kind: "wins", n: 162 } },
  "sac-ebene": { name: "Le cuir de minuit", note: "Les boucles brillent plus que les coupes du club.", how: { kind: "wins", n: 202 } },
  "sac-carbone": { name: "Le coffre des finales", note: "Fibre de carbone, fermoirs dorés. Le code reste 13-0.", how: { kind: "titres", n: 4 } },
};
export const usualBag = "sac-porte-boules";
export const isBag = (id) => typeof id === "string" && Object.hasOwn(bags, id);
