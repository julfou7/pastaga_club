// The workshop of the boules: what a boule is made of and what is cut into it, in five places. Only for show: nothing
// here changes a throw. What each one looks like: lib/gravure.js.
// The matter is a series of lib/collection.mjs, the rest is `work`:
//   { stries, poincon, nom, texte, repere, creux }, every part optional
// Trial, not offered to the players yet: https://github.com/julfou7/pastaga_club/issues/282

export const stries = {
  lisse: { name: "Lisse" },
  anneau: { name: "Un anneau fin" },
  double: { name: "Double sillon" },
  croix: { name: "Croix, quatre faces" },
  quadrillage: { name: "Quadrillage serré" },
  spirale: { name: "Spirale" },
  fer: { name: "Au fer" },
};
export const poincons = { trait: { name: "Trait simple" }, filet: { name: "Double filet" }, blason: { name: "Blason frappé" } };
// `most`: letters that fit.
export const noms = {
  initiales: { name: "Trois initiales", most: 3 },
  droit: { name: "Capitales droites", most: 8 },
  arc: { name: "En arc, façon usine", most: 8 },
  complet: { name: "Nom entier et poids", most: 16 },
};
export const reperes = { points: { name: "Points" }, traits: { name: "Traits" }, losanges: { name: "Losanges" }, romains: { name: "Chiffres romains" } };
export const creux = { nu: { name: "Métal nu" }, or: { name: "Doré", ink: "#ffcb45" }, noir: { name: "Noirci", ink: "#08080a" } };
