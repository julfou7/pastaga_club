# Spec de gameplay

Ce document décrit comment le jeu doit se comporter. Il sert de référence commune à toutes les personnes et à tous les agents qui travaillent dessus. Il décrit la version de `main`, celle qui est en ligne.

**Mode d'emploi.** Lis la section concernée avant de coder. Si ta pull request change un comportement ou une valeur décrits ici, mets la spec à jour dans la même pull request et ajoute une ligne au [journal](#journal). Une idée non décidée va dans [Pistes](#pistes-non-décidées), jamais dans les règles.

## Partie

- Deux équipes, **Les Cigales** et **Les Fadas**. La première à **13 points** gagne. Le score est plafonné à 13.
- **Doublette** : 2 contre 2, 3 boules chacun. **Triplette** : 3 contre 3, 2 boules chacun. Il y a toujours 6 boules par équipe.
- Le tirage au sort désigne l'équipe qui ouvre la première mène. Ensuite, c'est l'équipe qui a marqué. Après une mène nulle, la même équipe ouvre à nouveau.

## Rôles

- En doublette, chaque équipe a un **pointeur** et un **tireur**. En triplette, un **pointeur**, un **milieu** et un **tireur**. Jamais deux fois le même rôle dans une équipe.
- Les rôles se choisissent avant la partie et tiennent jusqu'à la fin, revanche comprise. Chaque rôle vient avec ses [boules](#boules).
- Avant la partie, prendre le rôle d'un coéquipier lui donne celui qui reste. Un joueur qui rejoint une équipe où son rôle est pris en reçoit un libre.
- L'ordi qui remplace un joueur parti garde son rôle.

## Terrain et cochonnet

- Le terrain mesure 4 × 15 m. On joue depuis un rond de 50 cm. Les distances de lancer se mesurent depuis le bord du rond.
- L'équipe qui ouvre lance le cochonnet, puis la première boule.
- Le cochonnet s'arrête toujours **entre 6 et 10 m**, dans le terrain : la visée est limitée à cette zone. Il se lance sans tremblement et sans erreur.
- À la mène suivante, on joue dans l'autre sens depuis l'endroit où était le cochonnet. Le rond est déplacé si besoin pour garder la place d'un lancer de 10 m. Si le cochonnet est sorti, on repart du rond de départ.
- **Sortie (règlement FIPJP 2027, art. 9 et 19)** : une boule ou un cochonnet est nul dès que son point d'appui au sol passe la ligne, même s'il pouvait revenir. À cheval sur la ligne avec l'appui dedans, il reste bon. En l'air, il n'est pas encore sorti. [Texte du règlement](https://www.ffpjp06.fr/wp-content/uploads/2026/12/FIPJP-Reglement-officiel-du-jeu-de-petanque-version-2027-FR.pdf).

## Tours

- L'équipe qui **n'a pas le point** joue. Si elle n'a plus de boules, l'autre finit les siennes.
- **Avant chaque boule, l'équipe décide de pointer ou de tirer**, comme c'est l'[usage en club](https://esmpetanque.sportsregions.fr/en-savoir-plus/techniques-118712) :
  - **On pointe** : le pointeur joue. S'il n'a plus de boules, c'est le milieu, puis le tireur.
  - **On tire** : c'est l'ordre inverse, tireur, milieu, pointeur.
- Le choix fixe aussi le geste : « on pointe » donne Pointer ou Portée, « on tire » donne Tirer. On ne peut tirer que s'il y a une boule adverse en jeu.
- Par défaut, on pointe et le pointeur a la main. Il peut changer le choix jusqu'à son lancer. Si le joueur désigné pour pointer est un ordi et que celui désigné pour tirer est une personne, c'est elle qui a la main et qui décide.
- En ligne, le joueur que désignerait l'autre choix peut aussi l'annoncer et prendre la main. Le premier changement laisse au moins 30 s pour jouer.
- Le pointeur de l'équipe qui ouvre lance aussi le cochonnet.
- Le règlement officiel n'impose aucun ordre entre coéquipiers : c'est une coutume, que le jeu rend obligatoire.
- **Égalité** pendant la mène : l'équipe qui vient de jouer rejoue, puis on alterne tant que l'égalité tient. Exception : si la toute première boule sort et qu'il ne reste que le cochonnet, c'est à l'adversaire.

## Points

