# Le parc du Candou, dans Blender

Ces scripts fabriquent le contenu de `public/candou`. Le jeu n'en a pas besoin pour tourner : on ne les relance que pour changer le décor.

Il faut Python 3.13 et Blender en module : `pip install bpy==5.3.1 pillow numpy`. Sans carte graphique, compter environ une heure et demie de calcul.

```sh
cd art/candou && mkdir -p tex out
python banners.py                                   # les banderoles
python small.py && python turf.py                   # feuilles, fleurs, herbe
python crown.py                                     # place et lumière de chaque bouquet de feuilles
python bake.py ground                               # ombres au sol
python bake.py trunks                               # troncs
python bake.py built                                # pavillon, planches, barrières
python bake.py arcades                              # arcades, marches, tribune
python bake.py wood                                 # bois et immeuble du fond
python tone.py trunks built arcades                 # couleur × lumière
python web.py && python pack.py trunks built arcades  # fichiers du jeu
```

- `candou.py` et `arcades.py` décrivent le parc, en mètres, dans le repère du terrain. `kit.py` et `plane_tree.py` (platanes) servent à d'autres terrains.
- La forme de la pelouse, les lignes et la place de la petite tribune sont aussi dans `lib/candou.js` : à changer aux deux endroits.
- Après un changement, augmenter `version` dans `lib/candou.js`.
- Tout est modélisé ici, sans modèle ni texture d'ailleurs, sauf le grain du sable, tiré de `public/sand.webp`.

## Les panneaux des barrières

Dessinés à part, pour rester nets de près. Ils couvrent ceux de l'image. Après un changement de `panneaux/panneaux.html` :

```sh
node art/candou/panneaux/panneaux.mjs POLICES   # écrit public/candou/panneaux.webp
```

`POLICES` : un dossier avec Pacifico, Kaushan Script, Racing Sans One, `Quicksand.ttf` et `Nunito.ttf`, tirées de github.com/google/fonts (licence OFL). Si l'image change après une mise en ligne, change aussi le numéro de `files` dans `lib/candou.js`.
