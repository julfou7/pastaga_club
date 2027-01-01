# Pastaga Club, consignes pour les agents et les contributeurs

Jeu de pétanque 3D en ligne et hors ligne contre des ordis. Ce fichier s'adresse à toute personne ou tout agent de code (Claude, ChatGPT/Codex, etc.) qui travaille sur le dépôt.

## À lire selon la tâche

| Tâche | Document |
| --- | --- |
| Règles, tir, boules, ordis, tours, temps de jeu | [docs/GAMEPLAY.md](docs/GAMEPLAY.md), **avant** de modifier le code |
| Règlement officiel de la pétanque et écarts du jeu | [docs/REGLEMENT.md](docs/REGLEMENT.md) |
| Décor, caméras, foule, affichage du score | [docs/MISE-EN-SCENE.md](docs/MISE-EN-SCENE.md) |
| Personnage du joueur en 3D, écran « Mon joueur » | [docs/PERSO-3D.md](docs/PERSO-3D.md) et l'issue [#49](https://github.com/julfou7/pastaga_club/issues/49) |
| Sacoches des joueurs en 3D | [docs/SACOCHES-3D.md](docs/SACOCHES-3D.md) et l'issue [#53](https://github.com/julfou7/pastaga_club/issues/53) |
| Marques inventées : liste, logos, couleurs | [docs/MARQUES.md](docs/MARQUES.md) |
| Fabrication d'un décor ou du public dans Blender | Le `README.md` de son dossier dans [art](art) |
| Installation et carte des fichiers | [README.md](README.md) |
| Branches, pull requests, configuration de Cloudflare | [CONTRIBUTING.md](CONTRIBUTING.md) |

## Règles de travail

- **Une fusion sur `main` est une mise en ligne publique.** Passe par une branche et une pull request. Un agent ne fusionne pas et ne pousse pas sur `main` sans l'accord explicite d'une personne de l'équipe.
- **Toute modification du gameplay met à jour `docs/GAMEPLAY.md` dans la même pull request, systématiquement.** Cela vaut pour une règle, une valeur, la difficulté, une commande, les ordis, un mode ou un temps de jeu.
  - Corrige la section concernée et ajoute une ligne au journal. Sans cela, la pull request n'est pas prête à fusionner.
  - S'il manque dans la spec un comportement que tu as lu dans le code, ajoute-le. Décris ce que fait le jeu, pas une idée encore en issue.
  - Si le code et la spec se contredisent, préviens la personne qui t'a confié le travail **avant** de choisir lequel corriger.
- **Chaque bug ou évolution traité a son issue GitHub.** Un agent la crée de lui-même avant de commencer, sans attendre qu'on le demande :
  - Cherche d'abord une issue existante, ouverte ou fermée, pour éviter un doublon.
  - Décris le problème du point de vue du joueur et le résultat attendu. Mets le label `bug`, `enhancement` ou `documentation`.
  - Écris `Closes #N` dans la pull request : l'issue se ferme à la fusion. Si le travail est déjà fusionné sans issue, crée-la, cite la pull request, puis ferme-la.
  - Une retouche mineure (faute de frappe, lien) n'a pas besoin d'issue.
