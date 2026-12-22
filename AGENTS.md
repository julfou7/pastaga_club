# Pastaga Club, consignes pour les agents et les contributeurs

Jeu de pétanque 3D en ligne et sur le même écran. Ce fichier s'adresse à toute personne ou tout agent de code (Claude, ChatGPT/Codex, etc.) qui travaille sur le dépôt.

## À lire selon la tâche

| Tâche | Document |
| --- | --- |
| Règles, tir, boules, ordis, tours, temps de jeu | [docs/GAMEPLAY.md](docs/GAMEPLAY.md), **avant** de modifier le code |
| Installation et carte des fichiers | [README.md](README.md) |
| Branches, pull requests, configuration de Cloudflare | [CONTRIBUTING.md](CONTRIBUTING.md) |

## Règles de travail

- **Une fusion sur `main` est une mise en ligne publique.** Passe par une branche et une pull request. Un agent ne fusionne pas et ne pousse pas sur `main` sans l'accord explicite d'une personne de l'équipe.
- **Un changement de gameplay met à jour `docs/GAMEPLAY.md` dans la même pull request.** Si le code et la spec se contredisent, signale-le au lieu de choisir en silence.
- **Chaque bug ou évolution traité a son issue GitHub.** Un agent la crée de lui-même avant de commencer, sans attendre qu'on le demande :
  - Cherche d'abord une issue existante, ouverte ou fermée, pour éviter un doublon.
  - Décris le problème du point de vue du joueur et le résultat attendu. Mets le label `bug`, `enhancement` ou `documentation`.
  - Écris `Closes #N` dans la pull request : l'issue se ferme à la fusion. Si le travail est déjà fusionné sans issue, crée-la, cite la pull request, puis ferme-la.
  - Une retouche mineure (faute de frappe, lien) n'a pas besoin d'issue.
- Un changement de règle ou de geste touche aussi l'aide affichée dans le jeu (`Instructions` dans `app/Club.jsx`) et la partie « Jouer » du README.
- L'interface, la documentation et les messages de commit sont en français.
- Aucun secret, jeton ou identifiant de base dans le dépôt.

## Commandes

Node.js 24 (`.nvmrc`) et npm.

```sh
npm ci
npm run db:local             # crée ou met à jour la base locale
npm run dev                  # http://localhost:5173
npm run db:generate          # après une modification de db/schema.ts, crée la migration
npm test
npm run build
npm run deploy -- --dry-run  # après le build, ne contacte pas Cloudflare
```

`npm test`, `npm run build` et le `--dry-run` tournent sur chaque pull request. `npm run lint` n'en fait pas partie : il signale déjà 2 erreurs au 22 décembre 2026. N'en ajoute pas.

## Architecture

- `lib/game.mjs` (règles) et `lib/physics.mjs` (physique) ne dépendent ni de React ni du réseau. Le navigateur et le serveur exécutent le même code.
- En local, le navigateur applique les coups avec `perform`. En ligne, il les envoie à `POST /api/club` et le serveur (`lib/service.mjs`) les valide et les simule. Une règle ne doit donc jamais vivre seulement dans l'interface.
- Il n'y a pas de WebSocket. Chaque joueur en ligne interroge le serveur environ une fois par seconde.
- Un salon est une ligne de la table `rooms` : l'état complet en JSON, plus une `version` qui empêche deux écritures simultanées de s'écraser.

## Mise en ligne

Le jeu est en ligne depuis le 22 décembre 2026 : **https://pastaga-club.julianfouillade.workers.dev**

Ce qui est en place :

- **Hébergement** : Cloudflare Workers pour le site et l'API, base D1 `pastaga-club` pour les salons, sur le compte Cloudflare de Julian.
- **Publication automatique** : [`.github/workflows/site.yml`](.github/workflows/site.yml). Sur une pull request, il teste et compile sans publier. Sur `main`, il enchaîne avec [`scripts/deploy.mjs`](scripts/deploy.mjs), qui crée la base si elle manque, applique les migrations, puis publie.
- **Accès** : secrets GitHub Actions `CLOUDFLARE_ACCOUNT_ID` et `CLOUDFLARE_API_TOKEN`. Le jeton en service n'a que les droits **Workers Scripts · Edit** et **D1 · Edit**. Un domaine personnalisé demanderait des droits supplémentaires.

Pour publier, fusionne la pull request et vérifie que l'étape **Mise en ligne** est verte dans l'onglet Actions. Ne publie pas depuis un poste local. Pour relancer une publication, utilise **Run workflow** sur `main`. Pour revenir en arrière, utilise **Revert** sur la pull request, puis fusionne l'annulation.

Points à connaître :

- Une annulation ne défait pas les migrations D1. Préfère des migrations qui ajoutent sans supprimer, et ne modifie jamais une migration déjà appliquée.
- Un salon vit jusqu'à 8 h après son dernier changement. Des parties commencées avant une publication continuent donc avec le nouveau code : si tu ajoutes un champ à l'état du jeu, accepte qu'il soit absent.
- L'offre gratuite de Cloudflare (100 000 requêtes par jour) ne tient qu'une demi-heure environ à 50 joueurs simultanés. Le passage à Workers Paid n'est pas décidé.
- L'ancien site en `chatgpt.site`, géré par Théo, est séparé. Les fusions ne le mettent pas à jour.
