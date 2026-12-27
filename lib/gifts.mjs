// Gifts earned only in the daily challenge and in the two campaigns: never for sale, only for show. What they are and
// what they ask is in lib/skins.mjs (`exclusive`). A gift waits in its parcel until the player opens it.
// Documented in docs/GAMEPLAY.md.
import { goalOf, isOwned, skins } from "./skins.mjs";

const s = (n) => (n > 1 ? "s" : "");
// Where the gifts of each mode come from, the shortest way first. `left`: what is still to do.
const modes = {
  defi: {
    from: "au défi du jour",
    left: {
      defi: (n) => `Encore ${n} défi${s(n)} à jouer`,
      situations: (n) => (n === 7 ? "Marque dans les 7 situations" : `Marque dans ${n} autre${s(n)} situation${s(n)}`),
    },
  },
  tir: { from: "au tir de précision", left: { campagne: (n) => `Encore ${n} niveau${n > 1 ? "x" : ""}` } },
  cent: {
    from: "aux 100 défis",
    left: { cent: (n) => `Encore ${n} défi${s(n)} à réussir`, stars: (n) => `Encore ${n} étoile${s(n)}` },
  },
};
// What was done to earn it, above the parcel.
const won = {
  defi: (n) => `${n} défis du jour joués`,
  situations: () => "Marqué dans les 7 situations",
  campagne: (n) => `Niveau ${n} du tir réussi`,
  cent: (n) => (n === 100 ? "Les 100 défis réussis" : `${n} défis réussis sur 100`),
  stars: () => "Les 200 étoiles",
};
export const wonText = ({ how: { kind, n } }) => won[kind](n);
export const fromOf = (mode) => modes[mode].from;
export const giftsOf = (mode, all = skins) =>
  Object.values(all).filter(({ exclusive, soon, how }) => exclusive && !soon && how && how.kind in modes[mode].left);
export const modeOf = (g) => (g?.defi ? "defi" : g?.tir?.level ? "tir" : g?.cent ? "cent" : null);
// Earned, still in its parcel. `opened`: ids already unwrapped on this device.
export const parcelsOf = (mode, { numbers, kept }, opened = [], all) =>
  giftsOf(mode, all).filter((one) => isOwned(one, numbers, kept) && !opened.includes(one.id));
// The closest one still to earn, or null.
export function nextGift(mode, { numbers, kept }, all) {
  const [best] = giftsOf(mode, all)
    .filter((one) => !isOwned(one, numbers, kept))
    .map((one) => ({ one, goal: goalOf(one, numbers) }))
    .sort((a, b) => b.goal.share - a.goal.share);
  return best ? { ...best, left: modes[mode].left[best.one.how.kind](best.goal.n - best.goal.now) } : null;
}
