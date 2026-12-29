// « Les 100 défis » : a mène already under way, with one right way to play it. Played from number 1 to number 100.
// Rules and difficulty: docs/GAMEPLAY.md. The situations are measured before they enter the game: see `challenges`.
import { dist, isShot, legalAim, radius, sweetSpot } from "./physics.mjs";
import { measures } from "./cent-mesures.mjs";
import { automatic, pathBlocked, points, ranking, throwBall } from "./game.mjs";

const me = 0, // player and team: Les Cigales
  them = 1,
  // Everyone plays with the same boules, those of the Milieu, as in a tête-à-tête.
  kit = 1,
  origin = { x: 0, z: 1.05 };
export const total = 100; // how many there are: number 1 is the first to play, and the easiest

// Boules on the ground, in centimetres from the jack: to the right, then behind it (in front of it when negative).
const own = (x, z) => [me, x, z],
  opp = (x, z) => [them, x, z];
// Goals.
const gain = (n) => ({ kind: "gain", n, text: n > 1 ? `Marque ${n} points` : "Prends le point" }),
  near = (cm, n = 1) => ({
    kind: "near", cm, n,
    text: n > 1 ? `Arrête ${n} boules à moins de ${cm} cm du but` : `Arrête une boule à moins de ${cm} cm du but`,
  });
// Points the other side may still score.
const hold = (n) => ({ kind: "hold", n, text: n ? `Ne perds pas plus d${n > 1 ? "e " + n + " points" : "’un point"}` : "Ne perds aucun point" });
// What to play, from the ground as the player finds it. Each one returns the choices that are right (see `choiceOf`).
const roll = () => ["pointe", "roule"],
  // When a boule that rolls all the way is too much of a gamble.
  half = () => ["pointe"],
  lob = () => ["porte"],
  // The jack itself, to void the mène or to bring it back to boules that wait behind it.
  drown = (g) => (rivals(g).length ? ["but"] : roll()),
  any = () => ["pointe", "roule", "porte"],
  rivals = (g) => ranking(g).filter((p) => p.team === them),
  ours = (g) => ranking(g).filter((p) => p.team === me),
  // Straight at the boule, or short of it, to bounce and roll there: only when nothing lies on the way.
  hit = (g, p) => ["tire:" + p.id, ...(pathBlocked(g, p) ? [] : ["raspe:" + p.id])],
  // The best opposing boule, as long as it is that close to the jack (cm) and better placed than ours.
  shoot = (cm, then) => (g) => {
    const [rival] = rivals(g);
    return rival && rival.d < cm / 100 && !(ours(g)[0]?.d < rival.d) ? hit(g, rival) : then(g);
  },
  // A boule in particular, until it is gone (over 20 cm away), then something else.
  target = (id, then) => (g) => {
    const was = layout(challengeOf(g.cent.no)).find((p) => p.id === id), now = g.balls.find((p) => p.id === id);
    return now && dist(now, was) < 0.2 ? hit(g, now) : then(g);
  };

const pair = (...ids) => (g) => {
  const list = ids.flatMap((id) => target(id, () => [])(g));
  return list.length ? list : roll();
};

