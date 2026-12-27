# Le boulodrome de La Ciotat, dans Blender

Ces scripts fabriquent le contenu de `public/ciotat`. Le jeu n'en a pas besoin pour tourner : on ne les relance que pour changer le décor.

Il faut Python 3.13 et Blender en module : `pip install bpy==5.3.1 pillow numpy`. Sans carte graphique, compter environ une heure de calcul.

```sh
cd art/ciotat && mkdir -p tex out
python signs.py                                      # panneaux et enseignes
python crown.py                                      # place et lumière de chaque bouquet de feuilles
python bake.py court ground && python bake.py trunks # sols, puis troncs
python bake.py wall && python bake.py bar            # côté du mur, puis côté du bar
python bake.py scooters                              # scooters, avec leurs reflets
python bord.py                                       # chaises, table, radio, et leur ombre au sol
python bake.py around                                # maisons et arbres autour
python ../candou/tone.py trunks wall bar scooters bord --look Punchy --exposure .62   # couleur × lumière
python web.py                                        # images du jeu
python ../candou/pack.py trunks wall bar scooters --to ../../public/ciotat/boulodrome.bin   # formes du jeu
python ../candou/pack.py bord --to ../../public/ciotat/bord.bin
```

- `scooter.py` modélise un scooter et gare les quatre de l'abri.
- `ciotat.py` décrit le lieu, en mètres, dans le repère du terrain. Les platanes et les outils viennent de `art/candou`, les matières et les maisons de `art/port`.
- Les feuilles et la gravette autour du terrain sont les images du parc du Candou et du Vieux-Port.
- Après un changement, augmenter le numéro de `files` dans `lib/ciotat.js`.
- Le grain du terrain (`stabilise.webp`) vient d'une photo de Poly Haven : [Gravel Floor 04](https://polyhaven.com/a/gravel_floor_04), licence CC0. Pour le refaire : `cd art/port && python gravel.py ciotat`.
- `bord.py` télécharge trois modèles de Poly Haven, licence CC0 ([chaise](https://polyhaven.com/a/plastic_monobloc_chair_01), [table et chaises](https://polyhaven.com/a/outdoor_table_chair_set_01), [radio](https://polyhaven.com/a/boombox)), les allège et les pose. `python bord.py still` en donne trois images d'essai. Pour ne refaire qu'eux : `bord.py`, puis `tone.py`, `web.py bord shadow-full-0` et `pack.py` sur `bord`. L'ombre s'ajoute à `sol.webp` : repars d'un `sol.webp` sans elle, sinon elle compte deux fois.
- Tout le reste est modélisé ici, sans modèle, texture ni photo d'ailleurs. Les marques sont inventées.
