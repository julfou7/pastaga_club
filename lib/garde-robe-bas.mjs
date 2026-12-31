// The bottoms with a cut of their own (art/lanceur/bas.py and habiller_bas.py), and how each model is painted on its pattern by
// lib/peinture-bas.js. The names are those of `bas` in lib/perso.mjs. Only for show. Brands: docs/MARQUES.md.
// `coupe`: the file public/lanceur/habits/bas-<coupe>. `fond`: "choix" is the colour the player picked. Then what differs:
// `bords` (ribs or hem), `poche`, `pressions`. `couches`: what is laid over, in order. Heights are in metres above the ground,
// `a` in metres from the seam of the side: towards the back when positive, towards the front when negative.
const navy = "#16233f",
  marine = "#1c2436",
  noir = "#17191d",
  ivory = "#f3eee0",
  blanc = "#f6f5f1",
  red = "#c22a35";
export const bottoms = {
  jean: { coupe: "pantalon", fond: "choix", tissu: "denim", couches: [["delave", {}], ["surpiqures", { teinte: "#d99a4e" }]] },
  toile: { coupe: "pantalon", fond: "choix", tissu: "lin", couches: [["flammes", {}], ["pli", {}]] },
  velours: { coupe: "pantalon", fond: "choix", tissu: "velours", couches: [["cotele", { pas: 0.0065 }]] },
  survet: { coupe: "jogging", fond: navy, bords: navy, tissu: "sport", couches: [["bandes", { teintes: [ivory, ivory], large: 0.013, vide: 0.011 }]] },
  "ms-jogging": {
    coupe: "jogging", fond: marine, bords: marine, tissu: "molleton",
    couches: [["cote", { teinte: "#5d6675", large: 0.03, a: 0.012 }], ["logo", { marque: "ms-pastaga", jambe: "g", a: -0.13, z: 0.74, large: 0.095, teinte: blanc }]],
  },
  "obtus-survet": {
    coupe: "jogging", fond: noir, bords: noir, tissu: "sport",
    couches: [
      ["passepoil", { teinte: red, a: -0.052, z0: 0.62, z1: 1.1, large: 0.006 }],
      ["chevrons", { teintes: [red, blanc, "#2b3a63"], z: 0.235, haut: 0.03, pas: 0.042 }],
      ["logo", { marque: "obtus", jambe: "d", a: -0.13, z: 0.735, large: 0.085 }],
    ],
  },
  "elderape-pantalon": {
    coupe: "jogging", fond: noir, bords: noir, tissu: "sport",
    couches: [
      ["eclair", { teinte: "#dfe64a", ombre: "#4b4f57" }],
      ["logo", { marque: "elderape", jambe: "g", a: -0.13, z: 0.745, large: 0.1, teinte: blanc }],
    ],
  },
  "fer-jogging": {
    coupe: "jogging", fond: "#1b1c20", bords: "#1b1c20", tissu: "molleton",
    couches: [["logo", { marque: "au-fer", jambe: "g", a: -0.13, z: 0.7, large: 0.13, teinte: red }]],
  },
  "fede-pantalon": {
    coupe: "jogging", fond: navy, bords: navy, tissu: "molleton",
    couches: [["bandes", { teintes: [red, ivory], large: 0.012, vide: 0 }], ["ecusson", { jambe: "g", a: -0.13, z: 0.735, large: 0.07 }]],
  },
  "fede-bermuda": {
    coupe: "bermuda", fond: noir, bords: noir, poche: "#1d2026", tissu: "sport",
    couches: [["bandes", { teintes: [blanc], large: 0.005, vide: 0 }], ["ecusson", { jambe: "g", a: -0.13, z: 0.58, large: 0.062 }], ["mots", { texte: "FF PASTAGA", jambe: "d", a: -0.13, z: 0.555, large: 0.1, teinte: blanc }]],
  },
  "shiltonton-bermuda": {
    coupe: "bermuda", fond: "#d9c7a3", bords: "#d9c7a3", poche: "#d9c7a3", tissu: "coton",
    couches: [["revers", { teintes: ["#5f83cf", blanc, red] }], ["logo", { marque: "shiltonton-brode", jambe: "g", a: -0.13, z: 0.6, large: 0.1, teinte: "#4a5f94" }], ["etiquette", { a: 0.108, z: 0.875 }]],
  },
  "petard-bermuda": {
    coupe: "bermuda", fond: "#5b36a8", bords: "#5b36a8", poche: "#532f9c", tissu: "coton",
    couches: [["logo", { marque: "club-petard", jambe: "g", a: -0.13, z: 0.64, large: 0.15, teinte: blanc }]],
  },
  cargo: { coupe: "cargo", fond: "#6b6f4c", bords: "#6b6f4c", poche: "#64684a", pressions: "#3b3d2c", tissu: "coton", couches: [] },
  "obtus-short": {
    coupe: "short", fond: noir, bords: noir, tissu: "sport",
    couches: [["cote", { teinte: red, large: 0.032, a: 0 }], ["cote", { teinte: blanc, large: 0.005, a: 0.021 }], ["logo", { marque: "obtus", jambe: "g", a: -0.13, z: 0.66, large: 0.09 }]],
  },
  "decathlong-short": {
    coupe: "short", fond: "#3a3f47", bords: "#3a3f47", tissu: "sport",
    couches: [["vague", { teinte: "#e9e7e0", ombre: "#8d949d" }], ["logo", { marque: "decathlong", jambe: "g", a: -0.13, z: 0.755, large: 0.09, teinte: "#e9e7e0" }]],
  },
  jupe: { coupe: "jupe", fond: "choix", tissu: "coton", couches: [] },
  "jupe-fleurs": { coupe: "jupe", fond: "#f1e6cf", bords: "#f1e6cf", tissu: "coton", couches: [["fleurs", { petales: ["#c9543f", "#e39a86", "#d9a93c"], feuilles: ["#5f8a5a", "#3d6a4f", "#8fae7c"], pas: 0.075 }]] },
  "fede-jupe": {
    coupe: "jupe", fond: navy, bords: navy, tissu: "sport",
    couches: [["anneaux", { bandes: [[0.05, 0.02, ivory], [0.08, 0.012, red]] }], ["ecusson", { jambe: "g", a: -0.15, z: 0.68, large: 0.062 }]],
  },
  kilt: { coupe: "jupe", fond: "#8f2a2c", bords: "#8f2a2c", tissu: "coton", couches: [["ecossais", { teintes: ["#1d3a2f", "#16233f", "#e9c24a"], pas: 0.092 }], ["plis", { pas: 0.046 }]] },
  bain: { coupe: "short", fond: "#1f5b52", bords: "#1f5b52", tissu: "coton", couches: [["fleurs", { petales: ["#f3b7a4", "#f6e3b8", "#e4665a"], feuilles: ["#2f7a60", "#174840", "#5b9a6d"], pas: 0.085 }]] },
};
export const bottomOf = (look) => (Object.hasOwn(bottoms, look?.tenue?.bas ?? "") ? bottoms[look.tenue.bas] : null);
// Down to the feet: what is under is thinner, or it would come through.
export const isLong = (bas) => Object.hasOwn(bottoms, bas ?? "") && ["jogging", "pantalon", "cargo"].includes(bottoms[bas].coupe);
// What each cloth does with the light, beside those of lib/garde-robe.mjs.
export const toiles = {
  denim: { roughness: 0.9, fluff: 0.2, weave: "serge", step: 130, force: 0.5 },
  lin: { roughness: 0.92, fluff: 0.25, weave: "serge", step: 95, force: 0.45 },
  velours: { roughness: 0.8, fluff: 0.9, weave: "maille", step: 170, force: 0.3 },
};
