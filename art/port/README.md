# Le Vieux-Port, dans Blender

Ces scripts fabriquent le contenu de `public/port`, de jour et la nuit. Le jeu n'en a pas besoin pour tourner : on ne les relance que pour changer le décor.

Il faut Python 3.13 et Blender en module : `pip install bpy==5.3.1 pillow numpy`. Sans carte graphique, compter environ une heure de calcul.

```sh
cd art/port && mkdir -p tex
python signs.py                                      # les bâches et les enseignes
python crown.py                                      # aiguilles des pins
for part in "court ground" "trunks stands" "props boats bout round" "far" "sides" "town"; do
  python bake.py $part                               # de jour, dans out/
  NIGHT=1 python bake.py $part                       # la nuit, dans out-night/
done
python ../candou/tone.py trunks stands props boats bout --look Punchy --exposure .55                           # couleur × lumière
python ../candou/tone.py trunks stands props boats bout --look Punchy --exposure .55 --out out-night/ --bare out/ --clean
python web.py                                        # images du jeu
python ../candou/pack.py trunks stands props boats bout --to ../../public/port/quai.bin   # formes du jeu
```

- `port.py` décrit le lieu, en mètres, dans le repère du terrain, avec `harbour.py` (maisons, basilique), `boats.py` (bateaux et navette), `quays.py` (murs, marché, terrasses, passants, voitures et pontons), `pine.py` (pins parasols) et `matters.py` (matières). Les outils communs sont dans `art/candou`.
- `cityhall.py` décrit l'autre bout, derrière le premier rond : la tribune (`bout`) et la ville (`town`).
- La nuit seule se recalcule sans le jour : `NIGHT=1 python bake.py ...` peint aussi la couleur nue si `out/` est vide. Dans ce cas, donner `--bare out-night/` ou rien à `tone.py`, puis à `web.py` les noms à refaire (`court ground front right left town back round trunks stands props boats bout`). `quai.bin` ne change pas.
- Les ampoules des bateaux sont dans l'image du lointain (`party`, dans `port.py`). Celles au-dessus de la piste sont dessinées par le jeu (`lib/lanterns.js`) ; Blender ne calcule que leur lumière.
- `sides` calcule les deux côtés, à droite et à gauche. De jour, deux fois : sous le soleil du bassin et sous celui de la ville. `web.py` passe de l'un à l'autre, pour que rien ne se voie aux raccords.
- Pour ne refaire qu'une partie des formes, par exemple les bateaux : `bake.py boats`, `tone.py boats`, `web.py boats`, puis `pack.py boats --keep`, qui garde les autres telles quelles dans `quai.bin`.
- `NIGHT=1` change seulement l'éclairage : les formes et les places sont les mêmes.
- La place des tribunes et des projecteurs est aussi dans `lib/port.js` : à changer aux deux endroits.
- Après un changement, augmenter le numéro de `files` dans `lib/port.js`.
- `still.py` rend une image fixe, avec des mannequins dans les tribunes, pour juger le décor : voir l'exemple en tête du fichier. `grade.py` donne les couleurs finales, aux images fixes comme à celles du jeu.
- `python gravel.py port` refait le gravier de la piste (`gravillon.webp`), de jour comme de nuit. Il n'a pas besoin de Blender. Le même script fait le sol du terrain vague, de La Ciotat et du Pastaga Masters. La photo du Vieux-Port vient de Poly Haven : [Gravelly Sand](https://polyhaven.com/a/gravelly_sand), licence [CC0](https://polyhaven.com/license), qui n'impose aucune mention. Le script la télécharge dans `tex/`, efface brindilles, fleurs et gros cailloux, puis y peint le relief sous le soleil du jeu. Copier la moyenne qu'il affiche dans le fichier du terrain, dans `lib`. `gravier.webp`, calculé par `web.py`, sert encore autour du terrain à La Ciotat et au terrain vague.
- Tout le reste est modélisé ici, sans modèle, texture ni photo d'ailleurs. Les marques sont inventées.
