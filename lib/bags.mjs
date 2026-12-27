// The bag of a player, on the ground at the side of the terrain: only for show. `soon`: not modelled yet, so
// hidden from the players. Drawings of the menu in app/Bags.jsx, what the models must be in docs/SACOCHES-3D.md.
// Invented brands only. Neither blue nor orange, the colors of the teams.
export const bags = {
  "sac-chaussette": { name: "La chaussette de foot", note: "Trois boules, un nœud. L’autre chaussette n’a jamais été retrouvée.", soon: true },
  "sac-decatlhong": { name: "Trousse Decatlhong", note: "Achetée en venant. L’étiquette est encore dessus.", how: { kind: "level", n: 2 }, soon: true },
  "sac-toile": { name: "Toile OBTUS", note: "Elle sent la poussière et le saucisson.", how: { kind: "level", n: 4 }, soon: true },
  "sac-concours": { name: "Mallette de concours", note: "Tu arrives avec, et en face ça se tait.", how: { kind: "wins", n: 15 }, soon: true },
  "sac-cuir": { name: "Sacoche en cuir du papé", note: "Il te la prête. Il te regarde.", how: { kind: "wins", n: 25 }, soon: true },
};
