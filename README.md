<p align="center"><img src="public/logo.webp" alt="Pastaga Club" width="360"></p>

# Pastaga Club

Parties de pétanque en 3D sur le Vieux-Port, au parc du Candou, sur un terrain vague, à La Ciotat ou en salle au Pastaga Masters, en tête-à-tête, en doublette ou en triplette. La première équipe à 13 points a gagné, ou à 7 dans une partie courte. On peut jouer hors ligne contre des ordis, ou se retrouver en ligne dans un salon à six caractères.

**[Jouer en ligne](https://pastaga-club.julianfouillade.workers.dev)** · [Contribuer](CONTRIBUTING.md)

![Les boules sur le Vieux-Port](public/art.webp)

## Démarrer en local

Utilise **Node.js 24**, npm et Git. Depuis un terminal, avec un compte qui a accès au dépôt, lance les commandes suivantes.

```sh
git clone https://github.com/julfou7/pastaga_club.git
cd pastaga_club
npm ci
npm run db:local
npm run dev
```

Ouvre [localhost sur le port 5173](http://localhost:5173) ou l’adresse affichée par le terminal. Si Wrangler demande de confirmer la migration, vérifie que la cible est locale. La base de test est conservée sous `.wrangler/state`. Aucun compte Cloudflare ni secret de production ne sont nécessaires.

Pour tester le multijoueur, crée un salon, clique sur **Inviter** et colle le lien dans une fenêtre privée. Choisis un deuxième pseudo et complète les places restantes avec les joueurs virtuels. Le lien localhost ne fonctionne que sur la machine de développement.

## Jouer

- **Comment jouer**, le point d’interrogation de l’accueil, aussi dans le menu de la partie, explique le jeu en sept chapitres.
- Vise au doigt, à la souris ou avec les flèches du clavier : glisse sur le terrain pour poser ton repère, puis glisse encore pour l’ajuster : vite pour traverser le terrain, lentement pour être précis. Un simple appui ne vise pas. Il n’est jamais placé d’avance. Une loupe montre les boules vues du dessus et le cercle où entrer pour marquer quand tu pointes. Quand tu tires, elle montre la boule à tirer, puis zoome sur ton repère. La molette, ou deux doigts qu’on écarte, rapprochent l’image où tu veux. **Z** rapproche la caméra.
- À la première mène, l’équipe tirée au sort glisse le rond où elle veut et le pose. Ensuite, il se place là où était le cochonnet.
- Lance le cochonnet : appuie sur le terrain, tire en arrière et lâche. La flèche montre ta force, pas où il tombe : à toi de juger pour qu’il s’arrête entre 6 et 10 m. Deux traits au sol montrent ces distances pendant 3 secondes, puis s’effacent. Il est léger : il rebondit de travers et roule longtemps, alors vise le milieu de la zone. Au clavier, choisis la direction avec les flèches, maintiens espace et relâche. Raté, il passe à l’équipe adverse. Pour les boules, choisis **Rouler**, **Pointer** ou **Portée** pour pointer, **Au fer** pour tirer. Pose le cercle sur la boule pour tirer plein fer, ou 2 à 3 m avant pour tirer court : le vert est plus large, surtout de loin, mais la boule finit au rebond et en roulant, le gravier la dévie et elle emporte ce qui est devant, même tes boules.
- Pour pointer, on vise l’endroit où la boule **tombe**, pas le cochonnet : elle roule ensuite, encore un moment avec **Pointer**, dont le geste pardonne, presque pas avec **Portée**, un pari : bien dosée, l’effet rétro l’arrête sur place, trop forte, elle file. À toi de juger combien. Avec **Rouler**, la jauge est plus facile, mais elle tombe à mi-chemin et roule le reste : le terrain décide de la fin. Le vert veut dire que la boule part comme tu l’as voulu.
- Chaque lancer se joue en deux temps : une première jauge cale la ligne, une seconde dose la force. Bien dosée, la force rattrape un peu une ligne ratée. Au point, la première reste affichée pendant la seconde ; au tir, non. Pour chacune, maintiens **Lancer** ou la barre d’espace et relâche dans le vert. Tu peux aussi appuyer une fois pour démarrer la jauge et une fois pour arrêter le curseur. **Annuler** (ou Échap) ramène à la visée pour changer de lancer, tant que la ligne n’est pas calée. Le vert n’apparaît qu’une fois le point verrouillé par **Lancer** ; au tir, le point le reste même après une annulation.
- Le terrain compte : il penche un peu, celui du terrain vague a un trou d'un côté, ses cailloux gris font sauter une boule qui roule, un gros peut l’arrêter net, et les trous des boules précédentes peuvent dévier la tienne. Il reste le même toute la partie, alors regarde rouler les boules. Le Vieux-Port, de jour comme la nuit, est bosselé et plein de cailloux, La Ciotat est plate, propre et dure : la boule y rebondit. Le parc du Candou, en sable fin, est le terrain le plus rapide. Le gravillon du Pastaga Masters arrête vite la boule. Le terrain vague penche, file sur ses plaques claires et freine dans sa terre brune. Au fer, un tir passe au-dessus de tout ça.
- Plus la boule tombe près du rond, plus le lancer est simple : le vert des deux jauges s’élargit de près et rétrécit de loin, au point comme au tir. À 6, 8 ou 10 m, ce n’est pas le même jeu : choisis bien où tu lances le cochonnet.
- Une ligne un peu ratée se rattrape en partie avec une très bonne force. Au fer, arrêter la force juste avant le vert assure le coup si la ligne est droite : la boule touche souvent au rebond, mais elle peut aussi passer au-dessus.
- Après un tir, touche **Ralenti** dans les 4 secondes pour le revoir. Chaque équipe en a 3 par partie, à partager entre coéquipiers. Le score ne change pas.
- Reprendre le point en pointant est difficile quand la boule adverse est tout près du but : c’est souvent le moment de tirer. Le cochonnet se tire aussi, même sans boule adverse au sol.
- Au tir, le vert montre la marge réelle pour chasser la boule visée. Prise sur un côté, elle part de l’autre et peut ouvrir un passage, mais plus la touche est fine, plus le vert est étroit. Le vert ne dit pas si tu vises bien : à toi de juger. Le vert dépend aussi du rôle : le tireur est à l’aise au tir, le pointeur au point, le milieu se débrouille partout.
- Avant la partie, choisis le format (1, 2 ou 3 joueurs par équipe) et le score à atteindre : 13 points, ou 7 pour une partie courte. Si l’adversaire n’a plus de boules et que tes points au sol suffisent, la partie s’arrête aussitôt. En tête-à-tête, chacun pointe et tire avec les mêmes boules. Pour une partie plus nerveuse, choisis 20 secondes par boule : à zéro, l’ordi lance à ta place.
- À 3 ou à 5, joue sans ordis si tu veux : 2 contre 1 ou 3 contre 2, avec 6 boules par équipe. En ligne, lance la partie avec une place libre et choisis **Jouer sans ordis**. Hors ligne, retire un ordi avec la croix.
- En ligne, les équipes sont tirées au sort. Le capitaine peut les composer lui-même avec **À la main**, dans le salon.
- À la fin d’une partie en ligne, chacun dit s’il veut rejouer et tout le monde voit les réponses. La revanche part quand tous ont dit oui.
- Dans **Multi**, le **Tournoi à deux** vous met, toi et un ami, dans la même équipe contre quinze équipes d’ordis. Quatre tours, une défaite et c’est fini, la finale au Pastaga Masters. **Au hasard** tire au sort qui pointe et qui tire, à chaque tour : la réponse tombe pendant que le terrain charge. Entre deux tours, on peut changer. Le tournoi vous attend 30 jours, et il y a deux cadeaux à gagner, dont un maillot à ton nom. Pas d’équipier ? Les joueurs à l’accueil voient ton tournoi et peuvent te rejoindre.
- Une partie en ligne qui attend des joueurs se voit à l’accueil : touche **Rejoindre**, sans lien ni code. La liste complète est dans **Multi**, puis **Rejoindre**. Sans partie en attente, **J’ai un code** prend sa place.
- Le terrain **Au hasard**, présélectionné, est tiré au sort au lancement de la partie : les terrains défilent comme une roulette pendant le chargement. Chaque revanche en tire un autre.
- Avec des ordis, choisis leur niveau avant la partie, dans les réglages repliés sous les équipes : **Apéro** pour débuter, **Club** ou **National**. En ligne, le capitaine le choisit en complétant les places libres. En Multi classique entre adultes, ces ordis sont tirés parmi les 50 joueurs du tournoi, avec les mêmes gestes et le même matériel qu’en tournoi. La revanche en fait venir d’autres.
- Choisis ton rôle avant la partie, sous les équipes, dans le salon ou sur l’écran de préparation : pointeur ou tireur en doublette, avec un milieu en triplette. Pendant la partie, touche « Rôles », ou l’icône à côté des prénoms entre deux mènes, ou un équipier dans le tableau de score, pour proposer un échange : il se fait à la mène suivante, si ton équipier est d’accord, et chacun prend les boules et les jauges de son nouveau rôle. On peut aussi changer de rôle avant la revanche. Avant chaque boule, choisis **On pointe** ou **On tire** : on pointe dans l’ordre pointeur, milieu, tireur, et on tire dans l’ordre inverse. En équipe en ligne, chacun répond « Tirer », « Pointer » ou « Je sais pas » : on tire si la majorité le veut, sinon on pointe. Touche le nom du lanceur pour revoir cet ordre.
- Depuis **Solo**, l’**Entraînement** laisse lancer autant de boules que tu veux, au point ou au tir, à la distance, avec les boules et sur le terrain de ton choix. Rien à gagner, rien ne compte dans tes stats. Ton lanceur joue en gaucher aérien pendant les exercices. En partie, il retrouve ses styles choisis dans **Mon joueur**.
- Seul, depuis **Solo**, grimpe **Les 100 défis** : une mène déjà commencée, un bon lancer à trouver, puis à réussir. On part du n° 1, le plus facile, et on monte jusqu’au n° 100. Les dix derniers se jouent en 20 secondes par boule.
- En bas de l’écran des 100 défis, passe les 24 niveaux du **Tir de précision** un par un, jusqu’à la finale du championnat. L’épreuve officielle, 5 ateliers à 6, 7, 8 et 9 m et 20 tirs sur 100 points, reste ouverte en bas du même écran. Ton record et ta progression restent sur l’appareil, et suivent ton compte Google.
- **Mode enfant**, avec l’interrupteur **Enfant** de l’accueil : de gros boutons « Pointer » et « Tirer », une visée que le jeu termine, et les deux jauges en plus facile. Le visage de celui qui a le point s’affiche avec le nombre de points au sol, la victoire se fête en plein écran, et le terrain change à chaque partie. Un enfant y joue contre un ordi qui pointe et qui tire, ou contre un parent, sur le même écran ou chacun sur son appareil, sur le même wifi. Sans chat ni liste publique. **Solo** l’oppose à l’ordi, **Multi** à un parent. Un enfant peut aussi entrer dans une partie en ligne normale, avec **Un enfant** au moment de rejoindre. Un parent en sort en maintenant l’interrupteur 2 secondes.
- Chaque jour, le **Défi du jour** donne à tous la même situation : trois boules, un seul essai, et un résultat à envoyer aux copains.
- **L'ardoise du bar** propose trois contrats à remplir en jouant : leur nombre fait gagner des ronds et des accessoires. Un cadeau se mérite, avec l'expérience, les victoires, les contrats ou les épreuves, et se découvre dans sa sacoche à la fin d'une partie.
- Tu débutes ? Laisse cochée la case **Astuces pour débutants** avant la partie, dans les réglages repliés ou dans le salon : les règles s’expliquent au fil du jeu. Le menu permet de les couper ou de les remettre.
- Sur téléphone, le jeu propose de s’installer sur l’écran d’accueil pour jouer en plein écran. Ouvert depuis Messenger ou une autre appli, il propose d’abord de passer dans Safari ou le navigateur. Sur ordinateur, le plein écran est dans l’en-tête de l’accueil et dans le menu de la partie.
- Quand une nouvelle version est en ligne, un bouton **Nouvelle version, recharger** apparaît à l’accueil, avant la partie et dans son menu, signalé par un point jaune. La partie en cours reprend après le rechargement.
- Pour inviter un ami par notification, touche **Multi**, puis **Amis** à l’accueil, choisis un pseudo et ajoute le sien. Quand il a accepté, son nom apparaît dans ton salon : touche-le, et il te rejoint en touchant la notification. Sur iPhone, il faut d’abord installer le jeu sur l’écran d’accueil. Pour garder le même pseudo et les mêmes amis sur plusieurs appareils, touche **Continuer avec Google** au même endroit.
- En ligne, **Faire une pause**, dans le menu de la partie, arrête tout si chacun est d’accord. On reprend quand tout le monde est prêt.
- En ligne, un chat permet d’écrire et d’envoyer des réactions en emoji ou des phrases toutes faites, et montre qui est en train d’écrire : en bas à gauche sur ordinateur, dans le champ toujours visible en bas de l'écran sur téléphone. Le menu de la partie permet de le couper.
- En équipe en ligne, pendant que ton coéquipier vise, tu vois le jeu du dessus dès qu'une boule est près du cochonnet. Touche un endroit : il voit « Donne ici », ou « Tire là » sur une boule adverse. L'équipe d'en face ne voit rien.
- À ton tour, un appui long marque une boule adverse ou un endroit du sol, même en vue rapprochée. À la souris, ou dans le Mètre, un clic sur une boule suffit, et le viseur ne bouge pas. Le but se marque aussi : « Tir au but ! ». La marque reste jusqu'au lancer. Ton coéquipier la voit, jamais l'équipe d'en face.
- Jouer fait monter ton niveau et débloque des boules, des boules de plage aux OBTUS en or, et des ronds de lancer. Ils changent seulement d’aspect.
- **Mon profil**, en haut à gauche de l’accueil, garde ton pseudo, ton niveau, tes stats et ton compte Google. **Mon joueur**, sur l’accueil, te fait composer ton joueur en sept étapes, du corps à l’allure de ses lancers : style de tir, style de pointage, droitier ou gaucher, et l’autre main dans le dos ou tendue pour l’équilibre : touche, c’est mis. Ces choix changent l’allure du geste, jamais la trajectoire ni la difficulté. Tu n’as plus à les redonner avant chaque partie. En préparant une partie, touche la ligne à ton nom pour changer seulement de boule ou de rond.
- À la fin d’une partie, **Partager** crée une image à envoyer aux copains : score, joueurs, plus beau coup, pire boule et une phrase de Dédé.
- Une partie perdue à zéro, c’est une **Fanny** : les perdants vont l’embrasser, dans une petite scène qu’on peut passer.
- Le mètre montre le jeu du dessus, avec le cercle à battre et les distances qui déterminent les points.
- Au Vieux-Port et au Pastaga Masters, un appareil puissant affiche une image plus travaillée. Le vent et la poussière sont là pour les yeux : ils ne dévient pas les boules. Le menu permet de cacher le compteur d’images par seconde.

Les trois profils de 730, 710 et 690 g modifient la vitesse de départ, la roule et les collisions. Leur comportement est une simulation de jeu. En ligne, après une minute, l’ordinateur joue le coup en attente. Si un joueur a fermé son onglet, l’ordinateur joue plus vite à sa place ; il la retrouve en rouvrant le lien du salon dans le même navigateur, ou le jeu installé. Avec le même compte Google, **Reprendre** à l’accueil la rend aussi sur un autre appareil, comme une partie contre les ordis.

## Où intervenir

| Fichier | Responsabilité |
| --- | --- |
| [app/HomeMenu.jsx](app/HomeMenu.jsx) | Menu de l’accueil : Solo et Multi, aussi en mode enfant |
| [app/Club.jsx](app/Club.jsx) | Accueil, équipement, création de salon et invitations |
| [app/Install.jsx](app/Install.jsx) | Suggestion d’installation sur mobile (règles dans [lib/install.mjs](lib/install.mjs), manifeste et icônes dans `public/`) |
| [app/Update.jsx](app/Update.jsx) | Bouton « Nouvelle version, recharger » (détection dans [lib/update.mjs](lib/update.mjs), numéro de version dans [scripts/version.mjs](scripts/version.mjs)) |
| [app/Board.jsx](app/Board.jsx) | Commandes, chronomètre, jauge et score |
| [lib/game.mjs](lib/game.mjs) | Tours, points, mènes et joueurs virtuels |
| [lib/circle.mjs](lib/circle.mjs) | Place du rond de lancer |
| [lib/jack.mjs](lib/jack.mjs) | Lancer du cochonnet : geste, zone valable et jet raté |
| [lib/drill.mjs](lib/drill.mjs) | Entraînement : exercices, distances, compte des réussites, écrans dans [app/Drill.jsx](app/Drill.jsx) |
| [lib/tir.mjs](lib/tir.mjs) | Tir de précision : ateliers et barème, écrans dans [app/Tir.jsx](app/Tir.jsx) |
| [lib/campagne.mjs](lib/campagne.mjs) | Campagne de tir de précision : niveaux, objectifs et adversaires |
| [lib/rescue.mjs](lib/rescue.mjs), [lib/breakdowns.mjs](lib/breakdowns.mjs) | Rechargement automatique, écran de panne et trace des pannes |
| [lib/audit.mjs](lib/audit.mjs) | Compte des phrases du commentateur, bilan par [scripts/dede.mjs](scripts/dede.mjs) |
| [lib/meter.mjs](lib/meter.mjs) | Mesures des parties des vrais joueurs, bilan par [scripts/meta.mjs](scripts/meta.mjs) |
| [lib/cent.mjs](lib/cent.mjs) | Les 100 défis : situations, objectifs, bons choix, écrans dans [app/Cent.jsx](app/Cent.jsx), mesures par [scripts/defis.mjs](scripts/defis.mjs) |
| [lib/defi.mjs](lib/defi.mjs) | Défi du jour : situations tirées de la date, écrans dans [app/Defi.jsx](app/Defi.jsx) |
| [lib/calls.mjs](lib/calls.mjs) | Nom des beaux coups : carreau, palet, biberon… |
| [lib/howto.mjs](lib/howto.mjs) | Textes de « Comment jouer », dessins dans [app/HowTo.jsx](app/HowTo.jsx) |
| [lib/collection.mjs](lib/collection.mjs) | Niveaux, expérience et séries de boules, écrans dans [app/Collection.jsx](app/Collection.jsx) |
| [lib/stats.mjs](lib/stats.mjs) | Statistiques des parties finies, écran dans [app/Profile.jsx](app/Profile.jsx) |
| [lib/share.mjs](lib/share.mjs) | Menu de partage du téléphone, ou liste d’applis ([app/Share.jsx](app/Share.jsx)) |
| [lib/recap.mjs](lib/recap.mjs) | Résumé d’une partie à partager, image dessinée par [lib/postcard.js](lib/postcard.js), écran dans [app/Recap.jsx](app/Recap.jsx) |
| [lib/boules.js](lib/boules.js) | Aspect 3D des boules, vignettes dessinées par [scripts/vignettes.mjs](scripts/vignettes.mjs) |
| [lib/jacks.mjs](lib/jacks.mjs) | Cochonnets à gagner et leur couleur sur chaque terrain, peints par [lib/jack-skin.js](lib/jack-skin.js) |
| [lib/bags.mjs](lib/bags.mjs) | Sacoches à gagner, modèles 3D dans [lib/bag-models.js](lib/bag-models.js), images du menu par [scripts/sacs.mjs](scripts/sacs.mjs) |
| [lib/obtus.mjs](lib/obtus.mjs), [lib/epique.mjs](lib/epique.mjs), [lib/brands.mjs](lib/brands.mjs) | Logos des marques inventées, liste dans [docs/MARQUES.md](docs/MARQUES.md) |
| [lib/tag.mjs](lib/tag.mjs) | Place de l’étiquette « Le point » autour de la meilleure boule |
| [lib/physics.mjs](lib/physics.mjs) | Trajectoires, masses, rebonds, impacts et réglages de difficulté (`tuning`) |
| [lib/plan.mjs](lib/plan.mjs) | Chances de chaque lancer, pour les choix des ordis |
| [lib/ground.mjs](lib/ground.mjs) | Sol de la partie : pente, cailloux, gravier et effet des trous sur les boules |
| [lib/wind.mjs](lib/wind.mjs), [lib/dust.js](lib/dust.js) | Vent et poussière : quand et combien, puis leur dessin |
| [lib/pace.mjs](lib/pace.mjs) | Choix de l’image télé et repérage d’un appareil trop lent pour le décor |
| [lib/screen.js](lib/screen.js) | Affichage à la fréquence de l’écran sur Chrome Android |
| [lib/tele.js](lib/tele.js) | Image télé : lumière, reflets, relief du sol et flou au loin |
| [lib/film.mjs](lib/film.mjs) | Lecture du lancer à l’écran, à la fréquence de l’écran |
| [lib/stakes.mjs](lib/stakes.mjs) | Enjeu de la partie, qui fait réagir le public |
| [lib/sound.mjs](lib/sound.mjs) | Bruits du jeu, avec de vrais enregistrements de boules et de foule dans `public/sons` |
| [lib/court.js](lib/court.js) | Scène Three.js et rendu de secours |
| [lib/intro.mjs](lib/intro.mjs) | Présentation des joueurs et tirage au sort, écrans dans [app/Intro.jsx](app/Intro.jsx) et [app/Coin.jsx](app/Coin.jsx) |
| [lib/maps.mjs](lib/maps.mjs) | Maps au choix et tirage au hasard, roulette dans [app/Roulette.jsx](app/Roulette.jsx) |
| [lib/scenery.js](lib/scenery.js) | Chargement et affichage des décors faits dans Blender |
| [lib/port.js](lib/port.js) | Décor du Vieux-Port, de jour et la nuit, fait dans Blender : [art/port](art/port) |
| [lib/lanterns.js](lib/lanterns.js) | Guirlandes et lampions des soirées |
| [lib/vague.js](lib/vague.js) | Décor du terrain vague, fait dans Blender : [art/vague](art/vague) |
| [lib/candou.js](lib/candou.js) | Décor du parc du Candou, fait dans Blender : [art/candou](art/candou) |
| [lib/ciotat.js](lib/ciotat.js) | Décor de La Ciotat, fait dans Blender : [art/ciotat](art/ciotat) |
| [lib/masters.js](lib/masters.js) | Décor et écrans du Pastaga Masters, fait dans Blender : [art/masters](art/masters). Lumières et sol vidéo dans [lib/show.js](lib/show.js), chances de gagner dans [lib/odds.mjs](lib/odds.mjs) |
| [lib/gens.js](lib/gens.js) | Public de tous les terrains, gestes dans [lib/supporters.js](lib/supporters.js), fabrication dans [art/public](art/public/README.md) |
| [lib/bystanders.js](lib/bystanders.js) | Les joueurs qui attendent au bord du terrain : postures et ombres. Où ils sont et ce qu'ils font : [lib/sideline.mjs](lib/sideline.mjs). Leur marche : [lib/gait.mjs](lib/gait.mjs) |
| [lib/lanceur.js](lib/lanceur.js) | Le lanceur dans le rond, fabriqué dans [art/lanceur](art/lanceur/README.md). Qui a quelle tête : [lib/people.mjs](lib/people.mjs). Ses gestes, seconde par seconde, dans [lib/gesture.mjs](lib/gesture.mjs) |
| [lib/cameras.mjs](lib/cameras.mjs) | Caméras, loupe et ralenti du carreau |
| [lib/final.mjs](lib/final.mjs) | Écran de fin de partie : gagné ou perdu, et ses phrases, écran dans [app/Final.jsx](app/Final.jsx) |
| [lib/tournoi.mjs](lib/tournoi.mjs) | Tournoi à deux : tours, tableau et force des équipes, écrans dans [app/Cup.jsx](app/Cup.jsx), retour au tournoi dans [lib/cups.mjs](lib/cups.mjs) |
| [lib/joueurs.mjs](lib/joueurs.mjs) | Les cinquante joueurs du tournoi : niveau, façon de jouer et couleurs, portraits faits par [art/lanceur/portraits.mjs](art/lanceur/portraits.mjs) |
| [lib/shirts.mjs](lib/shirts.mjs) | Maillots, dont celui à son nom |
| [lib/halt.mjs](lib/halt.mjs) | Pause d’une partie en ligne, écrans dans [app/Halt.jsx](app/Halt.jsx) |
| [lib/rematch.mjs](lib/rematch.mjs) | Réponses pour la revanche en ligne, écran dans [app/Rematch.jsx](app/Rematch.jsx) |
| [lib/service.mjs](lib/service.mjs) | Validation et enregistrement des actions en ligne |
| [lib/salon.mjs](lib/salon.mjs) | Salon en ligne : prévient les joueurs quand le jeu change (Durable Object) |
| [lib/hall.mjs](lib/hall.mjs) | Liste des parties en attente (Durable Object), suivie à l’accueil par [lib/visit.mjs](lib/visit.mjs) |
| [lib/live.mjs](lib/live.mjs) | Connexion du joueur à son salon, reconnexion et secours |
| [lib/friends.mjs](lib/friends.mjs) | Pseudos, amis et invitations, écrans dans [app/Friends.jsx](app/Friends.jsx) |
| [lib/google.mjs](lib/google.mjs) | Connexion Google : adresse de départ et contrôle de la réponse |
| [lib/push.mjs](lib/push.mjs) | Notifications : chiffrement, signature et envoi, réception dans [public/sw.js](public/sw.js) |
| [db/schema.ts](db/schema.ts) | Schéma D1 et migrations dans `drizzle/` |

## Vérifications

```sh
npm test
npm run build
```

Le dépôt contient les sources de la première version jouable, préparées pour le développement local. Une fusion sur `main` [publie le site sur Cloudflare](CONTRIBUTING.md#mettre-en-ligne). L’identifiant du site et les données de partie ne sont pas inclus.
