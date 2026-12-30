# Le geste, vérifié sur de vrais joueurs

Relevé image par image le 25 décembre 2026. Rien n'est copié : ces vidéos servent à mesurer des angles et des durées.

## Sources

- FFPJP, [Bien tirer : les conseils de Damien Hureau, champion du monde](https://www.youtube.com/watch?v=jQondFfNN6U)
- FFPJP, [Bien pointer : les conseils d'Anna Maillard, championne du monde](https://www.youtube.com/watch?v=IHDqnSOMP2E)
- Learn With A Champion, [Le tir, le bon geste](https://www.youtube.com/watch?v=bqdjuMDsMAc) (profil, en pied)
- France 3 Provence, [Pointer plombé](https://www.youtube.com/watch?v=TpwMkmE28NE) (accroupi, de trois quarts)
- Petanque Coach, [Le lâcher](https://www.youtube.com/watch?v=tUnv17m24fA) (les doigts)

## Ce qui est commun

- Droitier : **pied droit légèrement devant**, sinon les hanches tournent. Une ligne imaginaire passe par le pied, le bras et l'objectif.
- Quatre doigts serrés, boule au fond de la main, pouce posé sur le côté ou décollé.
- On lance « en sous-main » : au lâcher, la paume regarde le sol et la boule est sous la main. Elle roule jusqu'au bout des doigts, surtout le majeur et l'annulaire. C'est ce qui lui donne l'effet arrière.
- Pas de coup de poignet. Le bras balance droit, comme un pendule.
- La main gauche garde les autres boules, souvent avec le chiffon. Elle part **en arrière** pendant le lancer, pour l'équilibre.
- La tête ne bouge pas : les yeux restent sur la donnée ou sur la boule à tirer.

## Le tir, debout

Jambes presque tendues, genoux souples, pieds à plat et proches.

| Moment | Bras droit (depuis la verticale) | Buste |
| --- | --- | --- |
| Visée | tendu devant, main à hauteur des yeux ou de l'épaule | droit |
| Départ | redescend, passe la verticale | commence à pencher |
| Haut du balancier | 80 à 85° en arrière, presque horizontal | penché de 25 à 35° |
| Tenue | s'arrête un court instant | immobile |
| Retour | accélère sans à-coup | se redresse |
| Lâcher | 40 à 45° en avant, la main à mi-hauteur | penché de 15 à 20° |
| Fin | horizontal, main ouverte, plus haut si la cible est loin | presque droit |

Durées en vitesse réelle : haut du balancier vers la verticale 0,28 s, puis 0,14 à 0,18 s jusqu'au lâcher. Le bras reste tendu devant environ une demi-seconde.

Le lâcher vient quand la tangente du cercle donne la direction voulue : un bras à 42° en avant envoie la boule à environ 40° vers le haut.

### Ce que font les deux tirs du jeu

Depuis le 30 décembre 2026, tout le corps participe (#260). Angles du bras depuis la verticale, genou à 0° quand la jambe est tendue.

| | Le classique | Le gaucher aérien |
| --- | --- | --- |
| Visée | Bras devant à 80°, coude souple, il dose en baissant un peu la main. Genoux à 30° | Boule basse, bras à 20°, buste penché de 23°. Jambes presque droites |
| Haut du balancier | 86° en arrière, buste à 39°, genoux à 50° | 122° en arrière, la main plus haute que la tête, buste à 65°, jambes presque droites |
| Lâcher | 47° en avant, les jambes poussent | 57° en avant, au même endroit : le buste se redresse et les hanches s'ouvrent |
| Fin | Bras à 108°, talon arrière levé de 34°, puis la main retombe | Bras à 143°, coude plié, hanches ouvertes de 44°, sur la pointe des deux pieds |
| Main libre | Coude souple. Elle pend quand le bras recule, puis part 60° en arrière | Coude replié sur le côté, puis elle se déplie en arrière et monte aussi haut que l'autre |

La flexion des jambes et le bras libre écarté suivent les conseils de [Decathlon](https://conseilsport.decathlon.fr/comment-bien-tirer-a-la-petanque-les-techniques-a-maitriser) : genoux fléchis pour absorber l'énergie au lâcher, bras libre écarté pour compenser l'élan de l'autre, recul lent puis retour qui accélère. Les valeurs exactes sont des choix d'animation.

## Le point, accroupi

- Sur la pointe des pieds, talons levés, surtout le gauche. Appui sur la jambe droite. Genou droit haut et devant, genou gauche plus bas et vers l'extérieur.
- Buste penché de 30 à 35° au balancier, puis de 10 à 15° après le lâcher.
- Le bras droit passe à l'extérieur du genou droit. Le balancier est court.
- Lâcher vers 40 à 55° en avant, la main à **0,45 à 0,6 m du sol**. Debout, elle est à 0,85 m environ.
- Fin de geste : bras devant, à hauteur d'épaule, coude un peu plié, poignet qui retombe.
- Bras gauche écarté et en arrière, boule et chiffon à hauteur de hanche.

Durée du lancer accroupi : 0,2 s entre le bas du balancier et la main devant.

## À savoir pour le jeu

`docs/GAMEPLAY.md` fait partir la boule de 0,87 m pour Pointer, Portée et Au fer. C'est la hauteur d'un joueur **debout**. Un pointeur accroupi la lâche vers 0,5 m. La physique du jeu n'a pas changé pour lui : à l'image, la boule quitte la main là où elle est, puis rejoint sa vraie trajectoire en 0,3 s (`fromHand`, `lib/gesture.mjs`).
