# Le lanceur

Les joueurs de pétanque en 3D : un homme de base et les six ordis du jeu, une tenue faite de pièces séparées et des gestes calculés. Ce dossier le fabrique et range dans `public/lanceur` les seuls fichiers que le jeu lit. Dans le jeu, il est dessiné par [`lib/lanceur.js`](../../lib/lanceur.js). Quand on le voit : [GAMEPLAY.md](../../docs/GAMEPLAY.md#le-lanceur) et [MISE-EN-SCENE.md](../../docs/MISE-EN-SCENE.md#lanceur). Le suivi est dans l'issue #396 de l'ancien dépôt, les idées pour plus tard dans l'issue [#22](https://github.com/julfou7/pastaga_club/issues/22). **Les pièces à faire pour « Mon perso »** : [PERSO-3D.md](../../docs/PERSO-3D.md).

## Ce qui est pensé pour la suite

- **Le corps est un modèle de base** : un homme d'une quarantaine d'années, de corpulence moyenne. `GENS` dans [`perso.py`](perso.py) décrit une personne par des nombres (âge, poids, muscles, taille, traits du visage, peau, couleurs de sa tenue). Les six ordis y sont ([qui est qui](../../docs/GAMEPLAY.md#chacun-sa-tête)). La variable `LANCEUR_FORME` choisit la personne, sans elle c'est l'homme de base.
- **Un autre joueur ne coûte que ce qui change** : le même maillage, donc un seul paquet qui dit de combien chaque point bouge, puis ses pièces à lui. Le tissu n'est pas simulé une seconde fois : [`joueurs.py`](joueurs.py) l'écarte là où ce corps est plus fort, le resserre un peu où il est plus fin et le laisse tomber droit sous un ventre.
- **Tout le monde partage les mêmes os et les mêmes gestes.** Un geste est écrit avec des angles, des appuis et un regard, jamais avec des positions : il s'adapte à une autre corpulence sans être refait.
- **Chaque pièce est à part** : peau, yeux, dents, cils, sourcils, cheveux, chaussures, chaussettes, polo, bermuda. Une casquette ou une autre tenue s'ajoute sans toucher au corps.
- **La couleur de l'équipe est un réglage**, pas une image. Seuls le nom et l'écusson du club ont leur image.

## Les sources

Tout est libre et sans obligation. Les fichiers d'origine ne sont pas dans le dépôt (`art/public/sources` est ignoré par git).

| Source | Ce qui sert | Licence |
| --- | --- | --- |
| [MakeHuman / MPFB2](https://github.com/makehumancommunity/mpfb2), données copiées dans [Anny](https://github.com/naver/anny) | Le corps, ses os, ses réglages d'âge et de corpulence | CC0. Le code d'Anny (Apache 2.0) ne sert pas |
| Paquets de la communauté MakeHuman : `skins02`, `eyebrows01`, `eyelashes01`, `bodyparts05`, `nose01`, `ears01`, `hands01`, `faceunits01`, `makehuman_system_assets` | Photos de peau, sourcils, cils, formes du visage et des mains, mimiques | CC0 |
| MakeHuman, coiffure `toigo_blunt_bob_with_bangs`, prise dans le paquet npm [`ara3d-data`](https://www.npmjs.com/package/ara3d-data) | La photo de fibres des tresses, du chignon et de la queue de cheval, repeinte en gris. Aucune forme | CC0 |
| MakeHuman, `teeth_base` et `tongue01` | Les dents et la langue, pour ses cris de joie | CC0, écrit dans l'en-tête des deux fichiers |
| [Mint](https://mint.gg/free-3d-hair-models), quinze coupes listées dans [`mint.py`](mint.py) | Les cheveux seulement, sans leur tête. Leur image passe en gris. Modèles générés par Mint avec ses outils | CC0 1.0, écrit sur la page de chaque modèle |
| Lilita One | « Les Cigales » et « Les Fadas » dans le dos : la police du jeu | OFL |

**À ne pas utiliser** : ces fichiers des paquets ci-dessus portent une licence AGPL dans leur en-tête. Ce sont les barbes et moustaches de `bodyparts05` (`faun_beard`, `beard_sigmund`, `beardviking`, `moustacheviking`, `scruffy_beard`), `nose01/jujube_greek_statue_nose.target` et `skins02/rehmanpolanski_skin_viking_tattoos`.

Les gestes sont mesurés sur des vidéos de joueurs, sans rien en copier : voir [GESTE.md](GESTE.md). Les habits, les chaussures, les barbes, les cheveux, les chapeaux, les lunettes, les écussons et les motifs du tissu sont calculés ou dessinés ici, sans aucun modèle d'ailleurs. Les logos du bob et de la visière sont [ceux du jeu](../../docs/MARQUES.md). Les joueurs ne ressemblent à personne en particulier et ne portent aucune vraie marque.

## La fabrication

Python 3.13 avec `numpy` et `pillow`. Les dossiers de travail sont hors du dépôt.

| Étape | Fichier | Ce qu'elle fait |
| --- | --- | --- |
| Le corps | [`corps.py`](corps.py), [`squelette.py`](squelette.py), [`sculpte.py`](sculpte.py) | La forme choisie dans `GENS`, 61 os, des articulations qui ne s'écrasent pas |
| La peau | [`peau.py`](peau.py), [`texture.py`](texture.py), [`visage.py`](visage.py) | Le maillage allégé, une seule image pour tout le corps, le relief, les dents, les mimiques. La cuisse monte 22 cm au-dessus du genou, sous le bermuda, et ses os se partagent en douceur derrière le genou (`pli_du_genou`) : accroupi, rien ne se troue |
| Les visages à soi | [`traits.py`](traits.py) | 50 formes de visage de MakeHuman, posées sur le corps de base et rangées dans un seul fichier, `traits.bin` : `python3 traits.py ../../public/lanceur`, en 10 secondes, sans Blender. Demande aussi `scipy`. Une nouvelle forme s'ajoute à `TRAITS`, puis à `features` ou `ends` dans `lib/people.mjs` |
| L'enfant du mode enfant | [`enfant.py`](enfant.py) | Le corps d'enfant de MakeHuman (CC0, 10 ans), 1,32 m, posé sur le squelette de tout le monde, et sa peau tirée de celle de Fanny : `python3 enfant.py ../../public/lanceur`, en quelques secondes, sans Blender. Mêmes sources que `perso.py`. Jamais un adulte rapetissé. Il n'est porté que par la place `kid` (`kids`, `lib/people.mjs`) |
| Les marques de la peau | [`marques.py`](marques.py) | Taches de rousseur, rides, rougeurs, bronzage, tatouages, pansement et cicatrice, dessinés ici dans une seule image, `marques.webp` : `python3 marques.py ../../public/lanceur`, en 12 secondes, sans Blender. Il écrit aussi où poser chaque dessin, à recopier dans `lib/marks.mjs`. |
| Les chaussures | [`chaussures.py`](chaussures.py) | À lacets, et les chaussettes |
| Coupes, barbes, chapeaux, lunettes | [`coiffes.py`](coiffes.py), [`planter.py`](planter.py), [`chapeaux.py`](chapeaux.py), [`couvrechefs.py`](couvrechefs.py) | La bibliothèque que tous les corps se partagent, sur la tête de l'homme de base. `planter.py` plante les mèches une par une et dessine leurs images |
| Coupes prises chez Mint | [`mint.py`](mint.py), [`mint.mjs`](mint.mjs) | Cale leur tête sur la nôtre, garde 11 000 à 15 000 triangles, et 890 à 2 200 de loin. Demande `scipy` et [meshoptimizer](https://github.com/zeux/meshoptimizer) 1.3 (MIT), hors du dépôt |
| Les gestes | [`geste.py`](geste.py), puis les mains vides dans `lib/lanceur.js` (`celebrate`, `fitDigits`) | 120 images par seconde : `tire` (debout), `aerien` (l'autre [style de tir](AERIEN.md)), `pointe` (accroupi), `gagne` (poings levés, baiser au public, clin d'œil), et `releve` (il se relève, la main dans le dos), qui ne sert qu'au film |
| La coupe | [`habits.py`](habits.py) | Le polo et le bermuda, taillés sur le corps |
| Le tissu | [`tissu.py`](tissu.py) | Le tombé, 60 images par seconde, avec les plis, les frottements et le poids |
| La couture | [`couture.py`](couture.py) | Col, boutons, ourlets, piqûres, écussons, nom du club |
| La version légère | [`alleger.py`](alleger.py) | Le tissu résumé en plis (24 pour le polo, 18 pour le bermuda), 30 images par seconde, des fichiers compressés |
| Les autres joueurs : la tête | [`crane.py`](crane.py), [`coiffer.py`](coiffer.py), [`chapeaux.py`](chapeaux.py), [`pieces.py`](pieces.py) | Sur le crâne de chacun : où commencent les cheveux, puis leur chapeau, bandeau, lunettes et créoles à eux |
| Les autres joueurs : le paquet | [`joueurs.py`](joueurs.py) | De combien bougent la peau, les habits et les chaussures de base, puis les pièces et les images de la personne |
| De loin | [`loin.mjs`](loin.mjs) | Une seconde liste de triangles, bien plus courte, sur les mêmes points : 11 700 au lieu de 48 400 pour la peau, les cheveux et les habits. Elle sert quand on le voit de dos ou de très loin |
| L'écran | [`scene/`](scene) | Les essais, le film et les captures du jeu |

```sh
python habits.py …                                  # voir l'en-tête de chaque fichier
python tissu.py habits tire                         # et pointe, gagne : trois à la fois, 5 à 9 minutes
python alleger.py plis tire habits travail 0/3      # chaque geste en plusieurs parts
python alleger.py fixe peau,pieces leger
python alleger.py images peau,pieces leger
python alleger.py paquet habits travail leger
python alleger.py jeu leger ../../public/lanceur    # ce que le jeu lit
node loin.mjs                                       # en tout dernier : le complète sur place
```

La bibliothèque de ce qui se porte sur la tête (10 secondes). Une nouvelle pièce s'ajoute aussi à `made`, dans `lib/coiffe.js` :

```sh
python3 art/lanceur/coiffes.py public/lanceur coupe-raie barbe-longue   # depuis la racine ; sans nom : tout
node art/lanceur/loin.mjs public/lanceur/coiffes
```

**Une coupe ou une barbe, ce sont des mèches plantées une à une** (`planter.py`), jamais une coque posée sur le crâne :

- chaque mèche est un ruban étroit qui pousse de la peau et suit le crâne dans le sens du peigne (`sens`), avec sa longueur, son volume et son désordre. Son image vient de `meches.webp` (cheveux) ou `barbe.webp` (barbes) ;
- à la lisière, les mèches sont plus fines, plus courtes et plus rares : c'est ce qui évite l'effet casque ;
- un duvet très court et la peau teintée ferment ce qui se voit entre les mèches. Les racines sont plus sombres ;
- la barbe laisse les lèvres libres et suit les mimiques du visage ;
- de loin, une coupe lourde ne garde qu'une mèche sur deux à six (`clairsemer`, `loin.mjs`).

Juger une tête de face, de trois quarts et de dos, en gros plan, puis dans une vraie partie (`scene/partie.mjs`) : l'image du jeu est transparente, et une barbe peut y changer de couleur.

Pour voir une tête : `scene/famille.html?gens=jo@raie%2Bcourte%2Bb3511f%2Bbob%2Bvue:tire:-3:1&vues=tete3&seul=1` (coupe, barbe, couleur, chapeau, lunettes).

Un autre joueur, une fois le corps de base fait (une minute environ) :

```sh
HABITS_N=1024 python couture.py habits gens/marius imprime:carreaux    # Marius seulement, et « fleurs » pour Zézette : leur bermuda à motif
export LANCEUR_FORME=marius PEAU_N=1024             # un nom de GENS ; le côté de l'image de sa peau
python peau.py gens/marius
python visage.py gens/marius
python coiffer.py gens/marius                       # son chapeau, ses lunettes
python joueurs.py peau leger gens/marius leger_gens # « peau » et « leger » : ceux de l'homme de base
unset LANCEUR_FORME
python alleger.py jeu leger_gens ../../public/lanceur
node loin.mjs ../../public/lanceur marius           # en tout dernier ; sans nom, tous les paquets
```

Après un changement, augmente le numéro de `files` dans `lib/lanceur.js` : les téléphones gardent ces fichiers un an.

### Retoucher un tir

`tire` et `aerien` se recalculent en 2 secondes, sans Blender, sans MakeHuman et sans refaire le tissu :

```sh
python3 art/lanceur/regestes.py             # relit les os dans public/lanceur, réécrit gestes.bin
python3 art/lanceur/regestes.py verifie     # avant de toucher aux courbes : geste.py redonne-t-il le geste du jeu ?
```

Les plis des habits restent ceux du tir simulé, instant par instant. Un corps bien plus plié, au-delà de 20° au bassin ou 55° aux genoux, fait passer le bermuda à travers le polo : regarde de trois quarts face, au plus bas. Le cochonnet emprunte le même geste (`armAt`, `swingOf`) : `tests/gesture.test.mjs` vérifie que sa main revient par le même chemin.

**Quand un geste bouge dans le temps**, reprends aussi les secondes écrites dans `lib/gesture.mjs` : le début, la visée et la fin de chaque geste, et ses trois moments forts.

### Ajouter un style de tir

Un vrai tir filmé devient un style : téléphone posé, corps entier, une seule personne dans l'image.

1. [GEM-X](https://github.com/NVlabs/GEM-X) (NVIDIA) en tire un mouvement en 3D, un `.npz`. Ni la vidéo, ni ce fichier ne vont dans le dépôt, ni le nom de la personne.
2. `python3 art/lanceur/capter.py phare tir.npz droite 69 57` en relève les angles dans `tirs.json`. Les deux nombres sont l'image du lâcher et celle du haut du balancier.
3. `python3 art/lanceur/regestes.py` écrit `public/lanceur/tirs/phare.bin` (35 Ko, chargé seulement par qui s'en sert). `capte` (`geste.py`) pose ces angles sur notre tir, qui garde les doigts, le regard, l'avant et l'après. Il règle le bras et le bassin, le moins possible, pour que la boule parte du même endroit.
4. Donne-lui son caractère dans `JEUX` (`geste.py`) : son rythme, sa visée, son bras libre et sa fin, que la vidéo coupe souvent. Une clé `None` rend la main à la capture ; ne touche ni au bras qui lance ni au corps autour du lâcher. Relance `regestes.py`.
5. Ajoute le style dans `profiles` (`lib/gesture-profiles.mjs`), son image dans `public/gestes`, et monte le numéro de `files` dans `lib/lanceur.js`.

Un pointeur se fait de la même façon, avec un nom qui commence par `point-` et son caractère dans `POINTS` au lieu de `JEUX` : ses clés, à l'heure du geste, tiennent aussi l'attente et la fin, et `droit` le met debout. Il va dans `pointers` (`lib/gesture-profiles.mjs`). `python3 art/lanceur/regestes.py point-grue` ne refait que lui. Ses images viennent des mêmes commandes que celles du tir, plus bas, avec `:pointe:-7:0:0:grue`, `montre=2.5` et l'image 180, dans `point-grue.webp`.

Le tissu n'est simulé que pour `tire`. Pour les autres styles, `regestes.py` lit les plis de `tire`, ou de `pointe` pour un pointeur accroupi, à l'instant où il est aussi penché (`tissu`), et [`manches.py`](manches.py) cherche les plis qui posent chaque manche autour de son bras.

### Les hauts à leur propre coupe

[`garde_robe.py`](garde_robe.py) taille un haut sur l'homme de base et le fait tomber en tissu, [`habiller.py`](habiller.py) le coud (col, côtes, capuche, boutons, matelassage), dessine son relief et écrit `public/lanceur/habits/<coupe>.bin`. Chaque point est tenu par trois points du polo et trois de la peau : le haut suit les autres corps et reprend les plis du polo (`lib/habit.js`). Il faut `bpy` ; l'en-tête de chaque fichier donne sa commande. Compter deux à trois minutes pour toutes. Les fichiers des polos s'appellent `polo-court` et `polo-long` : `polo` est déjà la pièce du corps, pour `loin.mjs`.

```sh
node loin.mjs ../../public/lanceur/habits           # en dernier : la version de loin
```

`zippe` est le tissu de `capuche`, cousu avec une fermeture. `chemise-longue` est `chemise` à manches longues. `polo-zip` est le tissu de `polo-court`. `gilet` se pose sur `tshirt`, comme la doudoune sur `sous` : il faut avoir simulé les deux.

`marcel` découvre les épaules, où le corps du jeu n'a pas de peau. `epaules` (`habiller.py`) l'ajoute au fichier : les mailles du corps de base qui manquent à `corps.bin`, plus deux rangs glissés dessous pour fermer les fentes. Elle porte la matière de la peau du joueur (`lib/lanceur.js`), et sa couleur vient d'un coin uni du haut du bras. Sous le tissu, elle rentre puis s'arrête : rien ne perce quand le bras se lève.

Les coutures et les bords se lissent après la simulation, sinon l'emmanchure fait des dents. Sur une manche, la hauteur du patron est la vraie place le long du bras : une bande se rejoint à la couture. Les manches tournent avec le bras par `rounded` (`lib/habit.js`), sinon elles se serrent en haut du bras levé. Le bas ne suit la cuisse qu'à moitié (`hung`), sinon il s'enroule autour d'elle chez un joueur accroupi.

### Les bas à leur propre coupe

[`bas.py`](bas.py) monte chaque jambe rang par rang autour du corps de base, puis la laisse tomber en tissu. [`habiller_bas.py`](habiller_bas.py) coud (ourlets, chevilles à côtes, poches), dessine le relief et écrit `public/lanceur/habits/bas-<coupe>.bin`. Une demi-minute pour toutes, sauf la jupe, plus longue.

```sh
LANCEUR_SANS_PACKS=1 python bas.py /tmp/bas                                            # toutes les coupes, simulées
LANCEUR_SANS_PACKS=1 python habiller_bas.py /tmp/bas ../../public/lanceur/habits       # cousues et rangées
node loin.mjs ../../public/lanceur/habits                                              # en dernier : la version de loin
```

Une jambe est une nappe ouverte à l'entrejambe : le côté est au milieu de sa feuille, droit, à l'échelle vraie. Une bande sur la couture ou un logo sur la cuisse se placent donc en mètres, depuis le côté et depuis le sol. Le vêtement léger est un point sur deux du vêtement simulé, les plis fins restent dans l'image de relief. Un bas est tenu par la peau seule, et la taille n'a pas d'ourlet : elle percerait sous le haut.

`jupe` est une cloche d'un seul tenant, cousue par `habiller_bas.py` avec `dessous`, un petit short : il faut les deux dans le dossier. Le haut du short bouge avec la jupe et se tient trois centimètres en dedans, sinon il la perce à la hanche.

### Les chaussures et les chaussettes

[`souliers.py`](souliers.py) monte chaque forme section par section autour du pied du corps de base, sans Blender ni simulation : dessus, semelle, languette, lacets, brides. Il dessine le relief et écrit `public/lanceur/habits/pieds-<forme>.bin` et `chaussette-<hauteur>.bin`.

```sh
LANCEUR_SANS_PACKS=1 python souliers.py ../../public/lanceur/habits            # toutes, ou seulement celles nommées ensuite
node loin.mjs ../../public/lanceur/habits                  # en dernier : la version de loin
```

Tout est en millimètres le long d'un pied droit : du talon à la pointe, vers l'autre pied, et vers le haut, la semelle 16 mm sous le zéro. La feuille a le pied droit en bas et le gauche au-dessus, aux mêmes places : les images de relief n'en gardent qu'une moitié. Une chaussure basse s'arrête sous la cheville. Une montante plus haute que `monte` percerait l'ourlet des pantalons.

### Les couvre-chefs et les lunettes

[`couvrechefs.py`](couvrechefs.py) et [`chapeaux.py`](chapeaux.py) les montent bande par bande autour du crâne de l'homme de base, et `coiffes.py` les écrit, sans couleur ni logo : une image pâle, un relief, et le `patron` dans l'entête du fichier, qui dit où est chaque bande sur la feuille (`nom=` dans `pieces.py`). `lib/peinture-tete.js` peint le modèle dessus.

```sh
python3 art/lanceur/coiffes.py public/lanceur chapeau-gavroche lunettes-etoile   # depuis la racine
node art/lanceur/loin.mjs public/lanceur/coiffes chapeau-gavroche,lunettes-etoile  # en dernier : la version de loin
```

Une casquette est faite trois fois, droite, à l'envers et de travers (`envers`, `travers`, `filetenvers`, `filettravers`), avec les images de la première (`prend`). Un chapeau à bord tout autour se dit dans `brimmed` (`lib/garde-robe-tete.mjs`) : les cheveux ne passent plus au-dessus.

## Voir le résultat

`scene/serveur.mjs` ouvre une page dans un Chrome sans fenêtre et range les images.

```sh
export THREE_DIR=…/node_modules/three LANCEUR_LEGER=…/leger
node scene/serveur.mjs 'essai.html?geste=tire&t=-3,0&vues=pied,profil&leger=1&base=/leger/&nom=x.png' images 720 960
node scene/serveur.mjs 'film.html' film 1080 1920             # le film du personnage ; ?tourne=1 pour le point
blender -b -P scene/monter.py -- film ../../public/sons film.mp4
node scene/serveur.mjs 'cout.html' images 1440 3120           # ce qu'il coûte à l'image
```

Dans les pages `leger`, l'homme de base n'a pas de cheveux : ils sont dans la bibliothèque. Pour les voir, `famille.html`.

Les joueurs côte à côte, dessinés par le code du jeu avec les fichiers de `public/lanceur` : `scene/famille.html`, dont les réglages sont en tête de [`famille.mjs`](scene/famille.mjs).

```sh
node scene/serveur.mjs 'famille.html?vues=pied,dos,tete&nom=famille.jpg' images 1800 1400
node scene/serveur.mjs 'famille.html?vues=bas&gens=:pointe:-1.9,marius:pointe:-1.9&nom=genoux.jpg' images 1800 700
```

Les images du choix du style, dans « Mon joueur » (`public/gestes`, une par style de `gestures`, `lib/gesture-profiles.mjs`), viennent de la même page. C'est l'image 146. À côté, son joueur tire en vrai (`lib/mirror.js`).

```sh
node scene/serveur.mjs 'famille.html?gens=:tire:-6.4:0:0,:tire:-6.4:0:0:aerien&seul=1&vues=profil&w=960&h=600&film=1&vol=1&lieu=port&tourne=1&images=146:147' images 960 600
ffmpeg -i images/pose146.jpg -vf "crop=480:600:0:0" -q:v 78 ../../public/gestes/classique.webp
ffmpeg -i images/pose146.jpg -vf "crop=480:600:480:0" -q:v 78 ../../public/gestes/aerien.webp
```

Les images de la ligne « Main libre » (`public/gestes/libre*.webp`) : `famille.html?gens=:tire:-0.8:0:-0.35,:tire:-0.8:0:-0.35:%2Bdos,:tire:-0.8:0:-0.35:%2Btendue&seul=1&vues=dos&lieu=port&tourne=1&montre=1.65&w=1440&h=600`, coupée en trois.

Deux autres outils montrent le jeu lui-même. Leur en-tête liste les réglages.

```sh
# Le vrai terrain du jeu, à la seconde voulue : chaque caméra, chaque écran, chaque moment fort, son propre lancer (moi)
node scene/serveur.mjs 'jeu.html?terrain=port&prises=tire:0:-0.7,pointe:1:0.1,victoire:0.7,moi:0:-0.2&ecrans=390x844x2,844x390x2&nom=x.jpg' images 390 844
# Une vraie partie entre ordis, pendant que `npm run dev -- --port 5190` tourne
node scene/partie.mjs images essai terrain=masters ecran=390x844x2 duree=16 pas=0.5
# La même, où une personne vise et arrête ses deux jauges au bon moment
node scene/partie.mjs images essai terrain=port moi=pointer duree=4 pas=0.1 attente=8 rendu=haute
# La même en triplette, où les cinq ordis passent ensuite dans le rond, chacun une fois
node scene/partie.mjs images essai terrain=port taille=3 moi=pointer tous=1 coups=2 duree=46 pas=1 attente=8 rendu=haute
# La même en vidéo, avec le son du jeu
node scene/partie.mjs images essai terrain=port moi=pointer duree=4 attente=8 rendu=haute ecran=400x864x1.5 film=1
blender -b --factory-startup -P scene/monter_jeu.py -- essai.mp4 6000 images/essai.film:0.1:5
# Tout son tour : elle lance le cochonnet au doigt, hésite entre deux lancers, déplace son repère, puis joue
node scene/partie.mjs images essai terrain=port mene=2 moi=pointer cochonnet=8 visee=fer duree=4 attente=8 rendu=haute ecran=400x864x1.5 film=1
# Sa fluidité, sans filmer, dans un Chrome qui a déjà ouvert le jeu : lancer deux fois la même commande
node scene/partie.mjs images essai terrain=port moi=pointer duree=3 attente=8 rendu=haute mesure=1 habitue=images/chrome
```

## Ce qu'il pèse

L'homme de base : 1,9 Mo pour les deux équipes (polo 537 Ko, bermuda 287 Ko, corps 240 Ko, gestes 157 Ko). 59 400 triangles de près, dont 18 200 pour les habits. 16 800 de dos.

| En plus, par joueur | Poids, images comprises | Triangles de près |
| --- | --- | --- |
| Marius | 389 Ko | 58 600 |
| Fanny | 281 Ko | 55 900 |
| Jo le Bar | 314 Ko | 56 000 |
| Zézette | 428 Ko | 59 100 |
| Tonton Jo | 301 Ko | 58 200 |
| Nine | 346 Ko | 59 100 |
| L'enfant | 126 Ko, sans sa coupe | Non mesuré |

Le jeu ne télécharge que ceux de la partie. Chacun garde environ 14 Mo de mémoire graphique.

Coût mesuré sur un PC portable, pas encore sur un téléphone :

- Le 26/12/2026, un autre joueur en grand à l'écran, sur la RTX 4070 (1440 × 3120) : 2,2 ms par image sans lui, 2,6 ms avec lui.
- Le 27/12/2026, le sien de dos pendant qu'on vise, sur la carte AMD intégrée (824 × 1830), bien plus lente : 23 à 24 ms au Vieux-Port, 28 ms au Pastaga Masters. Le jeu sans lui, avant d'être allégé en même temps, en prenait 27 et 27 à 30. Les autres joueurs, mesurés à la suite au Vieux-Port : 23,1 à 23,3 ms, contre 23,1 à 23,4 pour l'homme de base. Marius n'y est pas : un ordi ne vise jamais de dos.

Pour refaire la seconde mesure, ouvre `jeu.html` avec `cout=1`, puis avec `sans=1` en plus. Une seule à la fois, sinon les deux se ralentissent.

## Les adversaires du tournoi à deux

[Les 50 silhouettes et leurs portraits](tournoi-50.jpg) · [Six gestes à trois instants](tournoi-gestes.jpg)

1. Garder le nom et le corps de base de `lib/joueurs.mjs`. Dans `lib/cup-looks.mjs`, régler la taille en cm, l’âge indicatif, la carrure, la largeur du visage, la mâchoire, le nez, les pommettes, puis dans `heads` sa coupe, sa barbe, son chapeau et ses lunettes. Ses couleurs sont dans `lib/joueurs.mjs` : une seule (`hair`) pour les cheveux, la barbe et les sourcils. Les six personnages historiques gardent leurs volumes d’origine. Un même nom retrouve sa fiche après reprise.
2. Choisir parmi les sept gestes puis régler le rythme relatif, l’amplitude d’épaule en degrés et le dernier indicateur (1 pour gaucher, absent pour droitier). Le rythme décale le maximum de préparation. Les corrections du tronc et des bras s’effacent avant les échantillons du lâcher et reprennent après, sans consulter le résultat.
3. Vérifier avec `node --test tests/cup-looks.test.mjs`. Depuis la racine, après `npm ci`, lancer `node art/lanceur/portraits.mjs portraits-temp` avec Chrome, Node 24, Python et Pillow. Régler CHROME et PYTHON si nécessaire. Sous Linux sans GPU, définir CHROME_FLAGS à `--use-angle=swiftshader --enable-unsafe-swiftshader`. Pour réassembler les prises seules, lancer `python3 art/lanceur/planche.py portraits-temp`.
4. Contrôler les deux planches et `public/joueurs.webp` dans l’ordre du tournoi, puis ouvrir Multi → Tournoi à deux sur deux clients. Vérifier les deux mains, les lunettes, les vêtements et les changements de joueur pendant la mène.

Seul le studio invite ensemble les six bases. En jeu, `lib/people.mjs` conserve la sélection du tour. `lib/cup-shape.js` réemploie les positions par pièce au changement de personnage. Le squelette à 61 os et les clips de `lib/lanceur.js` restent communs. Les planches restent hors des fichiers publics du jeu.

`lib/cup-shape.js` corrige aussi les modèles au chargement, sans refaire les fichiers : la tête de Marius (-8,5 %) et de Zézette (-3,5 %) avec `fitHead`, l'ourlet du polo (3,5 cm plus haut) avec `fitHem`. Si ces modèles sont refaits, retire d'abord ces corrections, puis lance `node --test tests/proportions.test.mjs`.

### Visages et tenues du tournoi

[Galerie des portraits avec les six bases en tête](tournoi-visages.jpg)

Les six modèles historiques gardent leurs accessoires et leurs polos. Les autres combinent les reliefs du maillage issu de `perso.py` avec des corrections localisées dans `lib/cup-shape.js` autour des yeux, du nez, du menton et des pommettes. Les valeurs de `lib/cup-looks.mjs` suivent l'ordre stable du casting. Les corrections de visage s'appliquent aussi aux cils et aux sourcils. Le même profil règle la hauteur d'ourlet et choisit un des cinq empiècements de couleur du polo dans `lib/lanceur.js`. Les motifs utilisent les positions au repos pour suivre les plis et conserver les inscriptions.

Ce qu'ils ont sur la tête vient de la bibliothèque de [`coiffes.py`](coiffes.py).

[Comparaison sur les six bases](tournoi-comparaison.jpg) · [Contrôle mobile de La Foudre](tournoi-mobile.jpg)

Pour refaire la comparaison, donner en second argument de `planche.py` le dossier des anciennes prises. Le contrôle mobile utilise `scene/famille.html?gens=La%20Foudre:tire:-0.25:1&vues=trois,dos&w=390&h=844&lite=1`.
