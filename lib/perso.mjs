import { outfit } from "./tenues.mjs";
import { partners, sponsorGroups } from "./sponsors.mjs";
import { flocageGroups } from "./flocage.mjs";
// The character of the player: everything that can be chosen, and what a choice is once written. Only for show: nothing
// here changes a throw. The names of the groups and of their options are also the names of the pieces in 3D
// (docs/PERSO-3D.md): never rename one, a device keeps them. Documented in docs/GAMEPLAY.md.
//
// `how`: how an option is won, { kind, n }. Without it, it is free from the start. The body, the face and the hair are
// always free: nobody has to win the right to look like themselves. What is won is judged by lib/skins.mjs.
import { isLong } from "./garde-robe-bas.mjs";
import { goalOf, isOwned } from "./skins.mjs";

// The menu shows to everyone, and what is won is kept. Opened on 30 December 2026. To false, nothing is kept as won.
export const ready = true;
// The options that change nothing in 3D yet, as "haut:peignoir", or a whole group, as "haut", except the option it starts
// with. The menu never shows them. Once `ready`, nobody wears them either. A test compares this list with lib/people.mjs.
export const missing = [
  "age:jeune",
  "haut:costume", "haut:peignoir",
  "pieds:palmes", "chaussettes:aucune",
  "lunettes:plongee",
  "victoire",
];
export const hides = (group, id, { launched = ready, gone = missing } = {}) =>
  launched && (gone.includes(`${group}:${id}`) || (gone.includes(group) && id !== groups[group].first));
