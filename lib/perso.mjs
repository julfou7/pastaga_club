import { partners, sponsorGroups } from "./sponsors.mjs";
// The character of the player: everything that can be chosen, and what a choice is once written. Only for show: nothing
// here changes a throw. The names of the groups and of their options are also the names of the pieces in 3D
// (docs/PERSO-3D.md): never rename one, a device keeps them. Documented in docs/GAMEPLAY.md.
//
// `how`: how an option is won, { kind, n }. Without it, it is free from the start. The body, the face and the hair are
// always free: nobody has to win the right to look like themselves. What is won is judged by lib/skins.mjs.
import { goalOf, isOwned } from "./skins.mjs";

// The menu shows to everyone, and what is won is kept. Opened on 30 December 2026. To false, it only shows with the address
// `?essai=perso` (docs/PERSO-3D.md).
export const ready = true;
// The options that change nothing in 3D yet, as "haut:peignoir", or a whole group, as "haut", except the option it starts
// with. The menu never shows them. Once `ready`, nobody wears them either. A test compares this list with lib/people.mjs.
export const missing = [
  "age:jeune",
  "yeux", "regard", "sourcils", "bouche", "oreilles", "signe",
  "nez:retrousse", "nez:aquilin",
  "coupe:mulet",
  "haut:tshirt", "haut:marcel", "haut:chemise", "haut:fleurs", "haut:travail", "haut:costume", "haut:peignoir",
  "bas:jupe", "bas:toile", "bas:bain", "bas:velours",
  "pieds:espadrilles", "pieds:claquettes", "pieds:mocassins", "pieds:sandales", "pieds:charentaises", "pieds:palmes", "chaussettes", "chausscol",
  "chapeau:paille", "chapeau:bandana", "chapeau:canotier", "chapeau:capeline", "chapeau:helice", "chapeau:couronne",
  "lunettes:aviateur", "lunettes:coeur", "lunettes:plongee",
  "cou", "ceinture:banane", "humeur", "victoire",
];
export const hides = (group, id, { launched = ready, gone = missing } = {}) =>
  launched && (gone.includes(`${group}:${id}`) || (gone.includes(group) && id !== groups[group].first));
// What the menu offers, before `ready` too.
export const offered = { launched: true };
// Whether this device tries the menu: the address turns it on with `?essai=perso`, and off with `?essai=non`. Seen by
// nobody else.
export function onTrial(search, store) {
  try {
    const wish = new URLSearchParams(search).get("essai");
    if (wish === "perso") store.setItem("pc-essai", "perso");
    else if (wish === "non") store.removeItem("pc-essai");
    return store.getItem("pc-essai") === "perso";
  } catch {
    return false;
  }
}
const level = (n) => ({ kind: "level", n }),
  wins = (n) => ({ kind: "wins", n }), // online games won, with at least two people
  tir = (n) => ({ kind: "campagne", n }), // levels of the precision shooting campaign
  cent = (n) => ({ kind: "cent", n }), // « Les 100 défis » passed
  defi = (n) => ({ kind: "defi", n }), // days with the daily challenge played
  shop = { kind: "shop" }; // nothing is sold yet
const free = (list) => Object.fromEntries(Object.entries(list).map(([id, name]) => [id, { name }])),
  won = (list) => Object.fromEntries(Object.entries(list).map(([id, [name, how]]) => [id, { name, how }])),
  tints = (list) => Object.fromEntries(Object.entries(list).map(([id, [name, color]]) => [id, { name, color }]));

const hair = {
    noir: ["Noir", "#1b1716"],
    brun: ["Brun", "#3d2619"],
    chatain: ["Châtain", "#74513a"],
    miel: ["Blond foncé", "#a97a41"],
    blond: ["Blond", "#dcb364"],
    roux: ["Roux", "#b3511f"],
    sel: ["Poivre et sel", "#7d7a78"],
    blanc: ["Blanc", "#e9e5dc"],
    mer: ["Bleu Méditerranée", "#2a8fb8"],
    rose: ["Rose bonbon", "#e06a9a"],
  },
  // Clothes other than the top: none is the blue nor the orange of a team.
  cloth = tints({
    sable: ["Sable", "#c8b48a"],
    ecru: ["Écru", "#efe6cf"],
    kaki: ["Kaki", "#6f7350"],
    marine: ["Marine", "#25304f"],
    gris: ["Gris", "#8b8f94"],
    noir: ["Noir", "#26262a"],
    tomette: ["Tomette", "#8f4436"],
    lavande: ["Lavande", "#9a86c0"],
    menthe: ["Menthe à l’eau", "#5db58d"],
    citron: ["Citron", "#e9c93a"],
  });

