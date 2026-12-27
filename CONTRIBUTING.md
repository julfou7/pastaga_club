# Contribuer à Pastaga Club

Commence par [installer le projet](README.md#démarrer-en-local). Pour une évolution importante, ouvre une issue afin de définir ce qui doit changer.

Le comportement attendu du jeu est décrit dans la [spec de gameplay](docs/GAMEPLAY.md). Si ta modification le change, mets la spec à jour dans la même pull request. Les agents de code suivent [AGENTS.md](AGENTS.md).

## Proposer une modification

Crée une branche à partir de la dernière version de main. Par exemple, pour travailler sur le dosage du tir, utilise les commandes suivantes.

```sh
git switch main
git pull --ff-only
git switch -c gameplay/dosage-tir
```

Vérifie les tests et la compilation avant l’envoi : GitHub ne le fait pas sur les pull requests.

```sh
npm test
npm run build
git status
git add -p
git commit -m "Ajuster le dosage du tir"
git push -u origin HEAD
```

Ajoute les nouveaux fichiers séparément avec `git add`. Ouvre ensuite une pull request vers `main`. Décris le changement, les étapes de test et le résultat attendu. Pour une modification visuelle, joins une capture sur mobile ou ordinateur.

## Mettre en ligne

Fusionne ta pull request sur `main`. GitHub compile, applique les nouvelles migrations D1, puis publie le site sur Cloudflare. L’adresse du site s’affiche à la fin de l’étape **Mise en ligne**, dans l’onglet Actions. Pour revenir en arrière, annule la pull request avec **Revert** et fusionne l’annulation. Les migrations déjà appliquées restent en place.

### Configuration initiale, une seule fois

1. Crée un compte Cloudflare et ouvre **Workers & Pages** pour choisir le sous-domaine `workers.dev`. Sans lui, la première publication échoue.
2. Crée un jeton d’API personnalisé (**Create Custom Token**) avec deux permissions seulement : **Account · Workers Scripts · Edit** et **Account · D1 · Edit**. Limite-le à ce compte.
3. Dans GitHub, ouvre **Settings › Secrets and variables › Actions** et ajoute `CLOUDFLARE_API_TOKEN`. L’identifiant du compte (`CLOUDFLARE_ACCOUNT_ID`) est dans les fichiers de `.github/workflows` : change-le si le compte change.
4. Dans l’onglet Actions, lance **Site** avec **Run workflow** sur `main`.

La base `pastaga-club` est créée à la première publication. Tant que le secret manque, la fusion fonctionne mais rien n’est publié.

L’offre gratuite de Cloudflare accepte 100 000 requêtes par jour, et le jeu n’en envoie que lorsqu’il se passe quelque chose : environ 160 pour une partie de 24 minutes à quatre joueurs. Le quota se remet à zéro chaque jour à 0 h UTC. Pour le dépasser, passe le compte sur **Workers Paid**. Le déploiement reste le même.

### Connexion Google, une seule fois

C’est fait depuis le 24 décembre 2026 : le projet Google s’appelle `Pastaga Club` et son ID client est dans [`lib/google.mjs`](lib/google.mjs). Ces étapes servent à le refaire. Si `clientId` est vide, le jeu cache la connexion.

1. Dans la [console Google Cloud](https://console.cloud.google.com/auth/overview), crée un projet `Pastaga Club`, puis configure **Google Auth Platform** : public **Externe**, page d’accueil `https://pastaga-club.julianfouillade.workers.dev`, règles de confidentialité à la même adresse suivie de `/confidentialite`. N’ajoute ni logo ni champ d’application (scope).
2. Dans **Clients**, crée un client **Application Web**. URI de redirection autorisé, avec la barre finale : `https://pastaga-club.julianfouillade.workers.dev/`. Pour essayer la connexion en local, ajoute aussi `http://localhost:5173/` : il n’est pas enregistré aujourd’hui.
3. Dans **Audience**, publie l’application. En mode test, seuls les comptes invités peuvent se connecter.
4. Copie l’**ID client** (`….apps.googleusercontent.com`) dans `clientId`. Il est public. Le jeu ne se sert pas du code secret : ne le copie nulle part.

Un nouveau domaine demande un nouvel URI de redirection.

## Points de vigilance

- Conserve les unités physiques en mètres, secondes et kilogrammes dans le moteur. Les fiches de boules utilisent les grammes et millimètres.
- Pour toute évolution du calcul des points ou de la physique, ajoute un cas reproductible sous `tests/`.
- Pour les salons, vérifie la même partie depuis deux fenêtres indépendantes. Les deux joueurs doivent observer les mêmes positions et le même score.
- Après une modification de `db/schema.ts`, exécute `npm run db:generate`, relis le SQL, puis applique la nouvelle migration avec `npm run db:local`. Ajoute la migration et ses métadonnées au commit. Laisse les migrations déjà appliquées intactes.
- Garde les jetons, données de session et bases locales hors du dépôt. Une invitation à jouer ne donne aucun droit sur le code.
