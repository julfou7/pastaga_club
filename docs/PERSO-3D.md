# Le personnage : ce que la 3D doit fournir

Le menu « Mon perso » ([`app/Perso.jsx`](../app/Perso.jsx)) propose toutes les variantes ci-dessous. Il ne contient aucun modèle : à la place du personnage, il montre une silhouette en pointillés. Ce document s'adresse à la personne ou à l'agent qui fait la 3D. La liste vient de [`lib/perso.mjs`](../lib/perso.mjs), qui fait foi.

## Ce que le menu donne

Un objet `look` complet : un nom de variante par emplacement.

```js
{ base: "homme", carrure: "moyen", taille: "moyen", age: "adulte", peau: "p3", coupe: "court", cheveux: "chatain", haut: "polo", bas: "bermuda", bascol: "sable", chapeau: "aucun", … }
```

- `groups[emplacement].options[variante].color` donne la couleur exacte d'une teinte.
- L'appareil ne garde que ce qui diffère du départ (`shortLook`). `lookOf` rend toujours un objet complet : une variante inconnue ou pas encore gagnée redevient celle de départ.
- **Ne renomme jamais un emplacement ni une variante** : les appareils les gardent. On peut en ajouter.

## Ce que le menu attend

1. Un module qui dessine le personnage dans une zone de l'écran, sur fond transparent, avec trois actions : montrer un `look`, regarder de près l'emplacement choisi (la tête pour le nez, les pieds pour les chaussures), et tout libérer à la fermeture. Il remplace `Stage` dans `app/Perso.jsx`, qui lui passe déjà `look` et `group`.
2. Le personnage en pied, debout, au repos, que le doigt fait tourner.
3. Un changement visible en moins d'une demi-seconde. Le menu fait essayer les pièces, même celles qui restent à gagner.
4. Le même `look` dans une partie, pour chaque joueur. Le jeu ne télécharge que les pièces portées.

## Règles

- **La couleur de l'équipe se lit au premier regard.** Tous les hauts sont à la couleur de l'équipe : une seule teinte à changer, comme le polo aujourd'hui. Les autres vêtements n'ont ni le bleu ni l'orange des équipes.
- Chaque vêtement va à toutes les carrures, toutes les tailles et aux deux bases. Les gestes ne changent pas.
- Chaque coupe a une version aplatie sous un chapeau. Le bandana et la visière laissent voir le reste des cheveux.
- Une barbe a sa propre teinte (`poils`), qui sert aussi aux sourcils.
- `jean` garde son bleu délavé : sa teinte `bascol` est ignorée. De même, `paille`, `canotier` et `couronne` ignorent `chapeaucol`.
- Aucun avantage en jeu : la taille et la carrure ne changent ni la hauteur du lâcher, ni la trajectoire, ni la vue.
- Pas de vraie marque, de vrai club ni de vraie personne. Sources libres, licence notée.

## Par quoi commencer

1. `base`, `peau`, `carrure`, `age`, puis `coupe` et `barbe` : ce sont elles qui rendent chacun reconnaissable.
2. Les tenues libres : trois hauts, quatre bas, deux paires de chaussures, la casquette, le bob, les lunettes de vue.
3. Les pièces à gagner, des niveaux 2 à 5 d'abord.
4. `taille`, le détail du visage, puis les gestes de victoire.

Une variante pas encore modélisée peut rester dans la liste pendant les essais. Avant la mise en ligne, on cache celles qui manquent.

## La liste

### Corps

| Emplacement | Variante | Nom affiché | Obtention |
| --- | --- | --- | --- |
| `base` | `homme` (départ) | Homme | libre |
| `base` | `femme` | Femme | libre |
| `carrure` | `sec` | Sec comme un sarment | libre |
| `carrure` | `mince` | Mince | libre |
| `carrure` | `moyen` (départ) | Moyenne | libre |
| `carrure` | `costaud` | Costaud | libre |
| `carrure` | `gourmand` | Bon vivant | libre |
| `taille` | `petit` | Petit format | libre |
| `taille` | `moyen` (départ) | Moyenne | libre |
| `taille` | `grand` | Grande perche | libre |
| `age` | `jeune` | La vingtaine | libre |
| `age` | `adulte` (départ) | La quarantaine | libre |
| `age` | `ancien` | Papé ou mamé | libre |
| `peau` | `p1` | Porcelaine `#f8dccb` | libre |
| `peau` | `p2` | Claire `#f2c9ae` | libre |
| `peau` | `p3` (départ) | Dorée `#e3ad87` | libre |
| `peau` | `p4` | Hâlée `#cf9468` | libre |
| `peau` | `p5` | Mate `#b67a4e` | libre |
| `peau` | `p6` | Ambrée `#9a6039` | libre |
| `peau` | `p7` | Brune `#7b4a2c` | libre |
| `peau` | `p8` | Foncée `#5c3520` | libre |
| `peau` | `p9` | Ébène `#412618` | libre |
| `peau` | `p10` | Coup de soleil `#e8897a` | libre |

