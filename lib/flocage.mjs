// What a player has printed on their top: their name, a number and a role on the back, a badge on the heart. Drawn by
// lib/sponsor-print.js, shown in « Mon joueur », documented in docs/VESTIAIRE.md. Never rename an id: they are kept and sent.
const free = (list) => Object.fromEntries(Object.entries(list).map(([id, name]) => [id, { name }])),
  numbers = ["0", "1", "3", "7", "9", "10", "11", "13", "18", "22", "31", "64", "81", "99", "690", "710", "730"];
// An id starts with a letter: whole numbers would come before « Sans numéro » in the list.
export const numberOf = (id) => (/^n\d+$/.test(id ?? "") ? id.slice(1) : "");
export const roles = { pointeur: "Pointeur", milieu: "Milieu", tireur: "Tireur" };
// Around the middle, 100 high: [path, colour of the inside, colour of the line, its width].
const shield = "M-40 -44H40V4Q40 32 0 48Q-40 32 -40 4Z",
  shieldIn = "M-35 -39H35V3Q35 28 0 42Q-35 28 -35 3Z",
  disc = (r) => `M${-r} 0A${r} ${r} 0 1 0 ${r} 0A${r} ${r} 0 1 0 ${-r} 0Z`,
  at = (x, y, r) => `M${x - r} ${y}A${r} ${r} 0 1 0 ${x + r} ${y}A${r} ${r} 0 1 0 ${x - r} ${y}Z`,
  star = (r, small, n, y = 0) =>
    Array.from({ length: 2 * n }, (_, i) => {
      const a = (Math.PI * i) / n - Math.PI / 2, far = i % 2 ? small : r;
      return `${i ? "L" : "M"}${(far * Math.cos(a)).toFixed(1)} ${(y + far * Math.sin(a)).toFixed(1)}`;
    }).join("") + "Z";
export const crests = {
  boules: [
    [disc(48), "#efe2c4"], [disc(43), "#2f5d50"], [disc(38), null, "#efe2c4", 1.4],
    [at(-13, 8, 17), "#aeb4ba", "#1d2b2a", 2.5], [at(14, 8, 17), "#d3d7da", "#1d2b2a", 2.5],
    ["M-26 2Q-13 -4 0 3M-28 12Q-13 6 1 13M2 2Q14 -4 27 3M1 12Q14 6 29 13", null, "#5d666c", 2],
    [at(0, -21, 7), "#f0c93f", "#1d2b2a", 2.2],
  ],
  cigale: [
    [shield, "#7a6a2f"], [shieldIn, "#f3ead0"],
    ["M-3 -14L-24 20Q-20 28 -12 24L0 2L12 24Q20 28 24 20L3 -14Z", "#b9c79a", "#4b4a23", 2.4],
    ["M-14 14L-6 -2M14 14L6 -2", null, "#4b4a23", 1.6],
    ["M-9 -18H9L7 6L0 31L-7 6Z", "#7d7f3a", "#4b4a23", 2.4], ["M-6 8H6M-5 15H5M-3 22H3", null, "#4b4a23", 1.8],
    ["M-14 -27Q0 -33 14 -27L10 -16Q0 -12 -10 -16Z", "#5f6130", "#4b4a23", 2.4], [at(-13, -26, 4), "#a8452f"], [at(13, -26, 4), "#a8452f"],
  ],
  soleil: [
    [disc(48), "#f3ead0"], [disc(43), "#8f3f33"], [star(36, 21, 12), "#f0c93f"], [at(0, 0, 17), "#f7dc74", "#8f3f33", 2.5],
    ["M-7 -3V0M7 -3V0M-8 6Q0 13 8 6", null, "#8f3f33", 2.8],
  ],
  ancre: [
    [shield, "#d8c08c"], [shieldIn, "#1c2a47"],
    [at(0, -24, 6), null, "#f3ead0", 4.5], ["M0 -18V27M-15 -9H15M-24 8Q-21 27 0 28Q21 27 24 8", null, "#f3ead0", 5.5],
    ["M-31 13L-24 1L-16 12ZM31 13L24 1L16 12Z", "#f3ead0"],
  ],
  etoile: [
    [shield, "#e3b23c"], [shieldIn, "#5e2033"], [star(26, 11, 5, -5), "#f3d27a"], ["M-19 27H19", null, "#e3b23c", 3.2],
  ],
};
// The badge of the federation is drawn in lib/federation.mjs.
export const flocageGroups = {
  nomdos: { name: "Nom au dos", first: "aucun", none: "aucun", options: { aucun: { name: "Sans nom" }, prenom: { name: "Mon pseudo", how: { kind: "wins", n: 8 } } } },
  numero: { name: "Numéro", first: "aucun", none: "aucun", options: free({ aucun: "Sans numéro", ...Object.fromEntries(numbers.map((n) => [`n${n}`, `Numéro ${n}`])) }) },
  role: { name: "Rôle au dos", first: "aucun", none: "aucun", options: free({ aucun: "Sans rôle", ...roles }) },
  ecusson: {
    name: "Écusson",
    first: "aucun",
    none: "aucun",
    options: {
      aucun: { name: "Celui d’origine" },
      boules: { name: "Écusson aux deux boules" },
      cigale: { name: "Écusson à la cigale", how: { kind: "contrats", n: 15 } },
      soleil: { name: "Écusson au soleil", how: { kind: "cent", n: 28 } },
      ancre: { name: "Écusson à l’ancre", how: { kind: "contrats", n: 105 } },
      etoile: { name: "Écusson à l’étoile", how: { kind: "wins", n: 145 } },
      federation: { name: "Écusson de la fédé", how: { kind: "contrats", n: 285 } },
    },
  },
};
// What goes on the back, from top to bottom: [words, height, widest, bold], in metres. `champion`: the name of who won a tournament.
export function backOf(look, champion = "") {
  const number = numberOf(look?.numero),
    role = roles[look?.role] ?? "",
    name = champion || look?.nom || "";
  // The shirt of a champion alone is printed as it always was.
  if (!number && !role && !look?.nom) return null;
  return [
    ...(champion ? [["CHAMPION DU PASTAGA", 0.014, 0.2]] : []),
    ...(name ? [[name.toUpperCase(), 0.04, 0.235]] : []),
    ...(number ? [[number, 0.1, 0.225]] : []),
    ...(role ? [[role.toUpperCase(), 0.026, 0.2]] : []),
  ];
}
