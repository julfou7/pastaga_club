// The hats and glasses (art/lanceur/chapeaux.py and couvrechefs.py), and how each model is painted by lib/peinture-tete.js. The names are
// those of `chapeau` and `lunettes` in lib/perso.mjs. Only for show. Brands: docs/MARQUES.md.
// Hats. `coupe`: the file public/lanceur/coiffes/chapeau-<coupe>. `fond`: "choix" is the colour the player picked. `couches`: what is laid
// over, in order. Metres on the hat: `z` above its edge, 0 in the middle of the front.
const navy = "#16233f",
  noir = "#1b1d22",
  ivory = "#f3eee0",
  blanc = "#f6f5f1",
  red = "#c22a35",
  violet = "#5b36a8",
  paille = "#e3c27c";
export const hats = {
  casquette: { coupe: "casquette", fond: "choix", couches: [["logo", { marque: "obtus-lettres", z: 0.038, large: 0.08, teinte: "#25304f" }]] },
  bob: { coupe: "bob", fond: "choix", couches: [["logo", { marque: "obtus-lettres", z: 0.036, large: 0.088, teinte: "#25304f" }]] },
  beret: { coupe: "beret", fond: "choix", couches: [] },
  visiere: { coupe: "visiere", fond: "choix", couches: [["logo", { marque: "decathlong", z: 0.0185, large: 0.086, teinte: "#3643ba" }]] },
  // Not in the menu: for some players of the tournament.
  bandeau: { coupe: "bandeau", fond: "choix", couches: [["pagne", { teintes: ["#e9c93a", "#efe6cf"] }]] },
  bonnet: { coupe: "bonnet", fond: "choix", couches: [] },
  paille: { coupe: "paille", fond: paille, couches: [["ruban", { teinte: "#7b2f2a", haut: 0.024 }]] },
  canotier: { coupe: "canotier", fond: "#ead29a", couches: [["ruban", { teinte: navy, haut: 0.036, liseres: [red, ivory] }]] },
  capeline: { coupe: "capeline", fond: "#e9d3a4", couches: [["lisere", { bande: "bord", teinte: noir, large: 0.007 }], ["ruban", { teinte: noir, haut: 0.030 }]] },
  bandana: { coupe: "bandana", fond: red, couches: [["cachemire", { teintes: [ivory, "#3b1216"] }]] },
  helice: { coupe: "helice", fond: "#e6b93a", couches: [["pans", { teintes: [red, "#e6b93a", "#3f8f5a"] }], ["bande", { bande: "visiere", teinte: red }]] },
  couronne: { coupe: "couronne", couches: [] },
  gavroche: { coupe: "gavroche", fond: "#8a7a63", couches: [["carreaux", { teintes: ["#5d4f3e", "#b5763f"], pas: 0.042 }], ["bande", { bande: "visiere", teinte: "#7d6d57" }]] },
  marin: { coupe: "marin", fond: "#b8352f", couches: [] },
  // The brands of the game
  "decathlong-casquette": { coupe: "casquette", fond: "#8f979e", couches: [["bande", { bande: "visiere", teinte: "#4d565f" }], ["logo", { marque: "decathlong", z: 0.040, large: 0.086, teinte: "#3643ba" }]] },
  "obtus-filet": { coupe: "filet", fond: noir, couches: [["facade", { teinte: ivory }], ["bande", { bande: "visiere", teinte: noir }], ["logo", { marque: "obtus", z: 0.052, large: 0.100 }]] },
  "ms-casquette": { coupe: "casquette", fond: navy, couches: [["pans", { teintes: [navy, navy, "#5d6675"], cotes: true }], ["bande", { bande: "visiere", teinte: navy }], ["bord", { teinte: blanc, large: 0.0045 }], ["logo", { marque: "ms-pastaga", z: 0.042, large: 0.074, teinte: blanc }]] },
  "petard-filet": { coupe: "filet", fond: violet, couches: [["facade", { teinte: ivory }], ["bande", { bande: "visiere", teinte: violet }], ["logo", { marque: "club-petard", z: 0.050, large: 0.070, teinte: violet }]] },
  "fede-casquette": { coupe: "casquette", fond: navy, couches: [["bande", { bande: "visiere", teinte: navy }], ["bord", { teinte: red, large: 0.0045 }], ["ecusson", { z: 0.043, large: 0.050 }]] },
  "elderape-casquette": { coupe: "casquette", fond: noir, couches: [["pans", { teintes: [noir, noir, "#3d4148"], cotes: true }], ["bande", { bande: "visiere", teinte: "#dfe64a" }], ["logo", { marque: "elderape", z: 0.042, large: 0.082, teinte: blanc }]] },
  "fer-casquette": { coupe: "casquette", fond: "#2a2b2f", couches: [["bande", { bande: "visiere", teinte: red }], ["logo", { marque: "au-fer", z: 0.042, large: 0.092, teinte: red }]] },
  "shiltonton-casquette": { coupe: "casquette", fond: "#e7d9bb", couches: [["bande", { bande: "visiere", teinte: "#2c3d66" }], ["logo", { marque: "shiltonton-brode", z: 0.038, large: 0.080, teinte: "#2c3d66" }]] },
  "fleurs-bob": { coupe: "bob", fond: "#23483d", couches: [["fleurs", { petales: ["#e06a78", "#f0b35a", "#f3eee0"], feuilles: ["#3f7a57", "#5f9a5e", "#2f5f4c"], pas: 0.052, n: 1234 }]] },
  "ms-bob": { coupe: "bob", fond: blanc, couches: [["bande", { bande: "bord", teinte: navy }], ["logo", { marque: "ms-pastaga", z: 0.040, large: 0.070, teinte: navy }]] },
  "petard-bob": { coupe: "bob", fond: violet, couches: [["bande", { bande: "bord", teinte: "#48298a" }], ["logo", { marque: "club-petard", z: 0.042, large: 0.064, teinte: ivory }]] },
  "elderape-visiere": { coupe: "visiere", fond: noir, couches: [["bande", { bande: "visiere", teinte: "#dfe64a" }], ["logo", { marque: "elderape", z: 0.0185, large: 0.074, teinte: blanc }]] },
  croupier: { coupe: "visiere", fond: "#1f5b45", couches: [["bande", { bande: "visiere", teinte: "#2f8f69" }]] },
  "fede-bonnet": { coupe: "pompon", fond: navy, couches: [["raies", { teintes: [ivory, red], bas: 0.066, large: 0.011 }], ["bande", { bande: "pompon", teinte: ivory }], ["ecusson", { bande: "revers", z: 0.018, large: 0.032 }]] },
  "obtus-bonnet": { coupe: "bonnet", fond: noir, couches: [["bande", { bande: "revers", teinte: noir }], ["logo", { bande: "revers", marque: "obtus", z: 0.018, large: 0.066 }]] },
  "fer-bandana": { coupe: "bandana", fond: "#24252a", couches: [["cachemire", { teintes: ["#b9bcc2", red] }]] },
};
// Which way a cap is worn: the same model, made three times.
export const ports = { droit: "", envers: "envers", travers: "travers" };
const turning = { casquette: { envers: "envers", travers: "travers" }, filet: { envers: "filetenvers", travers: "filettravers" } };
export const turns = (hat) => Object.hasOwn(turning, hats[hat]?.coupe ?? "");
export const hatFile = (hat, port) => (Object.hasOwn(hats, hat ?? "") ? (turning[hats[hat].coupe]?.[port] ?? hats[hat].coupe) : null);
// What goes down over the hair. A crown, a visor or a headband leave it as it is.
export const covers = (hat) => Object.hasOwn(hats, hat ?? "") && !["visiere", "bandeau", "couronne"].includes(hats[hat].coupe);

