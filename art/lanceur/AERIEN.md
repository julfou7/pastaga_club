# Le gaucher aérien

En entraînement, le lanceur joue automatiquement en gaucher aérien. Ailleurs, le geste classique reste actif par défaut. Dans Mon profil → Mon geste, le choix est enregistré sur cet appareil. Le lien `/?geste=aerien` permet aussi un essai temporaire. Seul le lanceur local utilise ce choix. La V2 interpole la préparation avec des tangentes continues aux poses intermédiaires pour éviter un freinage parasite à l’armé. Pour garder la même main entre deux actions, le point et le but sont également en miroir. Seul le clip debout reçoit le balancier modifié. Le matériau du polo remet les inscriptions et les écussons à l’endroit dans les zones imprimées de la texture, sans modifier le squelette ni la prise de la boule.

## Deuxième essai, préparation complète

[Face, 3,52 s](preparation-face.mp4) · [Dos en jeu, 4,20 s](preparation-dos.mp4). Sur le port, parcours moi, visée verrouillée puis deux jauges et lâcher vers 3,4 s. Le cadreur utilise ownView dès la première jauge. Les jauges de Board.jsx sont recomposées avec les valeurs de la capture. Le cartouche du point reste visible. La planche, le squelette et les fichiers nommés aerien-*.mp4 plus bas montrent le premier essai.

Sur le plan de profil à 25 images/s, de 02:15,48 à 02:18,04, on distingue environ 1,4 s d’installation avec la main basse, puis le recul de la main. Le bras passe près de l’horizontale vers 02:17,28 et atteint son sommet vers 02:17,60, avant la descente rapide. La caméra coupe avant la séparation des doigts. Le zéro retenu vers 02:18,20 est estimé. La torsion exacte n’est pas mesurable sur ce seul profil.

Dans le prototype, les angles bassin–cou mesurés sur le squelette sont d’environ 15° au début, 31° quand la main descend à la verticale et 48° en fin d’armé. La correction asymétrique du haut du tronc atteint 13° et le regard compense la rotation. Ces réglages dans `lib/gesture-profiles.mjs` sont des choix d’animation. Ils s’effacent avant le lâcher.

Sur le tir du joueur, le premier appui lance la préparation dès le début des jauges. La caméra passe derrière l’épaule et la loupe se retire pendant le réglage. L’armé dure jusqu’à 2,26 s et peut attendre la deuxième validation. Une validation rapide raccourcit cette phase. Les 460 dernières millisecondes et la simulation restent sur l’horloge du jeu. En mouvement réduit, la préparation pendant les jauges est désactivée.

## Lecture des images

Fichier fourni, 25 images/s. Mesures visuelles approximatives dans le plan de l’image, angles du bras depuis la verticale descendante. Aucun extrait ni son de la référence dans les fichiers.

- 00:52, mise en place, bras bas. La caméra coupe avant le lancer.
- 02:17,5 à 02:18,0, profil du côté lanceur. Au sommet, le poignet est environ 20 à 30° au-dessus de l’horizontale arrière. Le buste penche vers la cible, les genoux restent souples. Redressement amorcé avant la coupe.
- 13:23,4 à 13:23,64 et 13:43,92 à 13:44,16, profil opposé. Sur ces deux passages, le bras lanceur passe sous l’épaule vers 13:23,48 et 13:44,00 puis remonte devant en environ quatre images. Le bras libre remonte derrière. La main est floue ou masquée, la séparation exacte de la boule reste incertaine.
- 00:37, de face, retour de la main vers l’intérieur. Vers 13:26, expiration visible après le tir. Les mimiques de tension et le souffle avant la visée restent des propositions d’animation.

## Réglages du premier essai

Sur le squelette de base à -0,55 s, environ 113° en arrière, contre 83° pour le tir existant. Pied lanceur avancé de 8 cm environ. À 0 s, 47° vers l’avant, puis 106° à +0,31 s. Le temps est celui du clip. Le jeu conserve ses corrections de vitesse, son instant de lâcher par type de tir et sa simulation. Les appuis et le transfert du bassin viennent du clip partagé. Les clés right et left désignent toujours les rôles du clip avant réflexion.

V3. En entraînement, une seule boule est affichée dans les mains, de la préparation au lâcher. Entre 0,1 et 1,35 s, la main droite vide peut approcher la bouche. La gauche conserve la prise de tir. Hors entraînement, le profil V2 reste inchangé. Aucun délai ajouté. Sur le dernier tir du joueur à deux points d’écart ou moins, environ une fois sur trois, le buste se penche entre +0,32 et +1,22 s. Le score utilisé est celui d’avant le tir. Le côté est indépendant de la trajectoire.

Dans scène famille, après le tour, les champs facultatifs sont le style, la tension signée et le souffle de 0 à 1. Les poses sont forcées pour la planche. Bleu pour le geste actuel, rouge pour l’essai. Les profils sont pris côté lanceur. Le ralenti schématique aligne les deux profils et coupe entre la préparation et le balancier. Il montre la boule jusqu’au lâcher.

[Planche des avatars](aerien.jpg) · [Ralenti du squelette](aerien.mp4)

![Souffle, balancier, accompagnement et réaction, de profil et de dos](aerien.jpg)

## Voir le geste habillé

- [Face en pied, 8 s](aerien-face.mp4). Même clip et même chronologie que le profil, avec `vues=pied`.

