# Spec de mise en scène

Le Vieux-Port, de jour comme de nuit, et « La finale » se regardent comme une finale filmée pour la télévision (`televised`, dans `lib/maps.mjs`). Ce document dit ce que la référence montre, puis ce que le jeu en fait. Les règles restent dans [GAMEPLAY.md](GAMEPLAY.md).

## La référence

[Finale masculine de l'Odyssée des Nations 2026](https://youtu.be/FzuAZPsFMUk), Montpellier, diffusée par SPORTMAG : Robineau, Chiapello et Cazes battent Bonetto, Lacroix et Feltain, 13 à 9.

**Méthode et limites.** L'analyse porte sur une image toutes les 10 secondes, soit 715 images pour 1 h 59. Elle établit les cadrages, le décor, l'affichage, le score et le rythme. **Le son, les commentaires, les ralentis éventuels et les mouvements de caméra entre deux images n'ont pas été analysés.** Ce qui en dépend est marqué « choix du jeu ». La vidéo sert de référence : aucun son ni aucune image n'en est repris.

### Déroulé

| Mène | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Robineau | 1 | 1 | 1 | 3 | 4 | 4 | 4 | 6 | 9 | 9 | 9 | 11 | **13** |
| Bonetto | 0 | 1 | 3 | 3 | 3 | 5 | 6 | 6 | 6 | 8 | 9 | 9 | **9** |

- 13 mènes en 1 h 51, soit environ 8 min 30 par mène. Le jeu va beaucoup plus vite, exprès.
- Chaque mène rapporte 1 à 3 points. Aucune mène nulle.
- Triplette, 6 boules par équipe, comme dans le jeu.

### Ce que montre l'image

| Sujet | Observation | Exemples |
| --- | --- | --- |
| Plan principal | Caméra haute et fixe, de trois quarts : les boules et les joueurs qui attendent au premier plan, le lanceur au fond | 0:04:10, 0:22:30, 1:24:10 |
| Lanceur | Plan en pied puis plan serré, presque au ras du sol, pendant qu'il se prépare dans le rond | 0:13:00 puis 0:13:10, 1:31:10 puis 1:31:20 |
| Boules | Gros plan sur le jeu quand il se resserre ou que l'arbitre mesure | 0:27:30, 0:54:20, 1:20:00 |
| Joueur qui marche | Suivi de profil devant la tribune | 0:29:00, 1:04:40 |
| Plan large | Toute l'arène depuis la tribune, rare | 0:00:20, 1:32:10, 1:35:30 |
| Répartition | Le terrain vu de haut occupe environ 6 images sur 10, les plans bas et serrés 3 sur 10 (tri automatique, approximatif) | |
| Lumière | Nuit, terrain très éclairé, public dans la pénombre | toute la vidéo |
| Terrain | Gravier clair, bordure bleue à logos blancs, rond jaune | 0:12:20 |
| Autour | Tribune pleine sur un long côté, barrières bâchées aux deux bouts, tentes blanches, palmiers, fanions, tables bleue, blanche et rouge avec le trophée, panneau de score à chiffres | 0:13:00, 0:13:30 |
| Score | En haut à gauche, deux lignes : nom, boules restantes en points, score. Dessous : « FINALE » et la mène | toute la vidéo |
| Entre les mènes | Bandeau en bas : les joueurs des deux équipes, le score, le numéro de la mène | 0:24:20, 1:12:10, 1:54:20 |
| Pointeur | Accroupi dans le rond, boule tenue paume vers le haut, l'autre main dans le dos | 0:28:20 |
| Tireur | Debout, buste penché | 0:29:30, 1:49:50 |
| Attente | Près des boules, sur les côtés, bras croisés ou mains sur les hanches. Les équipes se concertent beaucoup | 0:19:50, 1:25:00 |

## Les maps

- « Le Vieux-Port » est la map par défaut. « Le Vieux-Port, la nuit », « Parc du Candou », « Le terrain vague » et « La finale » se choisissent avant la partie, sur le même écran comme en ligne. En ligne, celui qui crée le salon choisit pour tous.
- Les règles, la visée et la jauge sont identiques partout. Chaque map a son propre [sol](GAMEPLAY.md#sol), et il se voit : terre usée, taches et gravette au Vieux-Port, de jour comme de nuit, sable fin sous les taches de soleil au parc du Candou, terre battue, plaques craquelées et terre retournée au terrain vague, sable clair, lissé et presque nu à la finale.
- La liste est dans `lib/maps.mjs`. Le décor du Vieux-Port est dans `lib/port.js`, celui du parc du Candou dans `lib/candou.js`, celui du terrain vague dans `lib/vague.js`, celui de la finale dans `lib/arena.js`. Une partie sans map enregistrée se joue au Vieux-Port.

## Décor

Cette partie décrit « La finale », sauf quand un autre terrain est nommé.

- La finale : la partie est **la finale du Vieux-Port**, de nuit. Le port reste au fond, éteint.
- Le terrain est la seule zone très claire : les boules, les anneaux et la visée doivent s'y lire aussi bien que de jour.
- Tribune de 5 rangs à droite, de 3 rangs à gauche, et de 5 rangs au fond : c'est celle qu'un téléphone montre pendant qu'on joue. Les places sont dans `seats` (`lib/arena.js`).
- Le panneau à chiffres, visible des deux côtés, affiche le **vrai score**, aux couleurs des équipes, une fois les boules arrêtées.
- Une serviette vert foncé OBTUS est posée sur la bordure de gauche de chaque terrain (`towel`, `lib/gear.js`).
- **Marques parodiques**, à la façon de GTA (décision de Julian, 23 décembre 2026) : on reprend une marque en changeant un détail pour qu'elle reste reconnaissable. Aujourd'hui : OBTUS, PASTAG TV, DÉCATHLONG, COCHONNOU, ORANGINETTE et RICARREAU. Le logo OBTUS est dessiné dans `lib/obtus.mjs`, le même que sur les boules, les autres dans `lib/brands.mjs` d'après des images envoyées par Julian le 24 décembre 2026. Ne reprends jamais un vrai nom ni un vrai logo sur les bâches.
  - **DÉCATHLONG** : le symbole avec une boule qui roule sur la pente, un accent et un G en plus.
  - **COCHONNOU** : le saucisson jaune, dont la ficelle finit sur un cochonnet. Le logo rond dit « Le bon point, depuis 13-0 ».
  - **ORANGINETTE** : les lettres blanches cernées de bleu, une boule orange dans le O, et la bouteille imprimée en trois couleurs décalées, avec les stries d'une boule.
  - **PASTAG TV** : l'écriture crème et jaune du logo de Pastaga Club, avec son ombre bleue.
  - **RICARREAU** : un soleil strié comme une boule, au-dessus de la plaque bleue.
- En finale, les cinq marques tournent sur la bordure du terrain. **Elle reste sobre** (Julian, 24 décembre 2026 : « Attention à pas trop faire sapin de Noël ») : fond bleu uni, un logo tous les 1,72 m, un vide plus large que chaque logo, ni étoiles, ni slogan, ni panneau de couleur. Les logos complets sont sur les trois bâches blanches derrière le lanceur, que montre la caméra principale quand l'adversaire joue. Au fond restent MASSILIA, OBTUS et VIEUX-PORT.

### Le Vieux-Port

Un terrain de terre posé sur le quai pour la grande finale d'un concours, d'après des photos envoyées par Julian. Elles n'ont servi que de modèle et ne sont pas dans le dépôt : leurs droits sont inconnus.

- **La grande finale est ici** (Julian, 24 décembre 2026) : tribunes pleines, caméra de télé, projecteurs, oriflammes et panneaux de score. Tribune de 6 rangs à gauche, de 3 rangs à droite et de 5 rangs au fond à gauche. Rien de haut dans l'axe : le bassin et la colline restent visibles.
- **Ce qui fait reconnaître le lieu** : le bassin et ses mâts, les longues façades claires du quai, la navette, la colline et la Bonne Mère.
- **Deux moments** (Julian, 24 décembre 2026 : « prévoir la night session aussi ») : la fin d'après-midi, soleil bas à droite derrière le joueur, et la nuit, sous les projecteurs, façades et basilique éclairées, dernier bleu dans le ciel. C'est le même décor : seules les images de lumière changent (`port` et `nuit`, dans `lib/port.js`).
- **Les marques sont inventées** : SAVON LA GLISSADE, LE GRAND CAGNARD, NAVETTES PEUT-ÊTRE, SARDINE TRANSPORTS, ANIS MÉDISANT et le BAR DES MAUVAIS PERDANTS. Les marques parodiques de La finale n'y sont pas, sauf la serviette.
- **La bordure reste blanche et nue**, pour ne pas distraire des boules.
- Tout est modélisé dans Blender, comme [le parc du Candou](#le-parc-du-candou). Les scripts sont dans `art/port`, avec leur mode d'emploi, les fichiers du jeu dans `public/port`. Quand ils changent, il faut changer le numéro de `files` dans `lib/port.js`.
- Le terrain a sa propre image, à 5 mm par point, sous un grain de gravette de 4 mm au plus. Rien de plus gros n'y est peint : les vrais cailloux sont dessinés par le jeu.
- L'ombre des pins sur le terrain bouge comme sous une brise légère : les branches de 6 cm au plus, les aiguilles de 1 cm. Elle est immobile avec la loupe et si l'appareil demande de réduire les animations.
- Ce qui est loin est une image prise du milieu du terrain, posée à la distance réelle des façades de gauche, pour que rien ne glisse quand la caméra bouge.

### Le parc du Candou

Le parc de Carmaux un jour de grand concours, l'après-midi, d'après des photos envoyées par Julian. Elles n'ont servi que de modèle et ne sont pas dans le dépôt : leurs droits sont inconnus.

- **Les platanes géants sont la signature du lieu.** Pelouse, massifs de fleurs et public debout sur les côtés, barrières et banderoles aux deux bouts, une seule petite tribune.
- **Deux côtés** : le mur d'arcades avec ses marches et l'immeuble blanc et orange d'un côté, le pavillon courbe à colonnes de l'autre. Le décor se retourne à chaque mène (`turns`, `lib/candou.js`). La mène s'ouvre sur un plan large (`parkView`, `lib/cameras.mjs`), pour le voir.
- **Les marques sont inventées et locales** : COUP D'GRISOU, VERRES KASSÉ, CHAUFFAGE LE MINEUR, GARAGE DU TERRIL et BOULANGERIE LA GALERIE. Le concours s'appelle « Les Maîtres du Bouchon ». Les marques parodiques des autres maps n'y sont pas, sauf la serviette.
- **Tout est modélisé dans Blender, et la lumière est calculée une fois pour toutes** : ombres, reflets de la pelouse sous les arbres, soleil entre les feuilles. Elle est peinte sur les images. Le téléphone ne fait que les afficher, sans aucune lumière à calculer sur le décor.
- Les scripts sont dans `art/candou`, avec leur mode d'emploi. Les fichiers du jeu sont dans `public/candou`. Le téléphone les garde un an : quand ils changent, il faut changer le numéro de `files` dans `lib/candou.js`. Le chargement et l'affichage sont dans `lib/scenery.js`, partagés avec le Vieux-Port.
- Un téléphone reçoit des images plus petites qu'un ordinateur (2 048 points de côté au lieu de 3 072) et un tiers de bouquets de feuilles en moins : 4,6 Mo à télécharger une fois, contre 5,6 Mo.
- Le feuillage bouge un peu avec le vent, sauf si l'appareil demande de réduire les animations. Il disparaît dans la vue du dessus, pour ne pas cacher le jeu.
- Les fichiers se chargent dès que le terrain est choisi. S'ils arrivent après le début de la partie, le plan large les attend, 5 s au plus (`timing.patience`).

### Le terrain vague

Un terrain derrière un lotissement, à la fin d'un après-midi d'été. Le lieu est inventé, aucune photo n'a servi.

- **Deux côtés**, qui se retournent à chaque mène comme au parc du Candou. D'un côté, le lotissement : pavillons tous pareils, un dernier jamais fini, la camionnette d'un maçon et le panneau du promoteur. De l'autre, le chantier arrêté : pelleteuse, bétonnière, parpaings, caravane, clôture, avec un château d'eau et des peupliers au loin.
- **Pas de tribune, pas de concours** : cinq habitués (`people`, `lib/vague.js`), un canapé, des chaises de jardin, une glacière et un touret pour table. La bordure est faite de traverses et de planches dépareillées, les lignes de ficelle blanche.
- **Les marques sont inventées** : PROMO-LOT (« Bientôt 40 pavillons, livraison été 2009 ») et GARAGE ÇATOUSSE (« On répare, on sait pas quoi »). Deux panneaux seulement, exprès. S'y ajoutent « Chantier interdit au public, sauf boulistes » et la planche peinte des habitués.
- **Le sol se lit à la couleur** : clair et craquelé, il est dur ; brun et retourné, il est mou. Ces zones changent à chaque partie, donc le terrain a trois images : ordinaire, tout dur et tout mou. Le jeu les mélange selon les [zones tirées](GAMEPLAY.md#zones-du-terrain-vague) (`patched`, `lib/scenery.js`). L'herbe du terrain est posée au même moment.
- Les herbes hautes sont des images droites qui se tournent vers la caméra et bougent un peu avec le vent (`meadow`, `lib/scenery.js`). Elles disparaissent dans la vue du dessus.
- Les scripts sont dans `art/vague`, avec leur mode d'emploi, les fichiers du jeu dans `public/vague`. Quand ils changent, il faut changer le numéro de `files` dans `lib/vague.js`.
- Le grain du sol vient du Vieux-Port, le public est celui du parc du Candou.

## Public

![Les habitués et le reste du public en tribune, rendu de contrôle avec éclairage simplifié](tontons.jpg)

### Les personnes du parc du Candou et du terrain vague

Ces deux terrains ont un public fabriqué dans Blender, comme leur décor. Les autres terrains gardent les silhouettes décrites plus bas, en attendant de passer au même système ([#251](https://github.com/devo-gangz/pastaga-club/issues/251)).

- **Une base homme et une base femme**, de [MakeHuman](https://static.makehumancommunity.org/about/license.html) (CC0, usage commercial permis). Une personne est une recette de quelques lignes dans `art/public/gens.py` : âge, corpulence, taille, visage, peau, cheveux, barbe, chapeau, lunettes, tenue, couleurs, objet et attitude. Mode d'emploi : `art/public/README.md`.
- **Ce sont des personnes inventées.** Ne reproduis jamais un visage pris sur une photo.
- Vingt personnes de 7 à 80 ans. Les vêtements sont coupés sur le corps, puis tombent par simulation de tissu. Chaque visage a ses propres traits, et ses deux moitiés diffèrent un peu.
- **Le détail vient d'un modèle complet**, peint sur un modèle léger : une image pour les couleurs, une autre (`relief.webp`) pour l'orientation des plis, des coutures et de la peau, que la lumière suit.
- `people` (`lib/candou.js`) dit qui se tient où. En tribune et derrière les barrières du pavillon, les mêmes reviennent dans une autre attitude et d'autres couleurs (`dye`).
- La lumière (`air`) reprend le soleil du décor : les taches de soleil passent sur les gens comme sur le sol, un liseré clair suit leur contour à contre-jour, et la peau laisse passer un peu de rouge au bord de l'ombre.
- **Leur ombre est la vraie**, dessinée une fois par image depuis le soleil (`shades`, `lib/gens.js`). Elle n'assombrit que les taches de soleil, nette aux pieds et floue à la tête. Derrière les barrières, il n'y en a pas : elle ne se verrait pas.
- Trois niveaux de détail selon la distance : environ 7 000 triangles à moins de 9,50 m, 2 100 jusqu'à 16 m, 650 au-delà. L'image des couleurs est plus petite sur téléphone.
- Ils respirent, bougent un peu et suivent la boule du regard, avec les mêmes réactions que les silhouettes ci-dessous (`gesture`) : applaudir, lever les bras, porter la main à la tempe, boire, lever son verre. Une main prise par une boule, un téléphone ou une canne ne fait rien d'autre.
- Des rayons de soleil et une brume légère (`dust`, `lib/candou.js`) passent sous les feuilles, loin du joueur. Ils ne s'affichent pas dans la vue du dessus.
- Quand les fichiers de `public/gens` changent, change `version` dans `lib/gens.js`.

### Silhouettes et gestes

Le Vieux-Port et la finale utilisent les mêmes personnages. Au Vieux-Port, environ 230 personnes remplissent les tribunes, et quelques-unes se tiennent au fond et près des parasols. Dans les tribunes, les tontons en sabots et en marinière se mêlent au reste du public. La distribution reste stable quand la caméra change ou qu’un joueur se reconnecte.

- Les tailles, les carrures et les tenues varient. Deux voisins proches ont des visages différents. La majorité des spectateurs gardent les mains libres. Certains tiennent une bière, une bouteille d’eau ou un sandwich.
- Au repos, ils respirent, se penchent, discutent, boivent ou mangent. Pendant le lancer, les regards suivent la boule et les bustes se penchent vers la piste. Un carreau déclenche des applaudissements, des bras levés et des verres levés. Un point suscite une réaction plus discrète. Un raté fait baisser la tête ou porter la main à la tempe.
- Le temps écoulé détermine les gestes. Chaque spectateur a son propre délai de réaction. En mode de réduction des animations, une pose fixe remplace chaque mouvement. Le zoom suspend les mouvements de repos. Les réactions sonores restent propres aux grandes finales.

### Rendu

- `lib/port.js` et `lib/arena.js` indiquent les places en mètres, leur orientation en radians, la hauteur du banc et le rang. `lib/supporters.js` distribue les personnages et calcule les gestes. La vue de secours sans WebGL reprend les portraits et les gestes des premiers rangs sur le terrain simplifié.
- `lib/wardrobe.js` définit les volumes du corps, des vêtements et des accessoires. `lib/crowd.js` articule les bras et regroupe les pièces identiques pour les dessiner ensemble. Il ignore les personnages hors champ et simplifie les doigts, semelles et plis des rangs éloignés.
- `public/visages.webp` contient seize portraits vus sous cinq angles. Ils proviennent des deux planches du jeu (`public/finale/assis.webp` et `public/finale/ovation.webp`) rendues à partir de modèles [MakeHuman](https://static.makehumancommunity.org/oldsite/faq/what_changed_regarding_the_license_in_2020.html) sous licence CC0. Les visages sont orientés en fonction de la caméra et du regard. Ne pas ajouter de modèle sans vérifier sa licence.

## Caméras

Un changement de caméra est une **coupe franche**, comme à la télé. Quand on joue, rien ne glisse d'un bout à l'autre du terrain.

| Moment | Plan |
| --- | --- |
| Début de mène | Plan large du lieu, 1,5 s. Viser ou appuyer le termine tout de suite |
| Juste après | [Rond de lancer](GAMEPLAY.md#rond-de-lancer) à nos pieds, 1,3 s. Même règle pour le terminer |
| Lancer du cochonnet | Vue reculée, à 4,6 m du sol, le rond en bas et le terrain jusqu'à 12 m. Le décor situé au-delà des tribunes, derrière le lanceur, est effacé, sauf le sol. Les tribunes et leur public restent entiers |
| On joue | À 2,3 m du sol derrière le rond, du rond au cochonnet, avec la loupe sur les boules. Le décor occupe le haut de l'écran, environ un tiers sur téléphone droit ([cadrage](GAMEPLAY.md#voir-qui-a-le-point)). C'est la seule vue où l'on vise |
| Un autre joue | [Vue du dessus](GAMEPLAY.md#quand-un-autre-joue), sur toutes les maps, pendant son lancer aussi. Choix de Julian (24 décembre 2026), à la place du contrechamp |
| Notre boule pointée | Vue du rond, puis gros plan sur le cochonnet : quand la boule arrive à 2,20 m de lui en « Pointer », juste avant qu'elle touche le sol en portée. Une boule restée plus loin garde la vue du rond |
| Notre tir | Vue du rond, puis plan bas de côté 0,4 s avant l'impact, qui se relève pour suivre la boule chassée |
| Fin de mène | Vue plongeante sur les boules, au-dessus du bandeau |

- **Le décor doit se voir pendant la partie, pas seulement au plan large** (Julian, 24 décembre 2026). Les vues qui suivent un lancer visent donc plus haut que les boules, avec un angle de 58° : gros plan à 1,80 m du sol (1,60 m sur ordinateur) sur les terrains filmés façon télé (`televised`, `lib/maps.mjs`), caméra à 1,45 m et 2,85 m derrière le cochonnet au Candou (`followView`). Les boules restent dans la moitié basse, au-dessus du message.
- Sur le même écran, la vue du dessus ne sert que pour les ordis : entre personnes, la vue reste celle du rond.
- La vue du dessus est la seule qui glisse : elle s'ouvre et se resserre avec la boule. Y entrer ou en sortir est une coupe franche.
- Quand un autre ouvre la mène, le plan large laisse place à la vue du dessus, sans le plan du rond.
- Le cochonnet reste à l'image dans tous ces plans, sur ordinateur et sur téléphone. `tests/cameras.test.mjs` le vérifie : complète-le si tu ajoutes un plan.
- **Carreau (choix du jeu)** : l'image passe à 35 % de sa vitesse de 0,12 s avant l'impact à 0,36 s après. Le tour suivant attend, en ligne aussi.
- Si l'appareil demande de réduire les animations, le gros plan n'avance pas vers les boules.

## Affichage

- **Score** en haut à gauche : une ligne par équipe avec sa couleur, ses boules restantes et ses points, puis la mène. L'étiquette « Ton équipe » dépasse à droite de la bonne ligne. En tête-à-tête, les prénoms remplacent les équipes et l'étiquette disparaît. Sur téléphone, le même tableau sert sur tous les terrains et contient aussi le tour, le temps et le « +n » provisoire ([détails](GAMEPLAY.md#reconnaître-son-équipe)). Aucun texte sous 12 px.
- **Bandeau de fin de mène** en bas : équipes, joueurs, points marqués, score, numéro de la mène et bouton « Mène suivante ». Les boules restent visibles au-dessus.
- La fin de la partie garde son panneau, au centre.

## Son

Le [commentateur](GAMEPLAY.md#commentateur) utilise des prises courtes du jeu. Les transcriptions de compétitions ont guidé le choix des interventions. L'ambiance suit les demandes de Julian (#25) : de vrais enregistrements, homogènes, et un carreau satisfaisant.

Le commentateur et les boules passent avant tout (Julian, 24 décembre 2026). Le fond reste derrière, sans jamais se taire tout à fait : le premier essai, avec 9 à 24 s de silence, était trop vide.

| Moment | Son |
| --- | --- |
| Tout le temps | Un fond très léger : un public au loin, sans voix qui se détache, et l'air du soir. Deux prises de 47 et 61 s qui tournent ensemble et ne se retrouvent pas avant 47 minutes. Au Vieux-Port, de jour, des cigales de 36 s remplacent l'air du soir. À 0,22 du volume des prises |
| Entre deux mènes, jusqu'au lancer du but, et à la fin de la partie | L'ambiance complète : huit passages de partie de pétanque de 17 ou 18 s, à 0,42, fondus l'un dans l'autre et tous entendus avant qu'un seul revienne. Le fond léger monte à 0,26 |
| Une boule vient de s'arrêter | Les mêmes passages, à 0,2, s'effacent après 5 s |
| Un joueur dose ou lance | Seul le fond léger reste, à 0,15 : le règlement demande le silence pendant un lancer |
| Une boule touche le sol ou une autre boule | Le fond descend à 30 % pendant 0,6 s |
| Le commentateur parle | Le fond et le public descendent à 35 % |
| Boule qui prend le point | Rien tant que l'enjeu est sous 0,2, puis des applaudissements de plus en plus forts |
| Beau coup (carreau, palet, biberon, bec…) | Quelques mains à 0-0. Au-dessus de 0,4 d'enjeu les bravos s'ajoutent, au-dessus de 0,75 ils durent |
| Coup manqué (trou, nari, boule nulle…) | Silence, seuls les gestes répondent |
| Carreau | Un claquement à part, au moment du ralenti ([détail](GAMEPLAY.md#bruits-et-aspect-des-boules)) |
| Fin de mène | Applaudissements selon l'enjeu |
| Victoire | Ovation |

**L'enjeu** va de 0 à 1 (`stakes`, dans `lib/stakes.mjs`). Il suit le score de l'équipe en tête, et compte environ deux fois plus quand les deux équipes sont à égalité : 0 à 0-0, 0,5 à 6-6 en 13, 0,45 à 12-3, 1 à 12-12. Le tir de précision et le défi du jour restent à 0,3. Les gestes le suivent aussi : à 0-0 environ une personne sur huit réagit, tout le public à partir de 0,88.

Dans le menu, **Couper le public et l'ambiance** les coupe pour la partie en cours, sans toucher aux boules ni au commentateur. Une fin de mène et une victoire prennent alors les petits airs du parc du Candou.

La réaction à chaque coup est dans `moodFor` (`lib/calls.mjs`).

La foule vient du Sud, parce que Julian veut une ambiance marseillaise (23 décembre 2026 ; la première foule parlait anglais). Sauf la partie de pétanque, ce sont de vraies prises de la collection Radio Aporee, indiquées comme appartenant au domaine public. Le lieu de chaque prise est vérifié, les paroles n'ont pas été transcrites.

| Son | Prises |
| --- | --- |
| Fond léger (`public-loin`) | Plusieurs moments superposés, filtrés pour sonner loin : [pétanque à Leucate](https://archive.org/details/aporee_72925_85142), et à Marseille, par JF Cavro, [volley au Club des Catalans](https://archive.org/details/aporee_73195_85476) et [marché de producteurs](https://archive.org/details/aporee_72998_85221) |
| Fond léger (`soir`) | [Cigales du soir à La Panouse](https://archive.org/details/aporee_73001_85226), à Marseille, par JF Cavro |
| Passage (`fond-1` à `fond-4`) | Une partie de pétanque en France avec les joueurs qui discutent, par Félix Blume, fournie par Julian le 23 décembre 2026. Elle vient de [ZapSplat](https://www.zapsplat.com/license-agreement), compte gratuit : le crédit en bas des règles du jeu est obligatoire, et le fichier ne doit pas être redistribué seul |
| Passage (`fond-5`, `fond-6`) | [La partie de boules, fin de journée](https://archive.org/details/aporee_62550_71976), au Puech dans les Cévennes, par JF Cavro |
| Passage (`fond-7`, `fond-8`) | [Partie de pétanque à Leucate](https://archive.org/details/aporee_72925_85142) |
| Applaudissements (`clap-1` à `clap-3`), bravos (`bravo-1`, `bravo-2`) | [Fin de spectacle à Sauve](https://archive.org/details/aporee_69882_81370), dans le Gard |

Elles ont été coupées, mises à niveau et débarrassées des graves. Toute nouvelle prise doit venir du Sud, avec une licence vérifiée, et Julian l'écoute avant sa mise en ligne.

## À faire

- Lanceur visible dans le rond, plan serré sur lui, arbitre et concertation des équipes : quand les joueurs seront dans le décor.
- Écouter la référence et corriger la section [Son](#son).
