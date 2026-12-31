// Who wears what among those who chose nothing: the computers (lib/people.mjs, lib/cup-looks.mjs) and the characters drawn at
// random (lib/perso.mjs). The clothes themselves are in lib/garde-robe*.mjs. Only for show.

// Haut, way to wear it, bas, pieds, chaussettes, at the names of lib/perso.mjs. « - »: the usual one, which for the six who
// gave their body is their own: they are in every usual game, so only their top is one more thing to fetch. Two who wear the same top have the same body, so they never meet in a round of the tournament.
const closet = {
  "Zézette": "fleurs - - - -",
  "Mamie Simone": "raye - velours charentaises hautes",
  "Papi Gaston": "carreaux - velours charentaises losanges",
  "Le Facteur": "decathlong-veste - decathlong-jogging decathlong-marche -",
  "Suzette": "tshirt - jupe-fleurs shiltonton-espadrilles socquettes",
  "Marius": "chemise - - - -",
  "Le Notaire": "shiltonton-zippe - toile shiltonton-mocassins -",
  "Ginette": "petard-violet - petard-bermuda petard-montantes petard-chaussettes",
  "Riton": "fer-sweat - fer-jogging fer-montantes -",
  "Raymonde": "retro - velours mocassins hautes",
  "Le Curé": "minuit - kilt mocassins hautes",
  "Bébert": "petard-sweat - - petard-claquettes hautes",
  "Fanny": "fede-polo - - - -",
  "La Cigogne": "polo - short salle rayees",
  "Josiane": "calanque - jupe catalanes socquettes",
  "Nénette": "petard-barres - petard-bermuda montantes depareillees",
  "Balthazar": "archipel - toile bicolores -",
  "La Fourmi": "survet - survet salle -",
  "Fernand": "travail manches rapiece mocassins trouees",
  "Odette": "diagonale - toile catalanes socquettes",
  "La Tortue": "shiltonton-gilet - cargo sandales hautes",
  "Titin": "obtus-tshirt - obtus-short obtus obtus-chaussettes",
  "Monsieur Paul": "shiltonton-chemisette - shiltonton-bermuda shiltonton-mocassins socquettes",
  "Loulou": "emesse-sweat - jean salle -",
  "Marinette": "ms-tshirt - ms-jogging ms-course ms-chaussettes",
  "Tonton Jo": "obtus-veste - - - -",
  "Jo le Bar": "fer-zippe - - - -",
  "Nine": "elderape-veste - - - -",
  "Toine": "obtus-polo - - bouliste -",
  "Mireille": "elderape-polo - elderape-pantalon elderape-course -",
  "Féfé": "fede-veste - fede-bermuda fede-course fede-chaussettes",
  "Gégé la Gâchette": "ms-polo - - ms-course ms-chaussettes",
  "La Foudre": "elderape-zip - elderape-pantalon elderape-course -",
  "Le Boucher": "fer-gilet - cuistot fer-montantes -",
  "Lulu la Frappe": "fede-tshirt - fede-short fede-baskets -",
  "Momo": "ms-zip - ms-jogging ms-course -",
  "Paulette": "fede-sweat - fede-jupe fede-baskets fede-chaussettes",
  "Le Cow-boy": "vichy - jean mocassins -",
  "Tatie Colette": "petard-marcel - - claquettes hautes",
  "Le Minot": "elderape-tshirt - decathlong-short elderape-course hautes",
  "La Comtesse": "shiltonton-polo - shiltonton-pantalon shiltonton-espadrilles socquettes",
  "Nanar": "petard-port - - petard-claquettes rayees",
  "Coco": "marcel - bain espadrilles socquettes",
  "Le Plombier": "obtus-zip - peintre peintre-baskets -",
  "Rosalie": "elderape-marcel - elderape-short fluo elderape-chaussettes",
  "Marcello": "mistral - mariage vernies -",
  "L’Huissier": "obtus-doudoune - toile mocassins -",
  "Dylan du Camping": "annees90 - short claquettes hautes",
  "Yvonne": "ms-veste - ms-jupe ms-course ms-chaussettes",
  "Capitaine Roger": "mariniere - toile mocassins -",
};
// What is printed on the best of them: their name and their number.
const numbers = {
  "Fanny": "n13", "Nine": "n9", "Le Curé": "n3", "La Fourmi": "n1", "Odette": "n64", "Monsieur Paul": "n7", "Féfé": "n10",
  "La Foudre": "n18", "Rosalie": "n22", "L’Huissier": "n99", "Capitaine Roger": "n11",
};
const usual = { haut: "polo", porthaut: "droit", bas: "bermuda", pieds: "baskets", chaussettes: "basses" };
export const dressed = Object.fromEntries(Object.entries(closet).map(([name, line]) => {
  const slots = Object.keys(usual);
  return [name, {
    ...Object.fromEntries(line.split(" ").map((id, i) => [slots[i], id === "-" ? usual[slots[i]] : id])),
    poignet: "aucun", ceinture: "aucun", cou: "aucun", boucle: "aucune", bague: "aucune", poitrail: "aucun", dossard: "aucun", manches: "aucun",
    ...(numbers[name] && { nom: name, numero: numbers[name] }),
  }];
}));

