# Spec de gameplay

Ce document décrit comment le jeu doit se comporter. Il sert de référence commune à toutes les personnes et à tous les agents qui travaillent dessus. Il décrit la version de `main`, celle qui est en ligne. Le règlement officiel, et ce que le jeu en garde, est dans [REGLEMENT.md](REGLEMENT.md).

**Mode d'emploi.** Lis la section concernée avant de coder. Si ta pull request change un comportement ou une valeur décrits ici, mets la spec à jour dans la même pull request et ajoute une ligne au [journal](#journal). S'il manque ici un comportement du jeu, ajoute-le. Si le code et la spec se contredisent, préviens l'équipe avant de choisir. Une idée non décidée va dans [Pistes](#pistes-non-décidées), jamais dans les règles.

## Partie

- Deux équipes, **Les Cigales** et **Les Fadas**. La première au score choisi gagne : **13** pour une partie complète, ou **7** pour une partie courte. Le jeu propose 13 en doublette et en triplette, même à 3 ou 5 joueurs (Julian, 26 décembre 2026), et 7 en tête-à-tête. Le [mode enfant](#mode-enfant) se joue en 5. Le score est plafonné à cette valeur.
- **Tête-à-tête** : 1 contre 1, 3 boules chacun. **Doublette** : 2 contre 2, 3 boules chacun, par défaut. **Triplette** : 3 contre 3, 2 boules chacun. Il y a donc 3 boules par équipe en tête-à-tête, 6 dans les autres formats.
- **Sans ordis, quand il reste des places** : le format suit le nombre de joueurs, avec un joueur d'écart au plus entre les équipes. Hors tête-à-tête, chaque équipe garde 6 boules, partagées également.

| Joueurs | Partie | Boules de chacun |
| --- | --- | --- |
| **2** | Tête-à-tête | 3 |
| **3** | 2 contre 1 | 3 pour les deux, **6** pour la personne seule |
| **4** | Doublette | 3 |
| **5** | 3 contre 2 | 2 pour les trois, 3 pour les deux |

- Une mène rapporte donc au plus 6 points à 3 comme à 5. Les [tours](#tours) ne changent pas : c'est l'équipe qui n'a pas le point qui joue, quel que soit le nombre de joueurs.
- **Le terrain** se choisit avant la partie. **« Au hasard » est présélectionné à chaque nouvelle partie**, même si la précédente se jouait sur un terrain choisi (Julian, 25 décembre 2026 : « Terrain par défaut toujours hasard »). C'est la première ligne de la liste, au-dessus des photos des terrains. Il en tire un au lancement, parmi tous ceux du menu, avec les mêmes chances. Au Vieux-Port, le jour ou la nuit est tiré aussi, une chance sur deux. En ligne, c'est le serveur qui tire : tout le monde a le même. Pendant le chargement, les photos des lieux défilent comme une roulette et s'arrêtent sur le terrain tiré, avec son nom et son sol en quelques mots : 2,6 s de défilement, 0,9 s d'arrêt, puis au besoin l'attente du décor, 7 s en tout au plus. Un appareil qui réduit les animations montre tout de suite le résultat. La partie s'ouvre ensuite, et aucun ordi ne joue avant hors ligne. En ligne, le temps du premier tour court déjà. **À la revanche**, un terrain choisi à la main reste le même. Après « Au hasard », un autre est tiré à chaque fois, avec la roulette, jamais celui qu'on vient de jouer, les autres avec les mêmes chances (Julian, 25 décembre 2026). Le Vieux-Port de jour et de nuit comptent comme un seul lieu. Une partie commencée avant cette règle garde son terrain. « Au hasard » est aussi présélectionné au tir de précision, et le défi du jour tire toujours son décor. Le tirage se fait à l'ouverture de l'épreuve, et recommencer garde le terrain.
- **Le moment**, jour ou nuit, se choisit sous la liste des terrains, une fois un terrain choisi : avec « Au hasard », le choix est caché. Seul le Vieux-Port se joue la nuit : ailleurs, le bouton « Nuit » est visible mais grisé (Julian, 24 décembre 2026). **Le Pastaga Masters est en salle** (`indoor`) : le choix ne s'affiche pas, la lumière est toujours la même (Julian, 25 décembre 2026). En ligne, le moment choisi à la création du salon vaut pour tous. L'appareil ne retient ni le terrain ni le moment d'une partie à l'autre. Le moment ne change ni le sol ni les règles.
- Le format et le score se choisissent en préparant la partie ou à la création du salon. Ils tiennent jusqu'à la fin, revanche comprise. L'appareil retient le dernier score choisi à la main, un pour le tête-à-tête et un pour les équipes : changer de format n'efface aucun des deux. Un score choisi avant le 26 décembre 2026 ne vaut plus que pour le tête-à-tête. Une partie commencée avant ce choix continue en 13.
- **Le chrono** est le même dans toutes les parties : **30 s par boule**, en ligne comme hors ligne, arrêté pendant que le joueur vise (Julian, 1er janvier 2027). Il ne se règle pas. Détails dans [Temps pour jouer](#temps-pour-jouer).
- **L'écran de préparation** tient sans défiler sur un téléphone courant : le terrain en une seule carte (la toucher ouvre la liste), le format, les équipes, puis « Lancer la partie ». Le score, le niveau des ordis et les astuces sont repliés derrière une ligne qui les résume, par exemple « Premier à 13 · Avec astuces ». À la création d'un salon : le terrain, le format, le profil, et une ligne repliée pour le score, par exemple « Premier à 13 ». Le rôle se choisit sous les équipes, dans le salon comme sur l'écran de préparation ; au départ, c'est le dernier joué.
- Une équipe qui perd sans marquer est **Fanny**, en 13 comme en 7. Elle a droit à [sa scène](#la-fanny). Le commentateur ne le dit qu'en 13, car ses enregistrements disent « treize à zéro ».

Longueur moyenne d'une partie entre ordis Club au Vieux-Port, cochonnets compris (40 parties par case) :

| Format | En 13 | En 7 |
| --- | --- | --- |
| **Tête-à-tête** | 101 lancers, 15 mènes | 47 lancers, 7 mènes |
| **Doublette** | 158 lancers, 13 mènes | 86 lancers, 7 mènes |
| **Triplette** | 147 lancers, 12 mènes | 77 lancers, 6 mènes |

- Le [tirage au sort](#tirage-au-sort) désigne l'équipe qui ouvre la première mène. Ensuite, c'est l'équipe qui a marqué. Après une mène nulle, la même équipe ouvre à nouveau.

## Rôles

- En doublette, chaque équipe a un **pointeur** et un **tireur**. En triplette, un **pointeur**, un **milieu** et un **tireur**. Jamais deux fois le même rôle dans une équipe.
- **En tête-à-tête, personne n'a de rôle** : chacun pointe et tire, avec les boules et la jauge du profil **Milieu**, les mêmes pour les deux joueurs. Le jeu n'affiche pas de rôle.
- **À 3 contre 2**, l'équipe de deux a un pointeur et un tireur : au lancement, un milieu y prend le rôle libre. **À 2 contre 1**, la personne seule n'a pas de rôle : comme en tête-à-tête, elle pointe et tire avec les boules et la jauge du **Milieu**. Le jeu l'appelle « Polyvalent ».
- **Avant la partie**, « Ton rôle » est affiché sous les équipes, sur l'écran de préparation et dans le salon : un bouton par rôle, avec le nom de celui qui l'a. Le prénom du joueur est en vert foncé sur son rôle, sans le mot « Toi ». Un seul geste suffit. Toucher son propre nom ouvre aussi ce choix, avec les boules et le rond. Chaque rôle vient avec ses [boules](#boules).
- **Pendant la partie, l'équipe se réorganise pour la mène suivante** sur un seul écran, « Les rôles » (Julian, 26 et 27 décembre 2026). On l'ouvre à tout moment, même quand un autre joue, par le bouton **Rôles**, à côté du menu sur ordinateur, parmi les [actions](#outils-et-stats-en-direct) sur téléphone, par la même icône à côté des prénoms sur l'écran de fin de mène, ou en touchant un joueur de son équipe [dans le tableau de score](#profil-des-autres-joueurs). Le menu et l'ordre de jeu n'ont plus ce choix.
  - **Une place par rôle, un prénom dedans.** À deux, un appui échange les deux prénoms. À trois, le joueur de l'appareil est déjà choisi : il touche le rôle qu'il veut et échange avec celui qui l'a. Toucher son propre prénom le lâche, pour déplacer les deux autres. Les trois rôles peuvent donc tourner en une seule proposition.
  - **Les boules et les jauges changent avec le rôle, sans pénalité** (Julian, 1er janvier 2027). Le rôle fixe l'ordre de jeu et qui pointe ou tire ; les boules fixent les jauges, le cercle de visée et la physique. Un tireur qui devient pointeur a donc exactement les jauges d'un pointeur : « À sa main » est écrit sous « Pointer », et « Pas son fort » passe sous le tir. C'est vrai aussi pour les ordis. L'écran des rôles le dit avant de proposer. Une partie commencée avec l'ancienne règle, où chacun gardait ses boules, passe à celle-ci à sa mène suivante.
  - **On propose, chacun répond, sans vote.** Seules les personnes dont le rôle change répondent. **Un ordi et un enfant acceptent d'office.** Un seul « Non » suffit à tout laisser comme avant.
  - Le coéquipier lit « Julian te propose Tireur » au-dessus des commandes, avec **Non** et **Oui**. **Rien ne s'affiche pendant son propre tour** : seul un « ! » reste sur le bouton Rôles, ou sur l'icône des actions. La demande revient dès qu'un autre joue, et sur l'écran de fin de mène.
  - Le bouton Rôles porte un sablier tant qu'on attend une réponse, puis une coche verte quand l'échange est prévu. Un message le dit aussi : « C'est d'accord, tu seras tireur à la mène 5. »
  - **L'échange se fait à la mène suivante**, ou tout de suite entre deux mènes. Le règlement laisse les coéquipiers libres à tout moment ; le jeu attend la fin de la mène (Julian, 28 décembre 2026). **D'ici là, le rôle actuel reste écrit en haut à droite**, même pendant les jauges : « Encore pointeur », puis « Tireur à la mène 5 » (`RoleStill`).
  - **Annuler l'échange** : celui qui a proposé, ou une personne dont le rôle change, tant qu'il n'est pas fait, même après l'accord. Les autres sont prévenus.
  - **Une seule proposition à la fois par équipe.** Deux personnes proposent la même chose en même temps : c'est un accord. Sinon la première arrivée reste, et la seconde personne la voit. Elle peut alors en proposer une autre, qui la remplace et demande de nouvelles réponses.
  - **Sans réponse, rien ne change et la partie n'attend pas** : « Continuer » marche comme d'habitude, et la proposition reste ouverte pendant la mène suivante. Si celui qui a proposé quitte la partie, elle disparaît. Si c'est celui qui devait répondre, l'ordi qui le remplace accepte.
  - Une demande ne touche ni au temps du tour ni au lancer en cours. L'autre équipe ne la voit pas.
  - Le nouveau rôle tient jusqu'au prochain échange, revanche comprise.
  - **Après la partie, on peut encore changer de rôle pour la revanche** (au [tournoi à deux](#tournoi-à-deux), le choix du salon revient à la place) : un bouton « Pointeur · Changer de rôle » est au-dessus de celui qui relance. L'échange accepté est fait tout de suite. En ligne, le coéquipier lit la demande au même endroit, avec **Non** et **Oui**, et la revanche attend sa réponse, sauf s'il est déconnecté.
  - Un joueur seul dans son équipe et un enfant ne proposent pas de changement.
- Le menu et l'écran des rôles restent ouverts pendant que les autres jouent. Ils se ferment quand c'est à soi.
- Avant la partie, prendre le rôle d'un coéquipier lui donne celui qui reste. Un joueur qui rejoint une équipe où son rôle est pris en reçoit un libre. Le salon retient le rôle demandé : si les équipes changent, le joueur le retrouve dès qu'il est libre.
- L'ordi qui remplace un joueur parti garde son rôle, jusqu'à un échange.

## Tête-à-tête

Les règles et les réglages ci-dessous sont les mêmes pour les deux joueurs, hors ligne comme en ligne.

- **Boules** : 3 chacun, celles du profil Milieu (710 g, 74 mm). Une mène rapporte donc 3 points au plus.
- **Gestes** : chacun a les quatre [lancers](#lancer), Rouler, Pointer, Portée et Au fer. Avant chaque boule, il choisit seul entre « on pointe » et « on tire », et peut changer d'avis jusqu'à son lancer. On peut [tirer même sans boule adverse au sol](#tours).
- **Tours** : le tirage au sort désigne celui qui lance le premier cochonnet et la première boule. Ensuite, celui qui n'a pas le point joue, et le gagnant de la mène ouvre la suivante, comme dans les autres formats.
- **Jauges** : la ligne puis la force, à la même vitesse pour les deux joueurs. « Se débrouille » est écrit sous tous les lancers. Le [cercle de visée](#à-chacun-son-geste) fait 32 cm de rayon au point, 25 cm au tir.
- **Contre un ordi** : il a les mêmes boules et les mêmes effets d'écart. Seuls sa précision et ses choix dépendent du [niveau](#ordis). Il suit la colonne du Milieu.

Effet d'un écart d'une demi-jauge à 8 m, avant l'[effet de la distance](#plus-cest-proche-plus-cest-simple), et largeur du vert, en part de la jauge entière :

| Geste | Traversée | Effet : ligne, force | Vert de la ligne à 6, 8 et 10 m | Vert de la force à 6, 8 et 10 m |
| --- | --- | --- | --- | --- |
| **Pointer** | 1,25 s | ±0,45 rad, ±38 % | 12,5, 5,6 et 3 % | 9,8, 5,8 et 3,9 % |
| **Portée** | 0,9 s | ±0,43 rad, ±110 % | 9,8, 4,4 et 2,3 % | 2,8, 1,6 et 1,1 % |
| **Rouler** | 1,25 s | ±0,36 rad, ±32 % | 17,2, 7,7 et 4,1 % | 17,5, 10,3 et 6,9 % |
| **Au fer** | 0,9 s | ±0,138 rad, ±36 % | 7,1, 6,2 et 3,2 % | 6,9, 5,9 et 3,3 % |

À 8 m, l'aiguille reste donc environ 70 ms dans chaque vert avec « Pointer », 39 puis 15 ms avec « Portée », et 55 ms avec « Au fer ». À titre de repère, 20 ms de retard à chaque geste suffisent pour perdre 55 % des mènes contre un joueur d'adresse égale, et 40 ms pour en perdre 80 % (joueurs simulés, 25 ms d'écart type, 1 500 mènes au point, mesuré avant #392). C'est pourquoi [le geste compte là où l'aiguille se voyait](#lancer). Le vert du point et celui du tir ne promettent pas la même chose : au point, il dit que la boule fait ce que le joueur a voulu, pas qu'il a bien choisi sa [donnée](#la-donnée-et-la-roulade). Au tir, il montre ce qui chasse une boule isolée, sur un sol plat. Quand on [tire court](#raspaille), il ne compte ni le rebond, ni le gravier, ni les cailloux.

## Terrain et cochonnet

- Le terrain mesure 4 × 15 m. On joue depuis un [rond](#rond-de-lancer) de 50 cm. Les distances de lancer se mesurent depuis le bord du rond.
- L'équipe qui ouvre [lance le cochonnet](#lancer-du-cochonnet), puis la première boule. À la première mène, elle [pose d'abord le rond](#place-du-rond).
- Le cochonnet doit s'arrêter **entre 6 et 10 m**, à 50 cm au moins de la ligne du fond et dans le terrain. Sinon, il est raté et passe à l'équipe adverse.
- On vise ensuite n'importe où dans le terrain, à partir de 1,30 m du centre du rond.
- À la mène suivante, on joue dans l'autre sens, depuis [l'endroit où était le cochonnet](#place-du-rond).
- **Sortie (règlement FIPJP 2027, art. 9 et 19)** : une boule ou un cochonnet est nul dès que son point d'appui au sol passe la ligne, même s'il pouvait revenir. À cheval sur la ligne avec l'appui dedans, il reste bon. En l'air, il n'est pas encore sorti. Un lancer est suivi 8 s au plus : une boule encore en l'air au-delà des lignes à ce moment-là est nulle, car elle ne peut retomber que dehors. [Texte du règlement](https://www.ffpjp06.fr/wp-content/uploads/2026/12/FIPJP-Reglement-officiel-du-jeu-de-petanque-version-2027-FR.pdf).

### Place du rond

D'après le [règlement FIPJP 2027](https://www.ffpjp06.fr/wp-content/uploads/2026/12/FIPJP-Reglement-officiel-du-jeu-de-petanque-version-2027-FR.pdf), art. 6 et 7. Le code est dans `lib/circle.mjs`.

- **Première mène, revanche comprise : l'équipe tirée au sort choisit.** Son pointeur glisse le rond ou touche le terrain, puis appuie sur « Poser le rond ». Au clavier : flèches, puis espace. C'est ensuite lui qui lance le cochonnet. Une fois posé, le rond ne bouge plus de la mène.
  - Le centre du rond va de 0,80 à 4,20 m de la ligne derrière lui, et jusqu'à 1,60 m de l'axe du terrain. Un cadre en pointillé montre la zone. Un lancer de 10 m y a toujours la place, à 50 cm de la ligne du fond.
  - Sans rien toucher, il est dans l'axe, à 1,05 m de la ligne.
  - La vue est fixe, derrière et au-dessus du bout du terrain : le rond bouge, pas le sol. La loupe est coupée.
  - Le rond avance comme le doigt à l'écran, d'où que parte le geste : le doigt n'a pas à le cacher. Un simple appui le met à cet endroit. Contre un bord de la zone, il glisse le long, et repart dès que le doigt revient.
- **Mènes suivantes : il se place tout seul là où était le cochonnet**, et on joue dans l'autre sens.
  - **Recul** : s'il est à plus de 4,20 m de la ligne derrière lui, un lancer de 10 m n'a plus la place. Il recule à 4,20 m, dans l'alignement de la mène précédente. C'est le cas le plus courant sur un terrain de 15 m.
  - **Bord** : trop près d'une ligne, il s'en écarte jusqu'à la zone ci-dessus.
  - **Cochonnet sorti** : on repart de l'endroit où il était avant le lancer qui l'a sorti. Le règlement parle du point où il était « à la mène précédente » sans décrire ce cas : c'est une lecture du jeu.
- **En ligne**, celui qui choisit est seul à voir le rond bouger. Les autres le voient une fois posé. Il a 60 s, puis de nouveau 60 s pour le cochonnet ([Temps pour jouer](#temps-pour-jouer)). Hors délai ou absent, le rond reste où il était au départ et le cochonnet part aussitôt.
- **Un ordi** pose le sien au hasard dans la zone, à 1,20 m de l'axe au plus, plus souvent près de la ligne.
- Le tir de précision, le défi du jour et les 100 défis gardent leur rond, dans l'axe à 1,05 m, pour que les scores se comparent.
- Écarts avec le règlement : reculer le rond y est un droit, ici le jeu recule toujours. Le cochonnet pourrait partir dans toutes les directions, ici on change de sens à chaque mène.

### Lancer du cochonnet

- **Le geste, à la souris ou au doigt** : on appuie n'importe où sur le terrain, on tire en arrière, vers le bas de l'écran, et on lâche. **Plus on tire, plus le cochonnet part loin**, et il part à l'opposé du geste, tel qu'on le voit à l'écran. Un seul geste suffit, sans bouton.
  - La distance va de 3 à 13 m et grandit régulièrement avec la longueur du geste : 3 m quand on a tiré de 5 % de la hauteur de l'écran, 13 m à 24 % et au-delà. La zone valable occupe donc 40 % de la course. Le geste tient sous le rond, sur téléphone comme sur ordinateur.
  - **Rien n'annonce le résultat** : ni l'endroit où le cochonnet va tomber, ni sa distance, ni une couleur pour dire que c'est bon. Le joueur juge sa force.
  - **Deux traits au sol marquent 6 et 10 m pendant 3 s, puis s'effacent** en 0,4 s, pour ne pas trop aider (`tuning.jack.marks`, `marksNow` dans `lib/court.js`). La distance est écrite sur chaque trait, le plus à droite possible sans passer sous un panneau (`keepOnLine`, `lib/tag.mjs`).
    - **Les traits et leurs distances sont posés sur le sol et ne sautent jamais** quand la caméra bouge. Ils sont dessinés dans la même image que le terrain (`lib/marks.js`). Une distance garde sa place pendant tout le lancer : elle glisse seulement le long de son trait pour rester à l'écran (`slideIn`), et s'efface le temps que le cochonnet passe devant elle.
    - Les 3 s partent quand le joueur voit le terrain et peut lancer. Elles attendent la fin d'un mouvement de caméra et de l'annonce d'un jet raté, sauf s'il commence son geste avant.
    - Les traits ne reviennent pas pour le même lancer, ni en tirant en arrière, ni après un geste annulé. La pastille « 6 à 10 m, un seul essai » reste.
    - C'est pareil sur tous les terrains, hors ligne et en ligne, à la souris, au doigt et au clavier. Ceux qui regardent un autre lancer gardent les traits, jusqu'à l'arrêt du cochonnet.
  - **La flèche de puissance** part du rond, dans la direction du lancer. Elle grandit, se soulève du sol et passe du crème au jaune doré avec la force, avec son ombre dessous. Ni rouge ni bleu : ces couleurs sont aux équipes. Sa pointe reste à moins de 3 m du rond : elle ne montre pas où le cochonnet tombe.
  - **Elle se balance de plus en plus avec la force**, et le cochonnet avec : jusqu'à ±13 cm en longueur et ±0,4° en direction à 6 m, ±47 cm et ±1,5° à 10 m. Le mouvement est lent, comme une respiration (une à deux secondes par va-et-vient), jamais un tremblement. Ce n'est pas un tirage au sort : c'est l'instant du lâcher qui compte, tel qu'on le voit à l'écran.
  - **Le cochonnet est à sa vraie taille** (30 mm) dans la main de [son joueur](#le-lanceur), debout dans le rond, la même que pendant le vol. Sans lui, il est posé dans le rond. Sur ordinateur, celui en main, en bas de l'écran, garde aussi sa vraie proportion avec une boule (30 mm pour 73 mm).
  - La distance s'affiche une fois le cochonnet arrêté, et l'annonce la rappelle s'il est trop court ou trop long.
  - L'annonce d'un jet raté reste 3 s au plus et s'efface dès que le joueur suivant commence son geste.
  - **Annuler** : revenir à moins de 5 % sous le point de départ et lâcher, ou Échap. Tirer vers le haut ou seulement sur le côté ne lance rien. Annuler ne compte pas comme un essai.
- **Au clavier** : les flèches choisissent la direction. On maintient la barre d'espace, la même flèche monte de 3 à 13 m en 1,5 s, puis redescend, sans fin, et on relâche à la bonne force. On peut aussi appuyer une fois pour partir et une fois pour arrêter. Il accélère avec la distance : un long est plus dur à arrêter. Échap annule.
- La direction reste dans le terrain, à 8,25 m devant le rond.
- **La force décide où il s'arrêterait sur un sol plat et nu. Le vrai sol fait le reste** : rebonds, cailloux, pente et vitesse du terrain ([physique du cochonnet](#physique-du-cochonnet)). Le geste compte là où on le voyait à l'écran, comme pour l'aiguille.
- **Jet raté** ([règlement FIPJP 2027](https://www.ffpjp06.fr/wp-content/uploads/2026/12/FIPJP-Reglement-officiel-du-jeu-de-petanque-version-2027-FR.pdf), art. 7 et 8) : trop court, trop long, à moins de 50 cm de la ligne du fond, ou sorti du terrain. Aucun minimum n'est demandé avec les lignes de côté. Le jeu annonce la raison.
  1. Chaque équipe n'a **qu'un essai**. Raté, le cochonnet passe à l'équipe adverse, qui le lance à son tour, du même rond.
  2. Si elle rate aussi, il revient à la première équipe, qui le **pose à la main** : elle choisit l'endroit exact, limité à la zone valable, sans risque. Il ne sent pas le sol.
- **La première boule reste à l'équipe qui ouvre la mène**, même si l'autre a lancé le cochonnet (art. 7 et 16).
- Dans chaque équipe, c'est le pointeur qui lance ou pose le cochonnet.
- C'est la règle 2027 : l'équipe adverse lance à son tour, elle ne pose pas (art. 8).

### Rond de lancer

- Sept ronds OBTUS (`lib/rings.mjs`), d'après les modèles du commerce : **pliants** à huit segments (tricolore, noir et jaune, rouge) et **rigides** (corail, jaune, rouge, vert). Tous font 50 cm à l'intérieur et 56,6 cm à l'extérieur : **le choix ne change rien aux lancers**. Tout le monde commence avec le corail ; les autres se débloquent avec les [niveaux](#niveaux-et-collection-de-boules).
- S'y ajoutent deux ronds gagnés avec les [contrats du bar](#la-sacoche-lardoise-et-plus-que), « Le zinc » (rigide, gris clair) et « L'ardoise » (pliant, anthracite et crème).
- S'y ajoutent deux ronds de **MS PASTAGA**, le rival : rigide marine à logo blanc (1 200 boules jouées en multi), pliant à segments blancs et marine (165 parties finies en multi) (#324).
- S'y ajoutent cinq ronds [offerts](#cadeaux-exclusifs), de même taille : deux rigides (menthe, lavande) et trois pliants (cadran solaire, cible, laurier).
- Le rond se choisit dans [« Mon joueur »](#mon-joueur), ou avant une partie dans « Ma boule et mon rond ». Les ronds à débloquer y sont montrés avec leur niveau. L'appareil retient le dernier choisi. Sans choix, ou si le rond choisi n'est pas encore débloqué, on joue avec le corail, sur tous les terrains. Une partie où personne n'a de rond prend aussi le corail.
- **Hors ligne**, le rond choisi sert à toutes les mènes. Il sert aussi au tir de précision, au défi du jour et aux 100 défis.
- **En ligne**, le rond d'une mène est celui du joueur qui lance le cochonnet en premier, et tout le monde voit le même. Les ordis équipés du Multi classique ou du tournoi apportent le leur. Un ordi sans rond prend celui d'un coéquipier, sinon celui d'un autre joueur.
- **Chaque rond porte le logo OBTUS**, sauf les deux de MS PASTAGA qui portent le leur (`lib/ms-pastaga.mjs`), sur le terrain comme dans tous les menus qui le montrent : quatre fois sur un rigide, deux fois sur un pliant. Le corail et les pliants ont l'ancien ovale, les autres les lettres d'aujourd'hui.
- Une couleur de rond n'indique pas une équipe, même en rouge ou en bleu.
- **À chaque mène, celui qui lance le cochonnet arrive droit à la vue de lancer** : aucun autre plan ne passe avant. À la première mène de la partie seulement, un plan large du lieu s'affiche 1,5 s, ou 4,8 s avec l'[entrée dans le noir](#le-spectacle-du-pastaga-masters) du Pastaga Masters. Viser ou lancer le termine tout de suite. Le rond n'a plus son propre plan, sauf au tir de précision : 1,3 s avant le premier tir. Celui qui attend a déjà [ses propres vues](#quand-un-autre-joue).
- **Pendant le lancer du cochonnet**, la caméra recule : on voit le rond en bas et le terrain jusqu'à 12 m. **Dès qu'on lâche, elle tourne autour du rond pour se mettre pile dans le dos de son joueur**, le temps que son bras revienne (0,22 à 0,47 s), et y reste : le cochonnet file droit devant sa main, même lancé de côté (Julian, 28 décembre 2026 : « il ne part pas droit face au bras ») (#110). Après un jet raté, elle revient dans l'axe pendant les 0,6 s de la fin. Elle ne tourne pas si l'appareil demande moins d'animations, ni si le joueur en 3D n'est pas là (`behindThrow`, `goesBehind`, `lib/cameras.mjs`). Une fois le cochonnet posé, le rond reste à l'image à chaque lancer : sa distance au cochonnet aide à juger la force.

### Cochonnets à gagner

- **Quinze cochonnets** (`lib/jacks.mjs`), à l'étape Boules de [« Mon joueur »](#mon-joueur). Tout le monde commence avec **le tout pourri**. Les quatorze autres se gagnent et sont presque neufs :

| Cochonnet | À quoi il ressemble | Condition |
| --- | --- | --- |
| **Le tout pourri** | Couleur du terrain, peinture partie par plaques, marques de dents, « Dédé » écrit sur un bout de ruban | Aucune |
| **DÉCATHLONG premier prix** | Vert citron, logo bleu, étiquette à 0.99 | 900 points d’expérience |
| **OBTUS réglementaire** | Jaune citron à bague noire sur tous les terrains, logo OBTUS | 15 parties finies en multi |
| **OBTUS rouge** | Rouge à bague crème sur tous les terrains, logo OBTUS | [Cadeau](#cadeaux-exclusifs) : niveau 20 du tir de précision |
| **COCHONNOU** | Couleur du terrain, saucisson, sur un ruban de nappe à carreaux quand il est rouge | 30 parties finies en multi |
| **ORANGINETTE** | Couleur du terrain, logo | 12 500 points d’expérience |
| **La Fanny** | Violet, « Fanny 13-0 » | 3 Fannys reçues en multi |
| **Vert fluo** | Vert, logo OBTUS noir | 60 parties finies en multi |
| **L'ÉPIQUE** | Couleur du terrain, logo du journal | 20 000 points d’expérience |
| **RICARREAU** | Couleur du terrain, soleil et plaque bleue | 15 carreaux en multi |
| **Rose fluo** | Rose, logo OBTUS crème | 20 biberons en multi |
| **MS PASTAGA** | Couleur du terrain, logo du rival sur une bande : blanche et marine sur le rouge, marine et blanche sur le jaune | 40 biberons en multi |
| **Tricolore** | Bleu, blanc, rouge. Au Candou, à La Ciotat et au Pastaga Masters, une écharpe tricolore sur la couleur du terrain | 55 victoires en multi |
| **Le marbré** | Volutes rose vif et violettes | 300 tirs réussis en multi |
| **Le coq** | Vert émeraude, coq crème | 100 victoires en multi |

- **Ils se méritent** (Julian, 27 décembre 2026 : « Rend plus compliqué ça »). Le premier demande environ 13 parties, les plus durs autour de 200 pour un joueur moyen. « En multi » veut dire une partie en ligne finie, jouée par au moins deux personnes ; les niveaux montent aussi contre les ordis.
- **Repères**, mesurés en faisant jouer l'ordi Club à toutes les places, en tête-à-tête et en doublette (724 parties) : un carreau toutes les 6 à 23 parties par joueur, un biberon toutes les 6 à 23, 1,4 à 4,5 tirs réussis par partie. Une Fanny tombe surtout en 7 points. Un bon joueur va plus vite.
- **Un cochonnet déjà gagné le reste**, même gagné avec les conditions d'avant.

- **OBTUS est jaune sur tous les terrains, OBTUS rouge est rouge partout** (Julian, 28 décembre 2026). Ce sont deux cochonnets différents, et le rouge ne se gagne que dans la campagne de tir.
- **Seul le dessin change** : ni la taille, ni la masse, ni la roule.
- **Il doit se voir du rond, sur tous les terrains** (Julian, 27 décembre 2026). La couleur du terrain est rouge, ou jaune citron au Vieux-Port, de jour et de nuit (`jack`, `lib/maps.mjs`). Un cochonnet n'a sa propre couleur que là où elle se voit aussi bien. Ailleurs (`dull`), il prend celle du terrain et garde son dessin. Tous ont été comparés au sol sur des images du jeu, sur les six terrains.
- **Le cochonnet d'une mène est celui du joueur qui l'ouvre**, donc du pointeur de l'équipe qui la lance, et tout le monde voit le même (`g.but`), même si l'adversaire le pose après un jet raté. L'affiche du [tirage au sort](#tirage-au-sort) le montre au début de la partie. Un ordi équipé en Multi classique ou au tournoi lance le sien. Un ordi sans matériel emprunte celui d'un coéquipier, sinon celui d'un autre joueur.
- **RICARREAU, clin d'œil à un alcool, ne sort pas quand un enfant joue** (`grown`) : le tout pourri prend sa place.
- Il sert aussi hors ligne, au tir de précision, au défi du jour et aux 100 défis. En mode enfant, on joue avec le tout pourri.
- **Couleurs écartées** : le buis brut se perd dans le sol, le noir ressemble à un caillou, le blanc et le rose pâle s'effacent. Ni tout bleu ni tout orange, les couleurs des équipes.

### Sacoches

- **La sacoche de chaque joueur est posée au bord du terrain pendant la partie** (Julian, 27 décembre 2026), entre la ligne et la bordure : l'équipe bleue à gauche, l'équipe orange à droite, vue du rond. La première est à 9,3 m du rond, les suivantes 1 m plus loin chacune, plus près si la ligne du fond est à moins de 40 cm de la dernière. Elles changent de bout avec les joueurs (`lib/bag-spots.mjs`).
- **Quinze sacoches** (`lib/bags.mjs`), à l'étape Boules de [« Mon joueur »](#mon-joueur) :

| Sacoche | À quoi elle ressemble | Condition |
| --- | --- | --- |
| **Le porte-boules de la plage** | Râtelier en plastique noir, avec les vraies [boules de plage](#niveaux-et-collection-de-boules) du jeu, soleils et rainures compris : quatre bleues, quatre rouges. Un cochonnet manque | Au départ, mis d'office |
| **Valisette « Jeu de boules »** | Noire à liseré jaune, « JEU DE BOULES » écrit en jaune | Au départ |
| **Le coffret en bois** | Ouvert, six boules chromées, poignée noire | Au départ |
| **Trousse DÉCATHLONG** | Grise, fermeture et liserés vert citron | 3 600 points d’expérience |
| **La chaussette de foot** | Trois boules dans une chaussette blanche à bandes rouges, un nœud au bout | 9 000 points d’expérience |
| **Toile OBTUS** | Toile écrue, liserés bordeaux, anses en cuir | 25 000 points d’expérience |
| **Mallette de concours** | Noire et jaune, logo OBTUS | 60 victoires en multi |
| **Sacoche en cuir du papé** | Cuir brun usé, deux sangles à boucle de laiton | 130 victoires en multi |
| **Le casse-croûte** | Vichy, couvercle crème et écusson du charcutier | 7 900 points d’expérience |
| **Sac à dos ELDÉRAPE** | Toile marine, double compartiment et poche frontale | 38 victoires en multi |
| **Le vestiaire MS PASTAGA** | Sac de club bordeaux à deux anses | 8 500 boules en multi |
| **Housse OBTUS** | Étui nervuré et logement jaune du cochonnet | 2 tournois à deux gagnés |
| **Sellerie SHILTONTON** | Cuir cognac et surpiqûres crème | 162 victoires en multi |
| **Le cuir de minuit** | Cuir noir et deux boucles argentées | 202 victoires en multi |
| **Le coffre des finales** | Mallette carbone et fermoirs dorés | 4 tournois à deux gagnés |

- Les premières conditions étaient trop faciles (Julian, 29 décembre 2026). Une sacoche déjà gagnée le reste.
- **Les ordis du casting en Multi classique adulte et au tournoi ont leur propre sacoche.** Les autres n’en ont pas. L'ordi qui remplace un joueur parti n'en montre pas non plus.
- **Elle ne change aucun lancer** : une boule sortie qui roule jusque-là passe à travers.
- **En ligne, tout le monde voit la sacoche de chacun.** Une sacoche inconnue, ou un jeu ouvert avant leur arrivée, montre le porte-boules de la plage. Un enfant l'a aussi.
- Dédé ne parle que de la sacoche qu'on voit : la valisette « Jeu de boules » d'un débutant, ou la chaussette de foot à tout niveau (voir « Boules de plage »).

### Marques inventées

Le jeu a ses marques, des parodies à la façon de GTA, jamais un vrai nom ni un vrai logo. La fiche de chaque sponsor (identifiant, métier, slogan, logo, couleurs, présence devant un enfant) : [MARQUES.md](MARQUES.md).

**Avec un logo** :

| Marque | Clin d'œil | Où on la voit |
| --- | --- | --- |
| **OBTUS** | Le fabricant de boules | Boules, ronds et serviette partout, panneaux du Pastaga Masters, cochonnets réglementaire, vert et rose, bob de [Tonton Jo](#chacun-sa-tête) |
| **L'ÉPIQUE** | Le quotidien sportif | Panneaux du Pastaga Masters, cochonnet |
| **DÉCATHLONG** | Le magasin de sport, pour le matériel premier prix | Le Vieux-Port, côté mairie. Cochonnet, [trousse](#sacoches), visière de [Fanny](#chacun-sa-tête), T-shirt et short |
| **COCHONNOU** | Le saucisson, dont la ficelle finit sur un cochonnet | Parc du Candou, barrière du milieu. Cochonnet |
| **ORANGINETTE** | La boisson à l'orange | La Ciotat, mur du fond. Cochonnet |
| **RICARREAU** | Le pastis, son soleil est strié comme une boule | Le Vieux-Port, côté port. Cochonnet. **Jamais quand un enfant joue** : NAVETTES PEUT-ÊTRE (« Des biscuits, quand on arrive ») prend la place de son panneau |
| **PASTAG TV** | La chaîne du club | Panneaux du Pastaga Masters |
| **SAINT-PASTAGA** | La grande fête de Carmaux et son concours de pétanque (« Carmaux, sa fête, ses boules ») | Parc du Candou, barrière du milieu, devant les arcades |
| **TCHATCHE PIZZA** | Une pizzeria de Carmaux (« livrée tiède, racontée chaude ») | Parc du Candou, une barrière à chaque bout |
| **VINOBOULIE** | Des vignerons du Tarn (« les vignerons de la boule ») | Parc du Candou, devant le pavillon. **Jamais quand un enfant joue** |
| **MS PASTAGA** | Le rival d'OBTUS, boules et tenues (« On y va tous les dimanches ») | Quatre [séries de boules](#latelier-des-boules), deux [ronds](#rond-de-lancer), un [cochonnet](#cochonnets-à-gagner), panneaux du Pastaga Masters, sponsor des maillots. Hauts, bas, chaussures, casquette et bob [MS Pastaga](#mon-joueur) |
| **ELDÉRAPE** | Les tenues de sport, dont la boule dérape | Hauts, pantalon, chaussures, casquette et visière Eldérape |
| **SHILTONTON** | Le sportswear chic (« Sportswear de Tonton ») | Hauts, bermuda, chaussures et casquette Shiltonton |
| **CLUB PÉTARD** | La marque de club, avec son pétard à mèche | Hauts, bermuda, chaussures, casquette et bob Club Pétard |
| **PÉTANQUE AU FER** | Les tenues de club, la boule sort de la forge | Sweats, jogging, montantes et casquette Au Fer |
| **S·N CARREAUSSERIE** | Un marchand de voitures des environs d'Albi (« on prend la place de l'autre ») | Parc du Candou, devant les arcades |

**Des enseignes, sans logo**, dans les décors :

| Terrain | Marques |
| --- | --- |
| Le Vieux-Port, jour et nuit | SARDINE TRANSPORTS (« On bloque le port, pas votre colis »), ANIS MÉDISANT (« Il délie les langues »), LE GRAND CAGNARD, SAVON LA GLISSADE (« Lave tout, sauf une Fanny »), BAR DES MAUVAIS PERDANTS |
| Parc du Candou, sur les barrières des coins | COUP D'GRISOU (« le biscuit qui pète sous la dent »), CHAUFFAGE LE MINEUR (« on va le chercher au fond »), GARAGE DU TERRIL (« on remonte toujours la pente »), BOULANGERIE LA GALERIE (« des miches qui viennent du fond »). VERRES KASSÉ (« fragile depuis toujours ») remplace VINOBOULIE quand un enfant joue |
| Le terrain vague | PROMO-LOT (« Bientôt 40 pavillons », livraison été 2009), GARAGE ÇATOUSSE (« On répare, on sait pas quoi ») |
| La Ciotat | CHANTIER TANQUÉ (« Des bateaux qui bougent pas »), CINÉ L'ARRIVÉE DU BUS (« Il a toujours du retard »), BOULANGERIE LA CROÛTE (« Du pain sur la planche ») |

SARDINE TRANSPORTS est aussi le sponsor des maillots du public au Vieux-Port et à La Ciotat.

### Physique du cochonnet

C'est une petite bille de bois, pas une boule. Les mêmes règles valent au lancer et quand une boule le touche, sauf le freinage en plus d'un but touché.

| | Cochonnet | Boule du Milieu |
| --- | --- | --- |
| Masse, diamètre | 15 g, 30 mm (règlement, art. 3 : 10 à 18 g, 30 mm à 1 mm près) | 710 g, 74 mm |
| Freinage en roulant | **1,38 m/s²** | 1,88 m/s² |
| Freinage en plus, une fois touché (`rub`) | **1,8 m/s²** pour chaque m/s au-dessus de 1 m/s | Aucun |
| Vitesse de chute rendue par un rebond (`rebound`) | **36 %**, à 30 % près selon le gravier (`lift`) | 15 % |
| Vitesse gardée à la première chute, puis à chaque rebond (`keep`) | 51 %, puis **85 %** | 45 % en « Pointer », puis 72 % |
| Déviation d'un rebond par le gravier (`grain`) | **3 fois** celle d'une boule | 1 |
| Caillou pris de côté (`veer`) | Jusqu'à **0,8 rad** (46°) | Déviée, avec un [petit saut](#la-boule-qui-roule) |
| Caillou pris en plein | Perd jusqu'à 20 % de sa vitesse et **saute** (`skip`) | Saute et freine, ou **s'arrête net** sur un gros |

- Les effets d'un caillou sont donnés pour un rayon de 1,8 cm : moins pour un plus petit, un peu plus pour les plus gros.
- La masse et la taille viennent du règlement. Le freinage et les rebonds sont réglés à l'œil et par simulation, pas mesurés sur un vrai terrain. À confirmer en jouant.
- **L'imprévu vient du sol, jamais d'un tirage pendant le lancer** : le même geste sur le même sol donne le même résultat, en ligne, au défi du jour et aux 100 défis. Sur un sol sans relief, comme au tir de précision, il n'y a pas d'imprévu.
- **Au lancer, il part dans le prolongement du bras**, à 30° environ au-dessus du sol (26 à 31° selon la force), et monte à 1,30 m pour un lancer à 8 m (Julian, 28 décembre 2026 : « la trajectoire n'est pas naturelle ») (#103). Il reste 0,83 s en l'air à cette distance (`flight`, `tuning.jack`).
- Il tombe à un peu plus de 60 % de la distance, rebondit d'une vingtaine de centimètres, puis roule. Écart avec la distance donnée par la force, pour un lancer à 8 m (1 200 sols) :

| | Le Vieux-Port | Parc du Candou | Le terrain vague | La Ciotat | Pastaga Masters |
| --- | --- | --- | --- | --- | --- |
| Longueur, au milieu | -19 cm | **+38 cm** | -29 cm | -9 cm | **-51 cm** |
| Longueur, neuf fois sur dix | de -89 à +52 cm | de -14 à +91 cm | **de -220 à +64 cm** | de -46 à +26 cm | de -99 à +1 cm |
| Côté, un lancer sur deux / neuf sur dix | 18 / 47 cm | 10 / 25 cm | 26 / 73 cm | 5 / 13 cm | 13 / 29 cm |
| Jets ratés, force à 6,5 m / 8 m / 9,5 m | 14 / 0 / 7 % | 0 / 0 / **45 %** | 29 / 7 / 10 % | 1 / 0 / 1 % | **34** / 0 / 0 % |

  **Viser le milieu de la zone est donc le choix sûr.** Un cochonnet très court ou très long est un risque.
- **Touché, il ne garde pas une grande vitesse** (Julian, 26 décembre 2026) : petit et léger, il est freiné par le gravier d'autant plus fort qu'il va vite. Sous 1 m/s, rien ne change : un but poussé doucement roule longtemps.
  - Par une boule pointée au Vieux-Port, il part de 61 cm si la boule devait finir 60 cm derrière lui, de 1,16 m si elle devait finir 1,50 m derrière. Au parc du Candou, 1,09 m et 1,56 m.
  - Tiré en plein à 7,50 m, il s'arrête 4 m plus loin environ, et sort 25 à 40 fois sur 100 selon le terrain. Tirer le but pour annuler la mène reste possible, surtout près d'une ligne.
- **Mènes finies en [but nul](#points)**, en 13, sur les six terrains (250 à 900 mènes simulées par case, donc à 2 à 5 points près). Presque toujours sur un tir :

| | Avant #487 | Maintenant |
| --- | --- | --- |
| Doublette, ordis Apéro | 6 % | **1 %** |
| Doublette, ordis Club | 15 % | **4 %** |
| Doublette, ordis National | 20 % | **9 %** |
| Triplette, ordis National | 22 % | **12 %** |
| Tête-à-tête, ordis National | 8 % | **3 %** |
| Doublette, joueurs qui tirent dès qu'une boule adverse est à moins de 60 cm du but | 18 % | **5 %** |

## Présentation des joueurs

Le terrain ne se montre qu'une fois prêt. Tant qu'il charge, un écran présente les joueurs, puis s'ouvre en deux sur le terrain (Julian, 26 décembre 2026). Code : `lib/intro.mjs`, `app/Intro.jsx`.

- **Les boules et la sacoche d'abord** (Julian, 29 décembre 2026) : chaque joueur est présenté par ses boules posées devant [sa sacoche](SACOCHES-3D.md), en grand, au-dessus de son nom ou à côté (`kitOf`). On y voit autant de boules qu'il en joue dans la mène, trois au plus. En tête-à-tête, leurs noms sont écrits dessous, sauf sur un petit téléphone ou un téléphone couché. Un ordi équipé en Multi classique ou au tournoi montre aussi sa sacoche. Les autres ordis montrent seulement leurs boules.
- **En ligne, une affiche de match de boxe** : le terrain, le format, les deux camps face à face, et pour chaque joueur ses **5 derniers résultats** (V ou D, le plus récent à droite), tous adversaires confondus. Comme les autres [stats](#mon-profil), ils ne comptent que les parties en ligne finies.
  - **En tête-à-tête entre deux personnes** : le bilan [entre elles](#bilan-entre-deux-joueurs), puis un comparatif : niveau, parties gagnées, tirs réussis, écart au but. Le meilleur des deux est en jaune. Sans pseudo d'un côté, pas de bilan. Un joueur sans partie finie a des tirets.
  - **En équipe** : pour chacun, son rôle, son niveau, ses 5 résultats et une seule stat : l'écart au but pour le pointeur, les tirs réussis pour le tireur, les parties gagnées pour le milieu. S'y ajoute son bilan avec le joueur de l'appareil, contre lui ou ensemble. Sur un téléphone, la stat et ce bilan laissent la place aux boules, et en triplette sur un petit écran, les 5 résultats aussi.
- **Contre les ordis**, la même affiche sans comparatif. Elle indique « Ordi » et le niveau choisi. En Multi classique adulte, elle montre aussi son portrait quand la place le permet. Au [tournoi à deux](#tournoi-à-deux), elle dit le tour, et montre pour chaque adversaire son portrait, ses étoiles et sa façon de jouer.
- **Un enfant** apparaît avec ses boules, sa sacoche et son visage, sans niveau ni chiffre. Sur son écran, il ne voit que des visages, sans texte ni pseudo.
- **Tir de précision, défi du jour, 100 défis, et retour dans une partie commencée** : personne à présenter. L'écran montre la photo du terrain et le nom de l'épreuve. La mène suivante n'a pas d'écran. Une revanche sur le même terrain non plus au mode enfant et dans les épreuves ; ailleurs, l'affiche revient pour le tirage.
- **Quand il s'ouvre** : dès que tous les fichiers du terrain et du public sont arrivés et dessinés, mais pas avant 5,5 s en ligne (10 s quand un tournoi a [tiré les rôles au sort](#tournoi-à-deux)), 4,2 s contre les ordis, 4 s à la revanche sur le même terrain, 1,2 s pour un enfant et 0,5 s pour une épreuve. Une fois le terrain prêt, un appui passe tout de suite.
- **Si c'est long** : après 6 s, on peut « Entrer sans attendre » ou « Quitter ». Sans rien toucher, le jeu entre quand même après 12 s en ligne et 30 s hors ligne. Si le code du terrain lui-même n'arrive pas, l'écran reste avec « Quitter », ou « Recharger le terrain » en cas d'échec.
- **Rien ne se joue devant l'écran.** Hors ligne, l'ordi et le chrono attendent. En ligne, au début d'une partie :
  - un ordi attend que tout le monde voie le terrain ;
  - le temps d'un joueur part quand **lui** voit le terrain ;
  - un joueur prêt peut jouer sans attendre les autres : ceux qui chargent encore voient son dernier lancer en arrivant ;
  - tout cela dure 20 s au plus après le lancement, roulette comprise, puis la partie continue sans les retardataires. À la revanche sur le même terrain, où rien ne charge : 6 s au plus.
- **Recharger la page en cours de partie ne rend pas de temps** : les autres attendent déjà.
- L'[entrée dans le noir](#le-spectacle-du-pastaga-masters) du Pastaga Masters commence quand l'écran s'ouvre.
- **Une musique joue derrière la présentation** (Julian, 26 décembre 2026), en boucle si le chargement dure, et s'efface en une seconde environ quand l'écran s'ouvre. Pour un enfant ou une épreuve, dont l'écran passe en une seconde, elle n'arrive qu'après 1,5 s d'attente. Elle est chargée dès le menu : si elle n'est pas encore là, le jeu ne l'attend pas. Elle suit le réglage du son et se coupe avec le public et l'ambiance.
- À la revanche sur le même terrain, l'affiche revient sans musique.
- **Les menus sont silencieux** (Julian, 26 décembre 2026) : le bruit de fond d'un terrain commence avec la partie et s'arrête quand on la quitte.

### Tirage au sort

Sur l'affiche des joueurs, une pièce désigne l'équipe qui ouvre la partie ([règlement](REGLEMENT.md), art. 6). Code : `drawOf` et `coinAt` dans `lib/intro.mjs`, `app/Coin.jsx`.

- **Le « VS » devient une pièce** : sur chaque face, le but que lancerait cette équipe, sur fond bleu ou orange (Julian, 29 décembre 2026). C'est celui de son pointeur, ou, pour un ordi, celui que donne la [règle des cochonnets](#cochonnets-à-gagner) : les deux faces peuvent donc montrer le même (`coinJacks`). Elle s'envole en tournant 1,5 s, retombe sur le camp gagnant, puis reste 2 s au moins. L'autre camp pâlit et le bandeau dit « Julian gagne le tirage ». C'est le prénom du pointeur, qui pose aussi le rond et lance le cochonnet en premier.
- **Le bandeau montre le cochonnet choisi** (Julian, 28 décembre 2026), en image et avec son nom : « et lance son cochonnet, Le marbré ». C'est [celui du pointeur](#cochonnets-à-gagner) de l'équipe qui gagne le tirage. Quand ce pointeur est un ordi sans matériel, le bandeau dit à qui il est : « ton cochonnet » ou « le cochonnet d'Anaïs » (`jackOf`).
- **Une chance sur deux pour chaque équipe**, quels que soient le format, le nombre de joueurs et le niveau. À la revanche, on retire au sort : ni le gagnant ni le perdant n'a d'avantage.
- **En ligne, le serveur tire** et tout le monde voit le même résultat. Hors ligne, c'est l'appareil.
- Un appui sur l'écran, une fois le terrain prêt, passe la pièce. Un appareil qui réduit les animations montre tout de suite le résultat.
- Deux petits bruits de métal : au lancer et à la retombée.
- **Pas de tirage** au [mode enfant](#mode-enfant), où l'enfant commence, ni au tir de précision, au défi du jour et aux 100 défis. Un enfant dans une partie normale ne voit pas la pièce, mais le tirage a lieu.

## Tours

- L'équipe qui **n'a pas le point** joue. Si elle n'a plus de boules, l'autre finit les siennes, sauf si elle a [déjà gagné](#points).
- **Avant chaque boule, l'équipe décide de pointer ou de tirer**, comme c'est l'[usage en club](https://esmpetanque.sportsregions.fr/en-savoir-plus/techniques-118712) :
  - **On pointe** : le pointeur joue. S'il n'a plus de boules, c'est le milieu, puis le tireur.
  - **On tire** : c'est l'ordre inverse, tireur, milieu, pointeur.
- Le choix fixe aussi le geste : « on pointe » donne [Rouler](#rouler), Pointer ou Portée, « on tire » donne Au fer. **On peut toujours tirer, même sans boule adverse au sol** (Julian, 1er janvier 2027) : il reste le but à sortir, par exemple quand les boules d'en face sont mortes (`canShoot`, `lib/game.mjs`). Trois exceptions demandent une boule adverse : le [mode enfant](#mode-enfant), les 100 défis et le tir de l'entraînement.
- Par défaut, on pointe et le pointeur a la main. Il peut changer le choix jusqu'à son lancer, seul hors ligne, avec ses coéquipiers en ligne. Si le joueur désigné pour pointer est un ordi et que celui désigné pour tirer est une personne, c'est elle qui a la main et qui décide, s'il y a une boule adverse au sol. Sans boule adverse, l'ordi pointe.
- **En ligne, les coéquipiers votent** « Tirer », « Pointer » ou « Je sais pas » et voient la réponse des autres (Julian, 26 décembre 2026) :
  - **On tire si plus de la moitié le veut** : les deux en doublette, deux sur trois en triplette. Le tireur prend alors la main. À égalité, on pointe.
  - **5 secondes pour répondre** (Julian, 26 décembre 2026) : elles partent au premier « Tirer » ou « Pointer », jamais à un « Je sais pas », ou à l'arrêt des boules s'il est dit avant. Changer d'avis ne les relance pas. Elles se comptent sur le serveur, donc finissent en même temps pour tous. À la fin, seuls les avis donnés comptent : à deux, le choix déjà fait l'emporte ; à trois, la majorité des avis donnés, et on pointe à égalité. Si tous répondent avant, c'est décidé aussitôt. Une réponse arrivée trop tard ne change rien. Le bouton du choix qui l'emporterait se remplit pendant ce temps, chez toute l'équipe (`answerTime`, `lib/game.mjs`).
  - **« Je sais pas » ne compte pour aucun camp** (Julian, 26 décembre 2026) : la majorité se calcule sur les autres. En doublette, l'avis du coéquipier décide donc seul, et on tire dès qu'il le veut. Si personne ne sait, on pointe.
  - **Personne n'attend** : le pointeur garde la main pendant le vote. Dès qu'il a répondu, il peut lancer sans attendre les autres. Commencer sa jauge vaut « Pointer », pour que la fin des 5 secondes ne lui prenne pas la boule. L'équipe d'en face ne voit rien.
  - **Une étape à la fois** (Julian, 26 décembre 2026 : « trop d'info au même endroit »), pour celui qui joue comme pour ses coéquipiers, sur téléphone et sur ordinateur (`app/Vote.jsx`) :
    1. **La question seule** : trois boutons, « Pointer », « Tirer », « Je sais pas ». Ni phrase, ni jauge, ni lancers. Le prénom de ceux qui ont déjà répondu est écrit sous leur choix.
    2. **L'attente**, une fois sa réponse donnée : « On attend Ludo… », ou « On pointe » si les autres n'y changeront rien. Celui qui joue a déjà ses commandes et peut encore changer d'avis. Ses coéquipiers, non.
    3. **Le lancer**, une fois décidé : les commandes et leur consigne pour celui qui joue, « Ludo vise. Touche le terrain pour lui montrer où » pour les autres.
  - **Votent** les personnes présentes, même sans boule en triplette. Pas les ordis, les enfants ni les absents.
  - **La question ne se pose pas quand c'est évident** : aucune boule adverse en jeu, ou la meilleure à plus de 1 m du cochonnet (`worthAsking`). Ni quand le même joueur pointerait et tirerait, parce que l'autre n'a plus de boules, ni quand une seule personne peut répondre. Elle se pose même si l'adversaire n'a plus de boules : un tir peut encore rapporter des points. Sans question, le tireur peut quand même prendre la main, comme ci-dessous.
  - Si l'ordi est pointeur, le tireur garde la main comme ci-dessus, sans vote.
- **Après le vote, ou sans vote**, le joueur que désignerait l'autre choix peut encore l'annoncer seul et prendre la main : « On tire, j'y vais » ou « On pointe, j'y vais ». Le premier changement de joueur laisse au moins [15 s](#temps-pour-jouer) pour jouer. Voter ne change pas le temps. **Ce bouton ne répond qu'après 1,5 s à l'écran**, en pâle jusque-là (`armedAfter`, `app/Board.jsx`) (#362) : il apparaît là où l'on votait ou lançait, et un appui déjà parti reprenait la main au coéquipier sans le vouloir.
  - **Tir forcé** : après un vote, le tireur prend la main pour tirer alors qu'un coéquipier au moins avait répondu « Pointer » (`forced`, `lib/game.mjs`). « Ludo force le tir ! » s'affiche alors chez tout le monde, adversaires compris, et [Dédé](#commentateur) le commente. Ce n'en est pas un si le vote a choisi le tir, si tous voulaient tirer, ou si c'est le pointeur qui passe la main au tireur.
- Le pointeur de l'équipe qui ouvre lance aussi le cochonnet. S'il le rate, c'est au pointeur adverse.
- Le règlement officiel n'impose aucun ordre entre coéquipiers : c'est une coutume, que le jeu rend obligatoire.
- **Égalité** pendant la mène : l'équipe qui vient de jouer rejoue, puis on alterne tant que l'égalité tient. Exception : si la toute première boule sort et qu'il ne reste que le cochonnet, c'est à l'adversaire.

### Temps pour jouer

| | Chaque boule | Le rond et le cochonnet |
| --- | --- | --- |
| **En ligne** | **30 s** | 60 s chacun |
| **Un enfant [dans une partie en ligne](#un-enfant-dans-une-partie-normale)** | 60 s | 60 s |
| **[Mode enfant](#mode-enfant)**, même sur deux appareils | Sans limite | Sans limite |
| **Hors ligne** | **30 s** | Sans limite |

- Le temps part quand les boules du lancer précédent sont arrêtées et, au début d'une partie, quand le joueur [voit le terrain](#présentation-des-joueurs). Comme il ne presse ni le rond ni le cochonnet, la roulette des terrains ne prend rien sur les 30 s.
- **Le temps s'arrête pendant que le joueur vise** (Julian, 1er janvier 2027) : quand il déplace le repère, au doigt, à la souris ou aux flèches, et tant qu'une jauge tourne. Il repart **3 s** après le dernier mouvement (`holding.rest`), là où il en était. Le chiffre reste figé chez tous les joueurs. Changer de lancer, ouvrir la loupe ou toucher l'écran sans glisser ne l'arrête pas.
  - **En ligne, 30 s d'arrêt au plus par boule** (`holding.most`), pour que personne ne bloque les autres : un joueur a donc 60 s au plus, la minute du [règlement](REGLEMENT.md). Ensuite, le temps s'écoule même s'il vise. Un joueur absent n'a pas d'arrêt.
  - Hors ligne, l'arrêt n'a pas de limite : personne n'attend.
  - Si la connexion directe au salon est impossible, le temps ne s'arrête pas.
- **À zéro, l'ordi lance à la place du joueur**, même si une jauge est en cours (en ligne, après les 30 s d'arrêt). Sa boule est **moyenne, ni excellente ni ratée exprès** (Julian, 25 décembre 2026) : niveau Club, mais avec un écart toujours pris entre 35 et 65 % du maximum de ce niveau, et sans se tromper de geste. Il respecte « on tire » si la boule adverse est assez près pour que ça vaille le coup, sinon il pointe. Au Vieux-Port, elle finit le plus souvent vers 30 cm du but (la moitié à moins de 29 cm, neuf sur dix à moins de 66 cm), et un tir touche une fois sur deux, sans carreau sur 364 essais.
- **Tout le monde est prévenu**, adversaires compris : pendant le lancer, « Temps écoulé, l'ordi joue pour Ludo » avec l'étiquette « Ordi », puis « L'ordi a joué » une fois les boules arrêtées, sauf si la mène est finie. Si le joueur est absent, le message dit « Déconnecté ».
- **Avertissement sonore** : à **5 s** de la fin, trois notes aiguës rapides, puis un petit coup sec à chaque seconde. Seul celui qui joue les entend, chaque fois que son temps est limité, sauf si le son est coupé.
- Le temps restant est sur la prochaine boule de celui qui joue, dans le tableau de score, sur téléphone comme sur ordinateur. Au lancer du cochonnet, il est sur le cochonnet. Dans le défi du jour et les 100 défis, il est dans le bandeau du tour. Il passe au rouge à 5 s, ou à 10 s quand le tour dure 60 s.
- Changer entre « on pointe » et « on tire » ne rend du temps que si un autre joueur prend la main, une fois par boule : au moins 15 s (`handOver`).
- **Hors ligne**, le menu, les fenêtres ouvertes par-dessus la partie et un téléphone mis en veille arrêtent le temps. Les mesures, les stats et l'ordre de jeu ne l'arrêtent pas.
- **En ligne**, à part la visée, seule [une pause acceptée par tous](#mettre-une-partie-en-ligne-en-pause) arrête le temps.
- Cette boule ne compte ni dans les stats ni dans l'expérience du joueur.
- Le tir de précision et le défi du jour n'ont pas de chrono. Les 100 défis non plus, sauf [les dix derniers](#légende--le-chrono-et-le-score).

## Sol

Le terrain compte : c'est de lui que vient la part de chance. L'adresse reste ce qui compte le plus.

- **Rien n'est tiré au sort pendant un lancer.** Le sol est tiré une fois, au début de la partie, et tout en découle. Le même geste au même endroit donne le même résultat.
- Le sol reste le même toute la partie. Les équipes changent de côté à chaque mène, le sol ne bouge pas. La revanche en a un nouveau.
- **Chaque terrain a son sol** (`ground` dans `lib/maps.mjs`) : vitesse de roule, pente de tout le terrain, sur le côté ou dans la longueur, ondulations, cailloux, gravier et [zones](#zones-du-terrain-vague). **Le Vieux-Port est terroir, La Ciotat est un beau terrain** (Julian, 24 décembre 2026). Le Vieux-Port se joue de jour ou **la nuit** : c'est le même sol, avec les mêmes réglages. Le parc du Candou est un sable fin, tassé : **c'est le terrain le plus rapide**, avec quelques ondulations. **La Ciotat est dure** : la boule rebondit, puis roule comme ailleurs. **Le Pastaga Masters est un lit de gravillon épais**, posé pour l'événement : la boule tombe, rebondit à peine et s'arrête vite. **Le terrain vague est pourri** : penché, troué d'un côté, plein de gros cailloux, dur par endroits et mou à d'autres. Chaque terrain se joue autrement (Julian, 27 décembre 2026 : « chaque terrain doit être différent visuellement et au niveau du gameplay »). Le sol de référence ne sert plus à aucun terrain : seulement au défi du jour et au tir de précision.

| | Le Vieux-Port, de jour et la nuit | Parc du Candou | Le terrain vague | La Ciotat | Pastaga Masters | Référence |
| --- | --- | --- | --- | --- | --- | --- |
| Description avant la partie | « Bosselé, plein de cailloux » | « Rapide, peu de cailloux » | « Un trou d'un côté, dur par endroits, mou à d'autres, plein de cailloux » | « Dur, bien plat, peu de cailloux » | « Lent, souple, bien plat, peu de cailloux » | « Ni lent ni rapide, quelques cailloux » |
| Vitesse | 100 | **130** | 100, et **de 40 à 160 dans les zones** | 100 | **75** | 100 |
| Rebond d'une boule qui tombe (`bounce`) | 100 | 100 | 100, et **jusqu'à 220 sur une plaque dure** | **175** | **70** | 100 |
| Pente de tout le terrain | Aucune | Aucune | **4 % sur le côté**, et un [trou](#le-trou-du-terrain-vague) de ce côté | Aucune | Aucune | Aucune |
| Pente des ondulations, au plus | 6 % | 3 % | 4,5 % | 1,5 % | 1,5 % | 4,5 % |
| Cailloux | 220, de 1,4 à 4,2 cm, dont 8 sur 10 dans **7 zones abîmées** de 50 cm de rayon | 100, de 1,4 à 3,6 cm, partout | **400, de 2 à 5 cm**, partout, et plus pointus : une boule y monte 1,7 fois plus haut | 80, de 1,4 à 3,6 cm, partout | 40, de 1,4 à 3,6 cm, partout | 140, de 1,4 à 3,6 cm, partout |
| Gravier, pente ajoutée à un rebond, au plus | 3 % | 1,5 % | 3 % | 1 % | 3 % | 2 % |

- Seul le terrain vague penche d'un côté, et seul lui est creusé.
- **Sur un sol dur, une boule rebondit plus haut et finit plus loin** (Julian, 25 décembre 2026). À 8 m, un « Pointer » du Milieu rebondit d'environ 12 cm à La Ciotat et 20 cm sur une plaque dure, au lieu de 4. Une « Portée » : 18 et 26 cm, au lieu de 6. Il faut donc donner plus court. **Sur le gravillon du Pastaga Masters, c'est l'inverse** : 2 cm en « Pointer », 3 cm en « Portée », et il faut donner plus long.
  - Un rebond de 175 rend 1,75 fois plus de vitesse de chute, donc un saut environ 3 fois plus haut. Une boule qui a tapé sur du dur continue par petits sauts, et les plus petits la freinent à peine.
  - **Rien ne le compte à la place du joueur** : ni la jauge, ni le vert, ni la visée. Les ordis en tiennent compte à La Ciotat et au Pastaga Masters selon leur niveau, comme pour la vitesse, jamais sur les plaques dures.
  - Au tir, une boule trop courte saute bien plus souvent par-dessus la cible. Le cochonnet garde ses propres rebonds partout.
- Vitesse 130, au parc du Candou : une boule roule 30 % plus loin une fois au sol. Vitesse 75, au Pastaga Masters : 25 % moins loin. **La jauge, le vert et la visée n'en tiennent pas compte** : au joueur de le sentir.
- Un terrain qui penche s'inverse pour les équipes quand elles changent de côté. **Le décor se retourne aussi**, sur tous les terrains (`turns`) : on voit chaque bout une mène sur deux, comme si on avait traversé le terrain. Le soleil, les ombres et le public tournent avec lui. Le tir de précision reste toujours du côté des mènes impaires.

| | Mènes impaires, face à | Mènes paires, face à |
|---|---|---|
| Le Vieux-Port, de jour et la nuit | la Bonne Mère, par-dessus le bassin | l'Hôtel de Ville |
| Parc du Candou | les arcades | le pavillon |
| Le terrain vague | les pavillons | le chantier |
| La Ciotat | le mur de pierre | le bar |
| Pastaga Masters | un bout de la salle et son écran géant | l'autre bout, avec le même écran |
- Avant la partie, le jeu décrit le sol du terrain choisi en quelques mots, sans conseiller un coup.

| Ce qui dévie | Ce qu'on en voit | Effet |
| --- | --- | --- |
| **Pente** des ondulations | Presque rien, comme en vrai : elle se lit en regardant rouler les boules | Une boule qui roule dérive doucement |
| **Cailloux** | Des cailloux gris à moitié enterrés. Au Vieux-Port, les zones abîmées sont des **taches grises de gravier**, visibles depuis le rond | Une boule pointée qui roule dessus **saute** de quelques centimètres, ralentit et part un peu de l'autre côté. Sur un gros, elle peut **[s'arrêter net](#la-boule-qui-roule)**. Une portée n'en touche presque jamais |
| **Trous** des boules de la mène | L'[empreinte](#trous-des-boules) | Une boule qui tombe au bord est ramenée vers le fond, de 5 cm au plus environ |
| **Gravier** | Le grain du sol. Sable et gravier fin au Vieux-Port, mottes sèches au terrain vague, terre ocre tassée à La Ciotat, gravillon gris au Pastaga Masters : ces grains sont un dessin, seuls les cailloux gris en relief comptent comme cailloux | À chaque rebond, le sol renvoie un peu de travers, jamais pareil d'un centimètre à l'autre. Une boule qui roule vite [sautille et s'écarte](#la-boule-qui-roule) |

#### La boule qui roule

Une boule ne glisse pas sur le sol : elle sautille (Julian, 25 décembre 2026). C'est vrai pour toute boule qui roule, au point comme au tir, et pour celles qu'elle pousse ou qu'elle chasse. Réglages dans `tuning.ground.hop`, calcul dans `tumble` (`lib/physics.mjs`).

- **Sur le gravier**, tous les 20 cm (`stride`), la vitesse verticale du saut vaut `0,25 × vitesse horizontale × |grit| × gravier / 0,02`. Le grain local `grit` va de −1 à 1. En partie ordinaire, le plafond vaut donc 12,5 % de la vitesse horizontale à La Ciotat, 18,75 % au Candou et 37,5 % au Vieux-Port, au terrain vague et au Pastaga Masters. Sur le sol de référence, il vaut 25 %. L'écart de direction (`stray`) dépend du carré de la vitesse et de la racine carrée du rapport `gravier / 0,02`.
- **Sur un caillou**, le choc part du point où ils se touchent, vers l'arrière et vers le haut. La boule perd de la vitesse, saute, et s'écarte si elle l'a pris de côté. Plus le caillou dépasse, plus il freine. Autour d'un petit caillou, le sol cède un peu : il ne prend que 75 % du choc (`give`).
- **Au Vieux-Port, jour et nuit**, 176 des 220 cailloux sont répartis dans les sept taches de gravier. La terre entre les taches et les taches elles-mêmes ont le même freinage et le même réglage de rebond. C'est la rencontre avec les cailloux qui change la trajectoire. Le [bruit du caillou](#bruits-et-aspect-des-boules) est distinct de la retombée, audible au-delà de 0,95 m/s de vitesse verticale.
- **Un gros caillou, dès 3 cm de large** (`big`), ne cède pas et dépasse plus que les autres, de 1,3 fois son rayon (`rise`). À l'écran, il est deux fois plus haut que les petits.
- **Arrêt net** : si l'élan qui reste après le choc ne suffit pas pour monter sur le caillou, la boule s'arrête dessus. Un caillou de 3 cm arrête une boule prise en plein jusqu'à 1,2 m/s environ, un de 3,6 cm jusqu'à 1,8 m/s. Pris sur le bord, il l'arrête moins facilement.
- En l'air pendant un saut, la boule ne freine pas : le sol reprend à la retombée ce qu'il n'a pas pu prendre.

| Lancer parfait du Milieu à 8 m, 300 sols | Le Vieux-Port | Parc du Candou | Le terrain vague | La Ciotat | Pastaga Masters |
| --- | --- | --- | --- | --- | --- |
| **Pointer** : plus haut saut, un lancer sur deux / sur dix | 0,3 / 0,8 cm | 0,1 / 0,2 cm | 0,2 / 1 cm | 0 / 0,1 cm | 0,1 / 0,4 cm |
| **Rouler** : plus haut saut | 2,3 / 4,8 cm | 0,8 / 1,7 cm | 2,3 / 5 cm | 0,3 / 1,2 cm | 1,6 / 3,2 cm |
| Arrêt net à plus de 0,5 m/s, Pointer (300 sols) / Rouler (600 sols) | 2,7 / 2,3 % | 0,3 / 0,5 % | 4,3 / 3,3 % | 0 / 0,2 % | 0 / 0 % |
| Plus de 60 % de la vitesse perdue d'un coup, Pointer / Rouler | 3,3 / 6,7 % | 0,7 / 1,2 % | 7,3 / 7,7 % | 0 / 1,3 % | 0,3 / 0,3 % |

Ces sauts sont mesurés 0,45 s après la chute, une fois les rebonds finis.

Le cochonnet garde [sa propre physique](#physique-du-cochonnet).

- Une boule lente est plus déviée par une pente qu'une boule rapide. Rien ne la dévie en vol : **un tir plein fer ne dépend pas du sol**. Un [tir court](#raspaille), qui rebondit et roule, si.
- Les petites pierres claires, les ombres et la gravette peintes dans le sable font partie du décor et ne comptent pas. Seules les **taches grises** du Vieux-Port annoncent de vrais cailloux, et les plaques du terrain vague de vraies [zones](#zones-du-terrain-vague).
- Le **cochonnet** sent le sol plus qu'une boule, au lancer comme une fois touché : voir [sa physique](#physique-du-cochonnet). Posé à la main, il reste où on le pose.
- **En ligne**, tout le monde a le même sol et voit le même lancer, même après avoir rechargé la page.
- Le **défi du jour** a le même sol pour tous, tiré de la date, à partir du défi n° 4. Le **tir de précision** se joue sur un sol plat, pour que les records se comparent. Les deux gardent les réglages de référence, quel que soit le terrain choisi. Chacun des [100 défis](#les-100-défis) a son terrain et son sol, toujours les mêmes : là, les réglages du terrain comptent. **Ils gardent les sols du 26 décembre 2026**, sur lesquels ils ont été réglés (`first`, dans `lib/maps.mjs`) : Candou à 120 de vitesse, La Ciotat à 115 de vitesse et 160 de rebond, Pastaga Masters sur le sol de référence.
- La visée et le vert ne tiennent pas compte du sol : au joueur de le lire.
- Une partie commencée avant l'arrivée du sol finit sa mène sur un sol plat.

### Le trou du terrain vague

D'un côté du terrain, un trou rond est creusé pour de vrai : chacun choisit d'y jouer, au cochonnet comme à la boule, ou de l'éviter (Julian, 28 décembre 2026) (#161). Julian a trouvé trop fortes une pente sur toute la longueur, puis un long creux de 12 cm : « juste un trou je voulais ». Réglages : `pit` dans `lib/maps.mjs`, forme : `pitAt` dans `lib/ground.mjs`.

| | |
| --- | --- |
| Où | Son milieu est à 75 cm du milieu du terrain, du côté gauche aux mènes impaires, du côté droit aux mènes paires : c'est le même endroit, vu de l'autre bout |
| Dans la longueur | À 9,50 m du premier bout, donc vers 8,45 m du premier rond |
| Taille | **1,30 m de large, 9 cm de profondeur** au milieu. Pente de 21 % au plus raide |

- **Il est toujours au même endroit, à chaque partie** : contrairement aux ondulations, aux cailloux et aux zones, qui s'y ajoutent, il n'est pas tiré au sort. Partout ailleurs, le sol est comme avant.
- **Il ne compte vraiment qu'une mène sur deux.** Aux mènes paires, il est plus près du rond que là où on joue.
- **On vise toujours où la boule tombe**, dans le trou aussi : « Pointer », « Portée », « Rouler » et le tir au fer tombent sur le repère, plus bas ou non. C'est après la chute que la pente agit.
- Une boule ou un cochonnet qui roule au bord y descend. Posé à la main, le cochonnet reste où on le pose.
- Une boule arrêtée ne repart pas toute seule.
- Deux boules se touchent là où on le voit : le choc compte leur vraie hauteur, l'une plus haut dans la pente que l'autre (#157).
- Le rond peut se trouver dans le trou. Les hauteurs se comptent alors depuis lui.
- Le défi du jour, le tir de précision et les 100 défis n'ont pas ce trou : les défis du terrain vague gardent leur sol d'avant (`first`).

Geste parfait du Milieu vers 8,45 m à une mène impaire, 120 sols par case. « Visé » : à combien du milieu du terrain, du côté du trou, la boule s'arrêterait sur un sol plat. Puis où elle finit, un lancer sur deux :

| Visé | Pointer | Portée | Rouler | Cochonnet lancé |
| --- | --- | --- | --- | --- |
| Le milieu | 10 cm | 4 cm | 17 cm | 35 cm |
| 30 cm (au bord) | **60 cm** | **43 cm** | 59 cm | **70 cm** |
| 75 cm (au fond) | 83 cm | 76 cm | 83 cm | 86 cm |
| 1,20 m (à l'autre bord) | 1,18 m | 1,13 m | 1,26 m | 1,08 m |

### Zones du terrain vague

Trois sortes de zones changent la vitesse de roule (`zones`, dans `lib/maps.mjs`). Elles se voient depuis le rond et se lisent avant de choisir où poser sa boule.

| Zone | Ce qu'on en voit | Nombre, rayon | Vitesse au milieu | Une boule qui y tombe |
| --- | --- | --- | --- | --- |
| **Plaque dure** | Terre claire et craquelée | 3, de 75 cm à 1,15 m | **160** : la boule file | Rebondit **2,2 fois plus fort** (`spring`) et finit environ 60 cm plus loin en « Pointer », 40 cm en « Portée » |
| **Zone molle** | Terre brune, retournée | 3 au plus, de 60 à 95 cm | **60** : la boule s'arrête vite | Perd la moitié de sa vitesse et de son rebond |
| **Touffe d'herbe** | De l'herbe sur le terrain | 5, de 16 à 24 cm | **40** | En perd 30 % |

- Les zones sont tirées avec le reste du sol, au début de la partie. Elles ne se chevauchent pas et leur centre reste à 2,20 m au moins des deux bouts : leur bord peut en approcher à environ 1 m. Il manque parfois une zone, quand il n'y a plus la place.
- Le bord d'une zone est irrégulier. L'effet y monte peu à peu, sur 30 % du rayon. L'image et la physique lisent la même forme (`within`, dans `lib/ground.mjs`).
- Un [tir court](#raspaille) les sent aussi, une fois au sol. Le cochonnet aussi. Un tir plein fer passe au-dessus.
- **Les ordis ne tiennent pas compte des zones**, même au niveau National. Ils corrigent [le trou](#le-trou-du-terrain-vague) selon leur niveau.
- Un geste parfait en « Pointer » finit environ 60 cm trop long s'il tombe au milieu d'une plaque dure (40 cm en « Portée »), environ 20 cm trop court s'il ne touche que du mou (en médiane, à 8 m).

### Effet sur un geste parfait

Pour un geste **sans erreur** du Milieu, à 8 m, dans l'axe du terrain (500 sols) : où la boule s'arrête par rapport au sol de référence, puis à combien de cet arrêt habituel elle finit, un lancer sur deux / neuf sur dix :

| | Le Vieux-Port | Parc du Candou | Le terrain vague | La Ciotat | Pastaga Masters | Référence |
| --- | --- | --- | --- | --- | --- | --- |
| **Pointer** : arrêt habituel | Au même endroit | **29 cm plus loin** | Au même endroit, 12 cm du côté qui descend | **40 cm plus loin** | **40 cm plus court** | |
| **Pointer** : écart, 0 ou 1 caillou sur le passage | 10 / 21 cm | 7 / 16 cm, quels que soient les cailloux | **29 / 90 cm**, tout compris | 3 / 7 cm, tout compris | 5 / 10 cm, tout compris | 7 / 16 cm, tout compris |
| **Pointer** : écart, 2 ou 3 cailloux (un sol sur 8 au Vieux-Port, dans l'axe) | **18 / 55 cm** | | | | | |
| **Portée** : arrêt habituel | Au même endroit | 4 cm plus loin | Au même endroit, 4 cm du côté qui descend | **30 cm plus loin** | 12 cm plus court | |
| **Portée** : écart, quels que soient les cailloux | 5 / 9 cm | 3 / 5 cm | **7 / 44 cm** | 2 / 4 cm | 3 / 5 cm | 3 / 6 cm |
| **Rouler** : arrêt habituel | 12 cm plus court | **1,10 m plus loin** | 29 cm plus court, et 22 cm **du côté qui descend** | **34 cm plus loin** | **95 cm plus court** | 3 cm plus court |
| **Rouler** : écart, quels que soient les cailloux | **35 cm / 1,20 m** | 36 / 85 cm | **91 cm / 2,84 m**. Mènes paires : 73 cm / 2,60 m | 18 / 49 cm | 17 / 36 cm | 28 / 72 cm |

**Au parc du Candou, tout se joue à la roulade** : il faut viser plus court, surtout en « Rouler ». **À La Ciotat, c'est le rebond qui compte** : même une portée finit trop loin si on vise comme ailleurs. **Au Pastaga Masters, il faut oser donner long.** C'est le terrain le plus régulier avec La Ciotat, une fois qu'on a compris qu'il freine. Au Vieux-Port, il faut **regarder où sont les cailloux** : passer à côté, ou porter par-dessus. Avant, ils ne comptaient presque pas : 12 cm sans caillou, 14 cm avec deux ou trois (Julian, 24 décembre 2026). Au terrain vague, **la portée est le coup sûr** : pointer est un pari.

« Pointer » roule 1 à 2 m : le sol agit donc plus qu'avec « Portée ». L'erreur du joueur pèse plus : en « Pointer », 20 à 27 cm d'écart médian au but à 35 ms.

**Équilibre de ces trois sols** (#569), 60 parties de doublette en 13, deux joueurs simulés à 27 ms contre deux ordis Club, avant puis avec ces réglages (donc à 13 points près au plus). « S'adapte » : le joueur corrige 80 % de l'effet du sol. À confirmer en jouant.

| Parties gagnées | Parc du Candou | La Ciotat | Pastaga Masters |
| --- | --- | --- | --- |
| Il s'adapte | 85 puis 90 % | 98 puis 92 % | 92 puis 92 % |
| Il joue comme ailleurs, toute la partie | 75 puis 80 % | 18 puis 33 % | 92 puis **35 %** |

Entre ordis du même niveau, les mènes finies en but nul restent entre 0 et 9 % sur ces trois terrains, comme avant (20 à 60 parties par niveau). À l'Apéro, le cochonnet est un peu plus souvent raté au parc du Candou (8 % au lieu de 6).

## Trous des boules

- Une boule qui tombe laisse un trou à l'endroit exact de l'impact, au moment où elle touche le sol. Plus la chute est rapide, plus il est large et marqué : une portée creuse plus qu'une boule pointée. C'est une empreinte plate dans le gravier, jamais un cratère : la profondeur doit rester discrète (Julian, 23 décembre 2026). Un petit rebond (moins de 1,5 m/s) ne marque pas le sol, le cochonnet non plus.
- **La forme suit la course** : une portée tombe de haut et laisse une trace ronde. Un tir arrive vite et rase le sol : sa trace est environ trois fois plus longue que large, dans le sens de la course. Une boule pointée est entre les deux.
- Les trous restent toute la mène et s'effacent à la suivante. En ligne, tout le monde voit les mêmes, même après avoir rechargé la page.
- Un trou dévie un peu la boule qui tombe ou roule dedans : voir [Sol](#sol). Plusieurs boules au même endroit ne creusent pas plus profond.
- Il n'a ni contour ni couleur d'équipe, et passe sous les boules, les anneaux et la visée.

## Vent et poussière

**Le vent se voit, il ne joue pas** : il ne dévie ni les boules ni le cochonnet, et la visée n'en tient pas compte. Aucun ordi n'y réagit. Valeurs dans `lib/wind.mjs`, dessin dans `lib/dust.js`.

- **À l'impact**, une boule soulève un peu de poussière et quelques grains. Plus la chute est rapide, plus il y en a : rien sous 1 m/s, le maximum à 7 m/s. Le cochonnet en soulève 30 %.
- **Un tir au fer qui tape le sol avant toute boule soulève une gerbe** : un vrai nuage à côté de la boule manquée, avec des graviers projetés vers l'avant. C'est le plaisir du trou (Julian, 25 décembre 2026). Elle a toujours la force maximale du terrain, quelle que soit la vitesse de chute. Un tir trop court qui touche ensuite une boule en soulève une aussi. Les rebonds suivants et une boule pointée ne soulèvent qu'un peu de poussière.
- **Un choc entre deux boules** n'ajoute rien à l'image sous 4 m/s, comme une boule pointée qui en pousse une autre. Au-dessus, un peu de poussière part au ras du sol autour des boules, jusqu'à 80 % de celle d'un trou à 9 m/s, ce qu'atteint un tir au fer en plein. Un [tir court](#raspaille), plus lent, n'en soulève qu'un voile. Le [carreau](#bruits-et-aspect-des-boules) garde en plus son éclair. Un choc contre le cochonnet ne soulève rien.
- La poussière prend la couleur du sol, et le vent l'emporte. Elle s'efface en 1,6 s au plus.
- **De temps en temps, une rafale** de 7 s traverse le terrain de gauche à droite, dans l'autre sens quand le décor se retourne : voiles de poussière au ras du sol, feuilles ou paille qui roulent, feuillage, ombre des arbres et herbes qui bougent plus fort.

| | Le Vieux-Port, de jour et la nuit | Parc du Candou | Le terrain vague | La Ciotat |
| --- | --- | --- | --- | --- |
| Poussière d'un impact | 80 % | 90 % | **100 %** ; 35 % sur une plaque dure, 80 % et brune sur une zone molle, 15 % sur l'herbe | 55 % |
| Une rafale toutes les | 40 s environ | 55 s environ | **35 s** environ | 55 s environ |
| Ce qu'elle emporte | Poussière | Poussière, feuilles de platane | Poussière, paille | Poussière, feuilles de platane |

- **Rien ne passe sur le terrain pendant que le joueur vise** : la rafale reste sur les côtés. Elle s'efface pendant une jauge et dans la loupe plein écran.
- Sur un [appareil trop lent](#lancer), il n'y a pas de rafale, et deux fois moins de poussière à l'impact.
- Si les animations sont réduites, il n'y a pas de rafale. La poussière d'un impact reste.
- Chaque appareil a ses propres rafales : en ligne, deux joueurs ne les voient pas au même moment.

## Points

- **Partie déjà gagnée** : dès que les boules s'arrêtent, si l'adversaire n'a plus de boules et que le score plus les points au sol atteignent le score de la partie (13, 7, ou 5 en mode enfant), la partie est finie. Les boules restantes ne se jouent pas (Julian, 1er janvier 2027). Tant que l'adversaire a une boule, la mène continue. Pas au défi du jour, aux 100 défis ni à l'entraînement, qui ont leur propre objectif (`adjudicate`, `lib/game.mjs`).
- Une fois toutes les boules jouées, chaque boule mieux placée que la meilleure boule adverse vaut 1 point. L'écart se mesure entre les bords de la boule et du cochonnet.
- Si les meilleures boules des deux équipes sont à égalité, la mène est nulle.
- **Suspens** : le score affiché, celui des panneaux au bord du terrain, le résultat de la mène, le nom du coup, l'annonce de la marque par le commentateur et les applaudissements pour une boule qui prend le point attendent l'arrêt de toutes les boules, plus 0,75 s. Le « +n » à côté du score et le bandeau « a le point » changent dès l'arrêt. En ligne aussi, où chaque joueur voit d'abord le lancer jusqu'au bout. Pendant le lancer, le « +n », le bandeau et l'étoile du mode enfant restent ceux d'avant le lancer, puis changent d'un coup à l'arrêt (Julian, 26 décembre 2026). Quatre choses suivent les boules en direct, car elles se voient déjà sur le terrain : l'étiquette « Le point », le claquement d'un [carreau](#bruits-et-aspect-des-boules), la [réaction du public](#le-public) à un beau coup ou à un raté, et la [voix](#commentateur) sur le geste, qui ne dit jamais le résultat de la mène avant l'heure.
- **La dernière boule de la mène** : dès l'arrêt des boules, le « +n » donne les points que la mène rapporte vraiment, but nul compris. Il devient jaune et grossit un instant, et « +3 Ludo » s'affiche en bas, aux couleurs de l'équipe (« Égalité, 0 point » ou « But nul, 0 point » si personne ne marque). Rien d'autre ne bouge pendant 1,65 s, au moins 1,19 s quand le geste du lanceur prend sur ce temps : 0,9 s de plus qu'après une autre boule (`verdictTime`, `lib/game.mjs`). Puis viennent le score, l'écran de fin et les applaudissements. Dédé dit le résultat 0,75 s après l'arrêt. Pas au tir de précision, aux défis, à l'entraînement ni en mode enfant.
- **But nul** : la mène s'arrête si le cochonnet sort ou se retrouve à moins de 3 m du rond. Si une seule équipe a encore des boules, elle marque 1 point par boule restante. Sinon, la mène est nulle.

## La boule décisive

Une boule est **décisive** quand elle peut finir la partie. Le jeu fait alors monter la pression, sans rien écrire à l'écran, sauf au [Pastaga Masters](#le-spectacle-du-pastaga-masters), où les panneaux LED l'annoncent. **Aucun effet sur les règles, le sol, les jauges ou la difficulté.**

- **Laquelle** : la **dernière boule de la mène**, les deux équipes comprises, dans l'un de ces deux cas (`decisive`, `lib/stakes.mjs`) :
  - l'adversaire gagne la partie si rien ne change, Fanny comprise ;
  - prendre le point, ou en ajouter un, suffit pour gagner la partie.
- **Rare** : en 7, environ une partie entre ordis Club sur deux en a au moins une, pour 0,8 par partie en moyenne (80 parties, tête-à-tête et doublette).
- **La caméra se resserre** pour celui qui joue : en 1,2 s, l'angle passe de 58 à 48° et la caméra recule un peu. Le rond et le cochonnet restent à la même hauteur à l'écran, et le jeu autour du cochonnet paraît 15 à 17 % plus grand. Elle garde ce cadrage pendant la jauge et au départ de la boule, puis les vues du lancer reprennent. Elle ne bouge jamais pendant qu'une jauge tourne (`playView`, `lib/cameras.mjs`).
- **La place se calme** pour tout le monde, dès que la boule précédente est arrêtée : l'ambiance prend déjà le niveau d'un lancer ([son](MISE-EN-SCENE.md#son)).
- **Le téléphone de celui qui joue vibre** une fois, deux petits battements (30 et 45 ms). Pas sur iPhone, qui ne le permet pas à un site, ni quand le son du jeu est coupé.
- Si l'appareil demande de réduire les animations, seul le son change. Sans WebGL, la caméra ne bouge pas.
- **Elle ne conseille rien** : elle s'en tient à ce que dit déjà le score. Une victoire que seul un tir donnerait ne la déclenche pas, car ce serait souffler le coup. Une partie déjà gagnée avant la dernière boule non plus.
- Ni au tir de précision, ni au défi du jour. Aux 100 défis, seulement dans ceux qui ont un [score de fin de partie](#légende--le-chrono-et-le-score).

## Le spectacle du Pastaga Masters

Le Pastaga Masters est une salle couverte, inspirée des grands tournois de tennis en salle (Julian, 25 décembre 2026). Ses écrans, ses panneaux LED, ses lumières et son sol suivent la partie. **Aucun effet sur les règles, le sol, les jauges ou la difficulté**, et rien ne dit s'il faut pointer ou tirer. Code : `lib/masters.js`, `lib/show.js`, `lib/odds.mjs`.

- **Entrée dans le noir** : au début de la partie, la salle est noire 4,8 s, avec des faisceaux bleus et les téléphones du public. L'écran géant annonce les joueurs. À 2,7 s, la caméra passe sur [le lanceur](#le-lanceur) qui ouvre la partie, en silhouette dans le rond, puis la salle s'allume sur lui. Viser ou appuyer passe tout de suite à la suite. Tout le monde la voit, quel que soit celui qui lance le cochonnet : un ordi attend 4,8 s avant de commencer, hors ligne comme en ligne, une fois le [terrain visible](#présentation-des-joueurs).
- **Écrans géants et écran rond** : le score, la mène, et à qui est le point avec sa distance au cochonnet.
- **Panneaux LED au bord du terrain** (`lib/boards.mjs`) : entre deux lancers, les marques du jeu (OBTUS, L'ÉPIQUE, MS PASTAGA et PASTAG TV) défilent doucement vers la gauche (35 cm par seconde) et une lumière passe dessus toutes les 6 s environ, sans flash (Julian, 26 décembre 2026). Un message court prend leur place en roulant vers le haut (0,8 s), encadré par deux marques. Le premier arrive 1,2 s après l'arrêt des boules, chacun reste 4,5 s, puis les marques reviennent 6 s. Les messages passent dans cet ordre, en boucle :
  1. qui joue : « À FANETTE DE JOUER », ou « FANETTE LANCE LE COCHONNET » ;
  2. le score ;
  3. **une seule stat de la partie par lancer**, s'il y en a une. Elle change d'une boule à l'autre parmi : la distance moyenne au point du joueur (dès 2 boules pointées), ses tirs réussis (dès 2 tirs), ses carreaux, la meilleure mène de son équipe (dès 2 points). Jamais de stat pour un enfant.
- Au tir de précision, au défi du jour et aux 100 défis, les panneaux ne montrent que les marques.
- **Moments forts** (`headline`, `lib/stakes.mjs`) : ils prennent tous les panneaux et y restent, sans alterner :
  - « MÈNE DE MATCH » avant le cochonnet, quand une équipe est à un point de la victoire ;
  - « BALLE DE MATCH » pour une [boule décisive](#la-boule-décisive).
- **Rien ne bouge sur les écrans ni les panneaux quand on vise ou qu'une boule roule.** Au tour d'un joueur, les panneaux vivent jusqu'à ce qu'il déplace sa visée, puis ils ralentissent et s'arrêtent sur ce qu'ils montrent. Pendant une jauge, tout est immobile. Une annonce ne change qu'une fois les boules arrêtées.
- **Fin de mène** : la salle s'assombrit, les faisceaux et les panneaux prennent la couleur de l'équipe qui marque, avec son nom et ses points. À la fin de la partie, les téléphones se rallument. Une mène nulle n'a pas de spectacle.
- **Tir qui reprend le point** (`retake`, `lib/stakes.mjs`) : le tir chasse une boule adverse de plus de 20 cm et le point change de camp. Toute la salle réagit ensemble 2,6 s, à la couleur de l'équipe :
  - la salle s'assombrit et les huit faisceaux partent des tribunes pour entourer le cochonnet ;
  - les écrans géants affichent « POINT REPRIS ! », le nom du joueur et la distance du point. L'écran rond et les panneaux affichent les mêmes mots ;
  - si c'est un autre qui joue ensuite, la caméra montre toute la salle. Si c'est à soi de jouer, on garde la vue de jeu ;
  - un carreau qui reprend le point a les mêmes lumières, avec « CARREAU ! » à la place ;
  - tout s'éteint dès qu'on vise. Un ordi attend 2,9 s avant de jouer, hors ligne comme en ligne. Un joueur peut jouer tout de suite ;
  - rien si le tir touche sans reprendre le point, si la mène est finie, ni en mode enfant.
- **Sol vidéo** : un grand message sur le gravier, toujours centré sur la largeur du terrain (`plates`, `lib/show.js`, et `carpet`, `lib/masters.js`). Il s'affiche une fois les boules arrêtées, 5 s au plus pendant la mène. **Il s'éteint dès qu'on vise ou qu'on commence à armer le cochonnet.**
  - Pour une boule et en fin de mène, le panneau va de 0,9 à 5,5 m devant le rond, sur 3,50 m de large. Pour le cochonnet, il va de 4,70 à 10,70 m, sur 4,56 m de large : il déborde sur les lignes de 6 et 10 m, où rien n'est encore posé (Julian, 28 décembre 2026).
  - **La caméra va le lire** (Julian, 28 décembre 2026) : quand c'est à soi de jouer, elle passe au-dessus du joueur en 0,75 s, cadre tout le panneau, puis revient derrière le rond (`floorView`, `lib/cameras.mjs`, et `read`, `lib/court.js`). Le retour commence 4 s après l'allumage pour les chances de gagner, 2,6 s après pour le reste. Le joueur peut donc cacher une partie du panneau avant et après. L'écran rond suspendu disparaît pendant ce temps, et dans la loupe : il ne passe jamais devant la caméra.
  - **Rien ne retient celui qui veut jouer** : toucher le terrain, changer de lancer ou armer le cochonnet ramène la caméra en 0,22 s. Le premier toucher sur le terrain ne place pas le repère. Lancer une jauge la ramène d'un coup.
  - Pendant la lecture, l'écran dit seulement « Touche pour lancer » au cochonnet, « Touche pour jouer » pour une boule, avec le prénom devant sur ordinateur, « Ludo, touche pour lancer » (Julian, 28 décembre 2026). La consigne habituelle revient dès que la caméra repart.
  - Le cochonnet ou la boule en main, en bas de l'écran d'un ordinateur, la loupe et les traits de 6 et 10 m sont cachés, et les 3 s des aides ne partent qu'au retour. La loupe ne montre jamais ces mots.
  - **Les chances de gagner partent de 50 / 50** et montent ou descendent vers le vrai résultat en 1,7 s, chiffres et barres ensemble, une fois la caméra en place (`counted`, `lib/show.js`).
- **Personne ne voit le sol vidéo à l'envers** (Julian, 26 décembre 2026) : il est écrit pour être lu depuis le rond. Il disparaît dans les vues qui regardent vers le joueur ou en travers du terrain, à plus de 60° du sens du lancer (`readable`, `lib/cameras.mjs`), quand un autre joue comme en fin de mène. Dans les autres vues, tout le monde le voit à l'endroit, sauf dans la vue du dessus, où il n'est jamais affiché.

| Quand | Ce que dit le sol |
| --- | --- |
| Fin d'une mène, et début de la suivante | Les chances de gagner de chaque équipe, une fois la partie lancée (voir dessous). Rien avant |
| Après un carreau | « CARREAU ! » et le nom du joueur |
| Après un autre tir qui reprend le point | « POINT REPRIS » et le nom du joueur |
| Boule décisive | « BALLE DE MATCH » et l'équipe qui joue |
| Après un autre tir | La réussite au tir de celui qui vient de tirer, sur ses tirs déjà joués dans la partie |
| Après la 2e, la 5e, la 8e boule pointée d'un joueur, et ainsi de suite | Sa distance moyenne au cochonnet |
| Fin de la partie | « VICTOIRE » et l'équipe |

- **Les chances de gagner** (`chances`, `lib/odds.mjs`) partent d'abord du score, puis de ce que chaque joueur a montré (Julian, 28 décembre 2026 : « à 11 à 5 à deux points de la victoire, je suis forcément à +90 % »). Le chiffre ne change qu'entre deux mènes. **Les boules au sol ne comptent jamais** : il ne souffle aucun coup. Le panneau montre seulement les noms, les chiffres et les barres.
  - **Pas en début de partie** (`isTelling`, `lib/odds.mjs`) : elles s'affichent après deux mènes gagnées au moins, quand une équipe a **5 points en 13, ou 3 en 7**. Même règle pour la [stat de l'attente](#stats-pendant-lattente) et pour ce que Dédé en dit.
  - **Ce que vaut un joueur** (`handOf`) : sa réussite au tir et son écart moyen au point, dans la partie en cours et dans ses [stats en ligne](#mon-profil). Les stats en ligne comptent pour 60 tirs et 60 boules pointées au plus, pour que la partie en cours pèse toujours. Hors ligne, seule la partie en cours compte.
  - **Un joueur sans stats** part des chiffres d'un ordi Club qui a les mêmes boules, qui valent 10 tirs et 10 boules pointées. Les siens les remplacent peu à peu.
  - **Un ordi** part des chiffres de son niveau, qui valent 150 tirs et 150 boules. Un ordi qui remplace une personne vaut un Club, sans les stats de cette personne. Ces chiffres sont déduits des réglages du jeu (`usualHits`, `usualGap`, `lib/plan.mjs`) : ils suivent un rééquilibrage.
  - **Une équipe** : ses joueurs comptent selon leur rôle, Pointeur, Milieu puis Tireur, pour 0,05, 0,5 et 1 au tir, et pour 1, 0,7 et 0,4 au point.
  - **L'avantage au niveau** vaut x = (1,3 × différence de réussite au tir + 2,9 × ln(écart moyen adverse / écart moyen de l'équipe)) / √(1 + 3 × doute) + 0,3 × (mènes gagnées − mènes perdues) / (mènes jouées + 8). Le doute va de 0, tout est connu, à 2, deux équipes d'inconnus : le chiffre reste alors plus près de 50 %.
  - **Le score prend le dessus** : les chances de gagner une mène valent 1 / (1 + e^−y), avec y = reste × 0,5 × tanh(x / 0,5). Le niveau ne donne donc jamais plus de 62 % ni moins de 38 % par mène. Le reste va de 1, à 0 à 0, à 0, quand l'équipe de tête atteint 75 % du but : **dès 10 points sur 13, ou 6 sur 7, seul le score compte**. À 11 à 5, l'équipe de tête a 93 % en tête-à-tête, 91 % à deux et 90 % à trois, quel que soit l'adversaire. Le plus faible part vers 20 % en 13, et passe au-dessus de 50 % avec 5 points d’avance au plus.
  - **Du score à la victoire** : le calcul joue toutes les suites possibles jusqu'au but à atteindre, avec la part des mènes à 1, 2, 3 points et plus, mesurée sur 589 parties en 13 entre ordis de même niveau. Le chiffre reste entre 1 et 99 % tant que la partie n'est pas finie. Savoir qui ouvre la mène ne change presque rien en simulation, donc le calcul n'en tient pas compte.
  - **Vérifié en simulation**, sur 5 700 parties en 7 ou en 13, de 1 à 3 par équipe, entre joueurs simulés de tous niveaux et ordis. Quand le jeu annonce 65, 75, 85 et 95 %, l'équipe gagne 69, 83, 92 et 98 fois sur 100 : le chiffre est prudent. Une personne nettement devant des ordis, à 75 % du but ou plus, est annoncée à 93 % et gagne 92 fois sur 100. Le favori gagne 79 fois sur 100. À confirmer avec de vrais joueurs.
- **En tête-à-tête, c'est le pseudo du joueur qui s'affiche**, au lieu du nom de l'équipe (Julian, 25 décembre 2026).
- **La musique et des airs courts suivent ces lumières** : l'entrée, la fin de mène, un tir qui reprend le point et la victoire ([détail](MISE-EN-SCENE.md#musique-et-airs-du-pastaga-masters)). Tout se tait dès qu'un joueur dose ou lance.
- Ni sol vidéo, ni annonces, ni lumières de fin de mène au tir de précision, au défi du jour et aux 100 défis.
- Si l'appareil demande de réduire les animations, il n'y a ni entrée dans le noir ni jeu de lumières. Le sol vidéo reste, avec le vrai résultat tout de suite, et la caméra change de vue sans glisser. Les panneaux gardent les marques et les moments forts, sans mouvement ni autre message. Sans WebGL, rien de tout cela ne s'affiche.
- Sur téléphone droit, les astuces peuvent cacher une partie du sol vidéo.

## Beaux coups

Quand les boules s'arrêtent, le jeu nomme les coups remarquables. Si la mène est finie, le nom s'affiche dans le panneau du résultat. Quand le point change de camp pendant une mène, une seule annonce « Point repris » indique le camp, le titulaire et le nom du coup éventuel pendant 2,4 s. Un cercle souligne la boule gagnante jusqu’au coup suivant ou à la reprise de la visée. Aucun délai supplémentaire pour les joueurs ou les ordis. Un coup ordinaire sans bascule ne déclenche rien. L'annonce ne change ni les points ni le tour, et n'empêche pas de jouer. Elle reste **1,8 s** à l'écran, 3 s pour un cochonnet raté. Sur ordinateur, elle est en haut, au milieu, sous le tableau de score quand la fenêtre fait 1320 points de large ou moins. Sur téléphone, elle est en bas : à la place de « Ludo prépare son coup… », ou juste au-dessus des commandes quand c'est à soi de jouer. Dans ce cas, avant une boule, seul le nom du coup s'affiche, sur une ligne, pour laisser voir le rond. Elle ne couvre pas la visée. Elle s'efface dès que le joueur déplace sa visée ou commence son geste. Un seul nom par lancer, le premier qui convient dans l'ordre du tableau.

| Coup | Condition |
| --- | --- |
| **On a tué le chien** | Tir : une boule de sa propre équipe est chassée, aucune adverse |
| **Carreau** | Tir : boule adverse chassée, la tireuse s'arrête à 10 cm au plus de sa place |
| **Carambolage** | Tir : au moins deux boules adverses chassées |
| **Palet** | Tir : boule adverse chassée, la tireuse reste à 50 cm au plus de sa place |
| **Contre** | Tir : la boule adverse chassée touche une autre boule ou le cochonnet |
| **Casquette** | Tir : boule adverse touchée, déplacée de moins de 5 cm |
| **Trou** | Tir : rien touché, alors qu'une boule était à moins de 30 cm du point visé |
| **Biberon** | Point : la boule finit à 5 mm au plus du cochonnet |
| **Nari** | Point : la boule finit à plus de 1,50 m du cochonnet |
| **Bec** | Point : elle touche une boule et devient la mieux placée |
| **Boule nulle** | Point : elle sort du terrain |

- **Un beau tir ne se fête que si l'équipe a le point** une fois les boules arrêtées (`prized`, `lib/calls.mjs`) : carreau, carambolage, palet et contre. Si le point reste en face, ou si le but est nul, c'est un tir ordinaire : ni nom à l'écran, ni ralenti, ni claquement de carreau, ni poing serré, ni public, ni message au sol, ni compliment de Dédé, ni place dans l'image de fin de partie. Il compte quand même dans les stats, l'expérience et les objets à gagner (`last.feat`). Sur 46 parties simulées entre ordis National, un beau tir sur trois est dans ce cas.
- « Chassée » veut dire déplacée de plus de 20 cm, ou sortie. « Point » couvre aussi la portée.
- **Sur un carreau, le nôtre compris**, la caméra finit sur [le lanceur](#le-lanceur), qui serre le poing, s'il reste le temps de le voir. Le tour ne dure pas plus longtemps.
- Les noms viennent des lexiques d'[Obut](https://www.obut.com/en/blog/petanque/le-lexique-de-la-petanque) et de [Decathlon](https://conseilsport.decathlon.fr/petanque-notre-lexique-ensoleille). Les seuils sont des choix du jeu.

## Ralenti

Comme le challenge au tennis (Julian, 27 décembre 2026), un joueur peut demander à revoir un tir au ralenti. **Le ralenti montre, il ne juge pas** : ni le score, ni la place des boules, ni le tour ne changent.

- **3 ralentis par équipe et par partie** (`perTeam`), partagés entre coéquipiers, à deux comme à trois : chaque demande en retire un à toute l'équipe, quel que soit celui qui la fait, et tous voient le même nombre. En tête-à-tête, chacun a donc les siens. Ils ne reviennent pas à la mène suivante, seulement à la revanche ou au tour suivant d'un tournoi à deux.
- **Après chaque tir**, plein fer ou court, réussi ou raté, le sien, celui d'un coéquipier ou d'un adversaire. Pas après une boule pointée ni le cochonnet. Un tir ne se revoit qu'une fois : le premier qui demande l'emporte.
- **Le bouton « Ralenti » reste 4 s** (`askTime`) à partir de l'arrêt des boules, et sa jauge se vide comme celle de « Continuer » entre deux mènes. Trois points montrent ce qu'il reste à l'équipe. Il disparaît plus tôt si le joueur commence sa jauge ou si la boule suivante part. Un tir qui finit la mène se revoit aussi : le bouton est à la même place, en haut de l'écran (Julian, 29 décembre 2026), et disparaît dès que le joueur touche « Continuer ». Un tir qui finit la partie, pendant que [le lanceur](#le-lanceur) fête la victoire ; pas après une [Fanny](#la-fanny), ni si le résultat s'affiche directement parce que l'appareil ne montre pas le lanceur. Quand le joueur suivant se prépare en grand à l'écran, la caméra laisse la place du bouton : il se tient dessous sur un téléphone droit, à sa droite ailleurs, et garde cette place tout son tour.
- **Le ralenti dure 9 s** (`replayTime`), le même temps pour tous les tirs :
  1. 4,4 s à hauteur de boule, de côté, de 0,45 s avant le choc à 0,5 s après. La vitesse descend à 9 % autour du choc. Sans étiquette « Le point » ;
  2. 4,6 s vu du dessus, d'abord à un tiers de la vitesse environ, puis jusqu'à l'arrêt des boules, avec le trajet de la boule tirée.
- **Une phrase dit ce qui s'est passé**, à partir de 3 s : « En plein fer, à 0,9 cm du milieu » (« Sur le côté » à partir de 4 cm), « Elle tombe 17 cm avant, puis touche la boule », « Elle touche une autre boule que celle visée » ou « Raté de 3,7 cm ». Les distances viennent de la simulation du tir. La boule visée est la plus proche du repère.
- **Un ordi ne demande jamais de ralenti**, mais il attend 4,4 s avant de jouer après un tir, le temps que quelqu'un demande. Quand plus personne ne peut demander, il joue à son rythme habituel.
- **Hors ligne**, « Passer » ou un appui sur le terrain arrête le ralenti. Le chrono attend.
- **En ligne, tout le monde voit le même ralenti** et la partie s'arrête 9 s, sans pouvoir le passer. Celui qui joue a ensuite un tour entier. Un vote garde le temps qu'il lui restait, et l'attente entre deux mènes est allongée d'autant. C'est le serveur qui compte les ralentis et refuse une demande trop tardive, avec 1,5 s de marge pour le réseau.
- Pas de ralenti en [mode enfant](#mode-enfant), pour un enfant dans une partie normale, ni dans les épreuves en solo.

## Entraînement

Demandé par Julian le 28 décembre 2026 : dans « Solo », **on enchaîne les boules, seul, sans adversaire, sans score et sans limite**. Tout se joue sur l'appareil, sans appel au serveur, avec les mêmes boules, jauges, sols et physique qu'en partie.

Le lanceur utilise automatiquement le gaucher aérien pendant les exercices au point et au tir. Le style choisi dans [« Mon joueur »](#mon-joueur) reste inchangé pour les parties.

- **Avant de commencer**, on choisit le terrain (« Au hasard » au départ), l'exercice, la distance et les boules : **Pointeur**, **Milieu** ou **Tireur**. Au premier passage : Pointer, 8 m, et le rôle du profil. Ces choix, sauf le terrain, restent sur l'appareil (`pc-entrainement`).
- **Distance** : 6, 7, 8, 9 ou 10 m, depuis le bord du rond, droit devant. « Varier » en tire une autre entre 6 et 10 m, jusqu'à 80 cm sur le côté, chaque fois que les boules sont remises en place.

| Exercice | En place | Réussi | Ensuite |
| --- | --- | --- | --- |
| **Pointer** | Le cochonnet, à la distance choisie | La boule finit à 50 cm du cochonnet ou moins | Les boules restent au sol, et gênent comme en partie. On les ramasse avec « Ramasser », ou toutes seules après la 6e, si le cochonnet sort ou s'il a été poussé de plus de 50 cm. |
| **Tirer** | Une boule adverse à la distance choisie, le cochonnet derrière, sur le côté | La boule adverse recule de plus de 20 cm ou sort | Tout revient à sa place après chaque tir. |

- Entre deux mises en place, le résultat s'affiche 1,8 s, ou moins avec « Continuer ».
- **Le joueur ne quitte pas le rond** (Julian, 30 décembre 2026) (#271) : après chaque boule, il la regarde, puis se remet en place pour la suivante. Il n'y a personne au bord du terrain.
- **En haut**, le nombre de réussites sur le nombre de boules, ce qu'a donné la dernière et, au point, la meilleure distance. Au point : « Au cochonnet » (10 cm ou moins), « Trop courte », « Trop longue », « À gauche », « À droite », « Sortie du terrain » ou « Cochonnet sorti », avec l'écart au cochonnet. Au tir : « Boule chassée », « À peine touchée » ou « Manquée ».
- **Le jeu ne donne aucune longueur de roulade**, ni avant ni après, comme en partie : on l'apprend en regardant la boule et son trou.
- **Sans quitter** : « On pointe » et « On tire » changent d'exercice, et le nom de l'exercice, sous le compte, ouvre la distance et les boules. Changer de distance ou de boules remet les comptes à zéro. Chaque exercice garde le sien.
- Le lancer de la dernière boule reste choisi pour la suivante, par exemple Portée. Le repère, lui, est à reposer à chaque fois. Le sol reste le même jusqu'à ce qu'on quitte.
- Les [beaux coups](#beaux-coups) s'annoncent. Ni Dédé, ni remarque du public, ni astuce, ni ralenti, ni chrono.
- **Il ne rapporte rien** : ni [expérience](#niveaux-et-collection-de-boules), ni cadeau, ni record. Ses boules ne comptent ni dans les stats du joueur ni dans les mesures des vraies parties.

## Tir de précision

« Tir de précision », en bas de l'écran des [100 défis](#les-100-défis), ouvre la [campagne](#campagne-de-tir) : 24 niveaux à passer un par un. L'épreuve officielle de 20 tirs, décrite ici, reste ouverte à tous en bas de cet écran. La campagne en reprend les ateliers, le barème et les gestes.

L'épreuve se joue seul, d'après le [règlement FIPJP 2025](https://www.fipjp.org/images/pdf/2025/tir-de-precision2025.pdf). Elle se joue sans appel au serveur, sur toutes les maps, avec les deux jauges habituelles, toujours au fer : un [tir court](#raspaille) se pose bien avant le cercle, ce que le règlement compte 0. Le joueur tire toujours avec le rôle et les boules de **Tireur**, pour que tous les records se comparent.

- **20 tirs** : 5 ateliers, chacun à 6, 7, 8 puis 9 m. 100 points au plus.
- La cible est dans un **cercle de 1 m de diamètre**. Les distances vont du bord du rond de lancer au bord du cercle le plus proche.

| Atelier | Cible | Obstacles |
| --- | --- | --- |
| **1. Boule seule** | Boule au centre | Aucun |
| **2. Boule derrière le but** | Boule au centre | Le but, 10 cm devant |
| **3. Boule entre deux boules** | Boule au centre | Une boule de chaque côté, à 3 cm |
| **4. Boule derrière une boule** | Boule au centre | Une boule, 10 cm devant |
| **5. But seul** | But à 20 cm du bord, côté lanceur | Aucun |

| Points | Sur une boule | Sur le but |
| --- | --- | --- |
| **5** | Elle sort du cercle, la boule tirée y reste | Il sort du cercle |
| **3** | Les deux sortent | Il est touché et reste |
| **1** | Elle est touchée et reste, ou un obstacle est touché après elle | |
| **0** | Rien touché, ou obstacle touché en premier | Rien touché |

- **Impact valable** : si la boule tirée touche le sol avant la cible, l'impact doit être dans le cercle, sans toucher la ligne (marge de 3 cm), et derrière l'obstacle de devant. Sinon, 0.
- **Atelier 3** : si la cible et un obstacle sortent tous les deux, 0.
- Une boule est sortie du cercle quand son point d'appui passe la ligne, comme pour les limites du terrain.
- **Le vert** montre ce qui rapporte au moins 1 point sur cet atelier, en visant la cible. Il ne dit pas si le repère est bien placé. Entre deux boules, il est donc très étroit.
- Les points et leur raison s'affichent après chaque tir, puis le tir suivant arrive seul au bout de 2,4 s, ou tout de suite avec le bouton ou la barre d'espace. Toucher le nom de l'atelier ouvre la feuille de marque.
- Le **record** est gardé sur l'appareil, et suit le joueur s'il a connecté son compte Google. Une série quittée en route ne compte pas.
- La cible a un anneau jaune, la boule tirée un anneau bleu, les obstacles aucun.
- Écarts avec le règlement : pas de limite de temps, et les boules obstacles sont celles du Tireur, sombres comme demandé mais de 75 mm au lieu de 74.
- Les schémas officiels n'ont pas pu être ouverts. La place des obstacles vient du texte du règlement et de [Pétanque Academy](https://petanqueacademy.fr/en/precision-shooting/), qui donne aussi la règle de l'impact devant l'obstacle.

Score médian d'un joueur simulé, sur 200 séries. L'écart est l'erreur type sur chaque jauge. « Posée à la main » ajoute 1,2 cm d'erreur type de côté et 5 cm en longueur. Le réglage du tir a baissé les scores d'environ 3 à 6 points le 24 décembre 2026. Le carreau moins automatique (#323) leur retire environ 1 point de plus, le tir plus exigeant (#392) environ 5 à 8, et le tir de près plus exigeant (#412) jusqu'à 7 de plus pour une main très sûre, le tir du Tireur un peu plus dur (#491) 1 à 3, le tir de près un poil plus dur (#170) 1 environ (200 séries par case). Un record d'avant est donc plus dur à battre. À confirmer en jouant.

| Erreur | 15 ms | 25 ms | 35 ms | 50 ms |
| --- | --- | --- | --- | --- |
| **Visée parfaite** | 47 | 29 | 19 | 11 |
| **Visée posée à la main** | 45 | 27 | 19 | 12 |

### Campagne de tir

Demandée par Julian le 25 décembre 2026 : des niveaux à passer un par un, comme des défis. Niveaux et objectifs dans `lib/campagne.mjs`, joués par `lib/tir.mjs`, sans appel au serveur pendant le niveau.

- **Un niveau s'ouvre seulement quand le précédent est réussi.** Les essais sont illimités et un niveau réussi se rejoue.
- **Un niveau s'arrête dès que l'objectif est atteint, ou dès qu'il est hors de portée** avec les boules qui restent.
- Six étapes de quatre niveaux : un atelier officiel chacune, puis le championnat. Chaque étape a son décor, mais **le sol de référence est le même partout**, comme dans l'épreuve. Aucun terrain n'est bloqué dans les autres modes.
- « Marquer » veut dire au moins 1 point, « sortir » la cible au moins 3 points, selon le [barème](#tir-de-précision). Sur le but, 3 points suffisent, donc le toucher. Le vert des jauges garde son sens : il montre ce qui rapporte au moins 1 point, pas ce que demande l'objectif.
- **Du quart à la finale**, un tireur de l'ordi tire la même cible après chaque tir du joueur. On voit ses points, pas ses boules. Ce ne sont pas des points tirés au sort : le jeu simule un vrai lancer, avec une erreur de 50 ms (Toine) ou 35 ms (Mireille, Féfé) sur chaque jauge. Le match s'arrête quand l'écart ne peut plus être rattrapé. **À égalité, on continue** un tir chacun à 7 m, un atelier après l'autre, jusqu'à l'écart. Le barrage officiel se joue aussi à 7 m, sur les cinq ateliers.

Part des essais réussis par un joueur simulé, avec un repère posé à la main (1,2 cm de côté, 5 cm en longueur), 300 essais par case, mesurée avec le tir de près de #170, qui retire près de 4 réussites sur 100 en moyenne à 35 ms. Les objectifs sont restés les mêmes : la campagne est plus dure qu'à sa sortie. À confirmer en jouant.

| Niveau | Boules | Objectif | 35 ms | 50 ms | 70 ms |
| --- | --- | --- | --- | --- | --- |
| | | **Boule seule** | | | |
| 1 | 3 à 6 m | Touche la boule | 94 % | 78 % | 65 % |
| 2 | 4 à 6 et 7 m | Sors la boule 2 fois | 70 % | 45 % | 20 % |
| 3 | 5 à 6 et 7 m | Réussis un tir à 5 points | 43 % | 29 % | 17 % |
| 4 | 4 à 6, 7, 8 et 9 m | Marque 8 points | 32 % | 10 % | 4 % |
| | | **Boule derrière le but** | | | |
| 5 | 4 à 6 m | Sors la boule | 81 % | 62 % | 42 % |
| 6 | 4 à 6 et 7 m | Marque 6 points | 44 % | 24 % | 11 % |
| 7 | 5 à 7 m | Sors la boule 2 fois de suite | 34 % | 15 % | 4 % |
| 8 | 4 à 6, 7, 8 et 9 m | Marque 8 points | 16 % | 4 % | 2 % |
| | | **Boule entre deux boules** | | | |
| 9 | 4 à 6 m | Marque 2 fois | 31 % | 16 % | 9 % |
| 10 | 4 à 6 et 7 m | Sors la boule du milieu | 49 % | 39 % | 30 % |
| 11 | 5 à 6 et 7 m | Marque 6 points | 18 % | 9 % | 4 % |
| 12 | 4 à 6, 7, 8 et 9 m | Marque 4 points | 23 % | 10 % | 7 % |
| | | **Boule derrière une boule** | | | |
| 13 | 4 à 6 m | Sors la boule de derrière | 68 % | 45 % | 28 % |
| 14 | 4 à 6 et 7 m | Marque 6 points | 25 % | 13 % | 5 % |
| 15 | 5 à 6 et 7 m | Réussis un tir à 5 points | 43 % | 26 % | 15 % |
| 16 | 4 à 6, 7, 8 et 9 m | Marque 6 points | 18 % | 4 % | 3 % |
| | | **But seul** | | | |
| 17 | 4 à 6 m | Touche le but | 64 % | 45 % | 30 % |
| 18 | 4 à 6 et 7 m | Marque 8 points | 25 % | 10 % | 3 % |
| 19 | 5 à 8 m | Touche le but à 8 m | 56 % | 38 % | 21 % |
| 20 | 4 à 6, 7, 8 et 9 m | Marque 8 points | 13 % | 6 % | 1 % |
| | | **Le championnat** | | | |
| 21 | 20 à 6, 7, 8 et 9 m | Qualification : marque 22 points | 29 % | 3 % | 0 % |
| 22 | 5 à 7 m | Quart de finale : bats Toine | 70 % | 49 % | 32 % |
| 23 | 5 à 8 m | Demi-finale : bats Mireille | 51 % | 31 % | 21 % |
| 24 | 10 à 6 et 8 m | Finale : bats Féfé | 47 % | 30 % | 14 % |

- **La progression** est un seul nombre, celui des niveaux réussis. Elle reste sur l'appareil, ne baisse jamais, et suit le joueur s'il a connecté son compte Google. Un niveau est gardé dès que l'objectif est atteint, même si le joueur quitte avant le résultat.
- Quitter un niveau en route perd seulement l'essai. La campagne ne touche ni au record de l'épreuve, ni aux stats.
- La première réussite rapporte de l'[expérience](#niveaux-et-collection-de-boules). Le niveau 24 réussi affiche le trophée **« Champion de tir »** dans [« Mon profil »](#mon-profil).
- Le commentateur réagit aux tirs comme dans l'épreuve, sans annoncer de fin de série.

## Défi du jour

Chaque jour, une situation déjà en place, la même pour tout le monde, à jouer seul depuis l'accueil, dans « Solo ». Elle se joue sans appel au serveur, sur la dernière map choisie. Seul le résultat final est envoyé, si le joueur a un pseudo.

- **La situation vient de la date seule**, au millimètre près. Elle change à minuit, heure de Paris. Le défi n° 1 est celui du 23 décembre 2026.
- Le joueur est aux Cigales. Il lui reste **3 boules**, l'adversaire n'en a plus. Il pointe ou tire, avec les boules et la jauge du **Milieu**, comme en tête-à-tête. Les règles sont celles d'une mène, but nul compris.
- **Le score est le nombre de points marqués.** Si l'adversaire garde le point ou si la mène est nulle, c'est 0. Le maximum affiché compte les 3 boules et celles du joueur déjà au sol.
- **Un seul essai.** Il est gardé sur l'appareil après chaque boule : recharger ou quitter ne rend pas une boule, et on reprend où on en était jusqu'à minuit. Effacer les données du navigateur permet de rejouer : c'est accepté entre amis.
- **Le résultat s'envoie en texte** : numéro, points et écart de la meilleure boule, jamais la situation ni les coups joués. Le lien se termine par `?defi` et ouvre directement le défi.
- **Les amis.** Avant de jouer et à la fin, le joueur voit quels amis ont fait le défi du jour. Leurs points restent cachés tant que son propre essai n'est pas terminé. Il faut un pseudo et des amis qui ont accepté ; sans pseudo, le défi se joue de la même façon.
  - Le premier résultat envoyé dans la journée reste, même si le joueur recommence sur un autre appareil. Un défi fini sans réseau est envoyé à la prochaine ouverture du jeu, le même jour.
- Les astuces pour débutants n'apparaissent pas dans le défi.
- **Le jeu compte les défis joués**, et ceux où le joueur a marqué (`daysOf` dans `lib/defi.mjs`). Les jours n'ont pas à se suivre. Le compte reste sur l'appareil et suit le compte Google : deux appareils s'ajoutent. Les défis d'avant ce compte sont retrouvés dans les 30 dernières parties gardées sur l'appareil, comme joués sans point, sauf le dernier. Il donne des [cadeaux](#cadeaux-exclusifs).

Un genre de situation par jour, toujours dans le même ordre. La place des boules change à chaque fois. Points marqués par un joueur simulé, selon son erreur type sur chaque jauge (28 jours, 96 essais par case, mesuré avant #392 : une main moins sûre marque un peu moins depuis). À confirmer en jouant.

| Situation | Au départ | Sans erreur | 35 ms | 70 ms |
| --- | --- | --- | --- | --- |
| **La boule collée** | Une boule adverse à 4 à 9 cm du but | 4,0 | 1,9 | 0,8 |
| **Le verrou** | Une boule adverse sur le passage, une autre près du but | 3,0 | 0,8 | 0,2 |
| **Le point à garnir** | Le joueur a déjà le point | 4,0 | 2,9 | 2,1 |
| **Les jumelles** | Une boule adverse de chaque côté du but | 2,8 | 1,4 | 0,3 |
| **La longue** | But à plus de 9 m | 3,3 | 0,9 | 0,3 |
| **Le bouchon au bord** | But à moins de 50 cm de la ligne de côté | 3,0 | 1,6 | 0,6 |
| **Bien entouré** | Trois boules adverses autour du but | 3,0 | 1,5 | 1,1 |

- Sur 400 jours, un geste sans erreur marque toujours au moins 2 points.
- Modifier `situations` ou `layout` change aussi le défi du jour en cours. Deux joueurs dont le jeu n'a pas la même version n'auraient plus le même terrain ce jour-là.

## Cadeaux exclusifs

Demandés par Julian le 27 décembre 2026. Des boules, des ronds, un cochonnet et un maillot qui ne se gagnent qu'au défi du jour, au tir de précision, aux 100 défis ou au tournoi à deux. **Ils ne se vendent pas et ne changent aucun lancer.** Dans le catalogue `lib/skins.mjs`, ils portent `exclusive`. Règles dans `lib/gifts.mjs`, écrans dans `app/Gift.jsx`.

| Où | À faire | Cadeau |
| --- | --- | --- |
| Défi du jour | 3 défis joués, même sans marquer | Rond « Menthe à l'eau » |
| Défi du jour | Marquer au moins un point dans chacune des 7 situations | Rond « Cadran solaire » |
| Tir de précision | Niveau 8 réussi | Rond « La cible » |
| Tir de précision | Niveau 20 réussi, le dernier de l'étape « But seul » | Cochonnet « OBTUS rouge » |
| Les 100 défis | 20 réussis | Rond « Lavande » |
| Les 100 défis | Les 200 étoiles | Rond « Couronne de laurier » |
| [Tournoi à deux](#tournoi-à-deux) | 1 finale jouée, gagnée ou perdue | Rond « Finaliste » |
| Tournoi à deux | 1 tournoi gagné | « Maillot de champion » |

- **Aucun cadeau n'expire**, et les jours de défi n'ont pas à se suivre.
- **Le menu de chaque mode montre le prochain cadeau** : le plus avancé, sa barre et ce qu'il reste à faire. Il ne dit pas lequel c'est. Une fois tous les cadeaux gagnés, il n'y a plus rien.
- **Un cadeau arrive dans un paquet.** Il s'affiche 1,5 s après l'écran de fin de l'épreuve, donc jamais avant que la dernière boule soit arrêtée. Si le joueur ouvre les mesures avant, le paquet attend qu'il les ferme. Le joueur l'ouvre, puis joue avec ou le garde pour plus tard. S'il ferme le jeu avant, le paquet attend dans le menu du mode.
- **Les niveaux et défis déjà passés comptent** : leurs paquets attendent dans le menu.
- Un paquet ouvert est noté sur l'appareil (`pc-cadeaux`). Sur un autre appareil du même compte, il se rouvre une fois. Le cadeau, lui, suit le compte.
- Dédé ne dit rien du premier lancer avec un rond offert, et aucune carte ne l'annonce aux autres.
- **Les cloutées**, boules de bois et de laiton, s'offrent aux 100 défis réussis, en plus des ronds et maillots du tableau.
- Cinq séries de boules sont prévues, à 7 et 30 défis du jour, aux niveaux 16 et 24 du tir, à 50 défis réussis. Tant que leur rendu manque (`soon`), le jeu les cache, sans paquet ni barre. Celui qui a déjà fait ce qu'il faut les recevra ce jour-là.

## La sacoche, l'ardoise et « Plus que… »

Pour donner envie de rejouer (#286). **Rien n'est à vendre, rien n'est tiré au sort et rien ne change un lancer.** Règles dans `lib/contracts.mjs`, `lib/souvenirs.mjs` et `nearest` (`lib/skins.mjs`), écrans dans `app/Haul.jsx` et `app/Slate.jsx`.

**La sacoche à ouvrir**

- Quand une partie ou une épreuve fait gagner quelque chose, **une sacoche en cuir glisse à l'écran**, 1,5 s après l'arrêt de la dernière boule. C'est la même pour tous, pas la [sacoche choisie](#sacoches), qui n'a pas toujours de fermeture. Le joueur tire la fermeture éclair et sort ses objets un par un : boules, rond, cochonnet, sacoche, vêtement, accessoire ou sponsor.
- **Un cadeau se mérite, et la plupart des parties n'en donnent pas** (Julian, 30 décembre 2026) : environ une sur douze hors ligne, une sur sept en ligne, mesuré sur des parties entre ordis, sans compter les campagnes ni le défi du jour. Soit 3 à 5 objets en 10 parties, 10 à 20 en 50, 20 à 40 en 200. Un même palier donne un objet, deux au plus avec un niveau (boules et rond) ou la campagne de tir, trois avec un premier titre du tournoi à deux. Vérifié par `tests/rhythm.test.mjs`.
- **Rien n'est repris** : ce qu'un joueur avait atteint avec les conditions d'avant le 30 décembre 2026 lui reste (`lib/formerly.mjs`).
- L'écran dit ce qui a fait gagner chaque objet.
- **Deux objets au plus par sacoche.** S'il y en a davantage, les autres sortent aux parties suivantes. Une pièce qui attend encore son modèle 3D n'y est jamais.
- Chaque objet se met tout de suite ou reste pour plus tard. Un sponsor, gagné pour la poitrine, le dos et les manches à la fois, ne compte que pour un objet et se met à la poitrine.
- Les [cadeaux exclusifs](#cadeaux-exclusifs) gardent leur paquet, ouvert avant la sacoche.
- **Elle n'attend personne** : si la revanche part ou si le joueur quitte, ce qu'il n'a pas sorti l'attend à la fin de la partie suivante. Les objets sont à lui de toute façon.
- Ce qui était déjà gagné avant l'arrivée de la sacoche, ou sur un autre appareil du même compte, n'y est pas (`pc-vus`).

**Le souvenir** : chaque objet gagné garde le jour, le terrain, le score et le plus beau coup du joueur dans la partie, avec sa distance : « Vieux-Port · 13-11 · Carreau à 9,2 m ». Il se lit en sortant l'objet de la sacoche, puis dans [« Mon joueur »](#mon-joueur). Du plus beau au moins beau : carreau, carambolage, biberon, palet, contre, bec. La distance va du rond à l'endroit visé pour un tir, à la boule arrêtée sinon. Une épreuve solo ne garde que son nom. Il reste sur l'appareil (`pc-souvenirs`), et les objets plus anciens n'en ont pas.

**L'ardoise du bar** : trois contrats à la fois, à remplir en jouant une partie normale, hors ligne ou en ligne. Elle s'ouvre sous « Mon joueur » à l'accueil, et depuis la fin de partie.

- **Un contrat rempli rapporte 5 points d'expérience** et compte pour de nombreux objets, du rond **« Le zinc » à 10 contrats** et du rond **« L'ardoise » à 40** au mètre à 300 : la liste entière est dans [l'inventaire](VESTIAIRE-INVENTAIRE.md). Un autre prend aussitôt sa place.
- **Il compte aussi dans une partie perdue.** Aucun ne demande de perdre, de rater ou de quitter. Une partie quittée ne remplit rien.
- Les dix-huit contrats viennent toujours dans le même ordre, les plus faciles d'abord : finir une partie en 13, gagner une mène de 3 points, 3 tirs réussis, la première mène, 2 mènes de suite, un bec ou un contre, un palet ou un carreau, gagner, moins de 60 cm du but en moyenne sur 5 boules pointées au moins, aucune boule nulle ni nari sur 6 boules au moins, finir au Vieux-Port, au Candou, à La Ciotat, au terrain vague ou au Pastaga Masters, battre des ordis Club ou National, 3 mènes de suite, finir une partie en ligne avec quelqu'un. Une mène nulle ne coupe pas une série.
- **On peut en changer un**, puis un autre après chaque partie finie. Les six derniers remplis ou changés ne reviennent pas tout de suite.
- Aucune date limite. Le compte reste sur l'appareil (`pc-contrats`), mais les objets gagnés suivent le compte Google.
- Rien au tir de précision, aux 100 défis, au défi du jour, à l'entraînement, ni quand un enfant joue.

**« Plus que 2 carreaux »** : l'objet le plus proche, en gris, avec sa barre et ce qui manque. Un à la fin d'une partie, sauf si un contrat vient d'être rempli, trois sur l'ardoise, de préférence gagnés de trois façons différentes. Ni les cadeaux exclusifs, ni ce que rapporte une Fanny reçue n'y sont.

## Les 100 défis

Demandés par Julian le 26 décembre 2026 : allonger la durée de vie du jeu, et faire travailler l'intelligence de jeu, pas seulement le geste. Chaque défi est une mène déjà commencée, avec **un bon lancer à trouver**, puis à réussir. On y joue seul, depuis l'accueil, dans « Solo », sans appel au serveur pendant le défi. Situations et règles dans `lib/cent.mjs`, écrans dans `app/Cent.jsx`.

- **On part du n° 1, le plus facile, et on monte jusqu'au n° 100** (Julian, 27 décembre 2026 : l'inverse surprenait). Un défi s'ouvre quand le précédent est réussi. Les essais sont illimités, et un défi réussi se rejoue.
- **Même position, même terrain, même sol pour tous**, à chaque essai. Chaque défi a son terrain : le terrain choisi pour les parties ne compte pas.
- Le joueur est aux Cigales, avec 1 à 3 boules et la jauge du **Milieu**, comme au défi du jour. Tous les lancers sont permis.
- **L'adversaire n'a plus de boule, sauf du n° 41 au n° 50 et du n° 71 au n° 80** : il lui en reste alors une à trois, en orange à côté de celles du joueur. Il les joue comme un ordi du niveau [Club](#ordis), avec ses réussites et ses ratés : sa réponse change d'un essai à l'autre.
- **L'objectif s'affiche en haut** avec le décompte : « Prends le point », « Marque 2 points », « Marque 3 points », « Marque 4 points », « Arrête une boule à moins de 50 cm du but », « Ne perds pas plus d'un point » ou « Ne perds aucun point ». Pour ces deux derniers, le décompte est celui des points de l'adversaire. Le défi s'arrête dès que la réponse est connue quand il faut arrêter une boule près du but, et à la dernière boule pour les autres.

| Défis | Palier | Ce qu'il fait travailler |
| --- | --- | --- |
| **1 à 10** | Lire la donnée | Où faire tomber la boule, avec Rouler, Pointer ou Portée |
| **11 à 20** | Pointer ou tirer | Deux coups possibles, un seul qui vaut le coup |
| **21 à 30** | Attaque placée | Ajouter des points, ou chasser la boule qui en cache plusieurs |
| **31 à 40** | Défense | Perdre un point plutôt que trois |
| **41 à 50** | Jouer contre l'autre | Prendre le point pour le faire jouer, garder une réponse |
| **51 à 60** | Terrains hostiles | Montée, descente, dévers, double cassure, sol dur, mou, cailloux |
| **61 à 70** | Pièges géométriques | Passage bouché, but près d'une ligne, boule prise entre deux autres |
| **71 à 80** | Moins de boules que l'autre | Le faire jouer, limiter la mène, garder une réponse |
| **81 à 90** | Chirurgie du but | Sortir le but, l'emmener vers ses boules, ou au contraire ne pas y toucher |
| **91 à 100** | Légende | Fin de partie, 20 s par boule |

### Légende : le chrono et le score

- **Du n° 91 au n° 100, la situation est une fin de partie**, avec son score affiché à côté du numéro : 12 à 12 le plus souvent, 11 à 12, 10 à 11 au n° 94 et 10 à 12 au n° 100. Réussir l'objectif gagne la partie, sauf au n° 94 où il égalise. Le n° 87 se joue à 8 à 12, sans chrono. Le public réagit à ce score comme dans une vraie partie.
- **20 s par boule**, et viser n'arrête pas le temps, à la différence d'une [partie](#temps-pour-jouer). Au premier essai, le temps attend « Je suis prêt », pour laisser lire la situation. Après un essai perdu, il part tout de suite.
- **Hors délai, l'ordi joue la boule et l'essai est perdu**, même si elle réussit : « Trop tard ! ». Pas d'étoile du bon choix.

### Sols des terrains hostiles

Du n° 51 au n° 60, le défi change le sol de son terrain (`ground`, dans `lib/cent.mjs`). Le décor reste le même. La pente se voit à peine : **le texte du défi la décrit**, sans dire quoi jouer.

| Défi | Terrain | Ce qui change |
| --- | --- | --- |
| **51**, La montée | Parc du Candou | Monte de 6 % vers le but |
| **52**, La dévissée | Parc du Candou | Descend de 6 % vers la gauche |
| **53**, Le carrelage | La Ciotat | Vitesse 150, rebond 220 |
| **54**, La double cassure | Parc du Candou | Descend de 6 % vers la gauche, puis de 6 % vers la droite à partir de 4 m environ du rond (`fold`), sur 1 m de transition |
| **55**, Le jardin de personne | Terrain vague | Rien |
| **56**, La terre molle | Vieux-Port | Vitesse 65 |
| **57**, La dégringolade | Parc du Candou | Descend de 16 % vers le but |
| **58**, La pente et les cailloux | Terrain vague | Descend de 6 % vers la gauche, au lieu de 4 |
| **59**, La carrière | Vieux-Port | 700 cailloux au lieu de 220, plus gros (de 2,4 à 5,2 cm) et plus pointus, dont 8 sur 10 dans les zones abîmées |
| **60**, La mène de la honte | Terrain vague | Rien |

### Deux étoiles

- **Une étoile pour l'objectif**, qui ouvre le défi suivant. **Une étoile pour le bon choix.** Elles se gagnent séparément : un coup absurde qui réussit ouvre la suite sans la seconde, et un bon choix raté la donne quand même (« Bon choix, il manquait le geste »).
- **Le choix se lit à la visée**, jamais au résultat : le lancer choisi et, au tir, la boule adverse ou le but le plus proche du repère, à moins de 35 cm. Le bon tir sur une autre boule affiche « mais pas cette boule ». L'étoile demande que toutes les boules lancées soient de bons choix.
- **Un bon choix est celui de la situation.** Au premier lancer, un autre choix est bon aussi s'il réussit au moins 85 % aussi souvent que le meilleur. [Tirer court](#raspaille) sur la bonne boule est bon quand rien ne gêne, ou quand cela réussit au moins 85 % aussi souvent que le plein fer. Le jeu le reconnaît quand le repère est 1 à 4 m avant une boule adverse, à moins de 35 cm de sa ligne.
- **Le jeu ne dit jamais quel coup choisir avant le lancer.** Il n'affiche jamais de chances de réussite, même après (Julian, 26 décembre 2026) : elles viennent de joueurs simulés et ne servent qu'à [régler la difficulté](#difficulté).

### Indices et coup miroir

- **Un mauvais choix perdu donne un indice**, puis un second à la perte suivante. Il n'y en a pas après un bon choix : l'écran dit alors pourquoi c'était le bon.
- Un défi réussi avec un mauvais choix donne le premier indice, pour chercher mieux.
- Les astuces pour débutants n'apparaissent pas ici.
- **Coup miroir** : « Voir le bon coup » montre Dédé jouer la situation avec les bons lancers, les deux jauges au milieu : [son geste](#le-lanceur), puis tout le trajet de la boule vu du dessus. Le bouton apparaît quand le défi est réussi, ou après 3 essais perdus. Regarder ne compte pas comme un essai et ne rapporte rien. « À moi ! » rend la main, sur la même situation.
- Les essais perdus de chaque défi restent sur l'appareil seulement.

### Progression

- **Le compte** des défis réussis s'affiche en haut de la liste, avec les étoiles, et dans [« Mon profil »](#mon-profil) : « 30 sur 100 ». Le trophée est « **100 sur 100** ».
- Jusqu'au 27 décembre 2026, on descendait du n° 100 au n° 1. Le nouveau numéro vaut 101 moins l'ancien. La progression, les étoiles, les essais perdus et un essai laissé en route restent aux mêmes défis (`reopen`, `lossesOf`).
- La progression et les étoiles du bon choix restent sur l'appareil et suivent le joueur s'il a connecté son compte Google. Elles ne baissent jamais, et les étoiles de deux appareils s'ajoutent.
- La première réussite rapporte de l'[expérience](#niveaux-et-collection-de-boules). Ces défis n'entrent ni dans les stats, ni dans les scènes de fin de partie.
- Quitter un défi en route perd seulement l'essai.

### Difficulté

Un défi n'entre dans le jeu que si son bon choix est, en simulation, le meilleur premier lancer ou presque : au moins 80 % des chances du meilleur. Chances de réussir un essai avec le bon choix, selon l'erreur type sur chaque jauge (300 essais simulés par choix à 35 ms, 100 pour les autres) : moyenne du palier, puis le plus dur et le plus facile. À confirmer en jouant.

| Palier | 20 ms, main sûre | 35 ms, joueur moyen | 50 ms, débutant |
| --- | --- | --- | --- |
| **Lire la donnée** | 91 % (72 à 100) | 82 % (54 à 100) | 74 % (35 à 100) |
| **Pointer ou tirer** | 82 % (71 à 94) | 61 % (43 à 92) | 47 % (25 à 94) |
| **Attaque placée** | 79 % (60 à 98) | 59 % (37 à 98) | 47 % (11 à 91) |
| **Défense** | 74 % (51 à 91) | 59 % (38 à 81) | 46 % (17 à 71) |
| **Jouer contre l'autre** | 65 % (46 à 92) | 54 % (32 à 80) | 41 % (19 à 65) |
| **Terrains hostiles** | 74 % (67 à 91) | 59 % (45 à 82) | 46 % (27 à 69) |
| **Pièges géométriques** | 66 % (44 à 80) | 47 % (34 à 65) | 36 % (19 à 55) |
| **Moins de boules que l'autre** | 60 % (40 à 80) | 50 % (35 à 68) | 43 % (32 à 56) |
| **Chirurgie du but** | 48 % (31 à 71) | 28 % (15 à 49) | 20 % (8 à 39) |
| **Légende** | 39 % (18 à 59) | 27 % (11 à 42) | 19 % (7 à 31) |

- **Après un changement de physique, de jauge ou de situation**, relancer `node scripts/defis.mjs` (environ 10 minutes, ou `node scripts/defis.mjs 11 20 --ecrire` pour quelques défis) : il mesure tout, retrouve un bon coup pour le miroir et réécrit `lib/cent-mesures.mjs`. `npm test` échoue si un défi n'est plus faisable avec son bon coup.

## Tournoi à deux

Deux vraies personnes, en ligne, **toujours dans la même équipe**, contre quinze équipes d'ordis (Julian, 28 décembre 2026, #148). Règles dans `lib/tournoi.mjs`, joueurs dans `lib/joueurs.mjs`, écrans dans `app/Cup.jsx`.

- **Quatre tours, une défaite élimine** :

| Tour | Score | Équipe d'en face | Terrain |
| --- | --- | --- | --- |
| Huitième de finale | 7 | ★ | Au hasard, jamais le Pastaga Masters, jamais deux fois de suite le même lieu |
| Quart de finale | 7 | ★★ | Pareil |
| Demi-finale | 13 | ★★★ | Pareil |
| Finale | 13 | ★★★★ | Le Pastaga Masters, sans roulette |

- **Former l'équipe** : « Multi », puis « Tournoi à deux ». Il faut un [pseudo](#amis-et-invitations) chacun, avec ou sans compte Google : c'est lui qui rend le tournoi à celui qui revient. L'équipier arrive par une invitation d'ami, le lien ou le code, et celui qui attend peut fermer le jeu : [une notification le prévient](#amis-et-invitations). Tant que la place est libre, le tournoi est aussi dans la [liste des parties en attente](#parties-en-attente) : n'importe quel joueur à pseudo peut le rejoindre sans lien ni code (#264), et celui qui l'a créé peut le retirer avant le lancement. Jamais d'ordi à la place de l'équipier, jamais d'enfant, et l'équipe ne change plus une fois le tournoi lancé.
- **Les rôles** : chacun choisit le sien dans le salon, ou l'un des deux choisit **« Au hasard »**, à côté. **Le salon n'affiche alors aucun rôle** : le serveur tire une seule fois, au lancement du tour, une chance sur deux (`drawRoles`). Appuyer plusieurs fois, revenir ou recharger la page ne change rien et n'apprend rien (Julian, 29 décembre 2026). Choisir un rôle à la main annule « Au hasard ».
  - **Le résultat se découvre sur l'[affiche des joueurs](#présentation-des-joueurs)**, pendant le chargement du terrain : « Qui pointe ? Qui tire ? », les deux rôles défilent 2 s sous chaque prénom, puis « Ludo pointe, Julian tire ! ». La [pièce](#tirage-au-sort) part ensuite. D'ici là, ni les boules ni les stats de l'affiche ne le trahissent. Cette affiche dure 4,5 s de plus, soit 10 s (`lots`, `lib/intro.mjs`). Un appareil qui réduit les animations montre le résultat sans défilement.
  - **Ce qu'on a choisi au départ reste, sauf décision contraire** (Julian, 31 décembre 2026, #355). Partis « Au hasard », les rôles sont tirés à nouveau à chaque tour, et l'affiche les révèle à chaque fois ; le tirage peut redonner le même rôle. Choisis à la main, ils ne bougent plus. Un nouveau tournoi à la suite suit la même règle.
  - **Entre deux tours, le choix du salon revient** sur l'écran de fin : « Pointeur », « Tireur » ou « Au hasard » (`pickRole`, `lib/game.mjs`). Un seul geste suffit, sans l'accord de l'équipier, qui prend l'autre rôle et le voit aussitôt. S'il avait déjà dit oui pour la suite, il doit le redire. Ce choix remplace le bouton « Changer de rôle » des autres parties.
  - Pendant une partie, l'[échange](#rôles) marche comme d'habitude. Avec « Au hasard », il ne vaut que jusqu'à la fin du tour.
- **Le tableau** : seize équipes, tirées au sort à l'ouverture du salon parmi les [cinquante joueurs](#les-cinquante-joueurs). **Le salon n'en montre rien, ni l'adversaire du premier tour** : il affiche les quatre tours et « Surprise au lancement ! » (#264). L'adversaire se découvre sur l'[affiche des joueurs](#présentation-des-joueurs), pour les deux coéquipiers. Le tableau se voit ensuite dans le menu de la partie (« Le tableau ») et sur l'écran de fin. Chaque équipe garde son numéro, de 1 à 16. Toucher une équipe montre ses deux joueurs, leurs étoiles et leur façon de jouer.
  - **L'adversaire suivant est toujours plus fort que le précédent.** Les autres rencontres se jouent en même temps que la nôtre : l'équipe la plus étoilée gagne, une chance sur deux à égalité. Dans l'autre moitié du tableau, une équipe ★★★★ tombe en quart dans 40 % des tournois environ (`upset`).
  - Quand on est éliminé, le tournoi se finit sans nous et l'écran montre les champions.
- **Personne ne joue à la place d'un équipier.** S'il ne répond plus depuis 25 s, la partie se met d'elle-même [en pause](#mettre-une-partie-en-ligne-en-pause), et ne repart que quand les deux ont touché « Reprendre ». Une boule jouée faute de temps part avec la précision de l'Apéro : laisser filer le temps ne fait pas gagner.
- **On ne joue pas tout d'une traite.** Le tournoi attend **30 jours** (`cupLife`) après le dernier coup, au milieu d'une mène comme entre deux tours. Quitter propose d'abord « Continuer plus tard ». Une carte à l'accueil, « Demi-finale du tournoi », le rend sur le même appareil et sur tous ceux du compte. « Prévenir Ludo » envoie une notification à l'équipier, s'il est dans les amis. Cinq tournois en cours au plus (`mostCups`).
- **Le tour suivant** commence quand les deux l'ont demandé, comme une [revanche](#fin-de-partie-et-revanche). « Plus tard » ramène à l'accueil sans rien perdre.
- **Abandonner** arrête le tournoi pour les deux, qui peuvent en recommencer un aussitôt. L'autre lit « Ludo a abandonné le tournoi. » Quitter en cours de partie avec un point marqué compte comme une défaite, comme ailleurs.
- **Cadeaux, pour les deux** : le rond « Finaliste » pour une finale jouée, gagnée ou perdue, et le « Maillot de champion » pour un titre ([cadeaux exclusifs](#cadeaux-exclusifs)). Chaque partie rapporte aussi l'expérience et les stats d'une partie en ligne.
- **Au loin, d'autres parties se jouent**, sauf en finale, que tout le monde regarde : une boule qui tombe, parfois un choc, toutes les 6 à 19 s ([son](MISE-EN-SCENE.md#les-parties-dà-côté)).

### Les cinquante joueurs

Tous inventés. Chacun a un rôle, une à quatre étoiles, une façon de jouer que l'on voit sur le terrain, un visage et ses couleurs. Les six [ordis](#ordis) de toujours en font partie, avec le même visage ; hors du tournoi, leur niveau reste celui choisi avant la partie.

**Chacun a son style de tir et son style de pointage** (Julian, 31 décembre 2026, #356), pris parmi ceux de [« Mon joueur »](#mon-joueur) : les onze styles de tir et les huit de pointage, classiques compris. Ce sont toujours les mêmes pour un joueur donné, et aucun des cinquante n'a la même paire qu'un autre (`throws`, `lib/cup-looks.mjs`). Féfé finit la main au ciel et pointe le poing serré, Zézette tire raide et pointe au ras du sol. Douze pointent debout, avec la grue ou le métronome ; la caméra les cadre alors comme un tireur. Le cochonnet garde le petit balancier de tous.

**Chacun a sa tenue** (#323), prise dans toute la garde-robe et toujours la même : haut, bas, chaussures, chaussettes, et un chapeau qui va avec (`closet`, `lib/tenues.mjs`). La Comtesse est en Shiltonton, Titin en OBTUS, La Foudre en Eldérape, Dylan du Camping en claquettes-chaussettes, le Curé en kilt. Chaque coupe de haut est portée par au moins un joueur. Deux joueurs qui ont le même haut ont le même corps, donc ne se rencontrent jamais. Les onze joueurs à quatre étoiles ont leur nom et leur numéro dans le dos : Fanny 13, Nine 9, Le Curé 3, La Fourmi 1, Odette 64, Monsieur Paul 7, Féfé 10, La Foudre 18, Rosalie 22, L'Huissier 99, Capitaine Roger 11.

Les profils de `lib/cup-looks.mjs` distinguent aussi les silhouettes. Neuf adversaires jouent de la main gauche, au tir comme au point. Chez ceux qui gardent un geste classique, le rythme déplace le sommet du balancier sans modifier la durée du tour. La taille et la posture influencent uniquement la présentation. Le calcul des coups, les étoiles et les préférences restent ceux de `lib/joueurs.mjs`.

| | Pointeurs |
| --- | --- |
| ★ | **Mamie Simone** (roule tout doucement, cochonnet tout près) ; **Papi Gaston** (roule, et s’endort en fin de partie) ; **Ginette** (pointe droit devant, même quand c’est bouché) ; **Bébert** (tremble dès que le score monte) ; **Nénette** (change d’idée à chaque boule) ; **Titin** (pointe fort au début, puis plus rien) |
| ★★ | **Zézette** (fait tout rouler) ; **Suzette** (roule au début, porte quand ça se corse) ; **Riton** (commence mal, finit très fort) ; **Raymonde** (démarre comme une fusée, puis se fatigue) ; **Josiane** (porte de près, roule de loin) ; **Fernand** (une boule superbe, une boule perdue) ; **La Tortue** (cochonnet à 6 m, tout au ras du sol) ; **Marinette** (pointe et refuse tous les risques) |
| ★★★ | **Le Facteur** (roule de loin, il aime les longues distances) ; **Marius** (pointe toujours pareil, presque jamais une erreur) ; **Le Notaire** (tout est calculé, aucun risque) ; **La Cigogne** (porte presque tout, très haut) ; **Balthazar** (le coup que personne n’attend) ; **Loulou** (porte quand il mène, roule quand il est mené) |
| ★★★★ | **Le Curé** (plus c’est serré, plus il est calme) ; **Fanny** (porte une boule sur deux) ; **La Fourmi** (régulière, toujours à la même distance) ; **Odette** (cochonnet au plus loin, elle y est chez elle) ; **Monsieur Paul** (sait tout faire et choisit bien) |

| | Tireurs |
| --- | --- |
| ★ | **Tonton Jo** (la raspaille plutôt que le fer) ; **Toine** (tire souvent, touche parfois) ; **Tatie Colette** (préfère pointer, tire en dernier recours) ; **Le Minot** (fonceur, il apprend) ; **Nanar** (à la raspe, et de bonne humeur) ; **Dylan du Camping** (tire de loin, pour la photo) |
| ★★ | **Gégé la Gâchette** (tire avant de réfléchir) ; **Lulu la Frappe** (tire fort, rate en fin de partie) ; **Momo** (attend la dernière boule pour tirer) ; **Le Cow-boy** (un tir superbe, un tir au bar) ; **Coco** (chauffe doucement, brûlant à la fin) ; **Le Plombier** (porte au point, tire de temps en temps) |
| ★★★ | **Jo le Bar** (tire sur tout ce qui approche) ; **Mireille** (choisit bien ses tirs) ; **Le Boucher** (raspaille puissante, sans finesse) ; **Paulette** (tir militaire, aucune fantaisie) ; **La Comtesse** (ne tire que si c’est beau à voir) ; **Marcello** (fer, raspaille ou portée, au feeling) ; **Yvonne** (redoutable au début, moins après) |
| ★★★★ | **Nine** (tir au fer propre et sec) ; **Féfé** (le champion de tir de la campagne) ; **La Foudre** (carreaux ou catastrophes) ; **Rosalie** (meilleure quand la partie se joue) ; **L’Huissier** (ne laisse jamais le point tranquille) ; **Capitaine Roger** (cochonnet au loin, puis il nettoie) |

- **Tous jouent au moins autour du National, dès le huitième** (Julian, 29 décembre 2026, #192). Les étoiles donnent la précision, sur une échelle où l'Apéro vaut 0, le Club 1, le National 2 et le maître 3 : ★ 2,15, ★★ 2,3, ★★★ 2,4 et ★★★★ 2,55 (`precision`). Le **maître** n'existe qu'au tournoi (`master` dans `lib/joueurs.mjs`) : au plus 4,5 % d'écart sur chaque jauge au point et 6 % au tir, contre 7 et 11 % au National, et 6 cm (pointeur) ou 7,5 cm (tireur) d'erreur de visée. Avec leur `plus`, quelques joueurs au lancer coûteux dépassent un peu le maître (Fanny : environ 3 % sur chaque jauge). Personne n'est parfait. Les niveaux Apéro, Club et National des autres parties ne changent pas.
- **Une façon de jouer coûte des points** : porter toutes ses boules ou tirer sur tout est un mauvais calcul. 36 joueurs ont donc de la précision en plus ou en moins (`plus`, de −0,35 à +0,9 sur la même échelle), réglée par simulation, pour rester proches de leurs étoiles.
- **Ce qui les distingue** (`way`) : le lancer préféré au point (`taste`), la part de tirs joués courts, à la [raspaille](#raspaille) (`rasp`), l'envie de tirer sur toute boule adverse près du but (`keen`), ou de se retenir (`dares`), les erreurs de choix (`misread`), la distance voulue du cochonnet (`long`), la forme au début et à la fin de la partie (`early`, `late`), et les fantasques, une boule superbe ou une boule perdue (`streaky`). Toujours des lancers permis, avec les mêmes règles et la même physique que tout le monde.
- **Difficulté mesurée** avec une équipe simulée très forte, calée sur les vrais scores de Julian avant le réglage (7-0, 7-0, puis 12-1 en demi-finale) : au plus 10 % d'écart sur chaque jauge au point, 5,5 % au tir, 6 cm d'erreur de visée. 200 parties par case après le réglage (à 7 points près), 24 avant. Le titre est le produit des quatre tours. À confirmer en jouant.

| Équipe très forte | Huitième | Quart | Demie | Finale | Titre |
| --- | --- | --- | --- | --- | --- |
| Avant le 29 décembre 2026 | 100 % | 100 % | 100 % | 100 % | presque toujours |
| Maintenant | 83 % | 68 % | 56 % | 39 % | 12 %, 1 fois sur 8 |

Une équipe un cran moins précise (14 % au point, 7 % au tir, 8 cm), qui gagnait presque tout avant, est à 30 %, 27 %, 16 % et 6 % : le tournoi est fait pour de bons joueurs.

L'équipe très forte gagne 75 % de ses doublettes en 13 contre deux ordis National : la finale est nettement plus dure.

## Mode enfant

Demandé par Julian le 25 décembre 2026 : un enfant s'amuse, et a une vraie chance de battre un parent. Depuis le 28 décembre 2026, à sa demande, le mode est un peu plus dur et prépare au jeu des adultes : l'enfant peut savoir lire, il choisit son lancer, il vise et il a les deux jauges. Le 29 décembre 2026, toujours à sa demande, les deux jauges sont encore un peu plus dures, et l'ordi tire et joue plus juste. Le reste du jeu ne change pas. Règles dans `lib/kid.mjs`, réglages dans `tuning.kid` (`lib/physics.mjs`), écrans dans `app/Kid.jsx`.

- **Entrée** : l'interrupteur « Enfant » de l'[accueil](#accueil), avec le visage de la boule à casquette. Un appui l'allume. L'appareil reste dans ce mode, même après un rechargement, jusqu'à ce qu'un parent **maintienne l'interrupteur 2 s**. Un appui court ne l'éteint pas et le rappelle au parent.
- **Solo ou Multi**, avec les visages de ceux qui jouent : Solo, en grand, pour l'enfant contre l'ordi, avec l'enfant seul dessiné ; Multi, plus petit (Julian, 26 décembre 2026), pour l'enfant avec un parent, sur un écran ou [sur deux](#sur-deux-appareils). Le profil, l'aide, les amis et les parties en ligne disparaissent de l'accueil.
- **Préparation**, sur un seul écran, en images : en Multi, un ou deux écrans, puis un terrain, et le gros bouton jaune « Jouer ». Un choix est déjà fait. Trois terrains, les plus réguliers d'abord : La Ciotat, le parc du Candou, le Vieux-Port de jour. Pas de terrain vague.
- **« Au hasard » est présélectionné** (Julian, 29 décembre 2026), avec deux dés, à chaque passage par la préparation. Le jeu tire un de ces trois terrains, avec les mêmes chances, et la roulette ne montre qu'eux. **Chaque nouvelle partie en tire un autre que celui qu'on vient de jouer**, avec la roulette : on voit que la partie d'avant est finie. Un terrain choisi à la main reste. Sur deux appareils, c'est le serveur qui tire (`drawKidMap`, `lib/kid.mjs`).
- **La partie** : un tête-à-tête en **5 points**, 3 boules chacun, avec les boules de plage à la couleur de chacun. L'enfant ouvre toujours la partie. Le rond ne se choisit pas : il part de sa place habituelle, puis suit la [règle normale](#place-du-rond). Le point, les tours et le compte des points sont ceux de la pétanque. Pas de chrono.

### L'enfant dans le rond

Demandé par Julian le 31 décembre 2026 : « Modéliser un enfant aussi pour le mode enfant », et « un adulte ne pourra pas le choisir comme perso » (#330).

- **Un vrai corps d'enfant**, d'une dizaine d'années et de 1,32 m, jamais un adulte rapetissé. Il vise, pointe et tire avec les gestes de tout le monde, au polo de son équipe. Fabrication : [art/lanceur](../art/lanceur/README.md).
- **Quatre têtes**, tirées au sort à chaque partie, la même jusqu'à la fin et chez tous les joueurs (`kids`, `lib/people.mjs`) : cheveux bruns en épis, queue de cheval châtain, boucles noires et peau brune, casquette crème et cheveux blonds.
- **Réservé à la place de l'enfant** (`kid` dans `g.players`), en mode enfant et [dans une partie normale](#un-enfant-dans-une-partie-normale). Il n'est ni dans [« Mon joueur »](#un-perso-pour-chacun), ni dans les tirages au hasard, ni chez les ordis, et le serveur ne l'accepte pas comme perso.
- **Ni barbe, ni sponsor d'alcool.** Le parent garde son perso, et l'ordi du mode enfant a sa tête à lui. Comme ailleurs, [ceux qui attendent](#les-joueurs-au-bord-du-terrain) sont là.
- **La caméra remonte le rond au-dessus de ses gros boutons**, plus hauts que ceux des adultes (`childFoot`, `lib/cameras.mjs`) : on le voit en entier avant son lancer. Au tour du parent, la vue est celle des adultes. Téléphone couché, il manque la place : le rond reste derrière les boutons.
- La scène des gagnants ne se joue pas pour lui : il a [sa fête](#fin-de-la-partie).

### Une boule de l'enfant

- **Le bon bouton est gros, en couleur, et c'est le seul qui bouge.** Son dessin montre ce qui va se passer, avec un mot : « Vise » tant que rien n'est visé (il est pâle et ne répond pas), « Lancer », puis « Stop ! » en vert avec une main pour arrêter l'aiguille, et « Poser » pour le cochonnet. Tout reste immobile si l'appareil réduit les animations, et la cible ne bouge pas pendant une jauge.
- **Le cochonnet se pose, il ne se lance pas** : il est proposé à 7 m du centre du rond. L'enfant peut toucher ou glisser pour le déplacer dans la zone valable, puis appuie. Il n'est jamais raté.
- **Pointer ou tirer, c'est l'enfant qui choisit.** Deux boutons au-dessus de la jauge, « Pointer » et « Tirer », avec leur dessin, dès qu'une boule adverse est au sol. On part toujours sur « Pointer ». Changer de lancer efface la visée. Sans boule adverse, les deux boutons ne sont pas là, et le gros bouton dit « Pointer ». Le jeu ne dit jamais lequel choisir.
- **Le cercle montre où la boule s'arrête** quand on pointe, à peu près, et non où elle tombe comme pour les autres (demandé par Julian le 25 décembre 2026). C'est une exception voulue : ailleurs, le jeu ne dessine jamais l'arrivée. Au milieu des deux jauges, une boule sur deux finit à moins de 9 cm du centre du cercle à La Ciotat et au Candou, 15 cm au Vieux-Port, pour un cercle à 8 m. Le viseur est un petit anneau jaune, de 13 points de rayon à l'écran, vide au milieu.
- **La visée est semi-automatique** (Julian, 28 décembre 2026) : rien n'est visé au départ, l'enfant fait le geste et le jeu le finit (`kidPick`). Il touche un endroit, ou il glisse : le premier geste pose le cercle sous le doigt, les suivants le déplacent de là où il est, aussi loin que le doigt.
  - **Au point**, un cercle posé près du cochonnet se cale dessus. Ailleurs, il reste où il est. Il ne vient jamais plus près que la moitié du chemin vers le cochonnet (`least`), et un appui plus bas ne compte pas : c'est une main posée en bas de l'écran.
  - **Au tir**, un appui ou un cercle lâché près d'une boule adverse se cale sur elle, et l'anneau l'entoure. Loin de toute boule adverse, un appui ne fait rien et le cercle lâché disparaît.
  - « Près » veut dire 25 points de large et 10 de haut autour du doigt ou du cercle. Un second doigt ne prend jamais la place du premier. Au clavier, les flèches déplacent le cercle, ou passent d'une boule adverse à l'autre au tir ; 1 à 3 choisissent « Pointer », 4 et 5 « Tirer ».
- **Une petite flèche jaune montre quoi viser** tant que rien ne l'est (Julian, 28 décembre 2026) : le cochonnet au point, et au tir la boule adverse la mieux placée, donc celle à tirer. L'enfant peut en viser une autre. Les adultes n'ont pas cette aide.
- **La zone où l'on marque le point** (Julian, 28 décembre 2026) : au point, le [cercle crème](#voir-qui-a-le-point) centré sur le cochonnet, jusqu'au bord de la meilleure boule adverse, est dessiné sur le terrain et dans la loupe. À la différence des adultes, il ne s'efface pas : il reste pendant les jauges et pendant que la boule de l'enfant roule, et suit le cochonnet ou la boule adverse s'ils bougent. Les écarts en centimètres n'y sont pas. Pas de zone au tir, ni sans boule adverse au sol.
- **Deux jauges, comme les adultes** (Julian, 28 décembre 2026 : « ça entraîne pour le mode adulte ») : « 1 - Direction », puis « 2 - Longueur ». L'aiguille met **1,5 s** à traverser au point et **1,3 s** au tir (`sweep`), contre 1,25 s en « Pointer » et 0,9 s au fer pour les autres. Le meilleur endroit est toujours au milieu, et le vert se voit dès que l'enfant a visé. Pas d'« Annuler ».
- Le jeu calcule lui-même la [donnée](#la-donnée-et-la-roulade), pour que la boule s'arrête dans le cercle, ou 8 cm avant le cochonnet quand il est visé (`short`), en comptant la vitesse et la pente du terrain, jamais ses cailloux ni ses ondulations. L'enfant pointe toujours en « Pointer » et tire toujours au fer.
- Le bout de la jauge de longueur vaut **80 %** de l'effet habituel au point et **50 %** au tir (`ease`), celui de la direction **29 %** dans les deux cas (`straight`), avec les boules et la main du Milieu. Le sol et la physique sont les mêmes pour tous.
- Le vert de la longueur vaut ±3,2 % de vitesse au point (`green`), et la marge réelle au tir. Celui de la direction est la marge des adultes, agrandie par `straight`. Aucun ne dépasse 45 % de la jauge de chaque côté du milieu (`widest`) :

| But à | 6,3 m | 8 m | 10 m |
| --- | --- | --- | --- |
| Direction au point, part de la jauge | 38 % | 19 % | 10 % |
| Longueur au point | 16 % | 11 % | 7 % |
| Direction au tir | 24 % | 21 % | 11 % |
| Longueur au tir | 13 % | 12 % | 7 % |

- **Les doigts d'enfant** : une jauge partie depuis moins de 0,35 s ne s'arrête pas, et lâcher le bouton ne compte qu'après 0,7 s (0,235 s pour les autres).
- Après le lancer, les deux jauges restent avec leur aiguille arrêtée, et une étoile saute si les deux sont dans le vert.

### Qui a le point, et combien

Demandé par Julian le 29 décembre 2026 : un enfant ne voyait pas facilement qui a le point, ni combien de points sont au sol.

- **Au sol**, l'étiquette « Le point » est plus grande (34 points de haut contre 22) et porte **le visage de celui qui a le point**, puis « **+n** », les points qu'il marquerait si la mène s'arrêtait là. Pendant qu'une boule roule, elle change de boule en direct, sans le « +n », qui attend l'arrêt.
- **Dans le score**, une grosse étoile jaune avec le même « +n » est à côté de la ligne de celui qui a le point. Elle saute quand le point change de camp ou que le nombre change. C'est le « +n » des adultes, en plus gros, et il attend lui aussi l'arrêt des boules.
- Les deux restent affichées, quel que soit celui qui joue : elles ne s'effacent pas au bout de 3 s. Avec un parent sur le même écran, il les voit donc aussi. Pour un [enfant dans une partie normale](#un-enfant-dans-une-partie-normale), seul son écran les a.

### Fin de la partie

Demandé par Julian le 29 décembre 2026 : « bien célébrer la victoire », car la fin d'une partie ressemblait à celle d'une mène (`KidParty`, `app/Kid.jsx`).

- 0,7 s après l'arrêt de la dernière boule et le score final, **une fête remplit tout l'écran** : le gagnant saute en grand avec la coupe, le perdant est plus petit à côté, puis viennent le score et « La partie est finie ». Contre l'ordi : « Bravo, tu as gagné ! ». Sinon : « L'enfant gagne ! » ou « Le parent gagne ! ».
- Des confettis tombent et une fanfare suit l'air de victoire, avec les applaudissements habituels du terrain.
- **Si l'ordi gagne**, l'écran est bleu, sans confettis ni fanfare : « L'ordi a gagné », « Bien joué quand même ! ».
- **« Rejouer » et la maison n'arrivent qu'après 3,5 s** (`partyTime`) : un enfant qui tape encore sur l'écran ne lance pas la partie suivante sans le vouloir. Rien ne part tout seul.
- Un enfant dans une partie normale a la même fête sur son écran, avec confettis seulement si son équipe gagne.

### L'adversaire

- **L'ordi** a son propre niveau, entre Apéro et Club (`tuning.kid.bot`, Julian, 29 décembre 2026 : « il doit tirer et jouer assez juste »). [Ses choix](#ordis) sont ceux des autres ordis.
  - **Au point** : 11 % d'écart au plus sur chaque jauge, 16 cm sur le point visé. Il corrige 80 % de la vitesse et de la pente du terrain, et ne roule jamais.
  - **Au tir** : 11 % d'écart au plus, la main d'un National. Il ose 85 % des tirs qui valent le coup (`shoot`), toujours au fer, jamais court. Il touche un peu plus d'un tir sur deux.
  - Il se trompe de choix une fois sur dix (`misread`).
- **Avec un parent**, sur le même appareil : c'est la seule partie à deux personnes sur un écran. On peut aussi jouer [sur deux appareils](#sur-deux-appareils). Le parent a les quatre lancers, les deux jauges, la visée à poser et le lancer du cochonnet habituels, sans aucune aide. **L'écart entre les deux vient seulement des commandes.** Il est fixe. S'il rate le cochonnet, l'enfant le pose.
- À chaque changement de joueur, un écran à sa couleur montre son visage. Il faut le toucher pour continuer : personne ne lance à la place de l'autre.

Parties gagnées par l'enfant, joueurs simulés, visée calée sur le cochonnet ou sur la boule, avant et après les réglages du 29 décembre 2026 (180 parties par case contre l'ordi, sur les trois terrains, et 60 contre un parent, au Vieux-Port, donc à 7 et 13 points près). L'erreur est l'écart type du geste sur chaque jauge. L'enfant tire quand la meilleure boule adverse a le point à moins de 30 cm du cochonnet. Au point, le parent juge la roulade à 12 % près. À confirmer avec de vrais enfants.

| Avant / maintenant | Enfant à l'aise, 100 ms | Enfant moyen, 150 ms | Enfant qui débute, 250 ms |
| --- | --- | --- | --- |
| **Contre l'ordi** | 88 / 66 % | 61 / 28 % | 13 / 2 % |
| **Parent qui joue bien**, 35 ms | non mesuré / 68 % | non mesuré / 32 % | non mesuré / 2 % |
| **Parent moyen**, 45 ms | 92 / 82 % | 58 / 47 % | 7 / 5 % |
| **Parent qui débute**, 60 ms | non mesuré / 97 % | non mesuré / 68 % | non mesuré / 18 % |

Dans les mêmes parties contre l'ordi :

| Avant / maintenant | Enfant à l'aise, 100 ms | Enfant moyen, 150 ms | Ordi, face à l'enfant moyen |
| --- | --- | --- | --- |
| Boules arrêtées dans le vert des deux jauges | 67 / 53 % | 40 / 29 % | |
| La moitié des boules pointées finit à moins de | 20 / 21 cm | 27 / 32 cm | 30 / 25 cm |
| Tirs qui touchent | 73 / 62 % | 55 / 42 % | aucun tir / 54 % |
| Part des boules tirées | 28 / 36 % | 36 / 43 % | 0 / 24 % |

### Sur deux appareils

Demandé par Julian le 26 décembre 2026 : l'enfant joue sur un téléphone, le parent sur un ordinateur, seulement sur le même wifi. Règles du réseau dans `lib/home.mjs`, contrôle dans `lib/service.mjs`.

- **Commencer** : les deux appareils allument « Enfant », puis ouvrent « Multi » et « Deux écrans ». Sur le premier, on touche qui joue là, l'enfant ou le parent, un terrain, puis « Jouer ». Un dessin s'affiche. **Sur l'autre, on touche le même dessin parmi neuf**, et la partie part aussitôt. L'autre appareil prend la place qui reste. Rien à lire ni à taper pour l'enfant : quand un appareil attend, « Multi » bouge sur l'autre et mène droit aux dessins.
- **Le même réseau est obligatoire, et c'est le serveur qui vérifie.** Il compare l'adresse internet des deux appareils : toute l'adresse en IPv4, la première moitié (/64) en IPv6. Un appareil d'un autre réseau ne voit pas la partie, et il est refusé même avec le code et le bon dessin. Si l'adresse est inconnue, personne ne joue à deux appareils.
- **Ce que ce contrôle ne garantit pas** : le serveur voit une adresse, pas le nom du wifi. Des inconnus sur un même wifi public, ou derrière la même adresse d'un opérateur, ont la même. D'où le dessin : à chaque erreur il change, et à la troisième (`mostMisses`) la partie se ferme.
- **À l'inverse**, un téléphone en données mobiles, un VPN, ou un appareil en IPv4 et l'autre en IPv6 empêchent de se trouver, même à la maison. L'écran d'attente dit aux parents quoi vérifier.
- Le réseau n'est contrôlé qu'à l'arrivée du deuxième joueur. Ensuite, plus personne ne peut entrer, et un appareil qui perd le wifi garde sa place.
- **La partie est la même que sur un seul écran** : l'enfant a son aide, le parent aucune. L'écran « à qui de jouer » disparaît.
- **Pas de limite de temps, et l'ordi ne joue jamais à la place d'un joueur déconnecté** : la partie l'attend. Son visage devient gris au bout de 25 s. L'appareil retrouve sa partie après un rechargement ou une fermeture.
- **Quitter avec la maison** pendant la partie laisse la place à l'ordi du mode enfant. À la fin, on rejoue si les deux touchent la flèche. Si l'un part, l'autre n'a plus que le bouton de l'accueil.
- **Personne ne parle à l'enfant** : ni chat, ni réaction, ni repère, bloqués par le serveur. Ni pseudo, ni niveau, ni stats ne sont envoyés : les joueurs s'appellent « L'enfant » et « Le parent ».

### Un enfant dans une partie normale

Demandé par Julian le 26 décembre 2026 : dans une partie [en ligne](#hors-ligne-et-en-ligne) normale, un adulte dit que celui qui joue sur cet appareil est un enfant. **Lui seul a l'aide et les écrans du mode enfant.** Les autres gardent le jeu normal : terrain, format, score et règles ne changent pas. Joueur marqué `kid` dans `g.players` ; `g.kid` reste réservé aux parties entières du mode enfant.

- **Où le dire** : « Moi » ou « Un enfant », en haut de « Rejoindre un salon », pour un code, un lien ou la liste. Déjà entré, un joueur touche « C'est un enfant qui joue ici » dans le salon, avant le lancement. Pas le capitaine, qui doit lancer la partie. On n'en revient qu'en quittant le salon. L'interrupteur « Enfant » de l'accueil doit être éteint : allumé, il ferme les parties normales et les invitations.
- **Pas de limite au même wifi**, à la différence de [« Deux écrans »](#sur-deux-appareils) (Julian, 26 décembre 2026 : « Non, juste le chat et l'audio à la limite »). Les autres joueurs peuvent donc être des inconnus.
- **Le chat est coupé pour lui, dans les deux sens**, par le serveur : ni message, ni réaction, ni repère. Les autres continuent à se parler. Il ne voit aucun pseudo, seulement des visages.
- **Le commentateur se tait sur son appareil**, et la scène de la Fanny ne s'y joue pas. Les bruits de boules et le public restent. Chez les autres, Dédé parle, mais ne lui reproche jamais un [mauvais choix](#commentateur).
- **Les autres voient « L'enfant »**, sans pseudo, niveau, stats ni choix de boules : ceux de l'adulte à qui est l'appareil ne sont pas envoyés.
- **Dans le rond, tout le monde voit un enfant**, [le sien](#lenfant-dans-le-rond), jamais le perso de l'adulte à qui est l'appareil.
- **Ses lancers** sont ceux du mode enfant. En équipe, il a le rôle qui reste, avec l'effet et le vert de ce rôle. Quand c'est à lui, il pointe ou tire comme il veut, même si un coéquipier devrait passer avant. S'il ouvre la partie, il ne choisit pas la place du rond.
- **Le temps** : 60 s par boule au lieu de 30, arrêtées elles aussi [pendant qu'il vise](#temps-pour-jouer). À zéro ou en cas d'absence, l'ordi joue comme pour les autres. Les 10 dernières secondes s'affichent sur le visage de son équipe.
- **Une partie avec un enfant ne compte dans les stats de personne** (`helped`), ni dans les bilans entre joueurs, même s'il part en route, et la quitter n'est pas une défaite. Les autres gagnent leur expérience, l'enfant aucune.
- Si le capitaine part avant le lancement, un adulte prend sa place. Un enfant resté seul dans un salon n'est plus montré dans la liste publique.
- L'équilibre n'a été mesuré qu'en tête-à-tête, sur les trois terrains du mode enfant.

### Ce qui n'y est pas

- **En haut de l'écran**, le tableau du jeu avec une ligne par joueur : son visage, une étoile par point, ses boules à jouer et son score. Une étoile à côté dit [qui a le point et combien](#qui-a-le-point-et-combien). L'enfant est une boule bleue à casquette, le parent une boule orange à lunettes et moustache, l'ordi une boule en acier avec une antenne. Deux boutons : le son et la maison, qui ramène à l'accueil enfant.
- Ni stats, ni mètre, ni astuces, ni menu, ni nom des beaux coups, ni résumé à partager. Les parties ne donnent pas d'expérience et ne comptent pas dans les stats.
- **Aucun jeu en ligne avec d'autres**, sauf [un parent sur le même réseau](#sur-deux-appareils) : ni salon, ni liste des parties, ni code, ni amis, ni invitation, ni chat, ni compte Google, ni achat. Un lien d'invitation ouvre l'accueil enfant. Une notification déjà autorisée sur l'appareil peut encore s'afficher, mais la toucher ne mène à aucune partie.
- **Ni Dédé, ni scène de la Fanny** : il se moque et parle de pastis, et les gagnants de la scène ont un verre. Le public et les bruits restent.

## Commentateur

Sur tous les terrains, **Dédé la Mesure**, un vieux râleur à la voix rocailleuse, commente pendant que la boule roule, puis conclut quand tout s'arrête. Il chambre, il félicite, il annonce la marque, il sort ses statistiques et il se souvient des parties d'avant. Il lâche parfois un indice sur le jeu. Sa voix est synthétique.

- **En direct.** Le résultat du lancer est connu dès le départ de la boule, donc chaque phrase tombe à l'instant de ce qu'elle commente (`lib/commentary-live.mjs`), en local comme en ligne :

  | Ce que Dédé commente | Instant où il parle |
  | --- | --- |
  | Carreau, palet, frappe, chien, casquette, raspaille qui touche | 0,35 s après le choc |
  | Tir qui reprend le point, le laisse en face ou le prend par chance | Quand le point ne bouge plus, après la phrase du choc |
  | Contre, carambolage | 0,35 s après le deuxième choc. S'il vient plus de 0,2 s après le premier, une phrase de frappe part 0,35 s après le premier |
  | Tir à côté | Quand la boule passe au plus près de la cible |
  | Bouchon déplacé | Quand il est touché. Sur un tir, 0,35 s après |
  | Boule ou bouchon dehors | À la sortie |
  | Point repris ou ajouté, boule longue, gagne ou défense en pointant | Quand le point ne bouge plus et qu'il reste moins de 25 cm à rouler |
  | Bec, gagne ou défense sur un tir | Quand le point ne bouge plus, au plus tôt 0,35 s après le choc |
  | Belle boule, entame, boule courte, point manqué, point serré, biberon, nari, bouchon mal lancé, accueil | À l'arrêt de la boule |
  | Résultat de la mène ou de la partie, marque, points d'un tir de précision | Avec le score affiché, 0,75 s après l'arrêt de toutes les boules |

  - **Le choc d'un tir sonne seul pendant 0,35 s** (`ring`, `lib/commentary-live.mjs`), puis Dédé réagit (Julian, 28 décembre 2026 : sa voix couvrait le bruit du carreau). Une phrase encore en cours s'arrête au choc, et l'annonce d'un tir finit avant.
  - **Sur un beau tir, le public passe parfois avant lui** : la phrase du choc part alors 0,9 s plus tard ([détail](#le-public)).
  - **Un tir réussi se dit à chaque fois, juste après le choc**, même si Dédé vient de parler, même sur la dernière boule de la mène et au tir de précision. La gagne, les points ou le résultat suivent à leur instant.
  - La voix et le choc partent sur la même horloge. Le jeu saute le silence au début des enregistrements, rattrape le temps de calcul du lancer et le retard du haut-parleur annoncé par le navigateur (0,3 s au plus), et charge les phrases possibles d'un tir pendant que le joueur vise.
  - **« Elle l'avait, et elle l'a plus ! »** : quand la boule jouée tient le point au moins 0,3 s en roulant, puis le rend à l'autre équipe.
  - Pendant la roulade, il encourage (« Allez, avance… »), il suit jusqu'au bout, une fois sur deux, une boule qui prend le point à moins de 15 cm (« Allez, allez, allez… oui ! »), il freine (« Freine ! ») une boule qui finira au moins 30 cm trop courte ou trop longue, ou il fait monter l'attente. Il annonce parfois un tir et, une fois sur deux, la dernière boule de la mène. Il laisse au moins deux lancers entre deux phrases de ce genre, et n'en dit pas s'il n'a pas le temps de finir avant la phrase suivante. Un tir touche environ 0,9 s après son départ : l'annonce d'un tir est donc rare.
- **Un seul geste commenté par lancer.** Le résultat de la mène ou de la partie prime sur le dernier geste, sauf un tir réussi, qui se dit d'abord, juste après le choc. Dédé peut enchaîner deux phrases : un prénom puis une réplique, ou une réplique puis la marque.
- **Les points de la mène se disent à chaque fois** (Julian, 27 décembre 2026), puis vient la marque : « Deux points ! Et on se retrouve à égalité. Quatre partout. » Si la phrase du résultat donne déjà leur nombre (« Trois points ! Là, ça commence à causer. »), il n'est pas répété. Il vient avant la phrase, sauf après « Allez, ça marque ! », une grosse mène ou un but nul, qui l'annoncent. Cela vaut aussi pour la dernière mène, la Fanny et le défi du jour (`countKey`, `lib/commentary.mjs`). Une mène à six points n'a pas encore son enregistrement : Dédé n'y donne que la marque. Une mène sans point n'a rien à compter.
- **Le récit du match** (Julian, 26 décembre 2026 : Dédé doit commenter une partie, pas enchaîner des phrases). `lib/commentary-story.mjs` cherche ce qui est vrai, `lib/commentary.mjs` choisit. Rien de tout cela au tir de précision, dans le défi du jour ni aux 100 défis.
  - **Cris.** Au moment du coup, une fois sur deux, un cri court remplace la phrase entière (« Joliiii ! », « Ouh, touché ! », « Eh non. »), sauf si Dédé a une vanne ou un prénom à placer. Le carreau et le palet gardent leurs phrases.
  - **Boules arrêtées, une seule phrase de plus**, 0,4 s après l'arrêt, et seulement si rien d'autre n'est prévu (résultat, mise en garde, statistique, indice). Dans l'ordre : le résultat d'un pari, un fil de la partie, ce que le coup change, un nouveau pari, la situation du prochain joueur. Chacune se dit une fois par partie, sauf le pari sur un raté.
  - **Ce que le coup change** : une fois sur trois après un cri ou un silence, une fois sur huit après une phrase entière. Le point a changé de main, la boule est devant ou derrière le bouchon, elle ferme le passage, elle oblige à tirer, le point reste en face, etc.
  - **La situation** : une fois sur six. Les boules qui restent dans chaque camp, les points par terre, la boule adverse à moins de 12 cm ou à plus de 50 cm. La longueur du jeu (moins de 6,90 m, plus de 9 m, 10 m) se dit seulement sur les deux premières boules de la mène.
  - **Paris** : une fois sur huit, jamais dans une fin serrée. Il annonce un tir si la boule d'en face est à moins de 20 cm d'un bouchon à moins de 9 m, un point si elle est à plus de 50 cm. Une fois sur quatre, il parie qu'un joueur qui vient de rater ratera encore. Après le lancer suivant, il fanfaronne ou il avoue son erreur.
  - **Fils de la partie**, ordis compris : deux boules touchées ou plus sans carreau ni palet et sans rien gagner au sol, et le carreau qui arrive enfin après trois boules touchées ; trois boules d'affilée à moins de 30 cm ; aucune boule ratée sur les six premières au moins, puis la première ratée ; tous ses tirs touchés, trois au moins, puis un raté. « Pas une ratée depuis le début » suppose que Dédé a vu toutes ses boules et qu'aucune ne prête à discussion (`isClean`, `lib/commentary.mjs`) : une boule pointée à 50 cm au plus du but si son équipe a le point, à 30 cm sinon ; un tir qui chasse une boule d'en face ou prend le point, sans aggraver la mène. Après la marque, un écart d'au moins 4 points qui a fondu de moitié, qui tombe à 1 ou qui s'inverse, ou une égalité après 5 points de retard.
  - **Tir au bouchon.** Dédé reconnaît un tir au fer dont la cible est à moins de 12 cm du bouchon, sans boule adverse à moins de 20 cm de la cible, et dont la boule n'a pas touché une autre boule en premier. Dans le doute, il commente un tir ordinaire : tirer une boule proche du bouchon, ce n'est pas viser le bouchon, même s'il part (Julian, 28 décembre 2026). Il a ses phrases juste après le choc ou au raté : bouchon dehors, à peine touché, déplacé, raté. Elles remplacent la réplique ordinaire, moquerie de raspaille comprise, et le résultat de la mène suit. « Le bouchon qui va se coller à ses boules » suppose qu'il s'arrête à 20 cm au plus d'une boule de l'équipe déjà au sol, et que ce tir lui donne le point. « La mène est sauvée » suppose que l'autre équipe avait le point et n'en marque pas.
  - **Présentation du terrain.** Quand le terrain apparaît, avant le premier bouchon de la partie, une phrase sur le lieu : le Vieux-Port de jour et de nuit, Carmaux, La Ciotat, le terrain vague, le Pastaga Masters.
  - **Temps morts.** Si personne n'a joué ni touché une jauge depuis 9 s, il raconte une histoire ou une règle de la pétanque. Six numéros de lancer au moins entre deux, jamais dans une fin serrée. Chaque appareil le déclenche de son côté. Les phrases sur une partie en treize ne se disent qu'en 13, réponses au public comprises.
  - **Stats de l'attente.** En ligne, au tour d'un adversaire, il commente la [stat affichée](#stats-pendant-lattente). Seuls ceux qui attendent l'entendent, et une phrase dite là ne revient pas après un lancer.
- **Marque.** Après chaque mène, il donne le score : « Sept à quatre ! » ou « Sept à quatre, pour les Fadas. », une fois sur deux. Tous les scores jusqu'à 13 existent dans les deux versions. Une équipe qui ne s'appelle ni Les Cigales ni Les Fadas n'a que la version sans nom. La marque n'est pas répétée quand la réplique la donne déjà (fanny, douze partout), ni annoncée à 0 partout.
- **Résultat.** Le nombre de points, l'égalité, le sixième point en partie courte, le douzième en partie longue, 12 partout et la victoire ont leurs phrases. Le carreau de la gagne doit retourner le point sur le dernier tir et donner la victoire à la mesure : « Carreau ! » part au choc, « Et c'est la gagne ! » avec le score. Seul un 13 à 0 déclenche la fanny. Un but nul est annoncé comme tel, avec ou sans points pour les boules restantes.
- **Pointage.** La première boule à moins de 18 cm du but peut donner le ton. Une reprise exige un changement de camp, un rajout exige un point supplémentaire pour l'équipe qui tenait déjà le point. Un écart inférieur à 2 cm ne se commente que si la nouvelle boule fait partie des meilleures boules de chaque camp. Une boule courte ou longue est jugée par rapport au rond et au bouchon. Une boule à plus de 1,50 m du bouchon et une boule sortie du terrain ont leurs moqueries.
- **Juger un tir.** Un tir se juge sur ce qu'il change dans la mène, pas seulement sur la boule qui reste (Julian, 26 décembre 2026 : « des fois on reste pas, mais on garde le point »). `lib/verdict.mjs` compare les points au sol avant et après. Vaut plein fer comme en tirant court, pas au tir de précision, qui note une cible.
  - **Juste après le choc, seulement ce qui se voit** : la frappe, le carreau, le palet, le contre. À qui est le point se dit boules posées : « Elle est frappée, et le point revient. », « Il l'a frappée, mais le point, il est toujours en face. »
  - **Le tir prend le point**, avec sa boule ou avec une autre placée en seconde : c'est un bon tir. Pas de « Ça touche, mais ça reste pas », de « Deux boules pour en enlever une », d'avis sur le bras ni de moquerie au prénom.
  - **Le tir n'a chassé aucune boule d'en face et prend quand même le point** (tir dans le vide, casquette, boule de son équipe chassée, bouchon déplacé) : Dédé parle de chance, à chaque fois. Ce tir ne compte pas comme une boule ratée.
  - **Le tir touche, mais le point reste en face** (Julian, 27 décembre 2026 : « bien tiré », à tort) : pas de compliment, même si la boule d'en face a bougé ou si elle compte un point de moins. Juste après le choc, « Ouh, touché ! », « Boum ! », « Pan ! Comme à la foire. ». Boules arrêtées, une réaction mitigée à chaque fois, tant que la mène continue et que Dédé n'a pas mieux à dire (une cause, une défense, un bouchon déplacé, un reproche) : « Ah, ça suffit pas pour le point. », « Dommage ! », « Hmm. Bon. », ou « Faut recommencer. » si la même équipe rejoue. Cela vaut aussi pour une boule touchée qui n'a bougé que de 5 à 20 cm. Le carreau et le palet n'y échappent plus, ni un tir qui finit sur un but nul sans points (`isEarned`, `lib/commentary.mjs`).
  - **Le tir aggrave la mène** (moins de points pour l'équipe, ou plus en face) : ni compliment ni prénom admiratif, même si une boule adverse est partie. Si le point reste en face, il le dit à chaque fois.
  - Après un contre, un carambolage, un bouchon déplacé ou une raspaille qui prend le point, ou un palet ou un carreau dont l'équipe a le point grâce à une autre boule, il dit à qui est le point une fois sur deux, si rien d'autre n'est prévu. Quand la gagne, la défense ou le résultat de la mène le disent déjà, il ne le répète pas.
  - Mesuré sur 160 parties simulées et 3 636 tirs : 875 prennent le point, dont 516 grâce à une boule en seconde.
- **Tir.** On distingue une frappe qui reprend le point d'une frappe qui le laisse en face, un contre, un palet, un carreau, un tir manqué et une boule de son équipe chassée. Deux boules chassées peuvent rester sur le terrain. Un déplacement du bouchon de 35 cm ou plus peut faire l'objet d'une remarque.
- **Enjeu.** La gagne est provisoire quand la marque cumulée avec les points au sol atteint le score cible. Une défense peut enlever cette possibilité à l'adversaire sans pour autant reprendre le point.
- **Bouchon manqué.** Trop court, trop long, trop au fond ou dehors : une moquerie pour chacun, une fois par partie.
- **Joueur.** Après un beau coup ou un raté, Dédé s'adresse à celui qui vient de jouer :
  - une vanne à son prénom, si `roasts` en contient (une fois sur deux, une fois sur quatre s'il y en a moins de cinq), chacune une seule fois par partie. « Bastien, le bouchon, c'est le petit truc rouge » ne se dit que si le cochonnet est rouge ;
  - **son prénom, puis une phrase** (Julian, 26 décembre 2026 : « Oh, Ludo ! » et « Aïe, Ludo… » sortaient beaucoup trop) : une fois sur deux l'une des 12 phrases communes à tous après un beau coup, ou des 12 après un raté (« Kévin… La boule, elle avait d'autres projets. »), sinon la réplique ordinaire du moment. Le prénom ne vient jamais à la fin : enregistré à part, il y traîne. Une fois sur deux, elles passent avant la vanne écrite pour lui ; sans vanne à son nom, une fois sur quatre. Chaque phrase commune une fois par partie, jamais dans une fin serrée ;
  - plus rarement, « Oh, Kévin ! » ou « Aïe, Kévin… » devant la réplique ordinaire : **une seule fois par partie, tous joueurs confondus** ;
  - Dédé connaît les prénoms de `callable` et Yohann. Un pseudo de plusieurs mots est reconnu à son premier mot, sans tenir compte des accents ni des majuscules. Jérémie, Rémy et Johann se disent comme Jérémy, Rémi et Johan ; Yohan, Yoan et Yoann comme Yohann (`spellings`). Un prénom inconnu ne change rien ;
  - une remarque sur le pointeur qui rate son tir ou le tireur qui pointe mal, une fois sur deux, hors tête-à-tête ;
  - une phrase au nom du Pastaga Gang, une fois sur neuf ;
  - une moquerie propre au joueur qui rate deux tirs de suite.
- **Partie.** Le premier bouchon déclenche un mot d'accueil. Une mène sur deux peut attirer une moquerie sur l'équipe encore à zéro quand l'autre a 7 points (4 en partie courte), ou sur trois mènes gagnées d'affilée. À la fin, il relève une défaite contre une équipe d'ordis et une victoire après cinq points de retard ou plus. L'accueil peut dépendre de la partie : tête-à-tête, équipe d'ordis en face en doublette ou en triplette, ou des joueurs dans les deux camps. Une victoire contre une équipe d'ordis a aussi ses phrases.
- **À un contre un.** Aucune phrase ne dit « ils » ni ne nomme une équipe : elles sont listées dans `several`, et la marque est donnée sans nom. Au tir de précision, dans le défi du jour et aux 100 défis, celles de `opponent` se taisent aussi, puisque personne ne joue en face.
- **Blagues et sérieux.** Les phrases sans blague sont listées dans `serious`. Dédé alterne : après une blague, une phrase sérieuse, et inversement, tant que la situation le permet.
- **Tension.** Quand une équipe a au moins 10 points et que l'écart est de 3 au plus (5 points et 2 d'écart en partie courte), les vannes s'arrêtent et les phrases sérieuses passent devant. Après la marque, il peut le dire : « Là, plus personne rigole. » Quand l'écart atteint 6 points, il plaisante plus souvent.
- **Mémoire et gags.** Dédé se souvient de la partie. Ces blagues se taisent dans une fin serrée :
  - il répond au coup d'avant : deux boules courtes, longues ou dehors d'affilée, trois reprises de suite, un tireur qui se rattrape ou qui retombe. Ces réponses peuvent suivre une intervention sans attendre un lancer ;
  - il répète exprès « À côté. » en quatre épisodes joués dans l'ordre, à partir du deuxième raté d'affilée d'un joueur (« À côté. Je l'ai déjà dit, non ? »). C'est la seule répétition voulue ;
  - à partir de 5 points d'écart (4 en partie courte), il s'ennuie et part prendre un pastis, un épisode par mène. Il revient si l'écart retombe à 2, ou s'étonne que la partie soit déjà finie .
- **Les chances de gagner** (Julian, 26 décembre 2026 : Dédé suit ce chiffre et en parle avec de la mémoire). À la fin d'une mène, après la marque, Dédé peut réagir au [même calcul que le sol du Pastaga Masters](#le-spectacle-du-pastaga-masters), sur tous les terrains. `pronosOf` (`lib/commentary-story.mjs`) cherche ce qui est vrai, pas avant 5 points en 13 ou 3 en 7, sauf à la victoire :
  - une équipe tombe à 5 % ou moins, après deux mènes au moins : il la donne perdue, une fois par partie. « Une chance sur cent » ne se dit que si le sol affiche 1 %. Tant qu'elle y reste, il peut rappeler ce qu'il a dit ;
  - une équipe passée à 15 % ou moins remonte à 35 % : il ravale son pronostic ;
  - le favori, à 70 % ou plus auparavant, passe sous 50 % ; une mène fait bouger le chiffre de 25 points ; en fin de partie, le chiffre est entre 45 et 55 % ;
  - à la victoire, il reconnaît son erreur si l'équipe gagnante était donnée perdue ou à 10 % ou moins. S'il avait raison, il s'en vante, une fois sur deux avant un gag ou une revanche, toujours s'il n'a rien d'autre à dire ;
  - **là où le chiffre est écrit**, il se moque de la « live win probability ». Au Pastaga Masters, sur le sol : une fois par partie, plus une phrase propre au 1 % et une au favori renversé. Ailleurs, seulement quand la [stat de l'attente](#stats-pendant-lattente) l'affiche.
  - Trois phrases au plus par partie, plus celle de la fin, avec une mène d'écart au moins, et jamais deux fois la même. Elles prennent la place des gags et des remarques sur l'écart. Dans une fin serrée, la blague générale se tait. Il ne dit jamais d'autre pourcentage, ni rien sur les boules au sol. Rien au tir de précision, au défi du jour et aux 100 défis.
- **Statistiques en direct.** Sur celui qui vient de jouer, avec au moins quatre numéros de lancer entre deux :
  - sa réussite au tir, de 2 à 7 tirs (« Deux sur trois au tir. »), parfois suivie d'un avis à partir de 3 tirs : en forme dès 75 %, en panne à 25 % ou moins. L'avis suit le dernier tir : jamais « en panne » après un tir touché ou qui prend le point, jamais « en forme » après un raté ou un tir touché qui laisse le point en face ;
  - à partir de 6 tirs, ses trois derniers comparés aux précédents : il s'améliore ou il baisse ;
  - au point, dès 4 boules, sa distance moyenne au bouchon si elle tombe à 2 cm ou 12 % près d'une des moyennes enregistrées (10 à 60 cm), et sa progression à partir de 6 boules, une fois par partie ;
  - le meilleur tireur ou le meilleur pointeur de la partie, ordis compris.
  - Les chiffres viennent de `deeds`, comme [les stats du profil](#mon-profil). Une boule jouée par l'ordi à la place d'un joueur ne compte pas, et rien n'est annoncé pour les ordis.
- **Boules et rond neufs.** Au premier lancer avec une [série gagnée par un niveau](#niveaux-et-collection-de-boules), une phrase sur cette série ou sur le niveau passé, une fois la boule arrêtée. Elle passe avant les statistiques, les indices et le récit. Un rond neuf a la sienne quand le cochonnet s'arrête, à la place du mot d'accueil.
- **Boules de plage.** Un joueur de niveau 1 se fait vanner sur ses boules de plage (Julian, 26 décembre 2026) : fête foraine, boules qui brillent parce qu'elles n'ont rien touché, et « Boules » écrit dessus s'il a la valisette « Jeu de boules ». **La [chaussette de foot](#sacoches)**, elle, fait parler Dédé à tout niveau. Une fois par joueur et par partie au plus, une chance sur deux à chaque lancer où Dédé n'a pas de statistique ni d'indice à dire. « Jamais touché personne » attend une première boule qui n'a rien touché, « jamais tiré » un joueur qui n'a pas encore tiré. Jamais à un enfant, à un ordi, ni dans une fin serrée.
- **Raspaille.** Dédé juge le tir joué (Julian, 29 décembre 2026) : un tir au fer est une raspaille si la boule tombe au sol **au moins 1 m avant la boule visée** (`limits.raspe`, `rolledTo` dans `lib/calls.mjs`). Le nombre de rebonds ne compte pas, car il change avec le sol. La boule visée est la boule adverse à moins de 30 cm du repère ; sinon la première boule touchée ; sinon, si elle ne touche rien, la boule adverse la plus proche de la ligne du tir, à 50 cm au plus et plus loin que le repère. Une boule touchée en vol, ou le bouchon seul sur la ligne, n’en fait pas une raspaille. Une raspaille qui ne touche rien est un « Trou ! ». Dédé ne dit jamais « elle a jamais quitté le sol » ni « raté au ras du sol » : la boule vole d’abord. Chaque raspaille se fait chambrer, touchée ou ratée, celle d'un joueur comme celle d'un ordi, même dans une fin serrée (Julian, 24 décembre 2026). « Avec le point » suppose que le tir le prend, « Ça compte », « ça marche » et « Efficace » que l'équipe y gagne au sol. Seule la fin de la partie passe avant. Le résultat de la mène suit la moquerie. Quinze phrases quand la boule touche, quinze quand elle rate, complétées par six moqueries des tirs dans le vide. Elles tournent : la moins récente sort d'abord, jamais la même deux fois de suite.
- **Pourquoi c'est raté.** Après un raté sans autre remarque plus importante, une fois sur deux, Dédé donne la cause (#319). `lib/cause.mjs` rejoue le même lancer en ne corrigeant qu'une chose, et la cause n'est dite que si cette seule correction sauvait la boule. Si plusieurs la sauvaient, ou aucune, il se tait : c'est le cas une fois sur deux environ.
  - Au point : la donnée mal choisie, la force, la ligne, une boule sur le passage, un caillou, la pente, un sol mou, rapide ou lent.
  - Au fer : devant la boule, par-dessus, ou à côté. Une boule à peine effleurée a sa phrase, sauf si le tir prend le point. La raspaille garde ses moqueries.
  - Deux ratés de suite pour la même cause, il relève que c'est la même erreur.
  - Un beau point peut aussi être expliqué : bien corrigé après une boule courte, passé au-dessus d'une boule qui bouchait le chemin, sinon une fois sur six.
- **Mauvais choix.** Quand un joueur se trompe franchement, Dédé le lui dit une fois la boule arrêtée, jamais avant (Julian, 24 décembre 2026). Chaque cas a ses phrases, et la chance aussi. Il juge la situation que le joueur a trouvée, pas le résultat : si ça passe quand même, il parle de chance. Dans le doute, il se tait (`lib/choice.mjs`). L'autre équipe doit tenir le point, et un seul de ces trois cas compte :
  - **Pointer au lieu de tirer** : la boule adverse est à moins de 10 cm du bouchon et à moins de 9 m du rond, celle du joueur, à moins de 35 cm, prendrait le point si elle partait, et l'adversaire n'a pas plus de boules à jouer. Jamais pour un pointeur, ni quand c'est au tireur de l'équipe de tirer.
  - **Tirer pour rien** : une seule boule adverse compte, à 70 cm du bouchon ou plus. Une raspaille garde sa propre moquerie.
  - **Rouler au lieu de plomber** : une boule bouche le passage, la boule jouée en « Pointer » ou en « Rouler » a buté sans prendre le point, le bouchon est à moins de 9 m, aucune boule roulée et bien dosée ne prend le point, et au moins 70 % des portées bien dosées le prennent.
  - Mesuré en rejouant 78 de ces situations 70 fois par option, avec une main de joueur : l'autre choix rapportait en moyenne 1 point de mène de plus au lieu de pointer et 0,7 au lieu de tirer. Rouler au lieu de plomber se présente rarement : 11 fois en 241 parties d'un joueur qui roule toujours. Dans ces situations, la portée reprenait le point 37 fois sur 100, « Pointer » 31.
  - Chaque phrase sort une fois par partie, jamais pour un ordi ni pour une boule jouée à la place d'un joueur, et pas après deux interventions de suite. Les deux premiers cas se taisent dans une fin serrée. En moyenne, une remarque toutes les deux parties en 7, une par partie en 13.
- **Deux boules ratées de suite.** Quand une équipe rate deux boules d'affilée dans la mène, Dédé parle, même dans une fin serrée et même s'il vient de parler (Julian, 25 décembre 2026). Une boule est ratée si le tir ne touche rien et ne prend pas le point, si elle sort, ou si elle finit à plus de 50 cm du bouchon sans que son équipe ait le point. Il relève ce qui se répète (deux courtes, deux longues, deux dehors, deux tirs à côté), sinon la forme du bras. Le résultat de la mène garde la priorité.
- **Après un tir raté.** Si le point reste en face et que la même équipe rejoue, il la met en garde : « Attention à pas rater le deuxième. », « Maintenant, chaque boule compte. », ou « Tout se joue sur celle-là. » pour la dernière boule de la mène. La même mise en garde attend 15 lancers. Le tir suivant s'annonce toujours, si la phrase a le temps de finir.
- **Tirer ou pointer, en équipe en ligne** (Julian, 26 décembre 2026). Dédé suit [le vote](#tours) et le tir forcé. Il n'y dit aucun prénom : ils s'affichent à l'écran.
  - **Le vote**, entendu par l'équipe seulement, puisque l'autre ne le voit pas. Il remarque le premier désaccord de la partie (« Ah, ils sont pas d'accord ! »), puis un sur deux, une première envie de tirer une fois sur quatre, un accord pour tirer une fois sur trois, pour pointer une fois sur six. Un premier « Je sais pas », tant que personne n'a choisi, une fois sur deux (« Il sait pas. Au moins, c'est honnête. »), et chaque fois que personne ne sait (« Personne sait ! Ah, ça, c'est une équipe. »). « Je sais pas » ne fait pas un désaccord, et Dédé ne dit pas alors que tout le monde est d'accord. Cinq numéros de lancer au moins entre deux de ces phrases, et chacune une fois par partie au plus.
  - **Le tir forcé**, entendu par tous et commenté à chaque fois : « Il a confiance en son tir ! », « Il a pas intérêt à rater ! ». Huit phrases, qui passent toutes avant de revenir. Sans prénom devant : il est déjà à l'écran, et Dédé en dit assez ailleurs.
  - **Après le tir forcé**, 0,3 s après l'arrêt des boules, il y revient : cinq phrases si une boule adverse est chassée, cinq si le tir ne touche rien ou chasse une boule de son équipe sans prendre le point. Pas de bravo si le tir aggrave la mène ou laisse le point en face, et « Il y croyait, et il l'a mise ! » seulement si elle n'y gagne rien. Elles remplacent la mise en garde, la statistique, l'indice et le reproche d'avoir tiré pour rien. Rien de plus si la mène est finie, si le tir visait le bouchon ou si l'ordi a joué à sa place.
  - Ces phrases attendent 2 s au plus la fin d'une autre (3 s après le tir), sinon elles sont abandonnées. Aucune ne commence pendant une jauge sur l'appareil de celui qui dose.
- **Prénoms.** Dédé n'appelle un joueur que juste après une boule que ce joueur a jouée lui-même (Julian, 28 décembre 2026) : ni avant, ni après un bouchon, ni quand [l'ordi joue à sa place](#tours). Vingt numéros de lancer au moins entre deux phrases qui disent un prénom, quel que soit le joueur, soit une ou deux fois par partie en 7 pour chacun (Julian, 25 décembre 2026 : « une fois de temps en temps »). La remarque sur le profil n'en dit jamais.
- **D'une partie à l'autre.** Au premier bouchon, il salue une revanche, ou rappelle la victoire, la défaite ou la Fanny de la partie d'avant à celui qui vient de lancer ce bouchon, sans dire son prénom. Si un ordi l'a lancé, il dit un mot d'accueil ordinaire. À la fin, il note la revanche prise ou ratée, et les séries contre les ordis. En local, l'appareil retient les 10 dernières parties, sans compte (`lib/diary.mjs`). En ligne, seules comptent les parties jouées à la suite dans le même salon, pour que tout le monde entende la même chose.
- **Profil.** Une fois par partie, juste après un lancer de ce joueur, une remarque tirée des stats du joueur de l'appareil : trois victoires ou trois défaites de suite au moins, un joueur qui tire moins de 12 % ou plus de la moitié de ses boules (dès 40 boules), une réussite au tir sous 25 % ou au-dessus de 60 % (dès 15 tirs). Seul son appareil le dit. Les autres joueurs peuvent en revanche ouvrir [son profil](#profil-des-autres-joueurs).
- **Chat et réactions.** Boules arrêtées, Dédé peut répondre à une réaction, une fois sur deux, et pas plus d'une fois tous les trois numéros de lancer. La réponse dépend du coup : « La chatte ? Moi, je trouve ça beau. » suit un beau coup, « Applaudir ça ? C'est cruel. » suit un raté. Pour un message écrit, il reconnaît quelques mots (chance, rire, apéro, bravo) et sinon remarque que ça chambre, sauf pour une [phrase toute faite](#chat-et-réactions). Couper les réactions coupe aussi ses réponses.
- **Public.** Quand quelqu'un du public se moque d'un joueur, ou s'en excuse, Dédé lui répond une fois sur deux, après les rires : « Venez jouer à sa place, on va rigoler. » Six réponses à une moquerie, une aux excuses, chacune une fois par partie. Voir [Le public](#le-public).
- **Indices.** Avant le lancer d'un joueur, jamais d'un ordi, Dédé peut faire remarquer ce que l'écran n'explique pas : deux boules adverses serrées à moins de 10 cm (« Y a un tir à deux, là, non ? »), un bouchon qui vaudrait des points s'il sortait, un passage bouché, une boule d'appui derrière le bouchon, un adversaire sans boule. Il propose aussi le tir au bouchon quand il peut annuler la mène : l'autre équipe a au moins 2 points par terre avec la dernière boule du joueur et plus rien en face, ou au moins 3 points, bouchon à 9,50 m au plus. Jamais si la dernière boule de l'équipe laisserait en face des boules qui vaudraient alors un point chacune. L'indice est toujours vrai, dit une seule fois par mène, et chaque phrase une fois par partie. Il passe avant le simple constat d'un point repris ou ajouté. En réseau, tout le monde l'entend. Aucun indice dans le défi du jour ni au tir de précision.
- **Ton.** On se moque du jeu, jamais de la famille, du physique ou de l'origine d'un joueur.
- **Rythme.** Les remarques ordinaires laissent passer au moins un lancer. Un coup marquant peut suivre une première réaction. Après deux interventions consécutives, on laisse respirer le jeu, sauf pour le résultat. Cette cadence vaut jusqu'à la dernière boule, sans plafond par mène.
- **Variété.** L'ordre des phrases est tiré à chaque partie, à partir du sol. Une phrase ne revient qu'après toutes les autres de la même situation. En local, l'appareil retient aussi les 400 dernières phrases entendues, et Dédé prend d'abord celles qu'il n'a jamais dites, puis les plus anciennes. En réseau, le tirage est le même sur tous les appareils : tout le monde entend la même chose, sauf la remarque sur le profil et celles sur le vote d'une équipe. Le volume et la vitesse de la voix changent un peu selon le moment. Quand une autre observation reste exacte, on peut la préférer au silence.
- **Les 100 défis.** Dédé raconte chaque lancer, même le dernier. Il n'annonce ni la marque ni le résultat : c'est l'écran de fin qui le dit.
- **Tir de précision.** Dédé commente les tirs à 3 ou 5 points et les tirs dans le vide, avec les vannes au prénom du joueur. Il distingue le score du tir, le carreau, le palet et la sortie du but. Le vingtième tir conclut la série : belle à partir de 50 points, ratée sous 20. Aucune annonce de mène, de marque ni de victoire en solo.
- **Défi du jour.** Le résultat annoncé est celui du joueur, avec le nombre de ses points et des phrases pour un zéro et pour le maximum. Les points de l'adversaire ne sont jamais annoncés, et Dédé ne propose pas de recommencer le même jour.
- **Lecture.** Une phrase commencée se finit, même si le lancer suivant part. La suivante attend son tour, 0,3 s pour une phrase sur un geste et jusqu'à 4 s pour un résultat, puis elle est abandonnée. Un tir, touché ou raté, une gagne ou un point perdu en roulant coupent la phrase en cours, au choc même pour un tir qui touche. Doser ou lancer annule celles qui n'ont pas commencé, y compris la marque. Passer à la mène suivante ne les annule pas : Dédé finit le résultat et la marque pendant qu'elle se met en place. Une phrase de tir chargée plus de 0,25 s après son instant est abandonnée. Masquer l'onglet, couper le son ou quitter la partie interrompt la voix.
- **Dédé** dans le menu coupe la voix et garde les autres sons. Réactiver la voix ne rejoue pas le coup précédent.
- **Couper le public et l'ambiance**, juste au-dessus, coupe le fond, la foule et [ses voix](#le-public). Les boules et la voix restent. Les deux réglages sont indépendants. **Chaque nouvelle partie recommence avec les deux** : le choix vaut pour la partie en cours, même après un rechargement.
- Les répliques de `lib/commentary-lines.mjs`, les scores et les prénoms ont chacun un MP3 dans `public/sons/voix`, chargé à la demande. Celles de `live-`, `tir-`, `moyenne-`, `profil-` et `emoji-` servent aux règles ci-dessus. Elles ont été générées avec la voix « Gronk - The Cave-Dwelling Elf » d'ElevenLabs, découpées, relues par reconnaissance vocale et équilibrées pour le jeu. Celles du récit du match (décembre 2026) ont été découpées en comparant l'enregistrement au texte, sans cette relecture. Les conditions sont dans `lib/commentary.mjs`.
- Les transcriptions de [Martigues](https://www.dailymotion.com/video/x8rw0dl) (2 min 44 et 5 min 20), [Nyons](https://www.dailymotion.com/video/x8oc6wl) (3 min 46) et [Rumilly](https://www.dailymotion.com/video/x8lnxe7) (15 min 15) ont servi à vérifier le vocabulaire et les situations. Aucun extrait sonore de ces retransmissions n'est intégré.

### Le public

Des spectateurs prennent la parole selon le score et [l'enjeu](MISE-EN-SCENE.md#son) (`lib/public.mjs`). Rien de tout cela ne change le jeu. Au tir de précision, dans les défis et sur l'écran d'un enfant, personne n'encourage ni ne se moque.

- **Il soutient les perdants.** Une équipe menée de 2 points ou plus est encouragée quatre fois plus que celle qui mène (1,6 contre 0,4 ; 1 pour chacune si le score est serré). Les encouragements deviennent plus fréquents avec l'enjeu, et deux fois plus rares pour une équipe qui tient déjà le point. Deux numéros de lancer au moins entre deux, un seul au-dessus de 0,75 d'enjeu.
- **Il réagit aux coups**, boules arrêtées : un mot pour un beau coup, un mot gentil pour un raté de l'équipe qu'il soutient.
- **Il chante au Pastaga Masters**, une fois sur deux à la première boule d'une mène, dès 0,35 d'enjeu : « Oh oh oh » ou « Pas-ta-ga ! », huit prises inventées pour le jeu.
- **Il se tait avant une [boule décisive](#la-boule-décisive).**
- **Il se moque**, après un gros raté (trou, nari, boule nulle) ou deux ratés de suite du même joueur : quelqu'un lance une vanne (« Changez-le !!! »), et les autres rient. Un joueur est visé une fois par partie au plus. S'il réussit ensuite un beau coup, le public s'excuse (« Bon… j'ai rien dit. »). Personne n'encourage le joueur suivant, et [Dédé peut répondre](#commentateur).
- **Il rit sans rien dire** après un autre gros raté, ou une vanne de Dédé, avec plus de 3 numéros de lancer entre deux rires.
- **Jamais de moquerie ni de rire** dans une partie où joue un enfant, ni quand la boule suivante peut finir la partie.

| Terrain | Moquerie après un raté | Au plus, par partie | Rire seul | Qui rit |
| --- | --- | --- | --- | --- |
| Vieux-Port, jour et nuit | 90 % | 4 | 45 % | La tribune dès 0,4 d'enjeu, quelques personnes avant |
| Pastaga Masters | 90 % | 4 | 45 % | La salle entière |
| La Ciotat, parc du Candou | 50 % | 2 | 25 % | Quelques habitués |
| Terrain vague | 25 % | 1 | 12,5 % | Une seule personne |

Après une vanne de Dédé, seules une ou quelques personnes rient, partout. Cinq sortes de rires, quatre prises chacune, qui tournent : les quatre passent avant qu'une seule revienne, jamais la même deux fois de suite (Julian, 27 décembre 2026).

**Un rire reste un peu moins fort que les applaudissements d'un beau coup**, sur tous les terrains (Julian, 27 décembre 2026) : 80 % de leur volume, soit de 0,06 à 0-0 à 0,4 quand l'enjeu est au plus haut. Au Pastaga Masters, applaudissements et rires sont plus nourris : de 0,28 à 0,7 pour les uns, de 0,22 à 0,56 pour les autres. Une moquerie va de 0,4 à 0,8.

**On voit applaudir ceux qu'on entend**, sur tous les terrains (Julian, 30 décembre 2026) : les mains et le son commencent et finissent ensemble, après un beau coup, une boule qui prend le point, une fin de mène et une victoire. De 4,4 s à 10 s pour une victoire en grande finale. Un raté les arrête, une jauge aussi quand elle fige le public. Durées et part du public : [MISE-EN-SCENE.md](MISE-EN-SCENE.md#applaudissements).

**Le public réagit à ce qu'il vient de voir, sans attendre l'arrêt des boules** (Julian, 30 décembre 2026 : applaudir 3 s après un carreau n'est pas naturel). Sur tous les terrains (`lib/reaction.mjs`) :

- **Carreau, palet, contre, carambolage** : le choc sonne seul pendant 0,35 s, puis, au hasard et à parts égales, Dédé et le public réagissent ensemble, le public d'abord et Dédé 0,9 s après, ou Dédé d'abord et le public 0,9 s après. Tous les joueurs entendent le même ordre. Si l'un des deux est coupé, l'autre part aussitôt. Sous 0,3 d'enjeu, sauf au Pastaga Masters, les applaudissements s'entendent à peine : Dédé ne les attend pas.
- **Biberon, bec** : quand Dédé peut le dire, boule arrêtée ou point acquis.
- **Raté** : les gestes partent quand le raté se voit. Les moqueries et les rires attendent l'arrêt des boules.
- **Boule qui prend le point, fin de mène, victoire** : à l'arrêt des boules, comme le score.
- Un « Joli ! » après un beau coup part avec les applaudissements, ou à la fin de la phrase de Dédé.

**Hors des grandes finales, on applaudit comme à la campagne** (Julian, 27 décembre 2026) : à La Ciotat, au parc du Candou et au terrain vague, une poignée de personnes en plein air, au même volume que ci-dessus. Elles applaudissent un beau coup, une fin de mène, une victoire, et une boule qui prend le point dès 0,2 d'enjeu. Après un beau coup, une fois sur deux, et après chaque victoire, un « Bravo ! » arrive de loin, 0,8 à 1,8 s plus tard. Le détail est dans [MISE-EN-SCENE.md](MISE-EN-SCENE.md#son).

**Pas encore entendus.** Le « Oh ! » de la foule et le « Chuuut ! » ont leur code, mais aucune prise : leur nombre est à 0 dans `voices` (`lib/public.mjs`) et le jeu s'en passe.

## Lancer

| Type | Geste |
| --- | --- |
| **Pointer** | Une demi-portée : la boule tombe un peu après les quatre cinquièmes du chemin et roule le reste. |
| **Portée** | La boule monte haut et tombe près du but. Bien dosée, elle freine grâce à l'effet rétro. Sur un [sol dur](#sol), les rebonds peuvent l'emporter à plus de 50 cm de sa chute. |
| **Rouler** | La roulette : lancée bas, la boule tombe à mi-chemin et roule le reste, à la merci du terrain. [Détails](#rouler). |
| **Au fer** | Un tir : la boule vole jusqu'au point visé. Sur la boule, c'est plein fer. 2 ou 3 m avant, c'est [tirer court](#raspaille), ou la raspaille : elle rebondit et roule jusqu'à la boule. |

- On vise d'abord, puis on joue **deux jauges**, au point comme au tir : la première cale la **ligne** (partir droit), la seconde dose la **force**. À l'écran, on lit « Étape 1 - Direction », puis « Étape 2 - Longueur » (Julian, 26 décembre 2026) : la force décide où la boule tombe. Pour chacune : maintenir et relâcher, ou appuyer pour démarrer et pour arrêter. On peut [annuler](#annuler-un-lancer) tant que la ligne n'est pas calée.
- Une pression de plus de 0,235 s compte comme « maintenir et relâcher ». Plus courte, elle démarre la jauge, et la pression suivante l'arrête.
- **Viser** : glisser sur le terrain, ou utiliser les flèches (Maj pour aller plus finement). **Un simple appui ou un clic ne vise jamais** (Julian, 31 décembre 2026) (#363), au point comme au tir, ni pour poser le cochonnet à la main : il rappelle seulement la consigne. Un doigt doit bouger de 10 points pour viser (`slack`, `app/Board.jsx`), une souris de 4. Seul le [mode enfant](#mode-enfant) vise encore d'un appui. **Le premier glissé** pose le repère sous le doigt, qui l'emmène où il veut. **Les suivants** le déplacent depuis n'importe où sur l'écran : un geste vif l'emmène aussi loin que le doigt (dès 0,2 point par milliseconde), un geste lent trois fois moins (35 % sous 0,03), pour ajuster au centimètre. Même réglage au doigt et à la souris (`lib/drag.mjs`). Le repère ne se cale jamais tout seul sur une boule : la prendre plein fer, c'est au joueur de le faire. Les touches 1 à 4 choisissent le lancer, dans l'ordre des boutons (Rouler, Pointer, Portée, Au fer), la barre d'espace lance, Z rapproche la vue. On ne peut plus changer la visée ni le lancer quand la jauge tourne.
- **Le vert est caché tant que le point n'est pas verrouillé** (Julian, 25 décembre 2026), au point comme au tir, dans tous les modes : il dirait d'avance si le lancer est facile. Pendant la visée, la jauge attend à sa place, pâlie, aiguille à gauche, toujours pareille : rien n'y indique la largeur du vert. Appuyer sur « Lancer » verrouille le repère, lance l'aiguille et fait apparaître le vert de la ligne. Celui de la force n'apparaît qu'une fois la ligne calée. « À sa main », « Se débrouille » ou « Pas son fort » reste écrit sous le lancer choisi : c'est le rôle, pas le point visé.
- **Ce qu'on vise** : au point, l'endroit où la boule **tombe**, jamais celui où elle s'arrête ([la donnée](#la-donnée-et-la-roulade)). C'est la règle pour tous les coups au point (Julian, 25 décembre 2026). Au tir, la boule à toucher.
- **Rien n'est visé au départ** (Julian, 24 décembre 2026) : ni repère, ni vert, au point comme au tir, en partie, à l'entraînement, au tir de précision, dans le défi du jour et aux 100 défis. Placer le repère fait partie du geste. Tant qu'il n'est pas posé, on ne peut pas lancer. Au clavier, les flèches partent d'un point à 3 m devant le rond, le même pour tous, loin de tout but.
- **Le repère reste où le joueur l'a mis**, sauf [tir verrouillé](#annuler-un-lancer), quand il change de lancer, entre Pointer, Portée, Rouler et Au fer. Il ne disparaît qu'une fois la boule jouée.
- **Le geste compte là où l'aiguille se voyait** à l'écran au moment où le doigt ou la touche a bougé, pas au moment où l'appareil le traite. L'aiguille est déplacée par le navigateur lui-même : elle glisse sans à-coups même quand la page est occupée, et le geste compte alors à une image près (1/60 s au plus) (`lib/gauge.mjs`).
- **L'aiguille passe avant le décor** (#417). Pendant les deux jauges, le public et le décor restent immobiles. Au tir avec un style personnalisé, la caméra rejoint l’épaule et le bras recule à son rythme. Le rendu de cette préparation vise 30 images par seconde, avec une seule image à la fois dans la file graphique. L’aiguille garde sa propre cadence. Sur un appareil trop lent, le terrain se dessine avec moins de points jusqu'à la fin de la partie. Un appareil est trop lent quand les images de plus de 20 ms prennent plus de la moitié du temps, pendant 1 s hors jauge ou 0,25 s pendant une jauge, et au moins 4 images, même si elles durent plus longtemps (`lib/pace.mjs`). Le jeu n'envoie pas d'image à la puce graphique tant qu'elle en a deux à finir (`createQueue`, `lib/screen.js`) : le retard se voit alors dans ce calcul, et l'aiguille n'attend plus derrière. **Ce temps ne compte pas tant que [son joueur](#le-lanceur) est dans l'image**, donc presque jamais pendant qu'on vise, ni dans un plan large ou un plan bas (`keepPace`, `lib/court.js`). Il compte dans les autres vues, comme la vue du dessus ou la fin d'un lancer. Les autres ne changent rien à l'image. La vitesse de l'aiguille et le vert sont les mêmes partout.
- **Au point, pendant la seconde jauge, la première reste à l'écran** (Julian, 28 décembre 2026), en plus fin, à la place d'« Annuler » : son vert, l'aiguille là où le joueur l'a arrêtée, et « Dans le vert », « À gauche » ou « À droite ». Il sait ainsi de combien il s'est raté, et s'il lui faut une très bonne force pour se rattraper (voir « Rattrapage » plus bas). Sur téléphone, elle prend la ligne des lancers. Le bouton de lancer ne bouge pas. Seul celui qui lance la voit. Pas quand un enfant lance dans le [mode enfant](#mode-enfant). **Au tir, elle disparaît** (Julian, 28 décembre 2026) : un joueur qui se voyait à côté dosait tout doux, pour pointer au lieu de tirer. La règle du rattrapage, l'aiguille et le vert ne changent pas.
- **Après le lancer, les deux jauges restent à l'écran** jusqu'à l'arrêt de la boule, avec l'aiguille là où le joueur l'a arrêtée, le vert, et « Dans le vert », « À gauche », « À droite », « Trop court » ou « Trop long ». Seul le joueur qui a lancé les voit en ligne. Elles prennent la place des commandes, ne retardent pas le tour suivant et n'existent ni pour le cochonnet ni pour les ordis. Au-dessus, on voit [son joueur](#le-lanceur) lancer.
- **Rattrapage** : la ligne et la force restent deux gestes séparés, mais une bonne force corrige une partie d'une ligne ratée, jusqu'à **25 %** de son écart quand elle est parfaite. Cette part baisse jusqu'à zéro à mesure que la force s'éloigne de la force parfaite. À zéro, l'erreur de vitesse vaut 2,2 % en « Pointer », 1,8 % en « Portée » et en « Rouler », 6,2 % au fer.
  - C'est la même règle pour tous les joueurs, les ordis, les rôles et les modes, sans tirage au sort. Une bonne ligne ne corrige pas une force ratée, et l'aiguille garde sa vitesse.
  - **Le vert ne compte pas le rattrapage** : c'est une seconde chance, pas une promesse. Une boule arrêtée juste à côté du vert peut donc réussir.
  - Au fer à 8 m, le Milieu chasse la boule 26 fois sur 100 avec une ligne à peine hors du vert (jusqu'à 1,7 fois sa largeur), contre 2 sans rattrapage ni rebond bas (mesuré avant le réglage #206). Au-delà, il ne la chasse jamais (joueur simulé, 35 ms).
- Une erreur de ligne coûte autant à gauche qu'à droite.
- Il n'y a pas de tirage au sort caché dans le lancer : à visée, dosage et sol identiques, le résultat est le même. La chance vient du [sol](#sol).

### Annuler un lancer

- Annuler sert à corriger un mauvais choix, par exemple un tir lancé alors qu'on voulait pointer (Julian, 24 décembre 2026).
- **Pendant la première jauge seulement**, celle de la ligne, un bouton **Annuler** remplace « On pointe » et « On tire », au même endroit. Il ramène à la visée, repère gardé, et on peut choisir un autre lancer. Échap fait pareil. Quand on maintient « Lancer », on peut aussi glisser jusqu'à « Annuler » et lâcher. On annule autant qu'on veut : rien n'est encore joué.
- **Au tir, le point reste verrouillé après une annulation**, jusqu'à la fin de cette boule : sinon, il suffirait d'annuler pour regarder la jauge de chaque point. On peut aller pointer avec un repère libre ; revenir au tir ramène le repère au point verrouillé. « Point verrouillé » s'écrit au-dessus de la jauge. Au point, le repère se déplace encore. Le tir de précision n'est pas concerné : son vert ne dépend pas du repère.
- **Dès que la ligne est calée, on n'annule plus** : la boule doit partir. Sinon, il suffirait de recommencer jusqu'à une ligne parfaite.
- Le menu et les mesures sont fermés pendant les jauges. Une fois la boule partie, rien ne s'annule.
- En ligne, rien n'est envoyé avant le lancer : l'adversaire ne voit pas l'annulation, et le temps du tour continue.
- C'est la même règle pour tous les joueurs et dans tous les modes. Le [cochonnet](#lancer-du-cochonnet) a la sienne.

### La donnée et la roulade

Comme en vrai, on ne vise pas le cochonnet : on choisit la **donnée**, l'endroit où la boule tombe, et on juge soi-même combien elle va rouler ensuite.

- **Rien ne dit où la boule s'arrêtera** : ni marque, ni trait après la donnée, ni distance chiffrée. L'œil lit la distance du cochonnet, le reste s'apprend en regardant rouler les boules. Leurs [trous](#trous-des-boules) restent toute la mène et montrent où elles sont tombées.
- **Viser le cochonnet, même avec les deux jauges dans le vert, envoie la boule bien trop loin.**
- La donnée s'affiche comme une **zone floue**, sans centre marqué, de 24 cm de rayon pour le Pointeur, 32 pour le Milieu et 36 pour le Tireur (`zone`). La boule tombe au milieu si le geste est parfait.
- La roulade dépend du geste, de la distance, de la boule et du [sol](#sol). La boule du Pointeur accroche plus et roule moins loin. Plus on lance loin, plus elle roule.
- Une erreur de force compte deux fois : la boule tombe plus loin et arrive plus vite, donc roule plus.
- **L'effet rétro de la portée** (`retro`) n'a pas de réglage à lui : c'est la force qui le décide.
  - **Dans le vert**, la boule garde son effet rétro. À la première chute, elle conserve une fraction `0,24 / √grip` de sa vitesse horizontale, avant la déviation du sol. Sur une zone meuble, cette fraction est encore multipliée par `1 − sink`. Le freinage au sol est doublé. À 8 m sur sol plat de référence, elle s'arrête environ 40 cm après sa chute. Cette distance comprend les rebonds et la roulade. À La Ciotat, le rebond à 175 % peut suffire à dépasser 50 cm, même au centre du vert.
  - **Trop faible** : l'effet prend aussi, mais elle est tombée trop court et y reste.
  - **Trop forte** : l'effet se perd peu à peu au-delà du vert, en entier à 6 % de vitesse en trop. Elle rebondit et file : 80 cm trop loin à 4 %, 1,60 m à 6 %.

De la donnée au but, avec un geste parfait sur sol plat, distance du but mesurée depuis le bord du rond :

| But à | 6 m | 7 m | 8 m | 9 m | 10 m |
| --- | --- | --- | --- | --- | --- |
| **Pointer**, boule du Pointeur | 1 m | 1,1 m | 1,3 m | 1,4 m | 1,6 m |
| **Pointer**, Milieu | 1,2 m | 1,4 m | 1,6 m | 1,7 m | 1,9 m |
| **Pointer**, Tireur | 1,2 m | 1,4 m | 1,6 m | 1,7 m | 1,9 m |
| **Portée**, toutes les boules | 0,3 m | 0,3 à 0,4 m | 0,4 m | 0,4 à 0,5 m | 0,4 à 0,5 m |
| **Rouler**, toutes les boules | 3,3 m | 3,8 m | 4,3 m | 4,9 m | 5,4 m |

- **Ce tableau sert à régler le jeu.** Il ne doit apparaître ni dans l'aide, ni dans les astuces, ni à l'écran.
- **Références** : une demi-portée se jette « jusqu'à plus ou moins la moitié de son chemin », une portée « sur 90 % de la distance » ([Decathlon](https://conseilsport.decathlon.fr/comment-pointer-a-la-petanque)). L'atelier de la [FFPJP](https://home.ffpjp.org:443/images/DTN/2022/referentiel_de_competences/Competence_C2/C2422_Maitriser_la_technique_du_point_en_demie_porte.pdf) place aussi la zone d'impact de la demi-portée à mi-distance. **Écart voulu** : ici, « Pointer » tombe vers 81 % du chemin, 84 % avec la boule du Pointeur. À mi-distance, puis à 72 % jusqu'au 28 décembre 2026, la roulade était trop longue à juger (Julian, 24 et 28 décembre 2026). La finale de référence n'a pas donné de longueur de roulade : elle n'a été vue qu'une image toutes les 10 s.
- **Une donnée mal jugée coûte cher**, surtout quand la boule roule : 15 % d'erreur sur la roulade font 23 cm à 8 m en « Pointer », 6 cm en « Portée ».

### À chacun son geste

Chaque rôle est à l'aise dans un geste et moins dans l'autre. Après un [échange](#rôles) en cours de partie, chacun a les jauges de son nouveau rôle, les mêmes que s'il l'avait depuis le début. Le milieu est moyen partout. C'est écrit en petit sous le lancer choisi : « À sa main », « Se débrouille » ou « Pas son fort » (Julian, 26 décembre 2026). Rien au tir de précision, où il n'y a pas de lancer à choisir.

| Rôle | Au point, « Pointer » : effet d'un écart (ligne, force) | Au tir : effet d'un écart (ligne, force) | Cercle de visée au point | Cercle de visée au tir |
| --- | --- | --- | --- | --- |
| **Pointeur** | ±0,38 rad, ±31 % | ±0,19 rad, ±48 % | 24 cm de rayon | 30 cm de rayon |
| **Milieu** | ±0,45 rad, ±38 % | ±0,138 rad, ±36 % | 32 cm | 25 cm |
| **Tireur** | ±0,485 rad, ±41,5 % | ±0,1125 rad, ±28,9 % | 36 cm | 20 cm |

- **Le Tireur a été rapproché du Milieu** (Julian, 26 décembre 2026 : tirer un poil trop facile, pointer un poil trop dur) : de moitié au point, d'un quart au tir au fer. Il reste nettement le meilleur au tir et le moins bon au point.
- La difficulté vient de la main du joueur et du [sol](#sol), jamais d'un tirage au sort pendant le lancer : un même écart de jauge coûte plus cher hors de son rôle, et le vert rétrécit d'autant. Un lancer dans le vert est bon pour tout le monde.
- **La visée est un cercle flou au sol, et rien d'autre** : ni ligne, ni distance, ni centre marqué, au point comme au tir (`drawZone`, `lib/court.js`). Son rayon suit le rôle, dans le tableau. Au point, il entoure la [zone de chute](#la-donnée-et-la-roulade). Au tir, la boule à toucher doit être en son milieu : au joueur de le juger à l'œil. Il ne bouge pas pendant les jauges et rien ne doit le recouvrir.
- **Repère d'équilibre**, mesuré avec un joueur simulé qui se trompe de 35 ms en moyenne (écart type), à 8 m. Il reste à confirmer en jouant.

| Rôle | Boule adverse chassée au tir | Écart médian au but avec « Pointer » |
| --- | --- | --- |
| **Pointeur** | 26 % | 20 cm |
| **Milieu** | 41 % | 23 cm |
| **Tireur** | 52 % | 27 cm |

### Plus c'est proche, plus c'est simple

- **Plus la boule tombe loin du rond, plus le lancer est dur** (Julian, 25 décembre 2026), au tir comme au point, pour tous les rôles : un même écart de jauge coûte plus cher, sur la ligne comme sur la force, et le vert se resserre d'autant. **Seule exception, le tir à moins de 8 m** (plus bas). Ce qui compte est l'endroit où la boule **touche le sol**, pas celui où elle s'arrête. Au tir, c'est la boule visée.
- **Rouler** tombe près : le geste est facile, le terrain fait le reste. **La portée** tombe loin : c'est le geste dur. **Pointer** est entre les deux. [Prendre une boule sur le côté](#tirer-au-fer) s'ajoute par-dessus, au tir.
- L'effet d'un écart est multiplié par **(chute / chute habituelle)^1,8** (`reach` dans `tuning`). La chute habituelle est celle d'un but à 8 m : 4 m en « Rouler », 6,5 m en « Pointer », 7,6 m en « Portée » (`point.even`) et 8 m pour un tir. Le rapport reste entre 0,5 et 1,35. Les effets donnés par rôle dans cette spec sont ceux de cette chute habituelle.

| Tir à | 6 m | 7 m | 8 m | 9 m | 10 m |
| --- | --- | --- | --- | --- | --- |
| Effet d'un écart | **× 1,15** | **× 1,07** | × 1 | × 1,24 | × 1,49 |

- **De près, tirer demande un geste un poil plus précis qu'à 8 m** (Julian, 26 décembre 2026 : « le tir à 6 m est beaucoup trop facile », puis 29 décembre : « il faudrait nerf un poil le tir »). Sous 8 m, l'effet d'un écart est multiplié par (distance / 8)^-0,5 (`reach.close`). De près, le tir reste plus simple, car la cible est plus grosse vue du rond et le vert s'élargit encore, mais moins. À 8 m et plus, rien ne change.
  - **Dans les vraies parties**, avant ce réglage (26 au 28 décembre 2026, tous rôles), un tir au fer touchait la boule adverse 8 fois sur 11 à 6 m, 23 sur 29 à 7 m, 57 sur 92 à 8 m, 38 sur 69 à 9 m et 6 sur 21 à 10 m.
  - **Prévu à 6 m**, avec les écarts de main de ces parties : le Tireur passe de 79 à 75 % de boules touchées, le Milieu de 71 à 65 %, le Pointeur de 57 à 52 %. À confirmer en jouant.
  - [Tirer court](#raspaille) suit la même règle, selon le point de chute : 2 à 5 boules touchées de moins sur 100 pour une cible à 8 m, presque rien à 10 m.
- **Au point, de 6 à 8 m, le jeu change autant que de 8 à 10 m** (Julian, 25 décembre 2026) : une seule puissance pour toutes les distances, sans palier à 9 m. La distance change donc le bon choix, et l'endroit où l'on lance le cochonnet devient une décision. À 6 m, une main sûre peut porter par-dessus une boule ; à 10 m, porter est un pari.
- C'est la même règle pour les deux équipes, les ordis, le tir de précision, le défi du jour et les 100 défis. La vitesse de l'aiguille et le cercle de visée n'en dépendent pas. La distance qui compte est celle du **point de chute** : [tirer court](#raspaille) élargit donc le vert.

Réussite du Milieu, moyenne du Vieux-Port, du parc du Candou, du terrain vague et de La Ciotat. Le joueur simulé se trompe de 20 ms sur chaque jauge (écart type), juge la roulade à 12 % près et pose sa visée à la main. Boule adverse à 31 cm du but, 1 600 lancers par case au point et environ 2 400 au tir. Au point, avant puis avec le réglage du 28 décembre 2026 (#132), mesuré de la même façon. À confirmer en jouant.

| But à | 6 m | 8 m | 10 m |
| --- | --- | --- | --- |
| **Pointer**, passage libre : point repris | 60 puis **78 %** | 46 puis **63 %** | 34 puis **46 %** |
| **Portée**, passage libre | 65 puis 72 % | 37 puis 43 % | 15 puis 20 % |
| **Pointer**, une boule sur le passage | 20 puis 30 % | 24 puis 35 % | 22 puis **27 %** |
| **Portée**, une boule sur le passage | 63 puis **69 %** | 33 puis **40 %** | 14 puis 18 % |
| **Au fer** : boule chassée | 83 % | 72 % | 38 % |

Avant #392, au fer, il chassait la boule 98, 80 et 53 fois. Jusqu'à #412, il la chassait encore 97 fois à 6 m, puis 88 fois jusqu'à #170.

Joueur simulé (35 ms d'écart type sur chaque jauge) qui juge parfaitement la roulade, sur sol plat (en moyenne sur les cinq terrains pour le tir court), distance mesurée depuis le bord du rond. À confirmer en jouant.

| Geste | Rôle | 6 m | 7 m | 8 m | 9 m | 10 m |
| --- | --- | --- | --- | --- | --- | --- |
| **Au fer** : boule chassée | Pointeur | 35 % | 32 % | 29 % | 19 % | 13 % |
| | Milieu | 51 % | 45 % | 41 % | 28 % | 19 % |
| | Tireur | 60 % | 57 % | 53 % | 35 % | 26 % |
| **Au fer, 2,50 m avant** : boule chassée | Pointeur | 28 % | 31 % | 32 % | 27 % | 26 % |
| | Milieu | 41 % | 40 % | 37 % | 37 % | 34 % |
| | Tireur | 42 % | 43 % | 41 % | 37 % | 38 % |
| **Pointer** : écart médian à l'arrêt voulu | Pointeur | 9 cm | 14 cm | 20 cm | 28 cm | 38 cm |
| | Milieu | 10 cm | 17 cm | 23 cm | 33 cm | 45 cm |
| | Tireur | 12 cm | 18 cm | 27 cm | 38 cm | 49 cm |
| **Portée** : écart médian à l'arrêt voulu | Pointeur | 29 cm | 44 cm | 65 cm | 89 cm | 124 cm |
| | Milieu | 33 cm | 54 cm | 79 cm | 111 cm | 167 cm |
| | Tireur | 37 cm | 59 cm | 96 cm | 131 cm | 188 cm |

Au fer, avec une main très sûre (20 ms) et une visée parfaite, le Milieu chasse la boule 78, 76, 70, 54 et 39 fois sur 100 à 6, 7, 8, 9 et 10 m, s'il vise la force parfaite. Viser le milieu du vert, un peu plus faible, fait mieux (89 % à 6 m). Personne n'est à 100 % de loin (Julian, 24 décembre 2026).

### Pointer et portée

- L'aiguille traverse chaque jauge, puis revient : en **1,25 s** en « Pointer », en **0,9 s** en « Portée », aussi vite qu'au fer. À retard égal, l'erreur est donc 1,39 fois plus grande en portée. L'effet d'un écart dépend du [rôle](#à-chacun-son-geste).
- Le vert de la **ligne** vaut ±20 cm à l'arrivée en « Pointer » et ±15 cm en « Portée », pour tous. Il est toujours au centre et rétrécit avec la distance.
- Le vert de la **force** vaut ±2,2 % de vitesse en « Pointer » et ±1,8 % en « Portée », pour tous. Pour un but à 8 m, il occupe 6,7 %, 5,8 % et 5,3 % de la jauge en « Pointer » (Pointeur, Milieu, Tireur), et 1,8, 1,6 et 1,6 % en « Portée » : **plus de trois fois moins**. Il rétrécit avec la [distance de la chute](#plus-cest-proche-plus-cest-simple) : pour le Milieu, de 9,8 à 3,9 % entre 6 et 10 m en « Pointer », et de 2,8 à 1,1 % en « Portée ». Son centre fait tomber la boule exactement dans la zone visée. Il se déplace selon la boule, le type de lancer et la distance, sauf en « Rouler », où il est toujours au milieu.
- **Intention d'équilibre** : reprendre le point en pointant doit être dur quand la boule adverse est près du but, et facile quand elle en est loin. Tout près du but, le tir est souvent le meilleur choix. Tirer sur tout reste perdant.

| Boule adverse à | 10 cm | 20 cm | 35 cm | 60 cm |
| --- | --- | --- | --- | --- |
| Le **Pointeur** reprend le point en pointant | 36 % | 63 % | 89 % | 100 % |
| Le **Tireur** la chasse au tir | 52 % | 52 % | 52 % | 52 % |

Mesure à 8 m par le même joueur simulé (35 ms sur chaque jauge), qui juge parfaitement la roulade : une vraie personne reprend le point moins souvent. Un tir réussi ne donne le point que si une autre boule de l'équipe est bien placée. Il reste à confirmer en jouant.

- **Le choix compte** : aucun geste ne doit être le meilleur partout (Julian, 24 décembre 2026). Le jeu ne dit jamais lequel choisir.
  - **Pointer** : le geste tolérant. L'aiguille est plus lente et les verts plus larges. En échange, il faut juger environ un mètre et demi de roulade, et la boule s'expose à la pente, aux cailloux et aux boules sur son passage. C'est le bon choix sur un passage propre. Une boule à plus de 1,40 m devant le but, à 8 m, ne la gêne presque plus : elle tombe derrière.
  - **Portée** : le pari. L'aiguille est rapide et le vert de la force très étroit : trop forte, elle file derrière, trop faible, elle reste devant. En échange, la boule passe par-dessus les boules et les cailloux, et l'[effet rétro](#la-donnée-et-la-roulade) raccourcit la roulade. C'est le bon choix quand le passage est bouché ou plein de cailloux.
  - La portée tombe plus loin que les autres : elle est abordable quand le but est à 6 m et très dure à 10 m. Depuis le 28 décembre 2026, « Pointer » reprend mieux le point dès que le passage est libre : la portée sert à passer par-dessus une boule, jusqu'à 8 m environ. Avec un passage bouché de loin, tirer devient souvent la vraie réponse.

| Par demi-jauge d'écart | Pointeur | Milieu | Tireur |
| --- | --- | --- | --- |
| **Pointer** : vitesse, ligne | 31 %, 0,38 rad | 38 %, 0,45 rad | 41,5 %, 0,485 rad |
| **Portée** : vitesse, ligne | 97 %, 0,35 rad | 110 %, 0,43 rad | 114 %, 0,54 rad |
| **Rouler** : vitesse, ligne | 26 %, 0,3 rad | 32 %, 0,36 rad | 35 %, 0,39 rad |

Le Milieu en tête-à-tête sert de référence. Le joueur simulé juge la roulade à 15 % près et pose sa visée à 3 cm près de côté et 5 cm en longueur (écarts types). La boule adverse est à 31 cm du but. Le point est repris, avec « Pointer » / « Portée » (« Rouler » a [son tableau](#rouler)) :

| Situation, à 20 ms d'erreur sur chaque jauge | But à 6,5 m | 8 m | 9,2 m | 10,2 m |
| --- | --- | --- | --- | --- |
| Passage propre, La Ciotat | **77** / 72 % | **68** / 45 % | **55** / 28 % | **46** / 22 % |
| Passage propre, Le Vieux-Port | **77** / 68 % | **65** / 50 % | **53** / 27 % | **45** / 20 % |
| Une boule dans l'axe, 80 cm avant le but | 20 / **68** % | 33 / **42** % | **37** / 27 % | **31** / 18 % |
| Trois boules en mur, 1 m avant le but | 15 / **71** % | 15 / **43** % | 11 / **31** % | 11 / **21** % |

- Distances depuis le centre du rond, 500 lancers par case, donc à 5 points près, mesuré avec #132. Le joueur connaît la vitesse du terrain.
- **Selon la main** : à 25 ms, passage propre au Vieux-Port, « Pointer » / « Portée » donnent 76 / 60 % à 6,5 m, 62 / 36 % à 8 m et 38 / 15 % à 10,2 m. À 32 ms : 70 / 47 %, 60 / 25 % et 29 / 9 %.
- **Réglage du 28 décembre 2026** (#132, Julian : au point « tu mets aucune boule », alors que le tir réussit) : « Pointer » garde 45 % de sa vitesse à la chute au lieu de 60, donc roule 60 cm de moins à 8 m. La portée récupère la moitié de ce que #392 lui avait pris. Le tir, « Rouler » et les sols n'ont pas changé.
  - **Avant, dans les vraies parties** en ligne à deux sur ordinateur (26 au 28 décembre) : double vert, un « Pointer » finissait à moins de 30 cm du but 10 fois sur 41, quand un tir au fer du Tireur touchait 53 fois sur 59.
  - **En simulation**, pour un Pointeur qui juge la roulade à 35 % près et ne corrige pas le sol, sur les cinq terrains, de 7 à 9 m : à moins de 30 cm, « Pointer » passe de 31 à 42 % (33 à 46 % en double vert) et la portée de 38 à 45 %.
- À confirmer en jouant.

### Rouler

La roulette du boulodrome, demandée par Julian le 25 décembre 2026. Le jeu l'appelle « Rouler » pour ne pas la confondre avec la roulette des terrains. C'est le premier bouton quand on pointe, avant « Pointer » et « Portée », avec les deux mêmes jauges.

- **La jauge est la plus sûre des trois, l'arrivée la moins certaine : c'est là qu'est le plaisir** (Julian, 25 décembre 2026). Rien n'est tiré au sort : le hasard vient du [gravier et des cailloux](#la-boule-qui-roule), les mêmes pour tous.
- **Ce n'est pas un coup fort** (Julian, 25 décembre 2026) : les champions ne s'en servent guère, car il subit tous les défauts du terrain. Il ne doit être le meilleur choix d'aucune map prise dans son ensemble, seulement de quelques situations.
- **On vise l'endroit où la boule tombe**, comme pour les autres coups. Elle tombe vers la moitié du chemin (`roll.share`, 50 %, petits rebonds compris), quelle que soit la boule : à 3,70 m environ pour un but à 8 m. Il reste donc 4,30 m de roulade à juger. Jusqu'au 26 décembre 2026, elle tombait plus tôt et roulait 40 cm de plus : c'était un peu trop (Julian).
- **Viser est délicat** : 10 cm de plus à la chute font environ 20 cm de plus à l'arrivée. Le cercle flou est un quart plus petit que pour les autres coups (`roll.zone`).
- **Le geste** : la main lâche la boule à 40 cm du sol (`roll.height`), et elle ne monte pas à plus de 61 cm. Elle garde 60 % de sa vitesse à la chute, fait un petit rebond, puis roule. Tout dure moins de 3 s à 8 m.
- **La jauge** : aiguille en 1,25 s, et un écart coûte moins cher qu'en « Pointer ». Le vert de la force, à ±3 % de vitesse, est une fois et demie plus large, celui de la ligne un quart plus large. À 8 m, il occupe 10,3 % de la jauge pour le Milieu, contre 5,8 % en « Pointer » et 1,6 % en « Portée ».
- **Tout ce qui est au sol la gêne sur plus de 4 m** : une boule sur le passage l'arrête, le gravier l'écarte, chaque caillou la fait sauter ou l'arrête, et chaque pente l'emmène. La vitesse du sol aussi compte plus : elle finit 1,10 m plus loin au parc du Candou, 34 cm plus loin à La Ciotat et 95 cm plus court au Pastaga Masters.

Lancers du Milieu qui finissent à moins de 36 cm du but, passage libre, à 8 m, pour un joueur qui connaît la vitesse du terrain mais ne lit ni les cailloux ni les ondulations (500 lancers par case, donc à 5 points près, mesuré avec #412). « Habitué » : il choisit sa chute aussi bien qu'en « Pointer », à 35 cm près environ sur l'arrivée. « Novice » : il juge la roulade à 15 % près, soit 69 cm. À confirmer en jouant.

| Erreur sur chaque jauge : 20 / 35 ms | Rouler, novice | Rouler, habitué | Pointer | Portée |
| --- | --- | --- | --- | --- |
| Parc du Candou | 11 / 12 % | 43 / 37 % | 40 / 39 % | 38 / 16 % |
| La Ciotat | 13 / 12 % | 45 / 40 % | 39 / 36 % | 38 / 17 % |
| Référence | 13 / 13 % | 42 / 40 % | 46 / 42 % | 38 / 17 % |
| Le Vieux-Port | 12 / 12 % | 32 / 31 % | 41 / 35 % | 38 / 16 % |
| Le terrain vague | 9 / 8 % | 18 / 17 % | 28 / 25 % | 36 / 15 % |

Ces deux tableaux datent d'avant les sols de #569 et d'avant #132, qui rend « Pointer » et la portée plus faciles sans toucher à « Rouler ». Depuis, à même geste, 500 lancers par case, visée faite pour l'effet moyen du sol, avant puis maintenant, à 20 ms et à 8 m : au parc du Candou, Rouler 26 puis 27 %, Pointer 51 puis 48 % ; à La Ciotat, Rouler 32 puis 33 %, Pointer 47 puis 54 % ; la Portée ne bouge pas (37 à 39 %). Le Pastaga Masters est le meilleur terrain pour pointer : Pointer 69 %, Rouler 43 %, Portée 38 %, contre 55, 32 et 37 % sur le sol de référence. Pas mesuré de nouveau sur les seules lignes sans caillou.

**À quoi il sert** : c'est un coup de situation (Julian, 25 décembre 2026 : sans intérêt nulle part, il ne servirait à rien). Il devient le bon choix quand **le sol est très propre, qu'aucun caillou n'est sur la ligne et que le but est proche**, et il aide une main qui rate souvent ses jauges. Mesuré avec #412, pour un habitué et seulement sur des lignes sans caillou (500 lancers par case) :

| Erreur sur chaque jauge : 20 / 35 ms | Rouler | Pointer | Portée | Lignes sans caillou |
| --- | --- | --- | --- | --- |
| La Ciotat, but à 6 m | 56 / 57 % | 51 / 51 % | 73 / 44 % | 43 % |
| La Ciotat, 7 m | 54 / 48 % | 44 / 43 % | 54 / 31 % | 36 % |
| La Ciotat, 8 m | 50 / 43 % | 40 / 35 % | 38 / 18 % | 30 % |
| Parc du Candou, 6 m | 54 / 51 % | 58 / 56 % | 72 / 44 % | 35 % |
| Parc du Candou, 7 m | 45 / 45 % | 49 / 48 % | 51 / 28 % | 28 % |
| Parc du Candou, 8 m | 45 / 39 % | 42 / 38 % | 37 / 17 % | 22 % |

En roulant 40 cm de moins, « Rouler » a gagné environ 3 points partout. Pour un habitué, sur ligne propre, il passe donc devant « Pointer » à La Ciotat et fait jeu égal au Candou. Un novice, qui juge mal la roulade, y perd toujours, et la portée reste devant à 6 m pour une main sûre.

Au Vieux-Port, une ligne sans caillou est rare (17 % à 6 m, 7 % à 8 m), et « Pointer » y reste devant. Au terrain vague, il n'y en a presque jamais.

**À revoir** : les avantages de « Rouler » ci-dessus n'ont pas été remesurés depuis #132.

### Tirer au fer

- L'aiguille est plus rapide qu'au point : 0,9 s par traversée.
- L'effet d'un écart de ligne ou de force dépend du [rôle](#à-chacun-son-geste). La force n'a pas d'effet sur la ligne.
- **Le vert est honnête** : il montre la marge réelle qui déplace de plus de 20 cm une boule isolée, prise comme le repère la prend, calculée avec la physique du jeu. La marge de ligne et celle de la force rétrécissent avec la distance.
- **Prendre une boule sur le côté est plus dur que plein fer.** Touchée à droite, elle part à gauche : c'est le moyen de s'ouvrir un passage. Plus la touche est fine, moins la main a droit à l'erreur, et **plus le vert de la ligne est étroit** (Julian, 25 décembre 2026).
  - **Rien ne le dit avant de verrouiller le point** : le [vert est caché](#lancer). Ensuite, le vert ne dit pas si le repère est trop court, trop long ou à côté : bien viser reste l'affaire du joueur.
  - Le vert suit la boule la plus proche du repère, à moins de 20 cm (`graze.near`), des deux équipes. Il cesse de rétrécir à 80 % de la touche la plus fine (`graze.finest`, environ 6 cm entre les centres) : un repère qui passe à côté garde ce vert très mince, sans promettre de toucher. Sans boule à moins de 20 cm, c'est le vert d'un tir plein fer.
  - La difficulté vient seulement de la géométrie du choc. L'aiguille n'accélère pas et aucune erreur n'est ajoutée : sortir du vert du côté plein chasse encore la boule, mais dans une autre direction. Les ordis visent toujours plein fer.
  - La boule touchée part sur la ligne qui joint les deux centres. Pour un décalage `d` entre centres et des rayons `r1` et `r2`, l'angle de départ suit `sin(angle) = d / (r1 + r2)`. Il change donc de plus en plus vite quand la touche s'affine. Au billard, une boule prise à 60° demande [environ deux fois plus de précision](https://billiards.colostate.edu/technical_proofs/TP_3-4.pdf) que de face.

| Tireur, à 8 m | Plein fer | 2 cm de côté | 4 cm | 6 cm | 7 cm |
| --- | --- | --- | --- | --- | --- |
| Angle de départ, geste parfait | 0° | 22° | 39° | 68° | Pas chassée |
| Boule chassée, avec 35 ms d'erreur | 55 % | 54 % | 48 % | 39 % | 34 % |

Largeur du vert de la ligne au fer, en part de la jauge entière :

| À 8 m | Plein fer | 2 cm de côté | 4 cm | 5 cm | 6 cm et plus |
| --- | --- | --- | --- | --- | --- |
| **Pointeur** | 4,3 % | 3 % | 1,7 % | 1,1 % | 0,6 % |
| **Milieu** | 6,2 % | 4,3 % | 2,4 % | 1,5 % | 0,8 % |
| **Tireur** | 7,5 % | 5,3 % | 3,2 % | 2,1 % | 0,9 % |

Le vert de la force change peu jusqu'à 4 cm, puis rétrécit aussi : 5,9 % plein fer et 3,7 % à 6 cm pour le Milieu.

Boules chassées, tableau plus haut : au fer, même joueur simulé que plus haut, 1 500 tirs par case. « Chassée » compte aussi les boules parties dans une autre direction que prévu. À confirmer en jouant.

- **Un tir un peu court touche souvent au rebond**, mais pas toujours : voir [Assurer au rebond](#assurer-au-rebond).
- **Rater coûte cher** : un trou sort du terrain dans plus de neuf cas sur dix.
- **L'impact porte** : plein fer, la boule tirée sort du terrain ou recule de plus de 5 m. Tous tirs réussis confondus, à 7, 8 et 9 m, elle recule de plus de 3 m ou sort 7 fois sur 10. Une boule touchée de haut ou de biais recule moins. La tireuse est freinée par son effet rétro.
- **Un tir parfait donne un [carreau](#beaux-coups) environ deux fois sur trois, sinon presque toujours un palet** (Julian, 25 décembre 2026). Après le choc, la tireuse retombe et son effet rétro mord ou glisse, selon le grain du gravier à cet endroit (`bite`). S'il glisse, elle repart avec un peu de vitesse en plus, 2 m/s au plus, et s'arrête plus loin : 32 à 34 cm ou moins dans neuf cas sur dix.
  - **La boule compte** : plus elle est tendre, mieux elle tient. L'effet mord en entier jusqu'à un grain de 0,16 pour le Pointeur, 0,24 pour le Milieu et 0,34 pour le Tireur, sur une échelle de 0 à 1 où les petits grains sont les plus fréquents (`hold`).
  - **Rien ne l'annonce et rien n'est tiré au sort** : même geste, même sol, même endroit, même résultat. Un centimètre plus loin, il peut être différent.
  - Toucher la boule n'est ni plus dur ni plus facile, et le vert ne change pas. Un tir qui touche le sol avant la boule n'est pas concerné : son effet est déjà dépensé.

| Boules chassées au fer : part de carreaux / de palets | Pointeur | Milieu | Tireur |
| --- | --- | --- | --- |
| Geste parfait, de 6 à 9,40 m | 61 / 36 % | 66 / 30 % | 74 / 21 % |
| 15 ms d'erreur, à 6,25 m | 5 / 24 % | 9 / 29 % | 18 / 28 % |
| 25 ms d'erreur, à 6,25 m | 2 / 15 % | 4 / 19 % | 9 / 20 % |
| 15 ms d'erreur, à 8 m | 3 / 18 % | 4 / 21 % | 11 / 27 % |
| 25 ms d'erreur, à 8 m | 2 / 10 % | 2 / 13 % | 6 / 17 % |

Distances mesurées depuis le centre du rond, boule isolée, sol plat, 600 tirs par case pour un geste parfait et 1 500 pour les autres. À 6,25 m avec une erreur, mesuré avec #170 ; le reste, avant #491 : avec une erreur, le Tireur fait depuis jusqu'à 3 carreaux de moins sur 100 boules chassées. Avant #323, un geste parfait donnait toujours un carreau, et avec 15 ms d'erreur, le Tireur en faisait 54 % à 6,25 m et 21 % à 8 m. À confirmer en jouant.

- **Une boule nulle reste visible hors du terrain** jusqu'à la mène suivante (au tir de précision, jusqu'au tir suivant), sans anneau de couleur. Le cochonnet sorti aussi, sauf après un jet raté : il est ramassé.
  - Elle ne repasse jamais la ligne. Les bordures lui rendent au plus 25 % de sa vitesse et 0,8 m/s. Sortie de justesse, elle roule jusqu'à être tout entière dehors. En l'air au-delà des bordures, elle retombe à leur pied.
  - **La boule tape la bordure là où on la voit**, et le bruit part à cet instant (`boards` dans `lib/maps.mjs`, `boardsOf`). Une mène sur deux, les bordures tournent avec le décor. Distance entre la ligne et la face de la bordure :

    | Terrain | Côtés | Derrière le premier rond | À l'autre bout |
    | --- | --- | --- | --- |
    | Vieux-Port, jour et nuit | 60 cm | 1,13 m | 1,05 m |
    | Parc du Candou | 60 cm | 1,03 m | 1,04 m |
    | Terrain vague | 56 à 66 cm selon la planche | 1,16 m | 1,08 m |
    | La Ciotat | 55 cm | 1,11 m | 1,11 m |
    | Pastaga Masters | 71 cm | 1,21 m | 1,21 m |

  - Elle ne touche ni les boules en jeu ni le cochonnet, et ne compte pas. Entre elles, les boules nulles se poussent pour ne pas se chevaucher.
  - Le lancer dure jusqu'à son arrêt, au plus 2 s après celui des autres boules. Dehors, elle freine 1,8 fois plus fort.
- **Intention d'équilibre** : tirer doit payer pour un joueur précis qui choisit bien sa cible, et perdre pour qui tire sur tout. Cet équilibre n'a été mesuré qu'avec des joueurs simulés. Il reste à confirmer en jouant.

#### Assurer au rebond

Arrêter la force avant le vert, c'est **assurer** : la boule tombe devant la cible et peut la chasser au rebond, si la ligne est droite. Le rebond n'est pas toujours fiable, et au fer, dans les deux verts, reste le tir qui réussit le plus (Julian, 25 décembre 2026).

- **Le rebond** : 18 % de la vitesse de chute en moyenne (`hop`). Plus la boule arrive vite, plus elle rebondit haut. Le grain du gravier le change de 130 % au plus (`skid.lift`), le tourne de 0,03 rad (1,7°) au plus (`stray`), et un caillou sous la boule l'envoie encore plus haut (`stone`). Un sol dur aussi. Sommet courant du premier rebond à 8 m, au Vieux-Port : 8 cm, et 16 cm ou plus une fois sur dix.
- **Trop haut, il change tout** : la boule passe au-dessus de la cible, ne prend que le dessus (une [casquette](#beaux-coups)), ou va frapper une autre boule derrière.
- **Rien n'est tiré au sort** : même geste, même sol, même endroit, même rebond.
- **Le vert ne compte pas sur la chance** : il s'arrête là où même un rebond assez haut touche encore (`sure`, 36 %). Dans le vert, une ligne parfaite chasse la boule 96 fois sur 100 ou plus, sur tous les terrains.

Boule chassée par un Milieu, ligne parfaite, force juste avant le vert (jusqu'à 10 % de la jauge), 600 tirs par case :

| Cible à | Le Vieux-Port | Parc du Candou | Le terrain vague | La Ciotat | Pastaga Masters |
| --- | --- | --- | --- | --- | --- |
| 6 m | 75 % | 77 % | 62 % | 38 % | **96 %** |
| 8 m | 68 % | 72 % | 60 % | **32 %** | **90 %** |
| 9 m | 64 % | 69 % | 55 % | **31 %** | **89 %** |

Avec une erreur sur chaque jauge, en visant le milieu du vert (« au fer ») ou 2,5 % de jauge avant le vert (« court »), au fer / court :

| Erreur, cible à | Le Vieux-Port | Parc du Candou | Le terrain vague | La Ciotat | Pastaga Masters |
| --- | --- | --- | --- | --- | --- |
| 15 ms, 8 m | **93** / 65 % | **94** / 69 % | **91** / 58 % | **89** / 36 % | **96** / 87 % |
| 25 ms, 8 m | **69** / 54 % | **70** / 57 % | **67** / 50 % | **62** / 28 % | **72** / 67 % |
| 35 ms, 8 m | 48 / 44 % | 49 / 45 % | **46** / 40 % | **42** / 22 % | 52 / 51 % |
| 50 ms, 8 m | 29 / 28 % | 28 / 29 % | 27 / 27 % | **25** / 17 % | 34 / 34 % |
| 35 ms, 9 m | 29 / 31 % | 30 / 32 % | 28 / 28 % | 23 / 20 % |

Tirer court ne coûte donc presque rien à une main peu sûre, de loin, sur un sol tendre, mais ne bat plus nettement le double vert. À La Ciotat, le sol dur en fait un mauvais calcul. **Au Pastaga Masters, le gravillon retient la boule** : tirer court n'y coûte presque rien. Avec une autre boule 60 cm derrière la cible, un tir assez court (29 % de demi-jauge sous la force parfaite) chasse la cible 57 fois sur 100 au Vieux-Port, passe par-dessus 27 fois, prend l'autre boule 10 fois et fait casquette 4 fois. À confirmer en jouant.

### Raspaille

**Tirer court** : au fer, on pose le repère 2 ou 3 m avant la boule. Elle tombe là, rebondit, roule et va toucher sa cible. C'est la raspaille du jeu. Il n'y a plus de bouton à part (Julian, 29 décembre 2026) : viser court faisait déjà mieux. Le jeu ne dit jamais où poser le repère.

- **Le geste est plus facile** : la jauge suit le [point de chute](#plus-cest-proche-plus-cest-simple), pas la boule visée. Vert de chaque jauge, en part de la jauge entière (direction, longueur) :

| La boule tombe à | 6 m | 7 m | 8 m | 9 m | 10 m |
| --- | --- | --- | --- | --- | --- |
| **Pointeur** | 5,1 et 4,7 % | 4,7 et 4,5 % | 3,9 et 3,9 % | 2,8 et 3,1 % | 2,1 et 2,2 % |
| **Milieu** | 7,1 et 6,7 % | 6,4 et 6,6 % | 5,6 et 5,5 % | 3,9 et 3,9 % | 3 et 3,1 % |
| **Tireur** | 8,6 et 8,2 % | 8,1 et 8 % | 6,9 et 6,8 % | 4,9 et 5 % | 3,6 et 3,8 % |

- **Le risque est dans le sol** : le [rebond](#assurer-au-rebond) passe parfois par-dessus, puis le gravier dévie la boule et les cailloux la font sauter. Même un geste parfait rate souvent. Le vert ne compte pas ces risques.
- **Une boule sur le passage**, entre la chute et la cible, est emportée ou l'arrête, même si c'est la sienne. Avant la chute, elle passe par-dessus.
- **Presque jamais de carreau** (Julian, 29 décembre 2026) : en roulant, la boule perd son effet rétro, et suit sa cible après le choc au lieu de prendre sa place (`shot.run`). L'effet commence à 30 cm de roulade et il est complet à 1 m. Mesuré : 0,5 % des tirs environ, 1,4 % au plus. Plus près que 30 cm, rien ne change.
- **Rien n'est tiré au sort** : même geste, même sol, même endroit, même résultat.
- **Intention d'équilibre** : c'est l'arme de celui qui tire de loin sans en avoir la main. De près et pour une main sûre, le plein fer reste meilleur, et lui seul donne des carreaux.

**Un Pointeur qui tire à 10 m**, moyenne des cinq terrains, 1 500 tirs par case :

| Erreur sur chaque jauge | Plein fer | 1 m avant | 2 m avant | 3 m avant | 4 m avant |
| --- | --- | --- | --- | --- | --- |
| 20 ms | 24 % | 28 % | **37 %** | **36 %** | 28 % |
| 35 ms | 10 % | 17 % | 24 % | **26 %** | 23 % |

**Le terrain change tout.** Milieu, cible à 8 m, 2,50 m avant, 600 tirs par case :

| Erreur sur chaque jauge | Aucune | 20 ms | 35 ms | 50 ms |
| --- | --- | --- | --- | --- |
| **Vieux-Port** | 51 % | 42 % | 36 % | 28 % |
| **Parc du Candou** | 72 % | 62 % | 49 % | 36 % |
| **Le terrain vague** | 35 % | 33 % | 26 % | 23 % |
| **La Ciotat** | 65 % | 53 % | 41 % | 32 % |
| **Pastaga Masters** | 49 % | 46 % | 33 % | 29 % |

**Le danger pour ses propres boules**, avec une boule à soi 60 cm devant la cible, Milieu à 8 m et 35 ms, 1 000 tirs par case :

| Sa boule | Cible chassée, plein fer / 2,50 m avant | Sa boule perdue, plein fer / 2,50 m avant |
| --- | --- | --- |
| En plein passage | 36 % / 10 % | 1 % / 41 % |
| 6 cm de côté | 37 % / 23 % | 1 % / 34 % |
| 15 cm de côté | 37 % / 41 % | 1 % / 15 % |

À confirmer en jouant.

## Boules

Le rôle fixe le poids, la taille et le comportement de la boule. Un [échange de rôles](#rôles) en cours de partie la change donc aussi, à la mène suivante. La [série](#niveaux-et-collection-de-boules) choisie par le joueur ne change que son aspect.

| Profil | Masse | Diamètre | Caractère |
| --- | --- | --- | --- |
| **Pointeur** | 730 g | 73 mm | Accroche plus, roule moins loin |
| **Milieu** | 710 g | 74 mm | Référence, vert de la force centré au point, un peu à gauche au tir |
| **Tireur** | 690 g | 75 mm | Part plus vite à effort égal, rebondit moins, reste plus près de l'impact au tir |

Pour le Milieu, le dosage qui envoie la boule exactement au point visé est toujours au milieu de la jauge. Au tir, le vert montre ce qui chasse la boule, et la marge est plus grande du côté faible : à 8 m, son centre est à 46 % de la jauge.

Les valeurs physiques sont dans `kits` (`lib/physics.mjs`).

## Bruits et aspect des boules

Les bruits du jeu et l'aspect des boules suivent de vrais modèles. Ils ne changent ni les règles ni les trajectoires.

**Références**

- Règlement FIPJP : boule de 70,5 à 80 mm et de 650 à 800 g, avec la marque, le modèle, le poids et un numéro de jeu gravés, et des stries de 1 mm de profondeur au plus. But de 30 ± 1 mm et de 10 à 18 g. Sources : [agrément des boules](https://fipjp.org/images/pdf/2023/reglement_agrement_boulesF.pdf), [boules et buts](https://petanque-lavernose-lacasse.kalisport.com/public/6804/upload/files/bloc-lien/118/reglement-boules-buts-cercles-de-jeu-tenues_1.pdf).
- **OBTUS Match Hic** : d'après l'[Obut Match IT](https://www.obut.com/en/match-it-striation-0.html), inox satiné.
- **OBTUS Match++** : d'après l'[Obut Match+](https://www.obut.com/en/match-plus-striation-0.html), acier au carbone. Son noir satiné s'use et laisse voir le métal.
- **OBTUS APX** : d'après l'[Obut ATX](https://www.obut.com/en/atx-striation-0.html), inox à finition or satiné.
- Les quatre autres séries n'ont pas de modèle précis : plastique de plage, chromées de loisir, acier rouillé, or poli.

- Le satiné, les traits de polissage croisés, la gravure penchée et les stries suivent les photos d'Obut. Chaque boule a quatre faces marquées. Celles du **Pointeur** sont striées : un cercle creusé entoure chaque face, sauf sur les boules de plage, striées pour tous les rôles.
- **La marque est OBTUS**, sauf sur les quatre séries de [MS PASTAGA](#latelier-des-boules), jamais un vrai nom ni un vrai logo (`lib/obtus.mjs`, `lib/ms-pastaga.mjs`). Le logo reprend les hautes lettres du logo actuel ; l'ancien ovale est réservé aux vieilles boules du papé.
- **Le cochonnet est une bille de hêtre peinte et mate** (`jackSkin`, `lib/jack-skin.js`), sans aucun reflet du soleil : veines du bois sous la peinture, poussière, quelques éclats où le bois apparaît. Le dessin est imprimé trois fois autour. Celui de départ est [tout pourri](#cochonnets-à-gagner) : sous ses plaques on voit sa première couche, claire, car le bois nu se confondrait avec le sol. De loin, on voit la couleur. Le dessin se lit de près, surtout sur le cochonnet en main, sur ordinateur. Sa taille et sa physique n'en dépendent pas.
- Les vignettes de `public/boules`, boules et cochonnets, sont dessinées avec les mêmes textures. Après un changement d'aspect, relance `node scripts/vignettes.mjs`.

**Bruits du lancer** (#71, #121)

Les boules se font entendre au contact, puis en roulant. Une touche douce au point, un tir de biais et un carreau de face n’ont pas la même attaque. Le gravier réagit dès le choc entre boules. La bordure garde son propre bruit de planche.

Le moteur (`simulate` dans `lib/physics.mjs`) mesure les vitesses en m/s. Le son suit l’action à l’écran, y compris le ralenti. `contactTrack` dans `lib/contact-track.mjs` prépare les prises à partir du film du lancer. Les contacts avec les cailloux et les frottements ne changent ni les trous, ni les caméras, ni le score.

| Contact | Ce qu’on entend |
| --- | --- |
| Boule contre boule | La vitesse de rapprochement des centres doit dépasser 0,1. Sous 1,1, une touche douce suffit. À partir de 1,1, l’acier et le sol se mêlent. Plus le choc est oblique, plus le frottement prend de place. |
| Carreau | Le premier choc entre boules bénéficie d’une attaque plus forte. La prise d’acier dépend du terrain et de la variante, comme pour un tir ordinaire. Le fond baisse davantage. |
| Tir au bouchon | Au-delà de 0,1, le bois et l’acier claquent ensemble. Les contacts contre le but à moins de 19 ms du dernier bruit de buis ne le répètent pas. |
| Bouchon lancé | Chute légère et grain du sol, puis petits frottements. Comme pour une boule, la vitesse verticale de chute doit dépasser 0,95 pour entendre la retombée. |
| Boule au sol | En Pointer et Rouler, ou sous 4,5 m/s de vitesse verticale, chute courte. Dès 4,5 m/s, la Portée utilise une chute ou une portée plantée sur tous les sols. Les tirs sur stabilisé utilisent la chute. Pour un tir sur gravier ou en salle à partir de 4,5 m/s, le fichier de chute du sol est joué entier. |
| Caillou | Quand le moteur calcule un choc sur un caillou dans `tumble`, on entend son impact. Le frottement est bref en cas d’arrêt net. Sur une déviation, la boule continue de rouler dans sa nouvelle direction. |
| Planche | Au-delà de 0,5 vers la face heurtée, quatre prises dehors, une au Masters. Le but sonne plus haut que la boule. |

**Ce qui change avec le geste**

- **Acier.** L’angle est celui de la vitesse relative avant le choc avec la ligne des centres, 0° pour un choc de face. Pour la touche douce, le gain vaut `(0,12 + 0,20 × √(v / 1,1)) × (1 − 0,17 × sin(angle))`. Pour les autres chocs, on borne `p = v / 10,27` entre 0 et 1,25 et `b = (sin(angle) − 0,1) / 0,83` entre 0 et 1. Le gain de base vaut `1,19 × p^0,68 × (1 − 0,27 × b)` sur le carreau et `1,04 × p^0,68 × (1 − 0,27 × b)` sinon. L’attaque principale en prend une part `1 − 0,54 × b`, l’attaque fine une part `0,68 × b` avec 0,9 ms de retard. Le filtre monte de 2 950 à 18 350 Hz. La vitesse de lecture dépend aussi du jeu de boules lancé, avec un facteur 0,97 pour le Pointeur, 0,99 pour le Milieu, 1 pour le Tireur.
- **Retombées.** La force du son dépend de la vitesse verticale et le timbre de la part de vitesse horizontale. Dans les 135 premières ms après le choc d’acier, le gain de la retombée d’une boule est multiplié par 0,37, puis par 0,68 jusqu’à 250 ms. Dans les 95 ms suivant une autre retombée de boule, il est multiplié par 0,54. Les facteurs après contact du but (0,52 pendant 40 ms) et sur caillou (0,53 pendant 50 ms) se cumulent avec les précédents.
- **Portée plantée.** Le jeu additionne la distance horizontale de la boule lancée après la chute, par pas de 1/120 s dont les deux extrémités ont le centre sous 39 mm. En dessous de 37 cm de roulade et dès 4,5 m/s de chute, le son est plus mat (filtre à 4 100 Hz au lieu de 9 800). Le grain de la chute et le roulement passent de 10 % du gain jusqu’à 10 cm de roulade à 100 % dès 70 cm, progressivement entre les deux. Les rebonds réels restent audibles.
- **Buis.** Le gain du choc vaut `0,84 × √min(1, v / 10)`. Pour le but qui tombe, il vaut `0,44 × min(1, v / 5,15)^0,96` multiplié par le niveau de chute du terrain. Le grain suit 4 ms plus tard.
- **Planche.** Avec `f = min(1, v / 7)`, le gain vaut `0,9 × f^0,6` pour la boule et `0,35 × f^0,6` pour le but. Filtre à `3 000 + 17 000 × f` Hz et vitesse de lecture multipliée par 1,6 pour le but.

**Roulement et terrains**

Le frottement est échantillonné à partir de 80 ms après le premier contact sonore, toutes les 87 à moins de 115 ms sur gravier, 51 à moins de 79 ms ailleurs. Sur 18 ms à l’écran, le jeu retient la boule la plus rapide au-dessus de 0,36 m/s, avec le centre au plus à 42 mm du sol aux deux instants. Le but a son propre frottement au-dessus de 0,38 m/s, sous 17,5 mm. Un objet déjà sorti au début du pas ne frotte plus. Dans les 130 ms avant un arrêt net sur caillou, aucun nouveau frottement de boule ne démarre.

Les coefficients suivants modulent les prises avant le [mixage général](MISE-EN-SCENE.md#son). Les vitesses sont des facteurs de lecture.

| Terrain | Grain | Niveau du grain | Vitesse du grain | Vitesse des retombées | Niveau de roule | Niveau des chutes |
| --- | --- | --- | --- | --- | --- | --- |
| Vieux-Port | Quai | 0,34 | 1,04 | 1 | 0,089 | 0,95 |
| Vieux-Port de nuit | Quai | 0,25 | 0,93 | 0,97 | 0,107 | 0,95 |
| Candou | Terre | 0,305 | 0,77 | 0,86 | 0,064 | 0,85 |
| Terrain vague | Quai | 0,42 | 0,78 | 0,92 | 0,126 | 1,10 |
| La Ciotat | Terre | 0,14 | 1,23 | 1,16 | 0,057 | 1,19 |
| Masters | Concassé | 0,32 | 0,84 | 0,83 | 0,073 | 0,78 |

- Au Vieux-Port, le frottement passe de la terre au gravier sur les sept taches, avec une transition de 11,5 cm centrée sur leur bord. La même position sert au dessin et au son. À La Ciotat, le stabilisé est le même sur toute la piste.
- Au terrain vague, le grain est multiplié par 1,18 sur plaque dure, 0,65 en zone meuble et 0,36 dans l’herbe. Pour le gain de chute d’une boule, les facteurs sont respectivement 1,19, 0,68 et 0,45. En Pointer, la première chute de boule à 4,5 m/s ou plus reprend l’attaque B (`gravier1`) dans les quatre variantes, avec des frottements différents.
- Les cailloux dans un rayon de 31 cm renforcent le grain selon leur distance et leur rayon, jusqu’à +65 %. À moins de 10,8 cm d’un caillou, le gain de roule est multiplié par 1,67.
- La variante de départ (A, B, C ou D) suit le reste de la division par quatre de la somme du numéro du lancer et de la graine du sol (0 sans graine). La visée latérale et l’écart de direction font aussi varier la lecture. Le même lancer retrouve ses variantes au ralenti. La planche garde son tirage indépendant.

**Chargement et autres bruits**

Les 71 prises de `public/sons/contacts-1.wav` sont indexées dans `lib/contact-takes.mjs`. Elles reprennent les chocs de Paris et de Royan, des chutes, des frottements, le bois de Boulogne et les prises de salle. Le buis est une approximation. Les boutons, les points et les [réactions](#chat-et-réactions) gardent `bois.wav`. En main, le joueur frappe deux fois ses boules à 0,35 s d’intervalle, gains 0,16 et 0,11, filtres à 6 000 et 5 000 Hz. Le [geste du lanceur](#le-lanceur) conserve ses trois semelles par sol, ses trois polos et ses deux souffles.

Pendant le chargement ou si une prise manque, `fx` dans `lib/sound.mjs` garde les anciens sons pour les chocs, chutes et planches. Les cailloux et la roule séparée attendent la banque. Pour ce secours, `f = min(1, v / 7)`. Le choc ordinaire utilise `0,85 × f^0,7`, le carreau `carreau.wav` au gain 1 et le but touché `bois.wav` à × 1,9 au gain `0,6 × √f`. Le pointage vaut `0,7 × f^0,7` sous 4,5 m/s et `0,8 × f^0,7` à partir de 4,5 en Pointer et Rouler. Les autres chutes de boule dès 4,5 utilisent la portée à `f^0,6`. Le but qui tombe utilise le pointage à × 1,45 au gain `0,3 × f^0,7`. Les prises jouées par `play`, planches comprises, varient de × 0,97 inclus à × 1,03 exclu. Sans aucune prise prête, le bruit est omis.

**Sources**

| Prise | Auteur | Licence | Instants utilisés |
| --- | --- | --- | --- |
| [Pétanque, 7 rue Guynemer, Paris](https://archive.org/details/aporee_62256_71654) | thomasmartinnutt | Domaine public | Chocs 6:21,2, 6:57,6, 5:25,4, 5:09,0, 0:21,3 ; chutes 6:22,4, 3:08,7, 7:13,2 |
| [Partie de pétanque à Royan](https://freesound.org/people/felix.blume/sounds/135861/) | felix.blume | CC0 | Chutes 0:48,9, 0:28,9, 1:53,0 ; choc 1:34,1 |
| [Boulogne-sur-Mer](https://archive.org/details/aporee_67001_77525) | Jean-François Cavro | Domaine public | 5:35,4 |
| [Cigales, Docks de Marseille](https://archive.org/details/aporee_73055_85286) | Jean-François Cavro | Domaine public | 4:22 à 4:59 |
| BigSoundBank : [chute de pierres](https://bigsoundbank.com/fall-of-stone-s1022.html), [pas sur graviers](https://bigsoundbank.com/footsteps-on-gravels-2-s1117.html), [pelle](https://bigsoundbank.com/sound-1305-dig-with-a-shovel.html) | Joseph Sardin | CC0 | |
| [Pas sur le gravier, parc d'Ueno](https://archive.org/details/aporee_71445_83354) | Flavien Gillié | Domaine public | Semelles sur gravier 0:14,7, 0:29,9, 1:23,3 |
| [SSE Library: Footsteps](https://archive.org/details/SSE_Library_FOOTSTEPS), pas sur un chemin de terre | Bibliothèque SSE | CC0 | Semelles sur stabilisé 0:04,6, 0:11,5, 0:04,0 |
| [The Designer's Choice, Swooshes](https://archive.org/details/Designers-Choice-Collection-Swooshes), tissu | Nicholas A. Judy | CC0 | Polo 0:00,3, 0:01,9, 0:04,3 |
| [The Designer's Choice, Human](https://archive.org/details/Designers-Choice-Collection-Human), respiration et soupir | Nicholas A. Judy | CC0 | Souffles 0:01,8 et 0:00,2 |

- Les chocs en main combinent plusieurs enregistrements. Pour l’acier en jeu, la banque reprend ces chocs et les réflexions des prises de salle. Le geste du lanceur utilise des prises nettoyées, coupées et mises au même niveau.
- **Choc sec et plein, sans tintement ajouté.** La version avec un tintement sonnait « casserole » (Julian, 23 décembre 2026). Plus de 90 % de l’énergie passe dans les 15 premières millisecondes du fichier de secours `carreau.wav` et des cinq chocs en main. Cette proportion ne vaut pas pour les onze chocs propres aux terrains, qui contiennent aussi le bruit du sol ou de la salle.
- **Sur gravier, garde les prises générées entières** : coupées ou superposées, elles sonnaient « pistolet » (Julian, 26 décembre 2026). Il les trouve bien meilleures que les anciennes, mais encore perfectibles (#32). Un gravier calculé sonnait faux aussi.
- **Image du carreau, sur toutes les maps** : ralenti bref, éclair, anneau au sol et étincelles en moins d'une demi-seconde, légère secousse de la caméra, fond très atténué et vibration du téléphone s'il le permet. Pas de secousse ni d'étincelles si les animations sont réduites.
- La foule et ses réactions sont décrites dans [MISE-EN-SCENE.md](MISE-EN-SCENE.md#son).
- Une boule lancée tourne vers l'arrière jusqu'au sol, puis roule. Cet effet est seulement visuel.

## Ordis

- Un ordi suit les mêmes règles et la même physique qu'un joueur, avec une erreur aléatoire de visée et sur chaque jauge.
- Chacun a [sa tête](#chacun-sa-tête), toujours la même. Elle ne change rien à son jeu.
- **Au [tournoi à deux](#tournoi-à-deux)**, cinquante ordis ont chacun leur niveau et leur façon de jouer. Tout ce qui suit décrit les autres parties.
- **Trois niveaux** : **Apéro** pour débuter, **Club** par défaut, **National** pour les bons joueurs. Tous les ordis d'une partie ont le même. Le niveau change leur précision et la qualité de leurs choix, jamais les règles, la physique ni leurs boules.
- Le niveau se choisit avant la partie : hors ligne, dans les réglages repliés sous les équipes, ou en ligne par le capitaine quand il complète les places libres. Il tient jusqu'à la fin, revanche comprise. L'appareil retient le dernier choisi. Le menu de la partie le rappelle.
- **L'ordi qui remplace une personne** (absente, partie ou hors temps) joue toujours au niveau Club, quel que soit le niveau choisi, sauf en [mode enfant](#ladversaire), qui a son propre ordi. Pour une personne absente ou hors temps, c'est une boule [moyenne](#temps-pour-jouer), sans coup d'éclat. Une partie commencée avant ce choix continue au niveau Club.
- **L'ordi choisit son lancer selon la distance** (Julian, 25 décembre 2026 : « Ils doivent savoir jouer »). Il estime ses chances avec chaque lancer à partir de ses propres erreurs, de la distance et de ce qui est visible au sol (`lib/plan.mjs`). Il suit donc les mêmes règles de difficulté que les joueurs, sans information cachée.
  - **Pointer** : il prend le geste qui a le plus de chances de finir plus près que la boule adverse, ou à moins de 30 cm du but s'il a le point ou si personne n'a joué. Une boule sur le passage ou des cailloux font baisser « Pointer » et « Rouler ». Un National porte donc par-dessus une boule quand le but est à 6 m, et ne porte plus à 10 m.
  - **Rouler** : seulement sur un sol lisse (ondulations de 3 % au plus, sans pente ni zones : parc du Candou, La Ciotat et Pastaga Masters) et sans boule sur le passage. Un National n'y pense jamais : ce n'est pas un coup de champion.
  - **Tirer** : quand la meilleure boule est adverse, il compare ses chances de la chasser, multipliées par ce qui suit, à celles de reprendre le point en pointant. Ce qui suit vaut 1 si une boule à lui prend alors le point, sinon ses chances de le prendre avec la boule d'après, et 0 s'il n'en a plus. L'équipe annonce alors « on tire ». Le Pointeur ne tire jamais, et les autres se retiennent parfois, selon le tableau. Si une personne a choisi pour lui, l'ordi suit ce choix.
  - **[Tirer court](#raspaille)** : 2,50 m avant la boule (`short`, `lib/plan.mjs`), si le passage est libre, si cela touche plus souvent que le plein fer, donc surtout de loin ou pour une main peu sûre, et s'il a la place de tomber à 3 m au moins. Même alors, il ne le fait qu'une partie du temps, selon le tableau. Il en tient compte pour décider de tirer.
  - **Il se trompe parfois** (`misread`) : il prend le deuxième meilleur geste, tire ou se retient à tort, ou ne voit pas ce qui bloque un tir court.
- Il choisit sa donnée pour finir près du but sur un sol plat, à l'écart du tableau près, et ne tient pas compte des ondulations. Il corrige une part de la vitesse et de la pente du terrain, selon son niveau. Au terrain vague, à cause du trou, il cherche la meilleure donnée en neuf essais. Mesuré sur 50 parties en tête-à-tête par niveau, le but s'arrête dans le trou à 4 % des mènes : la moitié des boules pointées par les ordis y finissent à 69 cm du but au plus à l'Apéro, 34 au Club, 60 au National, et 2 % au plus sortent. Son écart sur la jauge suit la vitesse de l'aiguille : plus grand en portée (1,25 / 0,9). Il pose sa visée d'un coup.

| | Apéro | Club | National |
| --- | --- | --- | --- |
| Écart maximal sur chaque jauge, au point | 18 % | 9 % | 7 % |
| Écart maximal sur chaque jauge, au tir | 21 % | 13 % | 11 % |
| Écart maximal du point visé, Pointeur puis les autres | 26, 33 cm | 14, 18 cm | 10, 13,5 cm |
| Il se trompe de choix (`misread`) | 38 % | 15 % | 4 % |
| Il ose un tir qui vaut le coup, Tireur puis Milieu (`shoot`) | 65 %, 40 % | 95 %, 80 % | Toujours |
| Il pense à Rouler sur un sol lisse (`low`) | 60 % | 40 % | Jamais |
| Il tire court quand cela touche plus souvent que le plein fer (`roll`) | 30 % | 35 % | 45 % |
| Distance où il veut le cochonnet (`long`) | Au hasard | 8,1 m | 8,5 m |
| Part de la vitesse et de la pente du terrain qu'il corrige au point (au parc du Candou, à La Ciotat et au Pastaga Masters, la vitesse et le rebond ; au terrain vague, le sol penché et [le trou](#le-trou-du-terrain-vague), jamais les zones ; rien à corriger au Vieux-Port) | 40 % | 70 % | 90 % |

L'écart de jauge est une part de la demi-jauge. L'écart du point visé vaut à 8 m et suit l'[effet de la distance](#plus-cest-proche-plus-cest-simple) : un ordi aussi est plus précis de près.

**Repère d'équilibre**, en 13, en tête-à-tête : parties gagnées par un joueur simulé contre les ordis, selon son erreur type sur chaque jauge. Il juge la roulade à 12 % près, connaît la vitesse du terrain, pose sa visée à la main et choisit ses lancers comme un ordi Club (80 parties par case, donc à 11 points près, mesuré avant le nouveau sol de La Ciotat, #569, et avant #132). « Avant » : ordis d'avant #395, mêmes jauges. À confirmer en jouant.

| Avant / maintenant | Apéro, à 60 ms | Club, à 35 ms | National, à 25 ms | Club, à 20 ms | National, à 20 ms |
| --- | --- | --- | --- | --- | --- |
| Le Vieux-Port | 90 / 88 % | 65 / 39 % | 48 / 40 % | 96 / 90 % | 65 / 51 % |
| La Ciotat | 90 / 76 % | 45 / 25 % | 19 / 13 % | 90 / 86 % | 43 / 33 % |

- **Contre les ordis d'avant**, à niveau égal, les nouveaux gagnent 77 % des parties au Club, 61 % au National et 62 % à l'Apéro (300 parties par niveau, de 1 à 3 par équipe, Vieux-Port et La Ciotat, avec un cochonnet voulu 30 à 40 cm plus loin). Le National vise un peu moins juste qu'avant (7 % au lieu de 6 au point, 11 au lieu de 10 au tir) pour rester battable : à précision égale, il gagnait environ 80 % des parties.
- **Entre eux**, les niveaux restent bien séparés : au Vieux-Port, un Club bat un Apéro presque toujours, un National bat un Club environ 9 fois sur 10.
- Écart médian au but en « Pointer », but entre 6,7 et 9,3 m : environ 50, 29 et 24 cm (moins de 700 lancers par niveau, avant #132).

- Quand des ordis complètent les équipes, ils prennent les [rôles](#rôles) encore libres.
- **L'ordi choisit où lancer le cochonnet** (`jackWish`), à 40 cm près : 8,1 m au Club, 8,5 m au National. L'équipe qui ouvre la mène gagne à le lancer loin, car on lui répond par un tir ou une portée, durs de loin : entre ordis National, elle gagne 38 à 40 % des mènes à 6,6 m et 43 à 52 % à 9,6 m. Un Apéro n'en a pas idée : au hasard entre 6,7 et 9,3 m.
  - **Il s'adapte à ce qu'il a vu dans la partie**, comme tout le monde peut le voir dans les stats : 60 cm plus loin si l'équipe adverse réussit plus de 60 % de ses tirs (4 tirs au moins), 1,50 m plus près si la sienne pointe nettement moins bien, avec un écart moyen 1,3 fois plus grand (6 boules pointées au moins par équipe). Perdre de près coûte moins de points.
  - Le score ne change pas son choix. Il ne tient pas compte du sol, qui déplace encore le cochonnet.
  - Il se trompe ensuite de 1,2 m au plus (Apéro), 0,7 m (Club) ou 0,35 m (National), et ne vise jamais assez loin pour dépasser 9,4 m avec cette erreur. Il rate environ 6 % de ses jets au Vieux-Port à l'Apéro, et moins de 1 % au Club et au National, et le cochonnet change d'équipe comme pour une personne. Quand il le pose à la main, il suit le même choix, au plus loin 9,75 m.

## Accueil

Deux choix pour jouer, demandés par Julian le 25 décembre 2026 : **Solo** et **Multi**. En dessous, en crème, [**Mon joueur**](#mon-joueur) ouvre la personnalisation. Solo et Multi remplacent chacun le menu par le sien, au même endroit. La flèche, Échap ou la touche retour d'un téléphone Android (navigateurs avec `CloseWatcher`) ramènent aux deux choix. Écrans dans `app/HomeMenu.jsx`.

| Menu | Entrées |
| --- | --- |
| **Accueil** | Solo et Multi, puis Mon joueur, et en petit [L'ardoise du bar](#la-sacoche-lardoise-et-plus-que). |
| **Solo** | Contre les ordis (la partie [hors ligne](#hors-ligne-et-en-ligne)), [Entraînement](#entraînement), [Défi du jour](#défi-du-jour), [Les 100 défis](#les-100-défis), d'où s'ouvre le [tir de précision](#tir-de-précision). |
| **Multi** | Créer un salon, Rejoindre, [Tournoi à deux](#tournoi-à-deux), [Amis](#amis-et-invitations). |

- **« Rejoindre » n'apparaît que si une partie attend des joueurs**, avec leur nombre. Sinon, « J'ai un code » le remplace et ouvre le même écran. L'accueil reçoit déjà la [liste](#parties-en-attente) : cela ne demande rien de plus au serveur.
- **Un chiffre sur « Multi »** compte les parties en attente. Sans partie, un point jaune y signale une demande d'ami.
- **Dans les coins** (Julian, 26 décembre 2026) : à gauche, le profil et l'interrupteur « Enfant », qui ouvre le [mode enfant](#mode-enfant) ; à droite, « Comment jouer », réduit à un point d'interrogation, le son et le plein écran.
- La carte d'une partie en attente et celle de l'installation se montrent seulement sur le premier menu. [Ses propres parties en cours](#reprendre-sa-partie-sur-un-autre-appareil), une invitation d'ami et une nouvelle version se montrent sur les trois, une à la fois, dans cet ordre.
- Après une partie, l'accueil revient au premier menu.

### Installer le jeu

- **Sur téléphone et tablette**, tant que le jeu n'est pas installé, une carte le propose. Fermée, elle revient après 30 jours ; l'icône de téléchargement, en haut de l'accueil, reste. Android installe en un appui quand le navigateur le permet. Sinon, et toujours sur iPhone, le jeu montre les étapes : Partager, puis « Sur l'écran d'accueil ».
- **Dans le navigateur d'une autre appli** (Messenger, Facebook, Instagram…), l'installation est impossible (#409). La carte devient « Passe dans Safari », ou « Passe dans ton navigateur » sur Android. « Ouvrir » y emmène, salon compris. La même proposition est en haut de « Rejoindre un salon », pour changer **avant** de prendre une place.
- Si l'appli ne laisse pas sortir (Instagram, TikTok et Snapchat sur iPhone, ou toujours là après 1,5 s), le jeu montre comment passer par le menu de l'appli, et « Copier le lien ». Fermer ces étapes ramène à « Rejoindre un salon », avec le code, si l'on en venait (#414).
- L'autre navigateur ne connaît pas le joueur : sans compte Google, ce qu'il a gagné dans l'appli n'y est pas.
- Certaines applis ne se reconnaissent pas : les étapes normales disent alors d'ouvrir le jeu dans Safari ou Chrome.

## Hors ligne et en ligne

- **Hors ligne** : [30 s par boule](#temps-pour-jouer), comme en ligne. **Une seule personne joue, à la première place, chez Les Cigales, et des ordis tiennent toutes les autres**, dans son équipe comme en face (Julian, 25 décembre 2026 : « Je ne peux jamais jouer dans les 2 équipes »). Rien à cocher : on ne confie pas sa place à l'ordi, et on ne joue pas à plusieurs personnes sur le même appareil, sauf un enfant et un parent dans le [mode enfant](#mode-enfant). Toucher sa place ouvre le vestiaire, avec son rôle, ses boules et son rond ; en tête-à-tête, où personne n'a de rôle, directement « Ma boule et mon rond ». Les places des ordis ne s'ouvrent pas. La croix d'un ordi retire sa place, pour jouer [à 3 ou à 5](#partie) ; « Ajouter un ordi » la rend. Chaque équipe garde au moins un joueur. Changer de format remet des ordis partout. Avec deux joueurs d'écart, la partie ne se lance pas.
- **Fin de mène** (Julian, 26 décembre 2026) : le même bandeau bleu nuit en bas de l'écran sur tous les terrains, sous les boules vues d'en haut. Une ligne par équipe : les prénoms, « +n » sur fond jaune pour les points de cette mène, et le score en grand juste à côté, dans des lignes fines comme celles du panneau de score. En équipe, une icône à côté des prénoms de son équipe ouvre l'écran des [rôles](#rôles), sans texte : « Continuer » est le seul bouton (Julian, 27 décembre 2026 : changer de rôle arrive une fois par partie au plus). L'icône devient jaune et bat quand un coéquipier propose un échange, avec un message, et se change en sablier quand on attend une réponse. Pas de nom d'équipe. Le prénom du joueur de l'appareil est en vert clair (`--me`), dans sa ligne et sous « Continuer » (Julian, 26 décembre 2026), sauf si plusieurs personnes jouent sur le même écran. En haut, la mène et le score à atteindre, ou la raison quand les points ne suffisent pas à comprendre : « Égalité, personne ne marque », « But nul : 1 point par boule restante ». On n'y ouvre pas le mètre, et on quitte par le menu, en haut de l'écran. Règles dans `lib/pause.mjs`, écran dans `app/Mene.jsx`.
  - **Il reste au moins 3 s** (`leastPause`), mais **« Continuer » répond dès l'affichage** (Julian, 27 décembre 2026) : l'appui compte tout de suite. Dès le premier appui, sans attendre le serveur, le bouton reste enfoncé, pâlit et montre une coche ; les suivants ne font rien. Si tout le monde a appuyé avant, il dit « C'est parti ! », sa jauge se vide vers la gauche, comme celle du ralenti, et la mène suivante s'enchaîne d'elle-même à 3 s. Il n'y a jamais deux jauges à la fois (Julian, 29 décembre 2026). Si l'appui n'a pas pu être envoyé, le bouton redevient « Continuer ». En ligne, c'est le serveur qui compte ces 3 s. La flèche du mode enfant suit la même règle, avec une coche une fois touchée.
  - **Hors ligne**, un seul appui suffit, avant ou après les 3 s.
  - **En ligne, la mène suivante part quand toutes les personnes présentes ont touché « Continuer »**, jamais les ordis : au dernier appui, ou à 3 s s'il est venu avant. Celui qui a appuyé lit « On attend Ludo », ou « On attend les autres » s'il en manque plusieurs, sans jauge. Chaque personne a un rond devant son prénom, dans la ligne de son équipe : une coche verte quand elle a accepté (Julian, 27 décembre 2026 : les prénoms ne sont pas répétés). Un ordi n'en a pas.
  - **Personne ne bloque les autres** : un joueur déconnecté (25 s sans signe de vie) ou parti n'est pas attendu, et la mène part de toute façon **30 s** après le premier qui accepte (`patience`). Le temps restant s'affiche dans le bouton. Tant que personne n'a accepté, rien ne part.
- La suite d'une partie finie est décrite dans [Fin de partie et revanche](#fin-de-partie-et-revanche).
- **Les équipes en ligne sont tirées au sort**, sauf en tête-à-tête. Le tirage se refait à chaque arrivée et à chaque départ avant la partie, avec un joueur d'écart au plus, et tout le monde voit le même dans le salon. Les équipes affichées au lancement sont celles de la partie, revanche comprise. Le capitaine peut refaire le tirage. Pendant ce temps, personne ne change de place.
- **« À la main »**, dans le salon, arrête le tirage. Le capitaine touche un joueur, puis la place où le mettre : libre, il s'y installe ; prise, les deux échangent. Chacun peut aussi passer lui-même à une place libre, et un nouveau joueur prend la première. Le capitaine seul choisit entre « Équipes au hasard » et « À la main ». Un salon ouvert avant ce choix reste à la main.
- Le capitaine peut retirer un joueur.
- **En ligne** : un salon a un code de 6 caractères et un capitaine, qui lance la partie. La revanche se décide à tous. S'il reste des places au lancement, il choisit : **« Jouer sans ordis »**, avec un joueur d'écart au plus et au moins une personne par équipe, ou **« Compléter avec des ordis »**. Aucun nouveau joueur ne rejoint une partie commencée.
- **Rejoindre** se fait par la [liste des parties en attente](#parties-en-attente), le lien, le code ou une invitation d'ami.
- En ligne, chaque boule a **30 s** après la fin de l'animation, [arrêtées pendant la visée](#temps-pour-jouer). Le rond et le cochonnet ont 60 s chacun. Ensuite, l'ordi joue le coup.
- **Absence** (sauf en [mode enfant](#sur-deux-appareils), où la partie attend) : un joueur dont le jeu ne répond plus depuis 25 s (onglet fermé, téléphone en veille) est absent. Son tour ne dure plus que 6 s avant que l'ordi joue. Il garde sa place et reprend la main dès son retour.
- **Qui est vraiment là** : en ligne, chaque joueur peut voir l'état de tous les autres, adversaires en premier. **En ligne** (point vert) : son jeu est connecté. **Déco** : il est absent et l'ordi joue à sa place jusqu'à son retour. **Ordi** (étiquette avec un robot) : aucune personne ne tient cette place. L'état est à côté du prénom. Le salon l'affiche aussi avant la partie. Sur téléphone, les mots « En ligne » sont remplacés par le seul point vert.
- **Pendant la partie, sur téléphone**, la liste est cachée. En équipe, toucher une équipe dans le score montre ses joueurs, un second appui les cache, une équipe à la fois. En tête-à-tête, un point à côté du prénom de l'adversaire suffit : vert en ligne, gris déconnecté. **Un joueur déconnecté s'affiche toujours**, avec « Déco, en attente de reco », jusqu'à son retour. **Sur un grand écran**, la liste reste visible.
- L'état suit la connexion, pas l'attention : un joueur connecté qui ne joue pas reste « En ligne », même si l'ordi joue son coup à la fin de son temps. Le jeu donne un signe de vie toutes les 10 s et l'absence compte 25 s après le dernier : elle s'affiche donc 15 à 25 s après la coupure, même hors du tour de l'absent. Dans le salon, et entre deux mènes tant que personne n'a touché « Continuer », le serveur ne cherche un joueur silencieux qu'une fois par minute : un onglet fermé s'affiche dans le même délai, un téléphone endormi en 85 s au plus. Un retour s'affiche aussitôt.
- **Retour** : rouvrir le lien ou retaper le code dans le même navigateur rend la même place, jusqu'à 8 h après, 30 jours pour un [tournoi à deux](#tournoi-à-deux) en cours. Deux onglets du même navigateur sont le même joueur.
- Un joueur qui quitte la partie avec le bouton libère sa place et est remplacé par un ordi. Si c'est le capitaine, un autre joueur le devient.
- Un coup, une annonce ou une arrivée s'affiche chez les autres dès que le serveur l'a validé.
- Si plus personne n'est présent dans le salon, la partie se fige et reprend au premier retour.
- Tous les joueurs d'un salon voient les mêmes positions et le même score : c'est le serveur qui simule.

### Mettre une partie en ligne en pause

**La partie s'arrête si toutes les personnes sont d'accord, et repart de la même façon** (Julian, 28 décembre 2026). Les ordis n'ont pas d'avis. Règles dans `lib/halt.mjs`, écrans dans `app/Halt.jsx`.

- **Demander** : « Faire une pause », dans le menu de la partie, pendant une mène ou entre deux mènes, que ce soit son tour ou non. Pas avant le lancement ni après la fin.
- **Répondre** : les autres voient « Ludo propose une pause ? », avec « Oui » et « Non », en haut de l'écran. **La partie continue pendant ce temps**, tour compris.
  - Tout le monde dit oui : la pause commence. Si un lancer est en route, on le voit d'abord finir.
  - **Un seul non** suffit : « Julian préfère continuer. » Sans réponse au bout de **30 s** (`askFor`), la partie continue aussi.
  - Le même joueur ne redemande pas avant la boule suivante.
  - Un joueur déconnecté n'est pas attendu. Seul avec des ordis ou des absents, la pause est immédiate.
- **Pendant la pause, plus rien ne bouge** : ni [temps du tour](#temps-pour-jouer), ni ordi, ni mène suivante, ni ralenti, ni échange de rôles. Le chat reste ouvert. L'écran « Pause » montre chaque personne : en pause, prête ou déconnectée.
- **On peut fermer le jeu** : la place reste gardée **8 h** après le début de la pause ou le dernier « Reprendre ». On revient par la carte de l'accueil, le lien ou le code, aussi [sur un autre appareil](#reprendre-sa-partie-sur-un-autre-appareil), et on retrouve la pause.
- **Reprendre** : la partie repart quand toutes les personnes ont touché « Reprendre » et sont connectées. Celui qui doit jouer a un tour entier, 30 s pour une boule, et un vote en cours 5 s de nouveau.
- **Personne ne bloque les autres** : **5 min** (`waitFor`) après le dernier « Reprendre », ceux qui sont prêts peuvent toucher « Reprendre sans attendre ». Le temps restant est dans le bouton. L'ordi joue alors pour les absents, comme d'habitude, et chacun reprend la main à son retour. Sans cet appui, la pause continue.
- **Quitter la partie pendant la pause** compte comme d'habitude, avec une défaite si un point est marqué, **même si les adversaires sont déconnectés** : ils ont fermé le jeu parce que tout le monde était d'accord. Celui qui part n'est plus attendu.
- **Au [tournoi à deux](#tournoi-à-deux)**, la pause vient aussi toute seule dès qu'un des deux est absent, elle dure jusqu'à 30 jours, et « Reprendre sans attendre » n'existe pas. L'écran propose de prévenir l'équipier.
- **Un [enfant dans une partie normale](#un-enfant-dans-une-partie-normale)** n'est pas interrogé : il suit les autres et voit seulement le signe pause. S'il ne reste que lui, un gros bouton lui permet de reprendre. Le [mode enfant](#sur-deux-appareils) n'a pas de pause : rien n'y presse.

### Reprendre sa partie sur un autre appareil

**Les parties suivent le compte Google** (Julian, 28 décembre 2026), en ligne comme contre les ordis : si l'ordinateur s'éteint, on continue sur le téléphone, et inversement. Règles dans `lib/solos.mjs`.

- **À l'accueil**, une carte montre toutes les parties en cours, avec le format, le terrain et le score, le sien en premier. « Reprendre » rend la place, avec ses boules et son rôle. **D'abord la partie en ligne**, où d'autres joueurs attendent, puis les parties contre les ordis, la dernière jouée en premier. Un salon pas encore lancé est annoncé par « Ton salon t'attend ! ». La carte passe avant toutes les autres et se montre sur les trois menus.
- **L'appareil rouvre sur sa propre partie ?** Une fenêtre « Tu as une autre partie » demande laquelle jouer, si l'autre est en ligne ou si on y a joué plus récemment (d'une minute au moins). Celle qu'on laisse attend à l'accueil : aucune n'est effacée. La question n'est posée qu'une fois par ouverture du jeu, jamais pendant une épreuve ou un entraînement.
- **Il faut le même compte Google sur les deux appareils**, avant d'entrer dans le salon pour une partie en ligne. Un [tournoi à deux](#tournoi-à-deux) suit le pseudo, même sans compte Google. Sans compte, seule une partie en ligne se retrouve, sur le même appareil, après un onglet fermé par exemple.
- **Quand la carte apparaît** : à l'ouverture du jeu, au retour dessus ou en touchant « Multi », avec une minute au moins entre deux vérifications. La croix la cache jusqu'à la prochaine ouverture du jeu, sans quitter les parties.
- **Jamais proposées** : une partie finie ou quittée, celles du [mode enfant](#mode-enfant), la place d'un enfant dans une partie normale, l'entraînement, le tir de précision et les défis.

| | En ligne | Contre les ordis |
| --- | --- | --- |
| **Enregistrée** | À chaque coup, par le serveur | Au début de chaque mène, juste après chaque boule du joueur, quand vient son tour, à la fin de la mène et quand le jeu passe en arrière-plan |
| **Entre-temps** | Après 25 s sans signe de vie, l'ordi joue ses tours au bout de 6 s, sauf [pendant une pause](#mettre-une-partie-en-ligne-en-pause). Il reprend la main dès son retour | Rien ne bouge |
| **Gardée** | Jusqu'à la fin, 8 h au plus après le dernier coup ou le début d'une pause, 30 jours pour un [tournoi à deux](#tournoi-à-deux) | Jusqu'à la fin, 7 jours au plus après la dernière boule. 10 parties au plus : la plus ancienne laisse sa place |
| **Les deux appareils ouverts** | Le même joueur, comme deux onglets : le premier lancer compte | La partie la plus avancée l'emporte. L'autre appareil la rejoint à sa boule suivante ou quand on y revient, avec un message |
| **Quitter sur l'un** | La quitte sur l'autre | La quitte sur l'autre |

- Fermer brutalement le jeu, contre les ordis, fait perdre au plus les boules que les ordis ont jouées depuis celle du joueur : ils les rejouent. Sans réseau, la partie continue et s'enregistre au premier coup suivant le retour du réseau.
- **Une partie ne rapporte son [expérience](#niveaux-et-collection-de-boules) qu'une fois**, même finie sur un autre appareil. Un appareil qui l'avait encore l'abandonne et le dit.

### Fin de partie et revanche

- **La victoire se fête dans le rond, avant le résultat** : [le lanceur](#le-lanceur) de l'équipe gagnante lève les poings, puis envoie un baiser au public. 4,5 s, que l'on passe d'un appui.
- **L'écran de fin se comprend d'un coup d'œil**, le même sur tous les terrains (Julian, 26 décembre 2026 : « Écran largement améliorable ») :
  - **Gagné ou perdu, vu du joueur de l'appareil** : « Gagné ! » sur un grand soleil jaune avec des confettis, « Perdu… » sous un ciel gris, avec un nuage qui pleut sur les perdants. Si personne n'est attitré à l'appareil, l'écran dit qui gagne, sur fond jaune.
  - **Un podium** : une marche par équipe à sa couleur, celle des gagnants plus haute, avec les prénoms et le score. Le prénom du joueur de l'appareil est en vert clair (`--me`). Pas de nom d'équipe. Sur chaque marche, la vraie boule de chaque joueur : elle rit chez les gagnants, la première un verre à la main, et elle est sonnée chez les perdants.
  - **Une phrase** selon la partie, différente pour le gagnant et le perdant : Fanny, remontée, un point d'écart, large, ordinaire, et défaite contre des ordis. Elle se lit, elle ne s'entend pas (`lib/final.mjs`).
  - **Trois boutons de la même forme** (Julian, 27 décembre 2026) : rejouer, plus grand et seul en jaune, puis « Partager » et « Quitter » côte à côte. En ligne, « Non merci » prend la place de « Quitter ».
  - **Deux petits ronds dans le décor** : une règle dans le coin ouvre les mesures, et après une Fanny, une bouche qui gigote sur la marche des perdants la rejoue.
  - **L'expérience** tient sur une ligne : le niveau, la barre et le total gagné. Un appui montre le détail. Un nouveau niveau ressort sur fond jaune. Ses boules et son rond sont dans la [sacoche](#la-sacoche-lardoise-et-plus-que). Dessous, une seule ligne : le contrat rempli, sinon « Plus que 2 carreaux », qui ouvre l'ardoise.
  - Un appareil qui réduit les animations n'a ni confettis ni mouvement.
- **Hors ligne, ou seul en ligne avec des ordis** : « On remet ça ! » après une victoire, « La revanche ! » après une défaite. Elle part aussitôt.
- **En ligne, dès qu'il y a au moins deux personnes, chacun répond** : « On rejoue ! » ou « Non merci ». Le capitaine n'a pas de rôle particulier.
- **Tout le monde voit les réponses en direct**, dans un rond devant chaque prénom : trois points tant qu'il réfléchit, une coche verte pour oui, une croix pour non et un signal barré s'il est déconnecté. Les ordis ne sont pas dans la liste. Au-dessus, une phrase dit où on en est : « Ludo veut rejouer ! », « On attend Ludo », « Ludo a dit non ». Un oui d'un autre joueur s'entend aussi.
- **Au [tournoi à deux](#tournoi-à-deux)**, le titre dit le chemin (« En demie ! », « Champions ! », « Finalistes ! », « Éliminés… »), l'écran montre la prochaine équipe, un trophée dans le coin ouvre le tableau, et le bouton lance le tour suivant, puis « Nouveau tournoi » une fois fini.
- **La revanche part toute seule** dès que toutes les personnes présentes ont dit oui, à deux au moins. Mêmes équipes, mêmes rôles, sauf [échange](#rôles) demandé avant de rejouer, même score à atteindre. Le terrain est le même s'il a été choisi à la main, un autre après [« Au hasard »](#partie).
- **Dire non, c'est partir** : le joueur revient tout de suite à l'accueil. Quitter ou fermer sa partie avec le bouton après la fin compte aussi comme un non. On peut encore dire non après un oui (« En fait, non »), tant que la revanche n'est pas partie.
- **S'il ne reste personne contre qui jouer**, comme en tête-à-tête, le refus s'affiche 5 s, puis le jeu revient à l'accueil. « Retour au menu » y va sans attendre. Tant que le résumé, les mesures ou une autre fenêtre est ouverte, le jeu attend : les 5 s repartent à sa fermeture. La partie ne repart jamais contre un ordi à la place de celui qui a refusé.
- **S'il reste au moins deux personnes**, elles peuvent rejouer : un ordi de niveau Club prend la place de celui qui a dit non. S'il était le dernier attendu, la revanche part aussitôt.
- **Un joueur déconnecté** (signal barré, après 25 s sans signe de vie) n'est pas attendu si deux autres personnes au moins ont dit oui : l'ordi joue pour lui jusqu'à son retour. En tête-à-tête, son adversaire peut l'attendre ou partir.
- Il n'y a pas de limite de temps pour répondre. Le prénom de celui qui est parti reste sur le résultat.

### Parties en attente

**Tout salon ouvert se voit à l'accueil du jeu**, chez toutes les personnes présentes sur le site, sans lien ni code, [tournois à deux](#tournoi-à-deux) compris. Une exception : une partie du [mode enfant](#sur-deux-appareils) n'y est jamais.

- **Ce qu'on voit** : le pseudo du capitaine, le format, le terrain et le nombre de places libres. Le code du salon n'est pas affiché, mais le jeu le reçoit pour pouvoir rejoindre.
- **Un tournoi se reconnaît** à son étiquette jaune « Tournoi », avec une coupe. À la place du format, du terrain et des places, il dit « En duo contre les ordis », et à l'accueil « Ana cherche un équipier ». Il suit les mêmes règles que les parties pour entrer dans la liste et en sortir. Le rejoindre demande un [pseudo](#amis-et-invitations) : sans pseudo, le jeu ouvre l'écran où le choisir, puis il faut toucher « Rejoindre » à nouveau. Il n'apparaît pas quand on rejoint pour un enfant.
- **À l'accueil**, une carte montre la partie ouverte le plus récemment, et un chiffre sur « Multi » compte les parties. La carte laisse sa place aux parties en cours du joueur, à une invitation d'ami ou à une nouvelle version du jeu. « Multi », puis « Rejoindre » ouvre la liste, de la plus récente à la plus ancienne, 30 au plus, puis le champ du code.
- **« Rejoindre »** installe le joueur avec son pseudo et son dernier rôle. S'il n'a pas de nom, la carte ouvre d'abord l'écran où le taper.
- **La liste se met à jour toute seule**, dès qu'une partie s'ouvre, se remplit ou disparaît.
- **Une partie quitte la liste** dès qu'elle est complète, lancée ou que son dernier joueur la quitte. Elle y revient si une place se libère avant le lancement. Si le capitaine quitte le salon et qu'il reste un joueur, elle continue sous le nom du nouveau capitaine.
- **Capitaine absent** : la partie quitte la liste environ 25 s après la fermeture de son onglet, et au plus 2 min 30 après la mise en veille de son téléphone. Elle revient dès qu'il rouvre le jeu. Un onglet simplement caché sur ordinateur la laisse visible.
- **Dernière place** : si deux joueurs la prennent en même temps, le premier l'obtient. L'autre lit « Le salon est complet. » et reste où il était.
- Le capitaine peut retirer un joueur qu'il ne veut pas, mais rien n'empêche celui-ci de revenir.
- La liste demande une connexion directe (WebSocket). Sans elle, le lien et le code marchent toujours.

### Chat et réactions

En ligne, pendant la partie, un joueur écrit un message ou envoie une réaction que tous les autres voient, adversaires compris. **Aucun effet sur le jeu** : ni sur les lancers, ni sur le temps. Le [commentateur](#commentateur) peut y répondre.

- **Messages** : une ligne de **120 caractères** au plus, affichée comme du texte brut. Un message par seconde et par joueur. Sur ordinateur, on peut en envoyer plusieurs d'affilée : jusqu'à trois attendent leur tour et partent seuls, un par seconde, puis le suivant reste dans le champ. Si la connexion est coupée, ceux qui attendaient reviennent dans le champ. Sur un écran tactile, le bouton d'envoi se grise en attendant. Le serveur ignore ce qui arrive moins de 0,5 s après le précédent. Aucun filtre de gros mots.
- **Dix réactions** (`lib/reactions.mjs`) : 😂 Mort de rire, 👍 Bien joué, 👏 Bravo, 😱 Aïe, 😡 Énervé, 🖕 Doigt d'honneur, 🐱 « La chatte ! », 🍻 Santé, 😴 Tu dors ?, 🤐 Bouche cousue. Seule « La chatte ! » s'affiche avec son texte. Les dessins sont ceux de l'appareil : ils changent un peu d'un téléphone à l'autre. Une réaction toutes les **3 s** par joueur : les boutons se grisent en attendant, et le serveur ignore ce qui arrive moins de 2,5 s après la précédente.
- **Douze phrases toutes faites** (`phrases`, `lib/reactions.mjs`) : « On tire ? », « On pointe ? », « Oui, on tire », « Oui, on pointe », « Oui », « Non », « Y’a un tir, là ! », « Pan ! », « À toi ! », « Bien joué ! », « Bravo ! », « Belle ! ». Un appui les envoie comme un message écrit, avec la même limite d'un par seconde, sans toucher à ce qu'on était en train d'écrire. Tout le monde les voit, **adversaires compris**, même les questions de tactique. Dédé peut répondre à « Bien joué ! » et « Bravo ! », jamais aux autres.
- **Qui écrit** : quand un autre joueur écrit, on voit son pseudo suivi de « écrit » et de trois points qui bougent. À plusieurs, tous les pseudos : « Marius et César écrivent ». Sur ordinateur, c'est sous la dernière ligne du chat. Sur téléphone, c'est à la place de « Écrire aux autres… », sans prendre de place en plus (couché : le pseudo et les points seulement), et sous les lignes quand le chat est ouvert. Cela disparaît quand le message arrive, quand le joueur efface tout, ou **5 s** après sa dernière lettre au plus tard. Le jeu le redit au plus toutes les 3 s pendant qu'on écrit. Seul le fait d'écrire part, **jamais le texte**. Rien ne s'affiche pendant qu'on dose son lancer, ni si on a coupé le chat.
- **Sur ordinateur**, le chat reste ouvert en bas à gauche dès que la fenêtre fait au moins 1000 × 551 points : les dernières lignes avec leur auteur, les dix réactions, les phrases toutes faites et le champ où écrire. À partir de 1400 × 700 points, les réactions tiennent sur une rangée et les phrases sur trois ou quatre (une seule, qui défile, tant qu'une astuce est affichée si la fenêtre fait moins de 830 points de haut) ; en dessous, les réactions sont sur deux rangées et les phrases sur une seule, qui défile à la molette. Il **grandit avec la fenêtre** : 23 % de sa largeur, entre 250 et 420 points, un texte de 16 à 19 points, et des réactions et un champ plus grands à partir de 700 points de haut. Il s'arrête sous le bandeau qui dit qui a le point, même quand on écrit un long message. Dans une fenêtre de moins de 1640 points de large environ, les commandes se décalent un peu vers la droite pour lui laisser le coin. Les dernières lignes restent en vue quand la fenêtre change de taille. Une [astuce](#astuces-pour-débutants) peut couvrir des lignes sur un écran bas, jamais le reste.
- **Sur téléphone ou dans une petite fenêtre** (moins de 1000 points de large ou 551 de haut), seul le champ reste, **toujours visible tout en bas** : un appui et on écrit. Téléphone couché, il est en haut à droite, car le bas est pris par les commandes. Le bouton à gauche du champ, avec un visage, ouvre les réactions, les phrases toutes faites et les dernières lignes. Un point jaune y signale ce qu'on n'a pas lu. Écrire les ouvre aussi, et le tout se place au-dessus du clavier, avec 72 points de marge sur Android, qui annonce parfois un clavier plus petit qu'il n'est. Les réactions tiennent sur une rangée, juste sous le champ. Les phrases sont sur une rangée qui glisse sous le doigt, juste au-dessus du champ, ou sous les réactions quand le téléphone est couché. Les lignes sont au-dessus, ou tout en dessous quand le téléphone est couché. Un long message s'affiche sur trois lignes au plus, puis défile. Le chat se referme, clavier compris, **dès qu'un message, une phrase ou une réaction part**, avec Entrée sur un champ vide, avec Échap ou en touchant ailleurs : cet appui-là ne déplace pas la visée. **La touche retour du téléphone** le ferme aussi d'un coup et ramène au jeu : quand le clavier se range, le chat part avec lui. Sans clavier ouvert, cela demande un navigateur récent de la famille de Chrome (`CloseWatcher`).
- **Écrire ne joue jamais** : tant que le champ est actif, l'espace, les chiffres, les flèches et Z s'écrivent sans rien déclencher. Sur ordinateur, avec une souris, le curseur **reste dans le champ après l'envoi**, avec Entrée comme avec le bouton. Échap, Entrée ou Espace dans un champ vide, un clic sur le terrain ou un lancer qui commence rendent le clavier au jeu. Cet Espace-là ne lance rien : c'est le suivant qui lance. Sur un écran tactile, envoyer rend le clavier au jeu.
- Sur téléphone, on ne peut rien envoyer ni écrire, et sur ordinateur ni réaction ni phrase toute faite, tant qu'une jauge tourne, que l'on tire le cochonnet en arrière ou qu'il file. On peut parler hors de son tour, pendant un lancer et sur l'écran du résultat.
- **Voir** : une réaction s'affiche **3 s**, avec le prénom de son auteur, y compris chez lui. Si l'image montre son perso, [au bord du terrain](#les-joueurs-au-bord-du-terrain) ou filmé dans le rond, elle est **dans une bulle au-dessus de sa tête**, qui le suit (Julian, 30 décembre 2026 : « pour voir de qui ça vient »). Deux bulles voisines se mettent l'une au-dessus de l'autre, ou côte à côte s'il n'y a pas la place. Sinon, et pour celui qui vise, elle est en grand dans un rond à la couleur de l'équipe, à l'écart du jeu. Un message s'affiche **5 s** dans une bulle sur téléphone ; sur ordinateur, seulement si une astuce peut cacher les lignes (860 points de haut ou moins). Le tout apparaît sur ordinateur contre le bord gauche, aligné sur le chat, au-dessus du bandeau de qui a le point, et à gauche sous les bandeaux sur téléphone (plus bas quand il est couché), sans bloquer un geste, et se cache pendant qu'on dose son lancer. Ce que dit un joueur remplace ce qu'il disait avant.
- **Chaque ligne garde le prénom de son auteur** : si Ludo quitte la partie et que l'ordi Marius prend sa place, ce que Ludo a écrit reste au nom de Ludo, comme sa bulle ou sa réaction encore à l'écran. Même chose à la revanche et si un joueur change de pseudo : les anciennes lignes ne changent pas. Un joueur parti pendant qu'il écrivait n'est plus annoncé comme en train d'écrire.
- **Entendre** : deux petits coups de bois rapides quand un autre joueur parle, **au plus un son toutes les 1,5 s**. Rien pour soi-même, ni pendant qu'on dose son lancer. Le son suit le réglage du son du jeu et celui du chat.
- **Couper** : le menu de la partie permet de couper le chat, messages et réactions ensemble. On ne voit et n'entend plus ceux des autres, et le panneau ou le champ disparaît. L'appareil retient ce choix. Les autres joueurs ne sont pas prévenus.
- **Rien n'est enregistré** : le serveur transmet sans garder. Chaque appareil montre les 30 dernières lignes de la partie, jusqu'à ce qu'on la quitte ou qu'on recharge le jeu. Un joueur déconnecté ne verra pas ce qui s'est dit sans lui. Sans connexion directe au salon, on ne peut rien envoyer.
- Les ordis ne parlent pas. Il n'y a pas de chat dans le salon avant la partie, hors ligne, au tir de précision, dans le défi du jour ni aux 100 défis.

### Amis et invitations

- **Un pseudo, facultatif.** On joue toujours sans. Pour avoir des amis, on choisit un pseudo de 2 à 16 caractères, sans e-mail ni mot de passe. Les accents, les majuscules, les espaces et la ponctuation ne comptent pas : « Théo » et « T-H-E-O » sont le même pseudo, et il n'appartient qu'à un joueur.
- **Le compte Google est le joueur.** La connexion est facultative et se trouve dans [« Mon profil »](#mon-profil), et dans « Amis » tant qu'on n'a pas de pseudo. Le même pseudo, les mêmes amis et le même record de tir de précision se retrouvent alors sur tous les appareils connectés (10 au plus). Le jeu ne demande à Google ni e-mail, ni nom, ni photo.
  - Un pseudo déjà choisi sur l'appareil rejoint le compte. Si le compte a déjà le sien, le jeu demande l'accord du joueur : le pseudo du compte reste, l'autre est supprimé et ses amis suivent.
  - Le meilleur record, la plus haute [expérience](#niveaux-et-collection-de-boules) et les [stats](#mon-profil) qui comptent le plus de boules gagnent. Le défi du jour, et les réglages restent sur l'appareil. Une partie en ligne ou contre les ordis se [reprend sur un autre appareil](#reprendre-sa-partie-sur-un-autre-appareil).
  - « Se déconnecter » ne concerne que l'appareil, qui garde le nom, le niveau et les stats déjà là. « Supprimer mon compte » efface tout ce qui est en ligne.
- **Le pseudo est aussi le nom en jeu.** Il remplace le nom du joueur dès qu'il le choisit, le change ou connecte son compte Google, et à chaque ouverture du jeu. On ne tape plus un autre nom pour une seule partie.
- **Changer de pseudo** se fait dans « Mon profil ». Le nouveau doit être libre. Les amis restent, l'ancien pseudo redevient libre aussitôt.
- **Sans compte, le pseudo est lié à l'appareil.** Il est perdu si le joueur change d'appareil ou efface les données du navigateur. Un pseudo inutilisé depuis un an redevient libre. Le joueur peut supprimer le sien dans « Mon profil », avec sa liste d'amis.
- **Amis d'un commun accord.** On ajoute un ami avec son pseudo ou son lien. Il accepte ou refuse, sans que le refus soit annoncé. Une demande ne déclenche aucune notification : un point jaune sur « Amis » la signale, dans « Multi » et dans le salon. À l'accueil, il est sur « Multi » si aucune partie n'attend. 50 amis au plus.
- **Inviter** : dans un salon où il reste une place, avant la partie, toucher un ami lui envoie une notification sur tous ses appareils qui les acceptent, au plus une par minute. Seul un joueur assis dans le salon peut inviter, et seulement un ami qui a accepté. Au milieu d'un [tournoi à deux](#tournoi-à-deux), on peut aussi prévenir son équipier, et personne d'autre.
- **Prévenu quand quelqu'un arrive** (#246) : dans tous les salons en ligne, tournoi à deux compris, celui qui a fermé le jeu ou regarde une autre appli reçoit « Ludo est là ! » dès que Ludo s'installe, avec les places qui restent. La toucher ramène à sa place, sur cet appareil ou un autre du même compte.
  - Il faut un pseudo et les notifications activées. Sinon, tant qu'il reste une place, le salon propose « Me prévenir quand quelqu'un arrive ». Une fois activées, il affiche « Tu peux fermer le jeu : une notif te prévient quand quelqu'un arrive. »
  - **Rien ne sonne pour celui qui a le salon sous les yeux**, sur l'un de ses appareils. Si l'appareil s'éteint d'un coup ou perd le réseau, le jeu le croit encore là pendant 25 s.
  - **Le jeu ouvert l'annonce aussi** (#316) : un bandeau jaune en haut de l'écran, « Ludo est là ! » et les places qui restent, avec un choc de boules et une vibration. Il reste 7 s, comptées seulement quand le jeu est à l'écran. Rien quand un joueur part, change de nom ou revient lui-même dans le salon.
  - **Une notification reçue pendant qu'on est ailleurs dans le jeu** (accueil, autre partie) s'affiche dans le même bandeau, 12 s, avec « Y aller ». Cela vaut pour une arrivée comme pour l'invitation d'un ami. Jamais sur l'appareil d'un enfant.
  - La même personne qui sort et revient ne sonne pas deux fois en 10 min (`sameArrival`), et un joueur est prévenu 6 fois au plus en 10 min dans un salon (`mostArrivals`).
  - Le salon attend toujours : la place reste gardée 8 h, 30 jours pour un tournoi à deux. Une notification qui n'a pas pu arriver en 30 min est abandonnée.
- **Inviter sans le jeu** : « Inviter », dans le salon (tournoi à deux compris), ouvre le menu de partage du téléphone (WhatsApp, Messenger, SMS…) avec un court message, le code et le lien direct du salon (#268). On reste assis dans le salon : au retour, il est à jour. « Partager », à côté du pseudo, et « Envoyer mon résultat », au [défi du jour](#défi-du-jour), marchent pareil.
  - Fermer ce menu sans choisir n'affiche rien.
  - Si le téléphone ne l'ouvre pas, par exemple quand le jeu est ouvert dans une autre appli, le jeu propose lui-même WhatsApp, Messenger (le lien seul), SMS et « Copier ».
  - Sur ordinateur, le lien est copié.
- **Répondre** : toucher la notification installe le joueur dans le salon, avec son pseudo et son dernier rôle, même s'il a joué sous un autre nom. S'il joue déjà, le jeu demande avant de quitter sa partie.
- L'invitation s'affiche aussi à l'accueil pendant 30 minutes, tant que la partie n'a pas commencé. Un ami sans notifications la voit donc en ouvrant le jeu.
- **iPhone et iPad** : les notifications ne marchent que dans le jeu installé sur l'écran d'accueil (iOS 16.4 ou plus). Safari et le jeu installé ne partagent pas leurs données : hors du jeu installé, le jeu l'explique et propose seulement la connexion Google, pas de pseudo sans compte.

## Niveaux et collection de boules

Jouer fait gagner de l'expérience, donc des niveaux, qui débloquent des séries de boules et des [ronds de lancer](#rond-de-lancer). **Tout est visuel** : ni le niveau, ni la série, ni le rond ne change un lancer, et personne ne perd un niveau. À ne pas confondre avec les niveaux des [ordis](#ordis).

| Niveau | Nom | Expérience | Boules débloquées | Rond débloqué |
| --- | --- | --- | --- | --- |
| 1 | **Fanny** | 0 | Boules de plage, en plastique rempli d'eau à la couleur de l'équipe, avec rainures, soudure, bouchon et grains de sable | Corail, rigide |
| 2 | **Biberon** | 220 | Le coffre de tonton, chromées | Jaune, rigide |
| 3 | **Bouliste du dimanche** | 600 | Les vieilles du papé, rouillées, avec l'ancien logo ovale | Vert, rigide |
| 4 | **Licencié** | 1 150 | OBTUS Match Hic, inox satiné | Rouge, rigide |
| 5 | **Terreur du gravier** | 1 950 | | Rouge, pliant |
| 6 | **As du palet** | 3 150 | OBTUS Match++, noir satiné | |
| 7 | **Roi du carreau** | 5 000 | OBTUS APX, or satiné | Noir et jaune, pliant |
| 8 | **Maître du Vieux-Port** | 7 700 | | Tricolore, pliant |
| 9 | **Légende de la pétanque** | 11 700 | OBTUS Bonne Mère, or poli | |

| Ce qui rapporte | Expérience |
| --- | --- |
| Chaque boule jouée, cochonnet non compris | 1 |
| Victoire | 20, ou 10 en partie courte |
| Carreau | 5 |
| Biberon | 3 |
| Palet, carambolage, contre, bec | 2 |
| Série de tir de précision finie | 2, plus 1 tous les 5 points |
| Niveau de la [campagne de tir](#campagne-de-tir), la première fois | 5, ou 10 pour le dernier d'une étape |
| Un des [100 défis](#les-100-défis), la première fois | 5, ou 10 pour le dernier d'un palier |
| Défi du jour fini | 10, plus 3 par point |
| [Contrat du bar](#la-sacoche-lardoise-et-plus-que) rempli | 5 |

- **Chaque niveau est plus long que le précédent.** Une partie normale en 13 points rapporte environ 45, donc à peu près 5 parties pour le niveau 2, 13 pour le 3, 26 pour le 4, 43 pour le 5, 70 pour le 6, 110 pour le 7, 170 pour le 8 et 260 pour le 9. C'est une moyenne mesurée en faisant jouer l'ordi à toutes les places : une victoire ou de beaux coups font aller plus vite.
- **Un niveau donne ses boules et son rond, rien d'autre.** Entre deux niveaux, l'expérience donne un objet à la fois : béret à 400 points, cochonnet DÉCATHLONG à 900, marinière à 1 500, lunettes rondes à 2 300, sponsor SAINT-PASTAGA à 2 900, et ainsi de suite jusqu'à 28 000. La liste entière est dans [l'inventaire](VESTIAIRE-INVENTAIRE.md).
- Aucun mode n'est un raccourci : une partie courte rapporte environ la moitié d'une normale, et une série de tir de précision surtout selon ses points.
- **Il faut finir la partie.** Une partie quittée ne rapporte pas d'expérience. Chaque partie compte une seule fois, même après avoir rechargé la page ; la revanche en est une autre.
- Seules comptent les boules que la personne a jouées elle-même, jamais celles de l'ordi qui l'a remplacée. Une partie contre des ordis rapporte autant.
- **Hors ligne**, l'expérience va au joueur de l'appareil.
- [La fin de partie](#fin-de-partie-et-revanche) montre l'expérience gagnée et le nouveau niveau. Les boules et le rond débloqués sont dans la [sacoche](#la-sacoche-lardoise-et-plus-que).
- **Les boules se choisissent dans [« Mon joueur »](#mon-joueur)**, avec le rond, le cochonnet, la sacoche, le maillot et le style de tir. Sans choix du joueur, le jeu prend la plus belle série débloquée.
- **Boules, ronds, cochonnets et sacoches viennent d'un même catalogue** (`lib/skins.mjs`), avec leur condition : un niveau, des parties en multi ou un [cadeau](#cadeaux-exclusifs). Rien n'est à vendre et rien ne change un lancer.
- **Ce qui est gagné le reste**, même si les stats repartent de zéro ou si une condition change ensuite. La liste est sur l'appareil, et suit le compte Google : celles de deux appareils se réunissent.
- Les trois séries OBTUS les plus rares sont **gravées au pseudo** du joueur, tant que rien d'autre n'est gravé à [l'atelier](#latelier-des-boules).
- **Vingt matières** s'ajoutent aux sept séries des niveaux, avec d'autres conditions : voir [l'atelier](#latelier-des-boules).
- **Le numéro du niveau accompagne toujours son nom** à côté d'un joueur, « Niv. 1 · Fanny », dans le salon et dans l'ordre de jeu : le nom seul ressemble à un pseudo (Julian, 25 décembre 2026).
- **En ligne**, les autres voient les boules, la sacoche et le niveau de chacun, et le rond et le cochonnet de celui qui le lance. Un rond ou des boules au-dessus du niveau annoncé sont ignorés. Ils sont fixés au départ de chaque partie : à la revanche, chacun joue avec ce qu'il a à ce moment-là, donc avec les boules qu'il vient de gagner. L'ordi qui remplace un joueur garde ses boules.
- **Des boules ou un rond gagnés avec un niveau se font remarquer** la première fois qu'on joue avec, par tout le monde (Julian, 26 décembre 2026). Code : `lib/news.mjs`, `app/News.jsx`.
  - À la [présentation](#présentation-des-joueurs), une étiquette jaune « Nouvelles boules » ou « Nouveau rond » sous le nom, et des rayons derrière les boules.
  - En partie, une carte jaune à la place des [astuces](#astuces-pour-débutants) : le rond à la première mène où il sert, les boules juste avant leur premier lancer. Elle reste 5 s au plus, et disparaît dès qu'une jauge part ou que la boule est lancée. Le terrain n'attend pas.
  - [Dédé](#commentateur) le dit aussi, une fois.
  - **Une seule fois par série et par rond.** Remettre d'anciennes boules n'annonce rien. Une nouveauté pas encore portée attend : celui qui garde ses vieilles boules est fêté le jour où il change.
  - L'appareil retient ce qui est neuf, pour les niveaux passés dessus. Un niveau passé sur un autre appareil, ou avant cette règle, ne s'annonce pas.
  - Rien au tir de précision, au défi du jour, aux 100 défis, ni en mode enfant : la nouveauté attend une vraie partie.
- **En Multi classique entre adultes**, « Compléter avec des ordis » attribue à chaque place libre une des [cinquante identités du tournoi](#tournoi-à-deux). Les pointeurs et tireurs viennent du rôle correspondant. Les milieux et les joueurs seuls peuvent venir des deux groupes. Le serveur choisit au lancement à partir de l’identifiant de partie, sans doublon, et enregistre les noms et le matériel dans le salon. Les visages, accessoires et gestes suivent le nom. Le niveau choisi par le capitaine reste seul maître du jeu des ordis, sans les stratégies du tournoi.
- En tournoi à deux comme en Multi classique adulte, chacun a sa série favorite, sa sacoche, son cochonnet et son rond (`lib/multi-cast.mjs`). Les humains et les remplaçants gardent leurs boules. Les six signatures choisissent ensuite, puis les autres par étoiles décroissantes, à égalité dans l’ordre des places. On réserve toutes les teintes favorites disponibles avant de proposer une finition de secours en cas de conflit. Les trois et quatre étoiles privilégient alors une finition rare. La reprise et les échanges de rôles conservent ces choix. La revanche renouvelle les ordis de départ. Un remplaçant garde les boules de la personne partie et joue au niveau Club. Rien n’entre dans l’inventaire des humains.
- Les six signatures quatre étoiles n’ont aucun avantage supplémentaire. Fanny associe l’or poli au bermuda SHILTONTON, La Fourmi la Haute Couture aux baskets, Nine la lave aux espadrilles et Féfé la météorite aux chaussettes de la marque. Leurs sacs respectifs sont le coffre carbone, le sac de club MS PASTAGA, le sac à dos ELDÉRAPE et la housse OBTUS. Monsieur Paul garde son ensemble SHILTONTON avec l’olivier et Capitaine Roger porte les mocassins avec le bronze fumé. Le premier porte la sellerie cognac et le second le cuir de minuit.
- **Dans les autres parties** (dont les anciens salons et les parties avec enfant), les ordis ont le coffre de tonton (Apéro), les Match Hic (Club) ou les Match++ (National), sauf si une personne de la partie a des boules du même ton.
- **Un ordi n'a jamais les boules d'une personne** (Julian, 27 décembre 2026) : c'est l'aide discrète qui dit à qui est une boule, à la place des anneaux. Il évite aussi le même ton : plage, acier (tonton et Match Hic), rouille, noir, or (APX et Bonne Mère). Sinon, il prend la première série libre parmi Match++, Match Hic, papé, APX, plage (`seriesFor`, `lib/collection.mjs`). Hors casting du Multi classique, les ordis d'une équipe ont tous la même série, et jamais le ton des ordis d'en face. L'équipe qui compte le moins de personnes choisit d'abord. Si toutes les teintes sont prises, il a au moins une autre série. Deux personnes peuvent avoir les mêmes boules.
- L'**anneau au sol** est à la couleur de l'équipe pour toutes les séries. Il ne se voit que quand le joueur [rapproche l'image](#voir-qui-a-le-point), sur les boules de son équipe. Les boules de plage, colorées elles-mêmes, ne l'ont alors que lorsqu'elles marqueraient ou, vues du dessus, pour celle qui a le point.
- L'expérience reste sur l'appareil, et suit le joueur s'il a connecté son compte Google. Entre deux appareils, la plus haute gagne. Le choix des boules reste sur l'appareil. Rien n'est vérifié par le serveur : c'est accepté entre amis, pas pour un classement.

## Mon profil

Tout ce qui appartient au joueur et ne change pas d'une partie à l'autre. On l'ouvre par la carte en haut à gauche de l'accueil (pseudo et niveau), ou par les récompenses à la fin d'une partie. Il ne s'ouvre pas en préparant une partie.

**Avant une partie, seulement la boule et le rond** (Julian, 25 décembre 2026 : « Pas tout mélanger »). La ligne à son nom, quand on crée ou rejoint un salon et au vestiaire, ouvre « Ma boule et mon rond » : toutes les séries et tous les ronds, ceux à débloquer en pâle avec leur niveau. En tête-à-tête, dans un salon comme hors ligne, toucher sa propre place ouvre la même fenêtre. Le choix est gardé sur l'appareil, comme depuis le profil. Ni pseudo, ni stats, ni compte ici. Fermer ramène à l'écran d'où l'on vient.

- **On y trouve** : pseudo, niveau et expérience, avec « Comment progresser ? », stats, et compte Google (connexion, déconnexion, suppression). Une ligne ouvre [« Mon joueur »](#mon-joueur), où se choisit tout ce qui se voit.
- **« Mon perso » est ouvert à tous** depuis le 30 décembre 2026 (`ready`, `lib/perso.mjs`). Voir [Mon perso](#mon-perso).
- Le trophée « Champion de tir » s'y ajoute quand les 24 niveaux de la [campagne](#campagne-de-tir) sont passés.
- Le compte des [100 défis](#les-100-défis) réussis s'y affiche dès le premier : « 30 sur 100 ».
- **Avant une partie, il ne reste que ce qui change** : terrain, format, score et rôle. Un joueur qui n'a pas encore de nom peut le taper à la création du salon ou en le rejoignant.
- **Dans un salon qui n'a pas commencé**, le pseudo, les boules et le rond changés dans le profil s'appliquent à sa fermeture.
- **Sans compte ni pseudo réservé**, tout marche : le profil reste sur l'appareil. Le nom n'est alors pas unique.

| Stat | Ce qu'elle compte |
| --- | --- |
| **Victoires, défaites, part de parties gagnées** | Les parties en ligne finies, en 13 comme en 7, jouées par au moins deux personnes |
| **Tirs réussis** | Part des tirs, plein fer ou courts, qui chassent au moins une boule adverse : déplacée de plus de 20 cm, ou sortie |
| **Écart au but** | Distance moyenne, bord à bord, entre le cochonnet et la boule pointée ou portée, quand elle s'arrête. Une boule sortie n'entre pas dans la moyenne |
| **Carreaux, biberons** | Les [beaux coups](#beaux-coups) de ce nom |
| **Fannys** | Données et reçues |
| **V et D** | Les 10 dernières parties, la plus récente à droite |

- **Seules les parties en ligne à plusieurs comptent** (Julian, 25 décembre 2026 : « Seul le multijoueur compte, pas les parties locales »). Il faut qu'au moins deux personnes aient lancé une boule, dans la même équipe ou l'une contre l'autre ; des ordis peuvent tenir les autres places. Une partie hors ligne, seul en ligne avec des ordis, ou [avec un enfant](#un-enfant-dans-une-partie-normale), ne change aucune stat. Elle rapporte quand même de l'[expérience](#niveaux-et-collection-de-boules).
- **Quitter une partie en ligne à plusieurs où un point est marqué compte comme une défaite** (Julian, 25 décembre 2026), même en menant. Les boules jouées entrent dans les stats, sans Fanny reçue. Le jeu prévient avant de quitter.
  - **À 0-0, rien ne compte** : ni partie, ni défaite, ni boules.
  - **Une coupure n'est pas un abandon** : réseau perdu, téléphone en veille ou onglet fermé ne comptent rien, et la place attend le joueur. Seul le bouton pour quitter compte, y compris pour rejoindre un ami.
  - **Rien non plus si l'adversaire est parti avant** : quand toutes les personnes d'en face ont quitté ou sont déconnectées, on peut partir sans défaite, sauf [pendant une pause](#mettre-une-partie-en-ligne-en-pause).
  - Un joueur qui n'a lancé aucune boule n'a rien à compter. Les parties quittées avant cette règle ne sont pas recalculées.
- Pour le reste, les stats suivent les règles de l'[expérience](#niveaux-et-collection-de-boules) : partie finie, comptée une fois, seulement les boules jouées par la personne. Le tir de précision, le défi du jour et les 100 défis n'y entrent pas.
- **Tout le monde est reparti de zéro le 25 décembre 2026** : `era`, dans `lib/stats.mjs`, passe à 2, et des chiffres d'une autre époque valent zéro, sur l'appareil, sur le compte et dans un salon. Un appareil resté fermé ne les ramène pas. Le niveau, l'expérience, les boules, les ronds et les records n'ont pas bougé. Les stats commencent à la première partie en ligne comptée ensuite, et sa date est affichée.
- Elles restent sur l'appareil, et suivent le joueur s'il a connecté son compte Google. Deux appareils ne s'additionnent pas : ceux qui ont joué chacun de leur côté gardent les stats comptant le plus de boules. Rien n'est vérifié par le serveur.

### Mon joueur

Tout ce qui se voit du joueur, sur un seul écran, à composer étape par étape (Julian, 30 décembre 2026 : « fun, avec des étapes ») (#258). Il s'ouvre par « Mon joueur » sur l'accueil, par « Mon profil », par une récompense à la fin d'une partie, directement à la bonne ligne, ou par l'adresse du jeu suivie de `?essai=perso`. Écran : `app/Player.jsx`, textes : `lib/quips.mjs`. **Rien n'y change un lancer.**

| Étape | Question | Lignes |
| --- | --- | --- |
| **Corps** | Qui entre en piste ? | Base, carrure, taille, âge, peau |
| **Visage** | Montre ta bobine ! | Visage, menton, nez, yeux, sourcils, bouche, oreilles |
| **Tête** | Et par-dessus ? | Coupe, mèches, barbe, moustache, chapeau, façon de porter la casquette, lunettes, boucles d'oreilles |
| **Tenue** | Tu mets quoi ? | Haut, façon de porter le haut, bas, chaussures, chaussettes, poignet, bague, cou, ceinture |
| **Flocage** | On écrit quoi dessus ? | Maillot ([Maillot de champion](#cadeaux-exclusifs)), nom au dos, numéro, rôle au dos, écusson, sponsor poitrine, sponsor dos, sponsor manches |
| **Boules** | Tu joues avec quoi ? | [Matière, stries, poinçon, nom, repère](#latelier-des-boules), rond, [cochonnet](#cochonnets-à-gagner), [sacoche](#sacoches) |
| **Style** | Et tu tires comment ? Au pointage : Et tu pointes comment ? À l’humeur : Et tu fais quelle tête ? | Style de tir, style de pointage, humeur |

- **Le bouton jaune mène à l'étape suivante**, et une pression sur une étape y va tout de suite, dans n'importe quel ordre. Les étapes vues passent en jaune. Une seule ligne de choix à la fois.
- **Son joueur est toujours là, au-dessus des choix, à gauche sur un ordinateur.** Il change à chaque choix et tourne sur lui-même. Il tourne aussi sous le doigt. La vue se rapproche du visage, du buste, des pieds, du poignet, d'un doigt, d'une oreille, du cou ou de la hanche selon la ligne. Le dos se montre tout seul pour le maillot, le nom, le numéro, le rôle et le sponsor du dos, le bras, le mollet ou la main pour un tatouage ou un pansement. Un rond, un cochonnet ou une sacoche s'affichent aussi en grand à côté de lui. Pour les boules, [l'atelier](#latelier-des-boules) prend toute sa place.
- **Tout ce qui s'y choisit suit le pseudo ou le compte Google** (#401) : le perso, et aussi les boules, la gravure, le rond, le cochonnet, le maillot, la sacoche, le style de tir, le style de pointage et les mains (`lib/affaires.mjs`, `players.affaires`).
  - Les choix partent en une fois, à la fermeture de l'écran, ou à l'ouverture suivante du jeu sans réseau. Un autre appareil du même joueur les reprend à son ouverture. Le dernier choix envoyé gagne.
  - Les choix faits avant le 1er janvier 2027 sont repris du premier appareil ouvert qui en a.
  - **Se connecter à un compte qui a déjà son perso rend celui du compte**, même si « Mon joueur » a été touché avant sur cet appareil. Le compte l'emporte aussi sur un pseudo qui le rejoint.
  - Sans pseudo, tout reste sur l'appareil : effacer les données du navigateur les perd. Le jeu installé demande au navigateur de ne pas les effacer quand la place manque.
- **L'image s'allège si l'appareil ne suit pas** (#400) : 2 points d'image par point d'écran au plus, puis 1,5, puis 1,1, jusqu'à la fermeture de la page. Sur un téléphone, un autre corps (changer de base, d'âge, de carrure ou de peau) se prépare quand on le demande, pas d'avance : « En cabine… » s'affiche la première fois.
- **Ce qu'on touche répond tout de suite** (#403) : l'onglet ou la case s'affiche d'abord, le perso se rhabille à l'image suivante. Il est rhabillé à chaque changement de ligne, bijoux et accessoires de ceinture compris.
- **Ton perso est là dès l'ouverture** (#405) : « Mon joueur » montre aussitôt sa dernière image, en pied, le temps que la 3D se prépare, puis le vrai prend sa place dans la même pose. L'image est gardée sur l'appareil ; elle est refaite en quittant l'écran, et après 1,5 s sans rien toucher si le perso a changé. La première fois, ou si le perso, la boule ou le rond ont changé ailleurs, une silhouette tient la place.
- **Une longue liste s'ouvre sur ce que l'on porte** (#302) : les trente coupes ne remettent pas au début.
- **Toucher ce que l'on a le met et le garde tout de suite**, sans bouton à valider. Ce que l'on a vient d'abord, le reste ensuite, en pâle avec sa condition, **du plus proche au plus lointain à gagner** (la part déjà faite de sa condition). Ce qui ne se gagne pas encore (« Bientôt ») est à la fin (`sorted`, `lib/rayons.mjs`).
- **« Rayons »**, à gauche du nom d'un choix, range les longues lignes (haut, bas, chaussures, chaussettes, chapeau, lunettes, coupe) (Julian, 31 décembre 2026) (#323). Il remplace les vignettes par les rayons, avec le nombre de modèles de chacun ; en toucher un ne montre plus que lui, et le bouton porte son nom. « Tout » rend la liste entière, comme un changement de ligne. Aucun rayon ne donne ni ne cache un objet : « Tout » montre toujours tout. Listes : `aisles`, `lib/rayons.mjs`.

    | Ligne | Rayons, après « Tout » et « À moi » |
    | --- | --- |
    | Haut | T-shirts, polos, sweats, vestes, chemises, marques |
    | Bas | Shorts, bermudas, pantalons, joggings, marques |
    | Chaussures | Baskets, course, espadrilles, mocassins, claquettes, marques |
    | Chapeau | Casquettes, bobs, bonnets, paille, autres, marques |
    | Lunettes | De vue, soleil, sport, fête, marques |
    | Coupe | Courtes, longues, bouclées, attachées, à ras |

    « À moi » n'est là que s'il reste quelque chose à gagner dans la ligne : pas pour les coupes, toutes libres. « Marques » réunit les modèles des marques parodiées et de la fédé, qui sont aussi dans leur rayon.
- **Une pièce fermée s'essaie** : elle se voit sur le joueur, avec ce qu'elle demande et où l'on en est. Elle n'est jamais gardée.
- **« Régler »**, à droite du nom d'un choix, remplace les vignettes par un à trois curseurs, pour qui veut aller plus loin (Julian, 30 décembre 2026) (#300). Ils s'ajoutent au choix de la ligne, le milieu le laisse tel quel, et le joueur change pendant qu'on glisse, vu de trois quarts pour la carrure et le ventre. « Modèles » rend les vignettes.
- **Rien ne cache ce que l'on choisit** (Julian, 31 décembre 2026) (#301) : le chapeau et les lunettes s'enlèvent pour la coupe, la barbe, la peau et le visage, la barbe pour le visage, le menton, la bouche, les signes et l'humeur. Les cheveux longs s'attachent pour les oreilles et les sponsors. Une manche longue devient un polo, un pantalon un bermuda, quand il couvre le bronzage, le tatouage, le poignet ou les chaussures. Une étiquette, en bas à gauche, dit ce qui manque, et les vignettes suivent la même règle. Tout revient à la ligne suivante : rien n'est retiré du perso (`clearedFor`, `lib/perso.mjs`).
- **Une blague écrite** accompagne presque chaque choix. Dédé ne la dit pas.
- **Le dé** tire un perso au hasard, parmi ce que l'on a : des inconnus défilent moins d'une seconde sur les choix, puis l'un d'eux reste. Les sponsors ne changent pas. Une flèche, sous le dé, rend le joueur d'avant. Pour que le visage reste agréable : trois traits marqués au plus (menton, nez, yeux, sourcils, bouche, oreilles), la moitié des curseurs du visage, à 5 crans au plus sur 10, pas de nez large sur un visage large, et les traits les plus typés (monosourcil, yeux vairons, menton en galoche, tatouage, cicatrice, pansement) sortent quatre fois moins. Une femme n'a pas de barbe au dé.
- **L'entrée en piste** termine les étapes : le nom du joueur en grand, une phrase au hasard, des confettis, et il tire avec son style. « En piste ! » ferme, « Retoucher » revient à la première étape. La croix ferme à tout moment, et tout ce qui a été choisi est déjà gardé.
- **Le style de tir** (`gestures`, `lib/gesture-profiles.mjs`) : son joueur tire en boucle, vu de côté, avec le style choisi.
  - **Le classique**, de la main droite, au départ : il vise le bras tendu devant lui, puis la main recule jusqu'à hauteur d'épaule. C'est aussi le tir des ordis, sauf [au tournoi](#les-cinquante-joueurs).
  - **Le gaucher aérien**, de la main gauche : la boule basse, il couche le buste sur des jambes presque droites, monte la main plus haut que sa tête derrière lui, puis ouvre les hanches et finit sur la pointe des pieds, une main au ciel devant, l'autre derrière. Son geste est relevé sur un vrai tir (#265). Il est ouvert à tout le monde. Au point et au cochonnet, c'est le geste de tous, en miroir.
  - **Neuf autres styles** (#270, #280), libres pour tout le monde. Le balancier de chacun est relevé sur un vrai tir filmé. Sa visée, son autre bras, sa fin et son rythme sont accentués pour qu'on le reconnaisse :

    | Style | Main | Ce qu'on voit |
    | --- | --- | --- |
    | **Le phare** | droite | Il vise boule haute et finit sur la pointe des pieds, main au ciel, sans la redescendre |
    | **L'éclair** | droite | Tout près du corps, l'autre main sur le ventre ; la main revient aussitôt à la hanche |
    | **Le piquet** | droite | Jambes raides, buste couché, l'autre bras tendu derrière ; puis une statue, le bras vers la cible, paume vers le ciel |
    | **L'archer** | droite | L'autre main montre la cible pendant que la boule recule ; après, la main tourne et tout le corps se penche pour guider la boule |
    | **Le tranquille** | droite | L'autre main dans le dos, boule basse, petit balancier ; le bras retombe tout seul |
    | **L'équerre** | droite | Plié en deux, la boule se balance au bout du bras, l'autre bras monte raide derrière ; après, la main guide la boule de gauche à droite |
    | **Le plongeur** | gauche | Le nez vers le sol ; il plonge derrière la boule, un bras devant, l'autre derrière, une jambe en l'air |
    | **Le goéland** | gauche | Genoux pliés, l'autre bras ouvert comme une aile ; après, il plane, les deux bras écartés |
    | **Le faucheur** | gauche | L'autre main près de la cuisse ; le bras passe par le côté et fauche jusqu'à l'autre épaule |

    Le bras met de **0,5 fois** (l'éclair) à **1,6 fois** (le tranquille) le temps du vrai tir pour reculer, et la fin est tenue de 1,1 s (l'éclair, le faucheur) à 1,8 s (le piquet) après le lâcher. Le lancer lui-même dure toujours 0,46 s, et les jauges ne changent pas.

  - **Dans tous, le corps entier tire** (#260) : les jambes plient pendant que le bras recule, poussent au lâcher, le talon arrière se lève, et l'autre bras équilibre. La boule part au même instant et du même endroit, à 5 cm près.
  - Le style vaut pour le tir de son propre joueur, dès le lancer suivant. Sa main vaut aussi au point et au cochonnet, sauf si l'on en choisit une autre à la ligne « Main ». Il ne change ni la trajectoire ni la difficulté. Il reste sur l'appareil (`pc-geste`), et [tout le monde le voit en ligne](#gestes-en-ligne). L'[entraînement](#entraînement) montre toujours le gaucher.
- **Le style de pointage** (`pointings`, `lib/gesture-profiles.mjs`, #280), à côté : son joueur pointe en boucle. Tous sont libres. **Le classique**, au départ, est accroupi et fait sauter la boule dans sa main ; c'est aussi le point des ordis, sauf [au tournoi](#les-cinquante-joueurs). Les sept autres ont leur lancer relevé sur de vrais points filmés, le reste est accentué :

    | Style | Position | Ce qu'on voit |
    | --- | --- | --- |
    | **Le clocher** | accroupi | Boule devant les yeux, penché de côté, l'autre bras ouvert, grand élan ; il monte derrière sa boule, la main plus haut que la tête |
    | **Le boxeur** | accroupi | Boule à bout de bras, grand balancier d'un trait ; après, le bras se replie, poing serré devant la poitrine |
    | **La taupe** | accroupi | Penchée du côté de la boule, qui frôle le sol, l'autre main dans le dos, très lente ; après, la main demande à la boule de se calmer |
    | **Le penseur** | accroupi | Recroquevillé, figé longtemps ; un geste court et sec, puis l'avant-bras retombe sur la cuisse et il regarde |
    | **Le moulin** | accroupi | Les deux bras tendus devant ; la boule monte plus haut que sa tête derrière lui, puis il se soulève, bras grands ouverts |
    | **La grue** | debout | L'autre main dans le dos, la boule l'y rejoint, genoux pliés ; il finit sur la pointe des pieds, la main au ciel |
    | **Le métronome** | debout | Tout droit, le bras bat comme un balancier ; il lance sec, puis le bras bat encore, de moins en moins |

  - Il vaut pour « Pointer », « Portée » et « Rouler », dès le lancer suivant. On pointe de la main avec laquelle on tire : un gaucher pointe de la gauche.
  - Pendant qu'on vise, il passe de son attente à sa visée et revient, lentement : la grue ramène la boule dans son dos, le métronome la balance, le penseur ne bouge presque pas. Pendant les jauges, il ne bouge pas, comme le classique.
  - La boule part au même instant que dans le classique, et le jeu calcule le même lancer : ni la trajectoire ni la difficulté ne changent. Debout, elle quitte la main plus haut, là où part celle d'un tir. La caméra derrière le joueur monte alors comme pour un tir.
  - Il reste sur l'appareil (`pc-pointage`), et [tout le monde le voit en ligne](#gestes-en-ligne). L'[entraînement](#entraînement) garde le point classique.
- **La main** (`mains`, `lib/gesture-profiles.mjs`, #376) : celle du style au départ, droitier ou gaucher. Elle vaut pour tous les styles de tir et de pointage, et pour le cochonnet : le geste entier est mis en miroir, et la vue de dos passe au-dessus de l'autre épaule. Les vignettes des styles se retournent avec elle.
- **La main libre** (`libres`, #376) : celle du style au départ, dans le dos ou tendue sur le côté pour l'équilibre. Dans le dos, elle y est déjà pendant l'attente. Tendue, le bras se lève quand on lance et redescend entre 1,4 et 2,4 s après le lâcher. Elle garde la boule suivante, s'il en reste une. Elle vaut debout comme accroupi, et passe avant celle du style. Code : `freeArms`, `lib/allure.js`.
  - Ces deux choix sont libres pour tous et ne changent ni la trajectoire, ni la difficulté, ni l'instant du lâcher. Comme les styles, ils sont gardés sur l'appareil (`pc-geste`) et suivent le pseudo, et l'[entraînement](#entraînement) montre toujours le gaucher aérien.
- <a id="gestes-en-ligne"></a>**En ligne, chacun voit les gestes des autres** (#391) : style de tir, style de pointage, main et main libre, au tir, au point, au cochonnet et quand le joueur fête un coup (`sentGestures`, `motionOf`, `lib/gesture-profiles.mjs`). Ils partent avec le reste de sa tenue, sans requête de plus, et suivent un changement fait dans le salon ou pour la revanche. **Changés pendant une partie, seul leur joueur les voit tout de suite** ; les autres les voient à la partie suivante, comme ses boules. Un ordi qui remplace un absent a ses propres gestes. Le joueur qui souffle sur sa main et se penche en suivant sa dernière boule ne se voit que sur son propre écran.
- Un appareil réglé pour réduire les animations montre le joueur immobile, sans tour sur lui-même.

### L'atelier des boules

Une boule se compose en cinq emplacements, à l'étape Boules de [« Mon joueur »](#mon-joueur) (Julian, 30 décembre 2026) (#306, #307). **Rien n'y change un lancer** : le poids gravé est celui du rôle, que tout le monde a. Listes et conditions : `lib/atelier.mjs`, et `lib/collection.mjs` pour les matières. Dessin : `lib/gravure.js`. Écran : `app/Bench.jsx`.

| Emplacement | Au départ | À gagner |
| --- | --- | --- |
| **Matière** | Boules de plage, acier brut | Six séries avec les [niveaux](#niveaux-et-collection-de-boules). 80 parties : inox brossé. 250 parties : glace. 700 tirs réussis : carbone noir mat. 2 000 : damas. 5 000 boules jouées : laiton. 10 000 : bois d'olivier. 30 biberons : marbre. 50 carreaux : lave. 7 600 points d'expérience : bronze fumé. 3 tournois à deux gagnés : miroir. 45 défis du jour : verre fumé. 150 contrats : berlingot. Niveau 22 de la campagne de tir : nacre. 150 étoiles aux 100 défis : météorite. Les 100 défis réussis : cloutées. Les quatre de MS PASTAGA sont plus bas |
| **Stries** | D'origine, un anneau, double sillon, quartiers d'orange | 5 carreaux ou palets : au fer. 10 défis du jour : vagues. 32 contrats : croix. Niveau 7 de la campagne de tir : chevrons. 250 tirs réussis : quadrillage. 30 des 100 défis : spirale |
| **Poinçon** | D'origine, double filet | 18 défis du jour : soleil. 20 victoires au Candou : cigale. 3 victoires sur chaque terrain : rose des vents. 115 victoires : blason. 235 contrats : L'ÉPIQUE |
| **Nom** | Sans nom, trois initiales | 1 victoire : 8 lettres droites. 25 victoires avec le même poids : 8 lettres en arc et le poids. 50 victoires : nom entier, 16 lettres, et le poids |
| **Repère** | Sans, points, traits, chiffres romains | 12 défis du jour : losanges |

- **MS PASTAGA, le rival d'OBTUS, signe quatre matières** (#324), avec son propre poinçon à la place de celui d'OBTUS (`house`, `lib/collection.mjs`) : D'origine, Double filet et Blason portent son logo, comme le nom en arc ou entier. Sans nom gravé, le modèle et le poids prennent sa place.
  - **MS Dimanche** : inox satiné, ceinture émaillée marine entre deux fils blancs. 2 500 boules jouées.
  - **MS Très Tendre** : acier martelé à la main, marine dans les joints. 140 carreaux.
  - **MS 13-0** : carbone tressé noir, un fil rouge autour. 1 400 tirs réussis.
  - **MS Haute Couture** : cuir blanc, cousu d'un fil rouge qui serpente entre les gravures. 280 victoires.
- Parties, victoires, tirs, boules, carreaux, palets et biberons comptent en ligne, comme les [stats](#mon-profil).
- **La boule prend toute la place du joueur**, et tourne sous le doigt. Elle montre d'elle-même le côté que l'on change et s'y balance doucement. Elle se dessine à part, sans arrêter l'écran.
- **Tout s'essaie, même fermé**, avec sa condition dessous. Seul ce qui est gagné est gardé.
- **Le creux des lettres** (`creux`), sous Poinçon et Nom : métal nu ou noirci au départ, doré après 3 carreaux ou biberons au Candou dans des parties gagnées en ligne. Ni bleu ni orange, qui sont les équipes.
- **Les lettres s'écrivent sous la boule.** Sans rien écrire, c'est le pseudo. Mêmes lettres que pour un pseudo : lettres latines, chiffres, espace, apostrophe, point, tiret.
- **Le repère** distingue les trois boules d'un joueur : I, II, III, dans l'ordre où elles sont lancées.
- **L'usure se compte par triplette** (#311) : une matière et un poids, donc trois jauges par matière. Chaque partie finie, en ligne ou contre l'ordi, l'augmente de 1. Les entraînements, le tir de précision, les 100 défis, le défi du jour, une partie avec un enfant et une partie quittée ne comptent pas.
  - Quatre âges : « Sortie d'usine », « Bien en main » à 8 parties, « Elle a du vécu » à 40, « Boule de légende » à 150. L'usure se voit dès la première, vite d'abord puis de plus en plus lentement, et s'arrête à 150 : le nom et la marque se lisent encore.
  - Méplats, éclats, rayures, teinte qui part, rouille ou poussière dans les creux selon la matière (`ages`, `lib/boule-matters.js` et `lib/boules.js`). Les marques d'une triplette restent à leur place et de nouvelles s'ajoutent. Les gravures d'usine s'usent aussi.
  - **« Passer au chiffon »**, sous la boule à la ligne Matière, rend le brillant et enlève la poussière et une partie de la rouille. Les marques restent. C'est gratuit, autant de fois que l'on veut, et le brillant s'en va peu à peu en 10 parties (`shine`, `lib/atelier.mjs`).
  - Avec plusieurs poids joués, on choisit sous la liste lequel regarder. En partie, c'est celui du rôle qui sort, et tout le monde voit son usure, fixée au départ de la partie. Les boules des ordis restent neuves.
  - Le compte des parties suit le compte Google. Entre deux appareils, le plus grand nombre gagne.
- Graver une boule de plage bouche ses nervures. Les boules à rayures, à clous ou à dessins ont une plaque lisse sous la marque.
- **De loin, le dessin se simplifie** : matière plus calme et stries plus larges, pour reconnaître une boule de quelques points. Les gravures et les repères se lisent en [rapprochant l'image](#voir-qui-a-le-point), pas dans la loupe.
- **Tout le monde voit la gravure**, hors ligne et en ligne. Le serveur ne garde que des choix connus et des lettres permises. Elle est fixée au départ de la partie, comme les boules. Les ordis n'en ont pas.
- Les choix (`pc-atelier`) suivent le pseudo, comme [le reste de « Mon joueur »](#mon-joueur). Les parties par triplette (`pc-triplettes`) et ce qui est gagné suivent le compte Google.
- **Ce que l'on avait déjà mérité à l'ouverture de l'atelier est ouvert tout de suite**, sans passer par la sacoche. Les compteurs nouveaux partent de zéro : palets, victoires par terrain et par poids, exploits du Candou.

### Mon perso

Le personnage lui-même : les étapes Corps, Visage, Tête, Tenue et Flocage de [« Mon joueur »](#mon-joueur) (Julian, 27 décembre 2026). Ouvert à tous depuis le 30 décembre 2026. En partie, chacun a déjà [son propre perso](#un-perso-pour-chacun).

- **C'est le vrai perso, le même qu'en partie** (Julian, 30 décembre 2026) (#228). Il est debout dans son rond, une de ses boules à la main, et respire. Une nouvelle coupe ou un autre corps se télécharge la première fois : l'ancien reste affiché jusque-là, avec « En cabine… ». Code : `lib/mirror.js`, `figureFor` (`lib/people.mjs`).
- « Voir de dos » le retourne, et les espadrilles du bouliste s'inspectent pied par pied. La liste de toutes les pièces, faites ou à faire, est dans [VESTIAIRE.md](VESTIAIRE.md), plus dans le jeu.
- Sans 3D, une silhouette le remplace.
- **Seuls les choix qui se voient en 3D sont montrés** (`missing`, `lib/perso.mjs`) : base, carrure, taille, âge (45 ou 70 ans), peau, bronzage, tatouage et sa place, signes, forme du visage, menton, nez, yeux et leur couleur, sourcils, bouche, oreilles, humeur, coupes, mèches, barbes, vêtements du club, bas, chaussures sauf les palmes, chaussettes sauf « Sans », bijoux, serviette, foulard et tout ce qui pend à la ceinture, chapeaux, façons de porter, lunettes sauf le masque de plongée. Le reste attend son modèle : personne ne le porte ni ne l'envoie.
- **La carrure change tout le corps ensemble** (#259) : buste, hanches, épaules, bras, jambes et cou, le ventre un peu plus vers l'avant. La taille perd au plus 22 % (« Sec comme un sarment » pour une mamé) et gagne au plus 18 % (« Bon vivant » pour une mamé). Les mains, les pieds, la tête et les os ne bougent pas : le geste et la prise de la boule sont les mêmes pour tous. La tête tient entre 7 et 8,2 fois dans la hauteur. Sur les deux visages déjà larges, « Ronde » et « Carrée » élargissent moitié moins. Code : `lib/cup-shape.js`, mesuré par `tests/proportions.test.mjs`.
- **Un visage à soi** (#300) : 7 formes de visage, 5 mentons, 9 nez, 6 formes d'yeux, 7 sourcils (droits, fins, arqués, épais, en broussaille, monosourcil, avec une encoche), 5 bouches, 4 oreilles, 5 humeurs, 11 couleurs d'yeux dont deux paires vairons. « D'origine » garde les yeux du corps. Les cheveux, la barbe et les lunettes suivent le visage. Les formes viennent de MakeHuman, comme le corps.
- **Les marques de la peau** (#301), libres pour tout le monde. Code : `lib/marks.mjs`.
  - « Signes », à l'étape Visage, un à la fois : taches de rousseur, joues rouges, rides, grain de beauté (joue gauche, joue droite ou près des lèvres), cicatrice au sourcil gauche, pansement sur la joue gauche ou à un doigt de la main droite. Les taches de rousseur, les rides et les rougeurs ont aussi leur curseur, et peuvent s'ajouter à un autre signe.
  - « Bronzage », à l'étape Corps : la marque du tee-shirt sur les bras, le cou et au-dessus des chaussettes, la marque des lunettes, ou « Été au boulodrome », les deux avec le nez et les joues rougis.
  - « Tatouage », à l'étape Corps : ancre, cigale, soleil ou boules croisées, sur un avant-bras ou un mollet, à droite ou à gauche. Une manche longue ou un pantalon le cache. Il reste du même côté chez un gaucher.
- **La longueur des jambes et des bras** se règle derrière « Régler », à la ligne Taille (#304) : jusqu'à 9 % de plus ou de moins pour les jambes, 8 % pour les bras. La taille choisie ne bouge pas, les pieds restent posés, et la boule part au même endroit et au même moment pour tous.
- **La posture** se choisit à l'étape Corps (#304) : naturelle, bien droit, épaules voûtées, déhanché ou menton relevé. Elle se voit au repos, debout dans le rond avant de tirer et au bord du terrain, et s'efface quand le geste commence ou quand on s'accroupit pour pointer. Libre pour tout le monde. Code : `lib/allure.js`.
- **30 réglages fins** (`dials`, `lib/perso.mjs`), libres pour tout le monde, en 21 crans, ou 11 pour le ventre, le double menton, les taches de rousseur, les rides, les rougeurs, les cheveux blancs et les poils blancs :
  - corps : taille (4 % de moins à 4 % de plus), corpulence, ventre (environ 10 cm au plus, moins sur une forte carrure), épaules (2,2 cm de chaque côté au plus) ;
  - peau : plus claire ou plus foncée, plus rosée ou plus dorée ;
  - visage : mâchoire, pommettes, hauteur du menton, double menton, longueur, largeur et pointe du nez, taille, écart et inclinaison des yeux, hauteur et épaisseur des sourcils, largeur de la bouche, lèvres, taille et écart des oreilles, lobe attaché ou libre, taches de rousseur, rides, joues et nez rouges ;
  - tête : cheveux blancs, poils blancs.
- **Aucun extrême ne casse un perso** : la carrure et la corpulence réunies restent entre les deux carrures les plus marquées, et la taille entre 1,52 m et 1,93 m.
- **Chacun a gardé son perso** à l'arrivée de ces choix (#300) : rien ne change tant qu'on n'y touche pas.
- **Le jean et le bas de survêtement** ont leur vraie coupe, comme les autres [bas](#mon-joueur). Le sponsor de poitrine est en face de la cigale, à la même hauteur. Ce qui pend à la ceinture est posé sur la hanche, quelle que soit la carrure.
- **513 variantes et 115 couleurs prévues.** La liste complète est dans [PERSO-3D.md](PERSO-3D.md).
- **Le corps, le visage, les cheveux, la barbe et les couleurs sont libres** pour tout le monde. Les sponsors, vêtements, accessoires et gestes de victoire se gagnent, par l'expérience, les contrats du bar, les victoires et les parties en multi, la campagne de tir, les 100 défis ou le défi du jour, avec les mêmes conditions que les [boules](#niveaux-et-collection-de-boules). Les pièces sans modèle restent à compléter et les essais premium ne se vendent pas.
- **Un haut se floque** (Julian, 30 décembre 2026) (#323), à l'étape Flocage, sur tous les hauts, polo compris. Tout le monde le voit en ligne. Code : `lib/flocage.mjs`.
  - **Nom au dos** : le pseudo du joueur, après 8 victoires en multi. Aucun autre texte ne s'écrit.
  - **Numéro**, libre : 0, 1, 3, 7, 9, 10, 11, 13, 18, 22, 31, 64, 81, 99, 690, 710 ou 730.
  - **Rôle au dos**, libre : Pointeur, Milieu ou Tireur. C'est un mot sur un habit : il ne change pas le [rôle](#rôles) joué.
  - **Écusson** côté cœur : aux deux boules (libre), à la cigale (15 contrats du bar), au soleil (28 réussis aux 100 défis), à l'ancre (105 contrats du bar), à l'étoile (145 victoires en multi) ou de la fédé (285 contrats du bar). « Celui d'origine » laisse le haut comme il est.
  - Dans le dos, le nom, le numéro, le rôle et le sponsor se rangent l'un sous l'autre, et prennent la place du dessin du haut et du nom de l'équipe. Avec le Maillot de champion, « CHAMPION DU PASTAGA » passe au-dessus.
  - Le dé des tenues garde le flocage. Ni les ordis ni un enfant n'en ont.
- **Sponsors indépendants** : poitrine, dos et manches, séparément ou sans sponsor. TCHATCHE PIZZA est disponible au départ et OBTUS après un titre en tournoi à deux, MS PASTAGA après 7 500 boules jouées en multi. RICARREAU et VINOBOULIE disparaissent des tenues si un enfant joue. Le polo Calanque est libre, la veste Mistral demande trois niveaux de tir, la Sélection des Îles et les baskets OBTUS un titre du tournoi à deux. Les espadrilles du bouliste sont libres. Finale Minuit ne peut être qu’essayée.
- **Quarante-six hauts ont leur vraie coupe** au lieu du polo repeint : T-shirt (libre), veste Mistral (niveau 3 de la campagne de tir), marinière (1 500 points d'expérience), chemise à fleurs (11 000 points d'expérience), sweat de la fédé (niveau 20 de la campagne de tir), sweat MS Pastaga (35 victoires en multi), T-shirt MS Pastaga (45 victoires en multi), polo Shiltonton (120 victoires en multi), polo Eldérape (180 contrats du bar), sweat Au Fer (140 contrats du bar), T-shirt Vieux-Port (75 contrats du bar), chemisette Shiltonton (niveau 22 de la campagne de tir), T-shirt Club Pétard (3 200 points d'expérience), sweat Club Pétard (60 réussis aux 100 défis), doudoune Obtus (75 réussis aux 100 défis), chemise du dimanche (5 500 points d'expérience), veste de travail (niveau 14 de la campagne de tir), chemise à carreaux (6 600 points d'expérience), coupe-vent Décathlong (55 contrats du bar), T-shirt Obtus (80 contrats du bar), chemisette vichy (8 600 points d'expérience), polo MS Pastaga (75 victoires en multi), polo de rugbyman (10 500 points d'expérience), T-shirt de la fédé (niveau 17 de la campagne de tir), T-shirt Club Pétard à barres (115 contrats du bar), maillot années 90 (13 000 points d'expérience), polo Obtus (145 contrats du bar), polo de la fédé (niveau 18 de la campagne de tir), polo à écharpe (15 700 points d'expérience), T-shirt Eldérape (165 contrats du bar), veste MS Pastaga (125 victoires en multi), sweat zippé Au Fer (230 contrats du bar), coupe-vent Eldérape (205 contrats du bar), softshell Obtus (270 contrats du bar), veste de la fédé (niveau 23 de la campagne de tir), sweat zippé Shiltonton (180 victoires en multi), marcel (libre), débardeur Club Pétard (135 contrats du bar), débardeur Eldérape (175 victoires en multi), débardeur de la fédé (185 contrats du bar), polo zippé MS Pastaga (165 victoires en multi), polo zippé Obtus (195 contrats du bar), polo zippé Eldérape (245 contrats du bar), gilet Au Fer (255 contrats du bar), gilet de la fédé (155 victoires en multi), gilet Shiltonton (190 victoires en multi). Le débardeur montre les épaules, le gilet se porte sur un T-shirt. Une coupe se télécharge la première fois qu'un joueur de la partie la porte, 150 à 360 Ko. Sans elle, il garde le polo. Fiches : [VESTIAIRE.md](VESTIAIRE.md#les-hauts-à-leur-propre-coupe).
- **Trente-huit bas ont leur vraie coupe** au lieu du bermuda allongé ou repeint (`lib/garde-robe-bas.mjs`) : jean (libre), bas de survêtement (15 victoires en multi), jogging MS Pastaga (65), bas de survêt Obtus (110), bermuda Shiltonton (140), short Décathlong (50 contrats du bar), short Obtus (110), short de bain (160), jogging Au Fer (220), pantalon cargo (3 900 points d'expérience), pantalon Eldérape (5 000), pantalon de toile (10 000), velours de papé (10 réussis aux 100 défis), bermuda Club Pétard (70), bermuda de la fédé (niveau 15 de la campagne de tir), pantalon de la fédé (niveau 21), jupe (libre), jupe à fleurs (125 contrats du bar), jupe de la fédé (175), kilt du cousin (19 000 points d'expérience), jogging Décathlong (45 parties finies en multi), short MS Pastaga (100 parties finies en multi), short Eldérape (150 tirs réussis en multi), jogging Club Pétard (180 parties finies en multi), short de bain rayé (35 carreaux en multi), bermuda madras (100 étoiles aux 100 défis), jupe en jean (125 étoiles aux 100 défis), cargo de chasseur (400 tirs réussis en multi), jupe plissée MS Pastaga (75 carreaux en multi), bermuda MS Pastaga (210 victoires en multi), short de la fédé (215 contrats du bar), pantalon de peintre (225 contrats du bar), bermuda Obtus (550 tirs réussis en multi), pantalon de mariage (200 parties finies en multi), pantalon Shiltonton (230 victoires en multi), bermuda Au Fer (265 contrats du bar), jean rapiécé (280 contrats du bar), pantalon de cuistot (300 parties finies en multi). Une jupe a un petit short dessous, qu'on voit quand on s'accroupit. La teinte au choix va au bermuda, au short, au jean, à la jupe, au pantalon de toile et au velours : les autres gardent leurs couleurs. Tous vont à toutes les carrures et ne changent rien au jeu. Si le fichier n'arrive pas, le bermuda reste porté.
- **Trente-neuf paires de chaussures et vingt-sept paires de chaussettes ont leur vraie forme** (`lib/garde-robe-pieds.mjs`), en plus des baskets, des espadrilles du bouliste et des chaussettes basses du départ.
  - Chaussures : espadrilles (libre), montantes en toile (libre), baskets OBTUS (1 titre en tournoi à deux), claquettes (4 400 points d'expérience), mocassins (16 500 points d'expérience), sandales de curé (22 000 points d'expérience), charentaises (7 jours de défi), marche Décathlong (30 contrats du bar), claquettes Obtus (28 victoires en multi), espadrilles catalanes (35 réussis aux 100 défis), montantes Club Pétard (45 réussis aux 100 défis), baskets de salle usées (95 contrats du bar), course MS Pastaga (85 victoires en multi), baskets de la fédé (niveau 17 de la campagne de tir), claquettes Club Pétard (16 jours de défi), course fluo de tonton (9 500 points d'expérience), course Eldérape (170 contrats du bar), espadrilles Shiltonton (85 réussis aux 100 défis), montantes Au Fer (260 contrats du bar), mocassins bicolores (niveau 23 de la campagne de tir), mocassins Shiltonton (170 victoires en multi), claquettes MS Pastaga (110 parties finies en multi), claquettes Décathlong (135 parties finies en multi), espadrilles marinières (62 réussis aux 100 défis), espadrilles lavande (défi du jour fini 65 fois), claquettes Eldérape (280 tirs réussis en multi), course de la fédé (niveau 19 de la campagne de tir), baskets Club Pétard (88 réussis aux 100 défis), baskets MS Pastaga (205 victoires en multi), charentaises de tata (défi du jour fini 90 fois), montantes Obtus (315 contrats du bar remplis), course Obtus (580 tirs réussis en multi), mocassins framboise (26 000 points d’expérience), baskets de peintre (335 contrats du bar remplis), baskets Eldérape (340 contrats du bar remplis), vernies de mariage (190 étoiles aux 100 défis), course Au Fer (350 contrats du bar remplis), baskets Shiltonton (270 victoires en multi), montantes léopard (130 carreaux en multi).
  - Chaussettes : remontées (libre), socquettes (libre), rayées (13 500 points d'expérience), dépareillées (5 jours de défi), chaussettes de la fédé (niveau 11 de la campagne de tir), chaussettes MS Pastaga (22 victoires en multi), losanges de papé (14 200 points d'expérience), chaussettes Club Pétard (55 réussis aux 100 défis), chaussettes Obtus (130 contrats du bar), chaussettes Décathlong (75 parties finies en multi), boules et cochonnets (42 carreaux en multi), laine de mamé (40 carreaux ou palets en multi), olives (75 étoiles aux 100 défis), citrons (72 réussis aux 100 défis), chaussettes Eldérape (200 tirs réussis en multi), damier (220 parties finies en multi), de Noël (défi du jour fini 60 fois), chaussettes Shiltonton (195 victoires en multi), hautes Obtus (480 tirs réussis en multi), blanches de la fédé (niveau 21 de la campagne de tir), sardines (90 carreaux en multi), hautes MS Pastaga (220 victoires en multi), chaussettes Au Fer (310 contrats du bar remplis), d’arbitre (320 contrats du bar remplis), flammes (850 tirs réussis en multi), trouées (350 parties finies en multi), cigales (29 000 points d’expérience).
  - La teinte au choix va aux baskets du départ, aux montantes en toile, aux espadrilles, aux socquettes et aux chaussettes remontées. Les autres gardent leurs couleurs. Dans des claquettes ou des sandales, on voit la chaussette. Sous un pantalon, les chaussettes hautes sont raccourcies, et les montantes aussi sauf sous un jogging.
  - Elles vont à tout le monde et ne changent rien au jeu. Si le fichier n'arrive pas, les baskets et les chaussettes du départ restent portées.
- **Chapeaux et lunettes ont leur vraie forme** (`lib/garde-robe-tete.mjs`), en plus de la casquette, du bob, du béret, de la visière et des lunettes de vue, rondes et de soleil.
  - Chapeaux : bonnet (libre), chapeau de paille (6 200 points d'expérience), bandana (250 contrats du bar), canotier (25 réussis aux 100 défis), capeline (20 victoires en multi), casquette à hélice (14 jours de défi), couronne du roi du carreau (niveau 24 de la campagne de tir), casquette de papé (1 900 points d'expérience), casquette MS Pastaga (12 victoires en multi), casquette Décathlong (20 contrats du bar), visière de croupier (15 réussis aux 100 défis), bonnet de marin (4 700 points d'expérience), casquette de la fédé (niveau 9 de la campagne de tir), casquette à filet Club Pétard (45 contrats du bar), casquette à filet Obtus (68 contrats du bar), bonnet de la fédé (niveau 13 de la campagne de tir), bob MS Pastaga (95 victoires en multi), visière Eldérape (100 contrats du bar), bob Club Pétard (65 réussis aux 100 défis), bob à fleurs (11 700 points d'expérience), bonnet Obtus (155 contrats du bar), bandana Au Fer (80 réussis aux 100 défis), casquette Eldérape (190 contrats du bar), casquette Shiltonton (160 victoires en multi), casquette Au Fer (240 contrats du bar), bob Décathlong (90 parties finies en multi), bonnet de mamé (80 carreaux ou palets en multi), bob léopard (défi du jour fini 55 fois), bob pastèque (110 carreaux en multi), sombrero (défi du jour fini 75 fois), bob Obtus (450 tirs réussis en multi), bob de la fédé (305 contrats du bar remplis), visière MS Pastaga (215 victoires en multi), chapeau melon (180 étoiles aux 100 défis), feutre gris (23 000 points d’expérience), toque de cuistot (325 parties finies en multi), bonnet Eldérape (750 tirs réussis en multi), casquette à filet Au Fer (330 contrats du bar remplis), bonnet Shiltonton (260 victoires en multi), haut-de-forme (120 carreaux en multi), casquette de routier (375 parties finies en multi), casquette de chasseur (1 000 tirs réussis en multi), feutre Shiltonton (250 victoires en multi).
  - Lunettes : aviateur (niveau 12 de la campagne de tir), en cœur (21 jours de défi), soleil Décathlong (35 contrats du bar), de lecture (5 850 points d'expérience), soleil Obtus (85 contrats du bar), papillon de mamé (25 jours de défi), sport MS Pastaga (105 victoires en multi), aviateur de la fédé (niveau 19 de la campagne de tir), grosses mouches (17 200 points d'expérience), sport Eldérape (210 contrats du bar), étoiles Club Pétard (95 réussis aux 100 défis), soleil Shiltonton (200 victoires en multi), de comptable (150 parties finies en multi), marguerites (défi du jour fini 35 fois), de lecture de tata (défi du jour fini 50 fois), soleil Eldérape (350 tirs réussis en multi), géantes (60 carreaux en multi), octogonales (140 étoiles aux 100 défis), fleurs Club Pétard (165 étoiles aux 100 défis), rondes de rockeur (21 000 points d’expérience), vue MS Pastaga (185 victoires en multi), vue de la fédé (275 contrats du bar remplis), aviateur de nuit (24 000 points d’expérience), pixels (275 parties finies en multi), soleil Au Fer (290 contrats du bar remplis), vue Décathlong (295 contrats du bar remplis), sport Obtus (620 tirs réussis en multi), mouches de star (100 carreaux en multi), vue Shiltonton (240 victoires en multi), sport de 1987 (27 000 points d’expérience).
  - **Façon de porter**, libre : une casquette, à filet ou non, se met visière devant, à l'envers ou de travers. La ligne ne se montre que pour ces casquettes.
  - **Façon de porter un haut**, libre et sans effet sur le jeu (#323) : comme il tombe, rentré, col relevé, manches retroussées, ou plusieurs à la fois. Le choix reste quand on change de haut, et ce que le nouveau ne sait pas faire est laissé de côté. La ligne ne se montre que pour un haut qui a au moins une façon (`waysOf`, `lib/garde-robe.mjs`) :

    | Haut | Rentré | Col relevé | Manches retroussées |
    | --- | --- | --- | --- |
    | T-shirts à leur vraie coupe | oui | | |
    | Marinière | oui | | oui |
    | Polos à manches courtes, chemisettes | oui | oui | |
    | Polos à manches longues, chemises | oui | oui | oui |
    | Sweats, vestes | | | oui |

    Le polo du club, le polo Calanque, le maillot rétro et la doudoune n'en ont pas.
  - La teinte au choix va à la casquette, au bob, au béret, à la visière, au bonnet, et aux lunettes de vue, rondes et de soleil. Les autres gardent leurs couleurs.
  - Ils ne changent rien au jeu : les verres teintés n'assombrissent pas l'écran.
- **La couleur de l'équipe se lit sur le haut** : tout le polo ou ses empiècements, et **une seule touche** (bande, flanc ou brassard) sur les trente-six hauts ci-dessus, qui gardent leurs couleurs (Julian, 30 décembre 2026). Aucune autre pièce n'a le bleu ni l'orange des équipes.
- Le choix reste sur l'appareil et suit le pseudo sur les autres. En ligne, il part avec les boules et le rond, change aux mêmes moments, et [tout le monde le voit](#chacun-sa-tête). Sans réseau, il est envoyé à l'ouverture suivante.
- Aucun effet sur le jeu. Un perso plus grand ne voit pas mieux : la caméra monte seulement assez pour voir [par-dessus lui](#le-lanceur), et la visée, les jauges et le lâcher sont les mêmes.

#### Un perso pour chacun

Personne n'a à composer son perso pour en avoir un (Julian, 30 décembre 2026) (#219). Code : `newLook` (`lib/perso.mjs`), `settlePerso` (`lib/friends.mjs`).

- **Un perso est tiré au hasard, une seule fois, puis gardé** :
  - à la création du pseudo ou du compte. S'il en avait déjà un sur l'appareil, le joueur le garde ;
  - à l'ouverture du jeu, pour un pseudo ou un compte d'avant qui n'en a pas ;
  - sur l'appareil, à la première ouverture, pour qui joue sans pseudo.
- **Le perso du compte est le même sur tous les appareils.** Seul un choix du joueur dans « Mon joueur » le change.
- **Deux amis ne reçoivent pas le même corps**, tant qu'il en reste un de libre.
- **Le tirage se tient** : homme ou femme à égalité, barbe de la couleur des cheveux et seulement pour un homme, coupe selon l'âge (trois sur dix parmi les vingt dernières, #302), cheveux gris ou blancs pour un papé ou une mamé, ni bleu ni rose. Le visage est tiré aussi, avec une couleur d'yeux qui va avec la peau et les cheveux, deux traits marqués au plus et un curseur du visage sur trois, à 3 crans au plus (#300). Un sur deux environ a un grain de beauté ou des taches de rousseur, trois sur sept une marque de bronzage, un sur trois un tatouage (#301). Un sur quatre a un bijou libre : puce, alliance ou bracelet (#303). Les extrêmes restent pour ceux qui les choisissent. Rien de ce qui se gagne n'y est, ni ce qui n'a pas encore de modèle. Un nouvel homme sur quatre reçoit une des dernières barbes ou moustaches, et trois adultes sur dix quelques cheveux blancs, 5 crans au plus. Seize sur cent, sauf les papés et les mamés, ont une mèche, blonde le plus souvent, et le papé aux sourcils marqués les a en broussaille six fois sur dix (#302).
- **Sa tenue va ensemble** (`outfit`, `lib/tenues.mjs`) (#323). Un nouveau reçoit un haut, un bas, des chaussures et des chaussettes parmi les pièces libres. Le **dé** de « Mon joueur » pioche dans tout ce que le joueur a gagné. Il part d'une pièce, le haut trois fois sur cinq, le bas ou les chaussures sinon, et lui donne un air : sport, ville ou plage. Le reste suit cet air, avec un seul motif voyant et une seule marque à la fois. Une fois sur deux, il suit la marque de la première pièce aussi loin que le joueur l'a. Toutes les pièces gagnées peuvent sortir.
- Un joueur dont le perso n'est pas connu, comme dans un salon ouvert avant cette règle ou une seconde personne sur le même appareil, en a un tiré de son prénom : le même à chaque fois et chez tout le monde. Son visage reste simple, comme avant (#300).

### Aider à régler le jeu

- Le jeu compte ce que font les vraies personnes, en ligne et contre les ordis hors ligne, pour régler la difficulté sur des faits : lancer choisi, distance, rôle, précision du geste, résultat, vote et tir forcé, buts nuls, terrain choisi ou tiré au hasard, format, score, durée, son coupé (Julian, 26 décembre 2026).
- **Rien ne dit qui joue** : ni nom, ni compte, ni message. Tout s'efface après 90 jours environ. Le détail est dans la page de confidentialité.
- Ne sont jamais comptés : les coups des ordis, même à la place d'un joueur, les parties où joue un enfant, le tir de précision, le défi du jour et les 100 défis.
- Une case en bas de « Mon profil », cochée au départ, permet de refuser, sur cet appareil. Elle coupe aussi le compte des phrases de Dédé.
- Compter ne change rien à la partie, même sans réseau.

## Profil des autres joueurs

**Toucher un joueur ouvre son profil** (Julian, 25 décembre 2026). Aucun effet sur le jeu.

- **Où toucher** :
  - dans un salon, la place d'un autre joueur. Sa propre place sert toujours à choisir son rôle, ou sa boule et son rond en tête-à-tête. Quand le capitaine fait les équipes « À la main », toucher un joueur le choisit pour le déplacer, et un lien « Voir le profil de… » apparaît sous les équipes ;
  - en partie, son nom dans la liste des joueurs en ligne, dans l'ordre de jeu, ou sous le tableau de « Stats », qui montre tout le monde, hors ligne aussi. À la fin d'une partie en ligne, son nom dans les réponses pour la revanche. Son nom dans le tableau de score, sur ordinateur comme sur téléphone (Julian, 28 décembre 2026) ; en équipe, celui dont c'est le tour ouvre l'ordre de jeu, qui mène aussi aux profils. Dans le score et la liste, le nom ne répond pas pendant une jauge ni pendant un lancer ;
  - dans « Mes amis », le nom d'un ami.
- **En équipe, le profil d'un coéquipier porte « Échanger nos rôles », le sien « Changer de rôle »** : ils ouvrent l'écran des [rôles](#rôles), l'échange avec ce coéquipier déjà posé. L'ordre de jeu de son équipe a aussi « Changer les rôles ». Rien de tout cela sur le profil d'un adversaire.
- **Une personne** : niveau, connexion en ligne, boules, rôle, rond, ses chiffres dans la partie en cours, puis les mêmes [stats](#mon-profil) que dans « Mon profil ». Elles arrivent avec elle dans le salon, avec ou sans compte Google, et comptent aussi les parties finies dans ce salon.
- **Un ordi** : « C'est un ordi », son [niveau](#ordis) (au [tournoi à deux](#tournoi-à-deux), son portrait, ses étoiles et sa façon de jouer), ses boules, son rôle et ses chiffres dans la partie. L'ordi qui remplace un joueur parti le dit, et joue au niveau Club.
- **Hors ligne**, seul le joueur a un niveau et des stats. Les ordis n'ont que leurs boules et leurs chiffres de la partie.
- **Un ami hors d'un salon** : niveau et stats s'il a connecté son compte Google. Sinon ils sont restés sur son appareil, et le jeu le dit.
- Pendant une partie en ligne, le temps du tour continue. Hors ligne, les ordis attendent la fermeture du profil.
- Un joueur dont le jeu date d'avant ces profils n'envoie pas ses stats : le profil l'indique. Rien n'est vérifié par le serveur, comme pour le niveau.

### Bilan à côté du nom

- **Victoires et défaites de chaque personne**, victoires en vert puis défaites en rouge, par exemple « Ludo 12 - 8 » (Julian, 25 décembre 2026) : à sa place dans un salon, dans la liste des joueurs en ligne, dans « Stats » et dans « Mes amis ». C'est son bilan [en ligne](#mon-profil), sans les parties hors ligne.
- Rien pour un ordi, ni pour une personne sans stats connues : ami sans compte Google, jeu ouvert avant les profils. Il ne s'affiche pas dans le score, pour garder le haut de l'écran léger.

### Bilan entre deux joueurs

**Qui gagne quand on joue contre lui, et ce que ça donne quand on joue avec lui** (Julian, 25 décembre 2026). Trois comptes séparés, seulement en ligne, toujours dans le sens « gagnées - perdues » de celui qui regarde :

| Compte | Parties comptées |
| --- | --- |
| **Tête-à-tête** | À 1 contre 1 |
| **Contre** | Tous les autres formats, dans deux équipes adverses, peu importe les partenaires |
| **Ensemble** | Dans la même équipe. Ces parties ne comptent jamais dans « Contre » |

- **Où le voir** : les trois sur le [profil d'un autre joueur](#profil-des-autres-joueurs) et d'un ami, sous « Toi et Théo ». Le tête-à-tête s'écrit aussi dans le salon et sur le résultat, « Face-à-face : toi 5 - 3 Théo », dès qu'une partie a compté.
- **Il faut un [pseudo](#amis-et-invitations) chacun**, avec ou sans compte Google, choisi avant le lancement : c'est lui qui dit au serveur qui joue. Changer de pseudo garde les bilans. Pas besoin d'être amis.
- **Quand une partie compte** : aucun [enfant](#un-enfant-dans-une-partie-normale) n'y joue, elle est finie, et chacun des deux a lancé lui-même au moins une boule. Les ordis n'empêchent rien dans les équipes, mais n'ont pas de bilan. La revanche compte comme une autre partie.
- **Quitter avec le bouton après un point marqué est une défaite** contre chaque adversaire qui a un pseudo et a déjà lancé, avec les règles des [stats](#mon-profil). Rien n'est compté avec les partenaires. Ceux qui restent finissent la partie, qui compte entre eux.
- **Une coupure n'arrête pas la partie** : l'ordi joue pour l'absent, et le résultat final compte pour lui.
- C'est le serveur qui compte, à partir du résultat qu'il a simulé. Personne ne voit le bilan entre deux autres joueurs.
- **Les bilans partent de zéro** : les parties en ligne d'avant n'étaient pas gardées. Supprimer son pseudo ou son compte efface ses résultats, donc aussi le bilan que les autres avaient avec lui.

### Reconnaître un ordi

- Les ordis portent des prénoms : Marius, Fanny, Jo le Bar, Zézette, Tonton Jo et Nine, plus ceux du [tournoi à deux](#les-cinquante-joueurs), et ont chacun [leur tête](#chacun-sa-tête). Une personne peut choisir le même prénom.
- **Une étiquette crème avec un robot suit donc leur prénom** : dans le salon, le score, la liste des joueurs, l'ordre de jeu, les mesures et la fin de mène. Elle dit « Ordi », ou montre le robot seul là où la place manque. Hors ligne comme en ligne, sur téléphone comme sur ordinateur.

## La Fanny

Une partie perdue sans un seul point, en 7 comme en 13, se termine par une courte scène dessinée, avant le résultat. Elle remplace la joie du [lanceur](#le-lanceur). **Aucun effet sur le jeu.** Elle se joue sur tous les terrains, hors ligne comme en ligne, dans tous les formats, ordis compris. Le tir de précision, le défi du jour et les 100 défis n'en ont pas. Code : `lib/fanny.mjs`, `app/Fanny.jsx`.

- **La scène** : les volets de « Chez Fanny » s'ouvrent sur une ânesse de Provence, vue de dos. Les perdants sont des boules au foulard de leur équipe. Chacun saute lui donner un baiser, qui laisse une trace de rouge à lèvres, et la queue de l'ânesse renvoie le dernier. Les gagnants rient à côté, un verre à la main.
- **Les phrases** se lisent, elles ne s'entendent pas. En équipe, chaque perdant est appelé par son prénom. En tête-à-tête, le jeu dit « tu » au perdant sur son appareil.
- **Durée** : elle commence quand les boules sont arrêtées. 8,4 s à un perdant, 1,15 s de plus par perdant suivant, puis le résultat s'affiche seul. « Passer », Échap, Espace ou Entrée la coupent.
- **En ligne**, chaque appareil la joue de son côté : elle ne bloque ni les autres ni la revanche, et le chat reste ouvert.
- **La bouche** posée sur la marche des perdants, à la fin de partie, la rejoue. Recharger la page sur un résultat ne la relance pas.
- **Bruits** : les volets, les sauts et le coup de queue reprennent des sons du jeu. Le téléphone vibre au coup de queue.
- Un appareil qui réduit les animations montre une image fixe du baiser, jusqu'à ce que le joueur la ferme.

## Partager le résumé d'une partie

À la fin d'une partie, hors ligne comme en ligne, **« Partager »** ouvre une image à envoyer aux copains. **Aucun effet sur le jeu.**

- **Sur l'image** : le terrain, le format, le score visé, la date, les vainqueurs, le score, les joueurs, le plus beau coup, la pire boule, une phrase de Dédé la Mesure et l'adresse du jeu. Une Fanny a son étiquette, en 13 comme en 7, et [sa scène](#la-fanny) remplace le plus beau coup et la pire boule.
- **Le plus beau coup**, du plus fort au moins fort : carreau, carambolage, biberon, palet, puis la boule pointée la plus près du cochonnet quand elle s'arrête. **La pire boule** : on a tué le chien, nari, boule nulle, trou, casquette, puis la boule pointée la plus loin, à plus de 50 cm. Ce sont les [beaux coups](#beaux-coups) du jeu. À égalité, la plus près (ou la plus loin) l'emporte, sinon la dernière. Sans coup à citer, la case disparaît.
- Les coups des ordis comptent, avec la mention « (ordi) ». Un coup joué par l'ordi à la place d'une personne absente ou trop lente ne compte pas.
- **La phrase de Dédé** se lit, elle ne s'entend pas. À zéro, elle parle de la Fanny. Sinon, elle vient du score (remontée de 5 points en 13 ou de 4 en 7, défaite contre les ordis, un point d'écart, écart d'au moins 8 ou 5 points) ou de la pire boule, si c'est celle d'une personne. Tous les joueurs d'un salon ont la même.
- **Partager** ouvre le partage du téléphone, ou de l'ordinateur s'il en a un. **Télécharger l'image** est toujours proposé. L'image est un JPEG de 1080 × 1350.
- L'image est fabriquée sur l'appareil. Le jeu ne l'envoie pas au serveur et n'en garde pas de copie.
- Le résumé se ferme quand la revanche part. Une partie commencée avant cette version n'a ni plus beau coup ni pire boule. Le tir de précision, le défi du jour et les 100 défis n'ont pas ce résumé.

## Reconnaître son équipe

- Les Cigales sont en **bleu**, Les Fadas en **orange**. Le score, le bouton de lancer et l'anneau des boules, visible [image rapprochée](#voir-qui-a-le-point), prennent la couleur de l'équipe. Le jaune, le crème et le blanc n'appartiennent à personne.
- **Le score montre les prénoms des joueurs, pas le nom de l'équipe** (Julian, 26 décembre 2026), sur téléphone et sur ordinateur. « Les Cigales » et « Les Fadas » restent dans les bandeaux, les annonces, le résultat et la bouche de Dédé.
  - **Sous chaque prénom, ses boules restantes en miniature**, avec leur vrai aspect ([série](#niveaux-et-collection-de-boules) et rôle), pour les reconnaître au sol. Elles n'ont aucun contour (Julian, 26 décembre 2026). Une boule jouée reste à sa place, très estompée. Deux joueurs aux mêmes boules se distinguent par la place de leur prénom et la couleur de l'équipe.
  - **En tête-à-tête, les boules sont à droite du prénom**, sur téléphone (Julian, 27 décembre 2026) comme sur ordinateur (28 décembre 2026) : une seule ligne par joueur. En équipe, elles sont sous le prénom.
  - **Juste après le prénom** (Julian, 27 décembre 2026) : un robot pour un ordi. En ligne, un point pour chaque vraie personne, soi compris : vert si elle est connectée, gris si elle est déconnectée.
  - **Le cochonnet** vient ensuite, en miniature, à la couleur de celui de la mène, chez celui qui le lance (Julian, 27 décembre 2026). Il y reste toute la mène, pour savoir qui avait la main. Après un but manqué, il passe chez l'adversaire qui le pose, même si l'autre équipe joue toujours la première boule.
  - **Ce qui vient d'être lancé clignote** (Julian, 28 décembre 2026), sur téléphone et sur ordinateur : la boule de son joueur, ou le cochonnet à côté du prénom, du lancer jusqu'à la fin de l'image du lancer, au plus 0,75 s après l'arrêt de tout. Un battement dure 0,9 s, de l'image pleine à 15 % (`rolling`, `app/board.css`). Ensuite la boule reste pâle, comme les autres déjà jouées, et le cochonnet redevient fixe ; après un but manqué, il passe alors chez l'adversaire. Aucune autre boule ne bat pendant ce temps. Si l'appareil demande moins d'animations, elle est à 60 %, sans clignoter. Ni pendant un ralenti demandé, ni en mode enfant, ni dans les jeux en solo.
  - **Le prénom du joueur de l'appareil est en vert clair**, les autres en blanc (Julian, 26 décembre 2026), aussi en tête-à-tête. Il n'y a pas d'étiquette « Toi ». Hors ligne, c'est la première personne de l'équipe, et personne si des gens jouent des deux côtés.
  - Le score est au milieu de sa case, avec la même place à gauche et à droite : le « +n » s'affiche à droite sans le décaler. Le tableau est aussi étroit que possible (Julian, 26 décembre 2026) : en tête-à-tête, la largeur suit les prénoms, 236 points au plus, pour 84 de haut ; en équipe, 266 à deux, 284 à trois, et 112 de haut ; un quart de plus sur ordinateur. Prénoms, chiffres et ligne du bas sont centrés en hauteur sur leurs majuscules. Le « +n » y est dehors, à droite du tableau, sur fond blanc.
- **En tête-à-tête, pas de nom d'équipe** : les prénoms le remplacent partout (score, bandeaux, annonces, astuces, résultat). Dans le tableau de score, le sien est en vert clair. Dans le salon, les places s'appellent « En bleu » et « En orange ». Le tir de précision, le défi du jour et les 100 défis gardent leur propre affichage.
- **Un seul tableau de score**, en haut à gauche, sur tous les terrains, sur téléphone comme sur ordinateur (Julian, 28 décembre 2026), où il est agrandi de 25 % (`--big`, `app/topscore.css`). Il n'y a pas de bandeau du tour. Le bandeau de qui a le point n'existe que sur ordinateur.
  - **Le tour** : la prochaine boule du joueur dont c'est le tour est plus grosse et bat (Julian, 26 décembre 2026), et l'autre côté est assombri. Elle ne bouge plus pendant une jauge. Une fois lancée, elle garde sa taille et [clignote](#reconnaître-son-équipe). Au lancer du cochonnet, aucune boule ne bat : c'est le cochonnet qui grossit, bat et porte les secondes. En ligne, les secondes restantes sont écrites dessus, en rouge à la fin ([temps pour jouer](#temps-pour-jouer)).
  - **Le point** : du côté qui l'a, un « **+n** » sur fond blanc, juste à droite du tableau, à l'opposé des boules restantes, dit ce que la mène rapporterait si elle s'arrêtait là. Il n'est pas encore gagné. Le toucher ouvre [les mesures](#voir-qui-a-le-point). Pendant un lancer, il reste tel qu'avant, sans pouvoir être touché, jusqu'à l'[arrêt des boules](#points). Il ne dit pas la distance.
  - **Toucher** le joueur dont c'est le tour affiche l'ordre de jeu, le rôle de chacun et le poids des boules. Toucher un autre prénom ouvre son profil. En ligne et en équipe, toucher la petite flèche blanche ou le vide autour montre qui est connecté. En ligne, un point gris marque un joueur déconnecté, et en tête-à-tête un point vert un adversaire connecté.
  - **Sous les deux lignes**, une ligne fine reste toute la partie : « Premier à 13 » ou « Premier à 7 », et la mène (Julian, 26 décembre 2026). **Au tournoi à deux, elle dit le tour** : « Demi-finale en 13 », « Quart de finale en 7 » (Julian, 31 décembre 2026, #355). L'écran de fin de mène et l'image à partager le disent aussi (`stageOf`).
  - Le tir de précision, le défi du jour et les 100 défis gardent leur affichage.
- **Sur ordinateur**, en plus, un bandeau à gauche dit qui a le point et à quelle distance. Le logo est à droite, à côté des boutons.
  - **Un seul message dit à qui c'est de jouer et quoi faire**, en bas (Julian, 28 décembre 2026) : « Ludo, touche pour lancer », « Ludo, tire en arrière et lâche », « Ludo, touche où elle tombe ». Il n'y a plus de bandeau du tour en haut. Au tour d'un autre, le message du bas le nomme déjà : « Fanny prépare son coup… ».
  - **Rien ne passe sur le tableau de score**, à toutes les largeurs de fenêtre. Le nom d'un beau coup s'affiche à sa hauteur dans une fenêtre de plus de 1320 points, juste dessous sinon.
  - Le tir de précision, le défi du jour et les 100 défis gardent leur bandeau.

## Voir qui a le point

- Quand on joue, la caméra est derrière le rond, à 3 m du sol ou un peu plus haut, tournée vers le cochonnet, et cadre de l'un à l'autre : le rond juste au-dessus des boutons, le cochonnet à 42 % de la hauteur de l'écran sur téléphone droit, à 35 % sur ordinateur et téléphone couché. Au-dessus, le décor se voit : le fond du terrain est à 31 à 38 % de la hauteur sur téléphone droit, à 22 à 31 % ailleurs. Elle recule quand le cochonnet est loin, de 3,5 à 5 m derrière le centre du rond, et jusqu'à 5,9 m sur téléphone droit quand le champ du chat est affiché. Même cadrage sur tous les terrains (`playView`, `lib/cameras.mjs`). Au tir de précision, elle reste plus proche et ne montre pas le rond. [Son joueur](#le-lanceur) est dans le rond, de dos, toujours opaque : **c'est la caméra qui monte pour regarder par-dessus sa tête** (`overHead`), de 3 m jusqu'à 5,4 m au plus, sans déplacer le rond ni le cochonnet à l'écran. Sur un téléphone courant, elle reste entre 3 et 3,5 m, ou 4 m avec le champ du chat ; les 5,4 m ne servent que sur un très petit écran. Une fois la seconde jauge arrêtée, la caméra passe dans son dos le temps de son geste. Les autres plans sont décrits dans [MISE-EN-SCENE.md](MISE-EN-SCENE.md#caméras). Le bouton loupe donne une vue presque à la verticale.
- **Les aides s'effacent au bout de 3 s** (Julian, 27 décembre 2026 : « pour le réalisme »), en 0,4 s, comme les traits du lancer du cochonnet (`aidsNow`, `lib/court.js`). Cela vaut pour tout ce que le jeu affiche de lui-même sur le terrain : l'étiquette « Le point », les écarts, les cercles, la petite fenêtre du point, l'éclat de la boule qui a le point dans la vue du dessus et les anneaux d'une image rapprochée.
  - Les 3 s partent quand les boules sont arrêtées, puis de nouveau au début de notre tour. Elles ne comptent que si l'aide est à l'écran : ni pendant une annonce, ni pendant une vue du lanceur ou un plan large.
  - **Rapprocher l'image les rappelle 3 s** (bouton loupe, molette ou deux doigts). Au tour d'un autre, toucher le terrain pour la vue du dessus aussi.
  - **Ce qui reste** : le repère que le joueur pose et le zoom qui le suit au tir, le mètre, le score et son « +n », et sur ordinateur le bandeau qui dit qui a le point.
  - Pendant un lancer et en fin de mène, l'étiquette « Le point » reste affichée. Le [mode enfant](#une-boule-de-lenfant) et le tir de précision gardent leurs aides.
- **La distance du point** : sur téléphone, à son tour, l'étiquette « Le point » porte aussi l'écart de la boule la mieux placée, le même qu'au mètre. Pendant un lancer, elle n'écrit que « Le point ». Sur ordinateur, le bandeau de gauche le dit déjà.
- **Loupe** : quand on joue, entre les lancers, un cadre rapproche le jeu. Il change avec le lancer choisi (Julian, 25 décembre 2026) :
  - **Sa place sur téléphone droit** (Julian, 30 décembre 2026 : « déplace-moi cette caméra sur mobile », elle cachait la moitié de son joueur) (#271) : **tout en haut, contre le bord droit, 10 points sous le score et ce qui s'affiche avec lui**, dans le décor, bouton « Ralenti » compris. Elle passe à gauche si elle y tient en plus grand. Elle ne couvre ni le joueur, ni le cochonnet, ni une boule en jeu, ni le repère, ni un bouton : elle rétrécit d'un tiers au plus pour rester au-dessus d'eux (`lensPlace`, `lib/tag.mjs`). Quand ce qui est au-dessus change, elle glisse à sa nouvelle place. Sur ordinateur et téléphone couché, elle est à droite, à côté du terrain.
  - **Toucher ce cadre ne déplace pas le repère.**
  - **Au point**, il montre d'en haut le cochonnet, les boules à moins de 90 cm de lui et toujours celle qui a le point, même plus loin. Il couvre au moins 70 cm de terrain et s'élargit selon l'écart des boules (`lensView`). Un zoom sur le repère n'y montrerait que du sol vide, car la boule tombe bien avant le cochonnet.
  - **Au tir**, c'est un zoom de la vue de jeu, centré sur le repère, qui y est dessiné d'un simple contour. Il couvre 50 cm de haut et 72 cm de large à cet endroit : à 9 m, une boule y est environ 3 fois plus grosse que sur le terrain sur téléphone, 6 fois sur ordinateur (`zoomView`). **Il n'apparaît que lorsque le joueur a posé son repère à moins de 40 cm d'une boule** (`zoomReach`). Avant, appuyer sur « On tire » n'affiche aucun cadre : il montrerait la boule à tirer (Julian, 27 décembre 2026). Comme la vue de jeu, il efface ce qui se trouve derrière le bout du terrain : un drapeau planté dans le dos du joueur ne le bouche pas (`drawFrom`). Il montre la même chose que le terrain, en plus gros : il ne dit pas si le repère est bien placé, et les jauges ne changent pas.
  - **Au point, ce qu'il faut battre** (Julian, 27 décembre 2026 : « savoir si on rentre pour avoir le point »). À son tour, dans ce cadre et dans la vue du bouton loupe, le jeu repère la meilleure boule adverse, qu'elle ait le point ou non, avec son écart, le même qu'au mètre (`rival`, `lib/court.js`). Un cercle fin et crème, à peine teinté, est centré sur le cochonnet et touche le bord le plus proche de cette boule. Une boule qui mord dedans marque : elle prend le point, ou en ajoute un si notre équipe l'a déjà. Il se cache si cette boule est à moins de 1,5 cm du cochonnet environ.
  - **Au tir, rien ne désigne une boule** : ni viseur, ni cercle, ni écart (Julian, 27 décembre 2026 : le joueur doit savoir lui-même quelle boule tirer). Reste l'étiquette « Le point », comme dans les autres vues.
  - Au point, dans la vue du bouton loupe, si la meilleure boule adverse a le point, l'étiquette « Le point » suffit et l'écart n'est pas écrit deux fois.
  - Le cercle et l'écart ne s'affichent pas sans boule adverse au sol, pendant un lancer et au tir de précision. Au [mode enfant](#une-boule-de-lenfant), le cercle est là sans l'écart, sur le terrain aussi, et reste pendant le lancer. Les jauges, les ordis et le hasard n'en dépendent pas.
  - Au point, il apparaît dès qu'une boule est en jeu : avant la première, il n'y a rien à rapprocher.
  - Les boules y sont à leur vraie taille tant que le cadre ne couvre pas trop large. Il disparaît pendant un lancer, avec le zoom, au tir de précision et dans les fenêtres presque carrées.
- **Pas de couleur autour des boules**, ni quand on vise, ni pendant un lancer, ni dans la petite fenêtre, ni dans la vue du dessus, ni en fin de mène (Julian, 27 décembre 2026). Seule exception, voulue : [le mètre](#voir-qui-a-le-point), où les deux équipes ont leur couleur. **Ailleurs, l'anneau n'apparaît que si le joueur rapproche lui-même l'image**, avec le bouton loupe, la molette ou deux doigts, et seulement sur les boules de son équipe. Il disparaît avec le retour à la vue normale et dès qu'une boule est lancée (`closeLook`, `lib/court.js`). Une boule sans anneau est alors adverse, même si elle a le point : l'étiquette « Le point » et le « +n » du score le disent. À deux équipes humaines sur le même écran, les deux couleurs s'affichent quand on rapproche. Le [mode enfant](#mode-enfant) et l'affichage sans WebGL gardent les deux couleurs en permanence. Le tir de précision garde les anneaux de sa cible et de la boule tirée.
- **Épaisseur de l'anneau**, image rapprochée : 2,3 points pour nos boules qui marqueraient si la mène s'arrêtait là, 1,5 pour les autres. Dans la vue du dessus, 2,3 points pour celle qui a le point, si elle est à nous, et 1,5 pour les autres. Les boules de plage, déjà à la couleur de l'équipe, n'ont d'anneau que si elles ont le point ou marqueraient. **L'anneau est centré sur la boule telle qu'on la voit et la touche, dans toutes les vues**, de haut comme de loin (Julian, 27 décembre 2026) : à plat autour de son pied, ou avec du sol visible entre les deux, il paraissait décalé (`ringShape`, `lib/court.js`). Un trait sombre le borde des deux côtés, pour qu'il se lise sur un sol clair. Les boules passent par-dessus, jamais l'inverse, et l'ombre passe dessous. L'ombre part à l'opposé du soleil du décor, et une boule à l'ombre des arbres s'assombrit. Boules, cochonnet et rond sont dessinés à la même échelle : 73 à 75 mm, 30 mm et 50 cm à l'intérieur. En jeu, une boule est à sa vraie taille jusqu'à 6 m, puis elle est un peu agrandie pour rester visible : environ 1,2 fois à 8 m et 1,5 fois à 10 m (rayon d'au moins 3 points à l'écran). Les cailloux grandissent d'autant. Le cochonnet est **rouge, et jaune au Vieux-Port**, de jour et la nuit (`jack` dans `lib/maps.mjs`), dans tous les modes. Il n'a aucun contour : on le repère à sa couleur, à son ombre et à une taille d'au moins 1,9 point de rayon à l'écran. Les distances mesurées ne changent pas. **Une petite flèche blanche le montre, puis s'en va** (Julian, 27 décembre 2026) : trois petits bonds de 0,7 s, hauts de 8 points, puis elle s'efface en 0,25 s. Elle vient au début de notre tour, au point comme au tir, quand le cochonnet s'arrête après son lancer, et quand un coup l'a déplacé de plus de 30 cm. Jamais sur un jet raté, ni pendant une jauge. Le reste du temps, rien ne reste au-dessus du cochonnet. Si l'appareil demande de réduire les animations, elle reste immobile 2 s (`lib/hop.mjs`). Sur ordinateur, un bandeau dit quelle équipe a le point, à quelle distance et pour combien de points. Sur téléphone, c'est le « +n » du [score](#reconnaître-son-équipe).
- **Sur téléphone, les commandes tiennent en deux lignes** : « On pointe », « On tire » et les deux lancers côte à côte, puis la jauge et le bouton. Chaque bouton garde 44 points de haut. Sur ordinateur, « On pointe » et « On tire » restent au-dessus. Le tir de précision garde ses commandes.
- **Le mètre** (Julian, 28 décembre 2026 : « on a toutes les infos pour voir le jeu ») : pendant un tour, à la fin de la partie, du défi du jour et des 100 défis, chacun peut ouvrir les mesures. Le jeu passe en vue du dessus, le score reste affiché, et les commandes s'effacent jusqu'à la fermeture.
  - **Sur le terrain** : un cercle centré sur le cochonnet touche le bord le plus proche de la boule qui a le point, à la couleur de son équipe (bleu nuit à égalité). Toutes les boules en jeu ont l'anneau de leur équipe, les deux équipes comprises, et leur rang, de 1 pour la plus proche. C'est la seule vue, hors [mode enfant](#mode-enfant), où les deux couleurs s'affichent d'office. Rien n'y désigne une boule à tirer, et rien ne s'efface au bout de 3 s.
  - **Sur le côté, à droite** : la liste, de la plus proche à la plus éloignée, avec le même rang, la couleur de l'équipe, le prénom, l'écart et « +1 » pour celles qui marqueraient. Sur téléphone droit, c'est une colonne de 140 points sous le score, l'écart sous le prénom. Les boules sorties du terrain viennent ensuite, en pâle, avec « **Morte** » à la place de l'écart. La liste défile si elle dépasse l'écran.
  - **Cadrage** : tout le cercle et toutes les boules à moins de 2,50 m du cochonnet, au plus près, avec au moins 45 cm autour de lui (`measureBox`, `lib/cameras.mjs`). Le rang d'une boule plus loin est au bord de l'image, avec une pointe vers elle.
  - **Pendant le lancer d'un autre**, on peut le demander : il s'ouvre à l'arrêt des boules.
  - **Fermer** : la croix, Échap ou un appui sur le terrain. Le mètre se ferme seul quand quelqu'un lance ou que le tour change. Le temps du tour continue. Sans WebGL, la liste s'affiche à côté de la vue habituelle, sans cercle ni rang au sol.
- Quand on joue, l'étiquette « **Le point** », à la couleur de l'équipe, avec le prénom du joueur, suit la boule la mieux placée. Pendant que les boules roulent, elle change de boule en direct ; une boule en l'air ne compte pas. À égalité, elle disparaît. Elle ne cache ni le cochonnet, ni les boules voisines, ni la visée : elle se décale autour de sa boule, reliée par un trait. Un prénom de plus de 12 lettres est coupé. Au tir de précision, elle n'a pas de prénom. Au [mode enfant](#qui-a-le-point-et-combien), elle a un visage à la place, et le nombre de points au sol.
- Le jeu montre la situation, il ne conseille jamais de pointer ou de tirer pour la boule en cours. C'est au joueur de le deviner. Les [astuces](#astuces-pour-débutants) suivent la même règle. Une exception, voulue : les indices de [Dédé la Mesure](#commentateur). Au [mode enfant](#mode-enfant), une flèche montre quelle boule tirer une fois « Tirer » choisi, jamais s'il faut tirer.

### Voir de plus près

La molette, ou deux doigts qu'on écarte, rapprochent l'image là où l'on veut, jusqu'à 5 fois (Julian, 26 décembre 2026). Réglages : `lib/closer.mjs`.

- **Le geste** : l'image grossit autour de la souris ou du point entre les doigts. Deux doigts qui glissent la déplacent. À la souris, c'est le bouton droit, ou n'importe quel bouton quand on ne vise pas ; un seul doigt suffit aussi quand on ne vise pas. Molette dans l'autre sens ou doigts resserrés : on revient.
- **C'est un agrandissement de l'image normale** : la caméra ne bouge pas. On ne voit donc rien de plus que les autres joueurs, et on ne peut ni passer sous le sol ni se perdre dans le décor. Les règles, les jauges et la difficulté ne changent pas. Le repère se place plus finement, comme avec le bouton loupe.
- **Où** : dans la vue de celui qui joue, celle du bouton loupe et la vue du dessus, dès que le cochonnet est en place, et sur les boules en fin de mène (avec la molette ou deux doigts). Pendant le tour d'un autre, une vue du lieu laisse d'abord la place à la vue du dessus, qui reste jusqu'à la fin du lancer. Le tir de précision et les défis l'ont aussi.
- **Jamais** pendant un lancer, une jauge, le choix du rond ou le lancer du cochonnet, ni dans le [mode enfant](#mode-enfant), où les doigts se posent partout. Sans WebGL non plus.
- **Deux doigts ne visent et ne lancent jamais** : ce que le premier venait de commencer est annulé. Un doigt qui déplace le repère depuis plus de 250 ms le garde, et un deuxième doigt est alors ignoré.
- **Remettre la caméra en place** (Julian, 31 décembre 2026) (#339) : tant que l'image est rapprochée, un bouton jaune en forme de viseur prend la place du bouton loupe, « Retour » sur téléphone, au-dessus du menu. Un appui, ou la touche Z, ramène la vue normale. Il est là aussi au tour d'un autre et en fin de mène. Le retour est automatique dès qu'une boule est lancée ou que le tour change. Pendant la jauge, l'image reste comme on l'a mise.
- Le cadre de la loupe se cache tant que l'image est rapprochée. La page elle-même ne zoome pas, et la molette fait défiler le chat et les listes comme avant.

### Image télé

Au Vieux-Port, de jour comme de nuit, et au Pastaga Masters, un appareil puissant affiche une image plus travaillée. Les autres terrains gardent l'image habituelle. **Seule l'image change** : règles, sol, physique, jauges et difficulté sont les mêmes pour tous, et deux joueurs d'une même partie peuvent avoir une image différente.

- **Ce qui change** : contraste et couleurs chaudes, halos des projecteurs, relief du sol, le sol qui se reflète dans les boules, ombres plus justes, et un flou léger au loin, choisi par Julian. Le flou est complet dans le plan bas, à 60 % pendant un lancer, à un quart de sa force quand on joue, et absent de la vue du dessus.
- **Plan bas** : quand notre boule pointée s'arrête à 90 cm du cochonnet au plus, la fin du lancer se voit à 24 cm du sol, la boule et le cochonnet à l'image. L'étiquette « Le point » dit à qui est celle qui est la mieux placée. Une boule qui finit plus loin est suivie par la caméra, comme avec l'image habituelle.
- **Quels appareils** : ceux qui annoncent au moins 8 Go de mémoire et 4 cœurs. Safari et Firefox n'annoncent pas la mémoire : ils essaient aussi. Un iPhone, même ancien, essaie donc toujours : Safari lui donne au moins 4 cœurs.
- **Retour automatique** : si plus de la moitié du temps passe en images de plus de 20 ms pendant 1 s, le jeu revient à l'image habituelle dès que les boules sont arrêtées. L'appareil la garde une semaine, puis réessaie. **Tant que son joueur est dans l'image, rien n'est compté** ([appareil trop lent](#lancer)) : un appareil qui ralentit seulement pendant qu'on vise garde l'image télé. Choix de Julian (31 décembre 2026).

### Quand un autre joue

Pendant le tour d'un autre joueur, **les vues alternent**, comme à la télé. C'est pareil sur toutes les maps, téléphone et ordinateur. Aucune ne retarde un tour, et la vue de celui qui vise ne change pas. Réglages : `watchTurn`, `watched`, `nextView` et `timing` (`lib/cameras.mjs`).

- **Jamais deux fois la même vue de suite**, ni pendant un tour ni d'un lancer au suivant (#354). Une vue ne revient que lorsque la moitié des autres au moins sont passées depuis, et deux parties ne suivent pas le même ordre. Le jeu choisit parmi : [le lanceur](#le-lanceur) en grand, **de dos** avec le jeu devant lui, **de face** au ras du sol avec la boule visée ou le cochonnet au premier plan, **en hauteur depuis un angle du terrain**, au ras du sol derrière le cochonnet, le plan large, de côté, et du dessus.

- **Un coéquipier prépare sa boule, en ligne**, et une boule en jeu est à moins de 2,25 m du cochonnet : pas d'alternance. **On voit le jeu du dessus tout de suite, et jusqu'à son lancer** (Julian, 26 décembre 2026 : « j'aimerais voir le jeu pour aider mon collègue »), même avec le chat coupé, et à la place de la [fête de la salle](#le-spectacle-du-pastaga-masters). Son lancer se voit ensuite comme celui des autres, ci-dessous. Un coéquipier ordi, ou le lancer du cochonnet, garde les vues habituelles (`helping`, `lib/pings.mjs`).
- **Un coéquipier prépare sa boule, mais il n'y a rien à juger** (`hasGame`) : aucune boule à moins de 2,25 m du cochonnet, comme en début de mène. On voit alors les vues du lieu, comme ci-dessous, avec une autre vue du lieu à la place de la vue du dessus (Julian, 26 décembre 2026 : « ya rien à voir, rien à montrer, c'est un peu long »). Toucher le terrain ouvre la vue du dessus, jusqu'au lancer. Elle s'ouvre aussi dès qu'un coéquipier montre un endroit. Pendant un [vote](#tours), elle est toujours là : il faut une boule adverse à 1 m au plus.
- **Il se prépare**, adversaire ou ordi : deux vues du lieu (5 s chacune), puis la vue du dessus (4 s), et ainsi de suite. Un tour de moins de 10 s se passe donc sans vue du dessus. Les vues du lieu sont le lanceur en grand (une fois sur six environ), de dos, en hauteur depuis un angle, le ras du sol, le plan large et, si c'est une personne, la vue de côté. Si le lanceur ne peut pas être là : le plan large, le ras du sol, la vue depuis le rond et la vue de côté.
- **Il lance** : pour une personne, l'image change au moment où elle lance. Pour un ordi, la vue en cours continue, sauf s'il change de pose, ou s'il tire et que la vue de face n'est pas passée parmi les six dernières.
  - **Au tir, la vue de face revient deux fois plus que les autres** : le tireur face à nous, la boule visée devant, et la boule qui arrive droit sur la caméra. Les autres vues du geste sont de dos, en hauteur depuis un angle, le plan large, le ras du sol et le lanceur en grand. À un pointage, ce sont les mêmes, à égalité.
  - **De face et depuis un angle, l'image reste la même jusqu'au bout** : le geste, le vol et l'impact d'un seul tenant. Depuis les autres vues, une autre prend le relais avant que la boule arrive : 0,55 s après que la boule a quitté sa main quand on le voit en grand. Sinon, 0,4 s avant l'impact d'un tir, ou avant sa chute s'il manque, à 2,20 m de la boule visée pour un [tir court](#raspaille) qui manque, à 2,20 m du cochonnet en « Pointer » et en « Rouler », juste avant la chute en portée. Et toujours au plus tard à 70 % du lancer.
  - Cette vue de fin est, pour un tir, l'impact de près, de face, depuis un angle ou de côté, **jamais du dessus**. Pour un pointage, c'est un gros plan, la vue de côté, depuis un angle ou de face, et la vue du dessus environ une fois sur douze. Dans un [coup miroir](#indices-et-coup-miroir) où l'on a vu le geste, c'est toujours la vue du dessus.
  - Sans le lanceur, le geste se voit en plan large, au ras du sol ou depuis le rond, et la fin en gros plan ou de côté.
- **Boule qui finit loin** : à plus de 90 cm du cochonnet, ou du point visé pour un tir raté, la caméra suit la boule de sa chute à son arrêt, au lieu de rester sur le cochonnet (`strays`, `chaseView`). Pareil quand on lance soi-même. Seule exception : sa propre boule pointée qui reste trop courte se voit depuis le rond, sur les terrains filmés façon télé. Un tir qui touche suit la règle suivante.
- **Tir qui touche une boule ou le but** (Julian, 26 décembre 2026 : « qu'on voie toujours qui a le point ») : on voit le choc, puis, 0,45 s après, la caméra glisse en 0,7 s environ vers le jeu et y reste jusqu'à l'arrêt de tout, au lieu de suivre la boule tirée. Elle cadre le but, la boule qui a le point et la meilleure boule adverse si elle est à moins de 1,50 m du but. Si le but est poussé, elle le suit ; s'il sort, elle ne bouge plus (`gameView`, `lib/cameras.mjs`, et `gameAfter`, `lib/court.js`).
  - Pareil pour celui qui tire et pour les autres. La vue du dessus, qui montre déjà le but, ne change pas.
  - Au Vieux-Port, au Pastaga Masters et quand un autre joue, la caméra ne bouge pas si la vue de l'impact montre déjà le but et la boule qui a le point jusqu'au bout.
  - Un carreau garde ses vues, le tir de précision aussi. Un tir qui ne touche rien est toujours suivi jusqu'à l'arrêt de la boule.
  - Si l'appareil demande de réduire les animations, c'est une coupe vers une vue fixe.
- **Il lance le cochonnet** : pendant qu'il se prépare, un seul plan large. Le lancer part de la même vue que le nôtre, derrière le rond, puis la caméra descend et avance avec le cochonnet jusqu'à son arrêt (`jackFollow`). Les lignes de 6 et 10 m restent affichées. **La petite flèche au-dessus du cochonnet n'apparaît qu'à son arrêt**, en même temps que sa distance (Julian, 26 décembre 2026), jamais sur un jet raté. Elle fait ses [trois bonds](#reconnaître-son-équipe) et disparaît. Pareil si on a touché le terrain pour la vue du dessus. La caméra suit sa position du moment : rien n'annonce où il va finir. Quand un autre choisit la place du rond, on voit la même vue que lui (`traceView`). **Le décor entoure toujours le terrain** (Julian, 25 décembre 2026 : le tour noir, « c'est pas beau »).
- **Toucher le terrain** pendant ce tour ramène la vue du dessus, jusqu'à la fin du lancer. Si c'est un coéquipier qui vise, l'appui lui [montre un endroit](#montrer-un-endroit-à-ses-coéquipiers). Le bouton loupe aussi, tant qu'il est actif.
- L'étiquette « Le point » s'affiche dans toutes ces vues, sauf le plan large, le lanceur en grand et la vue de dos.
- Si l'appareil demande de réduire les animations, les vues changent, mais la caméra ne bouge pas pendant une vue du lieu ni pendant le lancer du cochonnet.

**La vue du dessus** sert à voir qui a le point, le rond en bas comme quand on joue. **Le décor se voit tout autour du terrain**, jusqu'aux bords de l'écran, comme filmé par un drone (Julian, 28 décembre 2026 : « pourquoi les bords disparaissent »). Le feuillage reste autour, jamais au-dessus du jeu. Le public n'y est pas dessiné, ni son ombre. Détails : [MISE-EN-SCENE.md](MISE-EN-SCENE.md#vue-du-dessus). Réglages : `planBox` et `planView` (`lib/cameras.mjs`).

- **Il se prépare** : le plan est serré sur le cochonnet et sur les boules à moins de 2,25 m de lui. Il montre au moins 1,15 m autour du cochonnet. Pour un coéquipier en ligne, il descend aussi jusqu'à 70 % du chemin entre le rond et le cochonnet, là où tombe une boule pointée, pour pouvoir y montrer une donnée (`planReach.landing`). **Un seul cercle**, fin et crème, est centré sur le cochonnet et touche le bord le plus proche de la boule qui a le point (Julian, 25 décembre 2026 : « on voit où il faut rentrer ») : une boule qui mord dedans prend le point. Sans boule au sol, ou à égalité, il n'y a pas de cercle. **Il se cache aussi quand cette boule est très près** : si son rayon à l'écran ne dépasse pas 2,5 fois celui de la boule dessinée, soit environ 25 cm sur un téléphone. Les boules y sont dessinées plus grosses que nature, et il passerait par-dessus. L'étiquette « Le point » est la même que dans les autres vues. Elle porte l'écart de la boule la mieux placée, le même qu'au mètre. Les autres boules n'affichent aucune distance (Julian, 25 décembre 2026) : elles se lisent dans le mètre. **Elle seule est mise en valeur** (Julian, 25 décembre 2026), même pendant que les boules roulent : elle garde son éclat. Aucune boule n'a d'[anneau](#voir-qui-a-le-point), sauf les nôtres quand on rapproche l'image. Toutes les boules sauf celle qui a le point sont assombries, sans reflet vif ni lumière dans le plastique (`dulled`, `lib/boules.js`). À égalité, ou sans boule au sol, toutes gardent leur éclat.
- **Il lance** : le plan s'ouvre jusqu'au rond, puis se resserre à mesure que la boule approche. Sa trace est en pointillé en l'air et pleine au sol, et ne dépasse jamais la boule. L'écart affiché et le cercle changent en direct pendant que les boules roulent.
- **Il lance le cochonnet**, seulement si on a touché le terrain ou la loupe : tout le terrain, du rond à 11 m, avec les lignes de 6 et 10 m. Le plan ne bouge pas avant l'arrêt : rien n'annonce où le cochonnet va finir. Il se resserre ensuite sur lui en gardant les deux lignes à l'image (`planReach.lines`), ou reste large si le jet est raté.
- **Loupe** : le bouton serre le plan à 60 cm autour du cochonnet.
- Le plan s'élargit pour garder la boule lancée, jusqu'aux bords du terrain. Les autres boules à plus de 2,50 m du cochonnet peuvent sortir de l'image. Au loin, une boule garde un rayon d'au moins 8,5 points à l'écran, le cochonnet environ 3,5 : sa vraie proportion avec elle (30 mm pour 73). C'est **la même bille de bois en 3D que dans les autres vues**, avec la lumière et l'ombre du terrain (Julian, 28 décembre 2026 : « pas naturel par rapport aux boules »). Quand une boule ainsi agrandie le cacherait, il est dessiné par-dessus.
- **L'adversaire ne dévoile rien** : sa visée n'est ni envoyée ni montrée avant le lancer.
- Si l'appareil demande de réduire les animations, le plan ne glisse pas : large pendant le lancer, serré ensuite.
- Exception : sans WebGL, la vue reste celle du rond.

### Stats pendant l'attente

En ligne, pendant qu'une autre personne, adversaire ou coéquipier, prépare sa boule, une stat s'affiche comme à la télé et Dédé la commente (Julian, 27 décembre 2026). Elle prend la place de « … prépare son coup », sous le terrain : elle ne couvre ni les boules, ni le score, ni les boutons. Choix et réglages : `lib/onair.mjs`, écran dans `app/OnAir.jsx`.

- **Seulement au tour d'une autre vraie personne**, d'en face ou de son équipe. Pas pour un ordi, qui joue trop vite pour laisser le temps de lire, un absent ou un enfant, ni pendant le lancer du cochonnet, ni au [Pastaga Masters](#le-spectacle-du-pastaga-masters), qui a ses panneaux. Celui qui joue ne voit et n'entend rien.
- **Elle arrive après 4 s d'attente, reste 9 s au plus et disparaît dès que la boule part** (`airTiming`). Une astuce, un message, une demande de rôle, une fenêtre ouverte, le vote « Tirer ou pointer » ou un tir forcé passe avant elle : les 4 s partent quand la voie est libre. Au tour d'un coéquipier, elle prend la place de « vise. Touche le terrain pour lui montrer où… », et on peut toujours [montrer un endroit](#montrer-un-endroit-à-ses-coéquipiers) ou toucher « On tire, j'y vais ».
- **Une seule par tour, avec au moins trois numéros de lancer entre deux**, et jamais deux fois la même pour un joueur dans une partie. Les chances de gagner peuvent revenir une fois, quand une équipe atteint 60 % des points à marquer. Deux stats qui se ressemblent ne se suivent pas s'il en reste d'autres. Chaque appareil choisit les siennes.
- Tous les chiffres sont ceux de celui qui prépare sa boule, sauf les chances de gagner, le face-à-face et la meilleure mène :

| Stat | Quand elle peut s'afficher | Ce qu'on voit |
| --- | --- | --- |
| **Réussite au tir** de la partie | Dès 3 tirs | Le pourcentage, et ses boules : pleines si le tir a touché, pâles sinon (jusqu'à 7 tirs) |
| **Distance moyenne du but** dans la partie | Dès 3 boules pointées | Les centimètres, et une boule éloignée d'autant du cochonnet |
| **« Live win probability »** | Dès 2 mènes gagnées, et 5 points pour une équipe en 13, 3 en 7 | Les [chances de gagner](#le-spectacle-du-pastaga-masters) des deux camps, et leur courbe depuis le début, au-dessus pour nous, en dessous pour eux |
| **Réussite au tir d'habitude** | Dès 15 tirs dans ses [stats en ligne](#mon-profil) | Le pourcentage et un cadran |
| **Distance du but d'habitude** | Dès 15 boules pointées dans ses stats en ligne | Comme dans la partie |
| **Dernières parties en ligne** | Dès 3 parties | Les 5 dernières, V ou D, la plus récente à droite |
| **Face-à-face** | En tête-à-tête, dès une partie comptée entre les deux | Le [bilan](#bilan-entre-deux-joueurs) en tête-à-tête |
| **Carreaux** de la partie | Dès le premier | Leur nombre |
| **Meilleure mène** de son équipe | Dès 3 points | « +n » |

- La courbe recalcule chaque mène avec ce que les joueurs ont montré jusqu'ici. Elle peut donc différer un peu de ce qui valait à ce moment-là. Comme au Masters, les boules au sol ne comptent pas.
- **La phrase de Dédé colle au chiffre** (`say.figure`, `lib/commentary.mjs`) : « Trois sur quatre au tir. », « À peu près trente centimètres de moyenne, au point. », une phrase sur ses habitudes au tir au-dessus de 60 % ou sous 25 %, sur trois victoires ou défaites de suite, ou une blague sur la « live win probability ». « Méfiance » et « ça va piquer » ne sont dits que d'un adversaire. Sans phrase qui convienne, il annonce ses comptes (« Petit point statistique. ») ou se tait. Chaque phrase une fois par partie. Il se tait dans une fin serrée, et la stat s'affiche quand même. Il ne raconte pas en plus une histoire de temps mort pendant ce tour.
- Si l'appareil demande de réduire les animations, elle apparaît sans glisser.

### Le lanceur

Un joueur de pétanque en 3D se tient dans le rond et lance (#396). On le voit **quand on vise, quand on lance, quand un autre joue et à trois moments forts**. Les jauges et la durée des tours sont les mêmes avec et sans lui. Aucun effet sur les règles, la physique ou la difficulté. Code : `lib/lanceur.js` (le personnage), `lib/people.mjs` (qui a [quelle tête](#chacun-sa-tête)), `lib/gesture.mjs` (ses gestes), `ownView`, `watched`, `portrait` et `playerView` (`lib/cameras.mjs`).

- **Son geste dit le lancer** : accroupi pour « Pointer », « Portée » et « Rouler », debout pour tirer « Au fer ». Seuls deux [styles de pointage](#mon-joueur), la grue et le métronome, pointent debout, chez leur propre joueur et chez douze adversaires du [tournoi](#les-cinquante-joueurs). Il porte le polo de son équipe et tourne le corps vers le cochonnet, ou vers la boule adverse la mieux placée quand son équipe a annoncé un tir. Sa prochaine boule attend dans sa main gauche, s'il lui en reste.
- **Pendant qu'on vise, il est dans le rond, de dos** (Julian, 27 décembre 2026 : « il doit être ici aussi ! C'est trop bizarre ce rond vide ») (#39). Il est devant la caméra, sa boule dans la main droite. Il respire et se tourne vers l'endroit visé. Quand on change de lancer, il s'accroupit ou se relève en 0,52 s. Il ne donne aucun conseil : sa pose ne dit que le lancer choisi.
  - **Il est toujours opaque** (Julian, 30 décembre 2026 : « ne rend pas le perso transparent ») (#271). S'il allait cacher le cochonnet ou une boule en jeu, la caméra monte jusqu'à les voir au moins 10 points au-dessus de sa tête (`overHead`, `lib/cameras.mjs`), en 0,15 s environ, quand le tour commence ou qu'il se lève pour tirer. **Déplacer la cible ne change jamais sa hauteur** (Julian, 31 décembre 2026 : « je n'aime pas le nouveau mouvement de haut en bas ») (#339) : le repère et les endroits montrés par un coéquipier se dessinent par-dessus le joueur, donc on les voit toujours. Elle ne bouge pas non plus pendant une jauge ni un lancer. Ce qui est à plus de 50 cm sur le côté du joueur n'a pas besoin d'elle. La loupe et l'étiquette « Le point » évitent sa tête et son corps.
  - **Pendant les jauges**, seuls les styles de tir personnalisés préparent le bras. Le geste va de −2,72 s à −0,46 s puis tient la pose. Si le joueur valide plus tôt, le lancer prend immédiatement le relais avec le raccord habituel. Le point, le tir classique et le mode mouvement réduit gardent une image fixe.
  - **Au lancer du cochonnet, il est debout et son bras suit le doigt** : plus on tire, plus sa main monte derrière lui, jusqu'à 1,30 m du sol. Quand on lâche, son bras revient vers l'avant et le cochonnet part de sa main, 0,22 s plus tard pour un geste court, 0,47 s pour un long (`armAt`, `swingOf`), [dans le prolongement du bras](#physique-du-cochonnet). Ce temps est pris sur la pause de fin de lancer. On garde la vue de derrière le rond. Le cochonnet d'un ordi ou d'un autre joueur part de la même façon, en 0,47 s.
  - **Il n'est pas là** quand on choisit la place du rond, ni quand on rapproche l'image avec le bouton loupe.
  - **Un ralenti passager ne le fait pas partir** (Julian, 28 décembre 2026 : « le joueur a disparu en pleine partie »). Il ne laisse sa place que si l'appareil ralentit à cause de lui, deux fois : 3 s regardées avec lui, dont plus de la moitié en images de plus de 20 ms, au moins 25 % plus longues que sans lui, et entre les deux une seconde complète sans lui. Il reste toujours jusqu'à la fin du lancer, et ne disparaît jamais pendant qu'on vise.
  - **Il revient toujours** : il manque 3 lancers, puis 9, puis 27 au plus si ça recommence. Il revient dès le lancer suivant si l'appareil est aussi lent sans lui. Dix lancers sans souci effacent tout, et une image allégée remet les compteurs à zéro. La visée et les autres vues sont comptées à part (`createGuest`, `lib/pace.mjs`).
- **On lance soi-même** (Julian, 27 décembre 2026 : « je veux le voir surtout lancer les boules (sans que ça gène pour jouer) ») (#586). **Dès que la seconde jauge est arrêtée, la caméra passe dans le dos de son joueur**, au-dessus de l'épaule qui lance, tournée dans le sens où l'on visait. Il est en entier à gauche. Le cochonnet, les boules et le trajet de la sienne sont à sa droite, et il ne les cache pas (`ownView`). Il lâche la boule 0,46 s plus tard.
  - **Au Vieux-Port, de jour comme de nuit, et au Pastaga Masters**, on reste dans son dos jusqu'au plan suivant, celui de l'impact ou du cochonnet, aux mêmes moments que [quand un autre joue](#quand-un-autre-joue). Si ce plan vient plus de 1,4 s après le lâcher, on revient à la vue depuis le rond au bout de 1 s (`ownStay`).
  - **Sur les trois autres terrains**, la caméra le laisse finir son geste 0,15 s, puis le dépasse et rejoint, 0,75 s après le lâcher, celle qui suit la boule (`ownFollow`).
  - Les deux jauges arrêtées restent en bas de l'écran, comme avant. La loupe et l'étiquette « Le point » se cachent le temps de cette vue. **Toucher le terrain** ramène tout de suite la vue habituelle.
  - C'est pareil hors ligne, en ligne, à plusieurs sur le même appareil et dans les 100 défis.
  - **Après son lancer, il reste dans le rond tant qu'on est derrière lui** (Julian, 30 décembre 2026) (#271) : à l'[entraînement](#entraînement), dans les défis et à la fin d'une mène, il regarde sa boule, les mains vides s'il n'en a plus. À plusieurs sur le même appareil, si un autre joueur suit, la caméra change de plan au lieu de glisser : on ne voit personne sauter d'une place à l'autre.
  - Un appareil met parfois du temps à redessiner le terrain après une jauge : le geste l'attend, 0,2 s au plus, pour être vu en entier. Ce temps est pris, lui aussi, sur la pause de fin de lancer.
- **Un ordi joue** : son geste est calé sur le moment où il lance. Après une [fête de la salle](#le-spectacle-du-pastaga-masters), la caméra revient sur lui 0,9 s avant. Dans un [coup miroir](#indices-et-coup-miroir), Dédé prend tout de suite la pose du bon coup.
- **Une personne joue en ligne** : il vise aussi longtemps qu'elle. **Il ne dévoile rien** : ni sa visée, ni le moment où elle va lancer. Quand elle lance, l'image passe sur une autre caméra.
- **La boule part vraiment de sa main, puis tombe comme une vraie boule** (Julian, 27 décembre 2026 : « la boule flotte et n'a pas une trajectoire réaliste ») (#41). Son bras part de l'arrière et la lâche 0,46 s après le début du lancer. Ce temps est pris sur la pause de fin de lancer : le tour garde sa durée.
  - **Elle quitte la main à la vitesse du bras** : le geste accélère ou ralentit, de 0,7 à 1,8 fois, pour donner à la boule celle qu'il lui faut. Un « Rouler » part 0,035 s plus tôt dans le geste : la main est plus basse et va plus vers l'avant.
  - **Rien ne la freine ni ne la porte en l'air.** Le jeu calcule tous les lancers depuis le centre du rond, à 87 cm du sol (40 cm pour « Rouler »), alors que la main est plus en avant, et plus basse quand il est accroupi. Cet écart s'efface régulièrement jusqu'au premier contact, au sol ou contre une boule. Le point de chute, son instant et toute la suite sont exactement ceux du jeu.
  - **Le cochonnet va en ligne droite de la main à l'endroit où il s'arrête**, à part les écarts dus au sol. La main est à 29 cm à droite du milieu du rond : ce décalage de côté s'efface tout au long du parcours, et non dès le premier rebond, où on le verrait tourner (`straight`, `lib/gesture.mjs`). À son premier rebond, il est donc dessiné une dizaine de centimètres à côté de sa place dans le calcul. Son arrivée est exacte (#110).
  - C'est pareil dans toutes les vues, au ralenti d'un carreau et pour le trait qui suit la boule vue du dessus. Si on touche le terrain pendant que son bras avance, la boule n'apparaît qu'au moment du lâcher. Code : `releaseOf`, `throwingAt`, `inHand` et `fromHand` (`lib/gesture.mjs`).
- **On entend son geste quand on le voit de près** (#67) : sa semelle sur le sol du terrain 0,43 s avant le lâcher, son polo et son bras 0,1 s avant, puis son souffle quand la boule part. Au cochonnet, seulement le polo. Code : `rustlesOf` (`lib/gesture.mjs`), `rustle` (`lib/court.js`).
  - **Très discret** : à peine plus fort que le fond du terrain pendant un lancer, et une dizaine de décibels au moins sous une boule qui tombe ou Dédé. Le souffle se devine : à la pétanque, personne ne souffle fort (Julian, 27 décembre 2026). Un pointage s'entend un peu moins qu'un tir.
  - **Plus il est petit à l'image, moins on l'entend** : tout quand il prendrait, debout, au moins 35 % de la hauteur de l'écran, rien à moins de 10 %. Rien non plus quand il n'est pas à l'image, pendant qu'on vise, pendant les jauges ni au ralenti.
  - Ces bruits ne préviennent de rien : ils partent avec son geste, une fois le lancer joué. Le bouton qui coupe le son les coupe aussi.
- **Trois moments forts** (`moments`), où l'on voit aussi son propre joueur :
  - **l'entrée du Pastaga Masters**, avant le premier cochonnet ;
  - **un carreau** : une fois la boule en place, il serre le poing jusqu'à la fin du lancer (1,15 s au plus). S'il reste moins de 0,8 s, l'image reste sur les boules : presque jamais quand on tire soi-même, environ une fois sur trois quand c'est un autre ;
  - **la victoire** : celui qui a lancé la dernière boule, ou le premier joueur des gagnants. « Les Cigales gagnent ! » s'affiche, avec le prénom en tête-à-tête. « Voir le résultat », un appui n'importe où, Échap, Espace ou Entrée passent la scène. En ligne, chaque appareil la joue de son côté : elle ne bloque ni les autres ni la revanche. Recharger la page sur un résultat ne la relance pas.
- **Toucher le terrain** pendant le tour d'un autre le fait partir jusqu'à la fin du lancer, au profit de la vue du dessus.
- **Il n'apparaît pas** au tir de précision, si l'appareil demande de réduire les animations, ni sans WebGL. Il manque aussi quelques lancers si l'appareil ralentit à cause de lui. Le jeu montre alors les vues habituelles, avec un rond vide. Quand plusieurs personnes se passent le même appareil, il est là à chaque tour, au polo de celle qui joue.
- **On ne l'attend jamais** : ses fichiers (1,7 Mo pour le corps de base, les gestes et les habits) arrivent après ceux du terrain, et il se prépare derrière l'écran qui [présente les joueurs](#présentation-des-joueurs), sans le retarder. S'il n'est pas prêt quand le terrain se montre, il entre dans le rond dès qu'il l'est, même au milieu d'un tour s'il reste au moins 0,9 s avant le lancer.

#### Chacun sa tête

Chaque ordi est une personne que l'on reconnaît au premier coup d'œil, toujours la même (Julian, 27 décembre 2026 : « c'est vraiment pas mal ce qu'on a, hormis le fait qu'ils se ressemblent tous ») (#38). Elles sont toutes inventées.

| Ordi | Taille | À quoi on le reconnaît |
| --- | --- | --- |
| **Marius** | 1,69 m | La soixantaine, le ventre rond. Moustache et couronne de cheveux blancs, béret noir, bermuda à carreaux |
| **Fanny** | 1,68 m | La trentaine, sportive. Queue de cheval haute, châtain, visière crème DÉCATHLONG, bermuda blanc |
| **Jo le Bar** | 1,81 m | Une armoire. Crâne rasé, grosse barbe noire, nez cassé, bermuda noir |
| **Zézette** | 1,58 m | La soixantaine, ronde. Boucles rousses, lunettes rondes vertes, bermuda à fleurs |
| **Tonton Jo** | 1,85 m | Grand et sec, tanné. Moustache et cheveux gris, grandes oreilles, bob jaune OBTUS, bermuda bleu délavé |
| **Nine** | 1,72 m | La benjamine, élancée, la peau brune. Chignon noir, bandeau lavande, créoles dorées, bermuda noir |

- **Une personne garde son perso partout** (Julian, 30 décembre 2026) (#219) : à toutes les places, dans toutes les parties, à chaque tour du tournoi, chez tous les joueurs. Il ne dépend plus de la place ni des adversaires (`dressOf`, `lib/people.mjs`). Il vient de [son perso](#un-perso-pour-chacun), que le jeu traduit dans l'un des sept corps qui existent :
  - homme jeune ou adulte : le corps de base, celui de Jo le Bar s'il est costaud, celui de Marius s'il est bon vivant ;
  - homme ancien : le corps de Tonton Jo s'il est sec ou mince, sinon celui de Marius ;
  - femme : le corps de Zézette si elle est ancienne ou bonne vivante, celui de Nine si sa peau est brune, foncée ou ébène, sinon celui de Fanny ;
  - ses couleurs à lui pour les cheveux, la barbe, les sourcils, le chapeau, les lunettes, le bermuda et les chaussures, et sa taille : 3,5 % de moins pour « Petit format », 3 % de plus pour « Grande perche », puis 4 % de moins à 4 % de plus au curseur, entre 1,52 m et 1,93 m ;
  - les traits de son visage, ses yeux, son ventre et ses épaules (#300) ;
  - sa coupe, sa barbe, son chapeau, ses lunettes et la couleur de sa peau (#218). Il ne manque que le masque de plongée (#49).
- **Une seule couleur par tête** (Julian, 30 décembre 2026 : « les couleurs de barbe et cheveux sont pas synchro ») (#218). Les cheveux, la barbe, les sourcils et la peau qui est dessous prennent la même teinte, réglée par le jeu : rien n'est plus peint d'avance sur la peau. Seul un perso peut avoir une barbe d'une autre couleur, si on la choisit. Les sourcils et les racines sont plus foncés.
- **Les cheveux et les barbes sont faits de mèches plantées une à une**, avec une lisière irrégulière et la bouche dégagée (Julian, 30 décembre 2026, devant la version d'avant : « ça te semble correct ? mdr ») (#218).
- **Au repos, chacun a son air** (`mood`, `lib/cup-looks.mjs`) : un léger sourire et des sourcils plus ou moins hauts, réglés pour chacun des cinquante joueurs du tournoi, les mêmes pour tous les autres. Un perso peut choisir le sien : souriant, concentré, ronchon, malin ou dubitatif (#300). Les rides du front dépendent de l'âge.
- **Quinze coupes viennent d'un catalogue libre**, Mint (CC0), au choix de Julian le 31 décembre 2026 (#302) : nuque longue, grande banane, gominée, rideau, boucles folles, crête, au bol, mi-longue ébouriffée, nattes collées, garçonne, carré à frange, ondulée, deux pompons, couettes tressées et queue frisée. Leurs mèches sont plus épaisses, pour se reconnaître de loin. Les barbes restent les nôtres.
- **La moustache se choisit à part de la barbe** (#302), avec sa couleur : naturelle (celle qui va avec la barbe), lèvre rasée, fine, classique, en brosse, guidon, en croc, fer à cheval ou gauloise. « Lèvre rasée » n'est proposée qu'avec une barbe qui a une moustache. Au départ elle est de la couleur de la barbe. Les couleurs n'apparaissent que si elle a sa propre pièce : la naturelle des barbes trois jours, courte, longue et bouc garde toujours la couleur de la barbe. Les barbes : trois jours, courte, longue, de capitaine, en collier, bouc, impériale et rouflaquettes. Code : `lib/beards.mjs`.
- **Les bijoux et petits accessoires** (#303, #374) sont posés sur la peau de chacun, quelle que soit sa carrure, et la suivent dans tous les gestes. Code : `lib/bijoux.js`, dessiné par le jeu, sans rien à télécharger. Aucun ne change un lancer.
  - **Poignet**, à gauche ou à droite : bracelet brésilien et bracelets de festival (libres), bandeau éponge (60 contrats du bar), montre à quartz (70 contrats), montre en cuir (niveau 6 de la campagne de tir), gourmette (120 parties finies en multi), montre en acier (15 000 points d'expérience), montre en or (80 victoires en multi). Un seul objet à la fois. Il passe par-dessus une manche longue.
  - **Cou** : cordon de lunettes (libre, proposé seulement avec des lunettes), serviette posée sur les épaules (25 contrats du bar), foulard rouge noué (120 contrats), sifflet d'arbitre (50 réussis aux 100 défis), pendentif cochonnet (65 contrats), chaîne en or (70 victoires en multi), pendentif cigale (135), médaille de Fanny (28 000 points d'expérience). La chaîne passe sous un col ouvert et par-dessus un haut fermé. La serviette et le foulard se retirent le temps de choisir un haut ou un sponsor.
  - **Boucles d'oreilles**, à gauche, à droite ou des deux côtés : puce (libre), anneau (7 300 points d'expérience).
  - **Bague** : alliance à l'annulaire gauche (libre), chevalière à l'auriculaire gauche (défi du jour fini 40 fois).
  - **Ceinture** : sac banane, porté devant par-dessus le haut (90 contrats du bar) ; sur la hanche gauche, sous le bas du haut, chiffonnette (libre), sacoche en cuir (30 victoires en multi), ramasse-boules au bout d'un mousqueton (niveau 18 de la campagne de tir), mètre ruban (300 contrats).
- **Cheveux blancs et poils blancs** se règlent de 0 à 10 derrière « Régler », à la coupe et à la barbe (#302) : quelques fils au début, tout blanc au bout, sur n'importe quelle couleur. Les sourcils suivent la barbe, ou les cheveux de qui n'en a pas.
- **Cheveux décolorés et mèches**, libres pour tous (#302) : la couleur « Décoloré » laisse des racines brunes, sauf sur les cheveux tondus. Une seconde couleur se pose à part, à la ligne « Mèches » : sur le devant, en balayage ou aux pointes, en 12 couleurs dont rouge cerise, violet et vert menthe. Aux pointes, seul le bout de chaque mèche est coloré, même sur des cheveux courts (#374). La ligne disparaît avec le crâne poli. La barbe et les sourcils gardent leur couleur.
- **Les coupes, barbes, chapeaux et lunettes sont une bibliothèque commune** (`lib/coiffe.js`) : 37 coupes, 8 barbes, 7 moustaches, 21 formes de chapeaux et 16 de lunettes, peintes en 30 et 15 modèles, que n'importe quel corps porte. Sous un chapeau, les cheveux s'aplatissent ; sous tous sauf les visières et la couronne, une coupe à mèche ou le dégradé devient la coupe courte, et une coupe volumineuse sa cousine plus plate : bouclée pour l'afro et les boucles folles, longue pour la nuque longue, l'ondulée et la mi-longue ébouriffée, carré, chignon, queue de cheval ou tresse pour les autres (`flat`). Une queue de cheval sort derrière une casquette ; sous un autre chapeau elle devient une tresse basse, et des cheveux lâchés sous la capeline ou une casquette à l'envers.
- **Deux joueurs d'une même partie peuvent avoir le même corps**, avec d'autres couleurs. Un ordi peut aussi ressembler à une personne.
- **L'ordi qui prend la place d'une personne partie** a sa tête à lui. Au résultat, celle de la personne revient, avec son prénom.
- **Marius** peut être tiré au sort en Multi classique. Hors casting, il reste l’ordi de la première place.
- **Au [tournoi à deux](#tournoi-à-deux)**, les cinquante joueurs se partagent les six corps, chacun avec sa tête à lui : coupe, barbe, chapeau, lunettes, forme du visage et couleurs (#218). Les deux adversaires d'un tour n'ont jamais le même corps. Les deux personnes gardent leur perso, du premier tour à la finale.
- **Dédé, dans un [coup miroir](#indices-et-coup-miroir), a le corps de base.**
- **Les ordis s'habillent dans la garde-robe** (#323), au tournoi comme dans les autres parties : Marius en chemise rayée, Fanny en polo de la fédé, Jo le Bar en sweat zippé Pétanque au fer, Zézette en chemise à fleurs, Tonton Jo en veste OBTUS, Nine en veste Eldérape. Ils gardent leur bermuda et leurs chaussures. En Multi classique adulte et au tournoi, voir [les cinquante joueurs](#les-cinquante-joueurs). Dédé et l'enfant gardent le polo de leur équipe.
- Un haut porte toujours la couleur de son équipe, en entier pour le polo, en petite touche pour les autres. Rien d'autre sur les ordis n'a le bleu ni l'orange des équipes.
- **Le [Maillot de champion](#cadeaux-exclusifs)** écrit dans le dos « CHAMPION DU PASTAGA » et le nom du joueur, à la place du nom de l'équipe. La couleur reste celle de l'équipe. Il se met aussi sur les trente-six hauts à leur vraie coupe, à la place de leur dessin du dos : eux gardent leurs couleurs. Il se met à la ligne « Maillot » de l'étape Flocage de [« Mon joueur »](#mon-joueur), se voit dans toutes les parties, et tout le monde le voit en ligne.
- **Aucun effet sur le jeu** : mêmes gestes, même durée, même trajectoire. Seule la caméra qui les filme se règle sur leur taille. Celle de la visée ne bouge pas.
- **Seuls les joueurs de la partie se téléchargent**, 129 à 222 Ko pour son corps, 200 à 370 Ko de plus pour le haut d'un ordi habituel, 750 Ko au plus pour toute la tenue d'un joueur du tournoi, 400 Ko environ et 750 Ko au plus pour ce qu'il a sur la tête, une seule fois quand deux joueurs portent la même chose, l'un après l'autre après le corps de base, celui qui joue d'abord. Dans un défi, l'adversaire qui n'a plus de boule n'est pas téléchargé. Tant que l'un d'eux n'est pas prêt, son tour garde les vues habituelles, avec un rond vide.

### Les joueurs au bord du terrain

Pendant une partie, **ceux qui ne lancent pas attendent au bord, avec leur perso** (Julian, 30 décembre 2026 : « le terrain est vide, on devrait voir les joueurs parfois se déplacer, parler ensemble en doublette ») (#55). Personnes et ordis, sur tous les terrains, pendant la mène comme à la fin. C'est de l'ambiance : aucun effet sur les règles, la physique, les tours ou les ordis. Rien n'est envoyé en ligne : chaque appareil anime ses joueurs, et deux amis ne les voient pas faire les mêmes gestes. Code : `lib/sideline.mjs` (qui est où et fait quoi), `lib/bystanders.js` (les corps et leurs ombres), `edgeNow` (`lib/court.js`).

- **Pas à l'[entraînement](#entraînement)** : on y est seul, et son joueur reste dans le rond.
- **Leur place** : derrière les planches, à 3,05 m du milieu du terrain, chaque équipe du côté de ses [sacoches](#sacoches). Le premier est à 9,3 m du rond, les autres 0,95 m plus loin chacun, en quinconce (12 cm de chaque côté) pour qu'on voie tout le monde depuis le rond. Personne ne s'arrête à moins de 8,4 m du rond : plus près, le bord d'un téléphone droit les couperait.
- **Quand un joueur se prépare à lancer, personne ne bouge au bord** (Julian, 30 décembre 2026 : « immobile ou presque, ils peuvent bouger les doigts ou parler en chuchotant vite fait, mais en général on regarde ce qu'il va se passer »). Ils sont debout, bras le long du corps, mains sur les hanches ou dans le dos, ou bras croisés, et regardent surtout le rond, parfois le jeu. On les voit respirer, un doigt remue de temps en temps. Pendant un lancer, tous suivent la boule des yeux.
- **Chuchoter** : pendant une mène, deux partenaires voisins se penchent l'un vers l'autre 1,8 à 3,6 s, toutes les 9 à 24 s, sans un geste des mains. Jamais pendant un lancer. En tête-à-tête, celui qui attend est seul. On ne les entend pas.
- **Se déplacer** : seulement dans la seconde (`free`) qui suit l'arrêt des boules. Une équipe change alors un peu de place, au plus toutes les 20 à 45 s, vers les sacoches, à hauteur du cochonnet ou 1,3 m plus loin. Changer de posture attend aussi ce moment. Celui qui vient de lancer revient du rond : on voit ses derniers pas (1,75 m, 4,3 s environ), sauf si un partenaire est sur le chemin, il est alors déjà à sa place. Un trajet fait de 0,9 à 2,4 m pendant une mène (`stroll`), un peu plus à la fin, en flânant : 0,25 à 0,5 m/s en moyenne, départ, demi-tours et arrêt compris, 1,5 m/s au plus fort, et 6 s au plus. Qui avait les mains dans le dos les y garde en marchant, si le trajet dépasse 1,9 m. Les autres laissent pendre leurs bras 0,6 à 2 s en arrivant, avant de les croiser. Deux joueurs ne se rapprochent jamais à moins de 45 cm.
- **Ramasser** : dans la même seconde, ou une fois la mène finie, l'un des joueurs d'une équipe se penche parfois pour ramasser un petit caillou à ses pieds, sans bouger de place, en 2,6 s environ. Au plus une fois toutes les 50 à 110 s par équipe, jamais pendant qu'il parle ni les mains dans le dos. On ne voit pas le caillou.
- **Aucune réaction aux coups ni au résultat** (Julian, même jour) : ni joie, ni déception, ni geste sur un raté de l'adversaire.
- **À la fin d'une mène**, tous viennent à hauteur du cochonnet, puis les partenaires parlent avec les mains, en se tournant l'un vers l'autre ou en montrant le jeu, chacun son tour (1,4 à 3,6 s), 7 à 14 s de suite. Leurs gestes ne donnent aucun conseil.
- **Une [réaction du chat](#chat-et-réactions) s'affiche dans une bulle au-dessus de leur tête**, pour voir de qui elle vient.
- **Ils ne cachent jamais le jeu** (`masks`) : depuis le rond, ils sont toujours à côté du terrain. Dans une autre vue, celui qui passerait devant une boule en jeu, le cochonnet, l'endroit visé ou le lanceur, ou qui serait à moins de 1,5 m de la caméra, n'est pas dessiné jusqu'au plan suivant. Ils ne sont ni dans la vue du dessus, ni dans la loupe.
- **Pendant les jauges, ils ne bougent plus**, comme le reste.
- **Ils n'y sont pas** là où [le lanceur](#le-lanceur) n'y est pas : tir de précision, animations réduites, sans WebGL. Dans un défi, un adversaire qui n'a plus de boule n'est pas là.
- **Sur un appareil trop lent, ils partent les premiers** (`createParty`, `lib/pace.mjs`) : après 3 s dont plus de la moitié en images de plus de 20 ms, ils s'en vont jusqu'à la fin du lancer suivant. Si l'image était au moins 15 % plus longue avec eux, ils manquent 3 lancers, puis 9, puis 27 au plus. Sinon ils reviennent, et ne sont plus soupçonnés pendant 10 lancers.

### Montrer un endroit à ses coéquipiers

En doublette ou en triplette **en ligne**, pendant qu'un coéquipier prépare sa boule, on peut lui montrer un endroit du terrain. Aucun bouton : la phrase du bas dit « … vise. Touche le terrain pour lui montrer où ». Réglages : `lib/pings.mjs`.

- **Le geste** : la [vue du dessus](#quand-un-autre-joue) est déjà là, **un seul appui** sur le terrain pose le repère. S'il n'y a aucune boule à moins de 2,25 m du cochonnet, un premier appui ouvre cette vue et le suivant pose le repère. Le repère se pose quand le doigt se lève : glisser ou poser deux doigts [rapproche ou déplace l'image](#voir-de-plus-près), sans rien montrer. Celui qui vise marque autrement, voir plus bas.
- **Deux intentions**, choisies par l'endroit touché : **« Tire là »** à moins de 24 points d'une boule adverse, ou de 14 points du but, avec quatre arcs centrés sur la boule, ou un viseur jaune et « Tir au but ! » sur le but dans toutes les vues, loupe comprise, **« Donne ici »** partout ailleurs sur le terrain, avec une cible au sol.
- **Qui le voit** : seulement les joueurs de la même équipe, jamais l'adversaire, à qui le serveur n'envoie rien. Le repère est à la couleur de l'équipe, avec le prénom de son auteur. Il s'affiche aussi dans la loupe de celui qui vise, avec le petit bruit du chat.
- **Durée** : **6 s**. Chez celui qui joue, il se cache dès que sa jauge démarre, et il disparaît une fois la boule partie. La marque de celui qui joue ne s'efface pas au bout de 6 s, voir plus bas. Un nouveau repère remplace le précédent du même joueur, au plus un toutes les **1,5 s** pour celui qui conseille.
- **Aucun effet sur le jeu** : ni sur la visée, ni sur le vert, ni sur le temps. Ce sont les joueurs qui se parlent, le jeu ne conseille toujours aucun coup.
- **Couper le chat** coupe aussi les repères, envoyés et reçus. Rien n'est enregistré. Les ordis n'en posent pas. Pas de repère d'un coéquipier pendant le lancer du cochonnet, en tête-à-tête, hors ligne ni dans les épreuves solo.

**Marquer pendant son propre tour** (Julian, 29 décembre 2026 : « des fois on voit pas bien, donc on zoome »)

- **À la souris** (Julian, 29 décembre 2026) : un **clic gauche sur une boule la marque**, un second l'enlève. Il faut cliquer à moins de 12 points de son centre, ou de 4 points de son bord si elle est plus grosse. **Aucun clic ne vise** (Julian, 31 décembre 2026 : « on ne déplace pas le viseur pile sur la boule, c'est de la triche ») : le viseur reste où il était, ou absent s'il n'est pas encore posé. Seul un [glissé](#lancer) vise. Tant que rien n'est visé, la phrase du bas dit « Glisse pour viser » au tir, « Glisse pour viser où elle tombe » au point. Garder le bouton appuyé marque aussi le sol, sans viser.
- **Au doigt** : un **appui long** de **0,45 s** sans bouger (`holdFor`), sur une boule adverse ou sur le sol, sans déplacer la visée, même si le doigt glisse un peu (moins de 16 points) avant de se lever. Au-delà, c'est un glissé : le viseur part d'où il était, sans saut. Un appui simple ne fait rien (Julian, 31 décembre 2026).
- **Une marque ne cache jamais le cochonnet** (Julian, 31 décembre 2026) (#364), celle d'un coéquipier non plus, sur le terrain comme dans la loupe : rien n'est dessiné par-dessus lui. L'étiquette et son trait vont en dessous ou à côté quand il est juste derrière l'endroit montré, ce qui est courant au point (`keepsClear`, `lib/tag.mjs`).
- **Le viseur n'est jamais attiré** par une boule ni par le but, hors [mode enfant](#mode-enfant) : il va là où l'on pointe.
- **Dans toutes les vues** : la visée, la [vue rapprochée](#voir-de-plus-près), la Loupe et le **Mètre**. Dans le Mètre, un simple clic ou un simple appui sur une boule la marque, à moins de 18 points ; un appui ailleurs ferme le Mètre, comme avant. Un coéquipier peut aussi y montrer une boule à celui qui joue.
- **Une boule adverse** est à tirer (« Je tire là »). **Une boule de son équipe**, marquée d'un clic ou dans le Mètre, montre où jouer (« Je joue ici »).
- **Le but** a sa propre marque (Julian, 29 décembre 2026 : « mettre en évidence que c'est le but ») : un **viseur jaune** bordé de bleu nuit, avec quatre pointes, et l'étiquette jaune « **Tir au but !** », que voit aussi celui qui joue. Ses coéquipiers lisent son prénom devant. Le jaune n'est à aucune équipe. Il se marque par les mêmes gestes, en touchant plus juste, car on vise souvent à côté de lui : à moins de 7 points de son centre à la souris, 13 dans le Mètre, 14 au doigt, ou 3 points de son bord s'il est plus gros. Avec une boule collée au but, c'est la cible la plus proche du doigt ou du clic qui est marquée ; de près, on choisit facilement.
- En vue rapprochée, la phrase du bas dit « Appui long pour marquer » (« Marque une boule d'un clic » à la souris) tant que rien n'est marqué.
- **La marque reste jusqu'au lancer**, cachée pendant les jauges. Une nouvelle remplace l'ancienne. Le même geste au même endroit l'enlève.
- **Qui la voit** : celui qui joue, sans texte, et ses coéquipiers en ligne, avec « César · Je tire là » ou « César · Je joue ici ». Jamais l'adversaire. Chat coupé, elle n'est montrée à personne d'autre. Le coéquipier reçoit la dernière marque, au plus une toutes les 1,5 s.
- **Où** : dans toutes les parties, en tête-à-tête et hors ligne aussi, et aux 100 défis et au défi du jour. Pas au tir de précision, ni en mode enfant, ni pendant le lancer du cochonnet.

**Quand deux coéquipiers montrent la même chose** (Julian, 29 décembre 2026) : la même boule, ou deux endroits du sol à moins de **30 cm**, font **une seule marque** avec les prénoms, « César + Fanette · On tire là » (« Tire là » si celui qui joue n'en est pas). À trois, « César + 2 » quand les prénoms ne tiennent pas (plus de 24 caractères). Si l'un retire, déplace ou perd la sienne au bout de 6 s, celle de l'autre reste. Au sol, elle est à la place choisie par celui qui joue, sinon par le premier. Une boule et le sol à côté d'elle restent deux marques, dont les étiquettes ne se couvrent pas.

### Outils et stats en direct

- **Sur ordinateur**, pendant un tour, les outils sont à droite : **Stats**, **Loupe** (vue presque à la verticale) et **Mètre** (dès qu'une boule est en jeu). Stats et Mètre sont bloqués pendant qu'une jauge tourne. Ils restent affichés [pendant un lancer](#outils-pendant-le-lancer-dun-autre). Le Mètre s'ouvre toujours sur la vue normale, sans le zoom de la vue rapprochée.
- **Sur téléphone, pendant une mène, une seule icône** (Julian, 28 décembre 2026 : « un seul icône qui se déplie avec toutes les actions possibles »), sous le pouce, juste au-dessus des commandes ou du bandeau du bas, à son tour comme à celui d'un autre, toujours à droite (`app/Actions.jsx`).
  - Elle déplie, dans cet ordre : **Stats**, **Mètre** (si une boule est en jeu), **Loupe**, **Rôles** (en équipe) et **Menu**. En liste téléphone droit, en ligne téléphone couché. Choisir une action, toucher ailleurs ou l'icône referme ; toucher ailleurs ne déplace pas le repère.
  - Elle porte les marques de Rôles (« ! », sablier, coche) et le point jaune d'une nouvelle version du jeu. Vue rapprochée, un bouton pour en sortir s'ajoute au-dessus d'elle.
  - Elle disparaît pendant une jauge, son propre lancer et un ralenti. Entre deux mènes et après la partie, seul **Menu** reste, en haut à droite. Les mesures s'ouvrent aussi en touchant le « +n » du score, ou depuis Stats.
- <a id="outils-pendant-le-lancer-dun-autre"></a>**Les outils restent là pendant que la boule d'un autre roule**, coéquipier ou adversaire, sur téléphone comme sur ordinateur (Julian, 31 décembre 2026) (#365). Sur téléphone, la liste dépliée le reste jusqu'au tour du joueur. **Mètre** répond aussi pendant le lancer : les mesures s'ouvrent dès que les boules sont arrêtées, pour ne pas annoncer la fin, et un second appui y renonce. Rôles et Menu répondent, Stats et Loupe attendent l'arrêt, en pâle.
- **Les messages courts, sur téléphone, s'affichent en haut**, juste sous le score, et non plus sur les commandes (Julian, 28 décembre 2026) : « C'est d'accord, tu seras tireur à la mène 2. » Sur ordinateur, ils restent en bas.
- **Le menu de la partie** (Julian, 26 décembre 2026 : « Simplifie tout ça. Mets des icônes. »), de haut en bas : **Reprendre**, les pages à ouvrir (**Comment jouer**, et **Plein écran** si l'appareil le permet), [**Faire une pause**](#mettre-une-partie-en-ligne-en-pause) en ligne, les réglages, puis **Quitter la partie**. En cours de partie, c'est le seul moyen de quitter.
  - **Les réglages sont des boutons ronds à icône** : **Son**, **Public** (public et ambiance), **Dédé**, **Astuces** (en partie), **Chat** (en ligne), **FPS** (compteur d'images par seconde). Allumé : rond bleu nuit, icône jaune. Coupé : rond vide en pointillés, icône barrée. Son coupé, Public et Dédé restent visibles, barrés et bloqués, et retrouvent leur état quand le son revient.
  - Il tient sans défiler sur un téléphone, dès 360 × 640 tenu droit. Styles : `app/playmenu.css`.
- **Stats en direct** compare les deux côtés depuis le début de la partie : boules jouées, écart moyen au point, tirs réussis (une boule adverse chassée), carreaux, biberons et meilleure mène. Le meilleur chiffre est entouré, sauf pour les boules jouées. En équipe, les joueurs d'un même côté sont additionnés. Les boules des ordis comptent, pas celles que l'ordi joue à la place d'un absent. Ces chiffres suivent les règles des [stats du profil](#mon-profil), sans rien y ajouter.
- **Images par seconde** : un petit compteur en haut à droite, sur tous les terrains et dans toutes les épreuves, mis à jour chaque seconde (Julian, 25 décembre 2026 : « j'adore »). Il est affiché au départ et se coupe dans le menu de la partie. L'appareil retient ce choix (`app/Pace.jsx`).
- **Écrans 90 et 120 Hz** : le terrain suit la fréquence de l'écran. Chrome sur Android limite les pages à 60 images par seconde : sur les appareils qui annoncent au moins 8 Go de mémoire et 4 cœurs, le jeu contourne cette limite (`lib/screen.js`). Les autres téléphones Android restent à 60 dans Chrome. Sur iPhone et iPad, Safari, le jeu installé et les navigateurs des applis s'arrêtent à 60 par défaut, et à 30 en mode économie d'énergie : le jeu n'y peut rien. Seule l'image est plus fluide : lancers, jauges et difficulté sont les mêmes pour tous.
- Il n'y a pas de stats en direct au tir de précision, dans le défi du jour ni aux 100 défis.

## Astuces pour débutants

- Des astuces courtes expliquent, pendant la partie, ce qui est évident quand on connaît la pétanque : à quoi sert le cochonnet, qui a le point, pourquoi la même équipe rejoue, ce que veulent dire pointer et tirer, comment se comptent les points.
- **Au choix de chacun.** La case « Astuces pour débutants » est avant la partie dans les réglages repliés sous les équipes, ou sous les équipes dans un salon, et le menu permet de les couper ou de les remettre en jouant. Elles sont activées par défaut. Le choix reste dans le navigateur : en ligne, chaque joueur a le sien et les autres ne le voient pas.
- Une astuce au plus par tour, et chacune une seule fois par partie, revanche comprise. Les couper puis les remettre les fait toutes revenir.
- La place du rond a la sienne à la première mène, puis au changement de sens, avec la raison s'il a reculé ou s'est écarté du bord. Un cochonnet raté, puis un cochonnet à poser, ont chacun leur astuce. Sur téléphone debout, toutes les astuces et la consigne du défi du jour sont en bas, juste au-dessus des commandes : elles laissent voir le cochonnet et les boules, et la zone de 6 à 10 m pendant le lancer du cochonnet.
- Elles attendent le tour d'une personne : les ordis jouent trop vite pour laisser le temps de lire. Pointer et tirer ne sont expliqués qu'à la personne qui joue.
- L'astuce s'efface pendant la jauge, pendant l'annonce d'un beau coup et avec la loupe. Une croix la ferme. Elle ne couvre ni la visée ni les boutons.
- À la fin de chaque mène, une phrase explique le nombre de points marqués.
- **Elles expliquent, elles ne conseillent pas.** Une astuce ne dit jamais quoi jouer pour la boule en cours et ne cite aucun réglage de difficulté.
- Un changement de règle met aussi à jour les textes de `lib/tips.mjs`.

## Comment jouer

- L'aide du jeu s'appelle « Comment jouer ». On l'ouvre depuis l'accueil, le salon et le menu de la partie. Pendant le défi du jour, les 100 défis et le tir de précision, le même bouton du menu montre les règles de l'épreuve.
- Elle a sept chapitres courts : le but, le rond, le lancer, les tours, les points, les modes et les mots. On les lit dans l'ordre avec le bouton du bas, ou on touche leur nom.
- **Elle résume cette spec** pour quelqu'un qui n'a jamais joué. Elle explique les règles, les gestes et les commandes, sans pourcentage ni réglage de difficulté.
- Un changement de règle, de geste ou de mode met aussi à jour `lib/howto.mjs`. Les nombres de boules, les scores, les niveaux, les terrains et les beaux coups y viennent du code du jeu.

## Quand le jeu cale

Un fichier du jeu qui arrive mal suffit à empêcher l'écran de s'afficher. Cela arrive pendant une mise en ligne : pendant 45 s environ, une partie des serveurs a la nouvelle version et l'autre l'ancienne.

- **« Ça recharge… »** : le jeu redemande ses fichiers toutes les 1,5 s, 90 s au plus. Quand la page revient trois fois de suite avec tous ses fichiers déjà reçus, il se recharge tout seul et la partie reprend. Il le fait 2 fois au plus en 5 minutes pour un fichier absent, 1 fois pour une erreur du jeu.
- **« Oups, le jeu a calé »** s'affiche si cela n'a pas suffi. « Reprendre la partie » recharge le jeu. « Retour à l'accueil » met de côté la partie en ligne, dont la place reste gardée. Pour une partie contre les ordis ou du mode enfant, le bouton s'appelle « Quitter la partie », car elle n'est pas gardée sur l'appareil.
- **Sans réseau**, le même écran le dit, et le jeu repart dès que le réseau revient.
- Le terrain qui n'arrive pas après cela garde son bouton « Recharger le terrain ».

## Où sont les réglages

| Sujet | Code |
| --- | --- |
| Changement de rôle pendant la partie (`planRoles`, `applyPlans`, `g.plans`) | `lib/game.mjs`, affichage dans `app/Roles.jsx` |
| Formats (`formats`), partage des boules (`shareOf`), tirage des équipes (`drawTeams`), partie sans ordis (`gather`), scores au choix (`goals`), rôles, tours, points, noms des niveaux d'ordis (`levels`) | `lib/game.mjs` |
| Vote « Tirer » ou « Pointer » : quand il se pose (`worthAsking`), temps pour répondre (`answerTime`), tir forcé (`forced`) | `lib/game.mjs`, écran dans `app/Vote.jsx` |
| Pause d'une partie en ligne : temps pour répondre (`askFor`), attente à la reprise (`waitFor`), qui décide (`deciders`) | `lib/halt.mjs`, serveur dans `stopHere` et `goOn` (`lib/service.mjs`), écrans dans `app/Halt.jsx` |
| Fin de mène : durée minimale (`leastPause`), attente des autres (`patience`) | `lib/pause.mjs`, écran dans `app/Mene.jsx` |
| Endroit montré à un coéquipier, vue du dessus pendant son tour (`helping`, `hasGame`) | `lib/pings.mjs` |
| Boules, trajectoires, chocs | `lib/physics.mjs` |
| Place du rond : zone permise (`room`), mène suivante (`nextCircle`) | `lib/circle.mjs`, choix d'un ordi dans `automaticCircle` (`lib/game.mjs`), vue dans `traceView` (`lib/cameras.mjs`) |
| Lancer du cochonnet : zone valable, jet raté, geste en arrière, course au clavier | `lib/jack.mjs`, direction du geste dans `opposite` (`lib/cameras.mjs`), longueur du geste, vitesse, rebonds et effet du sol dans `tuning.jack`, rebond et masse dans `kits`, et erreur des ordis dans `tuning.bots` (`lib/physics.mjs`) |
| Beaux coups : noms et seuils | `lib/calls.mjs` |
| Ralenti d'un tir : nombre, durées, vitesse, phrase | `lib/replay.mjs`, vues dans `slowView` et `reviewBox` (`lib/cameras.mjs`), lecture dans `reviewed` (`lib/court.js`), écran dans `app/Replay.jsx` |
| Place de l'étiquette « Le point » | `lib/tag.mjs` |
| Astuces pour débutants : textes, ordre et conditions | `lib/tips.mjs` |
| **Difficulté** : vitesse des jauges, écarts entre rôles, effet de la distance (`reach`), rattrapage de la ligne (`rescue`), erreurs de lancer, vol et roulade au point (`flight`, `keep`), effet rétro (`retro`) et poids de la distance (`steady`) de la portée, taille du cercle de visée (`zone`), effet d'un tir raté, niveaux des ordis (`bots`) | `tuning` dans `lib/physics.mjs`, seul endroit où la régler |
| Mode enfant sur deux appareils : réseau, dessins, erreurs permises | `lib/home.mjs`, liste du réseau dans `lib/hall.mjs` |
| Mode enfant : visée, boule montrée, jauges, terrains | `lib/kid.mjs`, valeurs dans `tuning.kid` (`lib/physics.mjs`), partie dans `startKid` (`lib/game.mjs`), écrans dans `app/Kid.jsx` |
| Entraînement : distances, réussite (`close`), ramassage (`crowd`) | `lib/drill.mjs`, écrans dans `app/Drill.jsx` |
| Tir de précision : ateliers, distances, barème | `lib/tir.mjs`, écrans dans `app/Tir.jsx` |
| Les 100 défis : situations, objectifs, bons choix, indices, étoiles | `lib/cent.mjs`, chances et bons coups mesurés dans `lib/cent-mesures.mjs`, écrit par `scripts/defis.mjs`, écrans dans `app/Cent.jsx` |
| Défi du jour : situations, tirage, texte à partager | `lib/defi.mjs`, écrans dans `app/Defi.jsx` |
| Tournoi à deux : tours, scores, tirage du tableau, force des équipes (`strength`), surprises (`upset`), durée (`cupLife`) ; les cinquante joueurs, leur précision (`precision`) et leur façon de jouer (`way`) | `lib/tournoi.mjs` ; `lib/joueurs.mjs`. Écrans dans `app/Cup.jsx`, retour au tournoi dans `lib/cups.mjs`, pause automatique dans `isDeserted` (`lib/halt.mjs`) |
| Maillots | `lib/shirts.mjs`, dessin dans `app/Shirt.jsx`, nom sur le polo dans `letter` (`lib/lanceur.js`) |
| Sacoche de fin de partie, contrats, souvenirs, « Plus que… » | `lib/contracts.mjs`, `lib/souvenirs.mjs`, `nearest` dans `lib/skins.mjs`, écrans `app/Haul.jsx` et `app/Slate.jsx` |
| Cadeaux exclusifs : prochain cadeau, paquets | `lib/gifts.mjs`, écrans dans `app/Gift.jsx`, conditions dans `lib/skins.mjs` et `lib/rings.mjs` |
| Maps au choix : noms, sol et map par défaut | `lib/maps.mjs` |
| Commentaires, répliques et fréquence | `lib/commentary.mjs`, ce qu'un tir change dans la mène dans `lib/verdict.mjs`, moment de chaque phrase dans `lib/commentary-live.mjs`, ce que Dédé remarque entre deux lancers dans `lib/commentary-story.mjs`, mémoire de l'appareil dans `lib/diary.mjs`, `lib/commentary-lines.mjs`, voix dans `public/sons/voix` |
| Fréquence réelle de chaque phrase de Dédé, simulée ou en vraie partie | `lib/audit.mjs`, bilan par `scripts/dede.mjs` |
| Ce que font les vrais joueurs : mesures, bilan | `lib/meter.mjs`, bilan par `scripts/meta.mjs` |
| Bruits et foule | `lib/sound.mjs`, enjeu qui fait réagir le public et [boule décisive](#la-boule-décisive) dans `lib/stakes.mjs`, enregistrements dans `public/sons` |
| Voir de plus près : limite, gestes, molette | `lib/closer.mjs` |
| Caméras de tous les terrains, ralenti du carreau, vue du dessus, loupe au point (`lensView`) et au tir (`zoomView`) | `lib/cameras.mjs` |
| Joueurs au bord du terrain : places, durées (`sideline`), qui cache le jeu (`masks`) | `lib/sideline.mjs`, marche et pieds dans `lib/gait.mjs`, postures et ombres dans `lib/bystanders.js`, appareils lents dans `createParty` (`lib/pace.mjs`) |
| Public de tous les terrains, tenues de chaque lieu | Affichage dans `lib/gens.js`, gestes dans `lib/supporters.js`, places dans `lib/candou.js`, `lib/port.js`, `lib/vague.js`, `lib/ciotat.js` et `lib/masters.js`, scripts Blender dans `art/public` |
| Décor de La Ciotat | `lib/ciotat.js`, scripts Blender dans `art/ciotat` |
| Choix des ordis : chances de chaque lancer ; quand tirer, où lancer le cochonnet | `lib/plan.mjs` ; `threat`, `pointChoices` et `jackWish` dans `lib/game.mjs` |
| Pastaga Masters : salle, écrans et panneaux ; lumières et sol vidéo ; chances de gagner | `lib/masters.js`, messages des panneaux dans `lib/boards.mjs`, scripts Blender dans `art/masters` ; `lib/show.js` ; `lib/odds.mjs` |
| Tirage du terrain (`drawMap`), ordre et durées de la roulette (`reel`, `spin`) | `lib/maps.mjs`, écran dans `app/Roulette.jsx` |
| Sol : tirage, vitesse, pente, relief, cailloux, zones, description | `lib/ground.mjs`, valeurs de référence dans `tuning.ground` (`lib/physics.mjs`), différences d'un terrain dans `ground` (`lib/maps.mjs`) |
| Trous des boules : seuil, taille et profondeur | `lib/holes.mjs`, dessin dans `holePaint` (`lib/court.js`) |
| Décor du Vieux-Port, de jour et la nuit, brise dans les pins | `lib/port.js`, scripts Blender dans `art/port` |
| Affichage des décors faits dans Blender | `lib/scenery.js` |
| Décor du parc du Candou | `lib/candou.js`, scripts Blender dans `art/candou` |
| Décor du terrain vague, dessin des zones | `lib/vague.js`, scripts Blender dans `art/vague` |
| Aspect des boules et du cochonnet | `metals`, `plastics` et `skin` dans `lib/boules.js`, `lib/jack-skin.js` pour le cochonnet, cochonnets à gagner et couleurs dans `lib/jacks.mjs`, couleur d'un terrain dans `jack` (`lib/maps.mjs`), logos dans [MARQUES.md](MARQUES.md) |
| Sacoches | Noms et conditions dans `lib/bags.mjs`, places dans `lib/bag-spots.mjs`, modèles dans `lib/bag-models.js`, images du menu par `scripts/sacs.mjs`, guide dans [SACOCHES-3D.md](SACOCHES-3D.md) |
| Personnage du joueur | `lib/perso.mjs`, écran « Mon joueur » dans `app/Player.jsx`, textes dans `lib/quips.mjs`, dessins dans `app/PersoIcons.jsx`, demande à la 3D dans `docs/PERSO-3D.md` |
| Tête de chaque joueur dans le rond, à partir de son perso | `lib/people.mjs`. Coupes, barbes, chapeaux et lunettes dans `lib/coiffe.js`, faits par `art/lanceur/coiffes.py`. Têtes du tournoi dans `lib/cup-looks.mjs`. Corps décrits dans `art/lanceur/perso.py`, fabriqués dans [art/lanceur](../art/lanceur/README.md) |
| Niveaux, expérience, séries de boules | `lib/collection.mjs`, écran dans `app/Collection.jsx`. Catalogue et conditions : `lib/skins.mjs`, images dans `app/Skins.jsx`, écran dans `app/Player.jsx`. Première fois avec des boules ou un rond gagnés : `lib/news.mjs` |
| Atelier des boules | Choix et conditions dans `lib/atelier.mjs`, matières dans `lib/boule-matters.js`, dessin dans `lib/gravure.js`, à part dans `lib/engraver.js` et `lib/boule-worker.js`, écran dans `app/Bench.jsx`, vignettes par `scripts/vignettes.mjs` |
| Stats du joueur : calcul et lecture | `lib/stats.mjs`, écran dans `app/Profile.jsx` |
| Profil d'un autre joueur, étiquette des ordis | `app/PlayerCard.jsx`, `BotTag` dans `app/Presence.jsx`, stats envoyées au salon dans `dressOf` (`lib/service.mjs`) |
| Bilan entre deux joueurs | `lib/rivals.mjs`, appelé par `lib/service.mjs`, écran dans `app/Rivals.jsx` |
| Stats en direct de la partie | `liveOf` et `liveOfPlayer` dans `lib/stats.mjs`, écran dans `app/LiveStats.jsx` |
| Stats pendant qu'un autre joueur se prépare en ligne | `lib/onair.mjs`, écran dans `app/OnAir.jsx`, phrases dans `say.figure` (`lib/commentary.mjs`) |
| Résumé à partager : choix des coups, phrases de Dédé | `lib/recap.mjs`, dessin dans `lib/postcard.js`, écran dans `app/Recap.jsx` |
| Position de l'aiguille retenue pour un geste | `lib/gauge.mjs` |
| Vent et poussière, par terrain | `lib/wind.mjs`, dessin dans `lib/dust.js` |
| Image télé | `lib/tele.js`, choix de l'appareil dans `lib/pace.mjs`, plan bas dans `groundView` (`lib/cameras.mjs`) |
| Compteur d'images par seconde, écrans 90 et 120 Hz | `app/Pace.jsx`, `lib/screen.js` |
| Installation, sortie du navigateur d'une autre appli | `lib/install.mjs`, `app/Install.jsx` |
| Repérage d'un appareil trop lent | `lib/pace.mjs`, effets dans `keepPace` et `gauge` (`lib/court.js`) |
| Vert du tir : marges de ligne et de force | `lineMargin`, `shotWindow` et prise sur le côté (`sideOf`, `graze`) dans `lib/physics.mjs` |
| Vitesse du repère sous le doigt | `lib/drag.mjs` |
| Affichage de la jauge | `app/Board.jsx`, `.perfect` dans `app/board.css` |
| Écran de fin de partie : victoire, défaite et phrases | `lib/final.mjs`, écran dans `app/Final.jsx` |
| Réponses pour la revanche : qui est attendu, accord, refus et sa durée (`refusalFor`) | `lib/rematch.mjs`, écran dans `app/Rematch.jsx` |
| Temps par boule (`paces`, `turnTime`, `handOver`, `hurry`), arrêt pendant la visée (`holding`), boule moyenne de l'ordi (`average` dans `automatic`) | `lib/game.mjs`, compte à rebours hors ligne et avertissement (`warning`) dans `app/Board.jsx`, sons dans `lib/sound.mjs` |
| Temps de tour et son arrêt (`held`), salons, délais d'absence (`awayAfter`, `awayTurn`, `restCheck`) | `lib/service.mjs` |
| Liste des parties en attente (`checkEvery`, `forgetAfter`, `mostShown`) | `lib/hall.mjs`, `publish` dans `lib/salon.mjs`, écran dans `app/OpenGames.jsx` |
| État affiché de chaque joueur en ligne | `app/Presence.jsx`, liste `Attendance` dans `app/Board.jsx` |
| Menu de partage, messages envoyés, liste des applis | `lib/share.mjs`, écran dans `app/Share.jsx` |
| Pseudos, comptes, amis, durée d'une invitation | `lib/friends.mjs`, connexion dans `lib/google.mjs`, écran dans `app/Friends.jsx` |
| Rechargement automatique et écran « Oups, le jeu a calé » (`pause`, `breath`, `longest`, `looks`) | `lib/rescue.mjs` |
| « Comment jouer » : textes et dessins | `lib/howto.mjs`, `app/HowTo.jsx` |

Tout changement de règle ou de physique s'accompagne d'un test dans `tests/`.

## En attente de fusion

Rien pour le moment. Une pull request ouverte qui change le gameplay peut s'annoncer ici. Celle qui fusionne reporte ses règles dans les sections ci-dessus et retire sa ligne.

## Pistes non décidées

- **Deux modes** : un mode « fun » et un mode « compét » plus réaliste. Seule l'intention existe, aucune règle n'est fixée. Ne les code pas sans décision, mais évite les choix qui les rendraient difficiles, par exemple des réglages de difficulté dispersés dans le code.

## Journal

| Date | Changement |
| --- | --- |
| 2026-12-22 | Première version, écrite à partir du code en ligne. |
| 2026-12-22 | Un joueur garde sa place en ligne et la retrouve. Tour raccourci pour un absent (#1). |
| 2026-12-22 | Tir en deux jauges, ligne puis force. Ratés plus coûteux. Les ordis tirent à moins de 20 cm au lieu de 38 (#2). |
| 2026-12-22 | Vrais bruits de boules enregistrés et aspect fidèle aux modèles Obut (#12). |
| 2026-12-22 | Un rôle par joueur, gardé toute la partie. Ordre fixe : pointeur, milieu, tireur. On ne passe plus la main. L'ordi Pointeur ne tire plus (#11). |
| 2026-12-22 | Annonce des beaux coups : carreau, palet, biberon et autres (#17). |
| 2026-12-22 | Règle 2027 : boule ou cochonnet nul dès que son point d'appui sort (#18). |
| 2026-12-22 | Choix « on pointe ou on tire » avant chaque boule : le tireur passe en premier quand l'équipe tire (#16). |
| 2026-12-23 | Jauge et guide différents selon le rôle. Le guide ne montre plus la roulade (#27). |
| 2026-12-23 | L'équipe du joueur est marquée et les commandes prennent la couleur de l'équipe qui joue (#22). |
| 2026-12-23 | Les coups en ligne arrivent dès qu'ils sont joués, et non plus à la seconde suivante (#28). |
| 2026-12-23 | Vue plus haute et boules qui ont le point marquées sur le terrain (#24). |
| 2026-12-23 | Cochonnet affiché à ses proportions officielles, annonce des beaux coups plus longue et sous les bandeaux (#31). |
| 2026-12-23 | Sur ordinateur, la boule en main et la distance libèrent le guide de pointage (#34). |
| 2026-12-23 | Guide de visée dessiné au sol, toujours droit (#41). |
| 2026-12-23 | Deuxième map au choix, « La finale », façon télé ; le Vieux-Port ne change pas : tribunes pleines, décor de nuit, caméras de retransmission, ralenti sur le carreau, foule réelle, score sur deux lignes et bandeau entre les mènes (#39). |
| 2026-12-23 | Étiquette « Le point » sur la boule la mieux placée, en direct (#47). |
| 2026-12-23 | Foule de « La finale » coupée : elle parlait anglais. Une ambiance marseillaise la remplacera (#25). |
| 2026-12-23 | Ambiance marseillaise dans « La finale » : marché, volley des Catalans, cigales du soir, clameur du Vélodrome (#25). |
| 2026-12-23 | Pointer et porter ont chacun leur situation. Pointage plus exigeant (#49). |
| 2026-12-23 | Tirs plus puissants : la boule tirée recule plus, un trou sort du terrain (#53). |
| 2026-12-23 | Les boules avancent à chaque image sur un écran 120 Hz, sans changer la vitesse ni le résultat (#55). |
| 2026-12-23 | Boules nettes à toute distance, anneau d'équipe peint au sol (#57). |
| 2026-12-23 | Pointage en deux jauges, ligne puis force, comme au tir. Reprendre le point près du but devient dur. Fin d'un avantage de visée des Cigales. Les ordis tirent à moins de 30 cm au lieu de 20 (#70). |
| 2026-12-23 | Astuces pour débutants, au choix de chaque joueur (#69). |
| 2026-12-23 | Bruits refaits et accordés entre eux, différents selon le sol et le lancer. Carreau marqué par le son et l'image sur les deux maps. Vraies cigales au Vieux-Port (#25). |
| 2026-12-23 | Un commentateur marseillais, que l'on peut couper (#74). |
| 2026-12-23 | Les boules laissent un trou là où elles tombent, sans effet sur le jeu. L'ombre des arbres bouge au Vieux-Port (#26). |
| 2026-12-23 | Trous des boules moins profonds, allongés sur un tir (#77). |
| 2026-12-23 | Tête-à-tête à 3 boules chacun, et partie courte en 7 points (#64). |
| 2026-12-23 | Tir de précision à jouer seul : 5 ateliers, 20 tirs sur 100 points, record gardé sur l'appareil (#63). |
| 2026-12-23 | Commentaires plus courts selon la reprise, le tir et le résultat de la mène (#80). |
| 2026-12-23 | Trois niveaux d'ordis au choix : Apéro, Club (l'ancien niveau, par défaut) et National (#65). |
| 2026-12-23 | Défi du jour : la même situation pour tous, trois boules, un seul essai et un résultat à partager (#68). |
| 2026-12-23 | Deux voix originales et davantage de commentaires selon le déroulement du jeu, y compris face aux ordis (#84). |
| 2026-12-23 | Le sol compte : pente, cailloux visibles, trous et gravier dévient un peu les boules. Même sol toute la partie et pour tous les joueurs (#88). |
| 2026-12-23 | Deuxième façon de tirer, la raspaille : elle roule au ras du sol, force plus facile à doser, ligne plus dure, arrêtée par une boule devant. « Tirer » s'appelle maintenant « Au fer » (#94). |
| 2026-12-23 | Fond sonore de « La finale » : une vraie partie de pétanque à la place du marché (#25). |
| 2026-12-23 | Nouveau commentateur, Dédé la Mesure, seul au micro : près de 850 répliques, tous les scores annoncés, vannes selon le joueur et son prénom, tension en fin de partie, gags à épisodes, indices, phrases propres à chaque mode (#98). |
| 2026-12-24 | Cigales du Vieux-Port un peu moins fortes, au repos comme pendant un lancer (#130). |
| 2026-12-24 | À un contre un, le commentateur ne dit plus « ils » et ne nomme plus d'équipe (#136). |
| 2026-12-24 | Pseudo facultatif, liste d'amis et invitation par notification, qui installe l'ami dans le salon (#133). |
| 2026-12-24 | Connexion Google facultative : le compte devient le joueur, avec son pseudo, ses amis et son record de tir sur tous ses appareils (#106). |
| 2026-12-24 | Défi du jour : on voit quels amis l'ont fait, et leurs points après son propre essai (#141). |
| 2026-12-24 | Spec complétée d'après le jeu en ligne, sans changement de règle : tête-à-tête, commandes, visée proposée, mètre, salon et mène suivante (#138). |
| 2026-12-24 | La jauge retient la position de l'aiguille vue à l'écran : un appareil lent ne décale plus les lancers (#143). |
| 2026-12-24 | Spec corrigée, le jeu ne change pas : au tir, le vert de la force du Milieu est un peu à gauche du centre (#138). |
| 2026-12-24 | L'aide devient « Comment jouer » : six chapitres avec des dessins, sur l'accueil et dans le menu de la partie (#146). |
| 2026-12-24 | La connexion Google est ouverte à tous les joueurs, dans « Amis » (#106). |
| 2026-12-24 | Niveaux du joueur et sept séries de boules à débloquer, seulement visuelles. La marque des boules devient OBTUS (#128, #161). |
| 2026-12-24 | Sept ronds de lancer OBTUS au choix, montrés au début de chaque mène. Aucun effet sur les lancers (#160). |
| 2026-12-24 | Le cochonnet se lance vraiment : direction, puis distance au relâcher. Raté, il passe à l'équipe adverse, règle FIPJP 2027 (#165). |
| 2026-12-24 | Le rond reste à l'image pendant le lancer du cochonnet, puis la caméra cadre plus bas : moins de terrain vide en haut. Guide de même longueur qu'avant (#166). |
| 2026-12-24 | En ligne, chacun voit qui est en ligne, déconnecté ou un ordi, dans le salon et pendant toute la partie (#132). |
| 2026-12-24 | Au tir, le vert de la ligne rétrécit quand on prend une boule sur le côté, et le jeu montre comment elle sera touchée (#87). |
| 2026-12-24 | Plus la cible est proche, plus le lancer est simple, pour tous les lancers et tous les rôles. À 8 m, rien ne change (#164). |
| 2026-12-24 | Après un lancer, les deux jauges restent à l'écran jusqu'à l'arrêt de la boule, pour se corriger (#171). |
| 2026-12-24 | Sur téléphone, l'état des joueurs s'ouvre en touchant leur équipe. Un joueur déconnecté reste toujours affiché, en attente de reco (#173). |
| 2026-12-24 | Un ami invité apparaît sous son pseudo dans le salon, et le pseudo devient le nom en jeu (#168). |
| 2026-12-24 | En ligne, huit réactions en emoji à envoyer aux autres joueurs, au plus une toutes les 3 s, que chacun peut couper (#100). |
| 2026-12-24 | Une bonne force corrige jusqu'à 25 % d'une ligne ratée, et un tir un peu court rebondit plus bas et touche plus souvent. Au-delà de 8 m, l'erreur grandit plus vite : 9 m reste difficile (#174). |
| 2026-12-24 | La raspaille devient un pari : aiguille plus lente (1,3 s), mais le gravier la dévie, les cailloux la font sauter et elle emporte souvent ses propres boules. Le tir au fer redevient le meilleur choix dans la plupart des cas, et les ordis ne la jouent presque plus (#183). |
| 2026-12-24 | La vue cadre toujours du rond au cochonnet quand on joue une boule, avec une loupe sur les boules, sur ordinateur et téléphone (#184). |
| 2026-12-24 | « Mon profil » rassemble pseudo, niveau, stats, boules, rond et compte. Créer ou rejoindre une partie ne les demande plus (#182). |
| 2026-12-24 | Au point, on vise l'endroit où la boule tombe, plusieurs mètres avant le but, et on juge soi-même la roulade. « Pointer » devient une vraie demi-portée. Zone de chute floue, plus d'anneau d'arrivée ni de distance chiffrée (#187). |
| 2026-12-24 | Le cochonnet se lance d'un seul geste, à la souris ou au doigt : on tire en arrière et on lâche. L'ancien geste reste au clavier (#190). |
| 2026-12-24 | Les annonces des beaux coups durent 1,8 s au lieu de 4,6 s, à la place du bandeau du tour, et s'effacent quand on vise. Le score attend l'arrêt des boules. Sur téléphone, les astuces descendent au-dessus des commandes. Au tir de précision, le tir suivant arrive au bout de 2,4 s (#193). |
| 2026-12-24 | L'aiguille de la portée passe de 1,13 à 0,9 s par traversée : la portée n'est plus le meilleur choix partout, « Pointer » redevient utile quand le passage est libre (#197). |
| 2026-12-24 | En ligne, un chat écrit rejoint les réactions : toujours visible en bas à gauche sur ordinateur, replié dans un bouton sur téléphone. Une réaction reçue s'affiche en grand, et on entend quand un autre joueur parle. Rien n'est enregistré (#192, #196). |
| 2026-12-24 | Sur téléphone, le tour et l'équipe qui a le point tiennent sur une seule ligne (#192). |
| 2026-12-24 | Les niveaux montent bien plus lentement, et chacun est plus long que le précédent : 220 d'expérience pour le niveau 2 au lieu de 40, 11 700 pour le dernier au lieu de 3 300. Une série de tir de précision finie rapporte 2 au lieu de 10, plus ses points. L'expérience déjà gagnée est gardée, le niveau est recalculé (#201). |
| 2026-12-24 | Dédé commente pendant que la boule roule, donne les stats en direct, se souvient des parties d'avant, connaît le profil du joueur et répond aux réactions. 133 phrases de plus, et les déjà entendues passent en dernier (#199). |
| 2026-12-24 | Rien n'est visé au départ, au point comme au tir, et le repère reste en place quand on change de lancer. Bouton « Annuler » pendant les jauges. « Pointer » roule moins loin et pardonne plus, la portée devient le geste dur. Le tir est un peu plus exigeant (#206). |
| 2026-12-24 | Le commentateur et les boules passent devant : fond plus bas et varié avec de vrais silences dans « La finale », cigales plus basses. Le public réagit selon l'enjeu, presque rien à 0-0, fort en fin de partie serrée. Clameur du Vélodrome retirée. Public et commentateur se coupent séparément dans le menu, pour la partie en cours seulement (#25). |
| 2026-12-24 | « Annuler » ne sert plus que pendant la première jauge, pour changer de lancer. Une fois la ligne calée, la boule doit partir (#208). |
| 2026-12-24 | En tête-à-tête, les prénoms remplacent les noms d'équipe. Sur téléphone, les annonces descendent à la place de « … prépare son coup », les outils forment une barre avec leur nom, et le champ du chat reste toujours en bas. Nouveau bouton de stats en direct (#203). |
| 2026-12-24 | Le cochonnet se lance à l'estime : plus de cercle ni de distance avant le lâcher, une flèche de puissance qui tremble remplace l'élastique (#210). |
| 2026-12-24 | On vise de plus bas, comme depuis le rond : caméra à 2,3 m du sol au lieu de 4,2 m sur ordinateur et 5,4 m sur téléphone, tournée vers le cochonnet (#211). |
| 2026-12-24 | La visée suit le doigt : vive quand le geste est vif, fine quand il est lent. Au tir comme au point, un cercle flou, sans petite boule jaune, ni pointillés, ni distance, ni mot sur la prise. Le vert ne dit plus si une boule sera prise sur le côté (#214). |
| 2026-12-24 | Le fond ne se tait plus jamais tout à fait : une ambiance très légère tourne en continu, seule pendant qu'un joueur joue. L'ambiance complète revient entre deux mènes et quelques secondes après chaque boule (#25). |
| 2026-12-24 | Une boule nulle reste visible hors du terrain jusqu'à la mène suivante, et ne repasse plus la ligne en rebondissant sur la bordure (#218). |
| 2026-12-24 | Les ronds de lancer se débloquent avec les niveaux, comme les boules : corail au départ, puis un nouveau aux niveaux 2, 3, 4, 5, 7 et 8. Avant, tous étaient libres (#217). |
| 2026-12-24 | Boules presque à leur vraie taille au loin : au plus 1,5 fois à 10 m, au lieu de 3 fois. La loupe montre toujours la boule qui a le point (#224). |
| 2026-12-24 | Sur téléphone, on voit ce qu'on écrit dans le chat : le champ n'est plus caché par la barre du clavier, et les réactions passent dessous (#221). |
| 2026-12-24 | Sur téléphone, le chat monte assez pour montrer le champ et toutes les réactions. Il se ferme avec la touche retour et dès qu'un message ou une réaction part (#226). |
| 2026-12-24 | Un terrain peut avoir son propre sol : vitesse, pente, cailloux. Le Vieux-Port, La finale, le défi du jour et le tir de précision ne changent pas. Le sol est décrit en quelques mots avant la partie (#150). |
| 2026-12-24 | Sur téléphone, le tour, le temps et le « +n » passent dans le tableau de score, sans la distance, et Stats et Loupe rejoignent le menu en haut. « Premier à 7 » remplace « Finale en 7 » (#228). |
| 2026-12-24 | Pendant le tour d'un autre, le jeu se voit du dessus sur les deux maps : écart de chaque boule, cercles à 50 cm et 1 m, trace du lancer. Remplace le contrechamp de la finale et la vue du rond du Vieux-Port (#223). |
| 2026-12-24 | Les deux terrains ne se jouent plus pareil : le Vieux-Port est bosselé et plein de cailloux, La finale est plate, propre et un peu plus rapide. L'aspect du sol suit (#240). |
| 2026-12-24 | Sur téléphone, le « +n » provisoire passe à droite du score : à côté des boules restantes, il se lisait comme des boules en plus (#236). |
| 2026-12-24 | Dédé chambre chaque raspaille, touchée ou ratée, au lieu d'une sur deux (#238). |
| 2026-12-24 | Dédé relève les mauvais choix flagrants après le lancer : pointer au lieu de tirer, tirer pour rien, rouler dans un passage bouché (#242). |
| 2026-12-24 | La portée devient un pari : force dans le vert, l'effet rétro arrête la boule près de sa chute ; trop forte, elle rebondit et file. Les cailloux dévient vraiment une boule qui roule. Au Vieux-Port, ils se regroupent en zones à lire avant de choisir (#244). |
| 2026-12-24 | Nouveau terrain : le parc du Candou, à Carmaux. Sol fin et rapide, peu de cailloux. Le décor se retourne avec les équipes : une mène face au pavillon, la suivante face aux arcades (#154). |
| 2026-12-24 | Terrain « Au hasard », tiré au lancement (#255). À 3 ou à 5, on peut jouer sans ordis, 6 boules par équipe (#256). En ligne, les équipes sont tirées au sort, sauf si le capitaine choisit « À la main » (#257). |
| 2026-12-24 | Le Vieux-Port devient le lieu de la grande finale : nouveau décor, tribunes pleines, caméras et score façon télé, ambiance du public. Il se joue aussi la nuit, sous les projecteurs. Le sol et les réglages ne changent pas (#249). |
| 2026-12-24 | Le public réaliste du Candou remplit aussi les tribunes du Vieux-Port, de jour et la nuit : les mêmes personnes, en habits d'été marseillais. À La Ciotat, une vingtaine d'habitués, sur les bancs, au bar et le long des planches. Rien ne change dans le jeu (#251). |
| 2026-12-24 | « La finale » devient La Ciotat, sur le modèle du boulodrome Jules Le Noir, où la pétanque est née : mur de pierre d'un côté, bar de l'autre, sous les platanes. Un lieu calme, sans tribunes ni caméras télé : la grande finale est au Vieux-Port. Le sol ne change pas, les parties en cours continuent (#250). |
| 2026-12-24 | On voit le décor en jouant : la caméra vise plus haut quand on joue, quand la boule roule et au lancer du cochonnet. Sur téléphone, « On pointe / On tire » rejoint la ligne des lancers, l'annonce d'un coup tient sur une ligne et le score perd sa troisième ligne une fois le cochonnet posé (#248). |
| 2026-12-24 | En fin de partie, une image à partager : score, joueurs, plus beau coup, pire boule et une phrase de Dédé (#102). |
| 2026-12-24 | Le commentateur parle pile au moment : au choc sur un carreau ou un tir réussi, à chaque fois, même sur la dernière boule. Les autres phrases tombent à l'instant de ce qu'elles commentent, et le résultat avec le score (#268). |
| 2026-12-24 | L'équipe tirée au sort choisit où poser le rond à la première mène. Ensuite il recule dans l'alignement de la mène précédente, et un cochonnet sorti compte là où il était. Expliqué dans les astuces et dans un chapitre de « Comment jouer » (#264). |
| 2026-12-24 | Le menu ne montre plus qu'un Vieux-Port, avec le choix jour ou nuit. La nuit est grisée sur les autres terrains. « Au hasard » compte le Vieux-Port une seule fois. Les parties et les choix enregistrés de nuit continuent (#269). |
| 2026-12-24 | Plans larges du lieu, comme à la télé : pendant environ un lancer sur deux des autres joueurs, puis retour à la vue du dessus avant que la boule arrive. À la fin d'une mène, sur les terrains filmés façon télé, le plan large suit 3 s de vue sur les boules (#262). |
| 2026-12-24 | Les parties en ligne qui attendent des joueurs se voient à l'accueil et se rejoignent sans lien ni code (#271). |
| 2026-12-24 | La vue se retourne à chaque mène au Vieux-Port aussi, de jour et la nuit : une mène face à la Bonne Mère, la suivante face à l'Hôtel de Ville, avec une tribune pleine à ce bout. Sur tous les terrains, le soleil et l'ombre des boules tournent avec le décor (#263). |
| 2026-12-24 | Nouveau terrain : le terrain vague, derrière un lotissement. Sol penché, plein de gros cailloux, avec des plaques dures, des zones molles et des touffes d'herbe à lire avant de jouer. Pointer y est un pari, la raspaille presque injouable, la portée le coup sûr. Le décor se retourne avec les équipes (#152, #110). |
| 2026-12-24 | Pendant le tour d'un autre, les vues alternent : plan large, ras du sol, depuis le rond, de côté et du dessus. Avant, la vue du dessus restait figée après 3 s. Toucher le terrain la ramène (#278). |
| 2026-12-24 | L'aiguille des jauges glisse aussi sur un appareil lent, comme une tablette : le décor se fige pendant la jauge, et la netteté baisse dès que l'image ralentit, sans attendre la fin d'un lancer. Vitesse et difficulté ne changent pas (#276). |
| 2026-12-25 | Les boules ont du volume vues du dessus : plus grandes au loin, une vraie ombre du côté opposé au soleil, un anneau d'équipe plus fin et détaché. Les boules de plage ont une matière de plastique rempli d'eau, et un anneau seulement quand elles marqueraient. Rien ne change aux lancers (#277). |
| 2026-12-25 | Moins de vues avant le lancer du cochonnet : le plan large de 1,5 s ne passe qu'à la première mène, le plan du rond disparaît, et une seule vue reste quand un autre s'apprête à le lancer (#285). |
| 2026-12-25 | Le rond suit le doigt sans trembler quand on le pose, et repart tout de suite d'un bord. La zone permise ne change pas (#287). |
| 2026-12-25 | La flèche du cochonnet est redessinée, crème et jaune doré, avec du volume et une ombre. Elle ne tremble plus : elle se balance lentement, avec la même ampleur. Le cochonnet perd son contour blanc et se dessine un peu plus gros de loin (#286). |
| 2026-12-25 | La caméra suit la boule jusqu'à son arrêt quand elle finit loin : tir raté, portée trop longue, boule qui sort (#293). |
| 2026-12-25 | L'aiguille des jauges glisse d'un pas égal : c'est le navigateur qui la déplace, même quand la page est occupée. Vitesse, vert et difficulté ne changent pas (#291). |
| 2026-12-25 | Du vent et de la poussière : une boule soulève un peu de poussière de la couleur du sol, un tir raté une vraie gerbe, et une rafale passe de temps en temps. Seulement pour les yeux : les lancers ne changent pas (#283). |
| 2026-12-25 | Le cochonnet a sa propre physique : il rebondit plus haut et de travers, roule plus longtemps que les boules et sent le sol dès le lancer. Posé à la main, il ne bouge pas. Les ordis le lancent moins près des limites (#296). |
| 2026-12-25 | Au Vieux-Port, de jour et de nuit, les appareils puissants affichent l'image télé : lumière, reflets des boules, relief du sol et flou léger au loin. Une boule pointée près du cochonnet finit en plan bas, sans anneau d'équipe. Un appareil qui ralentit revient à l'image habituelle (#281). |
| 2026-12-25 | Compteur d'images par seconde sous les boutons, à couper dans le menu (#281). |
| 2026-12-25 | Dans Chrome sur Android, un téléphone puissant à écran 120 Hz affiche le terrain à 120 images par seconde au lieu de 60 (#299). |
| 2026-12-25 | On voit mieux de loin en visant : au tir, la loupe devient un zoom de la vue de jeu, centré sur le repère ; au point, la vue du dessus est plus grande. La caméra de jeu monte de 2,3 à 3 m. Jauges et réglages inchangés (#301). |
| 2026-12-25 | Création de partie allégée : le terrain en une carte, les réglages rares repliés, le rôle choisi dans le salon. 7 points par défaut au lieu de 13. « Au hasard » fait défiler les terrains comme une roulette pendant le chargement (#303). |
| 2026-12-25 | Toucher un joueur ouvre son profil : niveau, boules, stats et chiffres de la partie. Une étiquette « Ordi » suit le prénom des ordis partout, sur le même écran comme en ligne (#309). |
| 2026-12-25 | Les petits ronds clairs autour de deux boules qui se touchent disparaissent. Un choc léger ne montre plus rien, un choc fort soulève un peu de poussière du sol (#298). |
| 2026-12-25 | Revanche en ligne : chacun répond oui ou non, et tout le monde voit les réponses. Elle part quand tous sont d'accord, sans le capitaine. En tête-à-tête, un refus s'affiche puis ramène à l'accueil (#308). |
| 2026-12-25 | Spec complétée d'après le jeu en ligne, sans changement de règle : apparition de la loupe, cochonnet posé par un ordi, fichiers des caméras et du compteur, bord des zones du terrain vague, grossissement du zoom au tir, recul de la caméra. « Physique du cochonnet » rejoint « Terrain et cochonnet » (#311). |
| 2026-12-25 | Dédé suit le jeu : il parle toujours après deux boules ratées de suite, met en garde après un tir raté, donne un indice par mène quand il y en a un, et dit bien moins souvent les prénoms (#318). |
| 2026-12-25 | Un tir au fer parfait ne donne plus un carreau à coup sûr : environ deux fois sur trois, selon le grain du sol et la boule, sinon un palet. Le Tireur en fait le plus. Toucher la cible n'est pas plus dur (#323). |
| 2026-12-25 | Sur un sol dur, une boule rebondit plus haut et finit plus loin : à La Ciotat, et sur les plaques dures du terrain vague. Le Vieux-Port et le parc du Candou ne changent pas (#325). |
| 2026-12-25 | Nouveau lancer au point : « Rouler », la roulette. La boule tombe près du rond et roule presque tout le chemin. On vise où elle tombe, comme toujours. Très sensible aux défauts du terrain, ce n'est le meilleur choix nulle part, et les ordis National ne s'en servent pas (#327). |
| 2026-12-25 | « Comment jouer » dit à quoi sert « Rouler » : un sol propre, une ligne sans caillou, un but proche. Aucun réglage ne change (#329). |
| 2026-12-25 | Une Fanny a sa scène avant le résultat, sur tous les terrains et en ligne, et sur l'image à partager (#66). |
| 2026-12-25 | Quand la dernière boule de la mène peut finir la partie, la caméra du joueur se resserre, la place se calme et le téléphone vibre doucement. Aucun réglage ne change (#119). |
| 2026-12-25 | Avant une partie, la ligne à son nom n'ouvre plus tout le profil, seulement le choix de la boule et du rond (#334). |
| 2026-12-25 | Une boule pointée qui roule sautille sur le gravier, saute sur les cailloux et peut s'arrêter net sur un gros, qui se voit mieux. « Rouler » roule moins, avec une jauge plus sûre et une arrivée plus incertaine. Boutons et touches dans l'ordre Rouler, Pointer, Portée (#332). |
| 2026-12-25 | Chrono au choix : 20 s par boule, en ligne et sur le même écran. À la fin du temps, l'ordi lance une boule moyenne et tout le monde en est prévenu. Avertissement sonore à 5 s. Le score passe dans la ligne repliée à la création d'un salon (#115). |
| 2026-12-25 | Quitter une partie où un point est marqué compte comme une défaite, jamais à 0-0, ni après une coupure, ni si l'adversaire est déjà parti (#337). |
| 2026-12-25 | Le bilan de chaque personne, « 12 - 8 » en vert et rouge, s'affiche à côté de son nom dans le salon, la liste des joueurs, « Stats » et les amis. Le profil donne victoires, défaites et part de parties gagnées (#337). |
| 2026-12-25 | En équipe en ligne, montrer un endroit du terrain au coéquipier qui vise : « Donne ici » ou « Tire là », visible 6 s par sa seule équipe (#116). |
| 2026-12-25 | Tirer court pour assurer : au fer, une boule qui tombe devant la cible la chasse souvent au rebond, mais le rebond change avec la vitesse et le sol. Elle peut passer au-dessus, faire casquette ou prendre une autre boule. Le vert du tir est plus serré du côté faible et ne promet que ce qui tient. Les boules sautillent aussi au tir (#338). |
| 2026-12-25 | Dans le salon et l'ordre de jeu, le niveau d'un joueur s'écrit avec son numéro, « Niv. 1 · Fanny ». Le salon n'écrit plus « (toi) » à côté de son propre pseudo (#352). |
| 2026-12-25 | Hors ligne, une seule personne joue et des ordis tiennent toutes les autres places. « Faire jouer l'ordi » et le jeu à plusieurs sur le même appareil disparaissent (#347). |
| 2026-12-25 | La jauge n'apparaît qu'une fois le point verrouillé par « Lancer ». Au tir, prendre une boule sur le côté resserre de nouveau le vert, et le point reste verrouillé après une annulation (#351). |
| 2026-12-25 | Pendant la visée, la jauge reste à sa place, à l'arrêt et sans son vert, au lieu d'un texte (#358). |
| 2026-12-25 | Pendant le tour d'un autre, vue du dessus : seule la boule qui a le point garde son éclat et un anneau épais, même quand les boules roulent. Les autres sont assombries (#363). |
| 2026-12-25 | Après « Au hasard », chaque revanche tire un autre terrain que celui qu'on vient de jouer, avec la roulette. Un terrain choisi à la main reste (#357). |
| 2026-12-25 | Vue du dessus : seule la boule qui a le point affiche sa distance, et un cercle au ras de cette boule montre où il faut rentrer. Il remplace les cercles à 50 cm et 1 m (#368). |
| 2026-12-25 | Le cochonnet prêt à être lancé est à sa vraie taille : dans le rond, il était dessiné quatre fois trop gros. Celui en main passe de 62 à 41 % d'une boule (#366). |
| 2026-12-25 | Quand un autre lance le cochonnet ou place le rond, le décor reste visible autour du terrain : la caméra part de derrière le rond et avance avec le cochonnet. Avant, la vue du dessus noircissait tout le tour, surtout sur ordinateur (#375). |
| 2026-12-25 | Les stats de tous les joueurs repartent de zéro. Seules les parties en ligne jouées par au moins deux personnes comptent, victoires, défaites et abandons compris. Le niveau et ce qu'il débloque ne changent pas (#370). |
| 2026-12-25 | Bilan entre deux joueurs en ligne : en tête-à-tête, l'un contre l'autre en équipe, et ensemble (#371). |
| 2026-12-25 | Mode enfant : tout en images, le bon bouton en couleur, visée faite d'avance, une seule jauge, cochonnet posé, partie en 5 contre un ordi facile ou un parent sans aide. Ni jeu en ligne, ni chat, ni commentateur (#343, #344, #345, #346). |
| 2026-12-25 | Mode enfant : le cercle se déplace au doigt et montre où la boule s'arrête, plus où elle tombe (#380). Écrans refaits dans le style du jeu, bouton jaune, vert pendant la jauge, personnages en boules (#381). |
| 2026-12-25 | « Au hasard » est présélectionné à chaque nouvelle partie, et tient sur une ligne en haut de la liste. Le choix jour ou nuit se cache avec lui (#384). |
| 2026-12-25 | Campagne de tir de précision : 24 niveaux à passer un par un, du premier atelier à la finale contre un tireur de l'ordi. L'épreuve de 20 tirs reste ouverte (#386). |
| 2026-12-25 | Nouveau terrain en salle, le Pastaga Masters : entrée dans le noir, écrans, annonces sur les panneaux LED, lumières de fin de mène, sol vidéo avec les chances de gagner et la réussite au tir. Ni jour ni nuit (#382). |
| 2026-12-25 | Au Pastaga Masters, toute la salle réagit 2,6 s quand un tir reprend le point : écrans, panneaux, sol et faisceaux à la couleur de l'équipe (#382). |
| 2026-12-25 | Plus la boule tombe loin du rond, plus la jauge est serrée, au point comme au tir : passer de 6 à 8 m change le jeu autant que de 8 à 10 m. La portée reste abordable à 6 m et devient un pari à 10 m. Les tirs demandent une main un peu plus sûre. Le vert de « Rouler » est toujours au milieu (#392). |
| 2026-12-25 | Accueil allégé : deux choix, Solo et Multi, et le mode enfant avec son visage. « Rejoindre » n'apparaît que si une partie attend (#387). |
| 2026-12-25 | Les ordis jouent avec la distance : ils choisissent entre pointer, porter, rouler et tirer selon leurs chances, et lancent le cochonnet où cela arrange leur équipe. Un Apéro se trompe souvent, un National presque jamais, mais il vise un peu moins juste qu'avant. À la troisième boule ratée de suite, Dédé trouve toujours quelque chose à dire (#395). |
| 2026-12-26 | Mode enfant sur deux appareils, seulement sur le même réseau : l'un attend avec un dessin, l'autre touche le même. Sans chat, sans temps limité, jamais dans la liste publique (#398). |
| 2026-12-26 | Les 100 défis, première partie : 30 situations du n° 100 au n° 71, avec un bon lancer à trouver, deux étoiles, des indices et le coup miroir. Ils prennent la place du tir de précision dans « Solo », qui s'ouvre depuis leur écran (#400). |
| 2026-12-26 | Les 100 défis, deuxième partie : 30 situations de plus, du n° 70 au n° 41. Défense, adversaire qui a encore des boules, terrains hostiles avec montée, descente, dévers et double cassure (#400). |
| 2026-12-26 | Un enfant peut rejoindre une partie en ligne normale : lui seul a l'aide et les gros boutons, sans chat ni commentateur. La partie ne compte alors dans les stats de personne (#403). |
| 2026-12-26 | Accueil : plus rien sous Solo et Multi. L'aide est une icône dans un coin, et le mode enfant un interrupteur, qu'un parent maintient 2 s pour l'éteindre. Allumé, Solo oppose l'enfant à l'ordi et Multi à un parent, sur un ou deux écrans (#402). |
| 2026-12-26 | Sur ordinateur aussi, le « +n » de la mène en cours est à côté du score. Il quitte le bandeau « a le point », qui garde la distance (#408). |
| 2026-12-26 | Pastaga Masters : le sol vidéo ne se voit plus à l'envers ni couché. Il disparaît dans les vues qui ne regardent pas dans le sens du lancer (#410). |
| 2026-12-26 | Sur ordinateur, le chat est bien plus grand et suit la taille de la fenêtre : boîte, texte, réactions et champ. Les commandes se décalent un peu à droite sur un petit écran. Rien ne change sur téléphone (#407). |
| 2026-12-26 | Tirer à 6 ou 7 m demande un geste aussi précis qu'à 8 m : la jauge ne pardonne plus davantage de près. La raspaille est plus déviée par le gravier, et passe un peu moins souvent. « Rouler » tombe à mi-chemin et roule 40 cm de moins à 8 m. Les 60 défis sont remesurés, sept situations refaites (#412). |
| 2026-12-26 | Pastaga Masters : les chances de gagner tiennent compte de la réussite au tir, de l'écart moyen au point, des stats en ligne et du niveau des ordis, en plus du score (#414). |
| 2026-12-26 | Les 100 défis, troisième et dernière partie : 40 situations de plus, du n° 40 au n° 1. Pièges géométriques, moins de boules que l'autre, tir au but, et dix fins de partie en 20 s par boule. Trophée « N° 1 de la pétanque ». Au Vieux-Port, sur un téléphone couché, le nom du joueur ne cache plus l'objectif du défi (#400). |
| 2026-12-26 | Pastaga Masters : les panneaux LED bougent entre deux lancers. Les marques défilent et laissent la place à qui joue, au score et à une stat. Tout s'arrête quand on vise (#416). |
| 2026-12-26 | Mode enfant : le cercle part de là où il est quand on le glisse, au lieu de sauter sous le doigt et de tomber à 2 m (#421). |
| 2026-12-26 | Les joueurs sont présentés pendant que le terrain se charge, en ligne comme une affiche de boxe. Ni l'ordi ni le temps du tour ne partent avant que le terrain se voie (#424). |
| 2026-12-26 | Le rôle se choisit en clair sous les équipes, au lieu d'être caché derrière le nom (#444). On peut en changer pendant la partie, pour la mène suivante, avec l'accord du coéquipier (#445). |
| 2026-12-26 | Un lanceur en 3D dans le rond : on le voit lancer pendant le tour des autres, accroupi pour pointer, debout pour tirer, puis sur un carreau, à l'entrée du Pastaga Masters et à la victoire. Rien ne change quand on vise (#396). |
| 2026-12-26 | Le mètre liste aussi les boules sorties, en pâle, avec « Morte » à la place de l'écart. Une raspaille lancée à fond, encore en l'air au-delà des lignes au bout de 8 s, est enfin nulle : elle restait en jeu et pouvait compter (#437). |
| 2026-12-26 | Pendant un lancer, le « +n » à côté du score, le bandeau « a le point » et l'étoile du mode enfant restent ceux d'avant, et ne changent qu'à l'arrêt des boules (#436). |
| 2026-12-26 | La molette, ou deux doigts, rapprochent l'image là où l'on veut, jusqu'à 5 fois. Le bouton loupe reste et devient « Retour » quand l'image est rapprochée (#440). |
| 2026-12-26 | Une raspaille trop forte ne saute plus qu'à 1,50 m de haut environ, au lieu de plusieurs dizaines de mètres : le lancer dure 3 s environ au lieu de 8 au pire. Elle passe toujours par-dessus la cible, et les autres raspailles ne changent pas (#442). |
| 2026-12-26 | Sur ordinateur, on écrit plusieurs messages d'affilée dans le chat : le curseur reste dans le champ après l'envoi, et un message envoyé trop vite attend son tour au lieu d'être bloqué. Rien ne change sur téléphone (#435). |
| 2026-12-26 | Dans le chat, on voit le pseudo de celui qui écrit, avec trois points animés (#448). |
| 2026-12-26 | Sept phrases toutes faites à envoyer d'un appui, en plus des réactions : « On tire ? », « On pointe ? », « Y’a un tir, là ! »… Sur un grand écran, les réactions passent sur une seule rangée pour leur faire de la place (#449). |
| 2026-12-26 | Une neuvième réaction dans le chat : 😡 Énervé (#451). |
| 2026-12-26 | En équipe en ligne, quand un coéquipier prépare sa boule, on voit le jeu du dessus tout de suite et jusqu'à son lancer, avec l'endroit où tombe une boule pointée. Un seul appui pose un repère, au lieu de deux (#452). |
| 2026-12-26 | En équipe en ligne, vote « Tirer » ou « Pointer » avant chaque boule : on tire si la majorité le veut, on pointe à égalité ou sans réponse. Pas de question quand c'est évident. Le tireur peut toujours prendre la main ensuite (#453). |
| 2026-12-26 | Dédé raconte le match : cris, ce que le coup change, situation, paris, fils de la partie, tir au bouchon, présentation des terrains et histoires dans les temps morts (#458). |
| 2026-12-26 | Chaque terrain a son propre bruit de fond. Au Pastaga Masters, de la musique entre deux mènes et des airs courts calés sur les lumières. Une boule sortie tape la planche (#461). |
| 2026-12-26 | Au Vieux-Port et au terrain vague, nouveaux bruits de boule contre boule et de chute, avec le gravier qui crisse (#302). |
| 2026-12-26 | Les boules et le rond gagnés avec un niveau se font remarquer la première fois : présentation, carte en partie, Dédé. À la revanche, on joue avec ce qu'on vient de gagner. Dédé vanne les boules de plage des joueurs de niveau 1 (#462). |
| 2026-12-26 | Dédé explique pourquoi une boule est ratée, quand la cause est certaine. Phrases propres à chaque mauvais choix, quinze phrases par issue de raspaille au lieu de trois (#319). |
| 2026-12-26 | Le choix « tirer » ou « pointer » de chaque coéquipier s'affiche en direct avec son prénom, et un tir forcé se voit chez tout le monde. Dédé réagit au vote et au tir forcé, puis revient sur son résultat (#465). |
| 2026-12-26 | 13 points par défaut en doublette et en triplette, 7 en tête-à-tête. L'appareil retient un score choisi pour chacun des deux (#471). |
| 2026-12-26 | Dédé dit juste pour les boules sans sacoche : toutes dans une seule chaussette de foot, un nœud au fond (#467). |
| 2026-12-26 | Les menus sont silencieux : on n'y entend plus le Vieux-Port. Une petite musique joue pendant que le terrain charge (#476). |
| 2026-12-26 | Sur téléphone, le score à atteindre reste visible pendant la partie : « /13 » ou « /7 » à droite du score (#473). |
| 2026-12-26 | Dédé dit les prénoms de 30 façons de plus, et « Oh, Ludo ! » ou « Aïe, Ludo… » une seule fois par partie (#470). Il connaît Jordan, Guilhem, Johan, Jérémy, Rémi, Damien et Yohann (#468). |
| 2026-12-26 | Sur téléphone, « Premier à 13 » ou « Premier à 7 » et la mène restent sous le score toute la partie, à la place du « /13 » (#478). |
| 2026-12-26 | Troisième réponse au vote Tirer / Pointer : « Je sais pas », qui laisse les autres décider. Dès qu'un joueur choisit, les autres ont 5 s pour répondre, sinon son choix l'emporte : le bouton se remplit (#485). |
| 2026-12-26 | Sur ordinateur, le grand emoji reçu s'affiche contre le bord gauche, aligné sur le chat, au lieu d'être entre le chat et la piste. Rien ne change sur téléphone (#482). |
| 2026-12-26 | Trois phrases toutes faites de plus dans le chat : « Oui, on tire », « Non » et « Pan ! » (#483). |
| 2026-12-26 | Le but est annulé bien moins souvent : touché par un tir, il est freiné par le gravier au lieu de filer hors du terrain. Poussé doucement, il roule comme avant. Le défi n° 24 est ajusté, sa boule adverse est 5 cm plus loin (#487). |
| 2026-12-26 | Dédé juge un tir sur ce qu'il change dans la mène : un tir qui prend le point grâce à une boule en seconde est un bon tir, un tir qui aggrave la mène n'est plus félicité (#477). |
| 2026-12-26 | Dédé ne finit plus une phrase par un prénom, qui traînait (« du grand… luuudo »). Il le dit devant, puis enchaîne (#488). |
| 2026-12-26 | Au parc du Candou, à La Ciotat et au Pastaga Masters, nouveaux bruits de boule contre boule et de chute : plus secs sur la terre, qui résonnent dans la salle (#302). |
| 2026-12-26 | Le Tireur tire au fer un poil moins facilement et pointe un poil plus facilement, avec un cercle de visée plus serré au point. Le tir de précision et sa campagne, joués avec ce rôle, sont un peu plus durs. Les autres rôles et le tête-à-tête ne changent pas (#491). |
| 2026-12-26 | Dix phrases de plus après un prénom, et Ludo, Julian, Johan et Clémence y ont droit aussi (#495). |
| 2026-12-26 | Quand un autre joueur lance le cochonnet, la petite flèche au-dessus n'apparaît qu'à son arrêt, et jamais sur un jet raté (#499). |
| 2026-12-26 | Le vote se fait en étapes : trois boutons seuls, puis l'attente, puis le lancer. Sur téléphone, à son tour, rien ne couvre plus la petite vue et l'étiquette « Le point » donne la distance (#520). |
| 2026-12-26 | Au-dessus de la jauge, « Étape 1 - Direction » puis « Étape 2 - Longueur » (« Force » à la raspaille) remplacent « 1/2 · Ligne » et « 2/2 · Force ». « Se débrouille » passe sous le lancer choisi (#540). |
| 2026-12-26 | Sur téléphone, « Stats » sort du menu et rejoint « Mètre » et « Loupe » sous le pouce (#536). |
| 2026-12-26 | Sur téléphone, un seul bouton Menu en haut, avec les stats dedans. « Mètre », qui manquait, et « Loupe » sont sous le pouce. Les distances de 6 et 10 m ne passent plus sous les panneaux, et le bandeau dit qui lance le cochonnet (#505). |
| 2026-12-26 | Au Pastaga Masters, les chances de gagner n'affichent plus « d'après le score » : le calcul compte aussi le tir, le pointage et le niveau (#518). |
| 2026-12-26 | Le jeu compte les lancers et les parties des vrais joueurs, sans leur nom et jamais ceux des enfants, pour régler la difficulté. On peut refuser en bas de « Mon profil » (#497). |
| 2026-12-26 | Au Pastaga Masters, une boule qui tombe de haut ou un tir qui touche le sol reprend son bruit d'avant : celui qui résonnait ne convenait pas (#302). |
| 2026-12-26 | Au Vieux-Port, de jour et la nuit, le cochonnet est jaune. Il reste rouge ailleurs (#502). |
| 2026-12-26 | Tableau de score : les prénoms remplacent les noms d'équipe, avec sous chacun ses vraies boules en miniature, et le sien est en vert clair. Le score et « Premier à 13 » sont centrés, et le tableau est moins haut en équipe sur téléphone (#512). |
| 2026-12-26 | Le cochonnet est une bille de bois peinte et mate : veines, petits éclats, bague autour et logo OBTUS lisible de près. Il ne brille plus. Rouge à bague crème, jaune à bague noire au Vieux-Port (#509). |
| 2026-12-26 | Vue du dessus plus calme : cercle crème, caché quand la boule qui a le point est très près du but, pas de flèche sur le but dès qu'une boule a le point, anneaux plus fins, étiquette « Le point » bleu nuit avec une pastille d'équipe (#504). |
| 2026-12-26 | Quand un coéquipier joue en ligne, la vue du dessus ne s'ouvre d'office que s'il y a une boule à moins de 2,25 m du cochonnet (#507). |
| 2026-12-26 | Dans la vue du dessus, seules les boules de notre équipe ont un anneau de couleur (#523). |
| 2026-12-26 | Au tir, un drapeau planté derrière le joueur ne bouche plus la loupe. Cela arrivait au Vieux-Port, une mène sur deux, avec le rond près d'un bord (#510). |
| 2026-12-26 | Nouvel écran de fin de mène, le même partout : prénoms, points marqués et score côte à côte, boules visibles au-dessus. Il reste au moins 3 s. En ligne, la mène suivante attend toutes les personnes présentes, avec une coche pour chacune, 30 s au plus après la première. « Dernière boule », les mesures et « Quitter » n'y sont plus (#506). |
| 2026-12-26 | Après un tir ou une raspaille qui touche, la caméra revient sur le but et la boule qui a le point, au lieu de suivre la boule tirée (#525). |
| 2026-12-26 | Une boule sortie, ou le but, tape la bordure là où on la voit, et le bruit tombe sur le choc. Avant, elle butait sur un mur invisible, jusqu'à 78 cm trop tôt. Elle roule donc un peu plus loin dehors, et celles qui sortent doucement s'arrêtent plus souvent avant la planche. Le résultat des lancers ne change pas (#530). |
| 2026-12-26 | En fin de mène, le prénom du joueur de l'appareil est en vert clair, au lieu du mot « Toi » (#526). |
| 2026-12-26 | Le menu de la partie passe aux icônes : réglages en boutons ronds, allumés ou barrés, pages et « Quitter la partie » à part. Le nom du salon ne passe plus sous la croix (#537). |
| 2026-12-26 | Dans toutes les vues et dans le zoom, seules les boules de notre équipe ont un anneau de couleur. Les deux couleurs restent à deux équipes humaines sur le même écran et dans le mode enfant (#538). |
| 2026-12-26 | L'anneau de couleur est centré sur la boule dans les vues de haut, au lieu de paraître décalé (#538). |
| 2026-12-26 | Sur téléphone, le tableau de score est aussi étroit que ses joueurs le permettent. Le « +n » passe dehors, sur fond blanc, et la prochaine boule de celui qui joue bat, avec les secondes dessus, à la place de la flèche jaune (#539). |
| 2026-12-26 | Le choix du rôle montre le prénom du joueur, en vert foncé, au lieu de « Toi » (#544). |
| 2026-12-27 | En équipe, un bouton « Rôles » reste à l'écran pendant la mène et ouvre un écran où l'on échange les prénoms, à deux ou à trois. On propose, les coéquipiers concernés répondent Oui ou Non. En fin de mène, une icône à côté des prénoms ouvre le même écran et les ronds de « Continuer » sont devant les prénoms, sans liste répétée sous le bouton. Le choix quitte le menu et l'ordre de jeu (#552). |
| 2026-12-27 | Dans le tableau de score, le robot et le point de présence sont à côté du prénom. En tête-à-tête sur téléphone, les boules sont à droite du prénom, et tout est centré en hauteur (#551). |
| 2026-12-27 | En fin de mène, « Continuer » répond dès l'affichage. La mène suivante s'enchaîne à 3 s si tout le monde a déjà appuyé (#549). |
| 2026-12-27 | L'étiquette « Le point » donne le prénom du joueur, et reprend la couleur de l'équipe dans la vue du dessus. Les anneaux sont centrés sur les boules dans toutes les vues. La flèche du cochonnet fait trois petits bonds puis disparaît (#559). |
| 2026-12-27 | À son tour, la loupe montre ce qu'il faut battre : au point, le cercle où entrer pour marquer ; au tir, la boule adverse la mieux placée, avec son écart. Au tir, le cadre ne zoome que près d'une boule (#558). |
| 2026-12-27 | Le cochonnet s'affiche dans le tableau de score chez celui qui le lance, et y reste toute la mène. Aucune boule ne bat pendant ce lancer. En ligne sur téléphone, chacun a son point vert après son prénom. Un « ! », « ? », « : » ou « ; » ne passe plus seul à la ligne (#555). |
| 2026-12-27 | Écran de fin de partie refait : « Gagné ! » ou « Perdu… », podium avec les prénoms et les vraies boules, phrase selon la partie, trois boutons de la même forme à la place des liens. En ligne, un rond par joueur montre sa réponse (#548). |
| 2026-12-27 | Au Vieux-Port, de jour et de nuit, le grain du sol vient d'une photo de sable et de gravier fin. Seule l'image change : la physique, les cailloux et les zones sont les mêmes (#564). |
| 2026-12-27 | Lancer du cochonnet : les traits de 6 et 10 m s'effacent après 3 s (#562). |
| 2026-12-27 | Le public parle : il encourage surtout les perdants et se moque des gros ratés. Dédé lui répond (#460, #515). |
| 2026-12-27 | Dédé réagit quand un coéquipier répond « Je sais pas », et quand personne ne sait (#567). |
| 2026-12-27 | Nouveau sol à l'image au terrain vague (mottes sèches), à La Ciotat (terre ocre tassée) et au Pastaga Masters (gravillon gris). La physique, les cailloux et les zones sont les mêmes (#569). |
| 2026-12-27 | Chaque terrain se joue autrement : le parc du Candou file plus loin, La Ciotat rebondit davantage et roule désormais comme ailleurs, le Pastaga Masters a enfin son sol, un gravillon épais qui arrête la boule. Les 100 défis gardent les anciens sols (#569). |
| 2026-12-27 | Dédé dit « Ju-li-an », avec la fin de « grand », et plus « Julien » (#570). |
| 2026-12-27 | Dédé suit les chances de gagner d'une mène à l'autre, se souvient de ses pronostics et se moque de la « live win probability » au Pastaga Masters (#517). |
| 2026-12-27 | Le public rigole, après une moquerie, un gros raté ou une vanne de Dédé, et chante au Pastaga Masters. Ses voix ont moins d'écho dehors (#515). |
| 2026-12-27 | Au parc du Candou, à La Ciotat et au terrain vague, quelques personnes applaudissent, et un « Bravo ! » vient parfois de loin (#580). |
| 2026-12-27 | Dédé finit d'annoncer le score quand on passe vite à la mène suivante. Il ne se tait que si quelqu'un dose ou lance (#576). |
| 2026-12-27 | En ligne, pendant qu'un adversaire prépare sa boule, une stat s'affiche comme à la télé et Dédé la commente : tir, distance du but, « live win probability », habitudes, dernières parties, face-à-face. Pas au Pastaga Masters (#573). |
| 2026-12-27 | Dédé dit le nombre de points marqués à chaque fin de mène, puis le score. Avant, il l'oubliait une fois sur trois environ (#582). |
| 2026-12-27 | La nuit au Vieux-Port devient une soirée de finale : ville presque éteinte, piste sous les projecteurs, mâts illuminés, guirlandes et lampions. Seule l'image change : règles, sol et difficulté sont les mêmes (#565). |
| 2026-12-27 | Dédé ne félicite plus un tir qui touche sans reprendre le point : une réaction mitigée à la place (« Dommage ! »). Carreau et palet gardent leurs compliments (#587). |
| 2026-12-27 | On voit son propre joueur lancer, dans son dos, dès que la seconde jauge est arrêtée, puis la vue revient sur la boule. Rien ne change pendant la visée ni pendant les jauges, et les tours gardent leur durée (#586). |
| 2026-12-27 | Lancer du cochonnet : les lignes de 6 et 10 m et leurs distances ne sautent plus quand la caméra avance (#600). |
| 2026-12-27 | Au tir, plus rien ne désigne la boule à tirer, et la petite fenêtre attend que le joueur ait posé son repère près d'une boule. Plus d'anneau de couleur autour des boules, sauf sur les nôtres quand le joueur rapproche lui-même l'image (#594). |
| 2026-12-27 | En jeu, les aides affichées sur le terrain s'effacent au bout de 3 s. Rapprocher l'image les rappelle. Un ordi n'a jamais des boules du même ton que celles d'une personne, ni que celles des ordis d'en face (#597). |
| 2026-12-27 | Ralenti, comme le challenge au tennis : 3 fois par joueur et par partie, revoir un tir. Un ordi attend 4,4 s après un tir (#40). |
| 2026-12-27 | « Mes boules » réunit les boules et le rond, avec la condition et la progression de chaque objet fermé. Ce qui est gagné est retenu et suit le compte (#21). |
| 2026-12-27 | « Mon perso » : le menu pour composer son personnage, caché aux joueurs tant que la 3D manque (#44). |
| 2026-12-27 | Cadeaux exclusifs au défi du jour, au tir de précision et aux 100 défis : cinq ronds, dans un paquet à ouvrir. Le jeu compte les défis du jour joués (#45). |
| 2026-12-27 | « Mon perso » s'essaie avec une adresse, sur un téléphone aussi. Il reste caché aux autres joueurs (#49). |
| 2026-12-27 | Les 100 défis se jouent du n° 1, le plus facile, au n° 100, au lieu de l'inverse. Mêmes défis, même ordre, progression gardée. Le trophée devient « 100 sur 100 ». Dans les lignes plus anciennes de ce journal, les numéros sont ceux d'avant : 101 moins le nouveau (#51). |
| 2026-12-27 | Douze cochonnets à gagner, visibles de tous, dont DÉCATHLONG, COCHONNOU, ORANGINETTE, RICARREAU et L'ÉPIQUE. Celui de départ devient tout pourri. Au Vieux-Port, le jaune tire sur le citron, pour mieux se voir. La liste des marques inventées entre dans cette spec (#21). |
| 2026-12-27 | La boule ne flotte plus en quittant la main du joueur : elle part à la vitesse de son bras et tombe comme une vraie boule, jusqu'au même point de chute. Sur une raspaille qui manque, la caméra attend maintenant le geste au lieu de partir avant (#41). |
| 2026-12-27 | Le tirage au sort se voit : une pièce tourne sur l'affiche des joueurs, à la revanche aussi. L'affiche reste un peu plus longtemps. Le règlement officiel et ses écarts sont dans `REGLEMENT.md` (#57). |
| 2026-12-27 | Pendant qu'on vise, son joueur est dans le rond, de dos, au lieu d'un rond vide. On voit à travers lui dès qu'il cache le cochonnet, une boule ou le repère, et il ne bouge pas pendant les jauges. Au cochonnet, son bras suit le doigt. La vue, les jauges et la durée des tours ne changent pas. Après un lancer, une autre vue ne passe plus en un éclair avant celle du joueur suivant (#39). |
| 2026-12-27 | Les douze cochonnets sont bien plus longs à gagner : de 3 à 15 parties pour OBTUS, de 30 à 100 victoires pour le coq, de 50 à 300 tirs réussis pour le marbré. Ceux déjà gagnés restent (#68). |
| 2026-12-27 | Les six ordis ne se ressemblent plus : Marius, Fanny, Jo le Bar, Zézette, Tonton Jo et Nine ont chacun leur corps, leur visage, leurs cheveux et leur chapeau, toujours les mêmes. Une personne à une autre place que la première a la tête de l'ordi qu'elle remplace. Genoux plus propres quand un joueur est accroupi. La caméra laisse la place du bouton « Ralenti », qui cachait le haut des têtes (#38). |
| 2026-12-28 | Fanny et Nine ont un visage plus féminin, qui se lit aussi de face et de près : traits plus fins, yeux plus grands, lèvres plus pleines. La queue de cheval de Fanny est plus haute, Nine porte des créoles dorées (#38). |
| 2026-12-28 | On entend le geste du joueur quand on le voit lancer de près : sa semelle sur le sol, son polo, puis un souffle à peine audible, toujours sous les boules et Dédé (#67). |
| 2026-12-28 | Dédé ne dit plus qu'on vise le bouchon quand on tire une boule à côté, ni que le bouchon se colle à des boules dont il est loin (#72). |
| 2026-12-28 | Précisions sur les bruits de boules déjà en jeu. Seuils, incidence du choc, gains, choix des prises et atténuation du fond (#74). |
| 2026-12-28 | Mode enfant un peu plus dur : l'enfant choisit « Pointer » ou « Tirer », vise lui-même et le jeu finit son geste, puis règle les deux jauges, plus rapides. Viseur plus petit, flèche sur la boule à tirer, zone où l'on marque le point toujours visible (#76). |
| 2026-12-28 | Dans le tableau de score, la boule qui roule clignote jusqu'à l'arrêt, et le cochonnet aussi quand on le lance (#78). |
| 2026-12-28 | Le repère « Tire là » est centré sur la boule dans la vue du dessus et dans la loupe, au lieu d'être décalé vers le haut ou vers le bas. Dans la loupe, il grandit avec la boule (#82). |
| 2026-12-28 | Pastaga Masters : les messages au sol sont grands, centrés et entiers, et la caméra va les lire avant de revenir derrière le rond. Au lancer du cochonnet, le panneau déborde sur les lignes de 6 et 10 m. Les chances de gagner partent de 50 / 50 et s'animent jusqu'au vrai résultat (#81, #92, #101). |
| 2026-12-28 | Chances de gagner : le score pèse plus, et seul le score compte dès 75 % du but. À 11 à 5, l'équipe de tête a 90 % ou plus, même face à plus fort (#80). |
| 2026-12-28 | Dans le chat, les messages d'un joueur parti gardent son prénom au lieu de prendre celui de l'ordi qui le remplace (#86). |
| 2026-12-28 | Vu du dessus, le cochonnet est la vraie bille de bois en 3D, éclairée comme les boules et à leur échelle, au lieu d'un rond plat trop gros. Au loin, son rayon passe de 5 à 3,5 points au moins (#85). |
| 2026-12-28 | Un échange de rôles en cours de partie ne change plus les boules ni les jauges : chacun garde les siennes jusqu'à la revanche. L'échange se propose aussi en touchant un équipier dans le tableau de score, et après la partie, avec les boules qui vont avec. En attendant l'échange, le rôle actuel reste écrit à l'écran (#94). |
| 2026-12-28 | Vue du dessus : le décor se voit tout autour du terrain, arbres compris. Avant, un voile bleu nuit le cachait (#91). |
| 2026-12-28 | Le joueur ne disparaît plus jusqu'à la fin de la partie après un court ralenti. Il ne laisse sa place que si l'appareil ralentit vraiment à cause de lui, pour 3 à 27 lancers, puis il revient (#84). |
| 2026-12-28 | Le cochonnet part dans le prolongement du bras du joueur, tendu et vif, au lieu de monter en ballon à 2 m. Pour la même force, il s'arrête un peu plus court qu'avant, de 3 à 38 cm selon le terrain : un court est un peu plus risqué, un long un peu moins. Dédé ne commence plus son avis sur un coup avant la fin de sa phrase précédente (#103). |
| 2026-12-28 | Au tirage au sort, l'affiche montre le cochonnet qui va être lancé, avec son nom : celui du pointeur de l'équipe gagnante. Le résultat reste 2 s au lieu de 1,4 (#99). |
| 2026-12-28 | Le paquet d'un cadeau attend que la dernière boule soit arrêtée et l'écran de fin affiché. Avant, il cachait le terrain à peine la boule lancée (#98). |
| 2026-12-28 | Sur téléphone, une seule icône déplie toutes les actions : Stats, Mètre, Loupe, Rôles et Menu. Les messages courts passent en haut, sous le score, et la demande de rôle ne touche plus les commandes. Sur une fenêtre d'ordinateur étroite, le bandeau du tour ne touche plus le score des terrains télévisés (#106). |
| 2026-12-28 | Pastaga Masters : pendant que la caméra lit le panneau au sol, le cochonnet ou la boule en main est caché, et l'écran dit « Touche pour lancer » ou « Touche pour jouer » (#107). |
| 2026-12-28 | Sur ordinateur, un seul message, en bas, dit à qui c'est de jouer et quoi faire : « Ludo, touche pour lancer ». Le bandeau du tour disparaît, le tour et le temps se lisent dans le tableau de score, et plus rien ne passe dessus (#111). |
| 2026-12-28 | Au lancer du cochonnet, la caméra se met dans le dos du joueur dès qu'on lâche, et le cochonnet file tout droit de sa main jusqu'à son arrêt. Avant, un lancer de côté semblait partir de travers. Le résultat d'un lancer ne change pas (#110). |
| 2026-12-28 | En tête-à-tête sur ordinateur aussi, les boules sont à droite du prénom dans le tableau de score (#161). |
| 2026-12-28 | Sur ordinateur, le tableau de score est celui du téléphone, en plus grand, sur tous les terrains : boules à droite du prénom en tête-à-tête, « +n » dehors sur fond blanc, joueurs en ligne en touchant leur équipe. « FPS » remplace « Images/s » et « i/s » (#115). |
| 2026-12-28 | Le mètre montre le jeu vu du dessus, avec le cercle au ras de la boule qui a le point, les anneaux et les rangs aux couleurs des deux équipes, et la liste des écarts sur le côté. Avant, une fenêtre au milieu cachait le jeu (#114). |
| 2026-12-28 | Précisions sur la distance parcourue après une portée et sur les sauts, les déviations et le bruit des cailloux selon le terrain (#118). |
| 2026-12-28 | Les contacts, les rebonds et la roule suivent la vitesse, l’angle, le sol et les cailloux. Le pointage doux, le tir au but et la portée plantée ont leurs propres sons (#121). |
| 2026-12-28 | Dédé n'appelle plus un joueur qui n'a pas encore joué, ni quand l'ordi joue à sa place. Au premier bouchon, le souvenir de la partie d'avant ne vise que celui qui le lance, sans prénom (#124). |
| 2026-12-28 | Sur un tir, on entend d'abord le choc seul pendant 0,35 s, puis Dédé réagit. Avant, sa voix couvrait le bruit du carreau (#123). |
| 2026-12-28 | Le cochonnet OBTUS réglementaire est jaune sur tous les terrains. Avant, il était rouge partout sauf au Vieux-Port. Le rouge devient un quatorzième cochonnet, cadeau du niveau 20 du tir de précision (#129). |
| 2026-12-28 | « Pointer » roule 60 cm de moins à 8 m : une boule bien jouée finit plus souvent près du but, sur tous les terrains. La portée récupère la moitié de ce qu'elle avait perdu le 25 décembre. Elle sert surtout à passer par-dessus une boule. Tir et « Rouler » ne changent pas. Les 100 défis sont remesurés, trois situations retouchées (n° 5, 57 et 59) (#132). |
| 2026-12-28 | Entraînement en solo : boules sans limite au point ou au tir, distance, boules et terrain au choix, sans rien gagner (#134). |
| 2026-12-28 | Pastaga Masters : l'écran rond suspendu ne passe plus devant la caméra quand elle va lire le panneau au sol, ni avec la loupe au lancer du cochonnet (#135). |
| 2026-12-28 | Une partie en ligne se reprend sur un autre appareil avec le même compte Google, par la carte « Ta partie t'attend ! » de l'accueil (#140). |
| 2026-12-28 | Deux phrases toutes faites de plus dans le chat : « Oui, on pointe » et « Oui » (#138). |
| 2026-12-28 | Une partie contre les ordis suit aussi le compte Google. L'accueil montre toutes les parties en cours, la partie en ligne d'abord, et un appareil qui rouvre sur la sienne demande laquelle jouer (#145). |
| 2026-12-28 | Une partie en ligne se met en pause si toutes les personnes sont d'accord, et reprend quand toutes sont prêtes. Après 5 min, on peut reprendre sans attendre un absent (#144). |
| 2026-12-28 | La jauge de la direction reste visible, aiguille arrêtée, pendant celle de la longueur (#149). |
| 2026-12-28 | Au tir, la jauge de la direction disparaît de nouveau pendant celle de la longueur. Elle reste visible au point (#152). |
| 2026-12-28 | Au terrain vague, un creux léger d'un côté, en relief, sur une moitié de la longueur (#150), vite remplacé par un seul trou rond de 1,30 m, profond de 9 cm (#161). On y joue ou on l'évite. |
| 2026-12-28 | Tournoi à deux : deux personnes dans la même équipe, seize équipes, quatre tours et la finale au Pastaga Masters. Cinquante ordis avec chacun leur niveau et leur façon de jouer. Le tournoi attend 30 jours. Rond « Finaliste » et maillot à son nom (#148). |
| 2026-12-28 | Entraînement : le lanceur utilise automatiquement le gaucher aérien au point et au tir ; le geste choisi dans le profil est conservé en partie (#156). |
| 2026-12-29 | Tournoi à deux bien plus dur : tous les adversaires jouent autour du National dès le huitième, puis de plus en plus juste, jusqu'à une finale nettement au-dessus du National. Avant, ils jouaient tous sous le Club. Fanny porte un peu moins souvent. Rien ne change dans les autres modes (#192). |
| 2026-12-29 | Dédé reconnaît une raspaille jouée au fer : la boule tombe au moins 1 m avant celle qu'elle vise (#164). |
| 2026-12-29 | Le bouton Raspaille disparaît : on tire court, au fer, 2 ou 3 m avant la boule. Presque plus de carreau dans ce cas. Les ordis tirent court aussi, et les 100 défis sont remesurés (#167). |
| 2026-12-29 | La sacoche de chaque joueur au bord du terrain, en 3D : neuf modèles, dont quatre kits ringards donnés au départ. La chaussette de foot se gagne au niveau 3. Dédé ne parle que de celle qu'on voit (#53). |
| 2026-12-29 | « Mon joueur », ouvert depuis l'accueil, réunit le style de tir, les boules, le rond, le cochonnet et le maillot. Toucher un objet gagné le met tout de suite, et les deux styles de tir se choisissent en les voyant bouger. « Mon profil » garde le pseudo, le niveau, les stats et le compte (#171). |
| 2026-12-29 | Le tir de près est un poil plus dur : à 6 m, un écart de jauge coûte 15 % de plus, et le vert se resserre un peu. À 8 m et plus, rien ne change. Les 100 défis sont remesurés, et le but du n° 87 est rapproché de 50 cm (#170). |
| 2026-12-29 | Mode enfant : une fête en plein écran à la fin de la partie, « Au hasard » d'office avec un autre terrain à chaque partie, le visage de celui qui a le point et le nombre de points au sol, sur le terrain et dans le score. La difficulté ne change pas (#181). |
| 2026-12-29 | Les stats de l'attente s'affichent aussi pendant qu'un coéquipier prépare sa boule, après le vote (#179). |
| 2026-12-29 | L'affiche du début présente chaque joueur par ses boules et sa sacoche, en grand. Sur la pièce du tirage, le but de chaque équipe remplace la cigale et le fada (#176). |
| 2026-12-29 | Sacoches : la trousse noire, en double, est retirée ; la valisette porte « JEU DE BOULES » en jaune ; le porte-boules a les vraies boules de plage du jeu. Plus dures à gagner : niveaux 3, 5 et 8, puis 50 et 100 victoires (#53). |
| 2026-12-29 | Tournoi à deux, les 50 adversaires ont une silhouette, une main dominante et une gestuelle stables (#184). |
| 2026-12-29 | Mode enfant : les deux jauges un peu plus dures (aiguille plus rapide, verts plus étroits), et un ordi qui tire et pointe plus juste, entre Apéro et Club. Rien ne change ailleurs, sauf pour un enfant dans une partie normale, qui a les mêmes jauges (#186). |
| 2026-12-29 | Le logo OBTUS des ronds se voit aussi dans « Mon joueur » et les autres menus, comme sur le terrain (#185). |
| 2026-12-29 | Une dixième réaction dans le chat : 🤐 Bouche cousue (#194). |
| 2026-12-29 | Pendant son propre tour, un appui long (clic droit à la souris) marque une boule adverse ou un endroit du sol, même en vue rapprochée. La marque reste jusqu'au lancer, et le coéquipier en ligne la voit. Deux coéquipiers qui montrent la même chose font une seule marque avec leurs prénoms (#190). |
| 2026-12-29 | Tournoi à deux : la finale s'affiche bien au Pastaga Masters. Elle gardait le décor de la demi-finale, avec le sol et les sons de la salle (#191). |
| 2026-12-29 | Tournoi à deux : « Au hasard », à côté des rôles, tire au sort qui pointe et qui tire avant le premier tour (#197). |
| 2026-12-29 | À la souris, un clic gauche sur une boule la marque et un second l'enlève, à la place du clic droit. On marque aussi depuis le Mètre, à la souris comme au doigt, et le Mètre s'ouvre toujours sans le zoom (#201). |
| 2026-12-29 | Tournoi à deux : le tirage des rôles ne se fait plus qu'une fois, au lancement, et se découvre sur l'affiche des joueurs. Avant, on pouvait le relancer dans le salon jusqu'à avoir le rôle voulu (#200). |
| 2026-12-29 | Fin de mène : « Ralenti » est en haut, à sa place habituelle. Dès le premier appui, « Continuer » reste enfoncé avec une coche, dit qui on attend, et une seule jauge s'affiche, toujours dans le même sens (#205). |
| 2026-12-29 | On peut aussi marquer le but pour annoncer qu'on le tire, avec un viseur jaune et « Tir au but ! » : au clic, à l'appui long, dans le Mètre et au tour d'un coéquipier (#206). |
| 2026-12-29 | Ralenti : 3 par équipe et par partie, partagés entre coéquipiers, au lieu de 3 par joueur (#213). |
| 2026-12-29 | L'écran blanc en anglais « This page couldn't load » disparaît. Le jeu attend ses fichiers et se recharge tout seul, puis affiche au besoin un écran en français qui ramène à la partie (#211). |
| 2026-12-30 | Le public applaudit exactement tant qu'on l'entend, sur tous les terrains, y compris en fin de mène, à la victoire et dans les rangs du fond du Pastaga Masters (#220). |
| 2026-12-30 | Chacun garde son propre perso, à toutes les places, à chaque tour du tournoi et chez tous les joueurs. Un perso est tiré au hasard à la création du compte, ou une fois pour un compte existant, puis gardé (#219). |
| 2026-12-30 | Les joueurs ont de vrais cheveux et de vraies barbes, plantés mèche par mèche, de la même couleur que leurs sourcils, et un air plus détendu. Chacun des cinquante adversaires du tournoi a sa propre tête, et la coupe, la barbe, le chapeau, les lunettes et la peau de chaque perso se voient enfin dans le rond (#218). |
| 2026-12-30 | « Mon perso » montre le vrai personnage, changé à chaque choix, et seulement les choix qui se voient. La carrure, la forme du visage et le nez de chaque perso se voient aussi en partie. Le menu s'ouvre à tous, dans « Mon joueur » (#228). |
| 2026-12-30 | Parc du Candou : quatre clins d'œil au coin, SAINT-PASTAGA, TCHATCHE PIZZA, VINOBOULIE et S·N CARREAUSSERIE. Tous les panneaux des barrières sont nets, même de près. Pas de panneau de vin quand un enfant joue, ni celui de RICARREAU au Vieux-Port (#227). |
| 2026-12-30 | Après un beau coup, le public réagit 0,35 s après le choc au lieu d'attendre l'arrêt des boules, avec Dédé, avant lui ou après lui (#235). |
| 2026-12-30 | Pastaga Masters : le public a de vraies mains, même quand la caméra zoome, et applaudit sans saccades jusqu'au fond de la salle. À la victoire, le baiser se fait du bout des doigts, avec un pouce de taille normale, pour tous les joueurs (#238, #249). |
| 2026-12-30 | Les joueurs qui ne lancent pas attendent au bord du terrain avec leur perso, presque immobiles quand quelqu'un se prépare, chuchotent entre partenaires et viennent voir le jeu en fin de mène. Un emoji du chat s'affiche dans une bulle au-dessus du perso de son auteur (#55). |
| 2026-12-30 | L'image du parc du Candou, au chargement, dans le choix du terrain, la roulette et l'image à partager, montre les nouveaux sponsors et le public d'aujourd'hui (#245). |
| 2026-12-30 | Une notification prévient celui qui a quitté l'écran du salon quand quelqu'un arrive, et le ramène à sa place. Le salon propose de l'activer (#246). |
| 2026-12-30 | Vieux-Port et La Ciotat : le public a les mêmes mains qu'au Pastaga Masters, avec cinq doigts de près comme de loin (#251). |
| 2026-12-30 | Vestiaire d’essai, catalogue des pièces, vues de face et de dos et quatre hauts de club. Aucun achat ni changement de la simulation (#226). |
| 2026-12-30 | Les deux styles de tir sont refaits : les jambes plient puis poussent, les épaules tournent, la main libre équilibre. Le gaucher aérien a son propre geste, la main plus haut que la tête derrière lui et le bras au ciel à la fin. Mêmes instants, même trajectoire, même difficulté (#260). |
| 2026-12-30 | Essai des onze sponsors sur trois emplacements et écusson fictif de compétition (#232). |
| 2026-12-30 | Vestiaire d’essai, deux chaussures avec zoom par pied. Les espadrilles du bouliste sont libres et les baskets OBTUS se gagnent avec le titre en tournoi à deux. Aucune incidence sur le jeu (#244). |
| 2026-12-30 | « Mon joueur » refait en entier : un seul écran en six étapes, son joueur toujours visible, une blague par choix, le style de tir montré par son propre joueur et une entrée en piste à la fin. Tout ce qu'on touche est gardé tout de suite. Le catalogue sort du jeu (#258). |
| 2026-12-30 | Les joueurs au bord du terrain marchent, attendent, croisent les bras et parlent avec des mouvements générés avec Kimodo. Ils marchent parfois les mains dans le dos, et ramassent de temps en temps un caillou à leurs pieds (#255). |
| 2026-12-30 | Des proportions humaines pour tous les persos : la carrure change tout le corps et ne pince plus la taille, têtes de Marius et de Zézette plus petites, polo plus court, vrais pantalons, sponsor sur la poitrine, chiffonnette posée sur la hanche, blond sans vert. Aucun effet sur le jeu (#259). |
| 2026-12-30 | « Inviter » ouvre le menu de partage du téléphone sur tous les téléphones, avec le code et le lien. Sans ce menu, le jeu propose WhatsApp, Messenger, SMS et la copie (#268). |
| 2026-12-30 | Un tournoi à deux qui cherche un équipier se voit à l'accueil et dans « Rejoindre », avec une étiquette « Tournoi », et se rejoint sans lien ni code. Le salon du tournoi ne dit plus contre qui on joue : on le découvre au lancement (#264). |
| 2026-12-30 | Le gaucher aérien suit maintenant un vrai tir, capté en 3D : buste couché, jambes presque droites, hanches qui s'ouvrent au lâcher, fin sur la pointe des pieds et les deux bras en l'air. Mêmes instants, même trajectoire, même difficulté (#265). |
| 2026-12-30 | Dix styles de tir au lieu de deux dans « Mon joueur » : huit nouveaux gestes, au balancier relevé sur de vrais tirs filmés, chacun avec sa visée, son autre bras, sa fin et son rythme. Les manches du polo suivent le bras, aussi chez le gaucher aérien. Mêmes instants, même trajectoire, même difficulté (#270). |
| 2026-12-30 | Sur téléphone, la petite fenêtre passe en haut de l'écran et ne cache plus le joueur. Le joueur n'est plus jamais transparent : la caméra monte un peu pour voir par-dessus lui. Après un tir d'entraînement, il reste dans le rond au lieu de se retrouver au bord du terrain (#271). |
| 2026-12-30 | Fin de partie : le joueur ouvre sa sacoche pour découvrir ce qu'il a gagné, chaque objet garde le terrain, le score et le plus beau coup. L'ardoise du bar propose trois contrats, et « Plus que 2 carreaux » montre l'objet le plus proche. Deux ronds à gagner avec les contrats (#286). |
| 2026-12-30 | Les cadeaux tombent moins vite et se méritent : un niveau ne donne plus que ses boules et son rond, le reste a sa propre condition. Une partie sur douze environ en donne un hors ligne, une sur sept en ligne, au lieu de six objets dès le niveau 2. Rien n'est repris. La sacoche à ouvrir est en cuir, avec sa fermeture éclair (#319). |
| 2026-12-30 | Sept styles de pointage au choix dans « Mon joueur », en plus du classique : cinq accroupis, deux debout, au lancer relevé sur de vrais points filmés. Chacun a son attente, son autre bras, sa fin et son rythme, et garde la main du style de tir. Même trajectoire, même difficulté. Un onzième style de tir, l'équerre (#280). |
| 2026-12-30 | Le jeu ouvert annonce une arrivée dans le salon ou l'invitation d'un ami par un bandeau en haut de l'écran, avec un son. La notification a le soleil du jeu dans la barre du téléphone (#316). |
| 2026-12-30 | Un visage et un corps à soi dans « Mon joueur » : une étape « Visage » (menton, yeux, sourcils, bouche et oreilles en plus, nouveaux visages et nez), la couleur des yeux, l'humeur, et 22 curseurs derrière « Régler », dont la taille, le ventre et les épaules. Le dé et les nouveaux joueurs en profitent, chacun garde son perso. Les cheveux longs et les moustaches n'ont plus de tache grise au soleil. Aucun effet sur le jeu (#300). |
| 2026-12-30 | Sept hauts à leur vraie coupe : T-shirt, marinière et chemise à fleurs arrivent, la veste Mistral est refaite, et trois nouveaux se gagnent : sweat de la fédé, sweat Émesse, doudoune Obtus. Ils gardent leurs couleurs, avec une touche de celle de l'équipe (#323). |
| 2026-12-31 | Des marques de vêtements qu'on reconnaît du premier coup d'œil : MS PASTAGA remplace ÉMESSE, DÉCATHLONG signe le T-shirt à la place de TRAVERS, ELDÉRAPE, SHILTONTON, CLUB PÉTARD et PÉTANQUE AU FER arrivent. Huit hauts de plus à gagner. Le sweat Émesse devient le sweat MS Pastaga : qui l'a gagné le garde (#323). |
| 2026-12-31 | Seize bas à leur vraie coupe : le jean et le bas de survêtement sont refaits, le pantalon de toile, le velours et le short de bain arrivent enfin, et onze nouveaux se gagnent, avec les marques du jeu et le logo sur la cuisse. Les bras ne maigrissent plus sous le polo Eldérape (#329). Aucun effet sur le jeu (#323). |
| 2026-12-31 | La caméra ne monte et ne descend plus quand on déplace la cible, et ce geste est plus régulier. Un bouton jaune remet la caméra en place après un zoom (#339). |
| 2026-12-31 | Des marques sur la peau dans « Mon joueur » : taches de rousseur, joues rouges, rides, grains de beauté, cicatrice, pansements, bronzage du bouliste et quatre tatouages à placer sur un bras ou un mollet. Trois curseurs de plus. Dans ce menu, rien ne cache plus ce que l'on choisit : chapeau, lunettes, barbe ou manches longues s'enlèvent le temps du choix. Tout est libre, chacun garde son perso, aucun effet sur le jeu (#301). |
| 2026-12-31 | Marquer une boule ou le but d'un clic ne déplace plus le viseur dessus. Un clic à côté ou un glissé vise. Un appui long ne vise plus si le doigt glisse un peu avant de se lever (#331). |
| 2026-12-31 | Un enfant en 3D dans le rond, en mode enfant et pour un enfant dans une partie normale : un vrai corps de 1,32 m, quatre têtes tirées au sort. Aucun adulte ne peut l'avoir comme perso. La caméra remonte le rond au-dessus des gros boutons (#330). |
| 2026-12-31 | Quinze coupes de plus dans « Mon joueur », libres pour tous : nuque longue, grande banane, gominée, rideau, boucles folles, crête, au bol, mi-longue ébouriffée, nattes collées, garçonne, carré à frange, ondulée, deux pompons, couettes tressées, queue frisée. Trois nouveaux joueurs sur dix en reçoivent une. Chacun garde sa coupe, aucun effet sur le jeu (#302). |
| 2026-12-31 | L'atelier des boules dans « Mon joueur » : seize matières de plus, stries, poinçon, nom gravé et repère I, II, III, à essayer sur une grande boule qui tourne sous le doigt. Tout se gagne en jouant, tout le monde voit la gravure en partie, et rien ne change un lancer (#307). |
| 2026-12-31 | Le pointeur ne reprend plus la main au tireur sans le vouloir : « On pointe, j'y vais » et « On tire, j'y vais » ne répondent qu'après 1,5 s (#362). On vise seulement en glissant, un simple appui ou un clic ne vise plus (#363). Une marque ne cache plus le cochonnet (#364). Les outils restent affichés pendant que la boule d'un autre roule, et le Mètre se demande à tout moment (#365). |
| 2026-12-31 | Les boules s'usent : chaque triplette compte ses parties, de « Sortie d'usine » à « Boule de légende » à 150 parties. « Passer au chiffon » lui rend son brillant, les marques restent. Tout le monde voit l'usure, et rien ne change un lancer (#311). |
| 2026-12-31 | Des annonces vraies et à l'heure. Un beau tir ne se fête que si l'équipe a le point. Dédé ne parle plus de treize dans une partie en 7, et ne dit « pas une ratée » que si c'est vrai. Les chances de gagner attendent 5 points en 13, 3 en 7. À la dernière boule, les points de la mène s'affichent dès l'arrêt, avant l'écran de fin (#357). |
| 2026-12-31 | Quand un autre joue, les vues changent vraiment : le tir vu de face, le joueur vu de dos, le jeu vu en hauteur depuis un angle, et jamais deux fois la même vue de suite. Moins de gros plans sur le joueur. Plus de vue du dessus à la fin d'un tir, et rarement à la fin d'un pointage. La vue de celui qui vise ne change pas (#354). |
| 2026-12-31 | Tournoi à deux : « Au hasard » refait le tirage des rôles à chaque tour, un rôle choisi reste, et on peut en changer d'un geste entre deux tours. « Demi-finale en 13 » s'affiche sous le score (#355). |
| 2026-12-31 | Tournoi à deux : chacun des cinquante adversaires a son style de tir et son style de pointage. Mêmes trajectoires, même difficulté (#356). |
| 2026-12-31 | Chaussures et chaussettes à leur vraie forme : espadrilles, claquettes, mocassins, sandales et charentaises arrivent enfin, les baskets OBTUS sont refaites, et quinze paires de chaussures et six de chaussettes s'ajoutent, dont les montantes en toile et les socquettes, libres. Les autres se gagnent. Aucun effet sur le jeu (#323). |
| 2026-12-31 | Dans « Mon joueur », la moustache se choisit à part de la barbe, avec sa couleur, et quatre arrivent : fine, en brosse, en croc et fer à cheval. Trois barbes de plus (de capitaine, en collier, impériale), cinq coupes (dégradé, militaire, boule à zéro, un peu dégarnie, chignon bas) et deux curseurs pour les cheveux et les poils blancs. Tout est libre, chacun garde son perso, aucun effet sur le jeu (#302). |
| 2026-12-31 | Chapeaux et lunettes à leur vraie forme : paille, canotier, capeline, bandana, hélice, couronne, aviateur et cœurs arrivent enfin, et dix-neuf couvre-chefs et dix lunettes s’ajoutent, à gagner sauf le bonnet. Une casquette se porte aussi à l'envers ou de travers. Les cheveux ne traversent plus les bords des chapeaux. Aucun effet sur le jeu (#323). |
| 2026-12-31 | Bijoux et petits accessoires dans « Mon joueur » : trois montres et une gourmette de plus, bracelets de festival, chaîne, pendentifs, sifflet, cordon de lunettes, boucles d'oreilles et bagues. Le poignet et l'oreille se choisissent, à gauche ou à droite. Ce qui pend à la ceinture est refait. Une partie est libre, le reste se gagne, et personne ne perd rien. Aucun effet sur le jeu (#303). |
| 2026-12-31 | Vingt et un hauts de plus à leur vraie coupe : T-shirt, polo et veste de la fédé, sweats zippés, coupe-vent, softshell, chemises à carreaux, vichy et maillot années 90, avec les marques du jeu. La chemise du dimanche et la veste de travail arrivent enfin. Chacun se gagne à son palier, aucun effet sur le jeu (#323). |
| 2026-12-31 | Dans « Mon joueur », la longueur des bras et des jambes se règle, et cinq postures arrivent : naturelle, bien droit, épaules voûtées, déhanché, menton relevé. Tout est libre, chacun garde son perso, aucun effet sur le jeu (#304). |
| 2026-12-31 | « Mon joueur » : les longues listes se rangent par rayons (bouton « Rayons »), ce qui reste à gagner va du plus proche au plus lointain, et les objets fermés se voient mieux (#323). |
| 2026-12-31 | Un haut se porte rentré, col relevé ou manches retroussées, au choix dans « Mon joueur » (#323). |
| 2026-12-31 | Dans « Mon joueur » : cheveux décolorés aux racines brunes, mèche de devant, balayage ou pointes de couleur, sourcils en broussaille ou avec une encoche, et un monosourcil qui se rejoint enfin. Tout est libre, chacun garde son perso, aucun effet sur le jeu (#302). |
| 2026-12-31 | Dans « Mon joueur » : serviette ou foulard autour du cou, sac banane à la ceinture, tous à gagner aux contrats du bar, et le lobe de l'oreille se règle, attaché ou libre. Les pointes colorées se posent au bout de chaque mèche sur les cheveux courts. Chacun garde son perso, aucun effet sur le jeu (#374). |
| 2026-12-31 | Un haut se floque dans « Mon joueur » : son pseudo dans le dos (8 victoires en multi), un numéro et un rôle, libres, et six écussons côté cœur, dont un libre. L'étape « Sponsors » devient « Flocage », avec la ligne « Maillot », qui s'appelait « Dos » (#323). |
| 2026-12-31 | Dans « Mon joueur », à l'étape Style, on choisit sa main, droitier ou gaucher, avec n'importe quel style de tir ou de pointage, et ce que fait la main libre : dans le dos ou tendue pour l'équilibre. Tout est libre, chacun garde son geste, aucun effet sur le jeu. Le personnage ne quitte plus l'anneau quand son style de tir ou de pointage finit de se charger (#376). |
| 2026-12-31 | Les ordis et les cinquante joueurs du tournoi ont chacun leur tenue, prise dans toute la garde-robe. Les onze meilleurs ont leur nom et leur numéro dans le dos. Un nouveau perso et le dé de « Mon joueur » donnent une tenue qui va ensemble. Chacun garde son perso, aucun effet sur le jeu (#323). |
| 2026-12-31 | Dans « Mon joueur » : quatre jupes dont un kilt, quatre débardeurs qui montrent les épaules, trois polos zippés et trois gilets. La jupe et le marcel sont libres, les autres se gagnent. Quelques ordis en portent. Chacun garde son perso, aucun effet sur le jeu (#323). |
| 2026-12-31 | Dix-huit bas de plus dans « Mon joueur » : shorts, bermudas, joggings, pantalons et deux jupes, dont un jean rapiécé, un pantalon de peintre et un pied-de-poule. Ils se gagnent, dont une partie aux parties finies, aux tirs réussis et aux carreaux en multi, ou aux étoiles des 100 défis. Aucun effet sur le jeu (#323). |
| 2026-12-31 | Dix-huit paires de chaussettes et dix-huit lunettes de plus dans « Mon joueur » : olives, sardines, flammes, trouées, De Noël, marguerites, pixels, géantes, et une paire de chaque pour presque toutes les marques. Chacune se gagne à son palier, dont les carreaux et palets réussis en multi. Les chaussettes ont leurs rayons. Aucun effet sur le jeu (#323). |
| 2026-12-31 | Dix-huit paires de chaussures et dix-huit chapeaux de plus dans « Mon joueur » : vernies, montantes léopard, baskets de peintre, sombrero, toque, haut-de-forme, melon, feutre, bob pastèque, et de quoi compléter chaque marque. Chacun se gagne à son palier. Les chapeaux ont un rayon « Habillés ». Aucun effet sur le jeu (#323). |
| 2027-01-01 | OBTUS a un vrai rival : MS PASTAGA signe quatre séries de boules (MS Dimanche, MS Très Tendre, MS 13-0, MS Haute Couture), deux ronds, un cochonnet, une place de sponsor sur les maillots et un panneau du Pastaga Masters. Tout se gagne, chacun à son palier. OBTUS garde toute sa gamme. Aucun effet sur les lancers (#324). |
| 2027-01-01 | En ligne, tout le monde voit le style de tir, le style de pointage, la main et la main libre de chacun, avec le reste de sa tenue. Aucun effet sur un lancer (#391). |
| 2027-01-01 | Multi classique adulte : les places libres accueillent les joueurs du tournoi avec leurs gestes et leur matériel. Les deux modes partagent les équipements et six signatures SHILTONTON. En Multi classique le niveau reste celui choisi par le capitaine (#397). |
| 2027-01-01 | Sept nouvelles sacoches à gagner dans Mon joueur, dont les six sacs des signatures et le casse-croûte du Boucher (#399). |
| 2027-01-01 | « Mon joueur » est plus fluide sur téléphone : l'image s'allège si l'appareil ne suit pas, et les autres corps ne se préparent plus d'avance (#400). |
| 2027-01-01 | Les boules, la gravure, le rond, le cochonnet, le maillot, la sacoche et les gestes choisis suivent le pseudo ou le compte, comme le perso. Se reconnecter à son compte ne remplace plus son perso par celui de l'appareil (#401). |
| 2027-01-01 | « Mon joueur » ne se bloque plus quand on change de ligne avec un accessoire à la ceinture ou au cou, et ce qu'on touche s'affiche avant que le perso se rhabille (#403). |
| 2027-01-01 | « Mon joueur » montre le perso dès l'ouverture, au lieu d'une silhouette vide le temps que la 3D se prépare (#405). |
| 2027-01-01 | Ouvert dans Messenger ou une autre appli, le jeu propose de passer dans Safari ou le navigateur pour l'installer, aussi avant de rejoindre un salon (#409). |
| 2027-01-01 | Échanger les rôles en cours de partie ne pénalise plus : chacun prend les boules et les jauges de son nouveau rôle dès que l'échange se fait, au lieu de garder les siennes jusqu'à la revanche (#410). |
| 2027-01-01 | La partie s'arrête dès que l'adversaire n'a plus de boules et que les points au sol suffisent pour gagner, sans faire jouer les boules restantes (#407). |
| 2027-01-01 | On peut tirer le but même sans boule adverse au sol, par exemple quand elles sont toutes mortes : « On tire » reste toujours proposé aux adultes (#408). |
| 2027-01-01 | Pendant les jauges, plus rien ne se dessine que l'aiguille, sur tous les appareils : un iPhone 13 y tombait à 2 images par seconde. Un appareil très lent est maintenant reconnu et allégé (#417). |
| 2027-01-01 | Chrono : 30 s par boule dans toutes les parties, en ligne et hors ligne, au lieu du choix entre 20 s et 60 s (ou sans limite hors ligne). Le temps s'arrête pendant que le joueur vise, 30 s au plus par boule en ligne (#416). |
| 2027-01-01 | L'image ne bouge plus du tout pendant les jauges du tir : la préparation du geste ralentissait l'aiguille, même sur un téléphone puissant. Le jeu n'envoie plus d'images d'avance à un appareil qui ne suit pas, et voit donc mieux quand l'alléger (#421). |
| 2027-01-02 | Pendant les jauges du tir personnalisé, la préparation suit son horloge, avec au plus une image en attente sur le GPU. La cadence de l’aiguille est indépendante (#158, #421). |
| 2027-01-02 | Une seule annonce et un repère sur la boule signalent la reprise du point sans ralentir le jeu (#428). |
