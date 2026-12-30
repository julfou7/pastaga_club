# Le gaucher aérien

Un style de tir à choisir dans « Mon joueur », étape « Style ». Seul le lanceur local l'utilise, et l'entraînement le montre toujours. `/?geste=aerien` l'essaie sans rien enregistrer.

## Comment il est fait

- **Un geste à lui**, `aerien` dans [`geste.py`](geste.py), écrit pour un droitier : le jeu le retourne en miroir, inscriptions du polo remises à l'endroit. Il prend la place de `tire` (`clip`, `lib/gesture-profiles.mjs`), avec **les mêmes instants et le même lâcher** : la caméra, le poing du carreau, la trajectoire et la durée du tour ne changent pas.
- **Ce qui le distingue du classique** ([mesures](GESTE.md#ce-que-font-les-deux-tirs-du-jeu)) : pas de bras tendu à la visée, il est ramassé, la boule basse devant lui. La main monte plus haut que sa tête derrière lui, l'autre bras se replie dans le dos, les épaules tournent, puis il se déplie d'un coup et finit grand, le bras au ciel, sur la pointe du pied arrière.
- **Au point**, c'est le geste de tout le monde, en miroir. **Au cochonnet** aussi : le petit balancier commun, qui suit le doigt (`styleOf`).
- **Ses habitudes** restent dans `lib/gesture-profiles.mjs` : le souffle sur la main pendant l'attente (`ritual`), une fois sur trois, et la tension après un dernier tir à deux points d'écart ou moins (`reaction`).
- **À l'entraînement**, une seule boule : l'autre main est vide (`empty`), les doigts détendus, et c'est elle qui monte à la bouche.
- **Pendant ses jauges**, le premier appui lance l'armé, à partir de `prepareFrom`. Il attend bras en haut la deuxième validation. Les 460 dernières millisecondes restent sur l'horloge du jeu. Sans animations, l'armé est désactivé.

Pour le retoucher : change `aerien` dans `geste.py`, puis lance `python3 art/lanceur/regestes.py` ([README](README.md#retoucher-un-tir)).

## Lecture des images

Fichier fourni, 25 images/s. Mesures visuelles approximatives dans le plan de l’image, angles du bras depuis la verticale descendante. Aucun extrait ni son de la référence dans les fichiers.

- 00:52, mise en place, bras bas. La caméra coupe avant le lancer.
- 02:17,5 à 02:18,0, profil du côté lanceur. Au sommet, le poignet est environ 20 à 30° au-dessus de l’horizontale arrière. Le buste penche vers la cible, les genoux restent souples. Redressement amorcé avant la coupe.
- 13:23,4 à 13:23,64 et 13:43,92 à 13:44,16, profil opposé. Sur ces deux passages, le bras lanceur passe sous l’épaule vers 13:23,48 et 13:44,00 puis remonte devant en environ quatre images. Le bras libre remonte derrière. La main est floue ou masquée, la séparation exacte de la boule reste incertaine.
- 00:37, de face, retour de la main vers l’intérieur. Vers 13:26, expiration visible après le tir. Les mimiques de tension et le souffle avant la visée restent des propositions d’animation.

Les films et planches `aerien*` et `preparation-*` de ce dossier montrent les essais de décembre 2026, avant ce geste.
