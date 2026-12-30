# Marques et sponsors inventés du jeu

Fiche de chaque sponsor : métier, slogan, logo, couleurs, fichiers et endroits. La liste à jour pour le joueur est dans [GAMEPLAY.md](GAMEPLAY.md#marques-inventées). Prends ici une marque pour une sacoche, un vêtement ou un panneau, au lieu d'en dessiner une autre.

## Règles

- **Des parodies, à la façon de GTA** (Julian, 23 décembre 2026) : une marque connue, un détail changé, un clin d'œil à la pétanque. Jamais un vrai nom ni un vrai fichier de logo.
- **Respecte l'orthographe et les couleurs du tableau.** Ne redessine pas un logo qui existe déjà.
- **RICARREAU et VINOBOULIE sont des clins d'œil à un alcool** : ils restent hors du mode enfant et des parties où joue un enfant.
- **Avant de vendre un objet qui porte une parodie**, fais vérifier son nom et son logo : plus il ressemble au vrai, plus c'est risqué, surtout pour un alcool.
- **Chaque sponsor a un identifiant**, à reprendre tel quel dans le code, les fichiers et les futurs objets à débloquer ([#232](https://github.com/julfou7/pastaga_club/issues/232)). Il ne change plus une fois publié : c'est lui qu'une sauvegarde garderait.
- **Un nouveau sponsor** a sa ligne ici avant d'entrer dans le jeu : identifiant, nom, métier, slogan, couleurs, vu par un enfant ou non, endroits. Vérifie son nom sur le web.

## Les sponsors avec un logo

| Identifiant | Nom | Métier | Slogan | Vu par un enfant |
| --- | --- | --- | --- | --- |
| `obtus` | **OBTUS** | Fabricant de boules, l'équipementier du jeu | Aucun | Oui |
| `epique` | **L'ÉPIQUE** | Quotidien sportif | Aucun | Oui |
| `decathlong` | **DÉCATHLONG** | Magasin de sport, premier prix | Aucun | Oui |
| `cochonnou` | **COCHONNOU** | Saucisson | Aucun | Oui |
| `oranginette` | **ORANGINETTE** | Boisson à l'orange | Aucun | Oui |
| `ricarreau` | **RICARREAU** | Pastis | Aucun | **Non** : `navettes` prend la place de son panneau, le tout pourri celle de son cochonnet |
| `pastag-tv` | **PASTAG TV** | Chaîne de télé du club | Aucun | Oui |
| `saint-pastaga` | **SAINT-PASTAGA** | Fête de Carmaux et son concours de pétanque | Carmaux, sa fête, ses boules | Oui |
| `tchatche` | **TCHATCHE PIZZA** | Pizzeria de Carmaux | livrée tiède, racontée chaude | Oui |
| `vinoboulie` | **VINOBOULIE** | Vignerons du Tarn | les vignerons de la boule | **Non**, `kasse` prend sa place |
| `carreausserie` | **S·N CARREAUSSERIE** | Marchand de voitures près d'Albi | on prend la place de l'autre | Oui |

Les logos sont des images de 1 000 points de large, sur fond transparent, dans [marques](marques).

| Identifiant | Logo | Code | Couleurs | Où on le voit |
| --- | --- | --- | --- | --- |
| `obtus` | [obtus.png](marques/obtus.png) | `logo`, et l'ancien ovale `oldLogo` : `lib/obtus.mjs` | Jaune `#ffef12`, ou l'encre de l'objet | Boules, ronds, serviette, cochonnets, sacoche en toile, panneaux du Masters, bob de Tonton Jo |
| `epique` | [epique.png](marques/epique.png) | `drawEpique` : `lib/epique.mjs` | Rouge `#d8180f`, plaque `#f7f2e4` | Panneaux du Masters, cochonnet |
| `decathlong` | [decathlong.png](marques/decathlong.png) | `drawDecathlong` : `lib/brands.mjs` | Bleu `#3643ba` | Vieux-Port côté mairie, cochonnet, trousse, visière de Fanny |
| `cochonnou` | [cochonnou.png](marques/cochonnou.png) | `drawCochonnou`, logo rond `drawCochonnouRound` : `lib/brands.mjs` | Rouge `#d8232f`, jaune `#ffec1f` | Parc du Candou devant le pavillon, cochonnet |
| `oranginette` | [oranginette.png](marques/oranginette.png), [avec la bouteille](marques/oranginette-bouteille.png) | `drawOranginette`, `drawOranginetteFull` : `lib/brands.mjs` | Bleu nuit `#252c61`, blanc, orange `#f58a1f` | La Ciotat, mur du fond, cochonnet |
| `ricarreau` | [ricarreau.png](marques/ricarreau.png), [en largeur](marques/ricarreau-large.png), [la plaque seule](marques/ricarreau-plaque.png) | `drawRicarreauTall`, `drawRicarreau`, `drawPlate` : `lib/brands.mjs` | Bleu `#003a70`, blanc, soleil `#fbd000` | Vieux-Port côté port, cochonnet |
| `pastag-tv` | [pastag-tv.png](marques/pastag-tv.png) | `drawPastagTv` : `lib/brands.mjs` | Crème `#fff3d6`, jaune `#ffc907`, bleu `#0b67b2` | Panneaux du Masters |
| `saint-pastaga` | [saint-pastaga.png](marques/saint-pastaga.png) | [`panneaux.html`](../art/candou/panneaux/panneaux.html) | Rouge `#d3141f`, crème `#fff9ec`, bleu `#17377d` | Parc du Candou, au milieu devant les arcades |
| `tchatche` | [tchatche.png](marques/tchatche.png) | [`panneaux.html`](../art/candou/panneaux/panneaux.html) | Noir `#17171b`, rouge `#d0202e`, vert `#0c7a45` | Parc du Candou, des deux côtés |
| `vinoboulie` | [vinoboulie.png](marques/vinoboulie.png) | [`panneaux.html`](../art/candou/panneaux/panneaux.html) | Fond `#1b1a1d`, blanc, rose `#ff4b9d`. Lettres blanches : fond sombre obligatoire | Parc du Candou, devant le pavillon |
| `carreausserie` | [carreausserie.png](marques/carreausserie.png) | [`panneaux.html`](../art/candou/panneaux/panneaux.html) | Bleu `#17337d`, jaune `#ffc61a` | Parc du Candou, devant les arcades |

- Après un changement des sept premiers, relance `node scripts/marques.mjs`. Pour les quatre du parc du Candou, `node art/candou/panneaux/panneaux.mjs` ([mode d'emploi](../art/candou/README.md)).
- Sur les terrains, ils sont posés par `sponsor` (`lib/scenery.js`), ou par `barriers` (`lib/candou.js`) pour les quatre du parc du Candou : la liste des places est dans [GAMEPLAY.md](GAMEPLAY.md#marques-inventées), leur règle dans [MISE-EN-SCENE.md](MISE-EN-SCENE.md).
- **Sur les [joueurs](GAMEPLAY.md#chacun-sa-tête)**, brodées ou imprimées par [`art/lanceur`](../art/lanceur/README.md) à partir de ces images : OBTUS, en encre `#25304f`, sur le bob de Tonton Jo, et DÉCATHLONG sur la visière de Fanny. N'y mets ni RICARREAU, à cause de sa règle ci-dessus, ni une grande surface du rouge de COCHONNOU ou de l'orange d'ORANGINETTE : c'est presque la couleur des Fadas.

## Les marques de vêtements

Elles signent des habits, sans panneau ni place de sponsor pour l'instant. Logos dessinés par le code, dans `lib/marques-habits.mjs` (`drawBrand`). Noms cherchés sur le web le 30 décembre 2026 : aucune marque de sport ni de pétanque trouvée à ce nom.

| Identifiant | Nom | Métier | Slogan | Logo | Vu par un enfant | Où on la voit |
| --- | --- | --- | --- | --- | --- | --- |
| `emesse` | **ÉMESSE** | Fabricant de boules et de tenues, le rival d'OBTUS | On y va tous les dimanches | Un É fait de trois boules qui roulent, un cochonnet pour accent. Encre du vêtement | Oui | Sweat Émesse |
| `travers` | **TRAVERS** | Tenues de sport | Aucun | Le nom, souligné d'un trait qui part de travers vers un cochonnet | Oui | T-shirt |

OBTUS signe aussi la doudoune, et la fédération fictive FF PASTAGA (`lib/federation.mjs`) la veste Mistral et le sweat de la fédé.

## Les sponsors sans logo

Des enseignes de décor, toutes affichées aussi quand un enfant joue. Un nom et un slogan, peints dans l'image du décor par le fichier indiqué. Pour les changer, il faut refaire l'image dans Blender, sauf au parc du Candou : un panneau net, dessiné dans `art/candou/panneaux`, y couvre celui de l'image.

| Identifiant | Nom | Métier | Slogan | Fond, lettres | Terrain, endroit | Fichier |
| --- | --- | --- | --- | --- | --- | --- |
| `sardine` | **SARDINE TRANSPORTS** | Transport maritime | On bloque le port, pas votre colis | `#f2bd1d`, `#1d4f86` | Vieux-Port : bâche derrière le premier rond, drapeau. Maillots du public au Vieux-Port et à La Ciotat | `art/port/signs.py`, `art/public/maillot.py` |
| `anis-medisant` | **ANIS MÉDISANT** | Boisson anisée | Il délie les langues | `#23689f`, `#fff4d8` | Vieux-Port : drapeau. Sa bâche est sous DÉCATHLONG | `art/port/signs.py` |
| `grand-cagnard` | **LE GRAND CAGNARD** | Concours de pétanque du Vieux-Port | Ici, on finit toujours à l'ombre | `#c5402c`, `#fbeecb` | Vieux-Port : bâches des deux bouts, drapeau. C'est le nom du concours | `art/port/signs.py` |
| `glissade` | **SAVON LA GLISSADE** | Savonnerie | Lave tout, sauf une Fanny | `#f4efe2`, `#2a6b50` | Vieux-Port : bâche du fond | `art/port/signs.py` |
| `navettes` | **NAVETTES PEUT-ÊTRE** | Biscuits et navette du port | Des biscuits, quand on arrive | `#1f5f94`, `#fff4d8` | Vieux-Port : bâche du fond, cachée par RICARREAU sauf quand un enfant joue, et la navette à quai, LE PEUT-ÊTRE | `art/port/signs.py`, `art/port/boats.py` |
| `mauvais-perdants` | **BAR DES MAUVAIS PERDANTS** | Bar | | `#8e2f22`, `#f7e6bd` | Vieux-Port : enseigne du bar | `art/port/signs.py` |
| `grisou` | **COUP D'GRISOU** | Biscuiterie | le biscuit qui pète sous la dent | `#5b2418`, `#ffd35c` | Parc du Candou : barrière | `art/candou/panneaux/panneaux.html` |
| `kasse` | **VERRES KASSÉ** | Verrerie | fragile depuis toujours | `#0b5d56`, `#f6fffb` | Parc du Candou : à la place de VINOBOULIE quand un enfant joue | `art/candou/panneaux/panneaux.html` |
| `mineur` | **CHAUFFAGE LE MINEUR** | Chauffagiste | on va le chercher au fond | `#17191f`, `#ff8a3c` | Parc du Candou : barrière | `art/candou/panneaux/panneaux.html` |
| `terril` | **GARAGE DU TERRIL** | Garage | on remonte toujours la pente | `#f7f3e6`, `#1e4f8f` | Parc du Candou : barrière du coin, devant les arcades | `art/candou/panneaux/panneaux.html` |
| `galerie` | **BOULANGERIE LA GALERIE** | Boulangerie | des miches qui viennent du fond | `#c9222f`, `#fff6e6` | Parc du Candou : barrière | `art/candou/panneaux/panneaux.html` |
| `promo-lot` | **PROMO-LOT** | Promoteur immobilier | Le bonheur en série | `#fdf8ea`, `#d8402f` | Terrain vague : grand panneau du promoteur | `art/vague/signs.py` |
| `catousse` | **GARAGE ÇATOUSSE** | Garage | On répare, on sait pas quoi | `#f1c232`, `#23262b` | Terrain vague : panneau | `art/vague/signs.py` |
| `chantier-tanque` | **CHANTIER TANQUÉ** | Chantier naval | Des bateaux qui bougent pas | `#1f5f94`, `#fff4d8` | La Ciotat : mur de pierre | `art/ciotat/signs.py` |
| `but-nul` | **MUTUELLE DU BUT NUL** | Mutuelle | On rembourse les boules perdues | `#f7f2e6`, `#b03a5b` | La Ciotat : mur de pierre, cachée par ORANGINETTE | `art/ciotat/signs.py` |
| `arrivee-du-bus` | **CINÉ L'ARRIVÉE DU BUS** | Cinéma | Il a toujours du retard | `#26262c`, `#f2c84b` | La Ciotat : mur de pierre | `art/ciotat/signs.py` |
| `croute` | **BOULANGERIE LA CROÛTE** | Boulangerie | Du pain sur la planche | `#e9b44a`, `#5a2f1a` | La Ciotat : côté du terrain | `art/ciotat/signs.py` |
