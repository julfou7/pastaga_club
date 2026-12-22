# Contribuer à Pastaga Club

Commence par [installer le projet](README.md#démarrer-en-local). Pour une évolution importante, ouvre une issue afin de définir ce qui doit changer.

## Proposer une modification

Crée une branche à partir de la dernière version de main. Par exemple, pour travailler sur le dosage du tir, utilise les commandes suivantes.

```sh
git switch main
git pull --ff-only
git switch -c gameplay/dosage-tir
```

Vérifie les tests et la compilation avant l’envoi.

```sh
npm test
npm run build
git status
git add -p
git commit -m "Ajuster le dosage du tir"
git push -u origin HEAD
```

Ajoute les nouveaux fichiers séparément avec `git add`. Ouvre ensuite une pull request vers `main`. Décris le changement, les étapes de test et le résultat attendu. Pour une modification visuelle, joins une capture sur mobile ou ordinateur.

## Points de vigilance

- Conserve les unités physiques en mètres, secondes et kilogrammes dans le moteur. Les fiches de boules utilisent les grammes et millimètres.
- Pour toute évolution du calcul des points ou de la physique, ajoute un cas reproductible sous `tests/`.
- Pour les salons, vérifie la même partie depuis deux fenêtres indépendantes. Les deux joueurs doivent observer les mêmes positions et le même score.
- Après une modification de `db/schema.ts`, exécute `npm run db:generate`, relis le SQL, puis applique la nouvelle migration avec `npm run db:local`. Ajoute la migration et ses métadonnées au commit. Laisse les migrations déjà appliquées intactes.
- Garde les jetons, données de session et bases locales hors du dépôt. Une invitation à jouer ne donne aucun droit sur le code.
