// The shirt of the character, only for show: its colour is always the one of the team. How the name is printed on the back
// is in lib/lanceur.js. Documented in docs/GAMEPLAY.md.
// `named`: the first name of the player on the back.
export const shirts = {
  "maillot-club": { name: "Le polo du club", note: "Il a connu tous les lavages. Les tournois, un peu moins." },
  "maillot-prenom": {
    name: "Maillot de champion",
    note: "Ton prénom dans le dos. Plus moyen de dire que c’était un autre.",
    how: { kind: "titres", n: 1 },
    exclusive: true,
    named: true,
  },
};
export const isShirt = (id) => typeof id === "string" && Object.hasOwn(shirts, id);
// What is printed on the back of a player, or nothing.
export const printOf = (p) => (p && !p.bot && !p.kid && isShirt(p.maillot) && shirts[p.maillot].named ? p.name.trim() : "");
