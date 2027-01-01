# Le personnage en 3D : tout ce qu'il faut pour le faire et le brancher

Pour la personne ou l'agent qui fait la 3D. Ce document se suffit à lui-même. Le suivi, étape par étape, est dans l'issue [#49](https://github.com/julfou7/pastaga_club/issues/49).

- **Ce qui existe** : les étapes Corps, Visage, Tête, Tenue et Flocage de « Mon joueur » ([`app/Player.jsx`](../app/Player.jsx)), ouvert à tous depuis le 30 décembre 2026, avec [le personnage de la partie](#dans-le-menu) au-dessus des choix. Et sept joueurs en 3D dans le rond, l'homme de base et les six ordis ([`lib/people.mjs`](../lib/people.mjs), [`lib/lanceur.js`](../lib/lanceur.js), [`art/lanceur`](../art/lanceur/README.md)). Leurs cheveux, barbes, chapeaux et lunettes sont [déjà des pièces de la liste](#les-pièces-qui-existent-déjà).
- **Ce qui manque** : les pièces à compléter dans [l’inventaire](VESTIAIRE-INVENTAIRE.md).
- **La liste fait foi dans [`lib/perso.mjs`](../lib/perso.mjs)** : 513 variantes, 115 couleurs et [30 réglages fins](#les-réglages-fins). Un test vérifie que ce document les nomme toutes.

![Le menu sur téléphone](perso-menu.jpg)

Toutes les pièces, avec leur nom dans le code. Ces dessins les nomment, ils ne fixent pas le style du modèle : le jeu est réaliste, avec de l'humour ([MISE-EN-SCENE.md](MISE-EN-SCENE.md#lanceur)).

![Toutes les pièces](perso-pieces.jpg)

Les numéros d'issues inférieurs à 100 sont ceux de ce dépôt. Les plus grands, dans les autres documents et le code, viennent de l'ancien : #592 est devenue [#38](https://github.com/julfou7/pastaga_club/issues/38), #124 [#22](https://github.com/julfou7/pastaga_club/issues/22), #593 [#39](https://github.com/julfou7/pastaga_club/issues/39), #604 [#44](https://github.com/julfou7/pastaga_club/issues/44).

## Voir le menu et l'essayer

- **Sur un téléphone** : ouvre https://pastaga-club.julianfouillade.workers.dev/?essai=perso. Le menu s'ouvre tout de suite. Sinon : « Mon joueur », sur l'accueil.
- **En local** : `npm ci`, `npm run db:local`, `npm run dev`, puis http://localhost:5173/?essai=perso.
- **Essayer une pièce fermée** : la toucher suffit, `Stage` la reçoit. Pour la porter en partie, dans la console, avant de recharger : `localStorage.setItem("pc-kept", '["haut:costume","chapeau:helice"]')`. Fais-le sans compte Google connecté, sinon la pièce reste acquise au compte. Une pièce « bientôt » s'ouvre de la même façon, hors ligne seulement.
- **Remettre à neuf** : `localStorage.removeItem("pc-perso")` et `localStorage.removeItem("pc-kept")`.
- **Image d'attente** : `portrait()` dans `lib/mirror.js` dessine le perso en pied, comme à la première image de l'écran, et `lib/portrait.mjs` la garde dans `pc-portrait` avec ce qu'elle montre (perso, boule, rond). Pour revoir la silhouette : `localStorage.removeItem("pc-portrait")`.

## Ce que le menu donne : un `look`

Un nom de variante par emplacement, toujours complet dans le menu :

```js
{ base: "homme", carrure: "moyen", taille: "moyen", age: "adulte", peau: "p3", coupe: "court", cheveux: "chatain", haut: "polo", bas: "bermuda", bascol: "sable", chapeau: "aucun", … }
```

- `groups[emplacement].options[variante].color` donne la couleur exacte d'une teinte. `groups[emplacement].tint` donne l'emplacement de couleur qui teinte une pièce : `bas` → `bascol`.
- L'appareil garde seulement ce qui diffère du départ, dans `pc-perso`. En ligne, c'est aussi ce que contient `g.players[i].perso`. Il peut manquer : ordi, enfant, jeu ouvert avant une mise à jour. Pour le rendre complet : `{ ...usual, ...g.players[i].perso }`.
- **Ne renomme jamais un emplacement ni une variante** : les appareils les gardent. On peut en ajouter, dans `lib/perso.mjs` et dans la liste ci-dessous, avec un dessin dans `app/PersoIcons.jsx`.

## Brancher la 3D

### Dans le menu

`Stage`, en haut de `app/Player.jsx`, donne `look` (pièce essayée comprise) et `row` (l'emplacement en cours) à [`lib/mirror.js`](../lib/mirror.js), qui dessine le personnage avec `createThrower`, habillé par `figureFor` (`lib/people.mjs`), comme en partie. **Une pièce branchée dans `figureFor` et `lib/lanceur.js` se voit donc aux deux endroits** : retire-la alors de `missing`. `framing`, dans `lib/mirror.js`, dit ce que l'on voit de près. Ce qu'il fait, et doit garder :

1. charger son module à la demande (`import()`), comme `Showcase` dans `app/Collection.jsx` pour les boules, et garder la silhouette si WebGL manque ;
2. dessiner sur le même fond que la page (`backdrop`, une copie de celui de `.perso`), car les cheveux se fondent dans ce qui est derrière eux ; le personnage debout et en entier dans la zone, qui change de taille selon l'écran ;
3. le faire tourner sous le doigt, et cadrer de près selon `group` : la tête pour le nez, les pieds pour les chaussures ;
4. montrer un changement en moins d'une demi-seconde, sauf un autre corps la première fois sur un téléphone, téléchargé et préparé à la demande (#400) ;
5. dessiner avec 2 points d'image par point d'écran au plus, puis moins si l'appareil ne suit pas (`steps`, `lib/pace.mjs`), et 30 fois par seconde au plus tant qu'il respire seulement, rien quand la page est cachée, et tout libérer à la fermeture (géométries, matières, images, contexte WebGL).

Les deux nouvelles paires de chaussures s’inspectent pied par pied, sans remplacer la rotation au doigt.

### En partie

- `createThrower` (`lib/lanceur.js`) dessine un seul joueur à la fois dans le rond, et `copy` en fait des copies légères pour [ceux du bord](MISE-EN-SCENE.md#les-joueurs-au-bord). `dress(team, name)` lui donne la couleur de son équipe et le corps de `name`, l'un de ceux de `lib/people.mjs`, ou de l'homme de base si `name` est vide : le perso arrive déjà ici, traduit par `dressOf` (`lib/people.mjs`) : `tint` (couleurs, dont `peau`) et `look` (`height` en cm, `coiffe` avec coupe, barbe, chapeau, lunettes et leurs couleurs). `invite(names)` télécharge des corps, `groom([{ name, look }])` ce qu'ils ont sur la tête, `has(name, look)` dit si l'un d'eux est prêt.
- Dans `lib/court.js`, `render.pose({ gesture, t, yaw, team, name })` est appelé quatre fois, dans `celebrate`, `cast`, `ready` et `tossed`. `who` y est le numéro du joueur : `state.g.players[who].perso`.
- Seules les pièces portées dans la partie se téléchargent. Aujourd'hui, `packs`, `colours` et `reliefs` chargent l'homme de base en entier, puis chaque autre joueur de la partie (`personsOf`) a un seul paquet, qui dit aussi ce qu'il ne porte pas (`sans`).
- **Il n'arrête jamais l'image** : il se prépare par petits morceaux (`breathe`, `prepare`), jamais pendant une jauge ni un lancer.
- Une pièce pas encore arrivée ne retarde personne : montre celle de départ.
- Les ordis n'ont pas de `perso` : chacun a [sa tête à lui](GAMEPLAY.md#chacun-sa-tête), fabriquée d'avance ([#38](https://github.com/julfou7/pastaga_club/issues/38)). Une personne sans `perso` en a un [tiré de son prénom](GAMEPLAY.md#un-perso-pour-chacun).

### Ouvrir aux joueurs

Tout se règle en haut de `lib/perso.mjs` :

- **`missing`** : la liste des variantes qui ne changent rien en 3D, par exemple `"haut:peignoir"`, ou une ligne entière sauf son départ, `"haut"`. Un test la compare à ce que dessine `figureFor`. Quand `ready` est à `true`, elles disparaissent du menu, du tirage au hasard et des persos déjà gardés. Une ligne qui n'a plus qu'un choix se cache aussi, sauf si sa couleur se choisit. N'y mets jamais une variante de départ : un test le refuse.
- **`ready`** est à `true` : tout le monde voit le menu, et les pièces gagnées sont retenues. Le menu ne montre jamais ce qui est dans `missing`.

Retirer une ligne de `missing` et fusionner la montre aux joueurs : il faut l'accord de Julian, sur images. Mets à jour la section [Mon perso](GAMEPLAY.md#mon-perso) et [Le lanceur](GAMEPLAY.md#le-lanceur) dans la même pull request.

## Le format

C'est celui du lanceur actuel, lu par `lib/lanceur.js` et `lib/pack.mjs`, écrit par [`art/lanceur/alleger.py`](../art/lanceur/alleger.py). Le garder évite d'écrire un second lecteur. Si tu en choisis un autre (GLB, par exemple), les règles et les points d'attache restent les mêmes.

- **Un fichier `.bin` par pièce**, compressé en gzip : la taille de l'en-tête (4 octets), l'en-tête en JSON, puis les nombres. Pour chaque maillage `nom` : `nom.points`, `nom.normales`, `nom.uv`, `nom.os` (4 os par point), `nom.poids`, `nom.faces`. Au plus 65 535 points par maillage. En option, `nom.mine_*` (expressions du visage) et `nom.plis_p`, `nom.plis_n`, `nom.zones` (plis du tissu).
- **Des images `.webp`** : `*_couleur`, `*_relief` (normales) et `*_matiere` (rugosité, ombre).
- **La teinte est un réglage, pas une image.** Sur les cheveux et les barbes, l'image a une clarté d'un demi environ, et le jeu compense (`adorn`, `lib/lanceur.js`) : la couleur du menu est la bonne. Sur les habits, la couleur (`dye`) se multiplie à l'image. Là où l'image est opaque, elle garde ses propres couleurs (écusson, motif) ; à moitié transparente ou plus, elle prend la teinte.
- **Où les ranger** : `public/lanceur`. À chaque changement d'un fichier, augmente le numéro de `files` dans `lib/lanceur.js` : les téléphones le gardent un an.

| Aujourd'hui, pour repère | Triangles | Poids du `.bin` |
| --- | --- | --- |
| Corps, yeux, dents, cils, sourcils | 23 696 | 240 Ko |
| Coupe et barbe, dans `coiffes/` | 2 500 à 17 200, trois à six fois moins de loin | 26 à 323 Ko |
| Polo, avec ses plis | 12 257 | 537 Ko |
| Bermuda, avec ses plis | 5 942 | 287 Ko |
| Chaussures et chaussettes | 9 512 | 85 Ko |
| Gestes `tire`, `pointe`, `gagne` | | 157 Ko |
| **Tout, images comprises** | **environ 59 000** | **1,8 Mo** |
| Un autre joueur en plus, avec ses pièces et ses images | environ 58 000 en tout | 129 à 222 Ko, puis 400 Ko environ sur la tête, 750 Ko au plus |

Vise ce total pour un personnage habillé. Mesure le poids et la fluidité sur un téléphone avant d'ouvrir aux joueurs.

## Les points d'attache

Mètres, les pieds au sol, `y` vers le haut, `z` vers l'avant, `x` vers **sa gauche**. Dans les scripts de `art/lanceur`, avant l'export, c'est `z` qui monte et `y` qui part derrière lui. Places au repos, pour le corps de départ :

| Pièce | Os | Place de l'os (x, y, z) |
| --- | --- | --- |
| `chapeau`, `coupe`, `barbe`, `moustache`, `lunettes` | `head` | 0 ; 1,583 ; 0,045 |
| Yeux, repère pour `lunettes` | `eye_l`, `eye_r` | ±0,029 ; 1,622 ; 0,128 |
| `cou` | `neck_01`, puis `spine_03` pour ce qui pend | 0 ; 1,492 ; 0,014 |
| `haut` | `spine_01` à `spine_03`, `clavicle`, `upperarm`, `lowerarm` | selon les poids |
| `poignet` | `lowerarm_l` ou `lowerarm_r` selon `poignetcote`, à gauche au départ | main à 0,492 ; 1,080 ; 0,203 |
| `ceinture` | `pelvis`, sur le côté gauche | 0 ; 0,940 ; 0,007 |
| `bas` | `pelvis`, `thigh`, `calf` | selon les poids |
| `pieds`, `chaussettes` | `foot`, `ball`, `calf` | cheville à ±0,192 ; 0,071 ; 0,015 |

Les bijoux (`poignet`, `cou`, `boucle`, `bague`, `ceinture`) n'ont pas de fichier : `lib/bijoux.js` les fabrique et cherche lui-même la peau ou le tissu sous chacun, au repos. `boucle` tient à `head`, `bague` à la première phalange de l'annulaire ou de l'auriculaire gauche. La serviette, le foulard et la banane sont des tissus posés sur ce qui dépasse le plus, la peau ou le haut, et chaque point suit les os de l'endroit où il repose.

Ils sont refaits à chaque changement de ligne dans « Mon joueur ». `surfaceOf` range donc les faces par tranches d'un centimètre de haut et écarte celles que le rayon ne peut pas toucher. `tests/bijoux.test.mjs` refuse un bijou qui regarde de près 100 000 faces ou plus : le plus lourd, le chiffon, en regarde environ 61 000 sur le corps du test.

- Le squelette a 61 os, communs à tout le monde. Leurs noms et leurs parents sont dans [`art/lanceur/squelette.py`](../art/lanceur/squelette.py) et dans l'en-tête de `corps.bin`. **Garde-les** : les gestes s'écrivent en angles et s'adaptent à une autre carrure.
- Les semelles actuelles soulèvent le corps de 1,6 cm (`sole`). D'autres chaussures peuvent demander une autre valeur.
- Il s'accroupit pour pointer et lève les bras pour gagner : vérifie chaque pièce dans `tire`, `pointe` et `gagne`, surtout la ceinture et les jupes.
- Les mains tiennent les vraies boules du jeu : ne change pas la place des mains dans les gestes.

## Les pièces qui existent déjà

Toutes sont faites une seule fois, sur la tête de l'homme de base, par [`coiffes.py`](../art/lanceur/coiffes.py), aux noms de `lib/perso.mjs`. `lib/coiffe.js` et `lib/lanceur.js` les posent sur n'importe quel corps : chaque point bouge comme la peau qui est dessous, un chapeau garde sa forme et change de taille. La liste `made` de `lib/coiffe.js` dit lesquelles existent.

| Emplacement | Variantes faites | Poids de chacune, image comprise |
| --- | --- | --- |
| `coupe` | `court`, `rase`, `brosse`, `raie`, `banane`, `boucles`, `afro`, `locks`, `couronne`, `carre`, `long`, `queue`, `chignon`, `chignonbas`, `tresse`, `zero`, `militaire`, `degrade`, `calvitie`, et `epis`, `ondes` pour le tournoi. `chauve` n'a besoin de rien | 68 à 323 Ko, puis 73 Ko en commun |
| `coupe`, prises chez Mint ([`mint.py`](../art/lanceur/mint.py)) | `mulet`, `rockeur`, `gomine`, `rideau`, `frisettes`, `crete`, `bol`, `ebouriffe`, `nattes`, `garconne`, `frange`, `ondulee`, `pompons`, `couettes`, `frisee` : des mèches épaisses, en une seule matière opaque (`sculptee`), 11 000 à 15 000 triangles, 890 à 2 200 de loin | 115 à 211 Ko |
| `barbe` | toutes, et les quatre qui ont leur propre moustache une seconde fois, la lèvre rasée (`courte_nue`) | 17 à 304 Ko, puis 97 Ko en commun |
| `moustache` | `fine`, `brosse`, `croc`, `fer`, à leur nom ; `moustache`, `guidon`, `gauloise` dans `barbe-…`, où elles étaient avant | 86 à 179 Ko |
| `chapeau` | tous, en 21 formes : `feutre`, `melon`, `hautdeforme`, `sombrero`, `toque`, `casquette`, `filet` (chacune aussi `envers` et `travers`), `bob`, `beret`, `visiere`, `bonnet`, `pompon`, `marin`, `gavroche`, `bandana`, `paille`, `canotier`, `capeline`, `helice`, `couronne`, et `bandeau` pour le tournoi. [Les modèles](VESTIAIRE.md#les-couvre-chefs-et-lunettes-à-leur-propre-forme) sont peints dessus | 36 à 160 Ko, les trois façons de porter partagent leurs images |
| `lunettes` | toutes sauf `plongee`, en 16 formes : `carree`, `octogone`, `fleur`, `pixels`, `geante`, `rondes`, `vue`, `soleil`, `aviateur`, `coeur`, `etoile`, `papillon`, `epaisse`, `mouche`, `lecture`, `sport` | 14 à 19 Ko |

- **Cheveux et barbes sont plantés mèche par mèche** ([`planter.py`](../art/lanceur/planter.py)) : des rubans étroits qui poussent de la peau dans le sens du peigne, plus fins et plus rares à la lisière. Julian a refusé la version d'avant, des coques pleines et des barbes en à-plat (30 décembre 2026). N'y reviens pas.
- **Un duvet très court** est dessous (`fourrure`) : la peau elle-même, dessinée plusieurs fois de plus en plus haut. Il fait à lui seul la barbe de trois jours.
- **La peau sous les cheveux et la barbe** prend leur teinte : chaque pièce dit laquelle (`sous`). Les images de peau n'ont ni cheveux ni barbe peints.
- Les six ordis gardent leur propre chapeau, bandeau, lunettes et créoles, dans leur fichier.

## Le visage et le corps à soi

**La base ne change pas** : le corps du jeu vient déjà de MakeHuman, comme les modèles de MPFB2. Un visage s'obtient avec les formes du même MakeHuman (données CC0), jamais avec le code de MPFB2, qui est sous GPL.

- **`public/lanceur/traits.bin`** (90 Ko) : 50 formes, écrites par [`traits.py`](../art/lanceur/traits.py), les mêmes pour tous les corps. Chacune ne garde que les points qui bougent. Le fichier ne se télécharge que si quelqu'un dans la partie en a besoin.
- **`lib/traits.js`** les ajoute à la peau, aux yeux, aux cils et aux sourcils, puis recalcule la lumière de la peau. `lib/coiffe.js` fait suivre les cheveux, la barbe et les lunettes.
- **Une seule fois, quand quelqu'un s'habille**, jamais à chaque image.
- **Les marques de la peau** (#301) : `public/lanceur/marques.webp` (108 Ko), une seule image pour tout le monde, écrite par [`marques.py`](../art/lanceur/marques.py) et téléchargée seulement si quelqu'un en porte. En haut, le visage : rousseur, rides, rougeurs. En bas à gauche, ce que le soleil atteint. En bas à droite, les dessins. `lib/marks.mjs` traduit les choix, `lib/skin-marks.js` les peint dans le shader de la peau : aucune image par joueur, et rien n'est lu pour qui n'en a pas. Le shader n'est pas dans un `.mjs` : la compilation y met des espaces insécables.
- **Un gaucher est dessiné en miroir** : `turned` remet chaque marque du bon côté.
- **Le ventre et les épaules** (`lib/cup-shape.js`) suivent les os. Un vêtement avec de bons poids d'os suit tout seul. Les bras gardent leur longueur : seule leur attache s'écarte.
- **Les bornes** : corpulence de -26 à +20 en tout (-34 pour la mamé « Sec comme un sarment », déjà ainsi), ventre d'environ 10 cm au plus, 2,2 cm par épaule au plus, taille de 1,52 à 1,93 m, un trait à 1,8 fois sa forme au plus. `tests/proportions.test.mjs` les vérifie aux extrêmes.

## Les règles

- **La couleur de l'équipe se lit au premier regard.** Tous les hauts sont à la couleur de l'équipe : `#0d62bf` pour Les Cigales, `#d8431a` pour Les Fadas (`teams`, `lib/lanceur.js`). Les autres pièces n'ont ni ce bleu ni cet orange. Les rayures des chaussettes prennent aujourd'hui la couleur de l'équipe : elles prendront `chausscol`.
- Chaque vêtement va à toutes les carrures, toutes les tailles et aux deux bases.
- Chaque coupe a une version aplatie sous un chapeau. Les visières et la couronne laissent voir les cheveux entiers.
- `poils` teinte la barbe et les sourcils. `moustachecol` teinte la moustache, `pareil` la laisse de la couleur de la barbe.
- **La moustache est une pièce à part** (#302) : `avec` garde celle qui va avec la barbe (`lips`, `lib/beards.mjs`), `aucune` rase la lèvre. Un perso gardé d'avant, avec `barbe: "guidon"` par exemple, devient `moustache: "guidon"` sans rien changer à l'image (`apart`, `lib/perso.mjs`).
- **Les cheveux blancs** (`blancs`, `poilsblancs`) blanchissent une mèche après l'autre dans le dessin du cheveu (`greying`, `lib/lanceur.js`), quelle que soit la couleur choisie. Aucune image de plus.
- **Mèches et racines** (`streaking`, `lib/lanceur.js`) : la seconde couleur est posée par le dessin du cheveu, d'après la place du point sur la tête au repos. `devant` est une bande à gauche du front, `balayage` de fines bandes qui suivent la chute des cheveux, `pointes` le bas des cheveux longs ou ce qui dépasse le plus des courts (`reachOf`). `decolore` garde des racines `#4a3322`, et la peau dessous aussi. Aucune image ni maille de plus, toutes les coupes la prennent.
- **Sourcils** : `broussaille` dessine douze fois les mêmes poils, de plus en plus haut et chacun à sa longueur. `mono` les dessine une seconde fois, glissés au-dessus du nez. `encoche` coupe le gauche. De loin, au bord du terrain, une seule couche suffit.
- `bascol` teinte le bermuda, le short, le jean, le pantalon de toile et le velours. Les autres bas ont leurs couleurs. `chapeaucol` teinte `casquette`, `bob`, `beret`, `visiere` et `bonnet`, `lunettescol` teinte `vue`, `rondes` et `soleil` : les autres ont leurs couleurs.
- **Bras, jambes et posture** (`lib/allure.js`) : on allonge les os, jamais les points. Les pieds restent au sol, tout le geste grandit avec les jambes et les vêtements suivent. Au bout des curseurs, 9 % sur les jambes et 8 % sur les bras. La hauteur totale ne change pas. Une posture tourne le dos, la tête, les épaules ou les hanches, seulement au repos.
- **Aucun avantage en jeu** : la taille, la longueur des membres, la posture et la carrure ne changent ni la hauteur du lâcher, ni la trajectoire, ni la durée des gestes. La caméra monte seulement assez pour voir par-dessus lui (`overHead`, `lib/cameras.mjs`).
- Pas de vraie marque, de vrai club ni de vraie personne. Sources libres, licence notée dans `art/lanceur/README.md`, qui liste aussi les fichiers à ne pas utiliser.

## Par quoi commencer

1. Le personnage actuel dans le menu : fait (#228).
2. `base`, `peau`, `carrure`, `age`, puis `coupe` et `barbe` : ce sont elles qui rendent chacun reconnaissable. `GENS`, dans [`art/lanceur/perso.py`](../art/lanceur/perso.py), décrit déjà sept corps par des nombres : trois femmes et quatre hommes, de 23 à 62 ans, de 1,58 à 1,85 m. Le corps d'enfant (`art/lanceur/enfant.py`) n'en est pas un : il vient de la place `kid`, et aucune valeur de `perso` ne doit y mener.
3. Les pièces libres : trois hauts, quatre bas, deux paires de chaussures, trois sortes de chaussettes avec « sans », la casquette, le bob, les lunettes de vue, le bracelet, la chiffonnette.
4. Le `look` en partie.
5. Les pièces à gagner, celles des niveaux 2 à 5 d'abord.
6. `taille`, le détail du visage, `humeur`, puis les gestes de `victoire`. `poings` est le geste `gagne` actuel, qui enchaîne avec le baiser au public.

## Vérifier avant une pull request

- `npm test`, `npm run build` et `npm run deploy -- --dry-run` : GitHub ne teste pas les pull requests.
- `node --test tests/perso.test.mjs` pour la liste, `missing` et ce document.
- Des captures du menu sur téléphone droit (412 × 892), couché (844 × 390) et sur ordinateur.
- Une vraie partie : `art/lanceur/scene/partie.mjs`, mode d'emploi dans [`art/lanceur/README.md`](../art/lanceur/README.md#voir-le-résultat).

## La liste

« Obtention » dit comment le joueur gagne la pièce. Cela ne change rien au modèle.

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
| `posture` | `naturel` (départ) | Naturelle | libre |
| `posture` | `droit` | Bien droit | libre |
| `posture` | `voute` | Épaules voûtées | libre |
| `posture` | `dehanche` | Déhanché | libre |
| `posture` | `menton` | Menton relevé | libre |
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
| `bronzage` | `aucun` (départ) | Aucune marque | libre |
| `bronzage` | `teeshirt` | Marque du tee-shirt | libre |
| `bronzage` | `lunettes` | Marque des lunettes | libre |
| `bronzage` | `boulodrome` | Été au boulodrome | libre |
| `tatouage` | `aucun` (départ) | Aucun | libre |
| `tatouage` | `ancre` | Ancre | libre |
| `tatouage` | `cigale` | Cigale | libre |
| `tatouage` | `soleil` | Soleil | libre |
| `tatouage` | `boules` | Boules croisées | libre |
| `tatoulieu` | `brasdroit` (départ) | Bras droit | libre |
| `tatoulieu` | `brasgauche` | Bras gauche | libre |
| `tatoulieu` | `molletdroit` | Mollet droit | libre |
| `tatoulieu` | `molletgauche` | Mollet gauche | libre |

### Visage

| Emplacement | Variante | Nom affiché | Obtention |
| --- | --- | --- | --- |
| `tete` | `ovale` (départ) | Ovale | libre |
| `tete` | `ronde` | Ronde | libre |
| `tete` | `carree` | Carrée | libre |
| `tete` | `longue` | Longue | libre |
| `tete` | `coeur` | En cœur | libre |
| `tete` | `rectangle` | Rectangulaire | libre |
| `tete` | `losange` | En losange | libre |
| `menton` | `naturel` (départ) | Naturel | libre |
| `menton` | `fin` | Fin | libre |
| `menton` | `large` | Large | libre |
| `menton` | `fendu` | Fendu | libre |
| `menton` | `galoche` | En galoche | libre |
| `yeux` | `amande` (départ) | En amande | libre |
| `yeux` | `ronds` | Ronds | libre |
| `yeux` | `tombants` | Tombants | libre |
| `yeux` | `plisses` | Mi-clos | libre |
| `yeux` | `brides` | Bridés | libre |
| `yeux` | `enfonces` | Enfoncés | libre |
| `sourcils` | `droits` (départ) | Droits | libre |
| `sourcils` | `fins` | Fins | libre |
| `sourcils` | `arques` | Arqués | libre |
| `sourcils` | `epais` | Épais | libre |
| `sourcils` | `broussaille` | En broussaille | libre |
| `sourcils` | `mono` | Monosourcil | libre |
| `sourcils` | `encoche` | Avec une encoche | libre |
| `nez` | `droit` (départ) | Droit | libre |
| `nez` | `retrousse` | Retroussé | libre |
| `nez` | `long` | Long | libre |
| `nez` | `aquilin` | Aquilin | libre |
| `nez` | `large` | Large | libre |
| `nez` | `patate` | En patate | libre |
| `nez` | `busque` | Busqué | libre |
| `nez` | `epate` | Épaté | libre |
| `nez` | `trompette` | En trompette | libre |
| `bouche` | `moyenne` (départ) | Moyenne | libre |
| `bouche` | `fine` | Fine | libre |
| `bouche` | `pleine` | Pleine | libre |
| `bouche` | `large` | Large | libre |
| `bouche` | `coin` | En coin | libre |
| `oreilles` | `moyennes` (départ) | Moyennes | libre |
| `oreilles` | `petites` | Petites | libre |
| `oreilles` | `longues` | Grandes | libre |
| `oreilles` | `grandes` | Bien décollées | libre |
| `signe` | `aucun` (départ) | Aucun | libre |
| `signe` | `rousseur` | Taches de rousseur | libre |
| `signe` | `joues` | Joues rouges | libre |
| `signe` | `rides` | Rides du sourire | libre |
| `signe` | `grain` | Grain de beauté, joue gauche | libre |
| `signe` | `graindroit` | Grain de beauté, joue droite | libre |
| `signe` | `grainlevre` | Grain de beauté, près des lèvres | libre |
| `signe` | `cicatrice` | Cicatrice au sourcil | libre |
| `signe` | `pansement` | Pansement sur la joue | libre |
| `signe` | `doigt` | Pansement au doigt | libre |

### Les réglages fins

Derrière le bouton « Régler » d'une ligne (`dials`, `lib/perso.mjs`). Des nombres entiers, à plat dans le `look`, avec les variantes : `{ nez: "aquilin", nezlong: 4 }`. 0 ne s'écrit pas : c'est la variante telle quelle. Une version plus ancienne du jeu les ignore. Tous libres. Ce que vaut chaque cran est dans `lib/people.mjs` (`ends`, `frameFor`, `skinFor`).

| Réglage | Ligne | Nom affiché | À gauche | À droite | Valeurs |
| --- | --- | --- | --- | --- | --- |
| `stature` | Taille | Taille | Plus petit | Plus grand | -10 à 10 |
| `jambes` | Taille | Jambes | Courtes | Longues | -10 à 10 |
| `bras` | Taille | Bras | Courts | Longs | -10 à 10 |
| `corpulence` | Carrure | Corpulence | Plus fin | Plus rond | -10 à 10 |
| `ventre` | Carrure | Ventre | Plat | Profil apéro | 0 à 10 |
| `epaules` | Carrure | Épaules | Étroites | Très larges | -10 à 10 |
| `teint` | Peau | Teint | Plus clair | Plus foncé | -10 à 10 |
| `soleil` | Peau | Nuance | Rosée | Dorée | -10 à 10 |
| `machoire` | Visage | Mâchoire | Fine | Large | -10 à 10 |
| `pommettes` | Visage | Pommettes | Creusées | Hautes | -10 à 10 |
| `mentonlong` | Menton | Hauteur | Court | Long | -10 à 10 |
| `bajoues` | Menton | Double menton | Aucun | Assumé | 0 à 10 |
| `nezlong` | Nez | Longueur | Court | Long | -10 à 10 |
| `nezlarge` | Nez | Largeur | Étroit | Large | -10 à 10 |
| `nezpointe` | Nez | Pointe | Vers le bas | Vers le haut | -10 à 10 |
| `oeiltaille` | Yeux | Taille | Petits | Grands | -10 à 10 |
| `oeilecart` | Yeux | Écart | Rapprochés | Écartés | -10 à 10 |
| `oeilpente` | Yeux | Inclinaison | Tombants | Relevés | -10 à 10 |
| `sourcilhaut` | Sourcils | Hauteur | Bas | Hauts | -10 à 10 |
| `sourcilepais` | Sourcils | Épaisseur | Fins | Fournis | -10 à 10 |
| `bouchelarge` | Bouche | Largeur | Petite | Large | -10 à 10 |
| `levres` | Bouche | Lèvres | Fines | Pulpeuses | -10 à 10 |
| `oreilletaille` | Oreilles | Taille | Petites | Grandes | -10 à 10 |
| `oreilleecart` | Oreilles | Écart | Collées | Décollées | -10 à 10 |
| `oreillelobe` | Oreilles | Lobe | Attaché | Libre | -10 à 10 |
| `rousseurs` | Signes | Taches de rousseur | Aucune | Partout | 0 à 10 |
| `plis` | Signes | Rides | Aucune | Marquées | 0 à 10 |
| `rougeur` | Signes | Joues et nez rouges | Non | Coup de chaud | 0 à 10 |
| `blancs` | Coupe | Cheveux blancs | Aucun | Tout blancs | 0 à 10 |
| `poilsblancs` | Barbe | Poils blancs | Aucun | Tout blancs | 0 à 10 |

### Cheveux

| Emplacement | Variante | Nom affiché | Obtention |
| --- | --- | --- | --- |
| `coupe` | `court` (départ) | Courte | libre |
| `coupe` | `degrade` | Dégradé | libre |
| `coupe` | `militaire` | Militaire | libre |
| `coupe` | `rase` | Rasée | libre |
| `coupe` | `zero` | Boule à zéro | libre |
| `coupe` | `brosse` | En brosse | libre |
| `coupe` | `raie` | Raie sur le côté | libre |
| `coupe` | `rideau` | Rideau | libre |
| `coupe` | `gomine` | Gominée | libre |
| `coupe` | `banane` | Banane | libre |
| `coupe` | `rockeur` | Grande banane | libre |
| `coupe` | `boucles` | Bouclée | libre |
| `coupe` | `frisettes` | Boucles folles | libre |
| `coupe` | `afro` | Afro | libre |
| `coupe` | `crete` | Crête | libre |
| `coupe` | `bol` | Coupe au bol | libre |
| `coupe` | `locks` | Locks | libre |
| `coupe` | `nattes` | Nattes collées | libre |
| `coupe` | `mulet` | Nuque longue | libre |
| `coupe` | `calvitie` | Un peu dégarnie | libre |
| `coupe` | `couronne` | Couronne de papé | libre |
| `coupe` | `chauve` | Crâne poli | libre |
| `coupe` | `garconne` | Garçonne | libre |
| `coupe` | `carre` | Carré | libre |
| `coupe` | `frange` | Carré à frange | libre |
| `coupe` | `long` | Longue | libre |
| `coupe` | `ondulee` | Ondulée | libre |
| `coupe` | `ebouriffe` | Mi-longue ébouriffée | libre |
| `coupe` | `queue` | Queue de cheval | libre |
| `coupe` | `frisee` | Queue frisée | libre |
| `coupe` | `chignon` | Chignon | libre |
| `coupe` | `chignonbas` | Chignon bas | libre |
| `coupe` | `pompons` | Deux pompons | libre |
| `coupe` | `tresse` | Tresse | libre |
| `coupe` | `couettes` | Couettes tressées | libre |
| `meche` | `aucune` (départ) | Sans mèche | libre |
| `meche` | `devant` | Mèche de devant | libre |
| `meche` | `balayage` | Balayage | libre |
| `meche` | `pointes` | Pointes colorées | libre |
| `barbe` | `aucune` (départ) | Rasé de près | libre |
| `barbe` | `jours` | Trois jours | libre |
| `barbe` | `courte` | Courte | libre |
| `barbe` | `longue` | Longue | libre |
| `barbe` | `capitaine` | De capitaine | libre |
| `barbe` | `collier` | En collier | libre |
| `barbe` | `bouc` | Bouc | libre |
| `barbe` | `imperiale` | Impériale | libre |
| `barbe` | `pattes` | Rouflaquettes | libre |
| `moustache` | `avec` (départ) | Naturelle | libre |
| `moustache` | `aucune` | Lèvre rasée | libre |
| `moustache` | `fine` | Fine | libre |
| `moustache` | `moustache` | Classique | libre |
| `moustache` | `brosse` | En brosse | libre |
| `moustache` | `guidon` | Guidon | libre |
| `moustache` | `croc` | En croc | libre |
| `moustache` | `fer` | Fer à cheval | libre |
| `moustache` | `gauloise` | Gauloise | libre |

### Tenue

| Emplacement | Variante | Nom affiché | Obtention |
| --- | --- | --- | --- |
| `haut` | `polo` (départ) | Polo du club | libre |
| `haut` | `calanque` | Polo Calanque | libre |
| `haut` | `tshirt` | T-shirt | libre |
| `haut` | `marcel` | Marcel | libre |
| `haut` | `mistral` | Veste Mistral | 3 niveaux de tir |
| `haut` | `archipel` | Sélection des Îles | 1 tournoi à deux gagné |
| `haut` | `minuit` | Finale Minuit | premium en essai |
| `haut` | `mariniere` | Marinière | 1 500 points d’expérience |
| `haut` | `chemise` | Chemise du dimanche | 5 500 points d’expérience |
| `haut` | `fleurs` | Chemise à fleurs | 11 000 points d’expérience |
| `haut` | `travail` | Veste de travail | niveau 14 de la campagne de tir |
| `haut` | `survet` | Survêtement de champion | 40 victoires en multi |
| `haut` | `retro` | Maillot rétro | 40 réussis aux 100 défis |
| `haut` | `costume` | Costume de finale | 150 victoires en multi |
| `haut` | `peignoir` | Peignoir de boxeur | bientôt |
| `haut` | `fede-sweat` | Sweat de la fédé | niveau 20 de la campagne de tir |
| `haut` | `emesse-sweat` | Sweat MS Pastaga | 35 victoires en multi |
| `haut` | `ms-tshirt` | T-shirt MS Pastaga | 45 victoires en multi |
| `haut` | `elderape-polo` | Polo Eldérape | 180 contrats du bar remplis |
| `haut` | `shiltonton-polo` | Polo Shiltonton | 120 victoires en multi |
| `haut` | `shiltonton-chemisette` | Chemisette Shiltonton | niveau 22 de la campagne de tir |
| `haut` | `petard-port` | T-shirt Vieux-Port | 75 contrats du bar remplis |
| `haut` | `petard-sweat` | Sweat Club Pétard | 60 réussis aux 100 défis |
| `haut` | `petard-violet` | T-shirt Club Pétard | 3 200 points d’expérience |
| `haut` | `fer-sweat` | Sweat Au Fer | 140 contrats du bar remplis |
| `haut` | `obtus-doudoune` | Doudoune Obtus | 75 réussis aux 100 défis |
| `haut` | `carreaux` | Chemise à carreaux | 6 600 points d’expérience |
| `haut` | `decathlong-veste` | Coupe-vent Décathlong | 55 contrats du bar remplis |
| `haut` | `obtus-tshirt` | T-shirt Obtus | 80 contrats du bar remplis |
| `haut` | `vichy` | Chemisette vichy | 8 600 points d’expérience |
| `haut` | `ms-polo` | Polo MS Pastaga | 75 victoires en multi |
| `haut` | `raye` | Polo de rugbyman | 10 500 points d’expérience |
| `haut` | `fede-tshirt` | T-shirt de la fédé | Niveau 17 de la campagne de tir |
| `haut` | `petard-barres` | T-shirt Club Pétard à barres | 115 contrats du bar remplis |
| `haut` | `annees90` | Maillot années 90 | 13 000 points d’expérience |
| `haut` | `obtus-polo` | Polo Obtus | 145 contrats du bar remplis |
| `haut` | `fede-polo` | Polo de la fédé | Niveau 18 de la campagne de tir |
| `haut` | `diagonale` | Polo à écharpe | 15 700 points d’expérience |
| `haut` | `elderape-tshirt` | T-shirt Eldérape | 165 contrats du bar remplis |
| `haut` | `ms-veste` | Veste MS Pastaga | 125 victoires en multi |
| `haut` | `fer-zippe` | Sweat zippé Au Fer | 230 contrats du bar remplis |
| `haut` | `elderape-veste` | Coupe-vent Eldérape | 205 contrats du bar remplis |
| `haut` | `obtus-veste` | Softshell Obtus | 270 contrats du bar remplis |
| `haut` | `fede-veste` | Veste de la fédé | Niveau 23 de la campagne de tir |
| `haut` | `shiltonton-zippe` | Sweat zippé Shiltonton | 180 victoires en multi |
| `haut` | `petard-marcel` | Débardeur Club Pétard | 135 contrats du bar remplis |
| `haut` | `elderape-marcel` | Débardeur Eldérape | 175 victoires en multi |
| `haut` | `fede-marcel` | Débardeur de la fédé | 185 contrats du bar remplis |
| `haut` | `ms-zip` | Polo zippé MS Pastaga | 165 victoires en multi |
| `haut` | `obtus-zip` | Polo zippé Obtus | 195 contrats du bar remplis |
| `haut` | `elderape-zip` | Polo zippé Eldérape | 245 contrats du bar remplis |
| `haut` | `fer-gilet` | Gilet Au Fer | 255 contrats du bar remplis |
| `haut` | `fede-gilet` | Gilet de la fédé | 155 victoires en multi |
| `haut` | `shiltonton-gilet` | Gilet Shiltonton | 190 victoires en multi |
| `bas` | `bermuda` (départ) | Bermuda | libre |
| `bas` | `short` | Short | libre |
| `bas` | `jean` | Jean | libre |
| `bas` | `jupe` | Jupe | libre |
| `bas` | `toile` | Pantalon de toile | 10 000 points d’expérience |
| `bas` | `bain` | Short de bain | 160 contrats du bar remplis |
| `bas` | `survet` | Bas de survêtement | 15 victoires en multi |
| `bas` | `velours` | Velours de papé | 10 réussis aux 100 défis |
| `bas` | `decathlong-short` | Short Décathlong | 50 contrats du bar remplis |
| `bas` | `ms-jogging` | Jogging MS Pastaga | 65 victoires en multi |
| `bas` | `cargo` | Pantalon cargo | 3 900 points d’expérience |
| `bas` | `obtus-short` | Short Obtus | 110 contrats du bar remplis |
| `bas` | `petard-bermuda` | Bermuda Club Pétard | 70 réussis aux 100 défis |
| `bas` | `elderape-pantalon` | Pantalon Eldérape | 5 000 points d’expérience |
| `bas` | `fede-bermuda` | Bermuda de la fédé | Niveau 15 de la campagne de tir |
| `bas` | `fer-jogging` | Jogging Au Fer | 220 contrats du bar remplis |
| `bas` | `obtus-survet` | Bas de survêt Obtus | 110 victoires en multi |
| `bas` | `fede-pantalon` | Pantalon de la fédé | Niveau 21 de la campagne de tir |
| `bas` | `shiltonton-bermuda` | Bermuda Shiltonton | 140 victoires en multi |
| `bas` | `jupe-fleurs` | Jupe à fleurs | 125 contrats du bar remplis |
| `bas` | `fede-jupe` | Jupe de la fédé | 175 contrats du bar remplis |
| `bas` | `kilt` | Kilt du cousin | 19 000 points d’expérience |
| `bas` | `decathlong-jogging` | Jogging Décathlong | 45 parties finies en multi |
| `bas` | `ms-short` | Short MS Pastaga | 100 parties finies en multi |
| `bas` | `elderape-short` | Short Eldérape | 150 tirs réussis en multi |
| `bas` | `petard-jogging` | Jogging Club Pétard | 180 parties finies en multi |
| `bas` | `rayures-bain` | Short de bain rayé | 35 carreaux en multi |
| `bas` | `madras` | Bermuda madras | 100 étoiles aux 100 défis |
| `bas` | `jupe-jean` | Jupe en jean | 125 étoiles aux 100 défis |
| `bas` | `chasseur` | Cargo de chasseur | 400 tirs réussis en multi |
| `bas` | `ms-jupe` | Jupe plissée MS Pastaga | 75 carreaux en multi |
| `bas` | `ms-bermuda` | Bermuda MS Pastaga | 210 victoires en multi |
| `bas` | `fede-short` | Short de la fédé | 215 contrats du bar remplis |
| `bas` | `peintre` | Pantalon de peintre | 225 contrats du bar remplis |
| `bas` | `obtus-bermuda` | Bermuda Obtus | 550 tirs réussis en multi |
| `bas` | `mariage` | Pantalon de mariage | 200 parties finies en multi |
| `bas` | `shiltonton-pantalon` | Pantalon Shiltonton | 230 victoires en multi |
| `bas` | `fer-bermuda` | Bermuda Au Fer | 265 contrats du bar remplis |
| `bas` | `rapiece` | Jean rapiécé | 280 contrats du bar remplis |
| `bas` | `cuistot` | Pantalon de cuistot | 300 parties finies en multi |
| `pieds` | `baskets` (départ) | Baskets | libre |
| `pieds` | `espadrilles` | Espadrilles | libre |
| `pieds` | `bouliste` | Espadrilles du bouliste | libre |
| `pieds` | `montantes` | Montantes en toile | libre |
| `pieds` | `obtus` | Baskets OBTUS | 1 titre en tournoi à deux |
| `pieds` | `claquettes` | Claquettes | 4 400 points d’expérience |
| `pieds` | `mocassins` | Mocassins | 16 500 points d’expérience |
| `pieds` | `sandales` | Sandales de curé | 22 000 points d’expérience |
| `pieds` | `charentaises` | Charentaises | 7 jours de défi |
| `pieds` | `palmes` | Palmes | bientôt |
| `pieds` | `decathlong-marche` | Marche Décathlong | 30 contrats du bar remplis |
| `pieds` | `obtus-claquettes` | Claquettes Obtus | 28 victoires en multi |
| `pieds` | `catalanes` | Espadrilles catalanes | 35 réussis aux 100 défis |
| `pieds` | `petard-montantes` | Montantes Club Pétard | 45 réussis aux 100 défis |
| `pieds` | `salle` | Baskets de salle usées | 95 contrats du bar remplis |
| `pieds` | `ms-course` | Course MS Pastaga | 85 victoires en multi |
| `pieds` | `fede-baskets` | Baskets de la fédé | Niveau 17 de la campagne de tir |
| `pieds` | `petard-claquettes` | Claquettes Club Pétard | défi du jour fini 16 fois |
| `pieds` | `fluo` | Course fluo de tonton | 9 500 points d’expérience |
| `pieds` | `elderape-course` | Course Eldérape | 170 contrats du bar remplis |
| `pieds` | `shiltonton-espadrilles` | Espadrilles Shiltonton | 85 réussis aux 100 défis |
| `pieds` | `fer-montantes` | Montantes Au Fer | 260 contrats du bar remplis |
| `pieds` | `bicolores` | Mocassins bicolores | Niveau 23 de la campagne de tir |
| `pieds` | `shiltonton-mocassins` | Mocassins Shiltonton | 170 victoires en multi |
| `pieds` | `ms-claquettes` | Claquettes MS Pastaga | 110 parties finies en multi |
| `pieds` | `decathlong-claquettes` | Claquettes Décathlong | 135 parties finies en multi |
| `pieds` | `marinieres` | Espadrilles marinières | 62 réussis aux 100 défis |
| `pieds` | `lavande` | Espadrilles lavande | Défi du jour fini 65 fois |
| `pieds` | `elderape-claquettes` | Claquettes Eldérape | 280 tirs réussis en multi |
| `pieds` | `fede-course` | Course de la fédé | Niveau 19 de la campagne de tir |
| `pieds` | `petard-baskets` | Baskets Club Pétard | 88 réussis aux 100 défis |
| `pieds` | `ms-baskets` | Baskets MS Pastaga | 205 victoires en multi |
| `pieds` | `charentaises-tata` | Charentaises de tata | Défi du jour fini 90 fois |
| `pieds` | `obtus-montantes` | Montantes Obtus | 315 contrats du bar remplis |
| `pieds` | `obtus-course` | Course Obtus | 580 tirs réussis en multi |
| `pieds` | `daim-framboise` | Mocassins framboise | 26 000 points d’expérience |
| `pieds` | `peintre-baskets` | Baskets de peintre | 335 contrats du bar remplis |
| `pieds` | `elderape-baskets` | Baskets Eldérape | 340 contrats du bar remplis |
| `pieds` | `vernies` | Vernies de mariage | 190 étoiles aux 100 défis |
| `pieds` | `fer-course` | Course Au Fer | 350 contrats du bar remplis |
| `pieds` | `shiltonton-baskets` | Baskets Shiltonton | 270 victoires en multi |
| `pieds` | `leopard` | Montantes léopard | 130 carreaux en multi |
| `chaussettes` | `basses` (départ) | Basses | libre |
| `chaussettes` | `aucune` | Sans | libre |
| `chaussettes` | `hautes` | Remontées | libre |
| `chaussettes` | `socquettes` | Socquettes | libre |
| `chaussettes` | `rayees` | Rayées | 13 500 points d’expérience |
| `chaussettes` | `depareillees` | Dépareillées | défi du jour fini 5 fois |
| `chaussettes` | `fede-chaussettes` | Chaussettes de la fédé | Niveau 11 de la campagne de tir |
| `chaussettes` | `ms-chaussettes` | Chaussettes MS Pastaga | 22 victoires en multi |
| `chaussettes` | `losanges` | Losanges de papé | 14 200 points d’expérience |
| `chaussettes` | `petard-chaussettes` | Chaussettes Club Pétard | 55 réussis aux 100 défis |
| `chaussettes` | `obtus-chaussettes` | Chaussettes Obtus | 130 contrats du bar remplis |
| `chaussettes` | `decathlong-chaussettes` | Chaussettes Décathlong | 75 parties finies en multi |
| `chaussettes` | `cochonnets` | Boules et cochonnets | 42 carreaux en multi |
| `chaussettes` | `laine` | Laine de mamé | 40 carreaux ou palets en multi |
| `chaussettes` | `olives` | Olives | 75 étoiles aux 100 défis |
| `chaussettes` | `citrons` | Citrons | 72 réussis aux 100 défis |
| `chaussettes` | `elderape-chaussettes` | Chaussettes Eldérape | 200 tirs réussis en multi |
| `chaussettes` | `damier` | Damier | 220 parties finies en multi |
| `chaussettes` | `noel` | De Noël | Défi du jour fini 60 fois |
| `chaussettes` | `shiltonton-chaussettes` | Chaussettes Shiltonton | 195 victoires en multi |
| `chaussettes` | `obtus-hautes` | Hautes Obtus | 480 tirs réussis en multi |
| `chaussettes` | `fede-blanches` | Blanches de la fédé | Niveau 21 de la campagne de tir |
| `chaussettes` | `sardines` | Sardines | 90 carreaux en multi |
| `chaussettes` | `ms-hautes` | Hautes MS Pastaga | 220 victoires en multi |
| `chaussettes` | `fer-chaussettes` | Chaussettes Au Fer | 310 contrats du bar remplis |
| `chaussettes` | `arbitre` | D’arbitre | 320 contrats du bar remplis |
| `chaussettes` | `flammes` | Flammes | 850 tirs réussis en multi |
| `chaussettes` | `trouees` | Trouées | 350 parties finies en multi |
| `chaussettes` | `cigales` | Cigales | 29 000 points d’expérience |
| `poignet` | `aucun` (départ) | Rien | libre |
| `poignet` | `bracelet` | Bracelet brésilien | libre |
| `poignet` | `festival` | Bracelets de festival | libre |
| `poignet` | `eponge` | Bandeau éponge | 60 contrats du bar remplis |
| `poignet` | `digitale` | Montre à quartz | 70 contrats du bar remplis |
| `poignet` | `cuir` | Montre en cuir | Niveau 6 de la campagne de tir |
| `poignet` | `gourmette` | Gourmette | 120 parties finies en multi |
| `poignet` | `montre` | Montre en acier | 15 000 points d’expérience |
| `poignet` | `or` | Montre en or | 80 victoires en multi |
| `poignetcote` | `gauche` (départ) | À gauche | libre |
| `poignetcote` | `droite` | À droite | libre |
| `bague` | `aucune` (départ) | Sans | libre |
| `bague` | `alliance` | Alliance | libre |
| `bague` | `chevaliere` | Chevalière | défi du jour fini 40 fois |
| `cou` | `aucun` (départ) | Rien | libre |
| `cou` | `cordon` | Cordon de lunettes | libre |
| `cou` | `serviette` | Serviette | 25 contrats du bar remplis |
| `cou` | `foulard` | Foulard | 120 contrats du bar remplis |
| `cou` | `sifflet` | Sifflet d’arbitre | 50 réussis aux 100 défis |
| `cou` | `chaine` | Chaîne en or | 70 victoires en multi |
| `cou` | `cochonnet` | Pendentif cochonnet | 65 contrats du bar remplis |
| `cou` | `cigale` | Pendentif cigale | 135 victoires en multi |
| `cou` | `medaille` | Médaille de Fanny | 28 000 points d’expérience |

### Accessoires

| Emplacement | Variante | Nom affiché | Obtention |
| --- | --- | --- | --- |
| `chapeau` | `aucun` (départ) | Tête nue | libre |
| `chapeau` | `casquette` | Casquette | libre |
| `chapeau` | `bob` | Bob | libre |
| `chapeau` | `bonnet` | Bonnet | libre |
| `chapeau` | `beret` | Béret | 400 points d’expérience |
| `chapeau` | `paille` | Chapeau de paille | 6 200 points d’expérience |
| `chapeau` | `visiere` | Visière | Niveau 4 de la campagne de tir |
| `chapeau` | `bandana` | Bandana | 250 contrats du bar remplis |
| `chapeau` | `canotier` | Canotier | 25 réussis aux 100 défis |
| `chapeau` | `capeline` | Capeline | 20 victoires en multi |
| `chapeau` | `helice` | Casquette à hélice | défi du jour fini 14 fois |
| `chapeau` | `couronne` | Couronne du roi du carreau | Niveau 24 de la campagne de tir |
| `chapeau` | `gavroche` | Casquette de papé | 1 900 points d’expérience |
| `chapeau` | `ms-casquette` | Casquette MS Pastaga | 12 victoires en multi |
| `chapeau` | `decathlong-casquette` | Casquette Décathlong | 20 contrats du bar remplis |
| `chapeau` | `croupier` | Visière de croupier | 15 réussis aux 100 défis |
| `chapeau` | `marin` | Bonnet de marin | 4 700 points d’expérience |
| `chapeau` | `fede-casquette` | Casquette de la fédé | Niveau 9 de la campagne de tir |
| `chapeau` | `petard-filet` | Casquette à filet Club Pétard | 45 contrats du bar remplis |
| `chapeau` | `obtus-filet` | Casquette à filet Obtus | 68 contrats du bar remplis |
| `chapeau` | `fede-bonnet` | Bonnet de la fédé | Niveau 13 de la campagne de tir |
| `chapeau` | `ms-bob` | Bob MS Pastaga | 95 victoires en multi |
| `chapeau` | `elderape-visiere` | Visière Eldérape | 100 contrats du bar remplis |
| `chapeau` | `petard-bob` | Bob Club Pétard | 65 réussis aux 100 défis |
| `chapeau` | `fleurs-bob` | Bob à fleurs | 11 700 points d’expérience |
| `chapeau` | `obtus-bonnet` | Bonnet Obtus | 155 contrats du bar remplis |
| `chapeau` | `fer-bandana` | Bandana Au Fer | 80 réussis aux 100 défis |
| `chapeau` | `elderape-casquette` | Casquette Eldérape | 190 contrats du bar remplis |
| `chapeau` | `shiltonton-casquette` | Casquette Shiltonton | 160 victoires en multi |
| `chapeau` | `fer-casquette` | Casquette Au Fer | 240 contrats du bar remplis |
| `chapeau` | `decathlong-bob` | Bob Décathlong | 90 parties finies en multi |
| `chapeau` | `bonnet-mame` | Bonnet de mamé | 80 carreaux ou palets en multi |
| `chapeau` | `leopard-bob` | Bob léopard | Défi du jour fini 55 fois |
| `chapeau` | `pasteque` | Bob pastèque | 110 carreaux en multi |
| `chapeau` | `sombrero` | Sombrero | Défi du jour fini 75 fois |
| `chapeau` | `obtus-bob` | Bob Obtus | 450 tirs réussis en multi |
| `chapeau` | `fede-bob` | Bob de la fédé | 305 contrats du bar remplis |
| `chapeau` | `ms-visiere` | Visière MS Pastaga | 215 victoires en multi |
| `chapeau` | `melon` | Chapeau melon | 180 étoiles aux 100 défis |
| `chapeau` | `feutre` | Feutre gris | 23 000 points d’expérience |
| `chapeau` | `toque` | Toque de cuistot | 325 parties finies en multi |
| `chapeau` | `elderape-bonnet` | Bonnet Eldérape | 750 tirs réussis en multi |
| `chapeau` | `fer-filet` | Casquette à filet Au Fer | 330 contrats du bar remplis |
| `chapeau` | `shiltonton-bonnet` | Bonnet Shiltonton | 260 victoires en multi |
| `chapeau` | `hautdeforme` | Haut-de-forme | 120 carreaux en multi |
| `chapeau` | `routier` | Casquette de routier | 375 parties finies en multi |
| `chapeau` | `chasse` | Casquette de chasseur | 1 000 tirs réussis en multi |
| `chapeau` | `shiltonton-feutre` | Feutre Shiltonton | 250 victoires en multi |
| `porthaut` | `droit` (départ) | Comme il tombe | libre |
| `porthaut` | `rentre` | Rentré | libre |
| `porthaut` | `col` | Col relevé | libre |
| `porthaut` | `manches` | Manches retroussées | libre |
| `porthaut` | `rentrecol` | Rentré, col relevé | libre |
| `porthaut` | `rentremanches` | Rentré, manches retroussées | libre |
| `porthaut` | `colmanches` | Col relevé, manches retroussées | libre |
| `porthaut` | `total` | La totale | libre |
| `port` | `droit` (départ) | Visière devant | libre |
| `port` | `envers` | À l’envers | libre |
| `port` | `travers` | De travers | libre |
| `lunettes` | `aucune` (départ) | Sans | libre |
| `lunettes` | `vue` | De vue | libre |
| `lunettes` | `rondes` | Rondes | 2 300 points d’expérience |
| `lunettes` | `soleil` | De soleil | 8 200 points d’expérience |
| `lunettes` | `aviateur` | Aviateur | Niveau 12 de la campagne de tir |
| `lunettes` | `coeur` | En cœur | défi du jour fini 21 fois |
| `lunettes` | `decathlong-soleil` | Soleil Décathlong | 35 contrats du bar remplis |
| `lunettes` | `lecture` | De lecture | 5 850 points d’expérience |
| `lunettes` | `obtus-soleil` | Soleil Obtus | 85 contrats du bar remplis |
| `lunettes` | `papillon` | Papillon de mamé | défi du jour fini 25 fois |
| `lunettes` | `ms-sport` | Sport MS Pastaga | 105 victoires en multi |
| `lunettes` | `fede-aviateur` | Aviateur de la fédé | Niveau 19 de la campagne de tir |
| `lunettes` | `mouche` | Grosses mouches | 17 200 points d’expérience |
| `lunettes` | `elderape-sport` | Sport Eldérape | 210 contrats du bar remplis |
| `lunettes` | `petard-etoile` | Étoiles Club Pétard | 95 réussis aux 100 défis |
| `lunettes` | `shiltonton-soleil` | Soleil Shiltonton | 200 victoires en multi |
| `lunettes` | `comptable` | De comptable | 150 parties finies en multi |
| `lunettes` | `marguerite` | Marguerites | Défi du jour fini 35 fois |
| `lunettes` | `lecture-tata` | De lecture de tata | Défi du jour fini 50 fois |
| `lunettes` | `elderape-soleil` | Soleil Eldérape | 350 tirs réussis en multi |
| `lunettes` | `geantes` | Géantes | 60 carreaux en multi |
| `lunettes` | `octogonales` | Octogonales | 140 étoiles aux 100 défis |
| `lunettes` | `petard-fleur` | Fleurs Club Pétard | 165 étoiles aux 100 défis |
| `lunettes` | `rondes-vertes` | Rondes de rockeur | 21 000 points d’expérience |
| `lunettes` | `ms-vue` | Vue MS Pastaga | 185 victoires en multi |
| `lunettes` | `fede-vue` | Vue de la fédé | 275 contrats du bar remplis |
| `lunettes` | `aviateur-nuit` | Aviateur de nuit | 24 000 points d’expérience |
| `lunettes` | `pixels` | Pixels | 275 parties finies en multi |
| `lunettes` | `fer-soleil` | Soleil Au Fer | 290 contrats du bar remplis |
| `lunettes` | `decathlong-vue` | Vue Décathlong | 295 contrats du bar remplis |
| `lunettes` | `obtus-sport` | Sport Obtus | 620 tirs réussis en multi |
| `lunettes` | `mouches-star` | Mouches de star | 100 carreaux en multi |
| `lunettes` | `shiltonton-vue` | Vue Shiltonton | 240 victoires en multi |
| `lunettes` | `sport-1987` | Sport de 1987 | 27 000 points d’expérience |
| `lunettes` | `plongee` | Masque de plongée | bientôt |
| `boucle` | `aucune` (départ) | Sans | libre |
| `boucle` | `puce` | Puce | libre |
| `boucle` | `anneau` | Anneau | 7 300 points d’expérience |
| `bouclecote` | `deux` (départ) | Les deux | libre |
| `bouclecote` | `gauche` | À gauche | libre |
| `bouclecote` | `droite` | À droite | libre |
| `ceinture` | `aucun` (départ) | Rien | libre |
| `ceinture` | `chiffon` | Chiffonnette | libre |
| `ceinture` | `banane` | Banane | 90 contrats du bar remplis |
| `ceinture` | `metre` | Mètre | 300 contrats du bar remplis |
| `ceinture` | `aimant` | Ramasse-boules | niveau 18 de la campagne de tir |
| `ceinture` | `sacoche` | Sacoche en cuir | 30 victoires en multi |

### Attitude

| Emplacement | Variante | Nom affiché | Obtention |
| --- | --- | --- | --- |
| `humeur` | `souriant` (départ) | Souriant | libre |
| `humeur` | `concentre` | Concentré | libre |
| `humeur` | `ronchon` | Ronchon | libre |
| `humeur` | `malin` | Malin | libre |
| `humeur` | `doute` | Dubitatif | libre |
| `victoire` | `poings` (départ) | Poings levés | libre |
| `victoire` | `baiser` | Baiser au public | libre |
| `victoire` | `danse` | Petite danse | 200 contrats du bar remplis |
| `victoire` | `glissade` | Glissade à genoux | 90 victoires en multi |
| `victoire` | `sieste` | Sieste | 30 jours de défi |
| `victoire` | `trompette` | Trompette de Fanny | 90 réussis aux 100 défis |

### Couleurs

| Emplacement | Teinte de | Couleurs |
| --- | --- | --- |
| `regard` | `yeux` | `siens` (départ, ceux du corps) `#b9a58c`, `noir` `#1d1411`, `brun` `#5b3720`, `noisette` `#94682f`, `ambre` `#c08a2e`, `vert` `#5f8a4a`, `bleu` `#3f83b8`, `gris` `#8296a3`, `bleugris` `#6d8fae`, `vairons` (bleu et brun) `#3f83b9`, `vairons2` (vert et ambre) `#5f8a4b` |
| `cheveux` | `coupe` | `noir` `#1b1716`, `brun` `#3d2619`, `chatain` `#74513a`, `miel` `#a97a41`, `blond` `#dcb364`, `roux` `#b3511f`, `sel` `#7d7a78`, `blanc` `#e9e5dc`, `mer` `#2a8fb8`, `rose` `#e06a9a`, `decolore` `#ecdcb6` |
| `mechecol` | `meche` | `noir` `#1b1716`, `chatain` `#74513a`, `miel` `#a97a41`, `blond` `#dcb364`, `roux` `#b3511f`, `blanc` `#e9e5dc`, `mer` `#2a8fb8`, `rose` `#e06a9a`, `decolore` `#ecdcb6`, `rouge` `#a81f33`, `violet` `#7a45a8`, `vert` `#3f9f78` |
| `poils` | `barbe` | `noir` `#1b1716`, `brun` `#3d2619`, `chatain` `#74513a`, `miel` `#a97a41`, `blond` `#dcb364`, `roux` `#b3511f`, `sel` `#7d7a78`, `blanc` `#e9e5dc`, `mer` `#2a8fb8`, `rose` `#e06a9a` |
| `moustachecol` | `moustache` | `pareil` (départ, la couleur de la barbe), `noir` `#1b1716`, `brun` `#3d2619`, `chatain` `#74513a`, `miel` `#a97a41`, `blond` `#dcb364`, `roux` `#b3511f`, `sel` `#7d7a78`, `blanc` `#e9e5dc`, `mer` `#2a8fb8`, `rose` `#e06a9a` |
| `bascol` | `bas` | `sable` `#c8b48a`, `ecru` `#efe6cf`, `kaki` `#6f7350`, `marine` `#25304f`, `gris` `#8b8f94`, `noir` `#26262a`, `tomette` `#8f4436`, `lavande` `#9a86c0`, `menthe` `#5db58d`, `citron` `#e9c93a` |
| `piedscol` | `pieds` | `sable` `#c8b48a`, `ecru` `#efe6cf`, `kaki` `#6f7350`, `marine` `#25304f`, `gris` `#8b8f94`, `noir` `#26262a`, `tomette` `#8f4436`, `lavande` `#9a86c0`, `menthe` `#5db58d`, `citron` `#e9c93a` |
| `chausscol` | `chaussettes` | `sable` `#c8b48a`, `ecru` `#efe6cf`, `kaki` `#6f7350`, `marine` `#25304f`, `gris` `#8b8f94`, `noir` `#26262a`, `tomette` `#8f4436`, `lavande` `#9a86c0`, `menthe` `#5db58d`, `citron` `#e9c93a` |
| `chapeaucol` | `chapeau` | `sable` `#c8b48a`, `ecru` `#efe6cf`, `kaki` `#6f7350`, `marine` `#25304f`, `gris` `#8b8f94`, `noir` `#26262a`, `tomette` `#8f4436`, `lavande` `#9a86c0`, `menthe` `#5db58d`, `citron` `#e9c93a` |
| `lunettescol` | `lunettes` | `sable` `#c8b48a`, `ecru` `#efe6cf`, `kaki` `#6f7350`, `marine` `#25304f`, `gris` `#8b8f94`, `noir` `#26262a`, `tomette` `#8f4436`, `lavande` `#9a86c0`, `menthe` `#5db58d`, `citron` `#e9c93a` |

## Marquages indépendants

| Emplacement | Choix |
|---|---|
| `poitrail` | `aucun` `tchatche` `saint-pastaga` `carreausserie` `vinoboulie` `cochonnou` `oranginette` `decathlong` `ricarreau` `pastag-tv` `epique` `ms-pastaga` `obtus` |
| `dossard` | `aucun` `tchatche` `saint-pastaga` `carreausserie` `vinoboulie` `cochonnou` `oranginette` `decathlong` `ricarreau` `pastag-tv` `epique` `ms-pastaga` `obtus` |
| `manches` | `aucun` `tchatche` `saint-pastaga` `carreausserie` `vinoboulie` `cochonnou` `oranginette` `decathlong` `ricarreau` `pastag-tv` `epique` `ms-pastaga` `obtus` |
| `nomdos` | `aucun` `prenom` |
| `numero` | `aucun` `n0` `n1` `n3` `n7` `n9` `n10` `n11` `n13` `n18` `n22` `n31` `n64` `n81` `n99` `n690` `n710` `n730` |
| `role` | `aucun` `pointeur` `milieu` `tireur` |
| `ecusson` | `aucun` `boules` `cigale` `soleil` `ancre` `etoile` `federation` |
