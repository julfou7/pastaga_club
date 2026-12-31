// The moustache that comes with each beard: `own`, it is part of the same piece. The others grow with a shaved lip, and
// theirs is a piece of its own. Used by lib/coiffe.js and the menu. Documented in docs/PERSO-3D.md.
export const lips = { jours: "own", courte: "own", longue: "own", bouc: "own", capitaine: "moustache", imperiale: "croc" };
export const hasLip = (beard) => Object.hasOwn(lips, beard);
// Whether the moustache is a piece that takes a colour of its own: not when it is part of the beard, nor when there is none.
export const ownLip = ({ barbe, moustache = "avec" }) => (moustache === "avec" ? hasLip(barbe) && lips[barbe] !== "own" : moustache !== "aucune");
