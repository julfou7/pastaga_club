// The clothes with a cut of their own (art/lanceur/garde_robe.py and habiller.py), and how each model is painted on its pattern by
// lib/peinture-habit.js. The names are those of `haut` in lib/perso.mjs. Only for show. Brands: docs/MARQUES.md.
// `coupe`: the file in public/lanceur/habits. `fond`, then what differs: `manches`, `bords` (ribs), `col`, `capuche`, `cordons`,
// `poche`, `zip`. `club`: how far down the back the name of the team goes.
// `prenom`: where the name of a champion goes on the back, and its ink, when the usual place does not suit.
//  "equipe" takes the colour of the team. `couches`: what is laid over, in order.
const navy = "#16233f",
  marine = "#1c2436",
  nuit = "#1b1d33",
  ciel = "#a9c3e6",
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
    coupe: "capuche", fond: marine, manches: marine, bords: marine, capuche: marine, cordons: ivory, poche: marine, tissu: "molleton",
    couches: [
      ["brassard", { a: 0.62, lisere: ivory }],
      ["logo", { marque: "ms-pastaga-rond", piece: "dos", y: 0.17, large: 0.25, teinte: "#f6f5f1" }],
      ["logo", { marque: "ms-pastaga", piece: "devant", x: 0.08, y: 0.01, large: 0.085, teinte: "#f6f5f1" }],
    ],
  },
  "ms-tshirt": {
    coupe: "tshirt", fond: marine, manches: marine, bords: marine, col: marine, tissu: "jersey",
    couches: [
      ["brassard", { a: 0.62, large: 0.02 }],
      ["galons", { teintes: ["#7fb0e6", "#f6f5f1", red], bas: -0.035 }],
      ["logo", { marque: "ms-pastaga-rond", piece: "dos", y: 0.1, large: 0.25, teinte: "#f6f5f1" }],
      ["logo", { marque: "ms-pastaga", piece: "devant", x: 0.08, y: 0.0, large: 0.09, teinte: "#f6f5f1" }],
    ],
  },
  "elderape-polo": {
    coupe: "polo-court", fond: "#17191d", manches: "#4b4f57", bords: "#4b4f57", col: "#4b4f57", boutons: "#eceae4", tissu: "coton",
    couches: [
      ["chine", { bas: -0.055, teinte: "#8b9099" }],
      ["brassard", { a: 0.6, large: 0.018 }],
      ["logo", { marque: "elderape", piece: "devant", x: 0.085, y: 0.0, large: 0.085, teinte: "#f6f5f1" }],
      ["logo", { marque: "elderape", piece: "dos", y: 0.02, large: 0.16, teinte: "#f6f5f1" }],
    ],
  },
  "shiltonton-polo": {
    coupe: "polo-long", fond: ciel, manches: ciel, bords: ciel, col: ciel, boutons: navy, tissu: "coton",
    couches: [
      ["lisere_col", { teinte: "#5b6270", bord: 0.05 }],
      ["brassard", { a: 1.5, large: 0.024 }],
      ["etiquette", { x: -0.021, y: -0.01, teinte: "#15171c" }],
      ["logo", { marque: "shiltonton-brode", piece: "devant", y: 0.105, large: 0.25, teinte: "#6480b8" }],
      ["logo", { marque: "shiltonton", piece: "dos", y: -0.02, large: 0.15, teinte: "#51689a" }],
    ],
  },
  "shiltonton-chemisette": {
    coupe: "chemise", fond: nuit, manches: nuit, bords: nuit, col: nuit, boutons: "#c9ccd6", tissu: "coton",
    couches: [
      ["ruban", { teintes: ["#5f83cf", "#f6f5f1", red, "#f6f5f1"], bas: 0.03 }],
      ["brassard", { a: 0.62, large: 0.018 }],
      ["logo", { marque: "shiltonton-trophee", piece: "devant", x: 0.085, y: 0.0, large: 0.082, teinte: "#f6f5f1" }],
      ["logo", { marque: "shiltonton-dos", piece: "dos", y: 0.02, large: 0.25, teinte: "#f6f5f1" }],
    ],
  },
  "petard-port": {
    sous: 0.1, coupe: "tshirt", fond: "#f3f2ee", manches: "#f3f2ee", bords: "#f3f2ee", col: "#f3f2ee", tissu: "jersey",
    couches: [
      ["brassard", { a: 0.62, large: 0.02 }],
      ["logo", { marque: "club-petard-port", piece: "devant", y: 0.085, large: 0.24, teinte: "#1d3350" }],
      ["logo", { marque: "club-petard-arc", piece: "dos", y: -0.03, large: 0.13, teinte: "#1d3350" }],
    ],
  },
  "petard-sweat": {
    sous: 0.11, coupe: "sweat", fond: "#1f2f55", manches: "#1f2f55", bords: "#1b294b", col: "#1b294b", tissu: "molleton",
    couches: [
      ["brassard", { a: 0.62, lisere: ivory }],
      ["logo", { marque: "club-petard-arc", piece: "devant", y: 0.02, large: 0.2, teinte: "#f6f5f1" }],
      ["logo", { marque: "club-petard", piece: "dos", y: 0.09, large: 0.27, teinte: "#f6f5f1" }],
    ],
  },
  "petard-violet": {
    coupe: "tshirt", fond: "#5b36a8", manches: "#5b36a8", bords: "#5b36a8", col: "#5b36a8", tissu: "jersey",
    couches: [
      ["brassard", { a: 0.62, large: 0.02 }],
      ["logo", { marque: "club-petard-mot", piece: "devant", x: 0.08, y: 0.0, large: 0.075, teinte: "#f6f5f1" }],
      ["logo", { marque: "club-petard", piece: "dos", y: 0.09, large: 0.27, teinte: "#f6f5f1" }],
    ],
  },
  "fer-sweat": {
    coupe: "capuche", fond: "#c9ccd2", manches: "#c9ccd2", bords: "#bfc2c9", capuche: "#c9ccd2", cordons: "#f6f5f1", tissu: "molleton",
    couches: [
      ["chine", { bas: 1, teinte: "#eef0f3", force: 0.35 }],
      ["brassard", { a: 1.5 }],
      ["barres", { y: 0.05, teintes: ["#2f4391", "#fbfaf7", red] }],
      ["logo", { marque: "au-fer", piece: "devant", x: 0.08, y: 0.0, large: 0.085, teinte: red }],
      ["logo", { marque: "au-fer", piece: "dos", y: 0.15, large: 0.24, teinte: "#4a5260" }],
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
      ["logo", { marque: "decathlong", piece: "devant", x: 0.075, y: 0.0, large: 0.085, teinte: "#3643ba" }],
      ["logo", { marque: "decathlong", piece: "dos", y: -0.055, large: 0.13, teinte: "#3643ba" }],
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
  // A short zip in the place of the buttons
  "ms-zip": {
    coupe: "polo-zip", fond: "#f6f5f1", manches: marine, bords: marine, col: marine, zip: marine, dents: "#cfd2d6", tissu: "sport",
    couches: [
      ["empiecement", { bas: -0.045, forme: "biais", teinte: marine, lisere: "#5d6675" }],
      ["brassard", { a: 0.62, large: 0.02 }],
      ["logo", { marque: "ms-pastaga", piece: "devant", x: 0.085, y: 0.075, large: 0.09, teinte: marine }],
      ["logo", { marque: "ms-pastaga-rond", piece: "dos", y: 0.17, large: 0.22, teinte: marine }],
    ],
  },
  "obtus-zip": {
    coupe: "polo-zip", fond: "#c8333a", manches: "#1b1d22", bords: "#1b1d22", col: "#1b1d22", zip: "#1b1d22", dents: "#ecc52c", tissu: "sport",
    couches: [
      ["bandes", { bandes: [[0.13, 0.5, "#1b1d22"], [0.122, 0.008, "#f6f5f1"]] }],
      ["brassard", { a: 0.62, large: 0.02 }],
      ["logo", { marque: "obtus", piece: "devant", x: 0.085, y: 0.0, large: 0.075 }],
      ["logo", { marque: "obtus", piece: "dos", y: 0.01, large: 0.17 }],
    ],
  },
  "elderape-zip": {
    coupe: "polo-zip", fond: "#eceae4", manches: "#17191d", bords: "#17191d", col: "#17191d", zip: "#17191d", dents: "#dfe64a", tissu: "sport",
    couches: [
      ["diagonale", { teinte: "#dfe64a", large: 0.07, y: 0.11, lisere: "#17191d", ecart: 0, trait: 0.012 }],
      ["brassard", { a: 0.62, large: 0.02 }],
      ["logo", { marque: "elderape", piece: "devant", x: 0.085, y: -0.01, large: 0.09, teinte: "#17191d" }],
      ["logo", { marque: "elderape", piece: "dos", y: -0.03, large: 0.17, teinte: "#17191d" }],
    ],
  },
  // Tank tops: the skin of the shoulders comes with the cut. No sleeve, so the edges take the colour of the team.
  marcel: { coupe: "marcel", fond: "#f3f2ee", bords: "equipe", col: "equipe", doublure: "#cfcdc6", tissu: "jersey" },
  "petard-marcel": {
    coupe: "marcel", fond: "#4b2f7d", bords: "equipe", col: "equipe", tissu: "jersey",
    couches: [["logo", { marque: "club-petard", piece: "devant", y: 0.06, large: 0.17, teinte: "#f6f5f1" }], ["logo", { marque: "club-petard", piece: "dos", y: 0.06, large: 0.2, teinte: "#f6f5f1" }]],
  },
  "elderape-marcel": {
    coupe: "marcel", fond: "#dfe64a", bords: "equipe", col: "equipe", tissu: "sport",
    couches: [
      ["bandes", { bandes: [[0.19, 0.5, "#17191d"], [0.178, 0.012, "#6b7078"]], pieces: ["devant"] }],
      ["bandes", { bandes: [[0.217, 0.5, "#17191d"], [0.205, 0.012, "#6b7078"]], pieces: ["dos"] }],
      ["logo", { marque: "elderape", piece: "devant", y: 0.07, large: 0.17, teinte: "#17191d" }],
      ["logo", { marque: "elderape", piece: "dos", y: 0.05, large: 0.18, teinte: "#17191d" }],
    ],
  },
  "fede-marcel": {
    coupe: "marcel", fond: navy, bords: "equipe", col: "equipe", tissu: "sport",
    couches: [
      ["bandes", { bandes: [[0.13, 0.03, red], [0.16, 0.012, ivory]], pieces: ["devant"] }],
      ["bandes", { bandes: [[0.157, 0.03, red], [0.187, 0.012, ivory]], pieces: ["dos"] }],
      ["mots", { texte: "FF PASTAGA", piece: "devant", y: 0.07, large: 0.2, haut: 0.036, teinte: ivory }],
      ["mots", { texte: "FF PASTAGA", piece: "dos", y: 0.06, large: 0.23, haut: 0.042, teinte: ivory }],
    ],
  },
  // Without sleeves, over a T-shirt whose colour is that of `manches`
  "fer-gilet": {
    coupe: "gilet", fond: "#3a3d43", manches: "#c4203a", bords: "#2a2b2f", col: "#2a2b2f", zip: "#c4203a", dents: "#d9dce0", doublure: "#77797e", tissu: "molleton",
    couches: [
      ["brassard", { a: 0.62, large: 0.02, lisere: "#f6f5f1" }],
      ["logo", { marque: "au-fer", piece: "devant", x: 0.085, y: 0.01, large: 0.085, teinte: "#f6f5f1" }],
      ["logo", { marque: "au-fer", piece: "dos", y: 0.05, large: 0.25, teinte: "#f6f5f1" }],
    ],
  },
  "fede-gilet": {
    coupe: "gilet", fond: navy, manches: ivory, bords: navy, col: red, zip: red, dents: "#cfd2d6", doublure: red, tissu: "sport", ecusson: true,
    couches: [
      ["empiecement", { bas: -0.07, forme: "chevron", teinte: "#22345c", lisere: red }],
      ["brassard", { a: 0.62, large: 0.02 }],
      ["mots", { texte: "FF PASTAGA", piece: "dos", y: 0.06, large: 0.27, haut: 0.05, teinte: ivory }],
      ["mots", { texte: "& JEU PROVENÇAL", piece: "dos", y: 0.103, large: 0.2, haut: 0.022, teinte: "#ffd16c" }],
    ],
  },
  "shiltonton-gilet": {
    coupe: "gilet", fond: "#d9c7a3", manches: "#f4f1e8", bords: "#2c3d66", col: "#2c3d66", zip: "#2c3d66", dents: "#c9b48a", doublure: "#2c3d66", tissu: "coton",
    couches: [
      ["brassard", { a: 0.62, large: 0.018 }],
      ["logo", { marque: "shiltonton-trophee", piece: "devant", x: 0.085, y: 0.0, large: 0.08, teinte: "#2c3d66" }],
      ["logo", { marque: "shiltonton-dos", piece: "dos", y: 0.05, large: 0.24, teinte: "#2c3d66" }],
    ],
  },
  // The federation
  "fede-veste": {
    coupe: "veste", club: 0.1, doublure: navy, fond: red, manches: navy, bords: navy, col: navy, zip: navy, dents: "#cfd2d6", tissu: "sport", ecusson: true,
    couches: [
      ["empiecement", { bas: 0.11, forme: "chevron", teinte: navy, lisere: ivory, large: 0.014 }],
      ["lampas", { teintes: [ivory, red, ivory], large: 0.011 }],
      ["brassard", { a: 1.62, large: 0.03 }],
      ["mots", { texte: "FF PASTAGA", piece: "dos", y: 0.235, large: 0.27, haut: 0.05, teinte: ivory }],
    ],
  },
  "fede-polo": {
    coupe: "polo-court", fond: ivory, manches: navy, bords: navy, col: navy, boutons: ivory, tissu: "coton", ecusson: true,
    couches: [
      ["empiecement", { bas: -0.06, forme: "droit", teinte: navy, lisere: red, large: 0.009 }],
      ["brassard", { a: 0.42, large: 0.02, lisere: ivory }],
      ["mots", { texte: "FF PASTAGA", piece: "dos", y: 0.09, large: 0.27, haut: 0.05, teinte: navy }],
      ["mots", { texte: "& JEU PROVENÇAL", piece: "dos", y: 0.133, large: 0.2, haut: 0.022, teinte: red }],
    ],
  },
  "fede-tshirt": {
    coupe: "tshirt", fond: red, manches: red, bords: red, col: navy, tissu: "sport", ecusson: true,
    couches: [
      ["diagonale", { teinte: navy, lisere: ivory, large: 0.1, y: 0.13, pieces: ["devant"] }],
      ["brassard", { a: 0.62, large: 0.022, lisere: ivory }],
      ["mots", { texte: "FF PASTAGA", piece: "dos", y: 0.06, large: 0.27, haut: 0.05, teinte: ivory }],
    ],
  },
  "ms-polo": {
    coupe: "polo-court", prenom: { y: -0.03 }, fond: "#f6f5f1", manches: "#f6f5f1", bords: marine, col: marine, boutons: marine, tissu: "coton",
    couches: [
      ["bandes", { bandes: [[0.075, 0.075, marine], [0.156, 0.011, red]] }],
      ["brassard", { a: 0.4, large: 0.02 }],
      ["logo", { marque: "ms-pastaga", piece: "devant", x: 0.085, y: 0.0, large: 0.09, teinte: marine }],
      ["logo", { marque: "ms-pastaga", piece: "dos", y: 0.0, large: 0.17, teinte: marine }],
    ],
  },
  "ms-veste": {
    coupe: "veste", doublure: marine, fond: marine, manches: "#5d6675", bords: marine, col: marine, zip: "#f6f5f1", dents: marine, tissu: "sport",
    couches: [
      ["lampas", { teintes: ["#f6f5f1"], large: 0.014 }],
      ["flancs", { teinte: "equipe", large: 0.035 }],
      ["logo", { marque: "ms-pastaga", piece: "devant", x: 0.085, y: 0.0, large: 0.09, teinte: "#f6f5f1" }],
      ["logo", { marque: "ms-pastaga-rond", piece: "dos", y: 0.1, large: 0.25, teinte: "#f6f5f1" }],
    ],
  },
  "elderape-veste": {
    coupe: "veste", prenom: { y: 0.18 }, dos: 1.205, doublure: "#17191d", fond: "#17191d", manches: "#17191d", bords: "#17191d", col: "#dfe64a", zip: "#dfe64a", dents: "#17191d", tissu: "sport",
    couches: [
      ["empiecement", { bas: -0.02, dos: 0.0, forme: "biais", teinte: "#dfe64a", lisere: "#8b9099" }],
      ["arcs", { teintes: ["#dfe64a"], a: 0.0, larges: [0.09] }],
      ["brassard", { a: 1.5, large: 0.03 }],
      ["logo", { marque: "elderape", piece: "devant", x: 0.085, y: 0.075, large: 0.09, teinte: "#f6f5f1" }],
      ["logo", { marque: "elderape", piece: "dos", y: 0.13, large: 0.2, teinte: "#f6f5f1" }],
    ],
  },
  "elderape-tshirt": {
    coupe: "tshirt", fond: "#dfe64a", manches: "#17191d", bords: "#17191d", col: "#17191d", tissu: "sport",
    couches: [
      ["bandes", { bandes: [[0.19, 0.02, "#17191d"], [0.225, 0.035, "#17191d"], [0.275, 0.3, "#17191d"]] }],
      ["brassard", { a: 0.62, large: 0.022 }],
      ["logo", { marque: "elderape", piece: "devant", y: 0.06, large: 0.2, teinte: "#17191d" }],
      ["logo", { marque: "elderape", piece: "dos", y: 0.0, large: 0.16, teinte: "#17191d" }],
    ],
  },
  "obtus-tshirt": {
    coupe: "tshirt", fond: "#1b1d22", manches: "#1b1d22", bords: "#1b1d22", col: "#1b1d22", tissu: "jersey",
    couches: [
      ["brassard", { a: 0.62, large: 0.02 }],
      ["logo", { marque: "obtus", piece: "devant", y: 0.06, large: 0.25 }],
      ["logo", { marque: "obtus", piece: "dos", y: -0.03, large: 0.11 }],
    ],
  },
  "obtus-polo": {
    coupe: "polo-court", fond: "#ecc52c", manches: "#1b1d22", bords: "#1b1d22", col: "#1b1d22", boutons: "#1b1d22", tissu: "coton",
    couches: [
      ["brassard", { a: 0.42, large: 0.02 }],
      ["bandes", { bandes: [[0.2, 0.012, "#1b1d22"], [0.225, 0.4, "#1b1d22"]] }],
      ["logo", { marque: "obtus", piece: "devant", x: 0.085, y: 0.0, large: 0.08 }],
      ["logo", { marque: "obtus", piece: "dos", y: 0.03, large: 0.2 }],
    ],
  },
  "obtus-veste": {
    coupe: "veste", doublure: "#c8333a", fond: "#4d535c", manches: "#24272d", bords: "#24272d", col: "#24272d", zip: "#24272d", dents: "#ecc52c", tissu: "sport",
    couches: [
      ["empiecement", { bas: -0.045, forme: "droit", teinte: "#24272d", lisere: "#ecc52c", large: 0.006 }],
      ["brassard", { a: 1.5, large: 0.03 }],
      ["logo", { marque: "obtus", piece: "devant", x: 0.085, y: 0.025, large: 0.075 }],
      ["logo", { marque: "obtus", piece: "dos", y: 0.08, large: 0.2 }],
    ],
  },
  "shiltonton-zippe": {
    coupe: "zippe", fond: "#e9e0cc", manches: "#e9e0cc", bords: "#2c3d66", capuche: "#e9e0cc", cordons: "#2c3d66", zip: "#2c3d66", dents: "#c9ccd6", tissu: "molleton",
    couches: [
      ["brassard", { a: 0.62, lisere: "#2c3d66" }],
      ["logo", { marque: "shiltonton", piece: "devant", x: 0.085, y: 0.01, large: 0.09, teinte: "#2c3d66" }],
      ["logo", { marque: "shiltonton-dos", piece: "dos", y: 0.16, large: 0.25, teinte: "#2c3d66" }],
    ],
  },
  "petard-barres": {
    sous: 0.085, coupe: "tshirt", fond: "#f3f2ee", manches: "#f3f2ee", bords: "#f3f2ee", col: "#f3f2ee", tissu: "jersey",
    couches: [
      ["brassard", { a: 0.62, large: 0.02 }],
      ["traits", { traits: [[-0.105, 0.028, 0.062, 0.011, "#2f6a94"], [0.043, 0.028, 0.062, 0.011, "#d2574a"]] }],
      ["mots", { texte: "CLUB", piece: "devant", y: 0.005, large: 0.13, haut: 0.034, teinte: "#4b5260" }],
      ["mots", { texte: "PÉTARD", piece: "devant", y: 0.064, large: 0.2, haut: 0.036, teinte: "#4b5260" }],
      ["logo", { marque: "club-petard", piece: "dos", y: 0.09, large: 0.25, teinte: "#4b5260" }],
    ],
  },
  "fer-zippe": {
    coupe: "zippe", fond: "#c4203a", manches: "#c4203a", bords: "#b51c34", capuche: "#c4203a", cordons: "#f3eee0", zip: "#a3182e", dents: "#d9dce0", tissu: "molleton",
    couches: [
      ["brassard", { a: 1.5, lisere: ivory }],
      ["logo", { marque: "au-fer", piece: "devant", x: 0.085, y: 0.0, large: 0.09, teinte: "#f6f5f1" }],
      ["logo", { marque: "au-fer", piece: "dos", y: 0.16, large: 0.24, teinte: "#f6f5f1" }],
    ],
  },
  "decathlong-veste": {
    coupe: "veste", doublure: "#cfcdc6", fond: "#8f979e", manches: "#8f979e", bords: "#4d565f", col: "#4d565f", zip: "#4d565f", dents: "#e9e7e0", tissu: "sport",
    couches: [
      ["empiecement", { bas: -0.03, forme: "courbe", teinte: "#e9e7e0", lisere: "#4d565f", large: 0.005 }],
      ["flancs", { teinte: "equipe", large: 0.035 }],
      ["logo", { marque: "decathlong", piece: "devant", x: 0.085, y: 0.055, large: 0.09, teinte: "#3643ba" }],
      ["logo", { marque: "decathlong", piece: "dos", y: 0.09, large: 0.2, teinte: "#3643ba" }],
    ],
  },
  // Without a brand
  chemise: {
    coupe: "chemise-longue", fond: "#f4f1e8", manches: "#f4f1e8", bords: "#f4f1e8", col: "#f4f1e8", boutons: "#8a6b4a", tissu: "coton",
    couches: [["raies", { teinte: "#8d9db8", pas: 0.0125 }], ["brassard", { a: 1.72, large: 0.022 }]],
  },
  travail: {
    coupe: "chemise-longue", fond: "#3a4a63", manches: "#3a4a63", bords: "#3a4a63", col: "#33425a", boutons: "#c9b48a", tissu: "toile",
    couches: [["usure", { teinte: "#8fa0b8" }], ["brassard", { a: 0.62, large: 0.03 }]],
  },
  carreaux: {
    coupe: "chemise-longue", fond: "#b63a33", manches: "#b63a33", bords: "#b63a33", col: "#b63a33", boutons: "#efe2c4", tissu: "coton",
    couches: [["carreaux", { teinte: "#2a1d20", pas: 0.062, fil: "#efe2c4" }], ["brassard", { a: 1.72, large: 0.024, lisere: "#efe2c4" }]],
  },
  vichy: {
    coupe: "chemise", fond: "#f6f3ea", manches: "#f6f3ea", bords: "#f6f3ea", col: "#f6f3ea", boutons: "#f6f3ea", tissu: "coton",
    couches: [["carreaux", { teinte: "#4f8a5b", pas: 0.026, part: 0.5, force: 0.6 }], ["brassard", { a: 0.62, large: 0.022, lisere: "#f6f3ea" }]],
  },
  diagonale: {
    coupe: "polo-court", fond: "#1f4f45", manches: "#1f4f45", bords: "#f3eee0", col: "#f3eee0", boutons: "#1f4f45", tissu: "coton",
    couches: [["diagonale", { teinte: "#f3eee0", lisere: "#e3b23c", large: 0.085, y: 0.09 }], ["brassard", { a: 0.42, large: 0.02 }]],
  },
  raye: {
    coupe: "polo-long", fond: "#e8dcc0", manches: "#e8dcc0", bords: "#7a2f3d", col: "#f6f3ea", boutons: "#7a2f3d", tissu: "coton",
    couches: [["rayures", { teinte: "#7a2f3d", pas: 0.11, part: 0.5, a: -0.0725, manches: 0.05 }], ["brassard", { a: 1.5, large: 0.026, lisere: "#f6f3ea" }]],
  },
  annees90: {
    coupe: "tshirt", fond: "#2e2350", manches: "#2e2350", bords: "#2e2350", col: "#e0468a", tissu: "sport",
    couches: [["formes", { teintes: ["#e0468a", "#37b8a4", "#f0c93f", "#f3eee0"], n: 311 }], ["brassard", { a: 0.62, large: 0.022, lisere: "#f3eee0" }]],
  },
};
// What each cut can do, for the ways to wear it (`porthaut` in lib/perso.mjs, lib/port-haut.js). `end`: where the sleeve stops, 1 at the
// elbow and 2 at the wrist, and `bare`: the same once it is up. A shirt sleeve is rolled up, a knitted one is pushed up.
const collared = { tucked: true, collar: true },
  pushed = { sleeves: { stop: 1.24, bare: 1.42 }, end: 1.93 },
  doable = {
    tshirt: { tucked: true }, marcel: { tucked: true }, bateau: { tucked: true, sleeves: { stop: 1.12, bare: 1.30 }, end: 1.72 },
    "polo-court": collared, "polo-long": { ...collared, ...pushed }, "polo-zip": collared,
    chemise: collared, "chemise-longue": { ...collared, sleeves: { rolled: true, stop: 1.26, bare: 1.26 }, end: 1.93 },
    sweat: pushed, capuche: pushed, zippe: pushed, veste: pushed,
  },
  asked = { rentre: ["tucked"], col: ["collar"], manches: ["sleeves"], rentrecol: ["tucked", "collar"], rentremanches: ["tucked", "sleeves"], colmanches: ["collar", "sleeves"], total: ["tucked", "collar", "sleeves"] };
const canDo = (haut) => (Object.hasOwn(habits, haut ?? "") && doable[habits[haut].coupe]) || {},
  // What `way` asks of a top, without what it cannot do.
  done = (haut, way) => (Object.hasOwn(asked, way ?? "") ? asked[way] : []).filter((one) => canDo(haut)[one]);
// The ways of a top, by name, the usual one first.
export const waysOf = (haut) => ["droit", ...Object.keys(asked).filter((way) => asked[way].every((one) => canDo(haut)[one]))];
// The one that shows: « La totale » on a T-shirt is only tucked in.
export const wayShown = (haut, way) => waysOf(haut).find((one) => (asked[one] ?? []).join() === done(haut, way).join());
// How `look` wears its top: { name, tucked, collar, sleeves, end }, or null as it falls.
export function wayOf(look) {
  const { haut, porthaut } = look?.tenue ?? {},
    did = done(haut, porthaut),
    can = canDo(haut);
  return did.length ? { name: did.join("+"), end: can.end, ...Object.fromEntries(did.map((one) => [one, can[one]])) } : null;
}
export const habitOf = (look) => (Object.hasOwn(habits, look?.tenue?.haut ?? "") ? habits[look.tenue.haut] : null);
// What each cloth does with the light: roughness, fluff on the edges, weave and its size.
export const tissus = {
  jersey: { roughness: 0.88, fluff: 0.45, weave: "maille", step: 150, force: 0.5 },
  molleton: { roughness: 0.95, fluff: 0.75, weave: "maille", step: 120, force: 0.55 },
  sport: { roughness: 0.62, fluff: 0.12, weave: "maille", step: 210, force: 0.28 },
  coton: { roughness: 0.86, fluff: 0.25, weave: "serge", step: 120, force: 0.3 },
  toile: { roughness: 0.92, fluff: 0.3, weave: "serge", step: 95, force: 0.55 },
  doudoune: { roughness: 0.42, fluff: 0, weave: "serge", step: 170, force: 0.12 },
};
// Under a badge on the heart, what is printed on the chest goes `sous` metres down (lib/peinture-habit.js).
// Where the words of a back start (`top`, in metres from the ground on the usual man), in which ink, and the plain cloth they need
// over a pattern (`patch`), where that pattern starts (`band`).
const busy = ["rayures", "fleurs", "carreaux", "formes", "diagonale", "bandes", "vague"],
  bright = (cloth) => { const n = parseInt(cloth.slice(1), 16); return 0.3 * (n >> 16) + 0.6 * ((n >> 8) & 255) + 0.1 * (n & 255) > 140; };
export function backCloth(haut) {
  const model = habits[haut];
  // The bands of those painted on the polo: a patch as soon as the words reach them.
  if (!model) return { top: 1.36, ink: "#eee5c8", patch: "#112542", band: { archipel: 1.36, calanque: 1.24, retro: 1.2, minuit: 1.19 }[haut] ?? 0 };
  const over = (model.couches ?? []).some(([kind, how]) => busy.includes(kind) && (how.pieces ?? ["dos"]).includes("dos")),
    yoke = (model.couches ?? []).find(([kind]) => kind === "empiecement")?.[1],
    low = yoke ? (yoke.dos ?? yoke.bas) : -1;
  return {
    top: ["capuche", "zippe"].includes(model.coupe) ? 1.2 : model.dos ?? Math.min(1.36, 1.27 - low),
    ink: model.nom ?? (bright(model.fond) ? "#16233f" : "#f3eee0"),
    patch: model.fond,
    band: over ? 2 : 0,
  };
}