// What the menu offers, before `ready` too.
export const offered = { launched: true };
const level = (n) => ({ kind: "level", n }),
  wins = (n) => ({ kind: "wins", n }), // online games won, with at least two people
  tir = (n) => ({ kind: "campagne", n }), // levels of the precision shooting campaign
  cent = (n) => ({ kind: "cent", n }), // « Les 100 défis » passed
  defi = (n) => ({ kind: "defi", n }), // days with the daily challenge played
  xp = (n) => ({ kind: "xp", n }), // experience
  contrats = (n) => ({ kind: "contrats", n }), // contracts of the bar
  parties = (n) => ({ kind: "games", n }), // online games played to the end
  tirs = (n) => ({ kind: "hits", n }), // shots that hit, online
  carreaux = (n) => ({ kind: "carreaux", n }), // online
  fers = (n) => ({ kind: "fers", n }), // carreaux and palets, online
  etoiles = (n) => ({ kind: "stars", n }), // stars of « Les 100 défis »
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
  // Hair out of a bottle: the roots tell the truth.
  bleached = { decolore: ["Décoloré", "#ecdcb6"] },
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
  ...flocageGroups,
  base: { name: "Base", first: "homme", options: free({ homme: "Homme", femme: "Femme" }) },
  carrure: {
    name: "Carrure",
    first: "moyen",
    options: free({ sec: "Sec comme un sarment", mince: "Mince", moyen: "Moyenne", costaud: "Costaud", gourmand: "Bon vivant" }),
  },
  taille: { name: "Taille", first: "moyen", options: free({ petit: "Petit format", moyen: "Moyenne", grand: "Grande perche" }) },
  // How they stand while nothing happens (lib/allure.js). The throw is not changed.
  posture: { name: "Posture", first: "naturel", options: free({ naturel: "Naturelle", droit: "Bien droit", voute: "Épaules voûtées", dehanche: "Déhanché", menton: "Menton relevé" }) },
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
  bronzage: { name: "Bronzage", first: "aucun", none: "aucun", options: free({ aucun: "Aucune marque", teeshirt: "Marque du tee-shirt", lunettes: "Marque des lunettes", boulodrome: "Été au boulodrome" }) },
  tatouage: { name: "Tatouage", first: "aucun", none: "aucun", tint: "tatoulieu", options: free({ aucun: "Aucun", ancre: "Ancre", cigale: "Cigale", soleil: "Soleil", boules: "Boules croisées" }) },
  // Where it is: in words, not in colours.
  tatoulieu: { first: "brasdroit", options: free({ brasdroit: "Bras droit", brasgauche: "Bras gauche", molletdroit: "Mollet droit", molletgauche: "Mollet gauche" }) },
  tete: { name: "Visage", first: "ovale", options: free({ ovale: "Ovale", ronde: "Ronde", carree: "Carrée", longue: "Longue", coeur: "En cœur", rectangle: "Rectangulaire", losange: "En losange" }) },
  menton: { name: "Menton", first: "naturel", options: free({ naturel: "Naturel", fin: "Fin", large: "Large", fendu: "Fendu", galoche: "En galoche" }) },
  yeux: { name: "Yeux", first: "amande", tint: "regard", options: free({ amande: "En amande", ronds: "Ronds", tombants: "Tombants", plisses: "Mi-clos", brides: "Bridés", enfonces: "Enfoncés" }) },
  regard: {
    // Their own: those of the body.
    first: "siens",
    colours: true,
    options: tints({ siens: ["D’origine", "#b9a58c"], noir: ["Noirs", "#1d1411"], brun: ["Bruns", "#5b3720"], noisette: ["Noisette", "#94682f"], ambre: ["Ambre", "#c08a2e"], vert: ["Verts", "#5f8a4a"], bleu: ["Bleus", "#3f83b8"], gris: ["Gris", "#8296a3"], bleugris: ["Bleu-gris", "#6d8fae"], vairons: ["Vairons, bleu et brun", "#3f83b9"], vairons2: ["Vairons, vert et ambre", "#5f8a4b"] }),
  },
  sourcils: { name: "Sourcils", first: "droits", options: free({ droits: "Droits", fins: "Fins", arques: "Arqués", epais: "Épais", broussaille: "En broussaille", mono: "Monosourcil", encoche: "Avec une encoche" }) },
  nez: { name: "Nez", first: "droit", options: free({ droit: "Droit", retrousse: "Retroussé", long: "Long", aquilin: "Aquilin", large: "Large", patate: "En patate", busque: "Busqué", epate: "Épaté", trompette: "En trompette" }) },
  bouche: { name: "Bouche", first: "moyenne", options: free({ moyenne: "Moyenne", fine: "Fine", pleine: "Pleine", large: "Large", coin: "En coin" }) },
  oreilles: { name: "Oreilles", first: "moyennes", options: free({ moyennes: "Moyennes", petites: "Petites", longues: "Grandes", grandes: "Bien décollées" }) },
  signe: { name: "Signes", first: "aucun", none: "aucun", options: free({ aucun: "Aucun", rousseur: "Taches de rousseur", joues: "Joues rouges", rides: "Rides du sourire", grain: "Grain de beauté, joue gauche", graindroit: "Grain de beauté, joue droite", grainlevre: "Grain de beauté, près des lèvres", cicatrice: "Cicatrice au sourcil", pansement: "Pansement sur la joue", doigt: "Pansement au doigt" }) },
  coupe: {
    name: "Coupe",
    first: "court",
    tint: "cheveux",
    options: free({
      court: "Courte",
      degrade: "Dégradé",
      militaire: "Militaire",
      rase: "Rasée",
      zero: "Boule à zéro",
      brosse: "En brosse",
      raie: "Raie sur le côté",
      rideau: "Rideau",
      gomine: "Gominée",
      banane: "Banane",
      rockeur: "Grande banane",
      boucles: "Bouclée",
      frisettes: "Boucles folles",
      afro: "Afro",
      crete: "Crête",
      bol: "Coupe au bol",
      locks: "Locks",
      nattes: "Nattes collées",
      mulet: "Nuque longue",
      calvitie: "Un peu dégarnie",
      couronne: "Couronne de papé",
      chauve: "Crâne poli",
      garconne: "Garçonne",
      carre: "Carré",
      frange: "Carré à frange",
      long: "Longue",
      ondulee: "Ondulée",
      ebouriffe: "Mi-longue ébouriffée",
      queue: "Queue de cheval",
      frisee: "Queue frisée",
      chignon: "Chignon",
      chignonbas: "Chignon bas",
      pompons: "Deux pompons",
      tresse: "Tresse",
      couettes: "Couettes tressées",
    }),
  },
  cheveux: { first: "chatain", colours: true, options: tints({ ...hair, ...bleached }) },
  meche: {
    name: "Mèches",
    first: "aucune",
    none: "aucune",
    tint: "mechecol",
    options: free({ aucune: "Sans mèche", devant: "Mèche de devant", balayage: "Balayage", pointes: "Pointes colorées" }),
  },
  mechecol: { first: "blond", colours: true, options: tints({ ...Object.fromEntries(Object.entries(hair).filter(([id]) => !["brun", "sel"].includes(id))), decolore: ["Platine", bleached.decolore[1]], rouge: ["Rouge cerise", "#a81f33"], violet: ["Violet", "#7a45a8"], vert: ["Vert menthe", "#3f9f78"] }) },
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
      capitaine: "De capitaine",
      collier: "En collier",
      bouc: "Bouc",
      imperiale: "Impériale",
      pattes: "Rouflaquettes",
    }),
  },
  poils: { first: "chatain", colours: true, options: tints(hair) },
  moustache: {
    name: "Moustache",
    // The one that comes with the beard, if it has one: that of everybody before the moustache had a row of its own.
    first: "avec",
    tint: "moustachecol",
    options: free({
      avec: "Naturelle",
      aucune: "Lèvre rasée",
      fine: "Fine",
      moustache: "Classique",
      brosse: "En brosse",
      guidon: "Guidon",
      croc: "En croc",
      fer: "Fer à cheval",
      gauloise: "Gauloise",
    }),
  },
  moustachecol: { first: "pareil", colours: true, options: { pareil: { name: "Comme la barbe", color: null }, ...tints(hair) } },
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
        mariniere: ["Marinière", xp(1500)],
        chemise: ["Chemise du dimanche", xp(5500)],
        fleurs: ["Chemise à fleurs", xp(11000)],
        travail: ["Veste de travail", tir(14)],
        survet: ["Survêtement de champion", wins(40)],
        retro: ["Maillot rétro", cent(40)],
        costume: ["Costume de finale", wins(150)],
        peignoir: ["Peignoir de boxeur", shop],
        "fede-sweat": ["Sweat de la fédé", tir(20)],
        "emesse-sweat": ["Sweat MS Pastaga", wins(35)],
        "ms-tshirt": ["T-shirt MS Pastaga", wins(45)],
        "elderape-polo": ["Polo Eldérape", contrats(180)],
        "shiltonton-polo": ["Polo Shiltonton", wins(120)],
        "shiltonton-chemisette": ["Chemisette Shiltonton", tir(22)],
        "petard-port": ["T-shirt Vieux-Port", contrats(75)],
        "petard-sweat": ["Sweat Club Pétard", cent(60)],
        "petard-violet": ["T-shirt Club Pétard", xp(3200)],
        "fer-sweat": ["Sweat Au Fer", contrats(140)],
        "obtus-doudoune": ["Doudoune Obtus", cent(75)],
        carreaux: ["Chemise à carreaux", xp(6600)],
        "decathlong-veste": ["Coupe-vent Décathlong", contrats(55)],
        "obtus-tshirt": ["T-shirt Obtus", contrats(80)],
        vichy: ["Chemisette vichy", xp(8600)],
        "ms-polo": ["Polo MS Pastaga", wins(75)],
        raye: ["Polo de rugbyman", xp(10500)],
        "fede-tshirt": ["T-shirt de la fédé", tir(17)],
        "petard-barres": ["T-shirt Club Pétard à barres", contrats(115)],
        annees90: ["Maillot années 90", xp(13000)],
        "obtus-polo": ["Polo Obtus", contrats(145)],
        "fede-polo": ["Polo de la fédé", tir(18)],
        diagonale: ["Polo à écharpe", xp(15700)],
        "elderape-tshirt": ["T-shirt Eldérape", contrats(165)],
        "ms-veste": ["Veste MS Pastaga", wins(125)],
        "fer-zippe": ["Sweat zippé Au Fer", contrats(230)],
        "elderape-veste": ["Coupe-vent Eldérape", contrats(205)],
        "obtus-veste": ["Softshell Obtus", contrats(270)],
        "fede-veste": ["Veste de la fédé", tir(23)],
        "shiltonton-zippe": ["Sweat zippé Shiltonton", wins(180)],
        "petard-marcel": ["Débardeur Club Pétard", contrats(135)],
        "elderape-marcel": ["Débardeur Eldérape", wins(175)],
        "fede-marcel": ["Débardeur de la fédé", contrats(185)],
        "ms-zip": ["Polo zippé MS Pastaga", wins(165)],
        "obtus-zip": ["Polo zippé Obtus", contrats(195)],
        "elderape-zip": ["Polo zippé Eldérape", contrats(245)],
        "fer-gilet": ["Gilet Au Fer", contrats(255)],
        "fede-gilet": ["Gilet de la fédé", wins(155)],
        "shiltonton-gilet": ["Gilet Shiltonton", wins(190)],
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
        toile: ["Pantalon de toile", xp(10000)],
        bain: ["Short de bain", contrats(160)],
        survet: ["Bas de survêtement", wins(15)],
        velours: ["Velours de papé", cent(10)],
        "decathlong-short": ["Short Décathlong", contrats(50)],
        "ms-jogging": ["Jogging MS Pastaga", wins(65)],
        cargo: ["Pantalon cargo", xp(3900)],
        "obtus-short": ["Short Obtus", contrats(110)],
        "petard-bermuda": ["Bermuda Club Pétard", cent(70)],
        "elderape-pantalon": ["Pantalon Eldérape", xp(5000)],
        "fede-bermuda": ["Bermuda de la fédé", tir(15)],
        "fer-jogging": ["Jogging Au Fer", contrats(220)],
        "obtus-survet": ["Bas de survêt Obtus", wins(110)],
        "fede-pantalon": ["Pantalon de la fédé", tir(21)],
        "shiltonton-bermuda": ["Bermuda Shiltonton", wins(140)],
        "jupe-fleurs": ["Jupe à fleurs", contrats(125)],
        "fede-jupe": ["Jupe de la fédé", contrats(175)],
        kilt: ["Kilt du cousin", xp(19000)],
        "decathlong-jogging": ["Jogging Décathlong", parties(45)],
        "ms-short": ["Short MS Pastaga", parties(100)],
        "elderape-short": ["Short Eldérape", tirs(150)],
        "petard-jogging": ["Jogging Club Pétard", parties(180)],
        "rayures-bain": ["Short de bain rayé", carreaux(35)],
        madras: ["Bermuda madras", etoiles(100)],
        "jupe-jean": ["Jupe en jean", etoiles(125)],
        chasseur: ["Cargo de chasseur", tirs(400)],
        "ms-jupe": ["Jupe plissée MS Pastaga", carreaux(75)],
        "ms-bermuda": ["Bermuda MS Pastaga", wins(210)],
        "fede-short": ["Short de la fédé", contrats(215)],
        peintre: ["Pantalon de peintre", contrats(225)],
        "obtus-bermuda": ["Bermuda Obtus", tirs(550)],
        mariage: ["Pantalon de mariage", parties(200)],
        "shiltonton-pantalon": ["Pantalon Shiltonton", wins(230)],
        "fer-bermuda": ["Bermuda Au Fer", contrats(265)],
        rapiece: ["Jean rapiécé", contrats(280)],
        cuistot: ["Pantalon de cuistot", parties(300)],
      }),
    },
  },
  bascol: { first: "sable", colours: true, options: cloth },
  pieds: {
    name: "Chaussures",
    first: "baskets",
    tint: "piedscol",
    options: {
      ...free({ baskets: "Baskets", espadrilles: "Espadrilles", bouliste: "Espadrilles du bouliste", montantes: "Montantes en toile" }),
      ...won({
        obtus: ["Baskets OBTUS", partners.obtus.how],
        claquettes: ["Claquettes", xp(4400)],
        mocassins: ["Mocassins", xp(16500)],
        sandales: ["Sandales de curé", xp(22000)],
        charentaises: ["Charentaises", defi(7)],
        palmes: ["Palmes", shop],
        "decathlong-marche": ["Marche Décathlong", contrats(30)],
        "obtus-claquettes": ["Claquettes Obtus", wins(28)],
        catalanes: ["Espadrilles catalanes", cent(35)],
        "petard-montantes": ["Montantes Club Pétard", cent(45)],
        salle: ["Baskets de salle usées", contrats(95)],
        "ms-course": ["Course MS Pastaga", wins(85)],
        "fede-baskets": ["Baskets de la fédé", tir(17)],
        "petard-claquettes": ["Claquettes Club Pétard", defi(16)],
        fluo: ["Course fluo de tonton", xp(9500)],
        "elderape-course": ["Course Eldérape", contrats(170)],
        "shiltonton-espadrilles": ["Espadrilles Shiltonton", cent(85)],
        "fer-montantes": ["Montantes Au Fer", contrats(260)],
        bicolores: ["Mocassins bicolores", tir(23)],
        "shiltonton-mocassins": ["Mocassins Shiltonton", wins(170)],
        "ms-claquettes": ["Claquettes MS Pastaga", parties(110)],
        "decathlong-claquettes": ["Claquettes Décathlong", parties(135)],
        marinieres: ["Espadrilles marinières", cent(62)],
        lavande: ["Espadrilles lavande", defi(65)],
        "elderape-claquettes": ["Claquettes Eldérape", tirs(280)],
        "fede-course": ["Course de la fédé", tir(19)],
        "petard-baskets": ["Baskets Club Pétard", cent(88)],
        "ms-baskets": ["Baskets MS Pastaga", wins(205)],
        "charentaises-tata": ["Charentaises de tata", defi(90)],
        "obtus-montantes": ["Montantes Obtus", contrats(315)],
        "obtus-course": ["Course Obtus", tirs(580)],
        "daim-framboise": ["Mocassins framboise", xp(26000)],
        "peintre-baskets": ["Baskets de peintre", contrats(335)],
        "elderape-baskets": ["Baskets Eldérape", contrats(340)],
        vernies: ["Vernies de mariage", etoiles(190)],
        "fer-course": ["Course Au Fer", contrats(350)],
        "shiltonton-baskets": ["Baskets Shiltonton", wins(270)],
        leopard: ["Montantes léopard", carreaux(130)],
      }),
    },
  },
  piedscol: { first: "ecru", colours: true, options: cloth },
  chaussettes: {
    name: "Chaussettes",
    first: "basses",
    none: "aucune",
    tint: "chausscol",
    options: {
      ...free({ basses: "Basses", aucune: "Sans", hautes: "Remontées", socquettes: "Socquettes" }),
      ...won({
        rayees: ["Rayées", xp(13500)],
        depareillees: ["Dépareillées", defi(5)],
        "fede-chaussettes": ["Chaussettes de la fédé", tir(11)],
        "ms-chaussettes": ["Chaussettes MS Pastaga", wins(22)],
        losanges: ["Losanges de papé", xp(14200)],
        "petard-chaussettes": ["Chaussettes Club Pétard", cent(55)],
        "obtus-chaussettes": ["Chaussettes Obtus", contrats(130)],
        "decathlong-chaussettes": ["Chaussettes Décathlong", parties(75)],
        cochonnets: ["Boules et cochonnets", carreaux(42)],
        laine: ["Laine de mamé", fers(40)],
        olives: ["Olives", etoiles(75)],
        citrons: ["Citrons", cent(72)],
        "elderape-chaussettes": ["Chaussettes Eldérape", tirs(200)],
        damier: ["Damier", parties(220)],
        noel: ["De Noël", defi(60)],
        "shiltonton-chaussettes": ["Chaussettes Shiltonton", wins(195)],
        "obtus-hautes": ["Hautes Obtus", tirs(480)],
        "fede-blanches": ["Blanches de la fédé", tir(21)],
        sardines: ["Sardines", carreaux(90)],
        "ms-hautes": ["Hautes MS Pastaga", wins(220)],
        "fer-chaussettes": ["Chaussettes Au Fer", contrats(310)],
        arbitre: ["D’arbitre", contrats(320)],
        flammes: ["Flammes", tirs(850)],
        trouees: ["Trouées", parties(350)],
        cigales: ["Cigales", xp(29000)],
      }),
    },
  },
  chausscol: { first: "ecru", colours: true, options: cloth },
  chapeau: {
    name: "Chapeau",
    first: "aucun",
    none: "aucun",
    tint: "chapeaucol",
    options: {
      ...free({ aucun: "Tête nue", casquette: "Casquette", bob: "Bob", bonnet: "Bonnet" }),
      ...won({
        beret: ["Béret", xp(400)],
        paille: ["Chapeau de paille", xp(6200)],
        visiere: ["Visière", tir(4)],
        bandana: ["Bandana", contrats(250)],
        canotier: ["Canotier", cent(25)],
        capeline: ["Capeline", wins(20)],
        helice: ["Casquette à hélice", defi(14)],
        couronne: ["Couronne du roi du carreau", tir(24)],
        gavroche: ["Casquette de papé", xp(1900)],
        "ms-casquette": ["Casquette MS Pastaga", wins(12)],
        "decathlong-casquette": ["Casquette Décathlong", contrats(20)],
        croupier: ["Visière de croupier", cent(15)],
        marin: ["Bonnet de marin", xp(4700)],
        "fede-casquette": ["Casquette de la fédé", tir(9)],
        "petard-filet": ["Casquette à filet Club Pétard", contrats(45)],
        "obtus-filet": ["Casquette à filet Obtus", contrats(68)],
        "fede-bonnet": ["Bonnet de la fédé", tir(13)],
        "ms-bob": ["Bob MS Pastaga", wins(95)],
        "elderape-visiere": ["Visière Eldérape", contrats(100)],
        "petard-bob": ["Bob Club Pétard", cent(65)],
        "fleurs-bob": ["Bob à fleurs", xp(11700)],
        "obtus-bonnet": ["Bonnet Obtus", contrats(155)],
        "fer-bandana": ["Bandana Au Fer", cent(80)],
        "elderape-casquette": ["Casquette Eldérape", contrats(190)],
        "shiltonton-casquette": ["Casquette Shiltonton", wins(160)],
        "fer-casquette": ["Casquette Au Fer", contrats(240)],
        "decathlong-bob": ["Bob Décathlong", parties(90)],
        "bonnet-mame": ["Bonnet de mamé", fers(80)],
        "leopard-bob": ["Bob léopard", defi(55)],
        pasteque: ["Bob pastèque", carreaux(110)],
        sombrero: ["Sombrero", defi(75)],
        "obtus-bob": ["Bob Obtus", tirs(450)],
        "fede-bob": ["Bob de la fédé", contrats(305)],
        "ms-visiere": ["Visière MS Pastaga", wins(215)],
        melon: ["Chapeau melon", etoiles(180)],
        feutre: ["Feutre gris", xp(23000)],
        toque: ["Toque de cuistot", parties(325)],
        "elderape-bonnet": ["Bonnet Eldérape", tirs(750)],
        "fer-filet": ["Casquette à filet Au Fer", contrats(330)],
        "shiltonton-bonnet": ["Bonnet Shiltonton", wins(260)],
        hautdeforme: ["Haut-de-forme", carreaux(120)],
        routier: ["Casquette de routier", parties(375)],
        chasse: ["Casquette de chasseur", tirs(1000)],
        "shiltonton-feutre": ["Feutre Shiltonton", wins(250)],
      }),
    },
  },
  chapeaucol: { first: "ecru", colours: true, options: cloth },
  // Only for a cap: see `turns` in lib/garde-robe-tete.mjs.
  // Of the top: only what it can do is offered (`waysOf`, lib/garde-robe.mjs).
  porthaut: { name: "Façon de porter", first: "droit", options: free({ droit: "Comme il tombe", rentre: "Rentré", col: "Col relevé", manches: "Manches retroussées", rentrecol: "Rentré, col relevé", rentremanches: "Rentré, manches retroussées", colmanches: "Col relevé, manches retroussées", total: "La totale" }) },
  port: { name: "Façon de porter", first: "droit", options: free({ droit: "Visière devant", envers: "À l’envers", travers: "De travers" }) },
  lunettes: {
    name: "Lunettes",
    first: "aucune",
    none: "aucune",
    tint: "lunettescol",
    options: {
      ...free({ aucune: "Sans", vue: "De vue" }),
      ...won({
        rondes: ["Rondes", xp(2300)],
        soleil: ["De soleil", xp(8200)],
        aviateur: ["Aviateur", tir(12)],
        coeur: ["En cœur", defi(21)],
        "decathlong-soleil": ["Soleil Décathlong", contrats(35)],
        lecture: ["De lecture", xp(5850)],
        "obtus-soleil": ["Soleil Obtus", contrats(85)],
        papillon: ["Papillon de mamé", defi(25)],
        "ms-sport": ["Sport MS Pastaga", wins(105)],
        "fede-aviateur": ["Aviateur de la fédé", tir(19)],
        mouche: ["Grosses mouches", xp(17200)],
        "elderape-sport": ["Sport Eldérape", contrats(210)],
        "petard-etoile": ["Étoiles Club Pétard", cent(95)],
        "shiltonton-soleil": ["Soleil Shiltonton", wins(200)],
        comptable: ["De comptable", parties(150)],
        marguerite: ["Marguerites", defi(35)],
        "lecture-tata": ["De lecture de tata", defi(50)],
        "elderape-soleil": ["Soleil Eldérape", tirs(350)],
        geantes: ["Géantes", carreaux(60)],
        octogonales: ["Octogonales", etoiles(140)],
        "petard-fleur": ["Fleurs Club Pétard", etoiles(165)],
        "rondes-vertes": ["Rondes de rockeur", xp(21000)],
        "ms-vue": ["Vue MS Pastaga", wins(185)],
        "fede-vue": ["Vue de la fédé", contrats(275)],
        "aviateur-nuit": ["Aviateur de nuit", xp(24000)],
        pixels: ["Pixels", parties(275)],
        "fer-soleil": ["Soleil Au Fer", contrats(290)],
        "decathlong-vue": ["Vue Décathlong", contrats(295)],
        "obtus-sport": ["Sport Obtus", tirs(620)],
        "mouches-star": ["Mouches de star", carreaux(100)],
        "shiltonton-vue": ["Vue Shiltonton", wins(240)],
        "sport-1987": ["Sport de 1987", xp(27000)],
        plongee: ["Masque de plongée", shop],
      }),
    },
  },
  lunettescol: { first: "noir", colours: true, options: cloth },
  // The jewels are drawn by lib/bijoux.js.
  boucle: { name: "Boucles d’oreilles", first: "aucune", none: "aucune", tint: "bouclecote", options: { ...free({ aucune: "Sans", puce: "Puce" }), ...won({ anneau: ["Anneau", xp(7300)] }) } },
  bouclecote: { first: "deux", options: free({ deux: "Les deux", gauche: "À gauche", droite: "À droite" }) },
  cou: {
    name: "Cou",
    first: "aucun",
    none: "aucun",
    options: {
      ...free({ aucun: "Rien", cordon: "Cordon de lunettes" }),
      ...won({
        serviette: ["Serviette", contrats(25)], foulard: ["Foulard", contrats(120)], sifflet: ["Sifflet d’arbitre", cent(50)],
        chaine: ["Chaîne en or", wins(70)], cochonnet: ["Pendentif cochonnet", contrats(65)], cigale: ["Pendentif cigale", wins(135)], medaille: ["Médaille de Fanny", xp(28000)],
      }),
    },
  },
  poignet: {
    name: "Poignet",
    first: "aucun",
    none: "aucun",
    tint: "poignetcote",
    options: {
      ...free({ aucun: "Rien", bracelet: "Bracelet brésilien", festival: "Bracelets de festival" }),
      ...won({ eponge: ["Bandeau éponge", contrats(60)], digitale: ["Montre à quartz", contrats(70)], cuir: ["Montre en cuir", tir(6)], gourmette: ["Gourmette", { kind: "games", n: 120 }], montre: ["Montre en acier", xp(15000)], or: ["Montre en or", wins(80)] }),
    },
  },
  poignetcote: { first: "gauche", options: free({ gauche: "À gauche", droite: "À droite" }) },
  bague: { name: "Bague", first: "aucune", none: "aucune", options: { ...free({ aucune: "Sans", alliance: "Alliance" }), ...won({ chevaliere: ["Chevalière", defi(40)] }) } },
  ceinture: {
    name: "Ceinture",
    first: "aucun",
    none: "aucun",
    options: {
      ...free({ aucun: "Rien", chiffon: "Chiffonnette" }),
      ...won({ banane: ["Banane", contrats(90)], metre: ["Mètre", contrats(300)], aimant: ["Ramasse-boules", tir(18)], sacoche: ["Sacoche en cuir", wins(30)] }),
    },
  },
  humeur: { name: "Humeur", first: "souriant", options: free({ souriant: "Souriant", concentre: "Concentré", ronchon: "Ronchon", malin: "Malin", doute: "Dubitatif" }) },
  victoire: {
    name: "Victoire",
    first: "poings",
    options: {
      ...free({ poings: "Poings levés", baiser: "Baiser au public" }),
      ...won({ danse: ["Petite danse", contrats(200)], glissade: ["Glissade à genoux", wins(90)], sieste: ["Sieste", defi(30)], trompette: ["Trompette de Fanny", cent(90)] }),
    },
  },
};
// The steps of « Mon joueur », and the groups each one opens. The boules and what goes with them are added by
// app/Player.jsx, the words are in lib/quips.mjs.
export const tabs = {
  corps: { groups: ["base", "carrure", "taille", "posture", "age", "peau", "bronzage", "tatouage"] },
  visage: { groups: ["tete", "menton", "nez", "yeux", "sourcils", "bouche", "oreilles", "signe"] },
  tete: { groups: ["coupe", "meche", "barbe", "moustache", "chapeau", "port", "lunettes", "boucle"] },
  tenue: { groups: ["haut", "porthaut", "bas", "pieds", "chaussettes", "poignet", "bague", "cou", "ceinture"] },
  sponsors: { groups: [...Object.keys(flocageGroups), ...Object.keys(sponsorGroups)] },
  geste: { groups: ["humeur", "victoire"] },
};

