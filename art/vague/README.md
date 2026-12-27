# Le terrain vague, dans Blender

Ces scripts fabriquent le contenu de `public/vague`. Le jeu n'en a pas besoin pour tourner : on ne les relance que pour changer le décor.

Il faut Python 3.13 et Blender en module : `pip install bpy==5.3.1 pillow numpy`. Sans carte graphique, compter environ une heure de calcul.

```sh
cd art/vague && mkdir -p tex
python signs.py                                      # les panneaux
python crown.py                                      # feuilles et herbes
for part in "court ground" around trunks props works; do python bake.py $part; done
python ../candou/tone.py trunks props works --look Punchy --exposure .62    # couleur × lumière
python web.py                                        # images du jeu
python ../candou/pack.py trunks props works --to ../../public/vague/terrain.bin   # formes du jeu
```

- `vague.py` décrit le lieu, en mètres, dans le repère du terrain, avec `estate.py` (pavillons) et `objects.py` (pelleteuse, caravane, canapé…). Les outils communs sont dans `art/candou`, les matières et la couleur finale dans `art/port`.
- `zones.py` dit où le sol est dur ou mou. Autour du terrain, c'est définitif. Sur le terrain, ses zones ne servent qu'aux images fixes : dans le jeu, elles sont tirées à chaque partie (`lib/ground.mjs`). `bake.py` fait donc trois images du terrain : ordinaire, tout dur, tout mou.
- Après un changement, augmenter le numéro de `files` dans `lib/vague.js`.
- `still.py` rend une image fixe, pour juger le décor : voir l'exemple en tête du fichier.
- Le grain du terrain (`terre.webp`) vient d'une photo de Poly Haven : [Brown Mud Dry](https://polyhaven.com/a/brown_mud_dry), licence CC0. Pour le refaire : `cd art/port && python gravel.py vague`.
- Tout le reste est modélisé ici, sans modèle, texture ni photo d'ailleurs. Les marques sont inventées.