// Each group is a line of choices. `tint`: the group of colours shown with it. `none`: the option that wears nothing.
export const groups = {
  ...sponsorGroups,
  base: { name: "Base", first: "homme", options: free({ homme: "Homme", femme: "Femme" }) },
  carrure: {
    name: "Carrure",
    first: "moyen",
    options: free({ sec: "Sec comme un sarment", mince: "Mince", moyen: "Moyenne", costaud: "Costaud", gourmand: "Bon vivant" }),
  },
  taille: { name: "Taille", first: "moyen", options: free({ petit: "Petit format", moyen: "Moyenne", grand: "Grande perche" }) },
  age: { name: "Âge", first: "adulte", options: free({ jeune: "La vingtaine", adulte: "La quarantaine", ancien: "Papé ou mamé" }) },
  peau: {
    name: "Peau",
    first: "p3",
    colours: true,
    options: tints({
      p1: ["Porcelaine", "#f8dccb"],
      p2: ["Claire", "#f2c9ae"],
      p3: ["Dorée", "#e3ad87"],
      p4: ["Hâlée", "#cf9468"],
      p5: ["Mate", "#b67a4e"],
      p6: ["Ambrée", "#9a6039"],
      p7: ["Brune", "#7b4a2c"],
      p8: ["Foncée", "#5c3520"],
      p9: ["Ébène", "#412618"],
      p10: ["Coup de soleil", "#e8897a"],
    }),
  },
  tete: { name: "Forme", first: "ovale", options: free({ ovale: "Ovale", ronde: "Ronde", carree: "Carrée", longue: "Longue", coeur: "En cœur" }) },
  yeux: { name: "Yeux", first: "amande", tint: "regard", options: free({ amande: "En amande", ronds: "Ronds", tombants: "Tombants", plisses: "Plissés", brides: "Bridés" }) },
  regard: {
    first: "brun",
    colours: true,
    options: tints({ noir: ["Noirs", "#1d1411"], brun: ["Bruns", "#5b3720"], noisette: ["Noisette", "#94682f"], vert: ["Verts", "#5f8a4a"], bleu: ["Bleus", "#3f83b8"], gris: ["Gris", "#8296a3"] }),
  },
  sourcils: { name: "Sourcils", first: "droits", options: free({ droits: "Droits", fins: "Fins", arques: "Arqués", epais: "Épais", broussaille: "En broussaille", mono: "Monosourcil" }) },
  nez: { name: "Nez", first: "droit", options: free({ droit: "Droit", retrousse: "Retroussé", long: "Long", aquilin: "Aquilin", large: "Large", patate: "En patate" }) },
  bouche: { name: "Bouche", first: "moyenne", options: free({ moyenne: "Moyenne", fine: "Fine", pleine: "Pleine", large: "Large", coin: "En coin" }) },
  oreilles: { name: "Oreilles", first: "moyennes", options: free({ moyennes: "Moyennes", petites: "Petites", grandes: "Bien décollées" }) },
  signe: { name: "Signes", first: "aucun", none: "aucun", options: free({ aucun: "Aucun", rousseur: "Taches de rousseur", grain: "Grain de beauté", rides: "Rides du sourire", joues: "Joues rouges", cicatrice: "Cicatrice" }) },
  coupe: {
    name: "Coupe",
    first: "court",
    tint: "cheveux",
    options: free({
      court: "Courte",
      rase: "Rasée",
      brosse: "En brosse",
      raie: "Raie sur le côté",
      banane: "Banane",
      boucles: "Bouclée",
      afro: "Afro",
      locks: "Locks",
      mulet: "Nuque longue",
      couronne: "Couronne de papé",
      chauve: "Crâne poli",
      carre: "Carré",
      long: "Longue",
      queue: "Queue de cheval",
      chignon: "Chignon",
      tresse: "Tresse",
    }),
  },
  cheveux: { first: "chatain", colours: true, options: tints(hair) },
  barbe: {
    name: "Barbe",
    first: "aucune",
    none: "aucune",
    tint: "poils",
    options: free({
      aucune: "Rasé de près",
      jours: "Trois jours",
      courte: "Courte",
      longue: "Longue",
      bouc: "Bouc",
      moustache: "Moustache",
      guidon: "Guidon",
      gauloise: "Gauloise",
      pattes: "Rouflaquettes",
    }),
  },
  poils: { first: "chatain", colours: true, options: tints(hair) },
  haut: {
    name: "Haut",
    first: "polo",
    team: true,
    options: {
      ...free({ polo: "Polo du club", calanque: "Polo Calanque", tshirt: "T-shirt", marcel: "Marcel" }),
      ...won({
        mistral: ["Veste Mistral", tir(3)],
        archipel: ["Sélection des Îles", { kind: "titres", n: 1 }],
        minuit: ["Finale Minuit", shop],
        mariniere: ["Marinière", level(2)],
        chemise: ["Chemise du dimanche", level(3)],
        fleurs: ["Chemise à fleurs", level(5)],
        travail: ["Veste de travail", tir(8)],
        survet: ["Survêtement de champion", wins(25)],
        retro: ["Maillot rétro", cent(30)],
        costume: ["Costume de finale", wins(100)],
        peignoir: ["Peignoir de boxeur", shop],
      }),
    },
  },
  bas: {
    name: "Bas",
    first: "bermuda",
    tint: "bascol",
    options: {
      ...free({ bermuda: "Bermuda", short: "Short", jean: "Jean", jupe: "Jupe" }),
      ...won({
        toile: ["Pantalon de toile", level(2)],
        bain: ["Short de bain", level(3)],
        survet: ["Bas de survêtement", wins(10)],
        velours: ["Velours de papé", cent(10)],
      }),
    },
  },
  bascol: { first: "sable", colours: true, options: cloth },
  pieds: {
    name: "Chaussures",
    first: "baskets",
    tint: "piedscol",
    options: {
      ...free({ baskets: "Baskets", espadrilles: "Espadrilles", bouliste: "Espadrilles du bouliste" }),
      ...won({
        obtus: ["Baskets OBTUS", partners.obtus.how],
        claquettes: ["Claquettes", level(2)],
        mocassins: ["Mocassins", level(4)],
        sandales: ["Sandales de curé", level(6)],
        charentaises: ["Charentaises", defi(7)],
        palmes: ["Palmes", shop],
      }),
    },
  },
  piedscol: { first: "ecru", colours: true, options: cloth },
  chaussettes: {
    name: "Chaussettes",
    first: "basses",
    none: "aucune",
    tint: "chausscol",
    options: { ...free({ basses: "Basses", aucune: "Sans", hautes: "Remontées" }), ...won({ rayees: ["Rayées", level(3)], depareillees: ["Dépareillées", defi(3)] }) },
  },
  chausscol: { first: "ecru", colours: true, options: cloth },
  chapeau: {
    name: "Chapeau",
    first: "aucun",
    none: "aucun",
    tint: "chapeaucol",
    options: {
      ...free({ aucun: "Tête nue", casquette: "Casquette", bob: "Bob" }),
      ...won({
        beret: ["Béret", level(2)],
        paille: ["Chapeau de paille", level(4)],
        visiere: ["Visière", tir(4)],
        bandana: ["Bandana", level(6)],
        canotier: ["Canotier", cent(20)],
        capeline: ["Capeline", wins(10)],
        helice: ["Casquette à hélice", defi(14)],
        couronne: ["Couronne du roi du carreau", tir(24)],
      }),
    },
  },
  chapeaucol: { first: "ecru", colours: true, options: cloth },
  lunettes: {
    name: "Lunettes",
    first: "aucune",
    none: "aucune",
    tint: "lunettescol",
    options: {
      ...free({ aucune: "Sans", vue: "De vue" }),
      ...won({
        rondes: ["Rondes", level(2)],
        soleil: ["De soleil", level(3)],
        aviateur: ["Aviateur", tir(12)],
        coeur: ["En cœur", defi(21)],
        plongee: ["Masque de plongée", shop],
      }),
    },
  },
  lunettescol: { first: "noir", colours: true, options: cloth },
  cou: {
    name: "Cou",
    first: "aucun",
    none: "aucun",
    options: {
      ...free({ aucun: "Rien" }),
      ...won({ serviette: ["Serviette", level(3)], foulard: ["Foulard", level(5)], sifflet: ["Sifflet d’arbitre", cent(50)], chaine: ["Chaîne en or", wins(50)], medaille: ["Médaille de Fanny", level(8)] }),
    },
  },
  poignet: {
    name: "Poignet",
    first: "aucun",
    none: "aucun",
    options: { ...free({ aucun: "Rien", bracelet: "Bracelet brésilien" }), ...won({ eponge: ["Bandeau éponge", level(4)], montre: ["Montre", level(5)], or: ["Montre en or", wins(75)] }) },
  },
  ceinture: {
    name: "Ceinture",
    first: "aucun",
    none: "aucun",
    options: {
      ...free({ aucun: "Rien", chiffon: "Chiffonnette" }),
      ...won({ banane: ["Banane", level(4)], metre: ["Mètre", level(7)], aimant: ["Ramasse-boules", tir(16)], sacoche: ["Sacoche en cuir", wins(25)] }),
    },
  },
  humeur: { name: "Humeur", first: "souriant", options: free({ souriant: "Souriant", concentre: "Concentré", ronchon: "Ronchon", malin: "Malin" }) },
  victoire: {
    name: "Victoire",
    first: "poings",
    options: {
      ...free({ poings: "Poings levés", baiser: "Baiser au public" }),
      ...won({ danse: ["Petite danse", level(5)], glissade: ["Glissade à genoux", wins(50)], sieste: ["Sieste", defi(30)], trompette: ["Trompette de Fanny", cent(100)] }),
    },
  },
};
// The tabs of the menu, and the groups each one opens.
export const tabs = {
  corps: { name: "Corps", groups: ["base", "carrure", "taille", "age", "peau"] },
  visage: { name: "Visage", groups: ["tete", "yeux", "sourcils", "nez", "bouche", "oreilles", "signe"] },
  poil: { name: "Cheveux", groups: ["coupe", "barbe"] },
  tenue: { name: "Tenue", groups: ["haut", "bas", "pieds", "chaussettes"] },
  plus: { name: "Accessoires", groups: ["chapeau", "lunettes", "cou", "poignet", "ceinture"] },
  sponsors: { name: "Sponsors", groups: Object.keys(sponsorGroups) },
  attitude: { name: "Attitude", groups: ["humeur", "victoire"] },
};