// What hides a choice comes off while it is being made (Julian, 31 December 2026): nobody can tell two haircuts apart under a
// hat. Only for show in the menu: what is worn stays chosen. `off`: what to say of it.
const headwear = { chapeau: "chapeau", lunettes: "lunettes" },
  sleeved = ["mistral", "archipel", "minuit", "survet", "mariniere", "fede-sweat", "emesse-sweat", "obtus-doudoune", "shiltonton-polo", "petard-sweat", "fer-sweat", "fede-veste", "ms-veste", "elderape-veste", "obtus-veste", "decathlong-veste", "shiltonton-zippe", "fer-zippe", "chemise", "travail", "carreaux", "raye"],
  loose = ["carre", "long", "queue", "tresse", "locks", "mulet", "frisettes", "ebouriffe", "nattes", "frange", "ondulee", "couettes", "frisee"],
  bare = (row, { bronzage, tatoulieu, signe }) => ({
    ...Object.fromEntries(["peau", "tete", "nez", "yeux", "sourcils", "coupe", "meche"].map((id) => [id, headwear])),
    ...Object.fromEntries(["bouche", "humeur", "signe"].map((id) => [id, { ...headwear, barbe: "barbe", moustache: "" }])),
    age: headwear,
    tete: { ...headwear, barbe: "barbe", moustache: "" },
    oreilles: { ...headwear, coupe: "" },
    // A high collar comes up to the chin.
    barbe: { ...headwear, haut: "" },
    moustache: headwear,
    menton: { ...headwear, barbe: "barbe", moustache: "", haut: "" },
    lunettes: { chapeau: "chapeau" },
    bronzage: { ...headwear, ...(bronzage !== "lunettes" && { haut: "manches longues", poignet: "bracelet" }) },
    tatouage: tatoulieu.startsWith("mollet") ? { bas: "", chaussettes: "" } : { haut: "manches longues", poignet: "bracelet" },
    poignet: { haut: "manches longues", ceinture: "" },
    bague: { haut: "" },
    boucle: { chapeau: "chapeau", coupe: "" },
    // Closed up to the chin, a jacket hides a chain or carries it: the polo shows it.
    cou: { barbe: "barbe", haut: "", coupe: "" },
    ceinture: { poignet: "" },
    haut: { ceinture: "", cou: "" },
    porthaut: { ceinture: "", cou: "" },
    poitrail: { ceinture: "", coupe: "", cou: "" },
    dossard: { ceinture: "", coupe: "", cou: "" },
    maillot: { ceinture: "", coupe: "", cou: "" },
    ...Object.fromEntries(["nomdos", "numero", "role", "ecusson"].map((id) => [id, { ceinture: "", coupe: "", cou: "" }])),
    bas: { ceinture: "" },
    pieds: { bas: "" },
    chaussettes: { bas: "" },
    ...(signe === "doigt" && { signe: {} }),
  })[row] ?? {};
