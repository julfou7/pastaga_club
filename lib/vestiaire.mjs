// Rendering capabilities are separate from ownership. Keys are saved by perso.mjs.
import { groups, hides, offered } from "./perso.mjs";
import { skins } from "./skins.mjs";
import { habits } from "./garde-robe.mjs";

// Trousers, made out of the shorts by lib/club-kit.js.
export const isLong = (bas) => ["jean", "survet"].includes(bas);
export const panels = { polo: 0, mariniere: 4, retro: 5, calanque: 6, mistral: 7, archipel: 8, minuit: 9, survet: 10 };
export const cuts = { court: "crop", brosse: "crop", raie: "side", boucles: "curl", carre: "bob", chignon: "high", banane: "wave" };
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
          model: !hides(slot, key, offered) ? "essayage" : "à compléter",
        })),
  ),
  ...Object.values(skins).map((o) => ({
    ...o,
    route: o.exclusive ? "Cadeau" : routeOf(o.how),
    model: o.soon ? "à produire" : "équipement",
  })),
];
export function outfit(look) {
  const panel = Object.hasOwn(habits, look.haut) ? 0 : (panels[look.haut] ?? 0);
  return {
    ...look,
    panel,
    jacket: panel >= 7,
    trousers: isLong(look.bas),
    // Remove only the visible cut. Taking the hat off restores the saved hair.
    cut: ["casquette", "bob", "visiere"].includes(look.chapeau) ? null : cuts[look.coupe],
  };
}