- Une fois toutes les boules jouées, chaque boule mieux placée que la meilleure boule adverse vaut 1 point. L'écart se mesure entre les bords de la boule et du cochonnet.
- Si les meilleures boules des deux équipes sont à égalité, la mène est nulle.
- **But nul** : la mène s'arrête si le cochonnet sort ou se retrouve à moins de 3 m du rond. Si une seule équipe a encore des boules, elle marque 1 point par boule restante. Sinon, la mène est nulle.

## Beaux coups

Quand les boules s'arrêtent, le jeu nomme les coups remarquables. Si la mène est finie, le nom s'affiche dans le panneau du résultat. Un coup ordinaire ne déclenche rien. L'annonce ne change ni les points ni le tour. L'annonce reste 4,6 s à l'écran, sans couvrir les bandeaux. Un seul nom par lancer, le premier qui convient dans l'ordre du tableau.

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

- « Chassée » veut dire déplacée de plus de 20 cm, ou sortie. « Point » couvre aussi la portée.
- Les noms viennent des lexiques d'[Obut](https://www.obut.com/en/blog/petanque/le-lexique-de-la-petanque) et de [Decathlon](https://conseilsport.decathlon.fr/petanque-notre-lexique-ensoleille). Les seuils sont des choix du jeu.

## Lancer

| Type | Geste |
| --- | --- |
| **Pointer** | La boule tombe devant et roule jusqu'au point visé. |
| **Portée** | La boule monte haut, tombe plus près du but et roule moins. |
| **Tirer** | La boule vise directement une autre boule, « au fer ». |

- **Un seul geste** : poser le doigt n'importe où sur le terrain, tirer en arrière, relâcher. La boule part du côté opposé. Plus on tire loin, plus elle va loin, de 3,5 à 12,5 m. Relâcher près du départ annule, Échap aussi.
- Au clavier, les flèches règlent la ligne et la longueur, Maj les affine, Espace commence puis lance.
- **Simple à jouer, pas facile à réussir.** Pas de jauge, pas de vert. La difficulté vient du doigt, de l'œil et du tremblement de la main.
- La **flèche** au sol montre la ligne et la longueur, mais s'arrête avant le but. Elle ne ment jamais : la boule part comme la flèche au moment du relâché. À flèche identique, le résultat est toujours le même. Il n'y a pas de hasard caché dans le lancer d'un joueur.
- Un cercle en pointillés rappelle où s'est arrêté le dernier geste du même joueur, pour corriger la boule suivante.
- Le cochonnet se lance du même geste, sans tremblement, avec son point d'arrivée affiché.

### À chacun son geste

Chaque rôle est à l'aise dans un geste et moins dans l'autre. Le milieu est moyen partout. Les boutons l'écrivent : « À sa main », « Se débrouille » ou « Pas son fort ».

| Rôle | Tremblement au point | Tremblement au tir | Flèche au point | Flèche au tir | Longueur du tir rattrapée |
| --- | --- | --- | --- | --- | --- |
| **Pointeur** | 0,002 rad | 0,0115 rad | 92 % de la distance | 80 % | 62 % |
| **Milieu** | 0,013 rad | 0,0085 rad | 86 % | 86 % | 70 % |
| **Tireur** | 0,022 rad | 0,005 rad | 80 % | 92 % | 78 % |

- Le tremblement se voit : la flèche bouge avec la main. Il joue aussi sur la longueur, du double en proportion. Après 2,5 s, le bras fatigue et tremble davantage.
- **Au tir, l'œil tient la cible** : si une boule est sur la ligne, à moins de 1,40 m de la longueur visée, la longueur s'en rapproche. Cela vaut pour toutes les boules, les siennes comprises. La ligne n'est jamais aidée.
- **Repère d'équilibre**, mesuré avec un doigt simulé (écart type de 3 px sur le côté et 5 px en longueur, plus 2 % d'erreur d'œil), à 8 m. Il reste à confirmer en jouant.

| Rôle | Boule adverse chassée au tir | Écart médian au but en pointant |
| --- | --- | --- |
| **Pointeur** | 33 % | 12 cm |
| **Milieu** | 51 % | 15 cm |
| **Tireur** | 70 % | 17 cm |

### Tirer