- **Chaque remarque de Codex dans une pull request devient une issue**, label `revue-codex`, créée par [`.github/workflows/codex.yml`](.github/workflows/codex.yml). Vérifie la remarque avant de corriger, puis ferme l'issue avec `Closes #N`, ou en expliquant pourquoi elle ne tient pas. Si Codex n'a pas pu relire (limite d'utilisation atteinte), aucune issue n'est créée.
- Revue de code (Codex) : écris les remarques en français, du point de vue du joueur quand il est touché.
- Un changement de règle ou de geste touche aussi l'espace « Comment jouer » du jeu (`lib/howto.mjs`) et la partie « Jouer » du README.
- L'interface, la documentation et les messages de commit sont en français.
- Écris les textes du jeu avec des espaces simples : `scripts/vite/french-spaces.mjs` rend insécable celui d'avant « ! », « ? », « : » et « ; », pour qu'un signe ne passe jamais seul à la ligne. Une requête SQL dans `lib` reste intacte.
- Aucun secret, jeton ou identifiant de base dans le dépôt.

## Commandes

Node.js 24 (`.nvmrc`) et npm.

```sh
npm ci
npm run db:local             # crée ou met à jour la base locale
npm run dev                  # http://localhost:5173
npm run db:generate          # après une modification de db/schema.ts, crée la migration
npm test
node scripts/dede.mjs        # phrases de Dédé : lesquelles sortent trop ou jamais, sur des parties simulées
npm run build
npm run deploy -- --dry-run  # après le build, ne contacte pas Cloudflare
```

**GitHub ne teste pas les pull requests**, pour tenir dans les 2 000 minutes incluses par mois. Lance `npm test`, `npm run build` et le `--dry-run` toi-même avant chaque fusion, sur la branche à jour avec `main`, et écris le résultat dans la pull request. GitHub les relance chaque nuit sur `main`, ou à la demande avec **Run workflow**. `npm run lint` n'en fait pas partie : il signale déjà 2 erreurs au 22 décembre 2026. N'en ajoute pas.

Pour le même bilan sur les vraies parties, lance **Bilan des phrases de Dédé** dans l'onglet Actions ([`.github/workflows/dede.yml`](.github/workflows/dede.yml)). Il lit la base sans rien publier.

Pour savoir ce que font les vrais joueurs avant de changer un réglage, lance **Bilan des vrais joueurs** ([`.github/workflows/meta.yml`](.github/workflows/meta.yml)) : la page à ouvrir est en bas de l'exécution, réservée aux membres du dépôt. Les données sont aussi dans le journal, en `gzip` et `base64`, pour refaire la page avec `scripts/meta.mjs`. `node scripts/meta.mjs --exemple=80 --page=/tmp/meta.html` montre la même page avec des parties simulées.

## Skill de design Impeccable

[Impeccable](https://github.com/pbakaus/impeccable) 4.13.20 (Apache 2.0) est copié dans `.claude/`, avec ses agents et ses hooks. Claude Code le charge tout seul. Sers-t'en pour l'interface : `/impeccable polish`, `/impeccable audit`, `/impeccable adapt`, etc.

- **Ce fichier et `docs/GAMEPLAY.md` passent avant ses conseils.** Le style du jeu est voulu : police Lilita One sur les titres et les boutons, ombres nettes, couleurs d'équipe. Le jaune, le crème et le blanc n'appartiennent à aucune équipe.
- L'interface, la documentation et les fichiers qu'il crée (`PRODUCT.md`, `DESIGN.md`) sont en français. Une remarque de ses contrôles est un avis à vérifier, pas un ordre.
- Il lit le HTML et le CSS, pas le terrain 3D. Pour le terrain, juge sur captures, sur téléphone (droit et couché) et sur ordinateur.
- Ses hooks (`.claude/settings.json`) s'exécutent au début d'une session, après chaque modification de fichier et en fin de tour. Au premier lancement, ils téléchargent un programme depuis les releases GitHub du projet et vérifient son empreinte. Ce programme n'est pas isolé. Pour couper les contrôles : `"hook": { "enabled": false }` dans `.impeccable/config.json`.
- Les statistiques d'usage sont désactivées dans `.impeccable/config.json`.
- Ne modifie pas les fichiers copiés. Pour une mise à jour, recopie-les depuis une version publiée, relis les différences et change le numéro ci-dessus.

## Architecture

- `lib/game.mjs` (règles) et `lib/physics.mjs` (physique) ne dépendent ni de React ni du réseau. Le navigateur et le serveur exécutent le même code.
- En local, le navigateur applique les coups avec `perform`. En ligne, il les envoie à `POST /api/club` et le serveur (`lib/service.mjs`) les valide et les simule. Une règle ne doit donc jamais vivre seulement dans l'interface.
- **Le jeu suit la fréquence de l'écran** (60, 90, 120 Hz ou plus) : `lib/court.js` dessine à chaque image que le navigateur lui donne, sans limite. La physique avance à pas fixe (1/360 s) et le lancer est filmé 120 fois par seconde, puis lu selon l'heure ([`lib/film.mjs`](lib/film.mjs)). N'ajoute jamais un mouvement ou une règle qui dépend du nombre d'images.
- **Chrome sur Android limite une page à 60 images par seconde**, même sur un écran 120 Hz, sauf sous un doigt qui bouge. L'aiguille, déplacée par le navigateur, y échappe. [`lib/screen.js`](lib/screen.js) confie l'affichage du terrain à un travailleur, qui n'est pas limité, sur les appareils puissants (`powerful`). Pour comparer sur un appareil : `?ecran=normal` dans l'adresse coupe, `?ecran=vite` force, `?ecran=auto` rend le choix au jeu. Pour tout ce qui suit l'image du terrain, utilise `nextPicture`, pas `requestAnimationFrame`.
- La netteté du terrain est réglée par `sharpness` dans `lib/court.js`. Si l'affichage passe sous 50 images par seconde ([`lib/pace.mjs`](lib/pace.mjs)) dans une vue où le joueur du rond n'est pas, le terrain se dessine avec moins de points jusqu'à la fin de la partie (1,6 million au plus). Pendant une jauge (`still`), seule la préparation des tirs personnalisés fait évoluer l’image, à 30 Hz avec une seule image en vol. La page ne sent pas le retard de la puce graphique : `createQueue` ([`lib/screen.js`](lib/screen.js)) retient l'image suivante tant que deux sont en route. L'image télé ([`lib/tele.js`](lib/tele.js)) ne s'affiche que sur un terrain marqué `high` et un appareil puissant ; `localStorage` `pc-rendu` à `haute` ou `normale` la force pour un essai. **N'ajoute rien qui se redessine à chaque image pendant une jauge** : l'aiguille passe avant le décor.
- Le serveur parle seulement quand le jeu change. Chaque joueur garde un WebSocket ouvert vers son salon ([`lib/live.mjs`](lib/live.mjs)) et reçoit l'état après un coup, une annonce, une arrivée ou une absence. Ses propres actions passent toujours par `POST /api/club`.
- Un salon a son Durable Object ([`lib/salon.mjs`](lib/salon.mjs)). Il traite un événement à la fois, prévient les joueurs et se réveille par une alarme pour le tour de l'ordi, la fin d'un tour ou une absence. Le reste du temps, il dort. **N'y mets ni `setInterval` ni `setTimeout`** : ils l'empêchent de dormir et consomment l'offre gratuite.
- Toutes les 10 s, le jeu envoie `ping`. Cloudflare répond `pong` sans réveiller le salon, et l'heure du dernier `ping` sert de preuve de présence. Le salon ne se réveille pour chercher un joueur silencieux que si au moins deux personnes sont là : au plus toutes les 15 s pendant un tour, une fois par minute hors du jeu.
- La liste des parties en attente a son propre Durable Object, `Hall` ([`lib/hall.mjs`](lib/hall.mjs)), un seul pour tout le site. Chaque salon le prévient quand il s'ouvre, change ou se ferme, puis une fois par minute tant qu'il est affiché ; sans nouvelles pendant 3 minutes, le salon est oublié. L'accueil le suit par WebSocket ([`lib/visit.mjs`](lib/visit.mjs)) et ne demande jamais rien en boucle. Un salon qui attend une heure coûte environ 120 requêtes Durable Objects, un visiteur une ou deux par passage. **N'y ajoute aucune donnée sur un joueur** : tout le monde peut lire cette liste.
- Un écran cache le terrain tant qu'il charge ([`app/Intro.jsx`](app/Intro.jsx)). En ligne, chaque appareil envoie une fois `here` quand il se lève, et le serveur retient l'ordi et le temps du tour jusque-là (`room.curtain`, 20 s au plus). **`here` ne change pas la `version`** : un lancer envoyé au même moment serait refusé.
- Le chat passe par ce même WebSocket ([`lib/reactions.mjs`](lib/reactions.mjs)) : le salon transmet les messages et les réactions sans lire ni écrire dans la base. **N'enregistre pas les messages** : la page de confidentialité le promet. D'une réaction, le réseau ne transporte que le nom, jamais le caractère. Garde les noms existants pour les jeux déjà ouverts. « Untel écrit » (`typing`) prend le même chemin, au plus une fois toutes les 3 s : **n'envoie jamais le texte en cours**.
- Un endroit montré à ses coéquipiers ([`lib/pings.mjs`](lib/pings.mjs)) prend le même chemin. **Le salon ne l'envoie qu'à la même équipe** : ne laisse jamais ce tri à l'interface, l'adversaire pourrait le lire. La marque de celui qui joue aussi (`off: true` l'enlève).
- Le temps s'arrête pendant que le joueur vise : son jeu envoie `aiming` par le WebSocket, au début avec le numéro de la boule et à la fin avec `false`, soit deux à six messages par boule. Le salon garde l'arrêt avec la connexion (`aimAt` dans `lib/salon.mjs`), **sans écrire dans la base**, et prévient tout le monde sans changer la `version`. L'arrêt est borné (`holding.most` dans `lib/game.mjs`) : n'enlève pas cette borne, un joueur bloquerait les autres.
- Le vote « Tirer ou pointer » (`isAsked`, `vote` dans `lib/game.mjs`) est une action `call` envoyée à `POST /api/club`, une requête par réponse. Elle porte le numéro de la boule (`seq`) et ne gêne ni une réponse ni un lancer envoyés au même moment (`room.calm`). **`view` retire les réponses de l'état envoyé à l'autre équipe.** Un tir forcé (`g.forced`) est public. Les phrases de Dédé sur le vote ne doivent rien changer à celles que les deux équipes entendent.
- Un échange de rôles (`planRoles`, `applyPlans` dans `lib/game.mjs`) est une action `role` : `kits` propose, `yes` répond à la proposition `plan`. Une seule proposition par équipe, gardée dans `g.plans` jusqu'à la mène suivante, ou appliquée tout de suite entre deux mènes et après la partie. **`kit` est la boule du joueur (jauges, physique, aspect), `roleOf(p)` son rôle (ordre, tir, textes)** : un échange change les deux à la fois. Ils ne diffèrent qu'après la partie, d'un échange fait pour la revanche jusqu'à son départ. Elle ne gêne pas un lancer envoyé au même moment (`room.calm`), et **`view` la retire de l'état envoyé à l'autre équipe.**
- Un ralenti demandé ([`lib/replay.mjs`](lib/replay.mjs)) est une action `replay` avec le numéro du tir (`shot`) : une requête, puis chaque appareil le refait à partir de `g.last`. Le serveur décale `room.ready`. **Toute durée du ralenti doit rester la même pour tous** (`replayTime`), sinon un joueur attendrait devant un jeu arrêté.
- **La mène suivante attend tout le monde** ([`lib/pause.mjs`](lib/pause.mjs)) : chaque joueur envoie `next` une fois par mène, `g.keen` garde les places prêtes, et l'alarme du salon lance la mène quand les 3 s d'affichage ou les 30 s d'attente sont passées.
- **Une pause demandée par les joueurs** ([`lib/halt.mjs`](lib/halt.mjs), à ne pas confondre avec `lib/pause.mjs`) est une action `halt` : sans `at`, elle demande ; avec le `at` de la demande, elle répond (`yes`) ou se dit prête à reprendre, et `force` reprend sans les absents. `g.halt` est public. Pendant la pause, le serveur refuse toute autre action de jeu, et le salon ne se réveille qu'une fois par minute tant que deux personnes sont là, plus du tout ensuite. Une demande ne gêne pas un lancer envoyé au même moment (`room.calm`).
- **Le tournoi à deux tient dans un seul salon** ([`lib/tournoi.mjs`](lib/tournoi.mjs)) : `g.cup` garde les seize équipes, le tour et les résultats, dans l'état du jeu, sans table de plus. Le tour suivant passe par l'accord de la revanche (`again`). Les places 0 et 2 sont les deux personnes, 1 et 3 les ordis du tour. Tant que `isOpenCup` est vrai, le salon vit 30 jours (`cupLife`) et un absent met le jeu en pause (`isDeserted`) au lieu de laisser jouer l'ordi. Avant le lancement, il est dans `Hall` comme un autre salon, avec `cup: true`. [`lib/cups.mjs`](lib/cups.mjs) le retrouve par `room.people`, comme une partie en ligne, et le jeton de la place ne va qu'à son propriétaire.
- **Le nom d'un des cinquante joueurs ([`lib/joueurs.mjs`](lib/joueurs.mjs)) est sa clé** : un tournoi en cours le garde 30 jours. Ne renomme et ne retire personne. L'ordre des lignes est celui des portraits de `public/joueurs.webp` : ajoute à la fin, puis relance `art/lanceur/portraits.mjs`. Une façon de jouer qui change se remesure (`plus`).
- Si le WebSocket est impossible, le jeu interroge le serveur toutes les 2 s en attendant de se reconnecter.
- Un jeu ouvert compare sa version à `/version.json`, écrit à la compilation ([`scripts/version.mjs`](scripts/version.mjs)). Il regarde au démarrage, au retour sur le jeu et à un changement d'écran, au plus une fois par minute, jamais en boucle. Ce fichier statique est servi par Cloudflare sans réveiller le Worker, donc sans entamer l'offre gratuite.
- Les pseudos, les amis et les invitations passent par `POST /api/amis` ([`lib/friends.mjs`](lib/friends.mjs)), une requête à l'ouverture du jeu puis une par action, jamais en boucle. Chaque appareil garde un secret dans `pc-friend`, le serveur seulement son empreinte (table `devices`). **N'envoie une notification qu'à un ami qui a accepté**, sauf l'arrivée d'un joueur dans un salon où l'on a déjà sa place (`missing` dans `lib/service.mjs`, `ringArrival`). Le jeu dit au salon quand il passe à l'arrière-plan (`hidden`, avant la partie seulement) : un téléphone reste souvent connecté derrière une autre appli.
- Le joueur est une ligne de `players`. Quand il connecte Google, `players.google` garde le numéro du compte, et chaque appareil connecté mène à cette même ligne. La connexion ([`lib/google.mjs`](lib/google.mjs)) n'a **aucun secret** : Google signe, le serveur vérifie la signature. **Ne demande rien de plus que `openid`** : ni e-mail, ni nom. Son niveau vient de `players.xp` et ses chiffres de `players.stats`, un JSON relu par `statsOf` ([`lib/stats.mjs`](lib/stats.mjs)) : un appareil ne remplace que des chiffres comptant moins de boules que les siens, ou d'une autre époque (`era`, à augmenter pour remettre tout le monde à zéro). Dans un salon, ces chiffres viennent de l'appareil du joueur (`dressOf`) et tous les autres les voient, comme ses amis s'il a un compte. Toute nouvelle donnée gardée sur un joueur s'ajoute à `app/confidentialite/page.tsx` et disparaît avec `removal`.
- Ce que le joueur choisit dans « Mon joueur » à côté du perso (boules, gravure, rond, cochonnet, maillot, sacoche, gestes) est dans `players.affaires` ([`lib/affaires.mjs`](lib/affaires.mjs)), et sur l'appareil, une clé chacun. Tout nouveau choix de cet écran s'ajoute à `choices`, sinon il se perd avec l'appareil. Un appareil n'écrase le compte que s'il a changé quelque chose depuis (`changed`, `moved`), et jamais en s'y connectant (`joined`).
- Le perso d'un joueur est dans `players.perso`, tiré une fois par `settlePerso` ([`lib/friends.mjs`](lib/friends.mjs)), et dans `players[i].perso` de l'état du jeu. **Ne choisis jamais l'apparence d'une personne d'après sa place ou ses adversaires** : `dressOf` ([`lib/people.mjs`](lib/people.mjs)) est le seul endroit qui traduit un perso en 3D, et rend le même objet d'une image à l'autre.
- Une partie en ligne se reprend sur un autre appareil du même joueur : la réponse de `/api/amis` contient `partie`, trouvée dans `rooms` par `room.people` et la table `devices`, sans rien enregistrer de plus. Elle porte le jeton de la place (`seat`) : les deux appareils deviennent alors le même joueur, comme deux onglets. **Ce jeton ne va qu’à son propriétaire** : ne le mets ni dans l’état du jeu, ni dans une donnée d’ami. À l’ouverture, le jeu retrouve d’abord sa partie, puis lit le compte (`settled`) : dans l’autre sens, une partie finie ailleurs compterait deux fois.
- Une partie contre les ordis suit le compte Google ([`lib/solos.mjs`](lib/solos.mjs), table `solos`) : l’action `solo` de `/api/amis` garde son état, `open` le relit. `momentOf` décide quand enregistrer : **jamais plus d’une fois par boule lancée**, soit 35 à 90 requêtes environ pour une partie en 13 points simulée, et 6 Ko au plus chacune. Le serveur refuse un état pas plus avancé (`version`) que le sien, et l’appareil rejoint alors le plus avancé. Une partie finie garde sa ligne sans données (`data` vide) pendant 7 jours : c’est ce qui empêche un autre appareil de la rejouer et de compter deux fois son expérience. N’y mets jamais une partie du mode enfant.
- Le bilan entre deux joueurs vient de la table `results`, une ligne par joueur à pseudo et par partie en ligne finie ([`lib/rivals.mjs`](lib/rivals.mjs)). Le jeu envoie le secret de `pc-friend` en créant ou en rejoignant un salon, et `room.people` n'en garde que l'empreinte. **`view` n'envoie à chacun que ses propres bilans** : ne mets ni `people` ni `rivals` dans l'état du jeu, que tout le salon reçoit.
- **Les phrases de Dédé sont comptées** ([`lib/audit.mjs`](lib/audit.mjs)) : dites, coupées ou jamais commencées. `lib/sound.mjs` signale le sort de chaque phrase, et le jeu envoie des totaux à `POST /api/dede` à la fin d'une partie ou quand le joueur quitte l'écran, jamais en boucle. La table `dede` ne garde que le jour, le mode et les totaux, 90 jours environ, 1 000 envois par jour au plus. **N'y ajoute rien sur le joueur** : les phrases qui disent un prénom comptent toutes ensemble. Une phrase ajoutée dans `lib/commentary-lines.mjs` est comptée toute seule.
- **Les parties des vrais joueurs sont mesurées** ([`lib/meter.mjs`](lib/meter.mjs)) : lancer, distance, geste, résultat, vote, buts nuls, terrain, score, durée. Ces mesures partent dans le même envoi que les phrases de Dédé, donc sans requête de plus, et vont dans la table `parties` : le jour et un JSON d'environ 1 Ko, 90 jours, 1 000 envois par jour au plus.
  - En ligne, chaque appareil ne compte que les boules de son joueur, et un seul compte la partie et ses mènes (`lead`). Jamais les coups d'un ordi, ni une partie où joue un enfant, ni une épreuve en solo.
  - **N'y ajoute rien qui désigne un joueur, un salon ou un appareil**, et décris toute nouvelle mesure dans `app/confidentialite/page.tsx`. Le serveur (`cleanPlay`) refuse ce qu'il ne connaît pas : complète-le en même temps, en acceptant les jeux restés ouverts.
  - Une mesure ne doit jamais retarder ni bloquer le jeu : `sendBeacon` n'attend pas de réponse, et une erreur est ignorée.
  - `settingId` change dès qu'une valeur de `tuning` ou d'un sol change. C'est lui qui sépare l'avant et l'après d'un réglage. Une règle changée ailleurs ne le change pas.
  - Le joueur peut refuser dans « Mon profil » (`pc-mesures`). Rien ne part alors, phrases de Dédé comprises.
- **Une mise en ligne casse les pages ouvertes pendant environ 45 s** : les serveurs de Cloudflare ne changent pas de version ensemble, et l'un n'a pas les fichiers de l'autre (404). [`lib/rescue.mjs`](lib/rescue.mjs), écrit dans la page avant tout fichier du jeu, attend, recharge, puis affiche un écran. **Cette fonction devient du texte : elle ne peut utiliser aucun import.** Évite de fusionner plusieurs pull requests à la suite pendant que des gens jouent.
- **Les pannes sont notées** ([`lib/breakdowns.mjs`](lib/breakdowns.mjs), table `pannes`) : le jour, la version, le message et l'endroit du code, 30 jours, 200 par jour au plus. **N'y ajoute rien sur le joueur ni le salon.** Pour les lire, lance **Pannes du jeu** ([`.github/workflows/pannes.yml`](.github/workflows/pannes.yml)).
- Les notifications partent du Worker vers Google, Mozilla, Apple ou Microsoft, sans service payant ([`lib/push.mjs`](lib/push.mjs)). La clé qui les signe est créée au premier usage et gardée dans la table `settings` : rien à configurer. **Ne la supprime pas** : chaque joueur devrait rouvrir le jeu pour recevoir à nouveau les invitations.
- [`public/sw.js`](public/sw.js) ne fait que recevoir les notifications. N'y ajoute pas de cache : il cacherait les nouvelles versions du jeu.
- Un salon est une ligne de la table `rooms` : l'état complet en JSON, plus une `version` qui empêche deux écritures simultanées de s'écraser.

## Mise en ligne

Le jeu est en ligne depuis le 22 décembre 2026 : **https://pastaga-club.julianfouillade.workers.dev**

Ce qui est en place :

- **Hébergement** : Cloudflare Workers pour le site et l'API, base D1 `pastaga-club` pour les salons, sur le compte Cloudflare de Julian.
- **Publication automatique** : [`.github/workflows/site.yml`](.github/workflows/site.yml). Il ne se lance pas sur une pull request. À chaque fusion sur `main` qui change autre chose que la documentation ou `art`, il compile et publie sans refaire les tests, avec [`scripts/deploy.mjs`](scripts/deploy.mjs), qui crée la base si elle manque, applique les migrations, puis publie.
- **Accès** : secret GitHub Actions `CLOUDFLARE_API_TOKEN`. L'identifiant du compte Cloudflare n'est pas un secret : il est écrit dans les fichiers de `.github/workflows`. Le jeton en service n'a que les droits **Workers Scripts · Edit** et **D1 · Edit**. Un domaine personnalisé demanderait des droits supplémentaires.

Pour publier, fusionne la pull request et vérifie que l'étape **Mise en ligne** est verte dans l'onglet Actions. Ne publie pas depuis un poste local. Pour relancer une publication, utilise **Run workflow** sur `main`. Pour revenir en arrière, utilise **Revert** sur la pull request, puis fusionne l'annulation.

Points à connaître :

- **Ne retire pas les classes `Salon` et `Hall` ni leurs migrations de `vite.config.ts`**, même en annulant une pull request : Cloudflare refuse une publication qui fait disparaître une classe de Durable Object. Pour revenir à l'ancienne synchronisation, garde les exports dans `worker/index.ts` et retire seulement son usage.
- Une annulation ne défait pas les migrations D1. Préfère des migrations qui ajoutent sans supprimer, et ne modifie jamais une migration déjà appliquée.
- Un salon vit jusqu'à 8 h après son dernier changement, 30 jours pour un tournoi à deux en cours. Des parties commencées avant une publication continuent donc avec le nouveau code : si tu ajoutes un champ à l'état du jeu, accepte qu'il soit absent.
- Julian veut rester dans l'offre gratuite de Cloudflare. Une partie de 24 minutes à quatre joueurs coûte environ 100 requêtes Workers et 160 requêtes Durable Objects, sur 100 000 de chaque par jour. Avant d'ajouter un appel répété, compte ce qu'il coûte à cette échelle.
- L'ancien site en `chatgpt.site`, géré par Théo, est séparé. Les fusions ne le mettent pas à jour.