export function clearedFor(row, look) {
  const out = { ...look },
    off = [];
  for (const [id, word] of Object.entries(bare(row, look))) {
    // Long hair is tied up, long sleeves become the polo, and long trousers the shorts. A chain hides nothing of a top.
    const inWay = { coupe: loose.includes(look.coupe), haut: sleeved.includes(look.haut), bas: isLong(look.bas), cou: ["serviette", "foulard"].includes(look.cou) }[id] ?? look[id] !== (groups[id].none ?? usual[id]),
      instead = id === "coupe" ? "chignon" : (groups[id].none ?? usual[id]);
    if (!inWay) continue;
    out[id] = instead;
    if (word) off.push(word);
  }
  return { look: out, off };
}

// The same for the small drawings of the tiles, where a long beard or long hair covers everything.
export function plainFor(row, look) {
  const { look: out } = clearedFor(row, look);
  if (["peau", "tete", "chapeau", "lunettes", "oreilles", "yeux", "sourcils", "nez"].includes(row)) Object.assign(out, { barbe: usual.barbe, moustache: usual.moustache });
  if (["peau", "tete", "menton", "oreilles", "signe", "bronzage"].includes(row) && look.coupe !== "chauve") out.coupe = usual.coupe;
  if (row === "chapeau") out.lunettes = usual.lunettes;
  return out;
}