- [Profil en pied, 8 s](aerien-profil.mp4). Clip de contrôle à 25 images/s. Le souffle et la réaction sont forcés pour la démonstration. Lâcher à 6,40 s. La boule de tir disparaît à cet instant dans la scène de contrôle.
- [Tir en situation, 1,25 s](aerien-jeu.mp4). Capture de `scene/jeu.html` avec le moteur du jeu, en 78 pas de 16 ms, sans ralenti. Le rendu hors ligne n’est pas une mesure de performances. La caméra suit la boule après le lâcher.

## Réutiliser la méthode

1. Choisir deux ou trois plans de profil, caméra fixe à hauteur du buste, en pied, si possible du côté lanceur. Relever la fréquence, les numéros d’image au sommet, à la verticale, au lâcher et à la fin du geste. Calculer chaque temps par (image − image du lâcher) / fréquence. Si une coupe masque le lâcher, conserver une plage d’incertitude. Relever les angles épaule–poignet et bassin–cou, les appuis et le sens de la main de dos.
2. Dans `lib/gesture-profiles.mjs`, prendre `profiles.aerien` comme exemple. Les angles ajoutés au clip sont en degrés. Les triplets indiquent début, sommet et fin en secondes. `hand` choisit le côté, `stance` le transfert du tronc sur les appuis du clip, `arm` le balancier et le contrepoids. `cadence` agit sur les corrections autour de zéro. `every: 0` désactive le rituel ou la réaction. Garder les corrections de balancier nulles au lâcher.
3. Le profil se superpose à `gestes.bin` à la lecture dans `lib/lanceur.js`. Aucun corps ni clip à exporter pour ces réglages. Les jambes restent celles du clip. Seul un nouveau mouvement hors de cette base demanderait de revoir `geste.py`. L’identité reste dans `lib/people.mjs`. Pour un futur casting, associer une clé de style et un entier stable à une identité, résoudre `profileOf(clé, entier)` à l’entrée en scène et conserver le chargement des seuls participants via `personsOf` et `invite`. Cette branche ne change ni la sélection des joueurs ni le tournoi.
4. Tester avec `node --test tests/aerien.test.mjs tests/gesture.test.mjs tests/cameras.test.mjs`. Comparer ensuite dans le jeu avec et sans `?geste=aerien`. Vérifier la main libre, les pieds, les inscriptions et la continuité du lâcher.
5. Pour refaire le film dans un dossier de sortie vide, depuis la racine, renseigner `CHROME` avec le chemin du navigateur si nécessaire. Remplacer `aerien` par la clé du profil à essayer.

```sh
node art/lanceur/scene/serveur.mjs 'famille.html?gens=:tire:-6.4:1:0:aerien&seul=1&vues=profil&w=448&h=560&film=1' /tmp/controle-geste
ffmpeg -framerate 25 -i /tmp/controle-geste/pose%d.jpg -frames:v 200 -pix_fmt yuv420p -crf 17 -movflags +faststart /tmp/controle-geste/profil.mp4
```

[Vue joueur de dos, 6 s](aerien-joueur.mp4) — parcours moi, tir au fer sur le port, siège 0. Visée, direction, longueur, lâcher vers 4,34 s puis suivi de la boule. Les jauges de Board.jsx sont superposées aux images de jeu avec les valeurs enregistrées pendant la prise. Les autres commandes sont masquées. La loupe recouvre partiellement le bras pendant la visée.

## V3 — bras libre

Sur le plan de face à 00:36,5, la manche rouge est à gauche de l’image (bras droit du joueur). De profil à 13:22–13:23,7 puis 13:43,7–13:44,2, le coude droit monte derrière le tronc, la main se rapproche du dos puis le coude se déplie pendant que la gauche accélère sous l’épaule. Le bras droit dépasse alors l’horizontale. Les chevauchements empêchent de mesurer précisément la flexion du coude et la rotation hors du plan.

Les clés de `freeArm` dans `lib/gesture-profiles.mjs` corrigent l’épaule, le coude et l’ouverture latérale avant miroir. Sur le corps de base, la ligne épaule–poignet projetée de profil atteint environ 91° à −0,60 s, puis 107° au lâcher depuis la verticale basse. Ce sont des mesures du rendu 3D. Le choix de souffler sur la droite libre est une interprétation du rituel décrit, sans transfert de boule.

### Mains du lanceur d’entraînement au tir

Le clip d’origine garde la pose de prise sur la main de réserve. La variante d’entraînement n’affiche aucune boule dans cette main. Dans `bodyOf`, la pose libre aligne le poignet sur l’avant-bras et fléchit progressivement les doigts du côté du petit doigt. Avant miroir, `hand_l` désigne la main libre et `hand_r` la main de tir.

Sur le corps de base, le poignet est à environ 121 mm de la base du majeur. Ses segments mesurent environ 40, 32 et 30 mm, bout estimé à partir des sommets de peau pondérés. La boule mesure 74 mm de diamètre. Les doigts libres sont raccourcis le long de leurs axes (16 %, 12 % pour le pouce), sans changer leur épaisseur ni la paume. Le majeur libre mesure alors environ 86 mm. La main de tir conserve sa géométrie de prise jusqu’au lâcher. La correction s’applique ensuite sur 120 ms.

Pour vérifier une retouche, comparer les matrices de la main de tir et des quinze phalanges avant et jusqu’à t = 0, ainsi que la piste `boule`, avec le clip avant retouche. En vue joueur portrait, examiner attente, souffle, sortie de boule et accompagnement.