// ---- At random: clothes that go together

// The airs a piece has. One is drawn for the whole outfit, among those of the top.
const some = (text) => text.split(" "),
  airs = {
    sport: {
      haut: some("polo calanque tshirt mistral archipel survet retro fede-sweat emesse-sweat ms-tshirt elderape-polo petard-sweat petard-violet fer-sweat obtus-doudoune decathlong-veste obtus-tshirt ms-polo fede-tshirt petard-barres annees90 obtus-polo fede-polo diagonale elderape-tshirt ms-veste fer-zippe elderape-veste obtus-veste fede-veste shiltonton-zippe marcel petard-marcel elderape-marcel fede-marcel ms-zip obtus-zip elderape-zip fer-gilet fede-gilet"),
      bas: some("bermuda short survet decathlong-short ms-jogging obtus-short petard-bermuda elderape-pantalon fede-bermuda fer-jogging obtus-survet fede-pantalon fede-jupe fede-short ms-short elderape-short ms-bermuda obtus-bermuda fer-bermuda decathlong-jogging petard-jogging ms-jupe"),
      pieds: some("baskets montantes obtus decathlong-marche petard-montantes salle ms-course fede-baskets fluo elderape-course fer-montantes ms-baskets elderape-baskets shiltonton-baskets petard-baskets obtus-montantes obtus-course fede-course fer-course leopard"),
      chaussettes: some("basses hautes socquettes rayees depareillees fede-chaussettes ms-chaussettes petard-chaussettes obtus-chaussettes elderape-chaussettes shiltonton-chaussettes fer-chaussettes decathlong-chaussettes fede-blanches obtus-hautes ms-hautes damier flammes arbitre"),
      chapeau: some("casquette bob bonnet visiere bandana ms-casquette decathlong-casquette fede-casquette petard-filet obtus-filet fede-bonnet ms-bob elderape-visiere petard-bob obtus-bonnet fer-bandana elderape-casquette fer-casquette ms-visiere fede-bob obtus-bob decathlong-bob elderape-bonnet shiltonton-bonnet fer-filet routier bonnet-mame"),
    },
    ville: {
      haut: some("polo tshirt mistral minuit mariniere chemise travail shiltonton-polo shiltonton-chemisette petard-port carreaux vichy raye elderape-polo obtus-polo fede-polo diagonale shiltonton-zippe emesse-sweat fer-sweat petard-sweat ms-polo fer-zippe obtus-doudoune ms-zip shiltonton-gilet fede-gilet fer-gilet"),
      bas: some("bermuda jean toile velours cargo shiltonton-bermuda jupe jupe-fleurs kilt madras shiltonton-pantalon mariage cuistot peintre rapiece chasseur jupe-jean"),
      pieds: some("baskets espadrilles bouliste montantes mocassins salle bicolores shiltonton-espadrilles shiltonton-mocassins catalanes charentaises obtus shiltonton-baskets peintre-baskets leopard marinieres vernies daim-framboise charentaises-tata"),
      chaussettes: some("basses hautes socquettes losanges rayees depareillees shiltonton-chaussettes laine noel damier cochonnets trouees sardines"),
      chapeau: some("casquette bob bonnet beret paille canotier capeline gavroche croupier marin shiltonton-casquette feutre shiltonton-feutre melon hautdeforme toque routier chasse leopard-bob bonnet-mame shiltonton-bonnet"),
    },
    plage: {
      haut: some("polo calanque tshirt archipel mariniere chemise fleurs shiltonton-chemisette petard-port petard-violet annees90 ms-tshirt obtus-tshirt petard-barres elderape-tshirt retro marcel petard-marcel elderape-marcel"),
      bas: some("bermuda short bain shiltonton-bermuda petard-bermuda decathlong-short jupe jupe-fleurs rayures-bain madras jupe-jean elderape-short"),
      pieds: some("espadrilles bouliste claquettes sandales obtus-claquettes catalanes petard-claquettes shiltonton-espadrilles montantes marinieres lavande ms-claquettes elderape-claquettes decathlong-claquettes"),
      chaussettes: some("socquettes hautes basses rayees depareillees citrons olives sardines cigales"),
      chapeau: some("casquette bob paille visiere bandana canotier capeline helice couronne ms-bob petard-bob fleurs-bob elderape-visiere sombrero pasteque leopard-bob obtus-bob decathlong-bob ms-visiere"),
    },
  },
  // One of these at a time: two patterns, two colours that shout, or the logos of two brands would fight.
  loud = some("fleurs carreaux vichy raye annees90 diagonale petard-violet petard-barres petard-port mariniere bain petard-bermuda fluo jupe-fleurs kilt rayures-bain madras cuistot peintre rapiece chasseur"),
  brand = (id) => /^(fede|ms|emesse|elderape|shiltonton|petard|fer|obtus|decathlong)(-|$)/.exec(id)?.[1].replace("emesse", "ms") ?? "",
  slots = ["haut", "bas", "pieds", "chaussettes", "chapeau"];