export const usual = Object.fromEntries(Object.entries(groups).map(([id, g]) => [id, g.first]));
const optionOf = (group, id) => (Object.hasOwn(groups, group) && typeof id === "string" && Object.hasOwn(groups[group].options, id) ? groups[group].options[id] : null);

// `facts`: { numbers, kept }, what the player did and earned for good (`earned` in app/Collection.jsx).
const itemOf = (group, id) => ({ id: `${group}:${id}`, how: groups[group].options[id].how });
export const has = (group, id, { numbers, kept }) => isOwned(itemOf(group, id), numbers, kept);
// What is still to do: see `goalOf` in lib/skins.mjs. Null for what is free.
export const goalFor = (group, id, { numbers }) => goalOf(itemOf(group, id), numbers);

// What the menu shows: the options of a group, and the groups of a tab that leave a choice, if only of a colour.
export const optionsIn = (group, state) => Object.entries(groups[group].options).filter(([id]) => !hides(group, id, state));
export const groupsIn = (tab, state) => tabs[tab].groups.filter((id) => optionsIn(id, state).length > 1 || (groups[id].tint && optionsIn(groups[id].tint, state).length > 1));
// A whole look, from what a device or the network says: anything unknown, or not won, is back to the usual.
export const lookOf = (said, facts, state) =>
  Object.fromEntries(
    Object.keys(groups).map((id) => [id, optionOf(id, said?.[id]) && !hides(id, said[id], state) && has(id, said[id], facts) ? said[id] : usual[id]]),
  );
