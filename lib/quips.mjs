// « Mon joueur » (app/Player.jsx): the steps, and what is said of each choice. Only written, never spoken.
// `ask`: the question of the step.
export const steps = {
  corps: { name: "Corps", ask: "Qui entre en piste ?" },
  visage: { name: "Visage", ask: "Montre ta bobine !" },
  tete: { name: "Tête", ask: "Et par-dessus ?" },
  tenue: { name: "Tenue", ask: "Tu mets quoi ?" },
  sponsors: { name: "Sponsors", ask: "Qui paie le maillot ?" },
  jeu: { name: "Boules", ask: "Tu joues avec quoi ?" },
  geste: { name: "Style", ask: "Et tu tires comment ?" },
};
const quips = {
  carrure: {
    sec: "Il se cache derrière le cochonnet.", mince: "Aucune prise au mistral. Ou alors toute.", moyen: "Taillé pour la buvette et pour le reste.",
    costaud: "Il ne porte pas la mallette, il la soulève.", gourmand: "Le centre de gravité idéal. Et le menu aussi.",
  },
  taille: { petit: "Plus près du sol, plus près de la vérité.", moyen: "Ni trop haut, ni trop loin.", grand: "D’en haut, il voit déjà la mène suivante." },
  age: { adulte: "L’âge où l’on dit « c’est le terrain ».", ancien: "Il a connu le cochonnet en bois. Et l’arbre." },
  peau: { p10: "La crème, c’était pour demain." },
  bronzage: { aucun: "Il a trouvé la seule place à l’ombre.", teeshirt: "Le bronzage du bouliste, garanti sans plage.", lunettes: "Il jure qu’il n’a pas bougé de la partie.", boulodrome: "Trois mois de terrain. Zéro crème." },
  tatouage: { aucun: "Sa mère est soulagée.", ancre: "Il a le mal de mer en pédalo.", cigale: "Elle chante quand il tire bien. Donc pas souvent.", soleil: "Même à l’ombre, il fait beau.", boules: "Au moins, celles-là se touchent." },
  signe: {
    aucun: "Rien à signaler. Pour l’instant.", rousseur: "Le soleil a pris des notes.", joues: "Le terrain était en plein soleil. Officiellement.", rides: "Une par finale perdue.",
    grain: "Une mouche ? Non, c’est de naissance.", graindroit: "Le bon profil, c’est l’autre. Ou celui-là.", grainlevre: "Une star de cinéma, version buvette.",
    cicatrice: "Le cochonnet avait du rebond.", pansement: "Le rasoir a gagné treize à zéro.", doigt: "Pris entre deux boules. Il a gardé le point.",
  },
  tete: { ovale: "Un œuf, mais avec du caractère.", ronde: "Une boule de plus dans l’équipe.", carree: "Carrée comme un carreau.", longue: "La figure de celui qui compte les points.", coeur: "Même l’adversaire est attendri.", rectangle: "Aux dimensions du terrain.", losange: "Taillé comme un diamant. Brut." },
  menton: { naturel: "Il se laisse porter.", fin: "Pratique pour montrer la donnée.", large: "On y pose la boule en attendant.", fendu: "Le cochonnet y tient tout seul.", galoche: "Il arrive au cochonnet avant lui." },
  yeux: { amande: "Il voit le point avant le mètre.", ronds: "Il vient de découvrir l’addition.", tombants: "Personne n’ose lui dire qu’il est contre.", plisses: "Il vise. Ou il fait la sieste.", brides: "Rien ne lui échappe, surtout pas le cochonnet.", enfonces: "Le soleil peut toujours chercher." },
  sourcils: { droits: "Au niveau à bulle.", fins: "Discrets, eux.", arques: "Étonné depuis la première mène.", epais: "Ils font de l’ombre au nez.", mono: "Un seul, mais il fait le travail de deux." },
  bouche: { moyenne: "Elle a toujours une excuse prête.", fine: "Il ne dit rien. Il pense fort.", pleine: "Le bisou à la boule est garanti.", large: "Elle porte jusqu’au terrain d’à côté.", coin: "Il sait quelque chose sur ta boule." },
  oreilles: { moyennes: "Elles entendent surtout « à table ».", petites: "Les moqueries passent à côté.", longues: "Il entend rouler le cochonnet.", grandes: "Par vent arrière, il gagne un mètre." },
  humeur: { souriant: "Il sourit. Attends qu’il perde.", concentre: "Ne lui parle pas. Même de lui.", ronchon: "Le terrain, le vent, les autres.", malin: "Il a déjà recompté les points.", doute: "Tu es sûr qu’elle est bonne, celle-là ?" },
  nez: { droit: "Droit comme sa ligne de tir. En théorie.", long: "Il touche le but avant la boule.", large: "Il sent la partie venir.", patate: "Cent pour cent terroir.", retrousse: "Il prend l’air. Dans les deux sens.", aquilin: "Profil de pièce de monnaie.", busque: "L’aigle du boulodrome.", epate: "Bien assis au milieu.", trompette: "Il annonce le carreau tout seul." },
  coupe: {
    court: "Dix minutes chez le coiffeur, une heure de discussion.", rase: "Rien ne dépasse, sauf le score.", brosse: "Le gravier s’en inspire.", raie: "Une raie plus droite que sa boule.",
    banane: "Le mistral a déjà abandonné.", boucles: "On y a retrouvé un cochonnet.", afro: "Protège des boules perdues.", locks: "Dix ans de patience. Comme pour pointer.",
    couronne: "Le roi du boulodrome, moins le dessus.", chauve: "Brille plus qu’une boule neuve.", carre: "Carré ! Dommage, c’est la coupe.", long: "Prévoir un élastique les jours de vent.",
    queue: "Elle donne le sens du vent.", chignon: "Tient mieux que la mène.", tresse: "Trois brins, comme une triplette.",
    mulet: "Pointeur devant, tireur derrière.", rockeur: "Il se peigne entre deux mènes.", gomine: "Tient par vent de force huit.", rideau: "Il s’ouvre à la première boule.",
    frisettes: "Le peigne a déclaré forfait.", crete: "Le coq du boulodrome.", bol: "Le bol était propre. Enfin, presque.", ebouriffe: "Réveillé pour la partie de dix heures.", nattes: "Plus de lignes que le terrain.",
    garconne: "Courte, comme sa patience.", frange: "Elle cache un sourcil qui doute.", ondulee: "Une vague par mène perdue.", pompons: "Deux points d’avance sur la tête.", couettes: "Une pour pointer, une pour tirer.",
    degrade: "Il commence bien et finit à rien, comme sa mène.", militaire: "Rompez ! Enfin, finissez la partie.", zero: "Sans élan, sans cheveux, sans pitié.", calvitie: "Le front gagne du terrain, lui.", chignonbas: "Discret, comme son avance au score.",
    frisee: "Elle rebondit mieux que le cochonnet.",
  },
  barbe: {
    aucune: "Rasé de près, comme ses boules.", jours: "Trois jours. Ou une seule longue partie.", courte: "Entretenue, elle.", longue: "On n’y compte plus les miettes.", bouc: "Il réfléchit. Ou il fait semblant.",
    capitaine: "Il annonce la météo et les points.", collier: "Elle tient la tête bien en place.", imperiale: "Une pointe sous le menton, pour viser.", pattes: "La mode va revenir. Il attend depuis 1974.",
  },
  moustache: {
    avec: "Comme elle pousse.", aucune: "La barbe oui, la soupe dedans non.", fine: "Tracée à la règle, comme le cadre.", moustache: "Elle arbitre à elle toute seule.", brosse: "Elle balaie le terrain avant toi.",
    guidon: "Vire à gauche dans les virages.", croc: "Deux aiguilles. Il est toujours treize heures.", fer: "Il porte chance, surtout aux autres.", gauloise: "Irréductible à 12 partout.",
  },
  chapeau: { aucun: "Le soleil te remercie.", casquette: "La visière dit « compétition », le reste dit « camping ».", bob: "L’élégance, version buvette.", beret: "La baguette n’est pas fournie.", visiere: "Le haut du crâne prend un coup de soleil." },
  lunettes: { aucune: "Il voit très bien. Surtout les points des autres.", vue: "Pour mesurer à l’œil, avec deux verres.", rondes: "Il a lu le règlement. En entier.", soleil: "Personne ne saura qu’il a fermé les yeux." },
  haut: {
    polo: "Repassé une fois, en 2011.", calanque: "Sent bon la crique et la crème solaire.", mistral: "Coupe-vent. Le vent n’est pas au courant.", archipel: "La sélection. Baisse la tête, on t’envie.",
    minuit: "Tenue de soirée. La soirée finit à 13.", mariniere: "Marin d’eau plate, tireur d’eau vive.", survet: "Le bruit fait peur avant même le tir.", retro: "Il a perdu une finale en 1986.",
    tshirt: "Respire mieux que son propriétaire.", fleurs: "On te voit de l’autre bout du boulodrome.", "fede-sweat": "La fédé réchauffe. Les arbitres, non.",
    "emesse-sweat": "On y va tous les dimanches.", "ms-tshirt": "Déjà usé. C’est fait exprès, paraît-il.",
    "elderape-polo": "Dans le dos, c’est écrit. On t’aura prévenu.", "shiltonton-polo": "Tonton ne le prête pas.", "shiltonton-chemisette": "Pour gagner propre et perdre élégant.",
    "petard-port": "La sardine bouche encore l’entrée.", "petard-sweat": "Il fait du bruit à table aussi.", "petard-violet": "Mèche courte, bras long.", "fer-sweat": "Se lave à chaud. Se porte à froid.", "obtus-doudoune": "Gonflée. Comme ton score, selon toi.",
  },
  maillot: { "maillot-club": "Il a connu tous les lavages.", "maillot-prenom": "Plus moyen de dire que c’était un autre." },
  bas: { bermuda: "Le genou respire, la boule aussi.", short: "Court, comme ses appoints.", jean: "Pour s’accroupir, bon courage.", survet: "Trois bandes de moins, trois points de plus.",
    toile: "Repassé par sa mère, froissé au premier point.", bain: "Pour plomber à marée basse.", velours: "Chaud en août. Il ne se plaint pas.",
    "decathlong-short": "Il l’a pris en deux exemplaires. Au cas où.", "ms-jogging": "Il ne court pas. Il s’échauffe.", cargo: "Six poches, trois boules, un sandwich.",
    "obtus-short": "Les mollets aussi ont un sponsor.", "petard-bermuda": "On l’entend arriver de loin.", "elderape-pantalon": "Taillé pour glisser sur le gravier.",
    "fede-bermuda": "Longueur réglementaire. On a mesuré.", "fer-jogging": "Forgé à la main, élastique à la taille.", "obtus-survet": "Le bas du champion, avant le haut du podium.",
    "fede-pantalon": "On chante debout, la main sur la cuisse.", "shiltonton-bermuda": "Tonton ne s’accroupit pas. Il descend." },
  pieds: { baskets: "Elles n’ont jamais couru.", bouliste: "Un pied tient le cochonnet, l’autre l’aimant.", obtus: "Même tes pieds ont un sponsor.",
    espadrilles: "De la corde aux pieds, jamais au cou.", montantes: "Elles montent. Le score, on verra.", claquettes: "Clac, clac. On t’entend réfléchir.", mocassins: "Du dimanche, même le mardi.",
    sandales: "Une prière avant chaque tir.", charentaises: "Il est venu de son canapé, à pied.", "decathlong-marche": "Pour aller mesurer, et en revenir.", "obtus-claquettes": "La vie de champion, côté vestiaire.",
    catalanes: "Elles dansent mieux que toi.", "petard-montantes": "Ne pas marcher près du barbecue.", salle: "Elles sentent la finale de 1994.", "ms-course": "Le chemin le plus court vers la buvette.",
    "fede-baskets": "Propres. Pour l’instant.", "petard-claquettes": "Le bruit du pétard, sans la mèche.", fluo: "Tonton les a eues en solde. On comprend.", "elderape-course": "Elles freinent dans le gravier. Des fois.",
    "shiltonton-espadrilles": "Brodées main. Portées pied.", "fer-montantes": "Le lacet rougit, l’acier jamais.", bicolores: "Il a garé la décapotable devant le boulodrome.", "shiltonton-mocassins": "Tonton marche peu, mais bien." },
  chaussettes: { basses: "Discrètes, elles au moins.", aucune: "Le petit orteil prend l’air.", socquettes: "On ne les voit pas. On les sent.", hautes: "Remontées comme lui après un 0 à 13.", rayees: "Où est-il ? Ah, là.",
    depareillees: "L’autre paire est pareille.", losanges: "Papé en a douze. Toutes trouées.", "ms-chaussettes": "Jamais plus sales que le dimanche soir.", "obtus-chaussettes": "Le sponsor descend toujours plus bas.",
    "fede-chaussettes": "Hauteur mesurée par un arbitre assermenté.", "petard-chaussettes": "À tenir loin de la braise." },
  poignet: { aucun: "Poignet nu, poignet souple.", bracelet: "Trois vœux. Tous pour un carreau.", eponge: "Pour la sueur de la buvette.", montre: "Il est toujours l’heure d’en refaire une.", or: "L’heure est la même, mais elle coûte plus cher." },
  ceinture: { aucun: "Les mains dans les poches.", chiffon: "Sept lavages, zéro propre.", metre: "Il mesure même quand on ne demande rien.", aimant: "Son dos lui dit merci.", sacoche: "Tout y rentre, sauf l’addition." },
};
// Of a whole row, when the choice has no line of its own.
const others = { base: "Le reste, c’est du travail.", peau: "Le soleil fera les retouches.", poitrail: "Bien en vue sur la photo.", dossard: "L’adversaire aura le temps de le lire.", manches: "Se lit très bien pendant le tir." };
export const quipOf = (row, id) => (id === "aucun" && ["poitrail", "dossard", "manches"].includes(row) ? "Il joue pour l’honneur. Et pour l’apéro." : (quips[row]?.[id] ?? others[row] ?? ""));
// The last screen, when the player comes in.
export const entrances = [
  "Mesdames et messieurs, rentrez les pieds.",
  "Le cochonnet vient de demander un avocat.",
  "Il paraît que même le gravier se tait.",
  "La buvette a déjà mis une tournée de côté.",
  "Les boules sont prêtes. L’excuse aussi.",
  "On l’attendait. On ne savait juste pas pourquoi.",
];
