# Le lanceur

Un joueur de pétanque en 3D : un corps neutre, une tenue faite de pièces séparées et des gestes calculés. Ce dossier le fabrique et range dans `public/lanceur` les seuls fichiers que le jeu lit. Dans le jeu, il est dessiné par [`lib/lanceur.js`](../../lib/lanceur.js). Quand on le voit : [GAMEPLAY.md](../../docs/GAMEPLAY.md#le-lanceur) et [MISE-EN-SCENE.md](../../docs/MISE-EN-SCENE.md#lanceur). Le suivi est dans l'issue #396 de l'ancien dépôt, les idées pour plus tard dans l'issue [#22](https://github.com/julfou7/pastaga_club/issues/22). **Les pièces à faire pour « Mon perso »** : [PERSO-3D.md](../../docs/PERSO-3D.md).

## Ce qui est pensé pour la suite

- **Le corps est un modèle de base** : un homme d'une quarantaine d'années, de corpulence moyenne. `GENS` dans [`perso.py`](perso.py) décrit une personne avec quelques réglages (âge, poids, muscles, taille). Un « papé » y est déjà. La variable `LANCEUR_FORME` choisit la personne.
- **Tout le monde partage les mêmes os et les mêmes gestes.** Un geste est écrit avec des angles, des appuis et un regard, jamais avec des positions : il s'adapte à une autre corpulence sans être refait.
- **Chaque pièce est à part** : peau, yeux, dents, cils, sourcils, cheveux, chaussures, chaussettes, polo, bermuda. Une casquette ou une autre tenue s'ajoute sans toucher au corps.
- **La couleur de l'équipe est un réglage**, pas une image. Seuls le nom et l'écusson du club ont leur image.

## Les sources

Tout est libre et sans obligation. Les fichiers d'origine ne sont pas dans le dépôt (`art/public/sources` est ignoré par git).

| Source | Ce qui sert | Licence |
| --- | --- | --- |
| [MakeHuman / MPFB2](https://github.com/makehumancommunity/mpfb2), données copiées dans [Anny](https://github.com/naver/anny) | Le corps, ses os, ses réglages d'âge et de corpulence | CC0. Le code d'Anny (Apache 2.0) ne sert pas |
| Paquets de la communauté MakeHuman : `skins02`, `eyebrows01`, `eyelashes01`, `bodyparts05`, `nose01`, `ears01`, `hands01`, `faceunits01`, `makehuman_system_assets` | Photos de peau, sourcils, cils, formes du visage et des mains, mimiques | CC0 |
| MakeHuman, `teeth_base` et `tongue01` | Les dents et la langue, pour ses cris de joie | CC0, écrit dans l'en-tête des deux fichiers |
| Lilita One | « Les Cigales » et « Les Fadas » dans le dos : la police du jeu | OFL |

**À ne pas utiliser** : ces fichiers des paquets ci-dessus portent une licence AGPL dans leur en-tête. Ce sont les barbes et moustaches de `bodyparts05` (`faun_beard`, `beard_sigmund`, `beardviking`, `moustacheviking`, `scruffy_beard`), `nose01/jujube_greek_statue_nose.target` et `skins02/rehmanpolanski_skin_viking_tattoos`.

Les gestes sont mesurés sur des vidéos de joueurs, sans rien en copier : voir [GESTE.md](GESTE.md). Les habits, les chaussures, les cheveux, les écussons et les motifs du tissu sont dessinés ici. Le personnage ne ressemble à personne en particulier et ne porte aucune vraie marque.

## La fabrication

Python 3.13 avec `numpy` et `pillow`. Les dossiers de travail sont hors du dépôt.

| Étape | Fichier | Ce qu'elle fait |
| --- | --- | --- |
| Le corps | [`corps.py`](corps.py), [`squelette.py`](squelette.py), [`sculpte.py`](sculpte.py) | La forme choisie dans `GENS`, 61 os, des articulations qui ne s'écrasent pas |
| La peau | [`peau.py`](peau.py), [`texture.py`](texture.py), [`visage.py`](visage.py) | Le maillage allégé, une seule image pour tout le corps, le relief, les dents, les mimiques |
| Les cheveux, les chaussures | [`cheveux.py`](cheveux.py), [`chaussures.py`](chaussures.py) | Une calotte et des mèches ; chaussures à lacets et chaussettes |
| Les gestes | [`geste.py`](geste.py) | 120 images par seconde : `tire` (debout), `pointe` (accroupi), `gagne` (poings levés, baiser au public, clin d'œil), et `releve` (il se relève, la main dans le dos), qui ne sert qu'au film |
| La coupe | [`habits.py`](habits.py) | Le polo et le bermuda, taillés sur le corps |
| Le tissu | [`tissu.py`](tissu.py) | Le tombé, 60 images par seconde, avec les plis, les frottements et le poids |
| La couture | [`couture.py`](couture.py) | Col, boutons, ourlets, piqûres, écussons, nom du club |
| La version légère | [`alleger.py`](alleger.py) | Le tissu résumé en plis (24 pour le polo, 18 pour le bermuda), 30 images par seconde, des fichiers compressés |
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

Après un changement, augmente le numéro de `files` dans `lib/lanceur.js` : les téléphones gardent ces fichiers un an.

**Quand un geste bouge dans le temps**, reprends aussi les secondes écrites dans `lib/gesture.mjs` : le début, la visée et la fin de chaque geste, et ses trois moments forts.

## Voir le résultat

`scene/serveur.mjs` ouvre une page dans un Chrome sans fenêtre et range les images.

```sh
export THREE_DIR=…/node_modules/three LANCEUR_LEGER=…/leger
node scene/serveur.mjs 'essai.html?geste=tire&t=-3,0&vues=pied,profil&leger=1&base=/leger/&nom=x.png' images 720 960
node scene/serveur.mjs 'film.html' film 1080 1920             # le film du personnage ; ?tourne=1 pour le point
blender -b -P scene/monter.py -- film ../../public/sons film.mp4
node scene/serveur.mjs 'cout.html' images 1440 3120           # ce qu'il coûte à l'image
```

Deux outils montrent le jeu lui-même. Leur en-tête liste les réglages.

```sh
# Le vrai terrain du jeu, à la seconde voulue : chaque caméra, chaque écran, chaque moment fort, son propre lancer (moi)
node scene/serveur.mjs 'jeu.html?terrain=port&prises=tire:0:-0.7,pointe:1:0.1,victoire:0.7,moi:0:-0.2&ecrans=390x844x2,844x390x2&nom=x.jpg' images 390 844
# Une vraie partie entre ordis, pendant que `npm run dev -- --port 5190` tourne
node scene/partie.mjs images essai terrain=masters ecran=390x844x2 duree=16 pas=0.5
# La même, où une personne vise et arrête ses deux jauges au bon moment
node scene/partie.mjs images essai terrain=port moi=pointer duree=4 pas=0.1 attente=8 rendu=haute
# La même en vidéo, avec le son du jeu
node scene/partie.mjs images essai terrain=port moi=pointer duree=4 attente=8 rendu=haute ecran=400x864x1.5 film=1
blender -b --factory-startup -P scene/monter_jeu.py -- essai.mp4 6000 images/essai.film:0.1:5
# Tout son tour : elle lance le cochonnet au doigt, hésite entre deux lancers, déplace son repère, puis joue
node scene/partie.mjs images essai terrain=port mene=2 moi=pointer cochonnet=8 visee=fer duree=4 attente=8 rendu=haute ecran=400x864x1.5 film=1
# Sa fluidité, sans filmer, dans un Chrome qui a déjà ouvert le jeu : lancer deux fois la même commande
node scene/partie.mjs images essai terrain=port moi=pointer duree=3 attente=8 rendu=haute mesure=1 habitue=images/chrome
```

## Ce qu'il pèse

1,87 Mo pour une équipe, 1,90 Mo pour les deux (polo 537 Ko, bermuda 287 Ko, corps 238 Ko, gestes 157 Ko). 59 000 triangles de près, dont 18 000 pour les habits. 16 700 de dos.

Coût mesuré sur un PC portable, pas encore sur un téléphone :

- Le 26/12/2026, un autre joueur en grand à l'écran, sur la RTX 4070 (1440 × 3120) : 2,2 ms par image sans lui, 2,6 ms avec lui.
- Le 27/12/2026, le sien de dos pendant qu'on vise, sur la carte AMD intégrée (824 × 1830), bien plus lente : 23 à 24 ms au Vieux-Port, 28 ms au Pastaga Masters. Le jeu sans lui, avant d'être allégé en même temps, en prenait 27 et 27 à 30.

Pour refaire la seconde mesure, ouvre `jeu.html` avec `cout=1`, puis avec `sans=1` en plus. Une seule à la fois, sinon les deux se ralentissent.