export const airsOf = (slot, id) => Object.keys(airs).filter((air) => airs[air][slot].includes(id));
// `mine`: the ids they have, by slot. Every one of them can come out. Half of the time, the brand of the top is followed as far
// as they have it. A slot with nothing that fits keeps the usual, that everybody has.
export function outfit(mine, draw) {
  const pick = (list) => list[Math.floor(draw() * list.length)],
    out = {},
    // First the piece that leads: mostly the top, sometimes the shoes, so that no piece waits for a top that suits it.
    lead = pick(["haut", "haut", "haut", "bas", "pieds"]),
    first = pick(mine[lead]),
    air = pick(airsOf(lead, first)) ?? "sport",
    faithful = draw() < 0.5;
  out[lead] = first;
  for (const slot of slots) if (mine[slot] && slot !== lead) {
    const worn = Object.values(out),
      marks = [...new Set(worn.map(brand).filter(Boolean))],
      noisy = worn.some((id) => loud.includes(id)),
      fits = mine[slot].filter((id) => airs[air][slot].includes(id) && !(noisy && loud.includes(id)) && !(marks.length && brand(id) && !marks.includes(brand(id)))),
      same = faithful ? fits.filter((id) => brand(id) && marks.includes(brand(id))) : [];
    out[slot] = pick(same.length ? same : fits) ?? { ...usual, chapeau: "aucun" }[slot];
  }
  return out;
}
