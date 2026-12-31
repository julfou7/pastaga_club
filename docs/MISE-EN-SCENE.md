# Spec de mise en scène

Le Vieux-Port, de jour comme de nuit, se regarde comme une finale filmée pour la télévision (`televised`, dans `lib/maps.mjs`). Ce document dit ce que la référence montre, puis ce que le jeu en fait. Les règles restent dans [GAMEPLAY.md](GAMEPLAY.md).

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

- « Au hasard » est présélectionné à chaque nouvelle partie. « Le Vieux-Port », « Parc du Candou », « Le terrain vague », « La Ciotat » et « Pastaga Masters » se choisissent avant la partie, hors ligne comme en ligne. Le Vieux-Port a deux moments, jour et nuit, choisis sous les terrains : dans le code, la nuit reste une map à part, `nuit`, rattachée à `port` par `day` (`lib/maps.mjs`). Le bouton « Nuit » est grisé sur les autres terrains, et le choix disparaît au Pastaga Masters, qui est en salle (`indoor`). En ligne, celui qui crée le salon choisit pour tous.
- Les règles, la visée et la jauge sont identiques partout. Chaque map a son propre [sol](GAMEPLAY.md#sol), et il se voit : terre usée, taches et gravette au Vieux-Port, de jour comme de nuit, sable fin sous les taches de soleil au parc du Candou, terre sèche en mottes, plaques craquelées et terre retournée au terrain vague, terre ocre tassée à La Ciotat, gravillon gris concassé au Pastaga Masters. Hors du parc du Candou, le grain de chaque terrain vient d'une photo de Poly Haven, licence CC0 (`art/port/gravel.py`).
- La liste est dans `lib/maps.mjs`. Le décor du Vieux-Port est dans `lib/port.js`, celui du parc du Candou dans `lib/candou.js`, celui du terrain vague dans `lib/vague.js`, celui de La Ciotat dans `lib/ciotat.js`, celui du Pastaga Masters dans `lib/masters.js`. La Ciotat garde dans le code la clé `finale`, son ancien nom : les parties et les choix déjà enregistrés continuent. Une partie sans map enregistrée se joue au Vieux-Port.

## Décor

- Le terrain est la zone la plus claire : les boules, les anneaux et la visée doivent s'y lire aussi bien de nuit que de jour. Sa bordure reste sobre (Julian, 24 décembre 2026 : « Attention à pas trop faire sapin de Noël »).
- Le panneau à chiffres, visible des deux côtés, affiche le **vrai score**, aux couleurs des équipes, une fois les boules arrêtées.
- Une serviette vert foncé OBTUS est posée sur la bordure de gauche de chaque terrain (`towel`, `lib/gear.js`). Le logo est dans `lib/obtus.mjs`, le même que sur les boules. Toutes les marques du jeu sont dans [MARQUES.md](MARQUES.md).
- **Dans les décors, presque toutes les marques sont inventées**, drôles et locales, et loin des vraies. Vérifie sur le web qu'aucune entreprise ne porte déjà le nom.
- **Quelques parodies de vraies marques s'y ajoutent**, dessinées dans `lib/brands.mjs` et posées par `sponsor` (`lib/scenery.js`) sur un panneau déjà peint. Julian, 27 décembre 2026 : « Pas partout, intelligemment ». Une seule par bout de terrain, là où la marque serait vraiment, jamais sur la bordure, et avec la lumière du lieu (`tint`) :
  - Vieux-Port, de jour et de nuit : RICARREAU côté port, DÉCATHLONG côté mairie ;
  - La Ciotat : ORANGINETTE, sur le mur du fond ;
  - parc du Candou : COCHONNOU, sur la barrière du milieu, devant le pavillon. Autour, quatre clins d'œil au coin demandés par Julian, au moins deux par bout : `barriers`, dans `lib/candou.js`, dit quel panneau est où. Les trois barrières du milieu sont celles qu'on voit sur téléphone ;
  - Pastaga Masters : PASTAG TV, qui diffuse le tournoi, sur les panneaux LED ;
  - terrain vague : aucune, personne ne paierait pour y être.

### Les sacoches des joueurs

Sur tous les terrains, une par personne, au sol entre la ligne et la bordure, à partir de 9,3 m du rond, tournées de 17° vers le jeu, avec une ombre douce. Modèles et règles : [SACOCHES-3D.md](SACOCHES-3D.md).

### Le vent

- Le jeu reste léger : l'effet doit se remarquer sans attirer l'œil. Une première version, plus dense et avec des rafales deux fois plus fréquentes, a été jugée trop visible (Julian, 25 décembre 2026). Une exception : la gerbe d'un tir raté, qui doit faire plaisir à voir. Il s'entend avec le sol de chaque terrain. Quand et combien : [GAMEPLAY.md](GAMEPLAY.md#vent-et-poussière).
- `lib/dust.js` dessine la poussière, les feuilles et la paille. Tout bouge dans les shaders, et rien n'est dessiné entre deux rafales.
- `blow` (`lib/scenery.js`) donne la force de la rafale au feuillage, à l'ombre des arbres et aux herbes. Un nouveau terrain doit avoir son air dans `airs` (`lib/wind.mjs`).

### Le Vieux-Port

Un terrain de terre posé sur le quai pour la grande finale d'un concours, d'après des photos envoyées par Julian. Elles n'ont servi que de modèle et ne sont pas dans le dépôt : leurs droits sont inconnus.

- **La grande finale est ici** (Julian, 24 décembre 2026) : tribunes pleines, caméra de télé, projecteurs, oriflammes et panneaux de score. Tribune de 6 rangs à gauche, de 3 rangs à droite, de 5 rangs au fond à gauche et de 4 rangs derrière le premier rond. Rien de haut dans l'axe, côté bassin : l'eau et la colline restent visibles.
- **Deux côtés**, et le décor se retourne à chaque mène, comme sur les autres terrains (Julian, 24 décembre 2026) : le bassin et la Bonne Mère, puis la ville. De ce côté, l'Hôtel de Ville au milieu, les longs immeubles de pierre à loggias du quai, l'ancien hôpital, un clocher et les maisons du Panier. Le terrain est supposé sur le quai devant l'Hôtel de Ville. C'est déduit des photos de Julian et de descriptions, pas vérifié sur place.
- **De jour, la ville a son propre soleil** : le vrai est derrière elle, ses façades seraient à l'ombre. Son image est calculée avec un soleil qui les frôle (`morning`, dans `art/port/cityhall.py`). Le quai et le terrain gardent le vrai.
- **Ce qui fait reconnaître le lieu** : le bassin et ses mâts, les longues façades claires du quai, la navette, la colline et la Bonne Mère.
- **Les bateaux et les quais ont le détail d'un vrai port** (Julian, 28 décembre 2026 : « le détail mérite mieux ») : voiliers avec haubans, capote et voile ferlée, pointus à gréement latin, vedettes, bateaux de pêche, chacun avec pare-battages et amarres (`art/port/boats.py`). La navette à quai s'appelle LE PEUT-ÊTRE : cabine vitrée, bancs sur le toit, timonerie, passerelle. Sur les quais (`art/port/quays.py`) : murs en pierre de taille, échelles, lampadaires, marché aux poissons à gauche, terrasses, passants, voitures garées, pontons.
- **Deux moments** (Julian, 24 décembre 2026 : « prévoir la night session aussi ») : la fin d'après-midi, soleil bas à droite derrière le joueur, et la nuit, une soirée de finale. C'est le même décor : seules les images de lumière changent (`port` et `nuit`, dans `lib/port.js`).
- **La nuit, la piste est l'endroit le plus clair** (Julian, 27 décembre 2026, sur image) : façades presque éteintes, une fenêtre sur trois allumée, basilique éclairée, ampoules le long des mâts, bâches éclairées. Le milieu de la piste est un peu plus clair que ses bords, comme sur une scène (`art/port/web.py`).
- **Guirlandes et lampions** (`lib/lanterns.js`) tendus au-dessus des deux bouts, à plus de 4 m du sol. Ils disparaissent quand la caméra regarde vers le bas : vue du dessus et loupe restent dégagées. Tout tient en deux dessins par vue, et rien ne bouge.
- **Pas de panneau lumineux ici** : Julian a refusé celui du Masters, « qui fait pas raccord ». Tout ce qui brille doit avoir sa place sur un port.
- **Les marques sont inventées** : SAVON LA GLISSADE, LE GRAND CAGNARD, NAVETTES PEUT-ÊTRE, SARDINE TRANSPORTS, ANIS MÉDISANT et le BAR DES MAUVAIS PERDANTS. RICARREAU couvre NAVETTES PEUT-ÊTRE, et DÉCATHLONG couvre la bâche ANIS MÉDISANT, qui reste sur ses drapeaux.
- **La bordure reste blanche et nue**, pour ne pas distraire des boules.
- **C'est le seul terrain avec l'[image télé](GAMEPLAY.md#image-télé)**, sur les appareils puissants. Un terrain y a droit s'il est marqué `high` dans son fichier de décor.
- **Le gravier de la piste vient d'une photo** : « Gravelly Sand », de [Poly Haven](https://polyhaven.com/a/gravelly_sand), licence CC0. Elle couvre 1,70 m et se répète. Sur les appareils puissants, deux endroits de la photo sont mélangés pour que la répétition ne se voie pas. La lumière, les ombres et les grandes taches viennent toujours de l'image du terrain. Brindilles et gros cailloux sont effacés de la photo : seuls les cailloux dessinés par le jeu dévient une boule (`art/port/gravel.py`).
- Tout le reste est modélisé dans Blender, comme [le parc du Candou](#le-parc-du-candou). Les scripts sont dans `art/port`, avec leur mode d'emploi, les fichiers du jeu dans `public/port`. Quand ils changent, il faut changer le numéro de `files` dans `lib/port.js`.
- Le terrain a sa propre image, à 5 mm par point, sous un grain de gravette de 4 mm au plus. Rien de plus gros n'y est peint : les vrais cailloux sont dessinés par le jeu.
- L'ombre des pins sur le terrain bouge comme sous une brise légère : les branches de 6 cm au plus, les aiguilles de 1 cm. Elle est immobile avec la loupe et si l'appareil demande de réduire les animations.
- Ce qui est loin est une image prise du milieu du terrain, posée à la distance réelle des façades de gauche, pour que rien ne glisse quand la caméra bouge. Elle est en quatre morceaux, aussi fins les uns que les autres, 41 points par degré sur ordinateur : le bassin, le large à droite, la ville, les maisons à gauche. Une cinquième image, plus grossière, ne sert qu'au haut du ciel.

### Le parc du Candou

Le parc de Carmaux un jour de grand concours, l'après-midi, d'après des photos envoyées par Julian. Elles n'ont servi que de modèle et ne sont pas dans le dépôt : leurs droits sont inconnus.

- **Les platanes géants sont la signature du lieu.** Pelouse, massifs de fleurs et public debout sur les côtés, barrières et banderoles aux deux bouts, une seule petite tribune.
- **Son image dans les menus** (`public/terrain-candou.webp`, 1 024 × 576) montre le côté arcades, où sont trois des sponsors du coin et aucune marque d'alcool : elle sert aussi dans le mode enfant. À refaire quand un panneau change.
- **Deux côtés** : le mur d'arcades avec ses marches et l'immeuble blanc et orange d'un côté, le pavillon courbe à colonnes de l'autre. Le décor se retourne à chaque mène (`turns`, `lib/candou.js`). La partie s'ouvre sur un plan large (`parkView`, `lib/cameras.mjs`).
- **Les marques sont inventées et locales** : COUP D'GRISOU, VERRES KASSÉ, CHAUFFAGE LE MINEUR et BOULANGERIE LA GALERIE. COCHONNOU couvre GARAGE DU TERRIL. Le concours s'appelle « Les Maîtres du Bouchon ».
- **Tout est modélisé dans Blender, et la lumière est calculée une fois pour toutes** : ombres, reflets de la pelouse sous les arbres, soleil entre les feuilles. Elle est peinte sur les images. Le téléphone ne fait que les afficher, sans aucune lumière à calculer sur le décor.
- Les scripts sont dans `art/candou`, avec leur mode d'emploi. Les fichiers du jeu sont dans `public/candou`. Le téléphone les garde un an : quand ils changent, il faut changer le numéro de `files` dans `lib/candou.js`. Le chargement et l'affichage sont dans `lib/scenery.js`, partagés avec le Vieux-Port.
- Un téléphone reçoit des images plus petites qu'un ordinateur (2 048 points de côté au lieu de 3 072) et un tiers de bouquets de feuilles en moins : 4,6 Mo à télécharger une fois, contre 5,6 Mo.
- Le feuillage bouge un peu avec le vent, sauf si l'appareil demande de réduire les animations. Dans la [vue du dessus](#vue-du-dessus), il reste autour du terrain, sans cacher le jeu.
- Les fichiers se chargent dès que le terrain est choisi. Ceux qui rejoignent un salon les reçoivent pendant qu'ils y attendent. S'ils arrivent après le début de la partie, un écran [présente les joueurs](GAMEPLAY.md#présentation-des-joueurs) en attendant. Derrière lui, `lib/court.js` ne dessine que lorsqu'un fichier arrive, puis deux images une fois tout reçu (`settled`), et le plan large commence quand l'écran s'ouvre.

### Le terrain vague

Un terrain derrière un lotissement, à la fin d'un après-midi d'été. Le lieu est inventé, aucune photo n'a servi.

- **Deux côtés**, qui se retournent à chaque mène comme au parc du Candou. D'un côté, le lotissement : pavillons tous pareils, un dernier jamais fini, la camionnette d'un maçon et le panneau du promoteur. De l'autre, le chantier arrêté : pelleteuse, bétonnière, parpaings, caravane, clôture, avec un château d'eau et des peupliers au loin.
- **Pas de tribune, pas de concours** : cinq habitués (`people`, `lib/vague.js`), un canapé, des chaises de jardin, une glacière et un touret pour table. La bordure est faite de traverses et de planches dépareillées, les lignes de ficelle blanche.
- **Les marques sont inventées** : PROMO-LOT (« Bientôt 40 pavillons, livraison été 2009 ») et GARAGE ÇATOUSSE (« On répare, on sait pas quoi »). Deux panneaux seulement, exprès. S'y ajoutent « Chantier interdit au public, sauf boulistes » et la planche peinte des habitués.
- **Le sol se lit à la couleur** : clair et craquelé, il est dur ; brun et retourné, il est mou. Ces zones changent à chaque partie, donc le terrain a trois images : ordinaire, tout dur et tout mou. Le jeu les mélange selon les [zones tirées](GAMEPLAY.md#zones-du-terrain-vague) (`patched`, `lib/scenery.js`). L'herbe du terrain est posée au même moment.
- **Le trou est en relief** (Julian, 28 décembre 2026) : le jeu creuse lui-même la piste à partir de la [forme du trou](GAMEPLAY.md#le-trou-du-terrain-vague) (`dig`, `lib/vague.js`), sans nouveau calcul dans Blender. Le soleil bas éclaire un bord, le fond est plus sombre, et des rigoles de pluie marquent la descente. La ficelle, l'herbe, les cailloux, les trous, les ombres, les anneaux, le rond et la poussière suivent la hauteur du sol, les repères de visée aussi (`reliefOf`, `lib/ground.mjs`). Un défi sans trou a une piste plate.
- **Les caméras suivent la hauteur du sol** sous elles et sous ce qu'elles regardent (`look`, `lib/court.js`). Sans WebGL, le terrain reste dessiné plat.
- Les herbes hautes sont des images droites qui se tournent vers la caméra et bougent un peu avec le vent (`meadow`, `lib/scenery.js`). Elles disparaissent dans la vue du dessus.
- Les scripts sont dans `art/vague`, avec leur mode d'emploi, les fichiers du jeu dans `public/vague`. Quand ils changent, il faut changer le numéro de `files` dans `lib/vague.js`. Un téléphone télécharge 5 Mo une fois, un ordinateur 6,8 Mo, sans compter le public.
- Autour du terrain, le grain du sol vient du Vieux-Port, le public est celui du parc du Candou.

### La Ciotat

Le boulodrome Jules Le Noir, où la pétanque est née en 1910, d'après des photos envoyées par Julian. Elles n'ont servi que de modèle et ne sont pas dans le dépôt : leurs droits sont inconnus. Le plan est déduit des photos, il n'a pas été vérifié sur place.

- **Un lieu calme** (Julian, 24 décembre 2026 : la grande finale est au Vieux-Port) : les cigales, l'ombre des platanes taillés, quelques habitués sur les bancs et au bord du terrain.
- **Deux côtés**, et le décor se retourne à chaque mène, comme au parc du Candou : le grand mur de pierre avec ses panneaux d'un côté, le bar à toit de tuiles « Berceau de la Pétanque » et sa terrasse de l'autre. Sur les côtés, l'abri au bord vert avec ses scooters et la pergola de roseaux.
- **Quatre scooters garés, tous différents** (`art/ciotat/scooter.py`) : un modèle italien à l'ancienne, sans vraie marque, sur sa béquille, guidon tourné. L'un a un casque posé sur la selle, un autre un coffre, un autre un panier. Leurs plaques, comme OB-130-TU, ne peuvent pas exister : la France n'attribue ni O ni U. Ils ont leur propre image, où sont peints aussi les reflets de la peinture et des chromes.
- **Ce que les habitués ont laissé traîner** : une table pliante en bois avec ses deux chaises et un gros poste radio au pied du mur, une chaise de jardin en plastique blanc à chaque bout, et quatre autres empilées du côté du bar. Rien ne touche la piste. Le long des planches, entre 2 et 3,4 m du milieu, la place est aux sacoches des joueurs, et reste libre pour ceux qui attendent.
- **Ces objets sont des modèles tout faits** de [Poly Haven](https://polyhaven.com/models), licence CC0 : [chaise en plastique](https://polyhaven.com/a/plastic_monobloc_chair_01), [table et chaises](https://polyhaven.com/a/outdoor_table_chair_set_01), [poste radio](https://polyhaven.com/a/boombox), sans son logo ni ses autocollants. Allégés, posés et éclairés par `art/ciotat/bord.py`, ils sont dans `bord.bin` et `bord.webp`.
- **Les marques sont inventées** : CHANTIER TANQUÉ, CINÉ L'ARRIVÉE DU BUS et BOULANGERIE LA CROÛTE. ORANGINETTE couvre MUTUELLE DU BUT NUL.
- Tout le reste est modélisé dans Blender, comme les autres terrains. Les scripts sont dans `art/ciotat`, avec leur mode d'emploi, les fichiers du jeu dans `public/ciotat`. Quand ils changent, il faut changer le numéro de `files` dans `lib/ciotat.js`.

### Le Pastaga Masters

Une salle inventée, inspirée des grands tournois de tennis en salle (Julian, 25 décembre 2026 : « Cette salle doit faire premium »). Elle ne reprend ni nom, ni logo, ni musique d'un vrai tournoi.

- **Le terrain est la seule zone très éclairée** : gravillon gris clair au milieu d'un sol dur bleu-vert, avec le nom du tournoi peint aux deux bouts et ton sur ton sur les côtés. Le public est dans la pénombre.
- **Premium et sobre** : bois sombre, canapés crème, fins traits dorés, panneaux LED à fond foncé.
- **Les marques sont celles du jeu** : OBTUS, avec son logo jaune (`lib/obtus.mjs`), PASTAG TV (`lib/brands.mjs`) et L'ÉPIQUE, parodie du quotidien sportif, en lettres rouges penchées sur une plaque claire (`lib/epique.mjs`, Julian, 26 décembre 2026). Ses lettres sont dessinées pour le jeu : ne recopie pas le logo du vrai journal.
- **Les panneaux au bord du terrain bougent entre deux lancers**, lentement et sans clignoter. Les deux pages, marques et message, sont deux images : c'est la carte graphique qui les fait défiler et rouler (`paged`, `lib/masters.js`), et un message n'est redessiné que quand ses mots changent. Tout y est centré en hauteur sur les lettres visibles (`middleOf`, `centred`).
- **Un écran géant à chaque bout, un écran rond suspendu au-dessus du terrain.** Ce qu'ils disent est décrit dans [GAMEPLAY.md](GAMEPLAY.md#le-spectacle-du-pastaga-masters). L'écran rond, entre 7 et 8,20 m du sol, n'est pas dessiné quand la caméra plonge à plus de 0,6 radian (34°), ni dans la loupe : il passerait devant elle (`fromAbove`, `lib/cameras.mjs`). C'est le cas quand elle va lire le panneau au sol (Julian, 28 décembre 2026 : « on voit plus rien »).
- **Les lumières** (`lib/show.js`) : un voile assombrit la salle sans toucher aux écrans, huit faisceaux bougent lentement, sans clignoter. Pendant une jauge, tout revient aussitôt à la pleine lumière et rien ne bouge. Quand un tir reprend le point, ils partent tous des tribunes et entourent le cochonnet, à la couleur de l'équipe.
- Tout est modélisé dans Blender. Les scripts sont dans `art/masters`, avec leur mode d'emploi, les fichiers du jeu dans `public/masters`. Quand ils changent, il faut changer le numéro de `files` dans `lib/masters.js`.

## Public

![Les habitués et le reste du public en tribune, rendu de contrôle avec éclairage simplifié](tontons.jpg)

### Les personnes

Tous les terrains ont un public fabriqué dans Blender comme leur décor. À La Ciotat, une vingtaine d'habitués se tiennent sur les bancs, au bar et le long des planches. Au terrain vague, ils sont cinq. Seule la vue de secours sans WebGL garde les silhouettes décrites plus bas.

- **Une base homme et une base femme**, de [MakeHuman](https://static.makehumancommunity.org/about/license.html) (CC0, usage commercial permis). Une personne est une recette de quelques lignes dans `art/public/gens.py` : âge, corpulence, taille, visage, peau, cheveux, barbe, chapeau, lunettes, tenue, couleurs, objet et attitude. Mode d'emploi : `art/public/README.md`.
- **Ce sont des personnes inventées.** Ne reproduis jamais un visage pris sur une photo.
- Vingt personnes de 7 à 80 ans. Les vêtements sont coupés sur le corps, puis tombent par simulation de tissu. Chaque visage a ses propres traits, et ses deux moitiés diffèrent un peu.
- **Le détail vient d'un modèle complet**, peint sur un modèle léger : une image pour les couleurs, une autre (`gens-relief.webp`) pour l'orientation des plis, des coutures et de la peau, que la lumière suit.
- **D'un terrain à l'autre, ce sont les mêmes personnes : seuls les habits changent** (Julian, 24 décembre 2026). Les tenues de chaque lieu sont dans `TENUES` (`art/public/gens.py`), et le terrain choisit la sienne avec `wear`. Chaque tenue a ses propres fichiers dans `public/gens`, chargés seulement avec son terrain.
- **À Marseille, c'est l'été** : shorts, robes à fleurs, chapeaux de paille, et partout le maillot de la ville, blanc et bleu ciel, bleu ciel ou marine. Le sponsor « Sardine Transports » et l'écusson, une sardine qui saute une boule, sont inventés (`art/public/maillot.py`). Ne mets jamais l'écusson, le nom ou le sponsor d'un vrai club, ni la marque d'un vrai équipementier.
- **Les tribunes du Vieux-Port sont pleines** : environ 320 personnes, placées par `lib/port.js` sur les places du décor. Ceux qui ont la même forme sont dessinés d'un seul coup (`batch`, `lib/gens.js`). Deux voisins ne sont jamais la même personne.
- `people` (`lib/candou.js`, `lib/port.js`, `lib/vague.js`, `lib/ciotat.js`) dit qui se tient où. En tribune et derrière les barrières du pavillon, les mêmes reviennent dans une autre attitude et d'autres couleurs (`dye`).
- La lumière (`air`) reprend le soleil du décor : les taches de soleil passent sur les gens comme sur le sol, un liseré clair suit leur contour à contre-jour, et la peau laisse passer un peu de rouge au bord de l'ombre. La nuit, elle vient des deux paires de projecteurs.
- **Leur ombre est la vraie**, dessinée une image sur deux depuis le soleil (`shades`, `lib/gens.js`). Elle reste immobile pendant qu'on déplace la cible (`steady`) : sinon une image sur deux prend plus de temps que l'autre, et le geste saccade. Elle n'assombrit que les taches de soleil, nette aux pieds et floue à la tête. Derrière les barrières, il n'y en a pas : elle ne se verrait pas.
- Trois niveaux de détail selon la distance, zoom de la caméra compris (`nearness`, `lib/gens.js`) : environ 8 000 triangles à moins de 9,50 m, 4 000 jusqu'à 16 m, 2 000 au-delà, avec les cinq doigts à chaque niveau. Au Vieux-Port, où la foule est plus dense, ces distances sont de 6,50 m et 11 m (`steps`), au Pastaga Masters de 7 m et 15 m. L'image des couleurs est plus petite sur téléphone.
- Ils respirent, bougent un peu et suivent la boule du regard, avec les mêmes réactions que les silhouettes ci-dessous (`gesture`) : applaudir, lever les bras, porter la main à la tempe, boire, lever son verre. Une main prise par une boule, un téléphone ou une canne ne fait rien d'autre.
- Des rayons de soleil et une brume légère (`dust`, `lib/candou.js`) passent sous les feuilles, loin du joueur. Ils ne s'affichent pas dans la vue du dessus.
- Quand les fichiers de `public/gens` changent, change `version` dans `lib/gens.js`.

### Silhouettes et gestes

Seule la vue de secours sans WebGL utilise ces personnages. Dans les tribunes, les tontons en sabots et en marinière se mêlent au reste du public. La distribution reste stable quand la caméra change ou qu’un joueur se reconnecte.

- Les tailles, les carrures et les tenues varient. Deux voisins proches ont des visages différents. La majorité des spectateurs gardent les mains libres. Certains tiennent une bière, une bouteille d’eau ou un sandwich.
- Au repos, ils respirent, se penchent, discutent, boivent ou mangent. Pendant le lancer, les regards suivent la boule et les bustes se penchent vers la piste. Un carreau déclenche des applaudissements, des bras levés et des verres levés. Une boule qui prend le point, la fin d'une mène et la victoire font [applaudir](#applaudissements) aussi. Un raté fait baisser la tête ou porter la main à la tempe.
- Le temps écoulé détermine les gestes. Chaque spectateur a son propre délai de réaction. En mode de réduction des animations, une pose fixe remplace chaque mouvement. Le zoom suspend les mouvements de repos.

### Rendu

- Les fichiers des décors (`lib/port.js`, `lib/candou.js`, `lib/vague.js`, `lib/ciotat.js`, `lib/masters.js`) indiquent les places en mètres, leur orientation en radians, la hauteur du banc et le rang. `lib/supporters.js` distribue les personnages et calcule les gestes. La vue de secours sans WebGL reprend les portraits et les gestes des premiers rangs sur le terrain simplifié.
- `public/visages.webp` contient seize portraits vus sous cinq angles. Ils proviennent des deux planches du jeu (`public/finale/assis.webp` et `public/finale/ovation.webp`) rendues à partir de modèles [MakeHuman](https://static.makehumancommunity.org/oldsite/faq/what_changed_regarding_the_license_in_2020.html) sous licence CC0. Les visages sont orientés en fonction de la caméra et du regard. Ne pas ajouter de modèle sans vérifier sa licence.

## Lanceur

Un joueur de pétanque en 3D, dans le rond, que l'on voit viser et lancer (#396). Quand il apparaît, et ce qu'il ne change pas : [GAMEPLAY.md](GAMEPLAY.md#le-lanceur). Fabrication : [art/lanceur](../art/lanceur/README.md). Un premier essai (#40) avait été rejeté parce qu'il gênait celui qui vise : **le cadrage, les commandes et les jauges restent les mêmes avec et sans lui**. Seule la hauteur de la caméra s'adapte à lui.

- **Devant celui qui vise, il ne gêne jamais** (Julian, 27 décembre 2026 : le rond vide est « trop bizarre », mais « sans que ça gène pour jouer ») (#39). **Il n'est jamais transparent** (Julian, 30 décembre 2026) (#271). S'il cache une boule ou le cochonnet, la caméra monte pour regarder par-dessus sa tête, jamais à cause de la cible que l'on déplace (#339), en gardant le rond et le cochonnet à la même place à l'écran (`overHead`, `lib/cameras.mjs`). S'il gêne encore quelque part, change la caméra ou la place de la loupe, jamais son opacité.
- **Rien ne bouge d'un coup** : il se tourne, s'accroupit et se relève en douceur, et reprend sa pose là où elle était. Il n'arrive en une image que sur une coupe de caméra.

- **Réaliste, avec de l'humour** : sept personnes inventées, l'homme de base et les six ordis, et [un enfant](GAMEPLAY.md#lenfant-dans-le-rond) pour la place de l'enfant seulement (#330). Les [cinquante joueurs du tournoi](GAMEPLAY.md#les-cinquante-joueurs) reprennent les six corps, chacun avec sa coupe, sa barbe, son chapeau et ses couleurs. Leurs corps viennent de MakeHuman (CC0). Ne reproduis jamais le visage d'une vraie personne.
- **Chacun se reconnaît au premier coup d'œil, même de loin et de dos** (Julian, 27 décembre 2026 : « ils se ressemblent tous ») (#38) : d'abord à sa silhouette (taille, corpulence, chapeau, volume des cheveux), puis à ses couleurs, enfin à son visage. Qui est qui : [GAMEPLAY.md](GAMEPLAY.md#chacun-sa-tête). La couleur de l'équipe reste la première chose qu'on voit : le polo, et rien d'autre de ce bleu ni de cet orange.
- **Le corps et la tenue sont des pièces séparées** : peau, yeux, dents, cheveux, polo, bermuda, chaussures, chaussettes. Une autre tenue ne touche pas au corps, et les gestes servent à toutes les tenues.
- **Les gestes viennent de vrais lancers**, mesurés sur des vidéos : accroupi ou debout, paume vers le sol, la boule part avec un effet arrière. Il garde **les deux yeux ouverts** quand il vise (Julian, 26 décembre 2026 : personne ne ferme un œil à la pétanque).
- **La boule quitte sa main à la vitesse de son bras, puis tombe sans être freinée ni portée** (#41). Entre la main et le premier contact, ne rattrape jamais un écart en quelques images : l'œil le voit tout de suite, la boule a l'air de flotter. Un petit décalage qui diminue régulièrement ne se voit pas, car la chute garde sa vraie gravité ([réglages](GAMEPLAY.md#le-lanceur)). La direction compte autant : le cochonnet part dans le prolongement du bras, jamais bien plus haut (#103).
- **Ses habits bougent** : les plis sont calculés à l'avance par simulation de tissu, puis résumés en 24 mouvements pour le polo et 18 pour le bermuda, que la carte graphique mélange. Ils sont calculés une seule fois, sur le corps de base : pour un autre corps, le tissu s'écarte ou se resserre, et tombe droit sous un ventre.
- **Il prend la lumière de chaque terrain**, avec sa vraie ombre, celle des arbres et le même flou au loin. Au Pastaga Masters, il est en silhouette tant que la salle est noire (`dark`, `lib/masters.js`).
- **Ses mains tiennent les vraies boules du jeu**, avec leur aspect et leur ombre.
- **Il n'arrête jamais l'image** : il se prépare derrière l'écran qui [présente les joueurs](GAMEPLAY.md#présentation-des-joueurs), une fois le terrain arrivé, sans retarder son ouverture. Ce qui reste est lu par petits morceaux (3 ms par image) entre les lancers, jamais pendant une jauge ni un lancer. Si l'image ralentit à cause de lui, il s'en va pour quelques lancers, puis il revient, et le reste de l'image ne change pas : [les règles](GAMEPLAY.md#le-lanceur) sont les mêmes devant celui qui vise et dans les autres vues, comptées à part. Un ralenti passager ne le fait pas partir.
- **Son poids** : 1,9 Mo pour le corps de base, les gestes et les habits des deux équipes, puis 281 à 428 Ko pour chaque autre joueur de la partie. De 55 900 à 59 400 triangles de près, de 12 300 à 16 800 de dos ou de très loin, où personne ne voit la différence. Un seul est dessiné ainsi à la fois ; [ceux du bord](#les-joueurs-au-bord) sont des copies plus légères. Sur la petite carte graphique d'un PC portable (AMD intégrée, 824 × 1830 points), une image où l'on vise prend 23 à 24 ms avec lui au Vieux-Port et 28 ms au Pastaga Masters. Avant lui, elle en prenait 27, et 27 à 30 au Masters : les ombres et l'[image télé](GAMEPLAY.md#image-télé) ont été allégées en même temps, sans que rien ne change à l'écran. Les autres joueurs ne coûtent pas plus que lui : de 23,1 à 23,3 ms vus de dos, comme le corps de base mesuré à la suite. Pas encore mesuré sur un téléphone.
- Quand les fichiers de `public/lanceur` changent, change le numéro de `files` dans `lib/lanceur.js`.

### Les caméras autour de lui

- Chaque geste a ses places (`around`, `lib/cameras.mjs`) : trois quand il pointe, trois quand il tire, plus un gros plan de face pendant qu'une vraie personne vise. Le numéro du lancer choisit, sans hasard. De face, la caméra est un peu à sa gauche : sa main droite cacherait son visage.
- **Il est aussi grand que la place laissée par les bandeaux** (`framed`, et `stage` dans `lib/court.js`), sur téléphone droit, couché et sur ordinateur. Sur un téléphone couché, certaines places le coupent aux genoux, sinon il serait petit. `tests/gesture.test.mjs` le vérifie, du plus petit au plus grand des joueurs.
- **Le bouton « Ralenti » ne cache personne** : quand il est proposé, celui qui se prépare se tient dessous sur un téléphone droit, à sa droite sur un téléphone couché et sur ordinateur (`offer`, dans `stage`). Le cadre ne change plus de tout son tour, même si le bouton s'en va.
- La caméra reste entre les planches, à 40 cm près. Quand le rond est contre un bord, elle le contourne par l'autre côté.
- **Son propre lancer se voit de dos** (`ownView`), dans le sens où l'on visait : le jeu ne se retourne pas entre la visée et le geste. Toujours la même place, à 2,70 m derrière lui quand il pointe, 3 m quand il tire, à 1 m sur la droite. La vue s'ouvre assez pour le garder en entier à gauche, avec le but et tout le trajet de la boule à droite, au-dessus des jauges. `tests/cameras.test.mjs` le vérifie.
- Une place dure tout le lancer d'un ordi. Pour une vraie personne, l'image change quand elle lance : personne ne sait quand, et la coupe cache que le geste saute à sa fin.

### Les joueurs au bord

Ceux qui attendent leur tour, debout derrière les planches (#55). Ce qu'ils font, et quand : [GAMEPLAY.md](GAMEPLAY.md#les-joueurs-au-bord-du-terrain).

- **Ce sont les corps du lanceur**, avec leurs habits, leur coiffure et la lumière du terrain : `copy` (`lib/lanceur.js`) en fait une copie qui partage les points, les images et les programmes. Elle n'a que les triangles « de loin », pas de visage qui bouge ni de plis de tissu. Sans plis calculés pour la marche, la cuisse sortirait du bermuda et le bermuda du polo : la profondeur du dessous recule deux fois plus que dans le cercle (`loose`).
- **Leurs pas et leurs gestes sont des mouvements entiers, générés avec [Kimodo](https://github.com/nv-tlabs/kimodo) de NVIDIA** (Julian, 30 décembre 2026 : « Tout, marche comprise »). Une marche calculée faisait « des robots, c'est pas acceptable », la première marche enregistrée n'était « pas giga naturelle ». On donne un texte et un chemin au modèle Kimodo-SOMA-RP-v1.2, qui rend un mouvement : sa licence, la NVIDIA Open Model License, permet un usage commercial et ne réclame rien sur ce qu'il produit. Les prises gardées sont dans `art/bord/prises.npz`, `art/bord/mouvements.py` en tire `lib/walks.mjs` (193 Ko, 141 compressés).
- **La marche** : onze trajets de 1,1 à 4,4 m, dont deux les mains dans le dos, demi-tours compris. `depart` (`lib/gait.mjs`) choisit selon la distance, étire le trajet, presse un peu le pas s'il le raccourcit, et le met en miroir pour l'autre côté.
- **Le ramassage** (`stoop`) se joue comme un trajet, sur place.
- **Debout, tout le corps suit la prise** (`gesture`) : le poids passe d'une jambe à l'autre, deux fois moins quand quelqu'un se prépare à lancer, et les bras, les poignets et les épaules vont avec. Trois attentes bras le long du corps, une les mains sur les hanches, une les bras croisés, une discussion, en boucles de 7 à 9 s. Entre deux gestes, les mains passent devant le ventre et non au travers, en 1,1 s.
- **Un pied posé ne glisse pas d'un millimètre** : sa place au sol est fixée, `createStance` (`lib/bystanders.js`) en déduit la jambe, le talon se lève quand elle est trop courte. Debout, celui qui se tourne remet ses pieds sous lui, l'un après l'autre (`settle`).
- **Le jeu garde pour lui les doigts, que Kimodo ne bouge pas, et deux postures** : les mains dans le dos sans marcher, et montrer du doigt. Les mains y vont à un endroit (`holds`), les bras suivent. Nos habits sont plus larges que le corps de Kimodo : `wide` écarte un peu les bras, et pose les mains sur les hanches au lieu de les rentrer dedans.
- **Leur ombre est la vraie**, vue du soleil, une image sur deux, sauf pendant qu'on déplace la cible. Les taches de soleil des arbres la percent, comme au sol.
- **La bande de 2,8 à 3,3 m du milieu doit rester libre des deux côtés**, de `z` = 0 à 15 : ni spectateur, ni objet. Au Candou et au terrain vague, treize spectateurs ont reculé d'un pas pour cela. Un nouveau terrain doit la garder.
- **Leur poids** : aucune image ni aucun modèle de plus. Cinq joueurs au bord ajoutent 64 dessins et 149 000 triangles, ombres comprises, et 1,5 ms de calcul sur le processeur de l'ordinateur de test. Pas encore mesuré sur un téléphone.

## Caméras

Au Vieux-Port et au Pastaga Masters, un changement de caméra est une **coupe franche**, comme à la télé : quand on joue, rien ne glisse d'un bout à l'autre du terrain. Deux exceptions : après un tir qui touche, la caméra est déjà tout près et glisse jusqu'au jeu ; au Pastaga Masters, elle glisse pour aller lire le sol vidéo avant notre lancer, puis revient. Au parc du Candou, au terrain vague et à La Ciotat, la caméra glisse vers notre boule pendant le lancer, puis revient derrière le rond. Quand un autre joue, ce sont des coupes franches partout.

| Moment | Plan |
| --- | --- |
| Début de partie, première mène | Plan large du lieu, 1,5 s, ou 4,8 s pour l'entrée dans le noir du Pastaga Masters : un des [plans larges](#caméras) au Vieux-Port et au Pastaga Masters, la vue à hauteur d'yeux derrière le rond (`parkView`) sur les autres terrains. Au Pastaga Masters, à 2,7 s, [le lanceur](#lanceur) en silhouette, sur qui la lumière revient. Viser ou appuyer le termine tout de suite |
| Mènes suivantes | Vue de lancer du cochonnet, tout de suite. Julian (25 décembre 2026) : « trop d'angles avant de pouvoir le lancer » |
| Notre lancer du cochonnet, dès qu'on lâche | La même vue tourne autour du rond, avec le bras qui revient, et finit dans l'axe du lancer. D'en haut, un lancer de côté paraît deux fois plus de travers qu'il ne l'est : le cochonnet semblait quitter le bras sur le côté. Julian (28 décembre 2026) : « il ne part pas droit face au bras » (#110) |
| Premier tir de précision | [Rond de lancer](GAMEPLAY.md#rond-de-lancer) à nos pieds, 1,3 s. Viser ou appuyer le termine tout de suite |
| Choix de la [place du rond](GAMEPLAY.md#place-du-rond), première mène | Vue fixe derrière et au-dessus du bout du terrain, à 6 m du sol sur téléphone droit, 5 m ailleurs. Le rond reste vide tant qu'on le déplace |
| Lancer du cochonnet | Vue reculée, à 4,6 m du sol, le rond en bas et le terrain jusqu'à 12 m. [Son joueur](#lanceur) est debout dans le rond, de dos, et son bras suit le doigt. Le décor situé au-delà des tribunes, derrière le lanceur, est effacé, sauf le sol. Les tribunes et leur public restent entiers |
| On joue | À 3 m du sol derrière le rond, plus haut si [son joueur](#lanceur) cache le jeu, du rond au cochonnet, [son joueur](#lanceur) de dos au premier plan, avec la loupe : les boules vues du dessus au point, au tir, rien avant que le joueur ait posé son repère sur une boule, puis un zoom sur ce repère. Le décor occupe le haut de l'écran, environ un tiers sur téléphone droit ([cadrage](GAMEPLAY.md#voir-qui-a-le-point)). C'est la seule vue où l'on vise |
| On joue une [boule décisive](GAMEPLAY.md#la-boule-décisive) | La même vue, resserrée en 1,2 s : 48° au lieu de 58°, le rond et le cochonnet à la même hauteur |
| Un autre joue | [Vues qui alternent](GAMEPLAY.md#quand-un-autre-joue) sur toutes les maps, jamais deux fois la même de suite : [le lanceur](#lanceur) en grand, de dos, de face, depuis un angle, ras du sol, plan large, de côté, du dessus. La vue depuis le rond ne sert que sans lui |
| Un coéquipier prépare sa boule, en ligne | [Vue du dessus](GAMEPLAY.md#quand-un-autre-joue) tout de suite et jusqu'à son lancer, pour l'aider, s'il y a une boule à moins de 2,25 m du cochonnet. Sinon, le lanceur et le décor, sans vue du dessus. Puis le lanceur et les vues habituelles |
| Pastaga Masters, à nous de jouer, quand le sol affiche un message | La caméra glisse au-dessus du joueur pour cadrer le panneau au sol, puis revient derrière le rond (`floorView`). Durées et retour immédiat : [GAMEPLAY.md](GAMEPLAY.md#le-spectacle-du-pastaga-masters) |
| Notre lancer, dès que la seconde jauge est arrêtée | [Dans le dos de son joueur](#les-caméras-autour-de-lui), jusqu'au plan suivant s'il vient au plus 1,4 s après le lâcher, sinon pendant 1 s. Sur les terrains où la caméra glisse, elle part de là et le dépasse en suivant la boule. Sans lui, la vue du rond. Julian (27 décembre 2026) : « je veux le voir surtout lancer les boules (sans que ça gène pour jouer) » |
| Notre boule pointée | Vue du rond, puis gros plan sur le cochonnet : quand la boule arrive à 2,20 m de lui en « Pointer », juste avant qu'elle touche le sol en portée. Une boule restée plus loin garde la vue du rond. Avec l'[image télé](GAMEPLAY.md#image-télé), une boule arrêtée à 90 cm du cochonnet au plus finit en plan bas, à 24 cm du sol (`groundView`) : la caméra choisit l'angle où aucune boule ne gêne et reste hors du chemin |
| Boule qui finit à plus de 90 cm du cochonnet ou de la cible manquée | La caméra attend 3 m derrière sa chute, à 1,60 m du sol (1,45 m sur ordinateur), puis avance avec elle jusqu'à l'arrêt (`chaseView`). Julian (25 décembre 2026) : elle restait sur le cochonnet, « c'est dommage » |
| Notre tir | Vue du rond, puis plan bas de côté 0,4 s avant l'impact, ou avant la chute s'il manque, qui se relève pour suivre la boule chassée. Un tir court (raspaille) qui manque touche le sol bien avant sa boule : le plan bas attend qu'il arrive à 2,20 m d'elle |
| Tir de n'importe qui, 0,45 s après le choc | La caméra glisse vers le but et la boule qui a le point, d'un peu plus haut, à 3,20 m au moins, et y reste (`gameView`). Une seule décision par lancer : elle ne bouge pas si le plan de l'impact les montre déjà jusqu'au bout. Julian (26 décembre 2026) : « on s'éloigne du jeu et on sait pas ce qu'il se passe » |
| Carreau, de n'importe qui | [Le lanceur](#lanceur) à la taille, qui serre le poing jusqu'à la fin du lancer (1,15 s au plus), une fois la boule en place et s'il reste au moins 0,8 s (`praiseAt`) |
| Partie gagnée, avant le résultat | Le lanceur des gagnants, les poings levés, puis un plan plus serré à 1,75 s pour le baiser au public et le clin d'œil. 4,5 s en tout. Pas après une Fanny, qui a [sa scène](GAMEPLAY.md#la-fanny), ni en mode enfant, qui a [sa fête](GAMEPLAY.md#fin-de-la-partie) |
| Fin de mène | Vue plongeante sur les boules, au-dessus du bandeau, 3 s, puis plan large du lieu sur les terrains `televised`. Toucher le terrain ramène les boules. Ailleurs, la caméra glisse jusqu'à cette vue plongeante et y reste |

- **Le décor doit se voir pendant la partie, pas seulement au plan large** (Julian, 24 décembre 2026). Les vues qui suivent un lancer visent donc plus haut que les boules, avec un angle de 58° : gros plan à 1,80 m du sol (1,60 m sur ordinateur) sur les terrains filmés façon télé (`televised`, `lib/maps.mjs`), caméra à 1,45 m et 2,85 m derrière le cochonnet au parc du Candou, au terrain vague et à La Ciotat (`followView`). Les boules restent dans la moitié basse, au-dessus du message.
- **Les plans larges** (Julian, 24 décembre 2026 : « comme sur un match de foot, variation rend le truc vivant ») sont dans `stands` (`lib/cameras.mjs`) : deux à quatre angles par terrain, choisis à l'œil pour éviter arbres et projecteurs. La caméra y avance lentement, sauf si l'appareil demande de réduire les animations. L'angle dépend du numéro du lancer ou de la mène, sans hasard. Un nouveau terrain ajoute les siens. Au Vieux-Port, quand le décor est retourné, la caméra change de côté pour rester au-dessus de la même tribune. Ils passent seulement quand le joueur n'a rien à jouer : ils ne retardent jamais un lancer.
- **Ras du sol et vue de côté** (`lowView`, `sideView`) : la caméra reste entre les planches, du côté où il y a le plus de place, donc rien ne la bouche. Le jeu est dans la moitié basse, le lieu au-dessus. Rien à régler pour un nouveau terrain, mais son autre bout doit être construit : le ras du sol regarde vers le lanceur. Quand on le voit, la caméra recule derrière le cochonnet et le cadre debout au-dessus des boules (`acrossView`).
- **De face et depuis un angle** (`face` et `corner` dans `beyond`, `lib/cameras.mjs`) (#354) : la même vue, réglée autrement. De face, la caméra est à 34 cm du sol, 2,90 m au plus derrière la boule visée ou le cochonnet, dans l'axe du lancer. Depuis un angle, elle est à 1,95 m du sol, 4,80 m au plus derrière, et sur le côté. Elle ne bouge pas de tout le lancer. Après un tir qui touche, elle ne passe au jeu que si elle ne montre pas déjà le but et la boule qui a le point.
- **De dos** : la place de son propre lancer (`ownView`), sans les jauges. Tout le vol de la boule est à l'image. Si un ordi lançait déjà dans cette vue, la caméra s'ouvre en 0,4 s, le temps que son bras parte.
- Quand un autre joue, seules deux vues glissent : celle du dessus, qui s'ouvre et se resserre avec la boule, et celle du lancer du cochonnet. Y entrer ou en sortir est une coupe franche.
- À la fin d'un lancer, la dernière image reste jusqu'à ce que la page dise qui joue ensuite, 0,15 s au plus (`conclude`, `lib/court.js`). Sinon, la vue de derrière le rond passe en un éclair avant celle du joueur suivant.
- Quand un autre ouvre la mène, un seul plan large reste jusqu'à son lancer. La caméra passe alors derrière le rond, à 4,6 m du sol, puis descend et avance avec le cochonnet (`jackFollow`), jusqu'à environ 3 m derrière lui et 1,80 m du sol (2,10 m sur téléphone droit). Pas de vue du dessus ici : sur ordinateur, elle ne laissait qu'une bande de terrain entourée de noir (Julian, 25 décembre 2026 : « c'est pas beau »).
- Le cochonnet reste à l'image dans tous ces plans, sur ordinateur et sur téléphone. `tests/cameras.test.mjs` le vérifie : complète-le si tu ajoutes un plan.
- **Carreau (choix du jeu)** : l'image passe à 35 % de sa vitesse de 0,12 s avant l'impact à 0,36 s après. Le tour suivant attend, en ligne aussi.
- Si l'appareil demande de réduire les animations, le gros plan n'avance pas vers les boules.
- **[Ralenti](GAMEPLAY.md#ralenti) demandé après un tir**, sur tous les terrains : d'abord à 34 cm du sol, de côté, entre 1,20 et 1,80 m du choc, du côté où aucune boule ne le cache et sans sortir du terrain. Puis du dessus, cadré sur le choc, le cochonnet et les deux boules en cause s'ils sont à moins de 2,20 m.

### Vue du dessus

- **Le lieu se voit tout autour du terrain**, jusqu'aux bords de l'écran (Julian, 28 décembre 2026 : « pourquoi les bords disparaissent »). Aucun voile ne le cache, sur aucun terrain.
- Ce qui dépasse 2,30 m du sol n'est pas dessiné (`planBase`, `lib/cameras.mjs`) : projecteurs, lampions, haut des troncs.
- **Le feuillage reste autour du terrain, jamais au-dessus** : il est rabattu sous cette hauteur, dans le même ordre, et laisse libres au moins 2,90 m de chaque côté du milieu du terrain et 9 m vers chaque bout (`crown` et `clear`, `lib/scenery.js`).
- Le public, l'ombre à ses pieds et les herbes hautes n'y sont pas : vus de là, ce sont des images couchées. Les sièges restent vides.
- **Le mètre utilise cette vue**, cadrée au plus près entre le score et la liste des écarts, à droite ([détails](GAMEPLAY.md#voir-qui-a-le-point)). Le passage est immédiat, à l'ouverture comme à la fermeture.

## Affichage

- **Score** en haut à gauche : une ligne par équipe avec sa couleur, ses joueurs et ses points, puis la mène. Chaque prénom est au-dessus de ses boules restantes, en miniature, ou à leur gauche en tête-à-tête sur téléphone. La boule ou le cochonnet qui vient d'être lancé y clignote jusqu'à l'arrêt. Le prénom du joueur est en vert clair, les autres en blanc. Le score est au milieu de sa case, le « +n » provisoire à sa droite. Sur téléphone, le même tableau sert sur tous les terrains et contient aussi le tour et le temps, sur la prochaine boule de celui qui joue ; le « +n » y est dehors, à droite, sur fond blanc ([détails](GAMEPLAY.md#reconnaître-son-équipe)). Aucun texte sous 12 px.
- **Bandeau de fin de mène** en bas, le même sur tous les terrains : prénoms, points marqués, score, numéro de la mène, bouton « Continuer » et qui a accepté. Les boules restent visibles au-dessus.
- La fin de la partie garde son panneau, au centre.

## Son

Le [commentateur](GAMEPLAY.md#commentateur) utilise des prises courtes du jeu. Les transcriptions de compétitions ont guidé le choix des interventions. L'ambiance suit les demandes de Julian (#25) : de vrais enregistrements, homogènes, et un carreau satisfaisant.

Le commentateur et les boules passent avant tout (Julian, 24 décembre 2026). Le fond reste derrière, sans jamais se taire tout à fait : le premier essai, avec 9 à 24 s de silence, était trop vide.

| Moment | Son |
| --- | --- |
| Tout le temps | Un fond très léger, propre à chaque terrain ([détail](#fonds-des-terrains)). Au Vieux-Port, il s'ajoute au public au loin |
| Entre deux mènes, jusqu'au lancer du but, et à la fin de la partie | Au Vieux-Port, l'ambiance complète : huit passages de partie de pétanque de 17 ou 18 s, à 0,42, fondus l'un dans l'autre et tous entendus avant qu'un seul revienne. Le fond léger monte à 0,26. Au Pastaga Masters, [la musique](#musique-et-airs-du-pastaga-masters) |
| Une boule vient de s'arrêter, au Vieux-Port | Les mêmes passages, à 0,2, s'effacent après 5 s |
| Un joueur dose ou lance | Seul le fond léger reste, au plus bas : le règlement demande le silence pendant un lancer. Au Masters, musique et airs s'arrêtent en moins d'une seconde |
| On voit de près un joueur lancer | Sa semelle, son polo et un souffle à peine audible, juste au-dessus du fond ([détail](GAMEPLAY.md#le-lanceur)) |
| Une [boule décisive](GAMEPLAY.md#la-boule-décisive) va se jouer | Déjà le niveau d'un lancer, sans attendre le geste, et sans les passages d'ambiance après la boule d'avant |
| Contact sonore au sol (but compris) ou entre boules, hors carreau | Le fond vise 30 % de son niveau. Il commence à remonter après 0,6 s |
| Le commentateur parle | Le fond et le public descendent à 35 % |
| Boule qui prend le point | Rien tant que l'enjeu est sous 0,2, sauf au Pastaga Masters, puis des applaudissements de plus en plus forts |
| Beau coup (carreau, palet, biberon, bec…) | Quelques mains à 0-0, une salle entière au Pastaga Masters (0,2 de plus). Au-dessus de 0,4 d'enjeu les bravos s'ajoutent, au-dessus de 0,75 ils durent |
| Coup manqué (trou, nari, boule nulle…) | Pas d'applaudissements. [Le public peut parler ou rire](#les-voix-du-public) |
| Carreau | Le premier choc d’acier est renforcé au ralenti et garde le grain du terrain. Le fond vise 5 % et commence à remonter après 0,7 s. Dédé attend 0,35 s après le choc ([détail](GAMEPLAY.md#bruits-et-aspect-des-boules)) |
| Fin de mène | Applaudissements selon l'enjeu |
| Victoire | Ovation |

**Au moment du contact**

- Les 71 prises du lancer arrivent ensemble dans `contacts-1.wav` (mono, 48 kHz, 16 bits, 5 ms de silence entre deux prises). Le navigateur les sépare au décodage. La position stéréo suit l’abscisse dans le repère du rond, à raison de 0,24 par mètre, limitée à ±0,69, avec un léger décalage sur le grain du choc. Au Masters, l’attaque forte utilise les prises de salle. Au Vieux-Port, jour et nuit, le roulement change sur les mêmes taches grises que le décor (`heapsOf`).
- `contacts` (`lib/court.js`) cale le départ du fichier sur l’image, ralenti compris. Il programme la lecture quand il reste moins de 0,1 s après compensation du retard audio. `lag` retire la latence de sortie et la latence de base, au maximum 0,3 s, ou rien si le navigateur ne fournit pas de latence de sortie. Une lecture en retard démarre aussitôt. Le ralenti demandé après un tir ne joue que les événements du plan visible. Les bruits de roule et de caillou restent séparés de la liste qui commande la poussière, les étincelles et les caméras.
- Seuls les fonds en boucle et les passages d’ambiance baissent au contact. Les chocs contre la planche, le but ou un caillou et les frottements ne déclenchent pas cette baisse. Chaque nouveau contact qui la déclenche remplace la consigne précédente. La transition est progressive (`stepBack` dans `lib/sound.mjs`, constante de temps de 0,06 s à la baisse, 0,4 s au retour ou 0,5 s pour le carreau).
- Les [bruits de boules](GAMEPLAY.md#bruits-et-aspect-des-boules) vont directement au mixage général et en parallèle vers un écho de 0,45 s qui commence à 11 ms. Gain de cet envoi : 0,12 au Candou, à La Ciotat et au terrain vague, 0,2 au Vieux-Port de jour comme de nuit, 0,3 au Masters. Le bouton **Public** laisse les boules audibles. Le volume général actif est de 0,75 avant le compresseur (seuil −5 dB, coude 4 dB, rapport 12:1, attaque 2 ms, relâchement 120 ms).

**À La Ciotat, au parc du Candou et au terrain vague**, pas de foule : les mêmes moments, aux mêmes volumes, avec quelques personnes qui applaudissent dehors (`mains-1` à `mains-3`), par-dessus le petit air de fin de mène ou de victoire. Pas d'ovation : 0,5 pour une victoire. Un « Bravo ! » lointain et sourd (`yonder`, coupé au-dessus de 2 200 Hz, à 0,1 plus 0,2 fois l'enjeu, 0,3 pour une victoire) suit un beau coup sur deux et chaque victoire. Il vient des voix du public. Réglages : `applauseFor`, dans `lib/applause.mjs`, et `villagers`, dans `lib/sound.mjs`.

### Applaudissements

**On entend applaudir quand on voit applaudir, et jamais autrement** (Julian, 30 décembre 2026 : « ça doit être synchro »). Le son et les gestes lisent les mêmes valeurs, dans `applauseFor` (`lib/applause.mjs`) : les prises à jouer, la durée et la part du public qui participe.

| Moment | Durée |
| --- | --- |
| Beau coup, boule qui prend le point, fin de mène | 4,4 s |
| Beau coup dans une grande finale, enjeu au-dessus de 0,4 | 6,2 s |
| Beau coup dans une grande finale, enjeu au-dessus de 0,75 | 8,5 s |
| Victoire dans une grande finale | 10 s |
| Victoire ailleurs | 4,4 s |

- **Les mains s'arrêtent les unes après les autres**, dans la dernière seconde environ, pendant que le son s'efface.
- **Qui applaudit** : tous ceux qui ont les mains libres à La Ciotat, au parc du Candou et au terrain vague. Au Vieux-Port, de 45 % d'entre eux à 0-0 à tous quand l'enjeu est au plus haut. Au Pastaga Masters, de 85 % à tous. Tout le monde pour une victoire. Les autres lèvent leur verre ou hochent la tête.
- **Ils partent juste après le choc** sur un beau tir, avec Dédé, avant lui ou après lui ([détail](GAMEPLAY.md#le-public)). L'animation des LED du Pastaga Masters, elle, attend l'arrêt des boules : elle dit à qui est le point.
- **Une fin de mène prolonge les applaudissements du dernier coup**, sans que les mains retombent entre les deux.
- **Un raté les arrête** en une demi-seconde environ. Une jauge aussi, quand elle fige le public (joueur visible dans le rond, appareil lent ou image télé) : une dernière image montre les mains baissées, et le son s'efface.
- Pas de son, pas de mains : une boule qui prend le point sous 0,2 d'enjeu ne vaut qu'un hochement de tête, sauf au Pastaga Masters.
- **Les rangs du fond du Pastaga Masters applaudissent aussi.** Ce sont des images : `mains.webp` montre les mêmes personnes, mains jointes, à moitié ouvertes puis écartées (`art/masters/crowd.py mains`). Chaque image fond dans la suivante, et chacun commence et finit en 0,3 s : rien ne saute. Elles commencent au quatrième rang, les trois premiers sont en volume.
- Un nouveau moment d'applaudissements passe par `stir` ou `applaud` dans `lib/court.js`, jamais par le son seul.

### Les voix du public

Des spectateurs parlent et rient, en plus des applaudissements (Julian, 26 et 27 décembre 2026 : « le public a tendance à encourager les perdants », « rire public surtout »). Les règles sont dans [GAMEPLAY.md](GAMEPLAY.md#le-public).

- **Une seule voix à la fois**, placée à gauche ou à droite. Plus le public est loin, plus la voix est sourde : 0,8 au Pastaga Masters, 0,5 au Vieux-Port, 0,3 au Candou, 0,2 à La Ciotat et au terrain vague. L'écho est réglé à part : 1,2 au Pastaga Masters, 0,35 au Vieux-Port, 0,2 ailleurs.
- **Dédé passe avant.** Une voix attend la fin de sa phrase, 2,5 s au plus, 4 s pour une moquerie ou un rire, sinon elle est abandonnée.
- **Silence dès qu'une jauge démarre ou qu'une boule part** : la voix en cours s'efface.
- Chaque prise d'une sorte passe avant qu'une seule revienne.
- **Trois voix**, générées avec ElevenLabs : un homme et une femme avec l'accent marseillais, un homme sans accent. Au Vieux-Port, de jour comme de nuit, seulement les deux Marseillais (Julian, 26 décembre 2026 : « de l'accent marseillais à gogo »). Au Candou et au terrain vague, la femme et l'homme sans accent. Au Pastaga Masters et à La Ciotat, les trois. Julian les trouvait trop jeunes (27 décembre 2026) : elles sont abaissées d'environ 2 demi-tons et ralenties de 7 à 9 %.
- Une première série d'« allez » faite avec un générateur de bruits sonnait faux (Julian, 26 décembre 2026) : ils sont dits par des voix parlées, courts et adressés à quelqu'un.

**L'enjeu** va de 0 à 1 (`stakes`, dans `lib/stakes.mjs`). Il suit le score de l'équipe en tête, et compte environ deux fois plus quand les deux équipes sont à égalité : 0 à 0-0, 0,5 à 6-6 en 13, 0,45 à 12-3, 1 à 12-12. L'entraînement, le tir de précision, le défi du jour et les 100 défis restent à 0,3, sauf les défis qui se jouent en fin de partie : leur score compte comme en partie. Les gestes le suivent aussi : après un raté, ou une boule qui prend le point sans applaudissements, environ une personne sur huit réagit à 0-0, tout le public à partir de 0,88.

Dans le menu, le bouton **Public** les coupe pour la partie en cours, sans toucher aux boules ni au commentateur. Une fin de mène et une victoire prennent alors les petits airs des terrains calmes.

**En mode enfant**, une partie gagnée par une personne ajoute une petite fanfare de neuf notes, 1,3 s après le début de l'air de victoire, sur tous les terrains (`party`, `lib/sound.mjs`).

La réaction à chaque coup est dans `moodFor` (`lib/calls.mjs`).

La foule vient du Sud, parce que Julian veut une ambiance marseillaise (23 décembre 2026 ; la première foule parlait anglais). Sauf la partie de pétanque, ce sont de vraies prises de la collection Radio Aporee, indiquées comme appartenant au domaine public. Le lieu de chaque prise est vérifié, les paroles n'ont pas été transcrites.

| Son | Prises |
| --- | --- |
| Fond léger (`public-loin`) | Plusieurs moments superposés, filtrés pour sonner loin : [pétanque à Leucate](https://archive.org/details/aporee_72925_85142), et à Marseille, par JF Cavro, [volley au Club des Catalans](https://archive.org/details/aporee_73195_85476) et [marché de producteurs](https://archive.org/details/aporee_72998_85221) |
| Passage (`fond-1` à `fond-4`) | Une partie de pétanque en France avec les joueurs qui discutent, par Félix Blume, fournie par Julian le 23 décembre 2026. Elle vient de [ZapSplat](https://www.zapsplat.com/license-agreement), compte gratuit : le crédit en bas des règles du jeu est obligatoire, et le fichier ne doit pas être redistribué seul |
| Passage (`fond-5`, `fond-6`) | [La partie de boules, fin de journée](https://archive.org/details/aporee_62550_71976), au Puech dans les Cévennes, par JF Cavro |
| Passage (`fond-7`, `fond-8`) | [Partie de pétanque à Leucate](https://archive.org/details/aporee_72925_85142) |
| Applaudissements (`clap-1` à `clap-3`), bravos (`bravo-1`, `bravo-2`) | [Fin de spectacle à Sauve](https://archive.org/details/aporee_69882_81370), dans le Gard |
| Quelques mains (`mains-1` à `mains-3`) | Petit spectacle en plein air, 25 à 50 personnes selon l'auteur : BigSoundBank [n° 2](https://bigsoundbank.com/applause-about-25-50-people-2-s0813.html), [n° 3](https://bigsoundbank.com/applause-about-25-50-people-3-s0814.html) et [n° 4](https://bigsoundbank.com/applause-about-25-50-people-4-s0815.html), par Joseph Sardin, CC0 |

Elles ont été coupées, mises à niveau et débarrassées des graves. Toute nouvelle prise de foule qui parle doit venir du Sud, avec une licence vérifiée, et Julian l'écoute avant sa mise en ligne.

### Fonds des terrains

Chaque terrain a son propre bruit de fond (Julian, 26 décembre 2026). Volumes : quand un joueur réfléchit, pendant un lancer, entre deux mènes (`places`, dans `lib/sound.mjs`).

| Terrain | Fond | Réflexion | Lancer | Entre deux mènes |
| --- | --- | --- | --- | --- |
| Vieux-Port, le jour | Public au loin, quai en fin d'après-midi (`quai-1`) | 0,22 | 0,15 | 0,26 |
| Vieux-Port, la nuit | Public au loin, eau contre le quai (`port-nuit-1`) | 0,22 | 0,15 | 0,26 |
| Parc du Candou | Vent dans les platanes, oiseaux (`parc-1`, `parc-2`) | 0,17 | 0,12 | 0,26 |
| Terrain vague | Tondeuse et chien au loin (`vague-1`, `vague-2`) | 0,15 | 0,1 | 0,22 |
| La Ciotat | Vraies cigales (`cigales`), village (`village-1`) | 0,22 | 0,16 | 0,32 |
| Pastaga Masters | Murmure d'une salle assise (`salle-1`, `salle-2`) | 0,2 | 0,12 | 0,16, sous la musique |

Deux boucles de longueurs différentes tournent ensemble (23 et 26 s, 26 et 36 s ou 26 et 47 s) : elles mettent plusieurs minutes à se retrouver au même point. Les graves sous 140 Hz sont coupés.

### Les parties d'à côté

Au [tournoi à deux](GAMEPLAY.md#tournoi-à-deux), sauf en finale, on entend de temps en temps des boules d'autres parties (Julian, 28 décembre 2026) (`neighbours`, `lib/sound.mjs`). Toutes les 6 à 19 s, une boule tombe sur le même sol, et un choc la suit une fois sur deux environ. De 0,045 à 0,09, coupé au-dessus de 750 à 1 500 Hz selon la distance, à gauche ou à droite au hasard, avec l'écho du terrain. Jamais pendant un lancer ni par-dessus une voix. Le bouton **Public** les coupe.

### Musique du chargement

« Accordion Bounce » (`musique-accordion-bounce`), une house à l'accordéon déjà jouée au Pastaga Masters, à 0,34. `welcome`, dans `lib/sound.mjs`, la lance derrière la [présentation des joueurs](GAMEPLAY.md#présentation-des-joueurs).

### Musique et airs du Pastaga Masters

- **Entre deux mènes**, de l'électro qui fait danser : dix morceaux de 30 s, tous entendus avant qu'un seul revienne. La musique commence 2,6 s après la fin de la mène, ou 4,8 s après le début de la partie, une fois l'entrée finie. Elle joue pendant qu'on place le rond et qu'on vise, et s'arrête dès qu'on dose le but.
- **Avant une [mène de match](GAMEPLAY.md#le-spectacle-du-pastaga-masters)**, un des deux morceaux de suspense la remplace.
- **Jamais de musique pendant une mène**, ni à l'entraînement, au tir de précision, au défi du jour et aux 100 défis.
- **Des airs courts suivent les lumières**, un sur quatre au hasard :

| Lumière | Air | Moment |
| --- | --- | --- |
| Entrée dans le noir | `entree` | Son grand coup tombe quand la salle s'allume, à 3,36 s. Passer l'entrée le coupe |
| Fin de mène | `point` | Avec les faisceaux à la couleur de l'équipe |
| Tir qui reprend le point, victoire | `triomphe` | Avec les faisceaux. S'arrête dès qu'on joue |

- **Des bruitages discrets s'ajoutent**, tirés au hasard parmi deux ou trois (Julian, 26 décembre 2026) :

| Lumière | Bruitage | Volume |
| --- | --- | --- |
| Les projecteurs s'allument, à la fin de l'entrée | `projecteurs` | 0,4 |
| Les faisceaux balaient la salle : fin de mène, victoire, tir qui reprend le point | `faisceaux` | 0,3 |
| Le [sol vidéo](GAMEPLAY.md#le-spectacle-du-pastaga-masters) s'éclaire pendant une mène, sauf si les faisceaux tournent déjà | `sol-lumiere` | 0,2, car il revient souvent |

- Musique, airs et bruitages passent par le canal du public : ils descendent à 35 % quand Dédé parle, et **Couper le public et l'ambiance** les coupe aussi.

### Sons générés

Les fonds sauf `public-loin` et `cigales`, la musique, les airs, les bruitages du spectacle, les planches, les anciens chocs par surface et les fichiers de chute sur gravier et stabilisé ont été générés avec ElevenLabs le 26 décembre 2026, depuis l'abonnement Starter de Julian (Sound Effects v3, Music v2.5). [Conditions de la musique](https://elevenlabs.io/music-terms).

La banque des [bruits de boules](GAMEPLAY.md#bruits-et-aspect-des-boules) utilise aussi des prises réelles. Les tirs qui tombent à 4,5 m/s ou plus sur gravier gardent les chutes générées entières.

## À faire

- Les autres joueurs au bord du terrain (#124), l'arbitre et la concertation des équipes.
- Écouter la référence et corriger la section [Son](#son).
