// The bag of a player, on the ground at the side of the terrain: only for show. Models in lib/bag-models.js, places in
// lib/bag-spots.mjs, pictures of the menu in public/sacs (node scripts/sacs.mjs). Documented in docs/SACOCHES-3D.md.
// Invented brands only. Neither blue nor orange, the colors of the teams, except the
// boules of the beach, which are those of the game (Julian, 29 December 2026).
export const bags = {
  "sac-porte-boules": { name: "Le porte-boules de la plage", note: "Quatre bleues, quatre rouges. Le troisième cochonnet est resté dans le sable." },
  "sac-boules": { name: "Trousse « Jeu de boules »", note: "C’est écrit dessus. Au cas où on les prendrait pour des melons." },
  "sac-valisette": { name: "Valisette « Jeu de boule »", note: "Sans S. Il y en a six dedans, pourtant." },
  "sac-coffret": { name: "Le coffret en bois", note: "Cadeau des collègues. Il a fait tout le salon, jamais le terrain." },
  "sac-decathlong": { name: "Trousse DÉCATHLONG", note: "Achetée en venant. L’étiquette est encore dessus.", how: { kind: "level", n: 2 } },
  "sac-chaussette": { name: "La chaussette de foot", note: "Trois boules, un nœud. L’autre chaussette n’a jamais été retrouvée.", how: { kind: "level", n: 3 } },
  "sac-toile": { name: "Toile OBTUS", note: "Elle sent la poussière et le saucisson.", how: { kind: "level", n: 4 } },
  "sac-concours": { name: "Mallette de concours", note: "Tu arrives avec, et en face ça se tait.", how: { kind: "wins", n: 15 } },
  "sac-cuir": { name: "Sacoche en cuir du papé", note: "Il te la prête. Il te regarde.", how: { kind: "wins", n: 25 } },
};
export const usualBag = "sac-porte-boules";
export const isBag = (id) => typeof id === "string" && Object.hasOwn(bags, id);
