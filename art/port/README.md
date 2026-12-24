# Le Vieux-Port, dans Blender

Ces scripts fabriquent le contenu de `public/port`, de jour et la nuit. Le jeu n'en a pas besoin pour tourner : on ne les relance que pour changer le décor.

Il faut Python 3.13 et Blender en module : `pip install bpy==5.3.1 pillow numpy`. Sans carte graphique, compter environ une heure de calcul.

```sh
cd art/port && mkdir -p tex
python signs.py                                      # les bâches et les enseignes
python crown.py                                      # aiguilles des pins
for part in "court ground" "trunks stands" "props bout round" "far" "town"; do
  python bake.py $part                               # de jour, dans out/
  NIGHT=1 python bake.py $part                       # la nuit, dans out-night/
done
python ../candou/tone.py trunks stands props bout --look Punchy --exposure .55                           # couleur × lumière
python ../candou/tone.py trunks stands props bout --look Punchy --exposure .55 --out out-night/ --bare out/ --clean
python web.py                                        # images du jeu
python ../candou/pack.py trunks stands props bout --to ../../public/port/quai.bin   # formes du jeu
```

- `port.py` décrit le lieu, en mètres, dans le repère du terrain, avec `harbour.py` (maisons, bateaux, basilique), `pine.py` (pins parasols) et `matters.py` (matières). Les outils communs sont dans `art/candou`.
- `cityhall.py` décrit l'autre bout, derrière le premier rond : la tribune (`bout`) et la ville (`town`).
- `NIGHT=1` change seulement l'éclairage : les formes et les places sont les mêmes.
- La place des tribunes et des projecteurs est aussi dans `lib/port.js` : à changer aux deux endroits.
- Après un changement, augmenter le numéro de `files` dans `lib/port.js`.
- `still.py` rend une image fixe, avec des mannequins dans les tribunes, pour juger le décor : voir l'exemple en tête du fichier. `grade.py` donne les couleurs finales, aux images fixes comme à celles du jeu.
- Tout est modélisé ici, sans modèle, texture ni photo d'ailleurs. Les marques sont inventées.
