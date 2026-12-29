// The bag of a player, on the ground at the side of the terrain: only for show. Models in lib/bag-models.js, places in
// lib/bag-spots.mjs, pictures of the menu in public/sacs (node scripts/sacs.mjs). Documented in docs/SACOCHES-3D.md.
// Invented brands only. Neither blue nor orange, the colors of the teams.
export const bags = {
  "sac-chaussette": { name: "La chaussette de foot", note: "Trois boules, un nœud. L’autre chaussette n’a jamais été retrouvée." },
  "sac-boules": { name: "Sacoche « Boules »", note: "Gagnée à la fête foraine. C’est écrit dessus, au cas où." },
  "sac-decathlong": { name: "Trousse DÉCATHLONG", note: "Achetée en venant. L’étiquette est encore dessus.", how: { kind: "level", n: 2 } },
  "sac-toile": { name: "Toile OBTUS", note: "Elle sent la poussière et le saucisson.", how: { kind: "level", n: 4 } },
  "sac-concours": { name: "Mallette de concours", note: "Tu arrives avec, et en face ça se tait.", how: { kind: "wins", n: 15 } },
  "sac-cuir": { name: "Sacoche en cuir du papé", note: "Il te la prête. Il te regarde.", how: { kind: "wins", n: 25 } },
};
export const usualBag = "sac-chaussette";
export const isBag = (id) => typeof id === "string" && Object.hasOwn(bags, id);