export const tiers = [
  { name: "Lire la donnée", note: "Où faire tomber ta boule, et avec quel lancer." },
  { name: "Pointer ou tirer", note: "Deux coups possibles, un seul qui vaut le coup." },
  { name: "Attaque placée", note: "Tu tiens la mène : fais-la payer." },
  { name: "Défense", note: "Perdre un point, pas trois." },
  { name: "Jouer contre l’autre", note: "Il lui reste des boules, et il s’en sert." },
  { name: "Terrains hostiles", note: "Ça penche, ça saute, ça freine." },
  { name: "Pièges géométriques", note: "Le chemin direct est fermé." },
  { name: "Moins de boules que l’autre", note: "Compter avant de lancer." },
  { name: "Chirurgie du but", note: "Le but aussi peut bouger." },
  { name: "Légende", note: "Une boule, un score, personne ne respire." },
];
// `d`: metres from the circle to the jack, `x`: how far (m) it lies from the axis. `soil`: seed of the ground.
const LIST = [
  // Lire la donnée
  {
    name: "Le tour de chauffe",
    map: "candou", soil: 11, d: 6.5, boules: 2, b: [], goal: near(50), right: any,
    text: "Personne sur le terrain. Deux boules pour te mettre en main.",
    hints: ["Le but n’est pas l’endroit à viser : ta boule roule encore après sa chute.", "Fais-la tomber un bon pas avant le but, elle finira le chemin toute seule."],
    why: "On vise l’endroit où la boule tombe, jamais le but. Le reste, c’est la roulade.",
  },
  {
    name: "La Ciotat, ça roule",
    map: "finale", soil: 14, d: 6.5, boules: 1, b: [opp(45, 30)], goal: gain(1), right: roll,
    text: "L’adversaire tient le point, à une bonne main du but. Le passage est propre.",
    hints: ["Ici le sol est dur et rapide : la boule file plus loin qu’ailleurs.", "Rien sur le passage : pas besoin de passer par-dessus. Donne court et laisse rouler."],
    why: "Passage propre et sol rapide : une boule qui roule, tombée court, est le coup le plus sûr.",
  },
  {
    name: "Le sol te pousse",
    map: "finale", soil: 12, d: 7, boules: 1, b: [], goal: near(45), right: roll,
    text: "Une seule boule, sur un sol lisse et rapide.",
    hints: ["Regarde où tombe ta boule, puis où elle s’arrête : l’écart est grand ici.", "Porter loin sur un sol dur, ça rebondit. Tombe plus tôt."],
    why: "Plus le sol est rapide, plus la donnée est loin du but.",
  },
  {
    name: "Boule devant, boule d’argent",
    map: "candou", soil: 15, d: 6, boules: 1, b: [own(0, -60), opp(45, 30)], goal: gain(1), right: roll,
    text: "Ta première boule est restée courte, pile dans l’axe. L’adversaire a le point.",
    hints: ["Cette boule devant, elle est à toi. Et si elle te rendait service ?", "Roule droit dessus : poussée, elle avance vers le but."],
    why: "Une boule à soi devant le but n’est pas ratée : en la poussant, on prend le point avec elle.",
  },
  {
    name: "Le champ de mines",
    map: "vague", soil: 52, d: 6.2, boules: 1, b: [opp(50, 20), opp(-52, -14)], goal: gain(1), right: lob,
    text: "Le terrain vague. Regarde bien par terre avant de lancer.",
    hints: ["Compte ce qu’il y a au sol entre toi et le but.", "Ce qui dérange au ras du sol ne dérange pas en l’air."],
    why: "Sur un mauvais sol, la portée passe au-dessus de ce qui dévie les boules.",
  },
  {
    name: "Huit mètres",
    map: "candou", soil: 16, d: 8, boules: 1, b: [], goal: near(55), right: roll,
    text: "Le but s’éloigne. Une boule, un sol rapide.",
    hints: ["Plus la boule tombe loin, plus la main compte.", "À cette distance, tombe tôt et laisse le sol travailler."],
    why: "De loin, une boule qui roule pardonne plus qu’une portée.",
  },
  {
    name: "Porte fermée",
    map: "finale", soil: 19, x: -0.6, d: 6, boules: 1, b: [opp(-4, -70), opp(9, -48), opp(-22, -45), opp(45, 25)], goal: gain(1), right: lob,
    text: "Trois boules adverses ferment le passage. Il te reste une boule.",
    hints: ["Au ras du sol, il n’y a pas de trou assez large.", "Le but n’est pas loin : c’est là que passer par-dessus vaut le coup."],
    why: "Passage bouché et but à 6 m : c’est la place de la portée.",
  },
  {
    name: "La longue",
    map: "port", soil: 18, d: 9.5, boules: 1, b: [], goal: near(80), right: roll,
    text: "Le but est presque à 10 m, et le Vieux-Port est plein de cailloux.",
    hints: ["À cette distance, une portée est un pari.", "Cherche une ligne sans tache grise et laisse rouler."],
    why: "À 10 m, on ne cherche pas l’exploit : on roule, et on arrive dans la zone.",
  },
  {
    name: "Encore plus fermée",
    map: "finale", soil: 13, x: 0.5, d: 6, boules: 1, b: [opp(3, -70), opp(-9, -48), opp(21, -46), opp(48, 32)], goal: gain(1), right: lob,
    text: "Un paquet dans l’axe. L’adversaire a le point derrière.",
    hints: ["Tirer dans le paquet déplace une boule, pas les autres.", "Il reste un seul chemin, et il est en l’air."],
    why: "Un tir n’ouvre qu’une porte sur trois. La portée les passe toutes.",
  },
  {
    name: "Deux sur trois",
    map: "finale", soil: 20, d: 7, boules: 3, b: [], goal: near(40, 2), right: roll,
    text: "Trois boules, et il faut en placer deux. Garde la même donnée.",
    hints: ["Ta première boule a laissé un trou : il te dit où elle est tombée.", "Corrige un peu à chaque fois, ne change pas de lancer."],
    why: "Répéter le même lancer et corriger d’un rien : c’est tout le métier de pointeur.",
  },
  // Pointer ou tirer
  {
    name: "Il t’attend",
    map: "port", soil: 21, d: 7, boules: 1, b: [opp(45, 35)], goal: gain(1), right: roll,
    text: "L’adversaire est seul, à une main et demie du but. Une boule.",
    hints: ["Si tu chasses sa boule, qui a le point ?", "Il y a de la place entre sa boule et le but."],
    why: "Une boule loin du but se reprend en pointant. La tirer ne laisse rien au sol.",
  },
  {
    name: "Collée",
    map: "candou", soil: 22, d: 6.2, boules: 1, b: [opp(6, 2), own(-24, 10)], goal: gain(1), right: shoot(30, roll),
    text: "Sa boule touche presque le but. La tienne n’est pas loin.",
    hints: ["Faire mieux que ça en pointant ? Il ne reste pas la place d’une boule.", "Et si sa boule n’était plus là, à qui serait le point ?"],
    why: "Boule collée et boule à soi derrière : on tire, et le point change de main.",
  },
  {
    name: "À neuf mètres",
    map: "port", soil: 23, d: 9, boules: 1, b: [opp(45, 40), own(-60, 50)], goal: gain(1), right: roll,
    text: "À 9 m, sa boule te nargue. La tienne attend plus loin.",
    hints: ["De si loin, combien de tirs sur dix touchent ?", "Sa boule laisse de la place. Beaucoup de place."],
    why: "À 9 m, un tir est rare. Quand la boule adverse laisse la place, on pointe.",
  },
  {
    name: "D’abord, puis",
    map: "candou", soil: 26, d: 7, boules: 2, b: [opp(5, 1)], goal: gain(1), right: shoot(25, roll),
    text: "Sa boule est collée au but, et tu n’as rien au sol. Deux boules.",
    hints: ["Deux boules, ce sont deux rôles.", "Fais le ménage, puis place-toi."],
    why: "Tirer puis pointer : la première boule ouvre, la seconde marque.",
  },
  {
    name: "Les deux gardiens",
    map: "port", soil: 25, d: 7, boules: 1, b: [opp(30, 20), opp(-32, 18), own(0, 60)], goal: gain(1), right: roll,
    text: "Une boule adverse de chaque côté du but. Une boule.",
    hints: ["Si tu en chasses une, l’autre a encore le point.", "Entre les deux, c’est ouvert."],
    why: "Tirer ne sert que si la boule d’après est à toi. Ici, la seconde gardait le point.",
  },
  {
    name: "Collée à huit mètres",
    map: "candou", soil: 29, d: 8, boules: 2, b: [opp(5, 0), own(-38, -15)], goal: gain(1), right: shoot(30, roll),
    text: "Encore une boule collée, mais plus loin. Deux boules pour t’en sortir.",
    hints: ["Tu as une boule bien placée : elle attend que la voie soit libre.", "Tu as droit à une erreur au tir, pas à deux."],
    why: "Avec deux boules et une déjà placée, on peut tirer deux fois.",
  },
  {
    name: "Sang-froid",
    map: "finale", soil: 24, d: 6, boules: 1, b: [opp(-8, 5), own(-26, 0), own(24, 10)], goal: gain(1), right: shoot(30, roll),
    text: "Même histoire, sol dur, une seule boule.",
    hints: ["Ne change pas d’avis parce qu’il ne reste qu’une boule.", "Sur ce sol dur, un tir trop court saute par-dessus."],
    why: "Le bon choix ne change pas avec la pression. Sur un sol dur, on tire plein fer.",
  },
  {
    name: "La forteresse",
    map: "candou", soil: 28, d: 6, boules: 1, x: 0.7, b: [opp(2, -82), opp(-10, -60), opp(20, -59), opp(5, -62), opp(-60, 18)], goal: gain(1), right: lob,
    text: "Quatre boules devant. Celle qui a le point est dans le tas.",
    hints: ["Tire celle qui a le point : la suivante est à peine plus loin.", "Le but est proche, et rien ne le couvre par le haut."],
    why: "Quand toutes les boules adverses se valent, en chasser une ne change rien. On passe par-dessus.",
  },
  {
    name: "Pas celle-là",
    map: "port", soil: 27, d: 6.2, boules: 1, b: [opp(12, 2), own(11, -45), own(-26, 8)], goal: gain(2), right: shoot(30, roll),
    text: "Sa boule a le point. Une des tiennes est juste devant elle.",
    hints: ["Un tir au ras du sol emporterait ta propre boule.", "Il faut deux points : tes deux boules doivent rester là."],
    why: "Au fer, on passe par-dessus sa propre boule. En tirant court, on l’emporte.",
  },
  {
    name: "Deux points ou rien",
    map: "port", soil: 30, d: 6.8, boules: 3, b: [opp(6, 6), opp(-55, 40)], goal: gain(2), right: shoot(25, roll),
    text: "Sa boule est collée. Trois boules, et deux points à marquer.",
    hints: ["Combien de points marques-tu si sa boule reste là ?", "Commence par ce qui bloque tout, puis place."],
    why: "Tirer, pointer, pointer : l’ordre compte autant que le geste.",
  },
  // Attaque placée
  {
    name: "Du monde au balcon",
    map: "candou", soil: 31, d: 7, boules: 2, b: [own(12, 3), opp(60, 40)], goal: gain(3), right: roll,
    text: "Tu as déjà le point. Deux boules pour en marquer trois.",
    hints: ["Rien ne te gêne : ne dérange pas ce qui marche.", "Deux boules bien rangées, loin de la tienne."],
    why: "Quand on tient la mène, on ajoute. Tirer viderait le terrain.",
  },
  {
    name: "Trois qui attendent",
    map: "port", soil: 32, d: 6.5, boules: 1, b: [opp(20, 8), own(-32, 14), own(-20, 44), own(-26, -34)], goal: gain(3), right: shoot(40, roll),
    text: "Une boule adverse gâche tout. Trois des tiennes attendent. Une boule.",
    hints: ["Il n’a qu’une boule au sol. Compte les tiennes juste derrière.", "Un point de plus, ou trois d’un coup ?"],
    why: "Une seule boule adverse devant trois des tiennes : le tir attaque, il ne défend pas.",
  },
  {
    name: "La haie",
    map: "candou", soil: 34, d: 6, boules: 1, b: [own(10, 8), opp(0, -72), opp(-17, -69), opp(17, -70)], goal: gain(2), right: lob,
    text: "Tu as le point. Trois boules adverses barrent le passage. Une boule pour le deuxième point.",
    hints: ["Pousser dans la haie, c’est la rapprocher du but.", "Le but est à 6 m, et l’arrivée est libre."],
    why: "Pour ajouter derrière un barrage, la portée évite de tout remuer.",
  },
  {
    name: "Marche sur des œufs",
    map: "candou", soil: 35, d: 7.5, boules: 2, b: [own(-12, 5), opp(45, 30), opp(58, 8), opp(50, 48)], goal: gain(3), right: roll,
    text: "Tu tiens le point. Un paquet adverse attend à droite. Deux points à ajouter.",
    hints: ["Ne va pas réveiller ce paquet.", "Le côté gauche est vide. Une boule qui roule doucement suffit."],
    why: "Ajouter sans toucher le jeu : on reste du côté libre.",
  },
  {
    name: "Le bon ordre",
    map: "finale", soil: 37, d: 6.5, boules: 2, b: [opp(6, 2), own(-24, 12), own(-18, -22), opp(-90, 60)], goal: gain(3), right: shoot(30, roll),
    text: "Sa boule tient, les tiennes entourent. Deux boules, trois points.",
    hints: ["Tant que sa boule est là, tes boules au sol ne valent rien.", "Une fois la place libre, il ne manque qu’une boule."],
    why: "On chasse d’abord ce qui bloque. Le reste vaut alors des points.",
  },
  {
    name: "Garnir de loin",
    map: "port", soil: 36, d: 9, boules: 2, b: [own(15, 10), opp(80, 50)], goal: gain(3), right: roll,
    text: "Neuf mètres, tu as le point. Il faut les deux boules.",
    hints: ["De si loin, la précision au centimètre n’existe pas. En as-tu besoin ?", "Sa boule est à presque un mètre : vise la zone, pas le but."],
    why: "Quand la boule adverse est loin, il suffit d’arriver dans la zone. On joue sûr.",
  },
  {
    name: "Le point ne suffit pas",
    map: "port", soil: 33, d: 7, boules: 1, b: [own(-8, 6), opp(30, 15), own(-45, 10), own(20, 50)], goal: gain(3), right: target(3, roll),
    text: "Tu as le point, mais il en faut trois. Une boule.",
    hints: ["Une boule de plus, ça fait deux points. Pas trois.", "Regarde laquelle empêche tes autres boules de compter."],
    why: "On peut tirer en ayant le point : la deuxième boule en cachait deux des tiennes.",
  },
  {
    name: "Fais-la payer",
    map: "port", soil: 39, d: 7, boules: 2, b: [own(5, 10), opp(25, 20), own(-60, 20)], goal: gain(3), right: target(3, roll),
    text: "Tu as le point, une boule adverse au milieu des tiennes. Deux boules, trois points.",
    hints: ["Où est la boule qui coupe ton jeu en deux ?", "Après elle, il ne manque qu’un point."],
    why: "Tirer la deuxième boule, puis ajouter : c’est comme ça qu’une mène devient grosse.",
  },
  {
    name: "Les jumelles",
    map: "candou", soil: 38, d: 6.2, boules: 3, b: [opp(18, 5), opp(-26, 8), own(0, 45), own(42, -25), own(-50, 20)], goal: gain(3), right: pair(2, 3),
    text: "Deux boules adverses, mieux placées que les trois tiennes. Trois boules.",
    hints: ["En chasser une seule ne donne pas le point.", "Il y en a deux à chasser. La troisième boule rattrape ce que tu manques."],
    why: "Deux boules à chasser avant de compter : on tire deux fois, et il reste une boule.",
  },
  {
    name: "La grosse mène",
    map: "candou", soil: 40, d: 6.2, boules: 3, b: [opp(7, 2), own(-26, 14), own(40, -20), opp(100, 60)], goal: gain(4), right: shoot(30, roll),
    text: "Sa boule est collée. Trois boules, quatre points : à toi de tout enchaîner.",
    hints: ["Tout part de sa boule.", "Tire, puis garnis. Tes boules au sol comptent déjà."],
    why: "Un tir, puis deux boules bien placées : trois bons choix de suite.",
  },
  // Défense
  {
    name: "Limiter la casse",
    map: "finale", soil: 41, d: 7, boules: 1, b: [opp(7, 2), opp(-40, 12), opp(38, 30)], goal: hold(1), right: roll,
    text: "Trois points pour lui, et une seule boule pour toi. Perds-en le moins possible.",
    hints: ["Le point, il l’a, et il est bien collé. Ce sont les deux autres qu’il faut effacer.", "Si tu tires la première, combien de points lui restent ?"],
    why: "Sa première boule est trop bonne. Se placer devant les deux autres suffit : un point perdu, pas trois.",
  },
  {
    name: "Un de trop",
    map: "candou", soil: 42, d: 7, boules: 1, b: [opp(8, 2), opp(-12, -4), own(-26, 12)], goal: hold(1), right: pair(2, 3),
    text: "Il a deux boules devant la tienne. Tu as le droit de perdre un point, pas deux.",
    hints: ["Ta boule au sol compte déjà : une seule des siennes doit rester devant.", "Se glisser devant deux boules pareilles, c’est serré. En enlever une ?"],
    why: "Une boule à soi juste derrière : il suffit d’en chasser une, n’importe laquelle.",
  },
  {
    name: "Derrière le mur",
    map: "finale", soil: 43, d: 6, boules: 1, b: [opp(12, 20), opp(2, -52), opp(-15, -50), opp(19, -49), opp(-30, 20)], goal: hold(1), right: lob,
    text: "Cinq boules adverses, dont trois en travers du chemin. Un point perdu, pas plus.",
    hints: ["Une boule chassée, il en reste quatre qui comptent.", "Le but est à 6 m, et derrière le mur, il y a de la place."],
    why: "Quand toutes ses boules comptent, en chasser une ne sauve qu’un point. Une boule derrière le mur les efface presque toutes.",
  },
  {
    name: "Quatre devant",
    map: "finale", soil: 47, d: 7.5, boules: 1, b: [opp(8, 0), opp(-24, 16), opp(30, 8), opp(5, 38)], goal: hold(1), right: half,
    text: "Il tient quatre points. Une boule pour n’en laisser qu’un.",
    hints: ["Vise la place de deuxième, pas celle de premier.", "Il y a un trou devant le but, juste avant ses boules."],
    why: "Une seule boule bien placée efface trois points. Aucun tir ne fait ça ici.",
  },
  {
    name: "Chien de garde",
    map: "port", soil: 46, d: 7, boules: 1, b: [opp(4, 0), own(3, -50), opp(-35, 20), own(-28, 0)], goal: hold(0), right: shoot(30, roll),
    text: "Sa boule touche presque le but, et une des tiennes ferme l’axe. Ne lui laisse rien.",
    hints: ["Au ras du sol, tu emporterais ta propre boule.", "Ta deuxième boule est déjà mieux placée que sa deuxième."],
    why: "Boule collée, la tienne juste derrière : on la chasse au fer, par-dessus sa propre boule.",
  },
  {
    name: "Trois autour",
    map: "port", soil: 44, d: 7, boules: 2, b: [opp(22, 12), opp(-26, 6), opp(30, -22)], goal: hold(0), right: any,
    text: "Trois boules adverses autour du but, aucune collée. Deux boules pour tout sauver.",
    hints: ["Chasser les trois avec deux boules ? Compte bien.", "Au milieu, à côté du but, la place est libre."],
    why: "Trois boules à égalité, on ne les tire pas : une seule boule au milieu les efface toutes.",
  },
  {
    name: "Herbes folles",
    map: "vague", soil: 73, d: 6.2, boules: 1, b: [opp(10, 5), opp(50, 20), opp(-55, 0)], goal: hold(1), right: lob,
    text: "Le terrain vague, et trois points contre toi. N’en laisse qu’un.",
    hints: ["Regarde ce que ta boule va rencontrer en roulant.", "Tu as un demi-mètre de marge : ce qui compte, c’est d’arriver."],
    why: "Mauvais sol et un peu de marge : la portée arrive presque toujours dans la zone.",
  },
  {
    name: "Les deux voleuses",
    map: "port", soil: 49, d: 6.5, boules: 2, b: [opp(10, 8), opp(-13, -9), own(24, -14), own(-30, 20)], goal: hold(0), right: pair(2, 3),
    text: "Deux boules adverses devant deux des tiennes. Deux boules en main.",
    hints: ["Tes boules au sol sont bonnes. Ce n’est pas une de plus qu’il te faut.", "Deux gêneuses, deux boules."],
    why: "Les deux boules adverses parties, tes deux boules au sol reprennent tout.",
  },
  {
    name: "Neuf mètres d’angoisse",
    map: "port", soil: 45, d: 9, boules: 1, b: [opp(15, 10), opp(-52, 30), opp(55, 40), opp(-70, -20)], goal: hold(1), right: roll,
    text: "Quatre points contre toi, un but à 9 m, une dernière boule.",
    hints: ["De si loin, un tir est un pari, et il laisserait encore trois points.", "Tu as un demi-mètre pour te placer deuxième."],
    why: "De loin, on sauve la mène en arrivant dans la zone, pas en cherchant l’exploit.",
  },
  {
    name: "Rien à lui laisser",
    map: "candou", soil: 50, d: 7.5, boules: 3, b: [opp(4, 0), opp(-7, 7)], goal: hold(0), right: pair(2, 3),
    text: "Deux boules collées, et rien à toi au sol. Trois boules pour tout effacer.",
    hints: ["Aucune place entre ses boules et le but : rien ne sert de pointer maintenant.", "Il te faut trois rôles : deux fois le même, puis un autre."],
    why: "Tirer, tirer, pointer : on nettoie d’abord, on se place ensuite.",
  },
  // Jouer contre l'autre
  {
    name: "Pose ta question",
    map: "port", soil: 51, d: 7, boules: 2, theirs: 1, b: [opp(60, 30), opp(-60, 20)], goal: gain(1), right: roll,
    text: "Il a le point, mais de loin. Il te reste deux boules, à lui une seule.",
    hints: ["Il n’a qu’une boule pour répondre. Oblige-le à s’en servir.", "Une bonne boule maintenant, et il t’en reste une pour après."],
    why: "Prendre le point tôt l’oblige à jouer sa dernière boule. Tu gardes le dernier mot.",
  },
  {
    name: "Bataille au loin",
    map: "port", soil: 57, d: 9, boules: 2, theirs: 2, b: [opp(45, 20)], goal: hold(1), right: roll,
    text: "Deux boules chacun, un but à 9 m. Tu peux perdre un point, pas deux.",
    hints: ["À 9 m, lui aussi rate ses tirs.", "Chaque boule près du but lui enlève de la place."],
    why: "Si loin, une boule dans la zone gêne tout le monde. Tirer la dépense pour rien.",
  },
  {
    name: "Il va en rajouter",
    map: "candou", soil: 56, d: 8, boules: 1, theirs: 1, b: [opp(8, 0), opp(-40, 10)], goal: hold(1), right: roll,
    text: "Il a deux points, et encore une boule après la tienne. Ne perds qu’un point.",
    hints: ["Ta boule doit tenir même après la sienne.", "Plus tu es près du but, moins il a de place pour ajouter."],
    why: "Une boule bien placée efface son deuxième point et complique le suivant.",
  },
  {
    name: "Seule au milieu",
    map: "port", soil: 52, d: 7, boules: 1, theirs: 1, b: [opp(6, 2), own(-14, 5)], goal: gain(1), right: shoot(30, roll),
    text: "Sa boule devance la tienne de peu. Une boule chacun.",
    hints: ["Faire mieux que 6 cm, puis attendre sa réponse ?", "Ta boule au sol est très bonne. Qui l’empêche d’avoir le point ?"],
    why: "Sa boule partie, c’est à lui de battre la tienne avec sa dernière boule.",
  },
  {
    name: "Chacun deux",
    map: "candou", soil: 55, d: 7.5, boules: 2, theirs: 2, b: [opp(40, -20), opp(-42, 15)], goal: gain(1), right: any,
    text: "Deux boules chacun. Il tient le point, à une main et demie.",
    hints: ["En chasser une laisse l’autre au point, et tu as une boule de moins.", "Force-le à jouer le premier."],
    why: "On prend le point quand la place est libre. À lui de trouver la réponse.",
  },
  {
    name: "Il a fermé la porte",
    map: "finale", soil: 58, d: 6, boules: 1, theirs: 1, b: [opp(5, -65), opp(-13, -60), opp(23, -58), opp(35, 20)], goal: hold(1), right: lob,
    text: "Trois boules en travers, une derrière, et il lui en reste une. Un point perdu, pas plus.",
    hints: ["Une boule de moins dans la barrière n’ouvre pas le passage.", "S’il veut répondre, lui aussi devra passer la barrière."],
    why: "Une fois derrière sa barrière, ta boule est protégée par ses propres boules.",
  },
  {
    name: "Double mise",
    map: "port", soil: 59, d: 7, boules: 1, theirs: 1, b: [opp(10, 4), own(-18, 8), own(22, -8)], goal: gain(2), right: shoot(30, roll),
    text: "Une boule adverse devant deux des tiennes. Il lui reste une boule. Deux points à marquer.",
    hints: ["Pointer mieux que lui, c’est un point. Il en faut deux.", "Tes deux boules attendent que la voie soit libre."],
    why: "Un tir rend deux points d’un coup, et lui laisse une seule boule pour revenir.",
  },
  {
    name: "Main froide",
    map: "candou", soil: 54, d: 8, boules: 2, theirs: 1, b: [opp(20, 10), opp(-24, 12), own(40, -10)], goal: gain(1), right: roll,
    text: "Deux boules adverses de chaque côté du but, à 8 m. Il lui en reste une.",
    hints: ["Si l’une part, l’autre garde le point.", "Une boule au milieu les bat toutes les deux."],
    why: "Entre deux boules qui se valent, on se place. Le tir n’en règle qu’une.",
  },
  {
    name: "Une boule chacun",
    map: "candou", soil: 51, d: 7, boules: 1, theirs: 1, b: [opp(60, 30)], goal: gain(1), right: roll,
    text: "La mène se joue sur deux boules : la tienne, puis la sienne.",
    hints: ["Prendre le point ne suffit pas, il faut le garder.", "Ce sera à lui de répondre. Laisse-lui le moins de place possible."],
    why: "Ta boule doit être assez bonne pour résister à la sienne. La sienne au sol est loin : inutile de la tirer.",
  },
  {
    name: "La partie d’échecs",
    map: "port", soil: 86, d: 7, boules: 3, theirs: 2, b: [opp(35, 20), opp(-30, 25)], goal: gain(1), right: shoot(12, roll),
    text: "Trois boules pour toi, deux pour lui. Garde toujours une réponse.",
    hints: ["Tu as une boule de plus : ne la gaspille pas sur une boule qui te laisse la place.", "Prends le point, et attends. S’il colle sa boule, tu aviseras."],
    why: "On pointe tant qu’il laisse la place, on ne tire que s’il se colle au but.",
  },
  // Terrains hostiles
  {
    name: "La montée",
    map: "candou", soil: 66, d: 7, boules: 1, b: [opp(35, 18)], goal: gain(1), right: half, ground: { lean: [0, 0.06] },
    text: "Le terrain monte jusqu’au but. Ta boule va freiner plus vite que d’habitude.",
    hints: ["En montée, une boule perd sa force : fais-la tomber plus près du but.", "Trop de roulade, et la pente décide à ta place."],
    why: "En montée, on donne plus long et on laisse rouler peu.",
  },
  {
    name: "La dévissée",
    map: "candou", soil: 61, d: 7, boules: 1, b: [opp(32, 18)], goal: gain(1), right: half, ground: { lean: [0.06, 0] },
    text: "Le terrain descend vers la gauche. Tout ce qui roule y va.",
    hints: ["Ne vise pas dans l’axe : la pente va ramener ta boule.", "Plus la boule roule, plus elle part à gauche."],
    why: "Dans un dévers, on vise du côté haut et on raccourcit la roulade.",
  },
  {
    name: "Le carrelage",
    map: "finale", soil: 62, d: 7, boules: 1, b: [opp(30, 15)], goal: gain(1), right: half, ground: { speed: 1.5, bounce: 2.2 },
    text: "Le sol a cuit tout l’été : dur, sec, et la boule y rebondit fort.",
    hints: ["Une boule qui tombe de haut rebondit de haut.", "Donne bien plus court que d’habitude."],
    why: "Sur un sol dur, la hauteur devient du rebond. On reste bas, et on donne très court.",
  },
  {
    name: "La double cassure",
    map: "candou", soil: 64, d: 7.5, boules: 1, b: [opp(35, 20)], goal: gain(1), right: half, ground: { lean: [0.06, 0], fold: { at: 5, lean: [-0.06, 0] } },
    text: "Ça descend vers la gauche, puis vers la droite. Le but est après la cassure.",
    hints: ["Une boule qui roule tout du long subit les deux pentes.", "Où tombe ta boule ? Seule la pente d’après compte."],
    why: "La boule vole au-dessus de la première pente, et ne roule que dans la seconde.",
  },
  {
    name: "Le jardin de personne",
    map: "vague", soil: 68, d: 6.5, boules: 1, b: [opp(12, 6), own(-30, 10)], goal: gain(1), right: shoot(30, roll),
    text: "Le terrain vague. Sa boule est à une main du but, la tienne juste derrière.",
    hints: ["Une boule qui roule ici finit où elle veut.", "Il y a un lancer qui ne touche le sol qu’à l’arrivée."],
    why: "Un tir au fer se moque du sol. Quand il est mauvais, c’est parfois le coup le plus sûr.",
  },
  {
    name: "La terre molle",
    map: "port", soil: 63, d: 8, boules: 1, b: [opp(30, 18)], goal: gain(1), right: half, ground: { speed: 0.65 },
    text: "Il a plu toute la nuit. Les boules s’arrêtent presque sur place, et le but est à 8 m.",
    hints: ["Ta donnée habituelle finira loin devant le but.", "Tombe plus près, mais garde une trajectoire que ta main connaît."],
    why: "Sur un sol lent, on donne plus long. De loin, « Pointer » reste plus sûr qu’une portée.",
  },
  {
    name: "La dégringolade",
    map: "candou", soil: 83, d: 6.2, boules: 1, b: [opp(40, 20), opp(-42, 25)], goal: gain(1), right: lob, ground: { lean: [0, -0.16] },
    text: "Le terrain plonge vers le but. Rien ne s’arrête tout seul.",
    hints: ["Une boule qui roule dans la descente ne freine plus.", "Moins elle roule, moins elle descend."],
    why: "Dans une forte descente, seule une boule qui tombe presque morte s’arrête à temps.",
  },
  {
    name: "La pente et les cailloux",
    map: "vague", soil: 78, d: 6, boules: 1, b: [opp(36, 15), opp(-40, 20)], goal: gain(1), right: lob, ground: { lean: [0.06, 0] },
    text: "Le terrain vague descend fort vers la gauche, et le but est à 6 m.",
    hints: ["Pente, cailloux, herbe : tout ça n’agit que sur ce qui roule.", "En chasser une ne suffit pas, l’autre est aussi près."],
    why: "Quand le sol a tous les défauts, on le touche le moins possible.",
  },
  {
    name: "La carrière",
    map: "port", soil: 2, d: 6, boules: 1, b: [opp(30, 20), opp(-34, 15)], goal: gain(1), right: lob, ground: { stones: 700, size: [0.012, 0.026], stone: 1 },
    text: "Des tas de gros cailloux, et d’autres semés entre les tas. Méfie-toi des lignes qui ont l’air propres.",
    hints: ["Entre les tas aussi, il y a des cailloux. Regarde à la loupe avant de rouler.", "Le but est proche. Profites-en."],
    why: "Des cailloux sur tout le chemin, un but à 6 m : la portée limite les mauvaises surprises.",
  },
  {
    name: "La mène de la honte",
    map: "vague", soil: 70, d: 6.5, boules: 2, b: [opp(12, 5), own(-40, 20), own(30, 35)], goal: gain(3), right: shoot(30, roll),
    text: "Le pire terrain, une boule adverse au milieu des tiennes. Deux boules, trois points.",
    hints: ["Tes deux boules au sol valent deux points, dès qu’elles auront le champ libre.", "D’abord ce qui ne dépend pas du sol. Ensuite, le reste."],
    why: "Tirer d’abord, puis placer la dernière avec de la marge : même un mauvais sol le permet.",
  },
  // Pièges géométriques
  {
    name: "Le barrage",
    map: "candou", soil: 1715, d: 6.1, x: 0.5, boules: 1, b: [opp(-19, -82), opp(0, -61), opp(15, -70), opp(-39, 25)], goal: gain(1), right: lob,
    text: "Trois boules en travers du chemin. Celle qui a le point est derrière, à gauche du but.",
    hints: ["Le passage est bouché, pas le ciel.", "Celle qui te gêne n’est pas celle qui a le point."],
    why: "On ne démolit pas un barrage avec une seule boule : on passe au-dessus.",
  },
  {
    name: "Au milieu des tiennes",
    map: "port", soil: 143, d: 7, boules: 1, b: [own(-3, -24), opp(12, 10), own(28, -5), own(-20, 22)], goal: gain(3), right: shoot(30, roll),
    text: "Une boule adverse, entourée par trois des tiennes. Trois points à prendre.",
    hints: ["Compte tes points si cette boule n’existait pas.", "Un point de plus ne suffit pas : c’est elle qu’il faut faire partir."],
    why: "La seule boule adverse cache trois points. On la sort sans toucher aux siennes.",
  },
  {
    name: "Au bord du terrain",
    map: "candou", soil: 324, d: 6.8, x: 1.8, boules: 1, b: [opp(-30, 2), opp(-34, -16), own(-78, 17)], goal: gain(1), right: roll,
    text: "Le but est presque sur la ligne de droite. Deux boules adverses occupent le côté du terrain.",
    hints: ["En chasser une laisse l’autre au point.", "Trente centimètres entre elles et le but : une boule y tient largement."],
    why: "Une bonne boule les bat toutes les deux. Un tir n’en règle qu’une, et le bord ne pardonne rien.",
  },
  {
    name: "Mes boules dans le chemin",
    map: "port", soil: 108, d: 7.5, boules: 1, b: [own(0, -55), own(15, -52), own(-16, -54), opp(20, 15)], goal: gain(2), right: shoot(30, roll),
    text: "Trois boules à toi, alignées devant, trop courtes. Une seule boule adverse, derrière. Deux points à marquer.",
    hints: ["Tes boules barrent le sol, pas l’air.", "Sans sa boule, les tiennes ne sont plus trop courtes."],
    why: "Par-dessus son propre rideau, au fer : la boule adverse partie, les courtes redeviennent bonnes.",
  },
  {
    name: "Pris en sandwich",
    map: "candou", soil: 145, d: 7, boules: 1, b: [opp(-14, 0), own(-31, 3), own(20, 30)], goal: gain(2), right: shoot(30, roll),
    text: "Sa boule est coincée entre le but et l’une des tiennes. Deux points à marquer.",
    hints: ["Pointer peut donner un point. Il en faut deux.", "Pense à ce que ta boule voisine va devenir."],
    why: "Tirer plein fer sur celle du milieu : elle part vers l’arrière, et tes deux boules comptent.",
  },
  {
    name: "Le toit",
    map: "vague", soil: 8068, d: 6.1, x: 0.8, boules: 1, b: [opp(-16, -83), opp(-1, -55), opp(14, -82), opp(-8, -37), opp(30, 7), opp(-26, 7)], goal: hold(1), right: lob,
    text: "Six boules adverses : quatre devant, une de chaque côté du but. Tu peux perdre un point, pas deux.",
    hints: ["Il n’y a plus aucun chemin au sol.", "Une seule bonne boule efface presque toute la mène."],
    why: "Quand le sol est plein, il reste l’air. Une boule posée près du but suffit à limiter la casse.",
  },
  {
    name: "Boule au chaud",
    map: "candou", soil: 280, d: 7, boules: 1, b: [own(-5, -1), opp(11, 3), own(-35, -1), own(24, 16)], goal: gain(3), right: target(3, roll),
    text: "Ta boule touche le but, tu as le point. La sienne, juste à côté, t’en cache deux autres.",
    hints: ["Tu as déjà le point. Combien en manque-t-il, et à cause de qui ?", "Le but et ta meilleure boule ne doivent pas bouger."],
    why: "On tire la deuxième boule quand elle cache deux points, avec assez de précision pour ne rien déranger.",
  },
  {
    name: "La herse",
    map: "port", soil: 1781, d: 6.2, x: 0.3, boules: 1, b: [opp(-15, -65), opp(-2, -62), opp(15, -73), opp(38, 6)], goal: gain(1), right: lob,
    text: "Trois boules serrées à deux pas du but. À droite, celle qui a le point.",
    hints: ["Entre ces trois boules, il ne passe rien.", "Il y a de la place derrière la herse : c’est là qu’il faut tomber."],
    why: "Une portée courte et haute tombe derrière la herse, et s’arrête avant de fuir.",
  },
  {
    name: "La ligne de perte",
    map: "finale", soil: 326, d: 7.3, x: -1.63, boules: 1, b: [opp(25, 6), opp(27, -18), own(70, 14)], goal: gain(1), right: roll,
    text: "Le but est près de la ligne de gauche, sur un sol dur. Deux boules adverses l’une devant l’autre.",
    hints: ["Sur ce sol dur, une boule qui tombe de haut finit dehors.", "Elles sont deux : en sortir une ne change rien."],
    why: "Près de la ligne et sur du dur, une boule basse et bien dosée reste dans le terrain.",
  },
  {
    name: "Deux temps",
    map: "port", soil: 147, d: 8, boules: 2, b: [opp(15, 8), own(22, 16), own(-30, -10)], goal: gain(3), right: shoot(30, roll),
    text: "Sa boule est collée à l’une des tiennes, à 8 m. Deux boules, trois points.",
    hints: ["Deux boules placées ne suffisent pas si la sienne reste là.", "Une boule pour ouvrir, une boule pour compléter."],
    why: "On tire pour libérer deux points, on pointe pour le troisième. Dans l’autre ordre, il ne reste qu’un essai.",
  },
  // Moins de boules que l’autre
  {
    name: "Un contre trois",
    map: "vague", soil: 118, d: 7, boules: 1, theirs: 3, b: [opp(20, 10)], goal: hold(2), right: roll,
    text: "Il a le point et trois boules en main. Toi, une seule. Ne perds pas plus de deux points.",
    hints: ["Si tu chasses sa boule, il en a trois pour la remplacer.", "Donne-lui un problème à résoudre."],
    why: "Une boule bien placée lui coûte des boules. Un tir lui rend service : il a de quoi rejouer.",
  },
  {
    name: "Deux contre trois",
    map: "port", soil: 115, d: 8.5, boules: 2, theirs: 3, b: [opp(30, 20)], goal: hold(1), right: roll,
    text: "À 8,50 m, deux boules pour toi, trois pour lui. Un point perdu, pas plus.",
    hints: ["Celui qui n’a pas le point doit jouer.", "Fais-lui dépenser ses boules avant les tiennes."],
    why: "Prendre le point le force à jouer. C’est comme ça qu’on rattrape une boule de retard.",
  },
  {
    name: "La grande distance",
    map: "candou", soil: 119, d: 9, boules: 1, theirs: 2, b: [opp(12, 5), opp(-45, 20)], goal: hold(2), right: roll,
    text: "À 9 m, il a deux points au sol et deux boules à jouer. Ne perds pas plus de deux points.",
    hints: ["À cette distance, un tir raté ne laisse rien derrière lui.", "Une boule près du but lui prend de la place à chaque lancer."],
    why: "Loin et en retard, on occupe la place. Un tir manqué offre la mène.",
  },
  {
    name: "Sous le nez",
    map: "candou", soil: 113, d: 7, boules: 1, theirs: 2, b: [opp(5, 1), own(-18, 10)], goal: hold(1), right: roll,
    text: "Sa boule touche presque le but. Il lui en reste deux, et à toi une seule. Un point perdu, pas plus.",
    hints: ["Tu n’as pas besoin de reprendre le point : relis l’objectif.", "S’il tient le point et que tu tiens tout le reste, combien perds-tu ?"],
    why: "On accepte de perdre un point et on ferme les places d’à côté. Viser plus coûte la mène.",
  },
  {
    name: "Le calcul",
    map: "port", soil: 112, d: 8, boules: 1, theirs: 2, b: [opp(20, 15), own(60, -20)], goal: hold(1), right: roll,
    text: "À 8 m, sa boule est à une main du but. Une boule pour toi, deux pour lui. Un point perdu, pas plus.",
    hints: ["Ta boule au sol est trop loin pour profiter d’un tir.", "Quelle boule l’obligerait à jouer les deux siennes ?"],
    why: "Un tir ne rend le point que si une bonne boule attend derrière. Ici, il faut la poser.",
  },
  {
    name: "Rien à perdre",
    map: "finale", soil: 114, d: 7, boules: 2, theirs: 3, b: [opp(5, 1), opp(-30, 10)], goal: hold(1), right: any,
    text: "Il a deux points au sol, et trois boules contre deux. Ne perds qu’un point.",
    hints: ["Sa meilleure boule est imprenable. L’autre ne l’est pas.", "Le deuxième point se joue entre le but et sa boule de gauche."],
    why: "On laisse le point qu’on ne peut pas prendre, et on lui vole le suivant.",
  },
  {
    name: "Loin derrière",
    map: "candou", soil: 111, d: 7, boules: 1, theirs: 3, b: [opp(30, 12)], goal: hold(1), right: roll,
    text: "Trois boules pour lui, une pour toi, et il a le point. Un seul point à perdre.",
    hints: ["Une boule quelconque ne tiendra pas contre trois.", "Plus elle est près du but, plus il devra tirer."],
    why: "Seule une très bonne boule survit à trois réponses. Elle vaut plus que n’importe quel tir.",
  },
  {
    name: "Le tas derrière",
    map: "port", soil: 412, d: 7, boules: 3, b: [own(-14, -8), opp(3, 34), opp(14, 40), opp(-14, 42), opp(5, 52)], goal: gain(3), right: roll,
    text: "Il n’a plus de boule, tu en as trois et déjà un point. Ses quatre boules sont en paquet derrière le but.",
    hints: ["Son paquet ne marque rien tant que personne n’y touche.", "Tu as la place devant le but. Sers-t’en."],
    why: "On ajoute deux points devant, sans réveiller le paquet derrière.",
  },
  {
    name: "Une de retard",
    map: "port", soil: 6595, d: 7.5, boules: 2, theirs: 3, b: [opp(-27, 6), own(30, -10)], goal: gain(1), right: roll,
    text: "Il a le point de justesse, la tienne est presque aussi bonne. Deux boules pour toi, trois pour lui. Prends le point.",
    hints: ["Les deux boules au sol se valent. Fais mieux que les deux.", "Garde une boule pour répondre s’il colle la sienne."],
    why: "Une boule nettement meilleure change tout : c’est à lui de dépenser les siennes.",
  },
  {
    name: "Trois boules chacun",
    map: "candou", soil: 153, d: 7.5, boules: 3, theirs: 3, b: [opp(30, -15)], goal: hold(0), right: roll,
    text: "La mène commence à peine : trois boules chacun, et il a le point. Ne lui laisse rien.",
    hints: ["Celui qui tient le point ne joue pas.", "Une boule à la fois : la meilleure place d’abord, la réponse ensuite."],
    why: "Pointer juste, le laisser jouer, et garder une boule pour la fin : c’est la mène entière.",
  },
  // Chirurgie du but
  {
    name: "Le but voyageur",
    map: "port", soil: 5119, d: 7.2, boules: 2, b: [opp(-7, 8), opp(6, 9), own(5, 102), own(20, 58), own(12, 59), own(24, 94)], goal: gain(2), right: drown,
    text: "Deux boules adverses collées au but. Quatre des tiennes sont passées trop longues, loin derrière. Deux points à marquer.",
    hints: ["Tes boules sont mal placées, ou c’est le but qui l’est ?", "Il n’y a qu’une chose à déplacer pour que tes longues deviennent bonnes."],
    why: "On tire le but, il file vers l’arrière, et les boules trop longues se retrouvent au point.",
  },
  {
    name: "Ne touche à rien",
    map: "candou", soil: 3065, d: 7, boules: 1, b: [own(-7, -1), opp(13, 0), own(-26, -7), own(35, -8)], goal: gain(3), right: target(3, roll),
    text: "Ta boule est collée au but, la sienne aussi, de l’autre côté. Trois points à marquer.",
    hints: ["Si le but bouge, tout est à refaire.", "Une seule boule doit quitter la table."],
    why: "Un tir bien plein sur sa boule la sort de côté, sans déranger le but.",
  },
  {
    name: "La sortie",
    map: "port", soil: 7519, d: 7.3, x: 1.72, boules: 1, b: [opp(-14, -73), opp(3, -42), opp(16, -51), opp(-7, 6), opp(-2, 16)], goal: hold(0), right: drown,
    text: "Cinq boules adverses : trois barrent le passage, deux gardent le but. Une boule pour toi. La ligne de droite est tout près.",
    hints: ["Sans but, il n’y a pas de mène.", "La ligne est toute proche. Qui pourrait la franchir ?"],
    why: "Le but dehors, la mène est nulle : il ne marque rien. Près d’une ligne, il faut toujours y penser.",
  },
  {
    name: "Le chirurgien",
    map: "masters", soil: 5207, d: 7.3, boules: 1, b: [own(-4, -4), opp(14, 1), own(-15, 7), own(21, -9)], goal: gain(3), right: target(3, roll),
    text: "Quatre boules serrées autour du but. Une seule n’est pas à toi, et elle te coûte deux points.",
    hints: ["Le but est entouré de tes boules : il est très bien où il est.", "Trouve la seule boule qui te coûte des points."],
    why: "Une seule boule à retirer au milieu des siennes : on tire, et on laisse le but tranquille.",
  },
  {
    name: "Le rappel",
    map: "candou", soil: 5839, d: 7.3, boules: 1, b: [opp(-7, 10), opp(4, 7), own(0, 106), own(-14, 69), own(24, 90), own(-27, 101)], goal: gain(1), right: drown,
    text: "Deux boules adverses au ras du but, une seule pour toi. Quatre des tiennes attendent au fond.",
    hints: ["En chasser une ne suffit pas, passer entre les deux non plus.", "Tes boules sont là-bas. Et si la mène se finissait là-bas ?"],
    why: "Deux boules collées ne se battent pas. On emmène le but là où l’on est nombreux.",
  },
  {
    name: "Le voisinage",
    map: "finale", soil: 5811, d: 7.5, boules: 1, b: [own(-7, 2), opp(13, 1), own(-14, 25), own(40, -8)], goal: gain(3), right: target(3, roll),
    text: "Sur le sol dur de La Ciotat, sa boule est collée au but et cache deux des tiennes. Trois points à marquer.",
    hints: ["Tu as déjà un point. Le but n’a aucune raison de bouger.", "Sur ce sol, une boule trop courte saute par-dessus sa cible."],
    why: "Plein fer sur sa boule : le but reste, les tiennes comptent.",
  },
  {
    name: "Huit à douze",
    map: "candou", soil: 2537, d: 6.2, x: 1.63, boules: 1, b: [opp(-17, -54), opp(2, -64), opp(18, -56), opp(-3, 9), opp(-7, 25)], goal: hold(0), right: drown, score: [8, 12],
    text: "Tu perds 8 à 12, il a cinq boules au sol, et il t’en reste une. Le but est près de la ligne de droite.",
    hints: ["Il lui manque un point. Il ne faut lui en laisser aucun.", "Il y a une façon d’effacer la mène entière."],
    why: "Une mène annulée vaut mieux qu’une partie perdue. On joue le but, du côté de la ligne.",
  },
  {
    name: "Tout au fond",
    map: "finale", soil: 1137, d: 6.2, boules: 1, b: [opp(-6, 8), opp(6, 11), own(-3, 65), own(27, 98), own(22, 85)], goal: gain(2), right: drown,
    text: "Sol dur, but à 6 m, gardé par deux boules adverses. Trois des tiennes sont au fond. Deux points à marquer.",
    hints: ["Sur un sol dur, ce qui est frappé part loin.", "Compte tes boules à un mètre derrière le but."],
    why: "Le but frappé glisse loin sur le dur, droit vers tes boules.",
  },
  {
    name: "La grande bascule",
    map: "masters", soil: 2456, d: 6.3, boules: 1, b: [opp(-6, 10), opp(6, 8), own(-18, 103), own(-9, 62), own(28, 67)], goal: gain(2), right: drown,
    text: "Deux points pour lui, aucun pour toi, une boule. Les tiennes forment un triangle derrière.",
    hints: ["Rien de ce que tu poses devant ne donnera deux points.", "Il faut que le centre de la mène change d’endroit."],
    why: "D’un seul lancer, deux points perdus deviennent deux points gagnés : c’est le but qu’on a tiré.",
  },
  {
    name: "Déménagement",
    map: "finale", soil: 1137, d: 6.2, boules: 2, b: [opp(-6, 8), opp(6, 11), own(-3, 65), own(27, 98), own(22, 85)], goal: gain(3), right: drown,
    text: "Encore le but gardé, encore tes trois boules au fond. Deux boules en main, et trois points à marquer.",
    hints: ["Il y a un lancer pour changer d’endroit, un autre pour finir.", "Commence par le but. La suite dépendra d’où il s’arrête."],
    why: "Tirer le but, relire la mène, puis compléter : trois lectures en deux boules.",
  },
  // Légende
  {
    name: "Neuf mètres, une boule",
    map: "candou", soil: 9305, d: 9, boules: 1, b: [opp(24, 7), opp(-27, 0)], goal: gain(1), right: roll, chrono: 20, score: [12, 12],
    text: "12 à 12. Une boule adverse de chaque côté du but, à 9 m. Ta dernière boule, pour la partie.",
    hints: ["En sortir une laisse l’autre gagner la partie.", "Entre les deux, il y a deux mains de large."],
    why: "Deux boules qui se valent, un but à 9 m : la partie se gagne à l’appoint.",
  },
  {
    name: "La fosse",
    map: "candou", soil: 3764, d: 8.1, x: -0.4, boules: 1, b: [opp(20, 8), opp(-24, 11)], goal: gain(1), right: half, ground: { lean: [0.1, 0] }, chrono: 20, score: [12, 12],
    text: "12 à 12. Le terrain plonge vers la gauche, deux boules encadrent le but. Une boule.",
    hints: ["Tout ce qui roule longtemps finit à gauche.", "Vise du côté haut, et laisse la pente finir le travail."],
    why: "Dans un fort dévers, on joue le côté haut, avec une roulade courte.",
  },
  {
    name: "Deux pour gagner",
    map: "masters", soil: 6697, d: 6.6, boules: 2, b: [opp(13, 2), opp(-13, -2), own(-35, 34), own(37, 11)], goal: gain(2), right: pair(2, 3), chrono: 20, score: [11, 12],
    text: "11 à 12. Deux boules adverses au plus près, deux des tiennes un peu plus loin, deux boules en main. Il faut deux points.",
    hints: ["Un point ne suffit pas pour gagner.", "Deux boules gênent, et tu en as deux."],
    why: "Deux tirs de suite, sans trembler. Tes boules au sol font les deux points.",
  },
  {
    name: "Tu l’as fait",
    map: "finale", soil: 438, d: 7, boules: 1, b: [opp(-4, -9), opp(6, -9), own(0, 40)], goal: gain(1), right: pair(2, 3), chrono: 20, score: [10, 11],
    text: "10 à 11. Deux boules adverses côte à côte, collées devant le but. La tienne attend à 40 cm derrière.",
    hints: ["Une seule qui part, et l’autre reste au point.", "Côte à côte, elles se touchent presque. Deux d’un coup ?"],
    why: "Un tir bien placé en emporte une et bouscule l’autre. La boule de derrière prend le point.",
  },
  {
    name: "À neuf mètres, au fer",
    map: "finale", soil: 1792, d: 9, boules: 1, b: [opp(15, 7), own(-24, -6), own(28, 24)], goal: gain(2), right: shoot(40, roll), chrono: 20, score: [11, 12],
    text: "11 à 12. Une boule adverse devant deux des tiennes, à 9 m. Une boule, deux points pour la partie.",
    hints: ["Le point seul ne donne que 12 à 12.", "Tes deux boules gagnent la partie, à une condition."],
    why: "De loin aussi, le bon choix reste le bon : sans sa boule, tu as la partie.",
  },
  {
    name: "Le grand mur",
    map: "vague", soil: 7303, d: 6.6, x: -0.8, boules: 1, b: [opp(-19, -46), opp(2, -69), opp(19, -78), opp(-11, -45), opp(27, 7), opp(-24, 4)], goal: gain(1), right: lob, chrono: 20, score: [12, 12],
    text: "12 à 12, au terrain vague. Quatre boules devant, une de chaque côté du but. Une boule.",
    hints: ["Au sol, il n’y a pas de trou.", "Il faut tomber juste après le mur, et presque sans rouler."],
    why: "Par-dessus le mur, entre deux boules : la portée est très difficile, mais c’est elle qui passe le mieux.",
  },
  {
    name: "La pente du silence",
    map: "candou", soil: 3297, d: 9.5, x: 0.4, boules: 1, b: [opp(20, 10), opp(-22, 1)], goal: gain(1), right: half, ground: { lean: [-0.1, 0] }, chrono: 20, score: [12, 12],
    text: "12 à 12. Le but est à 9,50 m, et tout descend vers la droite. Deux boules le gardent.",
    hints: ["Sur une telle distance, la pente a tout le temps d’agir.", "Pars de la gauche, et choisis un lancer qui vole d’abord."],
    why: "Loin et penché : on vole au-dessus de la moitié de la pente, et on roule le reste.",
  },
  {
    name: "Collée, à neuf mètres et demi",
    map: "finale", soil: 8396, d: 9.4, boules: 1, b: [opp(5, -4), own(-18, 13), own(24, 23)], goal: gain(2), right: shoot(40, roll), chrono: 20, score: [11, 12],
    text: "11 à 12. Sa boule est collée au but, à près de 9,50 m. Tes deux boules sont juste derrière. Une boule.",
    hints: ["Il n’y a pas de place entre sa boule et le but.", "Deux points d’un coup : c’est ça, ou la partie est perdue."],
    why: "Le tir le plus long de tous. On le tente parce que rien d’autre ne gagne.",
  },
  {
    name: "Le chas de l’aiguille",
    map: "masters", soil: 7011, d: 9.8, boules: 1, b: [opp(-15, 8), opp(11, 12), opp(-4, 16)], goal: gain(1), right: roll, chrono: 20, score: [12, 12],
    text: "12 à 12, la finale du Masters. Trois boules serrées derrière le but, à presque 10 m. Une boule.",
    hints: ["Trois boules à une main du but : aucune ne se laisse remplacer par un tir.", "Elles sont toutes derrière. Et devant ?"],
    why: "Trois boules derrière, rien devant : le point se prend devant le but, à 10 m, au centimètre.",
  },
  {
    name: "Le miracle",
    map: "port", soil: 7997, d: 7.2, boules: 1, b: [opp(-9, 1), opp(9, 6), opp(25, 17), own(-28, 101), own(-2, 63), own(12, 57), own(21, 68)], goal: gain(3), right: drown, chrono: 20, score: [10, 12],
    text: "10 à 12. Trois boules adverses autour du but, les quatre tiennes trop longues. Une boule, et il te faut trois points.",
    hints: ["Trois points avec une seule boule : elles sont forcément déjà au sol.", "Tu ne peux pas ramener quatre boules vers le but. L’inverse, si."],
    why: "Un seul lancer change trois points perdus en trois points gagnés. 13 à 12, et la place se tait.",
  },
];
// With what was measured (lib/cent-mesures.mjs, written by scripts/defis.mjs). `odds`: out of 100 tries of an average
// player, how many succeed after each first choice. `model`: boules that succeed, one [throw, x, z] each.
export const challenges = Object.fromEntries(LIST.map((c, i) => [i + 1, { ...c, ...measures[i + 1], n: i + 1 }]));
export const open = LIST.length; // how many are ready, from the first one
export const mostStones = Math.max(...LIST.map(({ ground }) => ground?.stones ?? 0)); // to draw
export const challengeOf = (n) => challenges[n] ?? null;
export const tierOf = (n) => Math.floor((n - 1) / 10);
export const isLast = (n) => n % 10 === 0; // of its tier

