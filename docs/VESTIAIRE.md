# Le vestiaire du club

Prototype de la branche `feat/vestiaire-club`. Le menu demeure caché par défaut. Pour l’essayer, ouvrir la page d’accueil locale avec `?essai=perso`, puis **Catalogue**. `?essai=non` retire le raccourci. Utiliser un profil de navigateur de test, car **Garder** emprunte le vrai parcours de sauvegarde.

[Les rendus de la cabine](../art/lanceur/vestiaire.jpg) · [La tenue dans le rond](../art/lanceur/vestiaire-terrain.jpg) · [Toutes les références, conditions et pièces restant à produire](VESTIAIRE-INVENTAIRE.md)

## Point de départ

Le jeu avait 150 variantes de personnage dans six onglets, 86 couleurs et 88 références de matériel. Parmi celles-ci, 44 étaient utilisables dans Mon joueur (7 séries de boules, 13 cercles, 14 cochonnets, 8 sacs dont le cuir, la toile et la mallette de concours, 2 maillots). Les 44 autres étaient déclarées à venir (16 finitions et décors de boules, 12 motifs de gravure, 8 encres, 8 striages). Les tenues avaient des icônes. Le corps porté en partie et les teintes étaient déjà sélectionnés par le profil.

La branche ajoute quatre hauts, la cabine et une vue transversale. Les **242 entrées** ne représentent pas 242 maillages. Les couleurs sont exclues de ce total.

| Statut | Nombre | Portée |
|---|---:|---|
| Essayage | 43 | Choix rendus dans la cabine et sur le lanceur, y compris les retraits d’accessoires et certaines coupes partageant la même géométrie |
| Équipement | 44 | Références existantes à choisir dans Mon joueur, consultables ici |
| À compléter | 111 | Icônes ou approximation du corps, détails 3D à terminer. La liste comprend aussi les attitudes |
| À produire | 44 | Matériel encore masqué dans le jeu. Son entrée dans la liste ne le débloque pas |

## Les quatre hauts

| Haut | Construction et association suggérée | Objectif du haut |
|---|---|---|
| Calanque | Polo de club à chevron contrasté, short, bob, bracelet tressé | Dès le départ |
| Mistral | Veste blanche à glissière, parements marine et rouge, écusson géométrique, pantalon marine, chiffon | Niveau 3 de la campagne de tir |
| Sélection des Îles | Sélection nationale fictive, panneaux de couleur d’équipe, manches marine, montre | Gagner un tournoi à deux |
| Finale Minuit | Veste de soirée marine, filets or et motifs en V, sacoche cuir | Essai premium gratuit uniquement |

Ces associations n’attribuent aucune pièce en bloc. Chaque emplacement a sa condition propre. Un couvre-chef masque la coupe sans la supprimer. Les accessoires de ceinture sont mutuellement exclusifs. Le chiffon reste à la hanche pour ne pas empiéter sur la prise d’une boule. Au lancer, les deux mains et les points de prise restent ceux du squelette. Les brassards et la montre sont portés sur le bras libre. Le dos garde l’inscription du jeu.

**Limites de la première passe.** Les vêtements complètent le polo et le bermuda existants par des formes articulées. Les plis, le raccord des coudes, la jonction au col et la chute du tissu restent à affiner sur les sept corps. Les accessoires rigides et les cheveux restent stylisés. Le zoom vise le buste. Les pieds ont les baskets et teintes du jeu. Les autres chaussures, les modèles de barbe supplémentaires, les trophées et les gravures restent listés dans l’inventaire. Les essais de performance physique sur téléphone et la validation de toutes les poses sont à faire avant ouverture publique.

## Production

1. Conserver les clés de `lib/perso.mjs` et `lib/skins.mjs`. Ajouter une entrée nommée, son icône dans `app/PersoIcons.jsx` et sa condition dans le système existant. Les critères reprennent les compteurs du joueur, sans tirage de récompense, achat, statistique de combat ou bonus physique.
2. Pour une pièce portée, implémenter le rendu dans `lib/club-kit.js`, les empiècements dans `lib/lanceur.js` et les ajustements du maillage au repos dans `lib/cup-shape.js`. Conserver le squelette commun. `lib/people.mjs` transmet les choix sans nouveau format de profil. `lib/fitting.js` importe le même lanceur à la demande et ne dessine qu’au changement de vue ou de tenue.
3. Ajouter uniquement les choix essayables à `lib/vestiaire.mjs`. Régénérer l’inventaire par `node art/lanceur/inventaire.mjs`. Tester les seuils, le choix précédent et le retour à une IA via `node --test tests/vestiaire.test.mjs tests/perso.test.mjs tests/people.test.mjs tests/skins.test.mjs tests/cup-looks.test.mjs`.
4. Refaire la planche avec le serveur local de `art/lanceur/scene/serveur.mjs` et la scène `vestiaire.html`. La scène prépare quatre associations et appelle `fitting.show` pour chacune des quatre vues. Tester aussi les deux latéralités dans le rond.

Les familles de produits s’inspirent des rubriques publiques [Décathlon](https://www.decathlon.fr/tous-les-sports/petanque/accessoires-de-petanque), [Obut](https://www.obut.com/fr/4-accessoires-vetements), [MS Pétanque](https://ms-petanque.com/fr/15-accessoires-petanque) et [La Boule Bleue](https://www.laboulebleue.fr/fr/17-accessoires-de-jeu). Les graphismes sont construits dans le moteur du jeu. Aucun visuel marchand n’est embarqué.