### Visage

| Emplacement | Variante | Nom affiché | Obtention |
| --- | --- | --- | --- |
| `tete` | `ovale` (départ) | Ovale | libre |
| `tete` | `ronde` | Ronde | libre |
| `tete` | `carree` | Carrée | libre |
| `tete` | `longue` | Longue | libre |
| `tete` | `coeur` | En cœur | libre |
| `yeux` | `amande` (départ) | En amande | libre |
| `yeux` | `ronds` | Ronds | libre |
| `yeux` | `tombants` | Tombants | libre |
| `yeux` | `plisses` | Plissés | libre |
| `yeux` | `brides` | Bridés | libre |
| `sourcils` | `droits` (départ) | Droits | libre |
| `sourcils` | `fins` | Fins | libre |
| `sourcils` | `arques` | Arqués | libre |
| `sourcils` | `epais` | Épais | libre |
| `sourcils` | `broussaille` | En broussaille | libre |
| `sourcils` | `mono` | Monosourcil | libre |
| `nez` | `droit` (départ) | Droit | libre |
| `nez` | `retrousse` | Retroussé | libre |
| `nez` | `long` | Long | libre |
| `nez` | `aquilin` | Aquilin | libre |
| `nez` | `large` | Large | libre |
| `nez` | `patate` | En patate | libre |
| `bouche` | `moyenne` (départ) | Moyenne | libre |
| `bouche` | `fine` | Fine | libre |
| `bouche` | `pleine` | Pleine | libre |
| `bouche` | `large` | Large | libre |
| `bouche` | `coin` | En coin | libre |
| `oreilles` | `moyennes` (départ) | Moyennes | libre |
| `oreilles` | `petites` | Petites | libre |
| `oreilles` | `grandes` | Bien décollées | libre |
| `signe` | `aucun` (départ) | Aucun | libre |
| `signe` | `rousseur` | Taches de rousseur | libre |
| `signe` | `grain` | Grain de beauté | libre |
| `signe` | `rides` | Rides du sourire | libre |
| `signe` | `joues` | Joues rouges | libre |
| `signe` | `cicatrice` | Cicatrice | libre |

### Cheveux

| Emplacement | Variante | Nom affiché | Obtention |
| --- | --- | --- | --- |
| `coupe` | `court` (départ) | Courte | libre |
| `coupe` | `rase` | Rasée | libre |
| `coupe` | `brosse` | En brosse | libre |
| `coupe` | `raie` | Raie sur le côté | libre |
| `coupe` | `banane` | Banane | libre |
| `coupe` | `boucles` | Bouclée | libre |
| `coupe` | `afro` | Afro | libre |
| `coupe` | `locks` | Locks | libre |
| `coupe` | `mulet` | Nuque longue | libre |
| `coupe` | `couronne` | Couronne de papé | libre |
| `coupe` | `chauve` | Crâne poli | libre |
| `coupe` | `carre` | Carré | libre |
| `coupe` | `long` | Longue | libre |
| `coupe` | `queue` | Queue de cheval | libre |
| `coupe` | `chignon` | Chignon | libre |
| `coupe` | `tresse` | Tresse | libre |
| `barbe` | `aucune` (départ) | Rasé de près | libre |
| `barbe` | `jours` | Trois jours | libre |
| `barbe` | `courte` | Courte | libre |
| `barbe` | `longue` | Longue | libre |
| `barbe` | `bouc` | Bouc | libre |
| `barbe` | `moustache` | Moustache | libre |
| `barbe` | `guidon` | Guidon | libre |
| `barbe` | `gauloise` | Gauloise | libre |
| `barbe` | `pattes` | Rouflaquettes | libre |