// The finer settings: whole numbers from `least`, -10 unless told, to 10, and 0 leaves everything as it is. They add to the choice
// of their `row`, behind its button « Régler ». `ends`: what each end says. In a look, only those that are not 0. What they do
// is in lib/people.mjs. Free for all, like the body. Never rename one either.
export const dials = {
  stature: { row: "taille", name: "Taille", ends: ["Plus petit", "Plus grand"] },
  jambes: { row: "taille", name: "Jambes", ends: ["Courtes", "Longues"] },
  bras: { row: "taille", name: "Bras", ends: ["Courts", "Longs"] },
  corpulence: { row: "carrure", name: "Corpulence", ends: ["Plus fin", "Plus rond"] },
  ventre: { row: "carrure", name: "Ventre", ends: ["Plat", "Profil apéro"], least: 0 },
  epaules: { row: "carrure", name: "Épaules", ends: ["Étroites", "Très larges"] },
  teint: { row: "peau", name: "Teint", ends: ["Plus clair", "Plus foncé"] },
  soleil: { row: "peau", name: "Nuance", ends: ["Rosée", "Dorée"] },
  machoire: { row: "tete", name: "Mâchoire", ends: ["Fine", "Large"] },
  pommettes: { row: "tete", name: "Pommettes", ends: ["Creusées", "Hautes"] },
  mentonlong: { row: "menton", name: "Hauteur", ends: ["Court", "Long"] },
  bajoues: { row: "menton", name: "Double menton", ends: ["Aucun", "Assumé"], least: 0 },
  nezlong: { row: "nez", name: "Longueur", ends: ["Court", "Long"] },
  nezlarge: { row: "nez", name: "Largeur", ends: ["Étroit", "Large"] },
  nezpointe: { row: "nez", name: "Pointe", ends: ["Vers le bas", "Vers le haut"] },
  oeiltaille: { row: "yeux", name: "Taille", ends: ["Petits", "Grands"] },
  oeilecart: { row: "yeux", name: "Écart", ends: ["Rapprochés", "Écartés"] },
  oeilpente: { row: "yeux", name: "Inclinaison", ends: ["Tombants", "Relevés"] },
  sourcilhaut: { row: "sourcils", name: "Hauteur", ends: ["Bas", "Hauts"] },
  sourcilepais: { row: "sourcils", name: "Épaisseur", ends: ["Fins", "Fournis"] },
  bouchelarge: { row: "bouche", name: "Largeur", ends: ["Petite", "Large"] },
  levres: { row: "bouche", name: "Lèvres", ends: ["Fines", "Pulpeuses"] },
  oreilletaille: { row: "oreilles", name: "Taille", ends: ["Petites", "Grandes"] },
  oreilleecart: { row: "oreilles", name: "Écart", ends: ["Collées", "Décollées"] },
  oreillelobe: { row: "oreilles", name: "Lobe", ends: ["Attaché", "Libre"] },
  rousseurs: { row: "signe", name: "Taches de rousseur", ends: ["Aucune", "Partout"], least: 0 },
  plis: { row: "signe", name: "Rides", ends: ["Aucune", "Marquées"], least: 0 },
  blancs: { row: "coupe", name: "Cheveux blancs", ends: ["Aucun", "Tout blancs"], least: 0 },
  poilsblancs: { row: "barbe", name: "Poils blancs", ends: ["Aucun", "Tout blancs"], least: 0 },
  rougeur: { row: "signe", name: "Joues et nez rouges", ends: ["Non", "Coup de chaud"], least: 0 },
};
export const dialsIn = (row) => Object.keys(dials).filter((id) => dials[id].row === row);
const isDial = (id, v) => Object.hasOwn(dials, id) && Number.isInteger(v) && v !== 0 && v >= (dials[id].least ?? -10) && v <= 10,
  dialsOf = (said) => Object.fromEntries(Object.keys(dials).filter((id) => isDial(id, said?.[id])).map((id) => [id, said[id]]));

