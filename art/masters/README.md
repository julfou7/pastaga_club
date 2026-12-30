# La salle du Pastaga Masters, dans Blender

Ces scripts fabriquent le contenu de `public/masters`. Le jeu n'en a pas besoin pour tourner : on ne les relance que pour changer le décor.

Il faut Blender 5.3 installé, une carte graphique, et Python avec `pillow` et `numpy`. `run.py` lance un script dans Blender. Depuis `art/masters`, avec `blender` à la place du chemin complet du programme :

```sh
mkdir -p tex out
python signs.py                                                          # panneaux et écrans, vus par Blender
blender -b --factory-startup -P run.py -- bake.py court ground round     # sols et reflets
blender -b --factory-startup -P run.py -- bake.py gradins decor grill    # tribunes, mobilier, charpente
blender -b --factory-startup -P run.py -- ../candou/tone.py gradins grill --look Punchy --exposure 0 --clean
blender -b --factory-startup -P run.py -- ../candou/tone.py decor --look Punchy --exposure .7 --clean
blender -b --factory-startup -P run.py -- crowd.py                       # public des rangs du fond
blender -b --factory-startup -P run.py -- crowd.py mains                 # les mêmes, qui applaudissent
python web.py                                                            # images du jeu
python ../candou/pack.py gradins decor grill --to ../../public/masters/salle.bin   # formes du jeu
```

- `hall.py` décrit la salle, en mètres, dans le repère du terrain.
- `still.py` fait une image fixe pour juger la salle, sans son public.
- Le jeu dessine lui-même ce qu'affichent les écrans et les panneaux (`lib/masters.js`).
- Après un changement, augmenter le numéro de `files` dans `lib/masters.js`.
- Le grain du terrain (`gravillon.webp`) vient d'une photo de Poly Haven : [Gravel Floor 02](https://polyhaven.com/a/gravel_floor_02), licence CC0. Pour le refaire : `cd art/port && python gravel.py masters`.
- Tout le reste est modélisé ici, sans modèle, texture ni photo d'ailleurs. Les marques sont celles du jeu.
