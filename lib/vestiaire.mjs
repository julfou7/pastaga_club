import { placements, sponsorOptions } from "./sponsors.mjs";
// Rendering capabilities are separate from ownership. Keys are saved by perso.mjs.
import { groups } from "./perso.mjs";
import { skins } from "./skins.mjs";

export const panels = { polo: 0, mariniere: 4, retro: 5, calanque: 6, mistral: 7, archipel: 8, minuit: 9, survet: 10 };
export const cuts = { court: "crop", brosse: "crop", raie: "side", boucles: "curl", carre: "bob", chignon: "high", banane: "wave" };
const fitted = {
  ...Object.fromEntries(Object.keys(placements).map(k=>[k,Object.keys(sponsorOptions)])),
  haut: Object.keys(panels),
  bas: ["bermuda", "short", "survet", "jean"],
  pieds: ["baskets", "bouliste", "obtus"],
  chapeau: ["aucun", "casquette", "bob", "visiere"],
  poignet: ["aucun", "bracelet", "eponge", "montre", "or"],
  ceinture: ["aucun", "chiffon", "metre", "aimant", "sacoche"],
  lunettes: ["aucune", "vue", "rondes", "soleil"],
  coupe: [...Object.keys(cuts), "chauve"],
  barbe: ["aucune", "moustache", "courte", "bouc"],
};
export const routeOf = (how) =>
  !how
    ? "Départ"
    : how.kind === "shop"
      ? "Premium"
      : ["titres", "finales"].includes(how.kind)
        ? "Tournoi"
        : ["campagne", "defi", "cent", "situations", "stars"].includes(how.kind)
          ? "Défis"
          : "Progression";
export const catalog = [
  ...Object.entries(groups).flatMap(([slot, g]) =>
    g.colours
      ? []
      : Object.entries(g.options).map(([key, o]) => ({
          ...o,
          slot,
          key,
          id: slot + ":" + key,
          route: routeOf(o.how),
          model: fitted[slot]?.includes(key) ? "essayage" : "à compléter",
        })),
  ),
  ...Object.values(skins).map((o) => ({
    ...o,
    route: o.exclusive ? "Cadeau" : routeOf(o.how),
    model: o.soon ? "à produire" : "équipement",
  })),
];
export function outfit(look) {
  const panel = panels[look.haut] ?? 0;
  return {
    ...look,
    panel,
    jacket: panel >= 7,
    trousers: ["jean", "survet"].includes(look.bas),
    // Remove only the visible cut. Taking the hat off restores the saved hair.
    cut: ["casquette", "bob", "visiere"].includes(look.chapeau) ? null : cuts[look.coupe],
  };
}
