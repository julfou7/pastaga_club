// The aisles of the long rows of « Mon joueur » (app/Player.jsx): what a list of fifty is cut into. By the cut of the model
// first, so a new model joins its aisle by itself. `look`: the option drawn on the aisle. `cuts`: the `coupe` of the models,
// `ids`: what has no model of its own. Every option of the row is in one aisle, except the one that wears nothing.
import { habits } from "./garde-robe.mjs";
import { bottoms } from "./garde-robe-bas.mjs";
import { shoes, socks } from "./garde-robe-pieds.mjs";
import { glasses, hats } from "./garde-robe-tete.mjs";

const models = { haut: habits, bas: bottoms, pieds: shoes, chaussettes: socks, chapeau: hats, lunettes: glasses };
export const aisles = {
  haut: [
    { id: "tshirts", name: "T-shirts", look: "tshirt", cuts: ["tshirt", "bateau", "marcel"], ids: ["retro"] },
    { id: "polos", name: "Polos", look: "polo", cuts: ["polo-court", "polo-long", "polo-zip"], ids: ["polo", "calanque"] },
    { id: "sweats", name: "Sweats", look: "fede-sweat", cuts: ["capuche", "sweat", "zippe"] },
    { id: "vestes", name: "Vestes", look: "mistral", cuts: ["veste", "doudoune", "gilet"], ids: ["archipel", "minuit", "survet"] },
    { id: "chemises", name: "Chemises", look: "fleurs", cuts: ["chemise", "chemise-longue"] },
  ],
  bas: [
    { id: "shorts", name: "Shorts", look: "short", cuts: ["short"], ids: ["short"] },
    { id: "bermudas", name: "Bermudas", look: "bermuda", cuts: ["bermuda"], ids: ["bermuda"] },
    { id: "jupes", name: "Jupes", look: "jupe", cuts: ["jupe"] },
    { id: "pantalons", name: "Pantalons", look: "jean", cuts: ["pantalon", "cargo"] },
    { id: "joggings", name: "Joggings", look: "ms-jogging", cuts: ["jogging"] },
  ],
  pieds: [
    { id: "baskets", name: "Baskets", look: "montantes", cuts: ["basket", "montante"], ids: ["baskets"] },
    { id: "course", name: "Course", look: "ms-course", cuts: ["course"] },
    { id: "espadrilles", name: "Espadrilles", look: "espadrilles", cuts: ["espadrille"], ids: ["bouliste"] },
    { id: "mocassins", name: "Mocassins", look: "mocassins", cuts: ["mocassin", "charentaise"] },
    { id: "claquettes", name: "Claquettes", look: "claquettes", cuts: ["claquette", "sandale"] },
  ],
  chaussettes: [
    { id: "basses", name: "Basses", look: "basses", cuts: ["socquette", "basse"], ids: ["basses"] },
    { id: "hautes", name: "Hautes", look: "hautes", cuts: ["haute"] },
  ],
  chapeau: [
    { id: "casquettes", name: "Casquettes", look: "casquette", cuts: ["casquette", "filet", "gavroche", "helice", "visiere"] },
    { id: "bobs", name: "Bobs", look: "bob", cuts: ["bob"] },
    { id: "bonnets", name: "Bonnets", look: "bonnet", cuts: ["bonnet", "pompon", "marin"] },
    { id: "paille", name: "Paille", look: "paille", cuts: ["paille", "canotier", "capeline", "sombrero"] },
    { id: "habilles", name: "Habillés", look: "feutre", cuts: ["feutre", "melon", "hautdeforme"] },
    { id: "autres", name: "Autres", look: "beret", cuts: ["beret", "bandana", "couronne", "toque"] },
  ],
  lunettes: [
    { id: "vue", name: "De vue", look: "vue", cuts: ["vue", "rondes", "lecture", "papillon", "carree", "octogone"] },
    { id: "soleil", name: "Soleil", look: "soleil", cuts: ["soleil", "aviateur", "epaisse", "mouche"] },
    { id: "sport", name: "Sport", look: "ms-sport", cuts: ["sport"] },
    { id: "fete", name: "Fête", look: "coeur", cuts: ["coeur", "etoile", "fleur", "pixels", "geante"] },
  ],
  coupe: [
    { id: "courtes", name: "Courtes", look: "court", ids: ["court", "degrade", "militaire", "brosse", "raie", "rideau", "gomine", "banane", "rockeur", "crete", "bol", "garconne"] },
    { id: "longues", name: "Longues", look: "long", ids: ["carre", "frange", "long", "ondulee", "ebouriffe", "mulet"] },
    { id: "bouclees", name: "Bouclées", look: "boucles", ids: ["boucles", "frisettes", "afro", "locks", "nattes"] },
    { id: "attachees", name: "Attachées", look: "queue", ids: ["queue", "frisee", "chignon", "chignonbas", "pompons", "tresse", "couettes"] },
    { id: "rasees", name: "À ras", look: "rase", ids: ["rase", "zero", "calvitie", "couronne", "chauve"] },
  ],
};
// The parody brands (docs/MARQUES.md), by the start of the ids.
const branded = /^(fede|ms|emesse|elderape|shiltonton|petard|fer|obtus|decathlong)(-|$)/;
const inside = (row, { cuts = [], ids = [] }, id) => ids.includes(id) || cuts.includes(models[row]?.[id]?.coupe);

export const aisleOf = (row, id) => aisles[row]?.find((one) => inside(row, one, id))?.id ?? null;
// What the menu shows of a row, or nothing for a short one: { id, name, look, tiles }, `look` for the aisles of a kind only. `tiles`: those of the row, with `goal` for
// what is still to win. « À moi » only while something is not theirs yet.
export function aislesOf(row, tiles) {
  if (!Object.hasOwn(aisles, row)) return [];
  const mine = tiles.filter((t) => !t.goal),
    brands = tiles.filter((t) => branded.test(t.id));
  return [
    { id: "tout", name: "Tout", tiles },
    ...(mine.length < tiles.length ? [{ id: "moi", name: "À moi", tiles: mine }] : []),
    ...aisles[row].map(({ id, name, look, ...one }) => ({ id, name, look, tiles: tiles.filter((t) => inside(row, one, t.id)) })),
    ...(brands.length ? [{ id: "marques", name: "Marques", tiles: brands }] : []),
  ].filter((one) => one.tiles.length);
}
// What is theirs first, then the rest, the closest to be won first. What cannot be won yet comes last.
const near = ({ goal }) => (goal.n ? goal.share : -1);
export const sorted = (tiles) => [...tiles.filter((t) => !t.goal), ...tiles.filter((t) => t.goal).sort((a, b) => near(b) - near(a))];
