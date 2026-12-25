# Le public, dans Blender

Ces scripts fabriquent `public/gens` : les personnes autour du terrain. Le jeu n'en a pas besoin pour tourner. On les relance pour ajouter ou changer quelqu'un.

## Ajouter une personne

Une personne est une recette dans `gens.py` : âge, corpulence, taille, visage (`traits`), peau, cheveux, barbe, chapeau, lunettes, vêtements, objet et attitude. Ajoute la recette, relance les deux commandes ci-dessous, change `version` dans `lib/gens.js`, puis place la personne dans `people` (`lib/candou.js`, `lib/port.js`, `lib/vague.js`, `lib/ciotat.js`).

## Changer les habits d'un lieu

Les personnes sont les mêmes partout. `TENUES` (`gens.py`) dit ce que chacune porte ailleurs qu'au Candou : `rene@marseille` est René en maillot, avec le même visage et les mêmes gestes. `None` enlève un vêtement. Le motif des maillots est dans `maillot.py` : sponsor et écusson inventés, jamais ceux d'un vrai club.

Les personnes sont inventées. Ne reproduis jamais un visage pris sur une photo.

## Lancer

Il faut Python 3.13 et Blender en module : `pip install bpy==5.3.1 pillow numpy`.

```sh
cd art/public && mkdir -p sources/anny sources/ara3d-data
pip download anny==0.6.2 --no-deps -d /tmp/anny && unzip -q /tmp/anny/anny-*.whl -d sources/anny
curl -s https://registry.npmjs.org/ara3d-data/-/ara3d-data-1.4.0.tgz | tar xz -C sources/ara3d-data
FILS=4 python fabrique.py out rene josette   # environ deux minutes par personne
python assemble.py out ../../public/gens     # quelques secondes, il faut toutes les personnes dans out

# Les mêmes, habillées pour Marseille.
python fabrique.py out rene@marseille josette@marseille
python assemble.py out ../../public/gens marseille
```

| Fichier | Rôle |
| --- | --- |
| `corps.py` | L'homme et la femme de base, et tout ce qui les fait varier |
| `atelier.py` | Tissus, vêtements coupés sur le corps puis tombés par simulation, chapeaux, lunettes |
| `personne.py` | D'une recette à une personne habillée |
| `objets.py` | Verres, éventail, boule, canne, téléphone, chaise pliante |
| `maillot.py` | Le faux sponsor et le faux écusson des maillots |
| `pose.py` | Attitudes : les mains se posent sur ce corps-là, mince ou fort |
| `fabrique.py` | Allège, peint depuis le modèle complet les couleurs, le relief et l'ombre des plis, calcule les attitudes |
| `assemble.py` | Réunit tout le monde dans les fichiers du jeu |

## Licence

Seules les **données** de MakeHuman sont utilisées : corps, formes, squelette, peaux, cheveux, chaussures. Elles sont sous [CC0 1.0](https://static.makehumancommunity.org/about/license.html), donc utilisables dans un jeu commercial sans mention. Elles sont prises dans deux paquets qui les redistribuent, `anny` (PyPI) et `ara3d-data` (npm). Leur code n'est pas utilisé. Les vêtements, chapeaux et objets sont faits ici. Vérifie la licence avant d'ajouter une autre source.