// Only what differs from the usual: that is what is kept and sent.
export const shortLook = (look) => Object.fromEntries(Object.entries(look ?? {}).filter(([id, v]) => optionOf(id, v) && v !== usual[id]));
// The same, sent by a device or kept with an account: what has to be won is taken at its word, like the level, but nothing
// is sold yet. `base` is always told when it is known: an empty character is nobody's, not the usual one.
export const sentLook = (raw) => ({
  ...(optionOf("base", raw?.base) && { base: raw.base }),
  ...shortLook(Object.fromEntries(Object.entries(shortLook(raw)).filter(([id, v]) => !hides(id, v) && groups[id].options[v].how?.kind !== "shop"))),
});
// What a player brings to a game, or nothing while they have no character of their own.
export const wornLook = (kept, facts) => {
  if (!isLook(kept)) return {};
  const look = lookOf(kept, facts);
  return { perso: { base: look.base, ...shortLook(look) } };
};
export const isLook = (kept) => !!kept && typeof kept === "object" && !Array.isArray(kept);
// Someone at random, among what the player has. `draw`: a number from 0 to 1, for the tests.
export function anyLook(facts, draw = Math.random, state) {
  const look = {};
  for (const [id, { none, tint }] of Object.entries(groups)) {
    if (Object.hasOwn(sponsorGroups,id)) { look[id]="aucun"; continue; }
    const mine = optionsIn(id, state).map(([o]) => o).filter((o) => has(id, o, facts)),
      bare = none && !tint && draw() < 0.5;
    look[id] = bare ? none : mine[Math.floor(draw() * mine.length)];
  }
  // A beard goes with the hair, as it mostly does.
  look.poils = look.cheveux;
  return look;
}
// Someone new, for a player who has not chosen yet: only free pieces, that go together. A group left out keeps the usual.
// Repeated, an option comes up more often.
const some = (text) => text.split(" "),
  newcomer = {
    base: some("homme femme"),
    age: some("jeune jeune adulte adulte adulte ancien"),
    carrure: some("sec mince mince moyen moyen costaud gourmand"),
    taille: some("petit moyen moyen moyen grand"),
    peau: some("p1 p2 p2 p3 p3 p4 p4 p5 p6 p7 p8 p9"),
    tete: some("ovale ronde carree longue coeur"),
    yeux: some("amande amande ronds tombants plisses brides"),
    regard: some("noir brun brun noisette vert bleu gris"),
    nez: some("droit droit retrousse long aquilin large"),
    bouche: some("moyenne moyenne fine pleine large"),
    bascol: some("sable kaki marine gris noir tomette lavande menthe"),
    piedscol: some("sable ecru gris noir tomette menthe"),
    chapeau: some("aucun aucun aucun casquette bob"),
    chapeaucol: some("sable ecru kaki marine tomette lavande menthe citron"),
    lunettes: some("aucune aucune aucune vue"),
    lunettescol: some("noir tomette marine kaki"),
  },
  cuts = {
    homme: { jeune: some("court brosse raie boucles afro"), adulte: some("court rase brosse raie boucles chauve"), ancien: some("court raie couronne chauve") },
    femme: { jeune: some("carre long queue chignon boucles tresse afro"), adulte: some("court carre long queue chignon boucles"), ancien: some("court carre chignon boucles") },
  },
  beards = { jeune: some("aucune aucune jours courte"), adulte: some("aucune aucune jours courte longue bouc moustache"), ancien: some("aucune moustache courte longue") };
export function newLook(draw = Math.random) {
  const pick = (list) => list[Math.floor(draw() * list.length)],
    look = { ...usual };
  for (const id in newcomer) look[id] = pick(newcomer[id]);
  look.coupe = pick(cuts[look.base][look.age]);
  if (look.base === "homme") look.barbe = pick(beards[look.age]);
  const dark = ["p6", "p7", "p8", "p9"].includes(look.peau);
  look.cheveux = pick(look.age === "ancien" ? some("sel blanc blanc") : dark ? some("noir noir brun") : some("noir brun brun chatain chatain miel blond roux"));
  // A beard has the colour of the hair.
  look.poils = look.cheveux;
  // What has no model yet is not promised: it would change the face of someone the day it comes.
  for (const id in look) if (hides(id, look[id])) look[id] = usual[id];
  return look;
}
// What can be won, in the shape of the shared catalogue: ids are unique among boules, rings and clothes.
export const wardrobe = Object.fromEntries(
  Object.entries(groups).flatMap(([slot, { options }]) => Object.entries(options).flatMap(([id, { name, how }]) => (how ? [[`${slot}:${id}`, { id: `${slot}:${id}`, slot, name, how, ...((!ready || hides(slot, id)) && { soon: true }) }]] : []))),
);