- **Rater coûte cher** : une boule trop courte saute par-dessus la cible au lieu de glisser dedans, et un tir raté finit loin du but. Un tir très court peut encore toucher au rebond.
- **Intention d'équilibre** : tirer doit payer pour un joueur précis qui choisit bien sa cible, et perdre pour qui tire sur tout. Cet équilibre n'a été mesuré qu'avec des joueurs simulés. Il reste à confirmer en jouant.

## Boules

| Profil | Masse | Diamètre | Caractère |
| --- | --- | --- | --- |
| **Pointeur** | 730 g | 73 mm | Accroche plus, roule moins loin |
| **Milieu** | 710 g | 74 mm | Référence, vert toujours centré |
| **Tireur** | 690 g | 75 mm | Part plus vite à effort égal, rebondit moins, reste plus près de l'impact au tir |

Les valeurs physiques sont dans `kits` (`lib/physics.mjs`).

## Bruits et aspect des boules

Les bruits du jeu et l'aspect des boules suivent de vrais modèles. Ils ne changent ni les règles ni les trajectoires.

**Références**

- Règlement FIPJP : boule de 70,5 à 80 mm et de 650 à 800 g, avec la marque, le modèle, le poids et un numéro de jeu gravés, et des stries de 1 mm de profondeur au plus. But de 30 ± 1 mm et de 10 à 18 g. Sources : [agrément des boules](https://fipjp.org/images/pdf/2023/reglement_agrement_boulesF.pdf), [boules et buts](https://petanque-lavernose-lacasse.kalisport.com/public/6804/upload/files/bloc-lien/118/reglement-boules-buts-cercles-de-jeu-tenues_1.pdf).
- **Pointeur** et **Milieu** : [Obut Match IT](https://www.obut.com/en/match-it-striation-0.html), inox satiné, demi-tendre. Strié pour le Pointeur, lisse pour le Milieu.
- **Tireur** : [Obut Match+](https://www.obut.com/en/match-plus-striation-0.html), acier au carbone, « Amorti + ». Son noir satiné s'use et laisse voir le métal.

- Les stries et le marquage suivent les photos d'Obut : quatre faces marquées, chacune entourée d'un cercle creusé sur la boule striée.

**Bruits**

Les bruits de boules sont de vrais enregistrements (`public/sons`), pas des sons fabriqués.

| Bruit | Enregistrement |
| --- | --- |
| Boule contre boule, et boules en main | Quatre chocs de la partie [Pétanque, 7 rue Guynemer, Paris](https://archive.org/details/aporee_62256_71654), par thomasmartinnutt |
| Boule qui tombe au sol | Trois chutes de la même partie |
| Boule contre but | Une boule sur un madrier de bois, [Boulogne-sur-Mer](https://archive.org/details/aporee_67001_77525), par Jean-François Cavro. Joué plus aigu, car le but est plus petit : c'est une approximation |

- Les deux prises sont indiquées comme appartenant au domaine public par leur auteur sur Radio Aporee.
- Un choc lent est moins fort et plus sourd qu'un choc rapide. Les sons ont été coupés et mis à niveau, rien n'y a été ajouté.
- **Rouler ne fait pas de bruit** : dans ces prises, on n'entend pas les boules rouler. N'ajoute pas de gravier fabriqué, il sonnait faux.
- Une boule lancée tourne vers l'arrière jusqu'au sol, puis roule. Cet effet est seulement visuel.

## Ordis

- Un ordi suit les mêmes règles et la même physique qu'un joueur, avec une erreur aléatoire de visée et de jauge.
- Il envisage le tir si la meilleure boule est adverse et à **moins de 20 cm** du cochonnet. L'équipe annonce alors « on tire » 86 % du temps si c'est au Tireur de tirer, 54 % si c'est au Milieu, jamais si c'est au Pointeur. Si une personne a choisi pour lui, l'ordi suit ce choix. Sinon il pointe, en portée une fois sur trois.
- Quand des ordis complètent les équipes, ils prennent les [rôles](#rôles) encore libres.

## Sur le même écran et en ligne

- **Sur le même écran** : pas de limite de temps. Chaque place est jouée par une personne ou un ordi, avec au moins une personne.
- **En ligne** : un salon a un code de 6 caractères et un capitaine, qui lance la partie et la revanche. Les places libres peuvent être confiées aux ordis au lancement. Aucun nouveau joueur ne rejoint une partie commencée.
- Chaque tour en ligne dure **60 s** après la fin de l'animation. Ensuite, l'ordi joue le coup.
- **Absence** : un joueur dont le jeu ne répond plus depuis 25 s (onglet fermé, téléphone en veille) est absent. Son tour ne dure plus que 6 s avant que l'ordi joue. Les autres voient qu'il est absent. Il garde sa place et reprend la main dès son retour.
- **Retour** : rouvrir le lien ou retaper le code dans le même navigateur rend la même place, jusqu'à 8 h après. Deux onglets du même navigateur sont le même joueur.
- Un joueur qui quitte la partie avec le bouton libère sa place et est remplacé par un ordi. Si c'est le capitaine, un autre joueur le devient.
- Un coup, une annonce ou une arrivée s'affiche chez les autres dès que le serveur l'a validé.
- Si plus personne n'est présent dans le salon, la partie se fige et reprend au premier retour.
- Tous les joueurs d'un salon voient les mêmes positions et le même score : c'est le serveur qui simule.

## Reconnaître son équipe

- Les Cigales sont en **bleu**, Les Fadas en **orange**. Le score, le bandeau du tour, le bouton de lancer et l'anneau des boules au sol prennent la couleur de l'équipe. Le jaune, le crème et le blanc n'appartiennent à personne.
- L'étiquette « Ton équipe » marque dans le score l'équipe du joueur. En ligne, c'est celle de sa place. Sur le même écran, c'est la seule équipe où joue une personne.
- Quand des personnes jouent dans les deux équipes sur le même écran, l'étiquette disparaît et le bandeau du tour nomme l'équipe qui joue.

## Le joueur et le public

- **Le joueur dans le rond** se voit de dos, en bas de l'écran, à chaque tour, ordis compris. Chaque place a son allure, le maillot a la couleur de l'équipe. Il s'accroupit pour pointer et reste debout pour la portée et le tir. Son bras recule avec le doigt, puis lance.
- Il est dessiné par-dessus le terrain, à une taille fixe : la caméra peut ainsi rester près du cochonnet. Il se place sur la ligne qui va du rond au cochonnet : la flèche part toujours de lui, même avec un cochonnet près d'un bord.
- **Le public** entoure le terrain et suit la boule du regard. Il saute à un beau coup, se prend la tête à un raté et applaudit une boule qui prend le point. Le choix est dans `moodFor` (`lib/calls.mjs`).
- Avec le réglage système « réduire les animations », le public ne saute pas.

## Voir qui a le point

- La caméra est en hauteur, à distance constante du cochonnet, pour distinguer les boules qui l'entourent. Le bouton loupe donne une vue presque à la verticale.
- Les boules qui marqueraient si la mène s'arrêtait là ont un anneau épais, les autres un anneau fin. Le cochonnet se dessine par-dessus les anneaux, à sa vraie taille : 30 mm contre 73 à 75 mm pour les boules. Une flèche blanche aide à le trouver. Un bandeau dit quelle équipe a le point, à quelle distance et pour combien de points.
- L'étiquette « Le point » suit la boule la mieux placée, **même pendant que les boules roulent**. Elle change de boule et de couleur en direct.
- Le jeu montre la situation, il ne conseille jamais de pointer ou de tirer. C'est au joueur de le deviner.

## Où sont les réglages

| Sujet | Code |
| --- | --- |
| Rôles, tours, points, choix des ordis | `lib/game.mjs` |
| Boules, trajectoires, chocs | `lib/physics.mjs` |
| Beaux coups : noms et seuils | `lib/calls.mjs` |
| **Difficulté** : geste, tremblement et flèche par rôle (`tuning.hand`), effet d'un tir raté, tir des ordis | `tuning` dans `lib/physics.mjs`, seul endroit où la régler |
| Bruits | `lib/sound.mjs`, enregistrements dans `public/sons` |
| Aspect des boules | `skin` dans `lib/court.js` |
| Geste de lancer | `lib/gesture.mjs` |
| Joueur et public en 3D | `lib/figures.js` |
| Temps de tour, salons | `lib/service.mjs` |
| Aide affichée dans le jeu | `Instructions` dans `app/Club.jsx` |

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
| 2026-12-23 | Lancer d'un seul geste, à la place des jauges. Joueur visible de dos, public qui réagit, étiquette « Le point » en direct (#35). |