// Whole millimetres: the last digits of a sine may differ between browsers.
const mm = (v) => Math.round(v * 1000) / 1000;
export function layout({ d, x = 0, b }) {
  const jack = { k: 3, player: me, x, z: mm(Math.sqrt((d + 0.25) ** 2 - x * x)), y: radius(3) };
  return [jack, ...b.map(([player, dx, dz]) => ({ k: kit, player, x: mm(x + dx / 100), z: mm(jack.z + dz / 100), y: radius(kit) }))].map(
    (p, i) => ({ ...p, id: i + 1 }),
  );
}
// `fresh`: passed for the first time, it brings experience. `fails`: tries lost so far, `astray`: those lost on a wrong
// choice. `mirror`: Dédé plays the right boules, to be watched.
export function startCent(name, n, seq = 0, { fresh = false, fails = 0, astray = 0, mirror = false } = {}) {
  const c = challengeOf(n),
    balls = layout(c);
  return {
    id: "cent-" + n + "-" + Math.random().toString(36).slice(2, 10), phase: "play", map: c.map, size: 1, host: me,
    players: [
      { name: mirror ? "Dédé" : name, bot: mirror, kit },
      { name: "Fanny", bot: true, kit },
    ],
    turn: me, startTurn: me, lead: me, call: false, tie: false,
    score: [...(c.score ?? [0, 0])], left: [c.boules, c.theirs ?? 0], history: [], ...(c.chrono && { chrono: c.chrono }), round: 1, origin,
    seq: Math.max(seq, balls.length) + 1,
    balls, holes: [], soil: c.soil, last: null, result: null,
    cent: { no: n, fresh, fails, astray, choices: [], ...(c.ground && { ground: c.ground }), ...(mirror && { mirror, name }) },
  };
}
// The choice behind a throw, whatever the hand did of it: « pointe », « porte », « roule », or « tire » (straight at it) and « raspe » (short of it) with
// the opposing boule aimed at, or « but » for the jack. Nobody means to shoot their own boules: the marker is just beside.
export function choiceOf(balls, aim) {
  if (!isShot(aim.style)) return { 0: "pointe", 1: "porte", 4: "roule" }[aim.style];
  const [target] = balls.filter((p) => p.k === 3 || p.player === them).map((p) => ({ p, d: dist(p, aim) })).sort((a, b) => a.d - b.d);
  if (target?.d <= 0.35) return target.p.k === 3 ? "but" : "tire:" + target.p.id;
  // On bare ground, the boule that lies on the line, from 1 to 4 m further.
  const from = dist(aim),
    [behind] = balls.filter((p) => p.player === them && p.k !== 3).map((p) => ({ p, along: (p.x * aim.x + p.z * aim.z) / from - from, aside: Math.abs(p.x * aim.z - p.z * aim.x) / from }))
      .filter(({ along, aside }) => along > 1 && along < 4 && aside < 0.35).sort((a, b) => a.aside - b.aside);
  return behind ? "raspe:" + behind.p.id : "vide";
}
export const rightOf = (g) => challengeOf(g.cent.no).right(g);
// A first choice that succeeds almost as often as the best one is right too.
const close = 0.85;
function isGood(g, choice) {
  const { odds } = challengeOf(g.cent.no);
  const right = rightOf(g),
    // Shooting short, wherever it does as well as straight at the boule.
    [kind, id] = choice.split(":");
  if (kind === "raspe" && right.includes("tire:" + id) && odds?.[choice] >= close * odds?.["tire:" + id]) return true;
  return right.includes(choice) || (!g.cent.choices.length && odds?.[choice] >= close * bestOdds(g.cent.no));
}
export const bestOdds = (n) => Math.max(...Object.values(challengeOf(n).odds ?? { none: 101 }));
const placed = (g, cm) => ours(g).filter((p) => p.d <= cm / 100).length;
// Where the challenge stands: null while it is open.
export function outcomeOf(g) {
  const { goal } = challengeOf(g.cent.no),
    over = g.phase !== "play";
  if (g.cent.late) return false;
  if (goal.kind === "near") {
    const done = placed(g, goal.cm);
    return done >= goal.n ? true : over || done + g.left[me] < goal.n ? false : null;
  }
  if (!over) return null;
  const n = (t) => (g.result.team === t ? g.result.n : 0);
  return goal.kind === "gain" ? n(me) >= goal.n : n(them) <= goal.n;
}
export function performCent(g, { action, aim: raw, shoot, mirror = false }, random) {
  if (action === "again" && g.phase !== "play") {
    const { players, cent, seq } = g,
      next = startCent(cent.name ?? players[0].name, cent.no, seq, { ...cent, ...triesOf(g), fresh: cent.fresh && (cent.mirror || !outcomeOf(g)), mirror });
    // The boules and the level of the player stay. Dédé borrows them.
    next.players[0] = { ...players[0], name: next.players[0].name, bot: mirror };
    Object.assign(g, { rond: g.rond, but: g.but, gone: [] }, next);
    return;
  }
  if (g.phase !== "play") throw new Error("Le défi est terminé.");
  if (action === "call") {
    if (shoot && !rivals(g).length) throw new Error("Il n’y a pas de boule à tirer.");
    g.call = shoot === true;
    return;
  }
  // With a chrono, the computer throws for whoever is late, as in a game, and the try ends there: lost.
  if (action === "late") {
    g.cent = { ...g.cent, late: true, choices: [...g.cent.choices, { choice: "tard", good: false }] };
    throwBall(g, automatic(g, random, { average: true }), random, { auto: true });
    g.last.standIn = "time";
    g.result ??= { ...points(g), reason: "Temps écoulé" };
    g.phase = "end";
    return;
  }
  if (action !== "throw") throw new Error("Ce n’est pas le moment.");
  if (g.turn === me) {
    const aim = legalAim(g, raw),
      choice = choiceOf(g.balls, { ...aim, style: raw.style });
    if (isShot(raw.style) && !rivals(g).length) throw new Error("Il n’y a pas de boule à tirer.");
    const good = isGood(g, choice),
      // The right throw, on another boule than the right one.
      astray = !good && isShot(raw.style) && rightOf(g).some((c) => c.split(":")[0] === choice.split(":")[0]);
    g.cent = { ...g.cent, choices: [...g.cent.choices, { choice, good, ...(astray && { astray }) }] };
  }
  throwBall(g, raw, random);
  // The thirteenth point ends the challenge, not a game.
  if (g.phase === "won") g.phase = "end";
  if (g.phase === "play" && outcomeOf(g) !== null) {
    g.result = { ...points(g), reason: "Objectif" };
    g.phase = "end";
  }
}
// Every boule was the right choice, whatever became of it.
export const wise = ({ cent }) => cent.choices.length > 0 && cent.choices.every((c) => c.good);
// Tries lost so far, this one included. Watching Dédé is not a try.
export function triesOf(g) {
  const { fails, astray, mirror } = g.cent,
    lost = !mirror && g.phase !== "play" && !outcomeOf(g);
  return { fails: fails + lost, astray: astray + (lost && !wise(g)) };
}
// The boules of the model, both gauges in the middle. Those of the other side come with their own gauges.
export const modelAim = ([style, x, z, line = 0, error = sweetSpot(kit, style, Math.hypot(x, z))]) => ({ style, x, z, line, error });
const thrown = (g) => {
  const { boules, theirs = 0 } = challengeOf(g.cent.no);
  return boules + theirs - g.left[me] - g.left[them];
};
export const botAim = (g) => (g.cent.mirror ? modelAim(challengeOf(g.cent.no).model[thrown(g)]) : automatic(g));
// The right throw can be watched once the challenge is passed, or after that many tries.
export const patience = 3;
// The clue to give after a lost try, one more each time the choice was wrong. None when the choice was right.
export function hintOf(g) {
  const { hints } = challengeOf(g.cent.no);
  return wise(g) ? null : hints[Math.min(triesOf(g).astray, hints.length) - 1];
}

