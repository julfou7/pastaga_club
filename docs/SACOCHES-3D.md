# La 3D des sacoches

Demandées par Julian le 27 décembre 2026 : les sacoches des joueurs, visibles sur le côté du terrain pendant la partie. Suivi : issue [#53](https://github.com/julfou7/pastaga_club/issues/53).

**Ce qui existe** : les cinq sacoches, leurs noms et leurs conditions (`lib/bags.mjs`), et l'onglet « Sacoche » de « Mon joueur » (`app/Skins.jsx`), avec des dessins à plat (`app/Bags.jsx`). Tout est caché aux joueurs tant que les modèles manquent (`soon`). Pour voir l'onglet : dans la console du navigateur, `localStorage.setItem("pc-bientot", "true")`, puis recharger.

**Ce qui manque** : les modèles, leur place au sol, et l'envoi du choix en ligne.

## Les cinq modèles

Tailles réelles, posés au sol. Les dessins du menu donnent les couleurs, pas le style.

| Nom dans le code | Quoi | Taille (long × large × haut) | Condition |
| --- | --- | --- | --- |
| `sac-chaussette` | Trois boules au fond d'une seule chaussette de foot, un nœud au bout. Blanche, deux bandes rouges, pointe noire | 30 × 9 × 9 cm | Au départ |
| `sac-decathlong` | Trousse souple grise, fermeture et liserés vert citron, logo DÉCATHLONG en blanc | 26 × 10 × 10 cm | Niveau 2 |
| `sac-toile` | Toile écrue, liserés et logo OBTUS bordeaux, anse en cuir | 28 × 11 × 11 cm | Niveau 4 |
| `sac-concours` | Mallette semi-rigide noire, liserés, logo et anse jaunes | 30 × 12 × 12 cm | 15 victoires en multi |
| `sac-cuir` | Cuir brun usé, deux sangles à boucle de laiton, coutures, logo OBTUS crème | 28 × 11 × 11 cm | 25 victoires en multi |

## Règles

- **Où** : sur le côté du terrain (Julian, 27 décembre 2026), au sol, entre la ligne et la bordure, contre la bordure : `|x|` d'environ 2,45 m. **Pas derrière la bordure** : haute de 17 à 28 cm, elle cacherait une sacoche de 11 cm depuis la vue de jeu.
- **Combien** : une par joueur, donc trois par côté au plus (3 contre 3). Chaque équipe a son côté.
- **À quelle distance** : à 9,3 m, 10,3 m et 11,3 m du rond, sans dépasser la ligne du fond. Plus près, le bord sort de l'écran d'un téléphone droit. Comme on change de sens à chaque mène, les sacoches changent de bout avec les joueurs.
- **Taille à l'écran** : sur un téléphone droit de 411 × 891 points, une sacoche de 28 cm y fait 14 à 17 points de large. La couleur et la forme doivent se lire de loin ; le logo ne se lira que de près.
- **Un ordi** n'en a pas : proposition, à confirmer avec Julian.
- **Décorative** : elle ne change aucun lancer. Une boule sortie peut rouler jusqu'à la bordure : elle passerait à travers la sacoche, à vérifier à l'image.
- **Marques inventées seulement** : OBTUS et DÉCATHLONG, dont les logos sont prêts dans [MARQUES.md](MARQUES.md). Aucun vrai logo, nom de modèle ni photo.
- **Ni bleu ni orange** : ce sont les couleurs des équipes.
- **Légère** : six sacoches au plus à l'écran, chargées seulement si elles servent, sans ralentir les jauges.

## Pistes gratuites

Modèles CC0 de [Poly Haven](https://polyhaven.com/fr/models), repérés par leur nom, pas encore essayés dans le jeu. Leur emploi attend l'avis de Julian.

- `vintage_suitcase` (16 474 faces, à alléger) : base possible pour une mallette.
- `wicker_basket_01` et `wicker_basket_02` : un panier, comme variante.
- `measuring_tape_01` (2 868 faces) : le mètre des boules serrées, plus tard (#16).

Aucun sac souple n'y figure.

## Pour finir

1. Ajouter les modèles et les poser dans `lib/court.js`.
2. Garder le choix (`pc-sac`) et l'envoyer en ligne, comme le cochonnet : `but` dans `app/Club.jsx`, `app/Collection.jsx` et `lib/service.mjs`.
3. Retirer `soon` dans `lib/bags.mjs`, sacoche par sacoche : l'onglet apparaît tout seul. Commencer par la chaussette, que tout le monde a.
4. Mettre à jour `docs/GAMEPLAY.md`. Montrer une image à Julian avant la mise en ligne.
