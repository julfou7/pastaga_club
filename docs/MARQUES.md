# Marques inventées du jeu

Fiche technique des marques : fichiers, couleurs et endroits. La liste à jour pour le joueur est dans [GAMEPLAY.md](GAMEPLAY.md#marques-inventées). Prends ici une marque pour une sacoche, un vêtement ou un panneau, au lieu d'en dessiner une autre.

## Règles

- **Des parodies, à la façon de GTA** (Julian, 23 décembre 2026) : une marque connue, un détail changé, un clin d'œil à la pétanque. Jamais un vrai nom ni un vrai fichier de logo.
- **Respecte l'orthographe et les couleurs du tableau.** Ne redessine pas un logo qui existe déjà.
- **RICARREAU et VINOBOULIE sont des clins d'œil à un alcool** : ils restent hors du mode enfant et des parties où joue un enfant.
- **Avant de vendre un objet qui porte une parodie**, fais vérifier son nom et son logo : plus il ressemble au vrai, plus c'est risqué, surtout pour un alcool.

## Les logos

Images de 1 000 points de large, sur fond transparent, dans [marques](marques). Elles viennent du code : après un changement, relance `node scripts/marques.mjs`.

| Marque | Logo | Code | Couleurs |
| --- | --- | --- | --- |
| **OBTUS** | [obtus.png](marques/obtus.png) | `logo`, et l'ancien ovale `oldLogo` : `lib/obtus.mjs` | Jaune `#ffef12`, ou l'encre de l'objet |
| **L'ÉPIQUE** | [epique.png](marques/epique.png) | `drawEpique` : `lib/epique.mjs` | Rouge `#d8180f`, plaque `#f7f2e4` |
| **DÉCATHLONG** | [decathlong.png](marques/decathlong.png) | `drawDecathlong` : `lib/brands.mjs` | Bleu `#3643ba` |
| **COCHONNOU** | [cochonnou.png](marques/cochonnou.png) | `drawCochonnou`, logo rond `drawCochonnouRound` : `lib/brands.mjs` | Rouge `#d8232f`, jaune `#ffec1f` |
| **ORANGINETTE** | [oranginette.png](marques/oranginette.png), [avec la bouteille](marques/oranginette-bouteille.png) | `drawOranginette`, `drawOranginetteFull` : `lib/brands.mjs` | Bleu nuit `#252c61`, blanc, orange `#f58a1f` |
| **RICARREAU** | [ricarreau.png](marques/ricarreau.png), [en largeur](marques/ricarreau-large.png), [la plaque seule](marques/ricarreau-plaque.png) | `drawRicarreauTall`, `drawRicarreau`, `drawPlate` : `lib/brands.mjs` | Bleu `#003a70`, blanc, soleil `#fbd000` |
| **PASTAG TV** | [pastag-tv.png](marques/pastag-tv.png) | `drawPastagTv` : `lib/brands.mjs` | Crème `#fff3d6`, jaune `#ffc907`, bleu `#0b67b2` |

Quatre autres logos, clins d'œil à Carmaux et au Tarn (Julian, 30 décembre 2026), n'existent que sur les barrières du parc du Candou. Ils sont dessinés dans [`art/candou/panneaux`](../art/candou/panneaux/panneaux.html) et réunis dans `public/candou/panneaux.webp` :

| Marque | Couleurs |
| --- | --- |
| **SAINT-PASTAGA** | Rouge `#d3141f`, crème `#fff9ec`, bleu `#17377d` |
| **TCHATCHE PIZZA** | Noir `#17171b`, rouge `#d0202e`, vert `#0c7a45` |
| **VINOBOULIE** | Fond `#1b1a1d`, blanc, rose `#ff4b9d` |
| **S·N CARREAUSSERIE** | Bleu `#17337d`, jaune `#ffc61a` |

Sur les terrains, les autres sont posés par `sponsor` (`lib/scenery.js`) : la liste des places est dans [GAMEPLAY.md](GAMEPLAY.md#marques-inventées), leur règle dans [MISE-EN-SCENE.md](MISE-EN-SCENE.md).

**Sur les [joueurs](GAMEPLAY.md#chacun-sa-tête)**, brodées ou imprimées par [`art/lanceur`](../art/lanceur/README.md) à partir de ces images : OBTUS, en encre `#25304f`, sur le bob de Tonton Jo, et DÉCATHLONG sur la visière de Fanny. N'y mets ni RICARREAU, à cause de sa règle ci-dessus, ni une grande surface du rouge de COCHONNOU ou de l'orange d'ORANGINETTE : c'est presque la couleur des Fadas.

## Les enseignes des décors

Sans logo : un nom et un slogan, peints dans l'image du décor par le fichier indiqué. Pour les changer, il faut refaire l'image dans Blender, sauf au parc du Candou : un panneau net, dessiné dans `art/candou/panneaux`, y couvre celui de l'image.

| Marque | Slogan | Fond, lettres | Terrain, endroit | Fichier |
| --- | --- | --- | --- | --- |
| **SARDINE TRANSPORTS** | On bloque le port, pas votre colis | `#f2bd1d`, `#1d4f86` | Vieux-Port : bâche derrière le premier rond, drapeau. Maillots du public au Vieux-Port et à La Ciotat | `art/port/signs.py`, `art/public/maillot.py` |
| **ANIS MÉDISANT** | Il délie les langues | `#23689f`, `#fff4d8` | Vieux-Port : drapeau. Sa bâche est sous DÉCATHLONG | `art/port/signs.py` |
| **LE GRAND CAGNARD** | Ici, on finit toujours à l'ombre | `#c5402c`, `#fbeecb` | Vieux-Port : bâches des deux bouts, drapeau. C'est le nom du concours | `art/port/signs.py` |
| **SAVON LA GLISSADE** | Lave tout, sauf une Fanny | `#f4efe2`, `#2a6b50` | Vieux-Port : bâche du fond | `art/port/signs.py` |
| **NAVETTES PEUT-ÊTRE** | Des biscuits, quand on arrive | `#1f5f94`, `#fff4d8` | Vieux-Port : bâche du fond, cachée par RICARREAU, et la navette à quai, LE PEUT-ÊTRE | `art/port/signs.py`, `art/port/boats.py` |
| **BAR DES MAUVAIS PERDANTS** | | `#8e2f22`, `#f7e6bd` | Vieux-Port : enseigne du bar | `art/port/signs.py` |
| **COUP D'GRISOU** | le biscuit qui pète sous la dent | `#5b2418`, `#ffd35c` | Parc du Candou : barrière | `art/candou/panneaux/panneaux.html` |
| **VERRES KASSÉ** | fragile depuis toujours | `#0b5d56`, `#f6fffb` | Parc du Candou : à la place de VINOBOULIE quand un enfant joue | `art/candou/panneaux/panneaux.html` |
| **CHAUFFAGE LE MINEUR** | on va le chercher au fond | `#17191f`, `#ff8a3c` | Parc du Candou : barrière | `art/candou/panneaux/panneaux.html` |
| **GARAGE DU TERRIL** | on remonte toujours la pente | `#f7f3e6`, `#1e4f8f` | Parc du Candou : barrière du coin, devant les arcades | `art/candou/panneaux/panneaux.html` |
| **BOULANGERIE LA GALERIE** | des miches qui viennent du fond | `#c9222f`, `#fff6e6` | Parc du Candou : barrière | `art/candou/panneaux/panneaux.html` |
| **PROMO-LOT** | Le bonheur en série | `#fdf8ea`, `#d8402f` | Terrain vague : grand panneau du promoteur | `art/vague/signs.py` |
| **GARAGE ÇATOUSSE** | On répare, on sait pas quoi | `#f1c232`, `#23262b` | Terrain vague : panneau | `art/vague/signs.py` |
| **CHANTIER TANQUÉ** | Des bateaux qui bougent pas | `#1f5f94`, `#fff4d8` | La Ciotat : mur de pierre | `art/ciotat/signs.py` |
| **MUTUELLE DU BUT NUL** | On rembourse les boules perdues | `#f7f2e6`, `#b03a5b` | La Ciotat : mur de pierre, cachée par ORANGINETTE | `art/ciotat/signs.py` |
| **CINÉ L'ARRIVÉE DU BUS** | Il a toujours du retard | `#26262c`, `#f2c84b` | La Ciotat : mur de pierre | `art/ciotat/signs.py` |
| **BOULANGERIE LA CROÛTE** | Du pain sur la planche | `#e9b44a`, `#5a2f1a` | La Ciotat : côté du terrain | `art/ciotat/signs.py` |