// Progress: how many challenges are passed, one by one, and the ones where every choice was right (`stars`), as 25
// hexadecimal digits: the first bit is number 1.
export const passedOf = (n) => (Number.isInteger(n) && n > 0 ? Math.min(n, total) : 0);
export const nextOf = (passed) => Math.min(passed + 1, total);
// Until 27 December 2026 they were played from number 100 down to number 1. What a device kept by number then, a try
// left open (`cent.n`, now `cent.no`) and the tries lost, is read with the numbers of today.
export const renumber = (n) => total + 1 - n;
export function reopen(game) {
  if (!game?.cent?.n) return game;
  const { n, ...cent } = game.cent;
  return { ...game, cent: { ...cent, no: renumber(n) } };
}
export const lossesOf = (kept, before) => kept ?? Object.fromEntries(Object.entries(before ?? {}).map(([n, tries]) => [renumber(n), tries]));
const digits = total / 4;
export const starsOf = (value) => (typeof value === "string" && new RegExp(`^[0-9a-f]{${digits}}$`).test(value) ? value : "0".repeat(digits));
export const joinStars = (a, b) => [...starsOf(a)].map((d, i) => (parseInt(d, 16) | parseInt(starsOf(b)[i], 16)).toString(16)).join("");
export const hasStar = (stars, n) => Boolean(parseInt(starsOf(stars)[Math.floor((n - 1) / 4)], 16) & (8 >> ((n - 1) % 4)));
export const withStar = (stars, n) => {
  const i = n - 1;
  return joinStars(stars, [..."0".repeat(digits)].map((d, k) => (k === Math.floor(i / 4) ? (8 >> (i % 4)).toString(16) : d)).join(""));
};
export const countStars = (stars) => [...starsOf(stars)].reduce((n, d) => n + ((parseInt(d, 16).toString(2).match(/1/g) ?? []).length), 0);