### Tenue

| Emplacement | Variante | Nom affiché | Obtention |
| --- | --- | --- | --- |
| `haut` | `polo` (départ) | Polo du club | libre |
| `haut` | `tshirt` | T-shirt | libre |
| `haut` | `marcel` | Marcel | libre |
| `haut` | `mariniere` | Marinière | niveau 2 |
| `haut` | `chemise` | Chemise du dimanche | niveau 3 |
| `haut` | `fleurs` | Chemise à fleurs | niveau 5 |
| `haut` | `travail` | Veste de travail | niveau 8 de la campagne de tir |
| `haut` | `survet` | Survêtement de champion | 25 victoires en multi |
| `haut` | `retro` | Maillot rétro | 30 réussis aux 100 défis |
| `haut` | `costume` | Costume de finale | 100 victoires en multi |
| `haut` | `peignoir` | Peignoir de boxeur | bientôt |
| `bas` | `bermuda` (départ) | Bermuda | libre |
| `bas` | `short` | Short | libre |
| `bas` | `jean` | Jean | libre |
| `bas` | `jupe` | Jupe | libre |
| `bas` | `toile` | Pantalon de toile | niveau 2 |
| `bas` | `bain` | Short de bain | niveau 3 |
| `bas` | `survet` | Bas de survêtement | 10 victoires en multi |
| `bas` | `velours` | Velours de papé | 10 réussis aux 100 défis |
| `pieds` | `baskets` (départ) | Baskets | libre |
| `pieds` | `espadrilles` | Espadrilles | libre |
| `pieds` | `claquettes` | Claquettes | niveau 2 |
| `pieds` | `mocassins` | Mocassins | niveau 4 |
| `pieds` | `sandales` | Sandales de curé | niveau 6 |
| `pieds` | `charentaises` | Charentaises | 7 jours de défi |
| `pieds` | `palmes` | Palmes | bientôt |
| `chaussettes` | `basses` (départ) | Basses | libre |
| `chaussettes` | `aucune` | Sans | libre |
| `chaussettes` | `hautes` | Remontées | libre |
| `chaussettes` | `rayees` | Rayées | niveau 3 |
| `chaussettes` | `depareillees` | Dépareillées | 3 jours de défi |

### Accessoires

| Emplacement | Variante | Nom affiché | Obtention |
| --- | --- | --- | --- |
| `chapeau` | `aucun` (départ) | Tête nue | libre |
| `chapeau` | `casquette` | Casquette | libre |
| `chapeau` | `bob` | Bob | libre |
| `chapeau` | `beret` | Béret | niveau 2 |
| `chapeau` | `paille` | Chapeau de paille | niveau 4 |
| `chapeau` | `visiere` | Visière | niveau 4 de la campagne de tir |
| `chapeau` | `bandana` | Bandana | niveau 6 |
| `chapeau` | `canotier` | Canotier | 20 réussis aux 100 défis |
| `chapeau` | `capeline` | Capeline | 10 victoires en multi |
| `chapeau` | `helice` | Casquette à hélice | 14 jours de défi |
| `chapeau` | `couronne` | Couronne du roi du carreau | niveau 24 de la campagne de tir |
| `lunettes` | `aucune` (départ) | Sans | libre |
| `lunettes` | `vue` | De vue | libre |
| `lunettes` | `rondes` | Rondes | niveau 2 |
| `lunettes` | `soleil` | De soleil | niveau 3 |
| `lunettes` | `aviateur` | Aviateur | niveau 12 de la campagne de tir |
| `lunettes` | `coeur` | En cœur | 21 jours de défi |
| `lunettes` | `plongee` | Masque de plongée | bientôt |
| `cou` | `aucun` (départ) | Rien | libre |
| `cou` | `serviette` | Serviette | niveau 3 |
| `cou` | `foulard` | Foulard | niveau 5 |
| `cou` | `sifflet` | Sifflet d’arbitre | 50 réussis aux 100 défis |
| `cou` | `chaine` | Chaîne en or | 50 victoires en multi |
| `cou` | `medaille` | Médaille de Fanny | niveau 8 |
| `poignet` | `aucun` (départ) | Rien | libre |
| `poignet` | `bracelet` | Bracelet brésilien | libre |
| `poignet` | `eponge` | Bandeau éponge | niveau 4 |
| `poignet` | `montre` | Montre | niveau 5 |
| `poignet` | `or` | Montre en or | 75 victoires en multi |
| `ceinture` | `aucun` (départ) | Rien | libre |
| `ceinture` | `chiffon` | Chiffonnette | libre |
| `ceinture` | `banane` | Banane | niveau 4 |
| `ceinture` | `metre` | Mètre | niveau 7 |
| `ceinture` | `aimant` | Ramasse-boules | niveau 16 de la campagne de tir |
| `ceinture` | `sacoche` | Sacoche en cuir | 25 victoires en multi |

