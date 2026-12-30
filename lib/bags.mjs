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
};
export const usualBag = "sac-porte-boules";
export const isBag = (id) => typeof id === "string" && Object.hasOwn(bags, id);