// The colours of both eyes, for one colour of `regard`.
const odd = { vairons: ["bleu", "brun"], vairons2: ["vert", "ambre"] };
export const eyesOf = (id) => (odd[id] ?? [id, id]).map((one) => groups.regard.options[one].color);

export const usual = Object.fromEntries(Object.entries(groups).map(([id, g]) => [id, g.first]));
// The moustache was a kind of beard until it had a row of its own (issue 302): the characters kept from before still say so.
const once = ["moustache", "guidon", "gauloise"];
export const apart = (look) => (once.includes(look?.barbe) ? { ...look, barbe: "aucune", moustache: look.moustache && look.moustache !== "avec" ? look.moustache : look.barbe } : look);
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
export const lookOf = (raw, facts, state, said = apart(raw)) => ({
  ...Object.fromEntries(
    Object.keys(groups).map((id) => [id, optionOf(id, said?.[id]) && !hides(id, said[id], state) && has(id, said[id], facts) ? said[id] : usual[id]]),
  ),
  ...dialsOf(said),
});
// Only what differs from the usual: that is what is kept and sent.
export const shortLook = (look) => Object.fromEntries(Object.entries(apart(look) ?? {}).filter(([id, v]) => isDial(id, v) || (optionOf(id, v) && v !== usual[id])));
// The same, sent by a device or kept with an account: what has to be won is taken at its word, like the level, but nothing
// is sold yet. `base` is always told when it is known: an empty character is nobody's, not the usual one.
export const sentLook = (raw) => ({
  ...(optionOf("base", raw?.base) && { base: raw.base }),
  ...shortLook(Object.fromEntries(Object.entries(shortLook(raw)).filter(([id, v]) => isDial(id, v) || (!hides(id, v) && groups[id].options[v].how?.kind !== "shop")))),
});
// What a player brings to a game, or nothing while they have no character of their own.
export const wornLook = (kept, facts) => {
  if (!isLook(kept)) return {};
  const look = lookOf(kept, facts);
  return { perso: { base: look.base, ...shortLook(look) } };
};
export const isLook = (kept) => !!kept && typeof kept === "object" && !Array.isArray(kept);
const rare = [["coupe", ["crete", "pompons", "couettes"]], ["regard", ["vairons", "vairons2"]], ["cheveux", ["mer", "rose", "decolore"]], ["meche", ["devant", "balayage", "pointes"]], ["sourcils", ["mono"]], ["peau", ["p10"]], ["menton", ["galoche"]], ["nez", ["busque", "trompette", "patate"]], ["oreilles", ["grandes"]], ["tatouage", ["ancre", "cigale", "soleil", "boules"]], ["porthaut", ["rentre", "col", "manches", "rentrecol", "rentremanches", "colmanches", "total"]], ["signe", ["cicatrice", "pansement", "doigt"]], ["bronzage", ["lunettes", "boulodrome"]]];
// Small touches on a few settings, never far: many at once, even small, make a caricature. The ends of the settings are for
// those who want them. `most`: how far on the face, `often`: how many of the settings of the face move.
const greys = ["blancs", "poilsblancs"],
  bodily = ["taille", "carrure", "peau"];
