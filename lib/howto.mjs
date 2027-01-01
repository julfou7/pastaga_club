// Texts of « Comment jouer ». They follow docs/GAMEPLAY.md: a rule that changes there changes here.
// Values that exist in the code are read from it. `**` marks bold. Drawings: app/HowTo.jsx.
import { formats, goals, holding, kidGoal, levels, paces } from "./game.mjs";
import { kits, types } from "./physics.mjs";
import { calls } from "./calls.mjs";
import { perTeam } from "./replay.mjs";
import { distances, perfect, shots, stations } from "./tir.mjs";
import { campaign } from "./campagne.mjs";
import { total } from "./cent.mjs";
import { boules as defiBoules } from "./defi.mjs";
import { maps, nightOf, places } from "./maps.mjs";
import { levels as ranks, series } from "./collection.mjs";
import { rings } from "./rings.mjs";
import { gain } from "./contracts.mjs";
import { cupLife, rounds } from "./tournoi.mjs";

const [long, short] = goals,
  teams = 2 ** rounds.length;
const listed = (list) => list.slice(0, -1).join(", ") + " et " + list.at(-1);

// `draw`: drawing shown above the text. `cards`: [title, text, drawing]. `terms`: [word, meaning].
export const chapters = [
  {
    id: "but",
    name: "Le but",
    draw: "points",
    lead: "Finis plus près du cochonnet que l’équipe d’en face.",
    steps: [
      "Une équipe lance le **cochonnet**, la petite boule qui sert de but, entre 6 et 10 m. Un seul essai : s’il est raté, il passe à l’équipe adverse.",
      "Chacun joue ses boules : soit il s’approche du cochonnet, soit il chasse une boule adverse.",
      "Quand toutes les boules sont jouées, l’équipe la mieux placée marque. C’est la fin de la **mène**.",
      `On enchaîne les mènes. La première équipe à **${short} points** gagne, ou à **${long}** en partie complète.`,
    ],
  },
  {
    id: "rond",
    name: "Le rond",
    draw: "ring",
    lead: "On joue tous du même endroit, les deux pieds dans le rond.",
    steps: [
      "**Première mène** : l’équipe qui gagne le tirage au sort pose le rond où elle veut, puis lance le cochonnet de son pointeur. Glisse le rond, puis touche « Poser le rond ». Au clavier : flèches, puis espace.",
      "**Mènes suivantes** : le rond se pose là où était le cochonnet, et on joue dans l’autre sens. Il se place tout seul.",
      "**S’il n’y a plus la place** de lancer le cochonnet à 10 m, le rond recule, dans l’alignement de la mène d’avant. S’il est trop près du bord, il s’en écarte.",
      "**Si le cochonnet est sorti**, on repart de l’endroit où il était juste avant.",
    ],
    title: "Le règlement officiel",
    cards: [
      ["Le rond", "50 cm de diamètre. Les pieds y restent jusqu’à ce que la boule touche le sol."],
      ["Le terrain", "Au moins 15 m sur 4 dans les grands championnats. Ici, c’est toujours cette taille."],
      ["Le cochonnet", "Entre 6 et 10 m du rond, et à 50 cm au moins de la ligne du fond."],
    ],
    after: "Ces règles viennent du règlement international (FIPJP, version 2027). Il laisse lancer le cochonnet dans toutes les directions : changer de sens à chaque mène est l’habitude sur un terrain tracé. Reculer le rond y est un droit, pas une obligation : ici, le jeu recule toujours.",
  },
  {
    id: "lancer",
    name: "Le lancer",
    draw: "gauge",
    lead: "Vise, cale la direction, puis la longueur.",
    steps: [
      "**Vise** en glissant sur le terrain : ton repère apparaît sous le doigt ou la souris et le suit. Glisse encore pour l’ajuster : vite pour aller loin, lentement pour être précis. Un simple appui ne vise pas. Rien n’est placé d’avance, même pour tirer. Pour pointer, choisis où la boule **tombe**, pas où elle s’arrête : elle roule ensuite. Pour voir de plus près : molette ou deux doigts qu’on écarte, ou la loupe.",
      "**Étape 1 - Direction** : appuie sur Lancer, ton point est verrouillé et le vert apparaît. L’aiguille balaie la jauge, arrête-la dans le vert pour partir droit.",
      "**Étape 2 - Longueur** : une seconde jauge démarre. Arrête-la dans le vert pour que la boule tombe à la bonne distance. Très bien dosée, elle rattrape un peu une direction ratée. Quand tu pointes, la première jauge reste affichée.",
      "**Distance** : plus ta boule tombe près, plus le vert est large. Plus elle tombe loin, plus il se resserre, au point comme au tir. De près, un tir demande quand même un geste précis.",
    ],
    note: "Deux façons de faire : maintenir et relâcher, ou appuyer une fois pour démarrer et une fois pour arrêter. Tu t’es trompé de lancer ? **Annuler** ramène à la visée, tant que la direction n’est pas calée. Au tir, ton point reste verrouillé. Ensuite, la boule doit partir. Au clavier : flèches, 1 à 4 pour le lancer, espace pour lancer, Z pour la loupe, Échap pour annuler.",
    title: "Les quatre lancers",
    cards: [
      [types[4], "Pour pointer. La jauge est la plus facile, mais la fin est la moins sûre. Elle tombe à mi-chemin et roule le reste : le gravier l’écarte, un caillou la fait sauter, une boule l’arrête. À son avantage sur un sol bien propre, une ligne sans caillou et un but proche.", "throw4"],
      [types[0], "Pour pointer. Elle tombe avant le but et roule encore un bon moment. Le geste pardonne, mais le terrain et les boules sur le passage comptent.", "throw0"],
      [types[1], "Pour pointer. Elle passe au-dessus des boules de devant, tombe près du but et s’y arrête. Le terrain ne la gêne presque pas, mais c’est un pari : elle tombe loin, donc le vert est étroit, surtout quand le but est loin. Trop longue, elle file.", "throw1"],
      [types[2], "Pour tirer. Pose le cercle sur la boule : elle vole jusqu’à elle et peut prendre sa place, mais la longueur est dure à doser. Pose-le 2 ou 3 m avant : elle rebondit et roule jusqu’à elle. C’est la raspaille.", "throw2"],
    ],
    after: "**L’effet rétro** : en portée, une longueur dans le vert arrête la boule près de sa chute. Trop longue, elle rebondit et file derrière. **La roulade** : au point, le vert veut dire que la boule part comme tu l’as voulu, pas qu’elle finira au but. À toi de juger combien elle va rouler. Les trous au sol montrent où les boules sont tombées. **Le cochonnet** se lance autrement : appuie sur le terrain, tire en arrière et lâche. Plus tu tires, plus la flèche grandit et se balance, et plus il part loin. Elle montre ta force, pas où il tombe : à toi de juger, entre 6 et 10 m. Il est léger : il rebondit de travers et roule longtemps, alors vise le milieu de la zone. Reviens au point de départ pour annuler. Au clavier : flèches pour la direction, puis maintiens espace et relâche à la bonne force. **Le sol compte.** Il penche un peu, les trous des boules peuvent dévier la tienne, les cailloux gris la font sauter, et un gros peut l’arrêter net. Au terrain vague, la terre claire et craquelée fait rebondir et filer la boule, la terre brune et l’herbe la freinent. À La Ciotat, tout le sol est dur : la boule rebondit et va plus loin. Au parc du Candou, elle roule longtemps. Au Pastaga Masters, le gravillon l’arrête vite : donne plus long. Le sol reste le même toute la partie : regarde rouler les boules. **Au tir**, prends une boule sur un côté pour l’envoyer de l’autre et t’ouvrir un passage : plus tu la prends fin, plus le vert est étroit. Le vert ne dit pas si ton cercle est bien placé. Longueur un peu avant le vert, une boule tirée droit touche souvent au rebond, mais elle peut aussi sauter par-dessus, surtout sur un sol dur. **Tirer court**, 2 ou 3 m avant la boule, élargit le vert, surtout de loin. En échange, le rebond, le gravier et les cailloux décident de la fin, une boule sur le passage part avec, et tu ne fais presque jamais de carreau.",
  },
  {
    id: "tours",
    name: "Les tours",
    draw: "turn",
    lead: "L’équipe qui n’a pas le point joue.",
    steps: [
      "Une pièce tirée au sort désigne l’équipe qui commence. Elle pose le rond, lance le cochonnet, puis joue la première boule.",
      "**Cochonnet raté** : trop court, trop long, à moins de 50 cm de la ligne du fond ou sorti. L’équipe adverse le lance à son tour. Si elle rate aussi, la première équipe le pose. Dans tous les cas, l’équipe qui a commencé joue la première boule.",
      "Ensuite, l’équipe qui **n’a pas le point** joue jusqu’à le reprendre. Quand elle n’a plus de boules, l’autre finit les siennes, sauf si ses points au sol lui donnent déjà la partie.",
      "Avant chaque boule, l’équipe choisit : **on pointe** pour s’approcher, **on tire** pour chasser une boule adverse, ou pour sortir le cochonnet.",
      "L’équipe qui marque ouvre la mène suivante.",
    ],
    title: "Les rôles",
    cards: [
      [kits[0].role, "À l’aise au point, son vert y est le plus large. Il joue en premier quand on pointe."],
      [kits[1].role, "Moyen partout. Il joue entre les deux, en triplette."],
      [kits[2].role, "À l’aise au tir, son vert y est le plus large. Il joue en premier quand on tire."],
    ],
    after: `**Pour changer pendant la partie**, touche « Rôles » (sur téléphone, dans l’icône au-dessus des commandes), ou l’icône à côté des prénoms entre deux mènes, et échange les prénoms. Tu peux aussi toucher un équipier dans le tableau de score. L’échange se fait à la mène suivante, si tes équipiers sont d’accord, et **chacun prend les boules et les jauges de son nouveau rôle** : un tireur qui devient pointeur est à l’aise au point. **En tête-à-tête, pas de rôle.** Chacun pointe et tire, avec ${formats[1].boules} boules, les mêmes boules et les mêmes jauges que l’autre.`,
  },
  {
    id: "points",
    name: "Les points",
    draw: "points",
    lead: "Chaque boule mieux placée que la meilleure adverse vaut 1 point.",
    steps: [
      "Sur le dessin, les bleus ont deux boules plus près que la meilleure orange : **2 points**.",
      "L’étiquette « Le point » montre la meilleure boule pendant 3 secondes, puis s’efface. « Loupe » la rappelle. Pour toutes les distances : touche « Mètre », ou « +1 » à côté du score. Le jeu se voit du dessus, avec un cercle au ras de la meilleure boule et la liste des écarts sur le côté. « Stats » compare les deux côtés.",
      "Une boule est **nulle** dès que son point d’appui sort du terrain.",
      "**Égalité** : l’équipe qui vient de jouer rejoue, puis on alterne. Si l’égalité tient jusqu’au bout, personne ne marque.",
      "**But nul** : si le cochonnet sort ou se retrouve à moins de 3 m du rond, la mène s’arrête. Si une seule équipe a encore des boules, chacune lui vaut 1 point.",
      "**Fanny** : perdre sans marquer un seul point. Il faut alors aller embrasser Fanny.",
    ],
  },
  {
    id: "modes",
    name: "Les modes",
    lead: "Entre amis, contre les ordis ou tout seul.",
    title: "Les formats",
    cards: Object.entries(formats).map(([n, { name, boules }]) => [
      name,
      `${n} contre ${n}, ${boules} boules chacun.`,
    ]),
    terms: [
      ["À 3 ou à 5", "Complète avec des ordis, ou joue sans eux : 2 contre 1 ou 3 contre 2, toujours 6 boules par équipe. Seul face à deux, tu as 6 boules, tu pointes et tu tires. En ligne, lance la partie avec une place libre. Hors ligne, retire un ordi avec la croix."],
      ["Rejouer", "En ligne, chacun répond à la fin de la partie, et tout le monde voit qui dit oui ou non. La revanche part quand tous sont d’accord. Si le terrain était « Au hasard », elle se joue ailleurs."],
      ["Équipes", "En ligne, elles sont tirées au sort à chaque arrivée et chaque départ. Le capitaine peut refaire le tirage, ou choisir « À la main » : il touche un joueur, puis la place où le mettre."],
      ["En ligne", `Touche « Multi », puis crée un salon : les joueurs à l’accueil le voient et peuvent le rejoindre. Tu peux aussi partager son code ou inviter tes amis. Écris aux autres, envoie une réaction ou une phrase toute faite comme « On tire ? » : en bas à gauche sur ordinateur, tout en bas de l’écran sur téléphone. Tu peux couper le chat dans le menu.`],
      ["Compléter avec des ordis", "En Multi classique entre adultes, les ordis viennent des 50 joueurs du tournoi. Comme au tournoi, chacun apporte ses boules, son cochonnet, son rond et sa sacoche. Le capitaine choisit le niveau de tous. À la revanche, de nouveaux ordis entrent en jeu."],
      ["Faire une pause", "En ligne, ouvre le menu de la partie et touche « Faire une pause ». Si tout le monde dit oui, plus rien ne bouge, et tu peux même fermer le jeu : ta place est gardée 8 h. La partie repart quand chacun a touché « Reprendre »."],
      ["Tournoi à deux", `Dans « Multi » : toi et un ami, la même équipe du début à la fin, contre ${teams - 1} équipes d’ordis. ${rounds.length} tours, une défaite et c’est fini, et la finale se joue au Pastaga Masters. Pas d’accord sur les rôles ? « Au hasard » tire au sort qui pointe et qui tire, à chaque tour, et la réponse tombe pendant que le terrain charge. Entre deux tours, vous pouvez changer. Le tournoi vous attend ${cupLife / 86400000} jours : fermez le jeu quand vous voulez. Une finale jouée ou un titre, et chacun gagne un cadeau.`],
      ["Changer d’appareil", "Ton ordinateur s’éteint en pleine partie ? Ouvre le jeu sur ton téléphone avec le même compte Google et touche « Reprendre » : tu retrouves ta place et tes boules, en ligne comme contre les ordis. En ligne, l’ordi joue pour toi en attendant."],
      ["Aider ton coéquipier", "En équipe en ligne, pendant qu’il vise, tu vois le jeu du dessus. Touche un endroit : **« Donne ici »** au sol, **« Tire là »** sur une boule adverse ou sur le but. Seule ton équipe le voit."],
      ["Marquer une boule", "À ton tour, garde le doigt appuyé sur une boule adverse, sur le but ou sur le sol, de loin ou de près. Sur ordinateur, ou dans le Mètre, touche simplement la boule. Marquer ne vise pas : pour viser, glisse. La marque reste jusqu’à ton lancer, et ton coéquipier la voit. Recommence au même endroit pour l’enlever."],
      ["Tirer ou pointer", "En équipe en ligne, chacun répond « Tirer », « Pointer » ou « Je sais pas » avant la boule. On tire si la majorité le veut, sinon on pointe. « Je sais pas » laisse les autres décider. Dès que quelqu’un choisit, les autres ont 5 secondes pour répondre, sinon son choix l’emporte. Le pointeur peut lancer sans attendre, et le tireur peut encore prendre la main après le vote : tout le monde voit alors qu’il force le tir. Pas de question quand la meilleure boule adverse est à plus d’un mètre du cochonnet."],
      ["Ralenti", `Après un tir, touche « Ralenti » avant que sa jauge soit vide : tu le revois, de près puis du dessus. ${perTeam} par équipe et par partie, à partager entre coéquipiers. Il montre, il ne change ni le score ni les boules.`],
      ["Hors ligne", "Touche « Solo », puis « Contre les ordis » : tu as ta place, et des ordis jouent toutes les autres, avec toi comme en face."],
      ["Mode enfant", `Allume l’interrupteur « Enfant » de l’accueil. L’enfant choisit « Pointer » ou « Tirer », puis touche ce qu’il vise : une flèche le lui montre, et le jeu finit son geste. Au point, le cercle jaune montre où sa boule s’arrête, et une boule qui entre dans le cercle blanc marque. Le visage et l’étoile « +2 » montrent qui a le point, et combien. « Au hasard » change de terrain à chaque partie. Il a les deux jauges, comme les adultes, en plus facile. Contre un ordi qui pointe et qui tire, ou contre un parent, qui joue sans aide : sur le même écran, ou chacun sur son appareil avec « Deux écrans », seulement sur le même wifi. En ${kidGoal} points, sans chat. Pour en sortir, un parent maintient l’interrupteur 2 secondes. Un enfant peut aussi entrer dans une partie en ligne avec des adultes : interrupteur éteint, touche « Un enfant » en la rejoignant.`],
      ["Chrono", `${paces[1]} s par boule, en ligne et hors ligne. Il s’arrête pendant que tu vises ou que ta jauge tourne, et repart ${holding.rest} s après. En ligne, il s’arrête ${holding.most} s au plus par boule, pour ne pas bloquer les autres. À zéro, l’ordi lance à ta place une boule moyenne, et tout le monde le voit. Le rond et le cochonnet ne sont pas pressés.`],
      ["Ordis", `Trois niveaux, du plus facile au plus fort : ${listed(Object.values(levels).map((l) => l.name))}. Ils suivent les mêmes règles que toi. Une étiquette avec un robot suit leur prénom.`],
      ["Profils", "Touche le nom d’un joueur pour voir son niveau, ses boules et ses stats : dans le salon, dans « Stats » pendant la partie, ou dans tes amis. À côté d’un nom, ses victoires en vert et ses défaites en rouge. Seules les parties en ligne à plusieurs comptent, et en quitter une où un point est marqué compte comme une défaite."],
      ["Styles", "Dans « Mon joueur », choisis comment ton joueur tire et comment il pointe, accroupi ou debout. « Main » le rend droitier ou gaucher, « Main libre » met son autre main dans le dos ou la tend pour l’équilibre. Seule l’allure change : la boule va au même endroit, et ce n’est ni plus facile ni plus dur."],
      ["Entraînement", `Dans « Solo » : lance autant de boules que tu veux, au point ou au tir, sans adversaire. Ton lanceur joue de la main gauche ici. En partie, il retrouve ses styles choisis dans « Mon joueur ». Tu choisis la distance, tes boules et le terrain, et le jeu compte tes réussites. Rien à gagner : ni expérience, ni cadeau, ni stats.`],
      ["Défi du jour", `La même situation pour tout le monde, ${defiBoules} boules et un seul essai.`],
      ["Les 100 défis", `Une mène déjà commencée, et un bon lancer à trouver avant de le réussir. On part du n° 1, le plus facile, et on monte jusqu’au n° ${total}. Une étoile pour l’objectif, une pour le bon choix, et des indices si tu te trompes. Les dix derniers se jouent en 20 s par boule.`],
      ["Tir de précision", `En bas de l’écran des 100 défis. Une campagne de ${campaign.length} niveaux à passer un par un, jusqu’à la finale du championnat. L’épreuve officielle reste ouverte : ${stations.length} ateliers de ${distances.length} tirs, à ${listed(distances)} m. ${shots} tirs, ${perfect} points au plus.`],
      ["Niveaux, boules et ronds", `Finis tes parties pour passer de ${ranks[0].name} à ${ranks.at(-1).name} et débloquer ${Object.keys(series).length} séries de boules et ${Object.keys(rings).length} ronds de lancer. Les parties en multi font aussi gagner des cochonnets. Tout change d’aspect, pas de comportement.`],
      ["L’ardoise du bar", `Trois contrats à remplir en jouant, sous « Mon joueur » à l’accueil. Chacun rapporte ${gain} points d’expérience, même dans une partie perdue, et leur nombre fait gagner des ronds et des accessoires. Un contrat ne te plaît pas ? Change-le, puis un autre après chaque partie. À la fin d’une partie, ouvre ta sacoche : ce que tu as gagné est dedans. La plupart des parties n’en donnent pas : un cadeau se mérite, et « Plus que… » dit ce qui est proche.`],
      ["Terrains", `${listed(places.map((id) => maps[id].name + (nightOf(id) ? " (de jour ou la nuit)" : "")))}. Les règles sont les mêmes, pas le sol : il est décrit avant la partie. Le décor se retourne à chaque mène, puisqu’on change de côté. « Au hasard », déjà choisi, en tire un au lancement, comme à la roulette.`],
      ["Astuces", "Les astuces pour débutants expliquent les règles pendant la partie. Tu les actives ou les coupes avant de jouer ou dans le menu."],
    ],
  },
  {
    id: "mots",
    name: "Les mots",
    lead: "Pour parler comme au boulodrome.",
    terms: [
      ["Cochonnet, but, bouchon", "La petite boule à approcher."],
      ["Mène", "Une manche, du lancer du cochonnet au compte des points."],
      ["Avoir le point", "Avoir la boule la plus près du cochonnet."],
      ["Pointer", "Placer sa boule le plus près possible."],
      ["Donnée", "L’endroit où la boule tombe avant de rouler."],
      ["Tirer", "Chasser une boule adverse."],
    ],
    title: "Les coups que le jeu annonce",
    more: Object.values(calls).map(([name, text]) => [name.replace(/ !$/, ""), text]),
  },
];
