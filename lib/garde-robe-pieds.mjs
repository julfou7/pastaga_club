// The shoes and socks with a shape of their own (art/lanceur/souliers.py), and how each model is painted on its pattern by
// lib/peinture-pieds.js. The names are those of `pieds` and `chaussettes` in lib/perso.mjs. Only for show. Brands: docs/MARQUES.md.
// `coupe`: the file public/lanceur/habits/pieds-<coupe> or chaussette-<coupe>. `fond`: "choix" is the colour the player picked.
// `bout`, `talon`, `oeillets`: the pieces sewn on the toes, the heel, and under the laces (or the top of a moccasin). `semelle`,
// `lisere`, `dessous`, `langue`, `lacets`, `doublure`, `bride`: the rest. `couches`: what is laid over, in order. Metres on the
// side of the shoe: `a` from its middle towards the toes, `z` above the sole.
const navy = "#16233f",
  noir = "#17191d",
  ivory = "#f3eee0",
  blanc = "#f6f5f1",
  gomme = "#b9854f",
  corde = "#d8b67c",
  red = "#c22a35",
  cuir = "#6b3d22";
export const shoes = {
  obtus: {
    coupe: "basket", fond: "#22252b", bout: noir, talon: noir, oeillets: noir, semelle: ivory, lisere: red, dessous: noir, langue: noir, lacets: ivory, doublure: "#5a1f26", tissu: "toile",
    couches: [["logo", { marque: "obtus", a: -0.012, z: 0.034, large: 0.082 }], ["patte", { teinte: "#e9b838" }]],
  },
  salle: {
    coupe: "basket", fond: "#e9e4d6", bout: "#cfc6b2", talon: "#3a6b52", oeillets: "#ded7c6", semelle: "#e6dcc3", lisere: "#3a6b52", dessous: gomme, langue: "#e4decf", lacets: "#d9d2c0", doublure: "#8d8a80", tissu: "cuir",
    couches: [["bandes", { teintes: ["#3a6b52", "#3a6b52"], large: 0.009, vide: 0.008 }], ["usure", {}]],
  },
  "decathlong-marche": {
    coupe: "course", fond: "#8f979e", bout: "#5d656d", talon: "#3a3f47", oeillets: "#5d656d", semelle: ivory, lisere: "#3a3f47", dessous: "#3a3f47", langue: "#5d656d", lacets: "#3a3f47", doublure: "#3a3f47", tissu: "toile",
    couches: [["vague", { teintes: ["#5d656d", "#e9e7e0"] }], ["logo", { marque: "decathlong", a: -0.03, z: 0.05, large: 0.062, teinte: blanc }]],
  },
  "ms-course": {
    coupe: "course", fond: navy, bout: "#0f1a30", talon: blanc, oeillets: "#0f1a30", semelle: blanc, lisere: "#5d6675", dessous: "#5d6675", langue: navy, lacets: blanc, doublure: "#5d6675", tissu: "toile",
    couches: [["eclair", { teinte: "#5d6675" }], ["logo", { marque: "ms-pastaga", a: -0.012, z: 0.040, large: 0.052, teinte: blanc }]],
  },
  "elderape-course": {
    coupe: "course", fond: noir, bout: "#2b2e34", talon: "#dfe64a", oeillets: "#2b2e34", semelle: "#f1f1ea", lisere: "#dfe64a", dessous: noir, langue: noir, lacets: "#dfe64a", doublure: "#4b4f57", tissu: "toile",
    couches: [["eclair", { teinte: "#dfe64a" }], ["logo", { marque: "elderape", a: -0.022, z: 0.046, large: 0.066, teinte: blanc }]],
  },
  fluo: {
    coupe: "course", fond: "#e85fa0", bout: "#f2e14c", talon: "#4fc3a1", oeillets: "#f2e14c", semelle: blanc, lisere: "#4fc3a1", dessous: "#f2e14c", langue: "#4fc3a1", lacets: "#f2e14c", doublure: "#4fc3a1", tissu: "toile",
    couches: [["vague", { teintes: ["#4fc3a1", "#f2e14c"] }]],
  },
  "fede-baskets": {
    coupe: "basket", fond: blanc, bout: blanc, talon: navy, oeillets: blanc, semelle: blanc, lisere: red, dessous: navy, langue: navy, lacets: blanc, doublure: navy, tissu: "cuir",
    couches: [["bandes", { teintes: [navy, red], large: 0.009, vide: 0.005, a: 0.045 }], ["ecusson", { a: -0.030, z: 0.042, large: 0.038 }]],
  },
  montantes: {
    coupe: "montante", fond: "choix", bout: ivory, talon: "choix", oeillets: "choix", semelle: ivory, lisere: red, dessous: gomme, langue: "choix", lacets: ivory, doublure: ivory, tissu: "toile",
    couches: [["pastille", { a: -0.062, z: 0.066, r: 0.017 }]],
  },
  "petard-montantes": {
    coupe: "montante", fond: "#5b36a8", bout: ivory, talon: "#482a88", oeillets: "#5b36a8", semelle: ivory, lisere: "#5b36a8", dessous: gomme, langue: "#5b36a8", lacets: ivory, doublure: "#e9dcf7", tissu: "toile",
    couches: [["logo", { marque: "club-petard", a: -0.045, z: 0.050, large: 0.058, teinte: ivory }]],
  },
  "fer-montantes": {
    coupe: "montante", fond: "#2a2b2f", bout: "#1b1c20", talon: "#1b1c20", oeillets: "#1b1c20", semelle: "#1b1c20", lisere: red, dessous: "#1b1c20", langue: "#2a2b2f", lacets: red, doublure: "#77797e", tissu: "cuir",
    couches: [["logo", { marque: "au-fer", a: -0.035, z: 0.048, large: 0.086, teinte: red }]],
  },
  espadrilles: { coupe: "espadrille", fond: "choix", bout: ivory, talon: "choix", semelle: corde, dessous: "#8a5c36", doublure: "#d9cfb8", tissu: "toile", couches: [] },
  catalanes: { coupe: "espadrille", fond: "#e8b93c", bout: ivory, talon: red, semelle: corde, dessous: "#8a5c36", doublure: "#d9cfb8", tissu: "toile", couches: [["rayures", { teintes: [red], large: 0.007, pas: 0.0165 }]] },
  "shiltonton-espadrilles": {
    coupe: "espadrille", fond: "#efe4cb", bout: "#4a5f94", talon: "#4a5f94", semelle: corde, dessous: "#8a5c36", doublure: "#d9cfb8", tissu: "toile",
    couches: [["logo", { marque: "shiltonton-brode", a: 0.006, z: 0.030, large: 0.066, teinte: "#4a5f94" }]],
  },
  mocassins: { coupe: "mocassin", fond: cuir, talon: "#5a321b", oeillets: cuir, semelle: "#33211a", dessous: "#8b5a34", doublure: "#c49a6c", bride: "#5a321b", tissu: "cuir", couches: [["patine", {}]] },
  bicolores: { coupe: "mocassin", fond: "#1b1a1c", talon: "#1b1a1c", oeillets: "#f1ead9", semelle: "#1b1a1c", dessous: "#8b5a34", doublure: "#c49a6c", bride: "#1b1a1c", tissu: "verni", couches: [] },
  "shiltonton-mocassins": {
    coupe: "mocassin", fond: "#2c3d66", talon: "#a9713f", oeillets: "#2c3d66", semelle: ivory, dessous: ivory, doublure: "#d9c7a3", bride: "#a9713f", tissu: "daim",
    couches: [["logo", { marque: "shiltonton", a: -0.02, z: 0.028, large: 0.05, teinte: "#d9c7a3" }]],
  },
  "ms-baskets": {
    coupe: "basket", fond: blanc, bout: blanc, talon: navy, oeillets: navy, semelle: blanc, lisere: red, dessous: gomme, langue: blanc, lacets: navy, doublure: navy, tissu: "cuir",
    couches: [["logo", { marque: "ms-pastaga", a: -0.018, z: 0.036, large: 0.058, teinte: navy }]],
  },
  "elderape-baskets": {
    coupe: "basket", fond: "#2b2e34", bout: noir, talon: "#dfe64a", oeillets: noir, semelle: "#dfe64a", lisere: noir, dessous: noir, langue: "#dfe64a", lacets: blanc, doublure: "#4b4f57", tissu: "toile",
    couches: [["logo", { marque: "elderape", a: -0.016, z: 0.038, large: 0.070, teinte: blanc }]],
  },
  "shiltonton-baskets": {
    coupe: "basket", fond: "#f1ead9", bout: "#f1ead9", talon: "#2c3d66", oeillets: "#a9713f", semelle: "#f1ead9", dessous: gomme, langue: "#f1ead9", lacets: "#f1ead9", doublure: "#a9713f", tissu: "cuir",
    couches: [["logo", { marque: "shiltonton-brode", a: -0.016, z: 0.038, large: 0.066, teinte: "#2c3d66" }]],
  },
  "petard-baskets": {
    coupe: "basket", fond: "#5b36a8", bout: ivory, talon: "#ffc940", oeillets: "#482a88", semelle: ivory, lisere: "#ffc940", dessous: gomme, langue: "#5b36a8", lacets: "#ffc940", doublure: "#e9dcf7", tissu: "toile",
    couches: [["logo", { marque: "club-petard", a: -0.020, z: 0.040, large: 0.054, teinte: ivory }]],
  },
  "peintre-baskets": {
    coupe: "basket", fond: "#e9e6dc", bout: "#dcd7c8", talon: "#dcd7c8", oeillets: "#dcd7c8", semelle: "#dcd7c8", dessous: "#8d8a80", langue: "#e9e6dc", lacets: "#cfc9b8", doublure: "#a9a698", tissu: "toile",
    couches: [["imprime", { motif: "taches", dessus: true, teintes: ["#5f8a5a", "#c9543f", "#e3b23c", "#3f7f8a", "#6a4a7d"], n: 110 }]],
  },
  "obtus-montantes": {
    coupe: "montante", fond: noir, bout: noir, talon: "#ecc52c", oeillets: noir, semelle: "#ecc52c", lisere: noir, dessous: noir, langue: "#ecc52c", lacets: "#ecc52c", doublure: "#5b5e66", tissu: "cuir",
    couches: [["logo", { marque: "obtus", a: -0.036, z: 0.050, large: 0.080 }]],
  },
  leopard: {
    coupe: "montante", fond: "#d3a663", bout: ivory, talon: noir, oeillets: "#d3a663", semelle: ivory, lisere: noir, dessous: gomme, langue: noir, lacets: noir, doublure: noir, tissu: "toile",
    couches: [["imprime", { motif: "leopard", teintes: ["#2a1c14", "#a8703a"], pas: 0.013 }]],
  },
  "obtus-course": {
    coupe: "course", fond: noir, bout: "#2b2e34", talon: "#ecc52c", oeillets: "#2b2e34", semelle: "#ecc52c", lisere: noir, dessous: noir, langue: noir, lacets: "#ecc52c", doublure: "#4b4f57", tissu: "toile",
    couches: [["vague", { teintes: ["#ecc52c", "#2b2e34"] }], ["logo", { marque: "obtus", a: -0.026, z: 0.050, large: 0.066 }]],
  },
  "fede-course": {
    coupe: "course", fond: blanc, bout: navy, talon: red, oeillets: navy, semelle: blanc, lisere: red, dessous: navy, langue: navy, lacets: blanc, doublure: navy, tissu: "toile",
    couches: [["eclair", { teinte: navy }], ["ecusson", { a: -0.026, z: 0.050, large: 0.034 }]],
  },
  "fer-course": {
    coupe: "course", fond: "#a3182e", bout: "#1b1c20", talon: "#1b1c20", oeillets: "#1b1c20", semelle: "#d9d9d6", lisere: "#1b1c20", dessous: "#1b1c20", langue: "#1b1c20", lacets: blanc, doublure: "#1b1c20", tissu: "toile",
    couches: [["eclair", { teinte: "#1b1c20" }], ["logo", { marque: "au-fer", a: -0.024, z: 0.050, large: 0.072, teinte: blanc }]],
  },
  marinieres: { coupe: "espadrille", fond: ivory, bout: navy, talon: navy, semelle: corde, dessous: "#8a5c36", doublure: "#d9cfb8", tissu: "toile", couches: [["rayures", { teintes: [navy], large: 0.006, pas: 0.0135 }]] },
  lavande: { coupe: "espadrille", fond: "#9a86b8", bout: "#5f7a4a", talon: "#5f7a4a", semelle: corde, dessous: "#8a5c36", doublure: "#d9cfb8", tissu: "toile", couches: [] },
  vernies: { coupe: "mocassin", fond: "#16151a", talon: "#16151a", oeillets: "#16151a", semelle: "#0f0e12", dessous: "#7b2727", doublure: "#7b2727", bride: "#2a2830", tissu: "verni", couches: [] },
  "daim-framboise": { coupe: "mocassin", fond: "#a63a5a", talon: "#8c2f4b", oeillets: "#a63a5a", semelle: ivory, dessous: gomme, doublure: "#e6c9a8", bride: "#8c2f4b", tissu: "daim", couches: [] },
  "charentaises-tata": { coupe: "charentaise", fond: "#7a5a8e", bout: "#f0dfe6", talon: "#6a4c7d", semelle: "#4a4038", dessous: "#5d5148", doublure: "#f0dfe6", tissu: "feutre", couches: [["carreaux", { teintes: ["#4a3459", "#f0b8c8"] }]] },
  "ms-claquettes": { coupe: "claquette", semelle: navy, dessous: "#0f1a30", bride: blanc, fond: ivory, tissu: "cuir", couches: [["marque", { marque: "ms-pastaga", large: 0.054, teinte: navy }]] },
  "elderape-claquettes": { coupe: "claquette", semelle: noir, dessous: "#24262b", bride: "#dfe64a", fond: ivory, tissu: "cuir", couches: [["marque", { marque: "elderape", large: 0.070, teinte: noir }]] },
  "decathlong-claquettes": { coupe: "claquette", semelle: "#5d656d", dessous: "#4b525a", bride: "#8f979e", fond: ivory, tissu: "cuir", couches: [["marque", { marque: "decathlong", large: 0.070, teinte: blanc }]] },
  claquettes: { coupe: "claquette", semelle: "#2b4f7c", dessous: "#24446c", bride: "#2b4f7c", fond: ivory, tissu: "cuir", couches: [["bandes", { bride: true, teintes: [ivory, ivory], large: 0.010, vide: 0.009 }]] },
  "obtus-claquettes": { coupe: "claquette", semelle: noir, dessous: "#24262b", bride: noir, fond: ivory, tissu: "cuir", couches: [["marque", { marque: "obtus", large: 0.074 }]] },
  "petard-claquettes": { coupe: "claquette", semelle: ivory, dessous: "#e3dcc9", bride: "#5b36a8", fond: ivory, tissu: "cuir", couches: [["marque", { marque: "club-petard", large: 0.054, teinte: ivory }]] },
  sandales: { coupe: "sandale", semelle: "#4a2d1a", dessous: "#a87444", bride: "#7a4a28", boucle: "#d8b458", fond: ivory, tissu: "cuir", couches: [["patine", {}]] },
  charentaises: { coupe: "charentaise", fond: "#8e2f2f", bout: "#e9dfc8", talon: "#7b2727", semelle: "#4a4038", dessous: "#5d5148", doublure: "#e9dfc8", tissu: "feutre", couches: [["carreaux", { teintes: ["#2c3b2f", "#e0c98f"] }]] },
};
// The socks: `couches` are heights from the top, in metres. `gauche`: what differs on the left foot.
export const socks = {
  socquettes: { coupe: "socquette", fond: "choix", couches: [] },
  hautes: { coupe: "haute", fond: "choix", couches: [] },
  rayees: { coupe: "haute", fond: ivory, couches: [["rayures", { teinte: red, large: 0.022, pas: 0.044 }]] },
  depareillees: { coupe: "haute", fond: "#d95f8c", couches: [["pois", { teinte: "#f7e3c0" }]], gauche: { fond: "#3f8f7a", couches: [["rayures", { teinte: "#f0c94a", large: 0.012, pas: 0.034 }]] } },
  losanges: { coupe: "haute", fond: "#6d7350", couches: [["losanges", { teintes: ["#a8493b", "#d9c7a3"] }]] },
  "ms-chaussettes": { coupe: "basse", fond: blanc, couches: [["logo", { marque: "ms-pastaga", z: 0.040, large: 0.036, teinte: navy }]] },
  "obtus-chaussettes": { coupe: "basse", fond: noir, couches: [["anneau", { teinte: red, z: 0.020, large: 0.006 }], ["logo", { marque: "obtus", z: 0.044, large: 0.046 }]] },
  "fede-chaussettes": { coupe: "haute", fond: navy, couches: [["anneau", { teinte: red, z: 0.040, large: 0.010 }], ["anneau", { teinte: ivory, z: 0.054, large: 0.010 }], ["ecusson", { z: 0.110, large: 0.040 }]] },
  "elderape-chaussettes": { coupe: "haute", fond: noir, couches: [["anneau", { teinte: "#dfe64a", z: 0.036, large: 0.024 }], ["anneau", { teinte: "#6b7078", z: 0.064, large: 0.005 }], ["logo", { marque: "elderape", z: 0.110, large: 0.060, teinte: blanc }]] },
  "shiltonton-chaussettes": { coupe: "haute", fond: "#e9e0cc", couches: [["anneau", { teinte: "#2c3d66", z: 0.036, large: 0.012 }], ["anneau", { teinte: red, z: 0.052, large: 0.005 }], ["logo", { marque: "shiltonton-brode", z: 0.105, large: 0.062, teinte: "#2c3d66" }]] },
  "fer-chaussettes": { coupe: "basse", fond: "#a3182e", couches: [["anneau", { teinte: noir, z: 0.018, large: 0.008 }], ["logo", { marque: "au-fer", z: 0.046, large: 0.050, teinte: blanc }]] },
  "decathlong-chaussettes": { coupe: "basse", fond: "#8f979e", couches: [["chine", {}], ["anneau", { teinte: "#3a3f47", z: 0.018, large: 0.008 }], ["logo", { marque: "decathlong", z: 0.044, large: 0.054, teinte: blanc }]] },
  "fede-blanches": { coupe: "haute", fond: blanc, couches: [["anneau", { teinte: navy, z: 0.036, large: 0.014 }], ["anneau", { teinte: red, z: 0.054, large: 0.007 }], ["ecusson", { z: 0.112, large: 0.042 }]] },
  "obtus-hautes": { coupe: "haute", fond: noir, couches: [["rayures", { teinte: "#ecc52c", large: 0.007, pas: 0.024, bas: 3 }], ["logo", { marque: "obtus", z: 0.135, large: 0.060 }]] },
  "ms-hautes": { coupe: "haute", fond: navy, couches: [["anneau", { teinte: blanc, z: 0.036, large: 0.012 }], ["anneau", { teinte: blanc, z: 0.056, large: 0.012 }], ["logo", { marque: "ms-pastaga", z: 0.120, large: 0.054, teinte: blanc }]] },
  cigales: { coupe: "haute", fond: "#d8c493", couches: [["semis", { motif: "cigale", teintes: ["#5a4a2c", "#8d7a4a"], pas: 0.040, n: 5 }]] },
  cochonnets: { coupe: "haute", fond: "#2f5a45", couches: [["semis", { motif: "boule", teintes: ["#aeb4ba", "#c9803c"], pas: 0.030, n: 7 }]] },
  olives: { coupe: "haute", fond: ivory, couches: [["semis", { motif: "olive", taille: 1.4, teintes: ["#5f6f35", "#8a9a6a"], pas: 0.038, n: 6 }]] },
  citrons: { coupe: "haute", fond: "#3a7f78", couches: [["semis", { motif: "citron", taille: 1.4, teintes: ["#f0cf3f", "#cfe0a0"], pas: 0.034, n: 6 }]] },
  sardines: { coupe: "haute", fond: navy, couches: [["semis", { motif: "sardine", teintes: ["#b9c6cf", "#6f8696"], pas: 0.024, n: 4 }]] },
  noel: { coupe: "haute", fond: "#a3222e", couches: [["jacquard", { teinte: ivory }]] },
  damier: { coupe: "haute", fond: ivory, couches: [["damier", { teinte: noir, n: 12 }]] },
  flammes: { coupe: "haute", fond: noir, couches: [["flammes", { teintes: ["#c22a35", "#e9a13a", "#f6dc6a"] }]] },
  laine: { coupe: "haute", fond: "#8d7f6c", couches: [["chine", { fort: true }], ["anneau", { teinte: "#5a3f2c", z: 0.040, large: 0.016 }], ["anneau", { teinte: ivory, z: 0.060, large: 0.006 }]] },
  trouees: { coupe: "haute", fond: "#d9d2c0", couches: [["chine", {}], ["trous", { fil: "#a8493b" }]] },
  arbitre: { coupe: "haute", fond: blanc, couches: [["raies", { teinte: noir, n: 14 }]] },
  "petard-chaussettes": { coupe: "haute", fond: ivory, couches: [["anneau", { teinte: "#5b36a8", z: 0.040, large: 0.018 }], ["logo", { marque: "club-petard", z: 0.115, large: 0.060, teinte: "#5b36a8" }]] },
};
const own = (list, id) => (Object.hasOwn(list, id ?? "") ? list[id] : null);
export const shoesOf = (look) => own(shoes, look?.tenue?.pieds);
export const socksOf = (look) => own(socks, look?.tenue?.chaussettes);
// Whether the colour the player picks shows on it.
export const tinted = (model) => JSON.stringify(model).includes('"choix"');
// What each one does with the light, beside the cloths of lib/garde-robe.mjs.
export const matieres = {
  toile: { roughness: 0.88, fluff: 0.15, weave: "serge", step: 60, force: 0.35 },
  cuir: { roughness: 0.52, fluff: 0, weave: "serge", step: 60, force: 0 },
  verni: { roughness: 0.2, fluff: 0, weave: "serge", step: 60, force: 0 },
  daim: { roughness: 0.95, fluff: 0.6, weave: "serge", step: 60, force: 0.1 },
  feutre: { roughness: 0.96, fluff: 0.9, weave: "maille", step: 40, force: 0.3 },
  maille: { roughness: 0.92, fluff: 0.35, weave: "maille", step: 1, force: 0 },
};