function touches(draw, most, often) {
  const out = {};
  for (const [id, { row, least = -10 }] of Object.entries(dials)) {
    if (greys.includes(id)) continue;
    const body = bodily.includes(row);
    // The mean of two draws is more often small.
    const much = Math.round((draw() + draw() - 1) * (body ? 5 : most));
    if (draw() < (body ? 0.7 : often) && much && much >= least) out[id] = much;
  }
  return out;
}
// What makes a face: a few marked features make someone, all of them together a caricature. Keeps `most` of them at most.
const marked = ["menton", "nez", "yeux", "sourcils", "bouche", "oreilles"],
  broad = ["ronde", "carree", "losange"];
function settle(look, draw, most) {
  // A broad nose on a broad face, eyes that stare on a woman, whose eyes are already large.
  if (broad.includes(look.tete) && ["large", "patate", "epate"].includes(look.nez)) look.nez = usual.nez;
  if (look.base === "femme") {
    if (look.yeux === "ronds") look.yeux = usual.yeux;
    if (["large", "galoche"].includes(look.menton)) look.menton = usual.menton;
  }
  for (;;) {
    const list = marked.filter((id) => look[id] !== usual[id]);
    if (list.length <= most) return look;
    const one = list[Math.floor(draw() * list.length)];
    look[one] = usual[one];
  }
}
// Someone at random, among what the player has. `draw`: a number from 0 to 1, for the tests.
export function anyLook(facts, draw = Math.random, state) {
  const look = {};
  for (const [id, { none, tint }] of Object.entries(groups)) {
    if (tabs.sponsors.groups.includes(id)) { look[id]="aucun"; continue; }
    const mine = optionsIn(id, state).map(([o]) => o).filter((o) => has(id, o, facts)),
      bare = none && !tint && draw() < 0.5;
    look[id] = bare ? none : mine[Math.floor(draw() * mine.length)];
  }
  // The clothes are drawn together, see lib/tenues.mjs. The hat only for who has one already.
  const worn = ["haut", "bas", "pieds", "chaussettes", ...(look.chapeau === "aucun" ? [] : ["chapeau"])];
  Object.assign(look, outfit(Object.fromEntries(worn.map((id) => [id, optionsIn(id, state).map(([o]) => o).filter((o) => o !== "aucun" && has(id, o, facts))])), draw));
  // Rare in the street, rare here.
  for (const [group, odd] of rare) if (odd.includes(look[group]) && draw() < 0.75) look[group] = usual[group];
  if (look.base === "femme") look.barbe = "aucune";
  // Most leave the moustache as it comes.
  if (look.base === "femme" || draw() < 0.6) look.moustache = "avec";
  look.moustachecol = "pareil";
  settle(look, draw, 3);
  Object.assign(look, touches(draw, 5, 0.5));
  // A beard goes with the hair, as it mostly does. Nobody bleaches it.
  look.poils = look.cheveux === "decolore" ? "brun" : look.cheveux;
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
  later = {
    homme: { jeune: some("rideau gomine rockeur frisettes bol mulet ebouriffe nattes crete degrade degrade militaire"), adulte: some("rideau gomine rockeur frisettes mulet ebouriffe degrade militaire zero calvitie calvitie"), ancien: some("gomine mulet calvitie calvitie zero") },
    femme: { jeune: some("garconne frange ondulee ebouriffe frisee nattes pompons couettes"), adulte: some("garconne frange ondulee ebouriffe frisee chignonbas"), ancien: some("garconne ondulee frange chignonbas") },
  },
  shaved = {
    jeune: some("jours+fine aucune+fine courte+avec bouc+avec aucune+fer"),
    adulte: some("capitaine+avec collier+avec aucune+brosse aucune+fer aucune+croc imperiale+avec courte+guidon"),
    ancien: some("capitaine+avec collier+avec imperiale+avec aucune+brosse aucune+croc aucune+guidon"),
  },
  beards = { jeune: some("aucune aucune jours courte"), adulte: some("aucune aucune jours courte longue bouc moustache"), ancien: some("aucune moustache courte longue") };
// `whole`: false for someone who only has a name (`personFor`, lib/people.mjs): they keep the face they had before there were
// more features. Whatever comes next goes after the first draws, for the same reason.
const face = {
  homme: {
    tete: some("ovale ovale ovale longue carree ronde rectangle coeur"),
    menton: some("naturel fin large fendu"),
    nez: some("droit retrousse long aquilin large busque"),
    yeux: some("amande amande tombants brides enfonces"),
    sourcils: some("droits fins arques epais"),
    bouche: some("moyenne fine pleine large"),
    oreilles: some("moyennes moyennes petites longues"),
    humeur: some("souriant souriant souriant malin"),
  },
  femme: {
    tete: some("ovale ovale ovale coeur coeur ronde"),
    menton: some("naturel naturel fin fendu"),
    nez: some("droit droit retrousse aquilin"),
    yeux: some("amande amande amande tombants brides"),
    sourcils: some("droits fins arques"),
    bouche: some("moyenne pleine large"),
    oreilles: some("moyennes moyennes petites"),
    humeur: some("souriant souriant souriant malin"),
  },
};
export function newLook(draw = Math.random, whole = true) {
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
  look.yeux = usual.yeux;
  look.regard = usual.regard;
  look.bouche = usual.bouche;
  if (["retrousse", "aquilin"].includes(look.nez)) look.nez = usual.nez;
  if (!whole) return apart(look);
  for (const id in face[look.base]) look[id] = pick(face[look.base][id]);
  settle(look, draw, 2);
  look.regard = pick(["p7", "p8", "p9"].includes(look.peau) ? some("noir brun brun noisette") : dark || look.cheveux === "noir" ? some("noir brun noisette ambre") : some("brun brun noisette ambre vert bleu gris bleugris"));
  Object.assign(look, touches(draw, 3, 0.35));
  // What the sun and the years left on the skin, on some of them.
  look.signe = pick(dark ? some("aucun aucun aucun aucun grain graindroit grainlevre") : some("aucun aucun aucun aucun aucun rousseur grain graindroit grainlevre"));
  look.bronzage = pick(some("aucun aucun aucun aucun teeshirt teeshirt boulodrome"));
  look.tatouage = pick(some("aucun aucun aucun aucun aucun aucun aucun aucun ancre cigale soleil boules"));
  look.tatoulieu = pick(Object.keys(groups.tatoulieu.options));
  // The haircuts that came later, for three out of ten.
  if (draw() < 0.3) look.coupe = pick(later[look.base][look.age]);
  // The beards and moustaches that came later still, for one man out of four, and a few white hairs with the years.
  if (look.base === "homme" && draw() < 0.25) [look.barbe, look.moustache] = pick(shaved[look.age]).split("+");
  if (look.age === "adulte" && draw() < 0.3) look.blancs = look.poilsblancs = 2 + Math.floor(draw() * 4);
  look.posture = pick(some("naturel naturel naturel droit voute dehanche menton"));
  // A jewel, for one out of four or so: only those that everybody has.
  if (draw() < 0.25) Object.assign(look, look.base === "femme" ? pick([{ boucle: "puce" }, { boucle: "puce" }, { bague: "alliance" }, { poignet: "festival" }]) : pick([{ bague: "alliance" }, { bague: "alliance" }, { poignet: "bracelet" }, { poignet: "festival", poignetcote: "droite" }]));
  // Eyebrows that never met a comb, for old men whose eyebrows are marked already, and a coloured lock for one young person out of six.
  if (look.base === "homme" && look.age === "ancien" && look.sourcils !== usual.sourcils && draw() < 0.6) look.sourcils = "broussaille";
  if (look.age !== "ancien" && look.coupe !== "chauve" && draw() < 0.16) [look.meche, look.mechecol] = [pick(["devant", "balayage", "balayage", "pointes"]), look.cheveux === "blond" ? "decolore" : dark ? "miel" : "blond"];
  // The clothes that everybody has. A skirt is given to women only: a man takes his himself.
  Object.assign(look, outfit(Object.fromEntries(["haut", "bas", "pieds", "chaussettes"].map((id) => [id, Object.entries(groups[id].options).filter(([o, { how }]) => !how && !hides(id, o) && !(o === "jupe" && look.base !== "femme")).map(([o]) => o)])), draw));
  return apart(look);
}
// What can be won, in the shape of the shared catalogue: ids are unique among boules, rings and clothes.
export const wardrobe = Object.fromEntries(
  Object.entries(groups).flatMap(([slot, { options }]) => Object.entries(options).flatMap(([id, { name, how }]) => (how ? [[`${slot}:${id}`, { id: `${slot}:${id}`, slot, name, how, ...((!ready || hides(slot, id)) && { soon: true }) }]] : []))),
);
