// The clothes with a cut of their own (art/lanceur/garde_robe.py and habiller.py), and how each model is painted on its pattern by
// lib/peinture-habit.js. The names are those of `haut` in lib/perso.mjs. Only for show. Brands: docs/MARQUES.md.
// `coupe`: the file in public/lanceur/habits. `fond`, then what differs: `manches`, `bords` (ribs), `col`, `capuche`, `cordons`,
// `poche`, `zip`. `club`: how far down the back the name of the team goes.
// `prenom`: where the name of a champion goes on the back, and its ink, when the usual place does not suit.
//  "equipe" takes the colour of the team. `couches`: what is laid over, in order.
const navy = "#16233f",
  ivory = "#f3eee0",
  red = "#c22a35";
export const habits = {
  mistral: {
    coupe: "veste", club: 0.1, doublure: navy, fond: ivory, manches: ivory, bords: navy, col: navy, zip: navy, dents: "#cfd2d6", tissu: "sport", ecusson: true,
    couches: [
      ["empiecement", { bas: -0.075, dos: 0.01, forme: "biais", teinte: navy, lisere: red }],
      ["arcs", { teintes: [navy, red, navy], a: 0.0, larges: [0.17, 0.018, 0.03], vides: [0.012, 0.012] }],
      ["flancs", { teinte: "equipe", large: 0.035 }],
    ],
  },
  "fede-sweat": {
    coupe: "capuche", fond: navy, manches: navy, bords: navy, capuche: navy, cordons: ivory, poche: "#1b2b4d", tissu: "molleton", ecusson: true,
    couches: [
      ["brassard", { a: 1.5, lisere: ivory }],
      ["empiecement", { bas: -0.055, forme: "chevron", teinte: ivory, lisere: red }],
      ["arcs", { teintes: [ivory, red], a: 0.0, larges: [0.115, 0.016], vides: [0.0] }],
      ["mots", { texte: "FF PASTAGA", piece: "dos", y: 0.115, large: 0.27, haut: 0.05, teinte: ivory }],
      ["mots", { texte: "& JEU PROVENÇAL", piece: "dos", y: 0.158, large: 0.2, haut: 0.022, teinte: "#ffd16c" }],
    ],
  },
  "emesse-sweat": {
    coupe: "capuche", fond: "#6b4a3a", manches: "#6b4a3a", bords: "#5c3e30", capuche: "#6b4a3a", cordons: ivory, poche: "#6b4a3a", tissu: "molleton",
    couches: [
      ["brassard", { a: 0.62, lisere: ivory }],
      ["logo", { marque: "emesse", piece: "dos", y: 0.175, large: 0.27, teinte: ivory }],
      ["logo", { marque: "emesse-mot", piece: "devant", x: 0.075, y: 0.01, large: 0.075, teinte: ivory }],
    ],
  },
  mariniere: {
    coupe: "bateau", fond: "#f1ead9", manches: "#f1ead9", bords: "#f1ead9", tissu: "jersey",
    couches: [["rayures", { teinte: "#1f2c4d", pas: 0.031, part: 0.4, a: 0.0, manches: 0.05 }], ["brassard", { a: 1.55, large: 0.03, lisere: "#f1ead9" }]],
  },
  tshirt: {
    coupe: "tshirt", prenom: { y: -0.055, encre: "#24272c" }, fond: "#24272c", manches: "#24272c", bords: "#24272c", col: "#e9e7e0", doublure: "#cfcdc6", tissu: "sport",
    couches: [
      ["vague", { y: 0.03, teinte: "#e9e7e0", ombre: "equipe" }],
      ["biais_manche", { teinte: "#e9e7e0" }],
      ["logo", { marque: "travers", piece: "devant", x: 0.075, y: 0.0, large: 0.07, teinte: "#24272c" }],
      ["logo", { marque: "travers", piece: "dos", y: -0.055, large: 0.12, teinte: "#24272c" }],
    ],
  },
  "obtus-doudoune": {
    coupe: "doudoune", fond: "#23272e", manches: "#e8e2d2", bords: "#23272e", col: "#23272e", zip: "#c8333a", dents: "#e25a5f", doublure: "#d8d2c2", tissu: "doudoune",
    couches: [["brassard", { a: 1.0, large: 0.03 }], ["logo", { marque: "obtus", piece: "devant", x: 0.08, y: 0.0, large: 0.07 }], ["logo", { marque: "obtus", piece: "dos", y: -0.02, large: 0.13 }]],
  },
  fleurs: {
    coupe: "chemise", fond: "#1f5b52", manches: "#1f5b52", bords: "#1f5b52", col: "#1f5b52", boutons: "#efe2c4", tissu: "coton",
    couches: [["fleurs", { petales: ["#f3b7a4", "#f6e3b8", "#e4665a"], feuilles: ["#2f7a60", "#174840", "#5b9a6d"], pas: 0.085 }], ["brassard", { a: 0.66, large: 0.018 }]],
  },
};
export const habitOf = (look) => (Object.hasOwn(habits, look?.tenue?.haut ?? "") ? habits[look.tenue.haut] : null);
// What each cloth does with the light: roughness, fluff on the edges, weave and its size.
export const tissus = {
  jersey: { roughness: 0.88, fluff: 0.45, weave: "maille", step: 150, force: 0.5 },
  molleton: { roughness: 0.95, fluff: 0.75, weave: "maille", step: 120, force: 0.55 },
  sport: { roughness: 0.62, fluff: 0.12, weave: "maille", step: 210, force: 0.28 },
  coton: { roughness: 0.86, fluff: 0.25, weave: "serge", step: 120, force: 0.3 },
  doudoune: { roughness: 0.42, fluff: 0, weave: "serge", step: 170, force: 0.12 },
};
