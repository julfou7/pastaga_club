# La 3D des sacoches

Demandées par Julian le 27 décembre 2026 : les sacoches des joueurs, visibles sur le côté du terrain pendant la partie. Suivi : issue [#53](https://github.com/julfou7/pastaga_club/issues/53).

Les modèles sont construits par le code au chargement du terrain, comme les ronds de lancer : aucun fichier à télécharger, aucun modèle extérieur. Ce qu'en voit le joueur est dans [GAMEPLAY.md](GAMEPLAY.md#sacoches).

| Quoi | Où |
| --- | --- |
| Noms, blagues, conditions | `lib/bags.mjs` |
| Modèles, tissus peints, ombre | `lib/bag-models.js` |
| Places au sol | `lib/bag-spots.mjs`, appelé par `lib/court.js` |
| Images du menu et de [l'affiche du début de partie](GAMEPLAY.md#présentation-des-joueurs), prises sur les modèles | `public/sacs`, refaites par `node scripts/sacs.mjs` après un changement de modèle |
| Choix du joueur | `pc-sac` sur l'appareil, `sac` dans la partie, vérifié par `lib/service.mjs` |

![Les huit sacoches](sacoches/huit-sacoches.webp)

## Les huit modèles historiques

Tailles réelles, posés au sol. La chaussette et les quatre à gagner suivent les dessins fournis par Julian le 29 décembre 2026. Les trois kits ringards suivent ses photos du même jour, sans la marque du vendeur.

| Nom dans le code | Quoi | Taille (long × large × haut, sans les anses) | Condition |
| --- | --- | --- | --- |
| `sac-porte-boules` | Râtelier en plastique noir, huit boules de plage du jeu, avec la même matière que sur le terrain (`bouleMaterial` dans `lib/boules.js`), quatre bleues et quatre rouges, deux cochonnets et une place vide | 30 × 7 × 20 cm | Au départ, porté par défaut |
| `sac-valisette` | Valisette noire debout, liseré jaune, « JEU DE BOULES » du même jaune | 24 × 9 × 16 cm | Au départ |
| `sac-coffret` | Coffret en bois clair ouvert, six boules chromées, poignée noire | 26 × 17 × 6 cm, 23 cm avec le couvercle | Au départ |
| `sac-decathlong` | Trousse souple grise, fermeture et liserés vert citron, logo DÉCATHLONG en blanc | 26 × 10 × 10 cm | 3 600 points d’expérience |
| `sac-chaussette` | Trois boules au fond d'une seule chaussette de foot, un nœud rouge au bout. Blanche, deux bandes rouges, pointe noire | 30 × 8 × 8 cm | 9 000 points d’expérience |
| `sac-toile` | Toile écrue, liserés et logo OBTUS bordeaux, anse en cuir | 28 × 11 × 11 cm | 25 000 points d’expérience |
| `sac-concours` | Mallette semi-rigide noire, liserés, logo et anse jaunes | 30 × 12 × 12 cm | 60 victoires en multi |
| `sac-cuir` | Cuir brun usé, deux sangles à boucle de laiton, coutures, logo OBTUS crème | 28 × 11 × 11 cm | 130 victoires en multi |

## Règles

- **Où** : sur le côté du terrain (Julian, 27 décembre 2026), au sol, entre la ligne et la bordure : le milieu à 19 cm de la bordure du terrain (`boards` dans `lib/maps.mjs`), soit `|x|` de 2,36 à 2,52 m. **Pas derrière la bordure** : haute de 17 à 28 cm, elle cacherait une sacoche de 11 cm depuis la vue de jeu.
- **Combien** : une par joueur, donc trois par côté au plus (3 contre 3). Chaque équipe a son côté.
- **À quelle distance** : à 9,3 m, 10,3 m et 11,3 m du rond, sans dépasser la ligne du fond. Plus près, le bord sort de l'écran d'un téléphone droit. Comme on change de sens à chaque mène, les sacoches changent de bout avec les joueurs.
- **Taille à l'écran** : sur un téléphone droit de 411 × 891 points, une sacoche de 28 cm y fait 14 à 17 points de large. La couleur et la forme doivent se lire de loin ; le logo ne se lira que de près.
- **Un ordi** du casting Multi classique adulte ou du tournoi à deux apporte sa sacoche dès la présentation. Les autres ordis, dont les remplaçants, restent sans sacoche.
- **Décorative** : elle ne change aucun lancer. Une boule sortie peut rouler jusqu'à la bordure : elle passe à travers la sacoche.
- Les logos fictifs figurent dans [MARQUES.md](MARQUES.md). Aucun vrai logo, nom de modèle ni photo.
- **Ni bleu ni orange**, les couleurs des équipes, sauf les boules du porte-boules, raccord avec les boules de plage (Julian, 29 décembre 2026).
- **Légère** : six sacoches au plus à l'écran, trois dessins par image et un pour l'ombre, construites seulement si un joueur les porte.

## Sept éditions de club (#399)

Dans `edition`, les pièces sont en millimètres avant conversion en mètres. Une seule face imprimée par sac, un lot de pièces teintées et, pour les fermoirs, un lot métallique. Le marine du sac à dos reste sombre pour le distinguer du bleu d’équipe. Le nom du casse-croûte suit le registre de sponsors. Chaque sac a son propre palier. Après un changement du dessin, régénérer les vignettes avec `node scripts/sacs.mjs`.

| Sacoche | Construction | Condition |
| --- | --- | --- |
| **Le casse-croûte** | Vichy, couvercle crème et écusson du charcutier | 7 900 points d’expérience |
| **Sac à dos ELDÉRAPE** | Toile marine, double compartiment et poche frontale | 38 victoires en multi |
| **Le vestiaire MS PASTAGA** | Sac de club bordeaux à deux anses | 8 500 boules en multi |
| **Housse OBTUS** | Étui nervuré et logement jaune du cochonnet | 2 tournois à deux gagnés |
| **Sellerie SHILTONTON** | Cuir cognac et surpiqûres crème | 162 victoires en multi |
| **Le cuir de minuit** | Cuir noir et deux boucles argentées | 202 victoires en multi |
| **Le coffre des finales** | Mallette carbone et fermoirs dorés | 4 tournois à deux gagnés |