### Attitude

| Emplacement | Variante | Nom affiché | Obtention |
| --- | --- | --- | --- |
| `humeur` | `souriant` (départ) | Souriant | libre |
| `humeur` | `concentre` | Concentré | libre |
| `humeur` | `ronchon` | Ronchon | libre |
| `humeur` | `malin` | Malin | libre |
| `victoire` | `poings` (départ) | Poings levés | libre |
| `victoire` | `baiser` | Baiser au public | libre |
| `victoire` | `danse` | Petite danse | niveau 5 |
| `victoire` | `glissade` | Glissade à genoux | 50 victoires en multi |
| `victoire` | `sieste` | Sieste | 30 jours de défi |
| `victoire` | `trompette` | Trompette de Fanny | 100 réussis aux 100 défis |

### Couleurs

| Emplacement | Teinte de | Couleurs |
| --- | --- | --- |
| `regard` | `yeux` | `noir` `#1d1411`, `brun` `#5b3720`, `noisette` `#94682f`, `vert` `#5f8a4a`, `bleu` `#3f83b8`, `gris` `#8296a3` |
| `cheveux` | `coupe` | `noir` `#1b1716`, `brun` `#3d2619`, `chatain` `#74513a`, `miel` `#a97a41`, `blond` `#dcb364`, `roux` `#b3511f`, `sel` `#7d7a78`, `blanc` `#e9e5dc`, `mer` `#2a8fb8`, `rose` `#e06a9a` |
| `poils` | `barbe` | `noir` `#1b1716`, `brun` `#3d2619`, `chatain` `#74513a`, `miel` `#a97a41`, `blond` `#dcb364`, `roux` `#b3511f`, `sel` `#7d7a78`, `blanc` `#e9e5dc`, `mer` `#2a8fb8`, `rose` `#e06a9a` |
| `bascol` | `bas` | `sable` `#c8b48a`, `ecru` `#efe6cf`, `kaki` `#6f7350`, `marine` `#25304f`, `gris` `#8b8f94`, `noir` `#26262a`, `tomette` `#8f4436`, `lavande` `#9a86c0`, `menthe` `#5db58d`, `citron` `#e9c93a` |
| `piedscol` | `pieds` | `sable` `#c8b48a`, `ecru` `#efe6cf`, `kaki` `#6f7350`, `marine` `#25304f`, `gris` `#8b8f94`, `noir` `#26262a`, `tomette` `#8f4436`, `lavande` `#9a86c0`, `menthe` `#5db58d`, `citron` `#e9c93a` |
| `chausscol` | `chaussettes` | `sable` `#c8b48a`, `ecru` `#efe6cf`, `kaki` `#6f7350`, `marine` `#25304f`, `gris` `#8b8f94`, `noir` `#26262a`, `tomette` `#8f4436`, `lavande` `#9a86c0`, `menthe` `#5db58d`, `citron` `#e9c93a` |
| `chapeaucol` | `chapeau` | `sable` `#c8b48a`, `ecru` `#efe6cf`, `kaki` `#6f7350`, `marine` `#25304f`, `gris` `#8b8f94`, `noir` `#26262a`, `tomette` `#8f4436`, `lavande` `#9a86c0`, `menthe` `#5db58d`, `citron` `#e9c93a` |
| `lunettescol` | `lunettes` | `sable` `#c8b48a`, `ecru` `#efe6cf`, `kaki` `#6f7350`, `marine` `#25304f`, `gris` `#8b8f94`, `noir` `#26262a`, `tomette` `#8f4436`, `lavande` `#9a86c0`, `menthe` `#5db58d`, `citron` `#e9c93a` |