// Whether it has a brim all around: nothing of the hair may come out above it.
export const brimmed = (file) => ["bob", "paille", "canotier", "capeline"].includes(file);
// Behind, a tied tail goes out over a cap or a visor. Under anything else it would come through: hair tied low, or loose under the widest.
export function tailUnder(hat, port) {
  const file = hatFile(hat, port);
  if (!covers(hat) || ["casquette", "filet", "helice"].includes(file)) return null;
  return ["capeline", "envers", "filetenvers"].includes(file) ? "long" : "tresse";
}

// Glasses. `coupe`: the file public/lanceur/coiffes/lunettes-<coupe>. `monture`, `branches`: their colours, `verres`: that of the lenses, and
// `force` how dark they are.
export const glasses = {
  vue: { coupe: "vue", monture: "choix" },
  rondes: { coupe: "rondes", monture: "choix" },
  soleil: { coupe: "soleil", monture: "choix" },
  aviateur: { coupe: "aviateur", monture: "#c9a24a", verres: "#3c3a24", force: 0.78 },
  coeur: { coupe: "coeur", monture: "#c22a35", verres: "#5a1722", force: 0.72 },
  lecture: { coupe: "lecture", monture: "#a9823c" },
  "decathlong-soleil": { coupe: "sport", monture: "#3a3f47", branches: "#8f979e", verres: "#23262c", force: 0.9 },
  papillon: { coupe: "papillon", monture: "#7a2f3d", verres: "#efe0d2", force: 0.12 },
  "obtus-soleil": { coupe: "epaisse", monture: noir, branches: "#e9b838", verres: "#17181c", force: 0.88 },
  "ms-sport": { coupe: "sport", monture: blanc, branches: navy, verres: "#24406e", force: 0.86 },
  mouche: { coupe: "mouche", monture: "#6b3d22", verres: "#6f4322", force: 0.62 },
  "elderape-sport": { coupe: "sport", monture: noir, branches: "#dfe64a", verres: "#a3702a", force: 0.80 },
  "petard-etoile": { coupe: "etoile", monture: violet, verres: "#2f1d55", force: 0.66 },
  "shiltonton-soleil": { coupe: "epaisse", monture: "#5c3520", branches: "#8a5a30", verres: "#35512f", force: 0.80 },
  comptable: { coupe: "carree", monture: "#2b2d33" },
  "ms-vue": { coupe: "carree", monture: navy, branches: blanc },
  "fede-vue": { coupe: "carree", monture: navy, branches: red },
  "shiltonton-vue": { coupe: "octogone", monture: "#c9a24a", branches: "#5c3520", verres: "#efe0d2", force: 0.12 },
  "decathlong-vue": { coupe: "vue", monture: "#6c757e" },
  octogonales: { coupe: "octogone", monture: "#b9793f", verres: "#8a3f58", force: 0.55 },
  "elderape-soleil": { coupe: "soleil", monture: "#dfe64a", verres: "#1d1f24", force: 0.88 },
  "fer-soleil": { coupe: "epaisse", monture: "#3a3b40", branches: red, verres: "#17181c", force: 0.86 },
  "obtus-sport": { coupe: "sport", monture: noir, branches: "#e9b838", verres: "#b98a1c", force: 0.82 },
  "petard-fleur": { coupe: "fleur", monture: violet, verres: "#d9a62a", force: 0.55 },
  marguerite: { coupe: "fleur", monture: blanc, verres: "#e0a92a", force: 0.78 },
  pixels: { coupe: "pixels", monture: "#15161a", verres: "#15161a", force: 0.93 },
  geantes: { coupe: "geante", monture: "#d6456f", verres: "#5a1f3a", force: 0.5 },
  "rondes-vertes": { coupe: "rondes", monture: "#b8bcc2", verres: "#1f4a38", force: 0.82 },
  "mouches-star": { coupe: "mouche", monture: blanc, verres: "#6a2f52", force: 0.72 },
  "aviateur-nuit": { coupe: "aviateur", monture: "#3a3f47", verres: "#d9b23a", force: 0.45 },
  "lecture-tata": { coupe: "lecture", monture: "#b03a52" },
  "sport-1987": { coupe: "sport", monture: "#e85fa0", branches: "#4fc3a1", verres: "#4a2f6a", force: 0.84 },
  "fede-aviateur": { coupe: "aviateur", monture: "#c3c7cc", branches: navy, verres: "#1b2a4d", force: 0.86 },
};
export const glassesFile = (name) => (Object.hasOwn(glasses, name ?? "") ? glasses[name].coupe : null);
// Whether the colour the player picks shows on it.
export const tintedHead = (model) => JSON.stringify(model).includes('"choix"');
