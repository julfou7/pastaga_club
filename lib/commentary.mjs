import { calls } from "./calls.mjs";
import { gap } from "./physics.mjs";
import { goalOf, jack, points, ranking } from "./game.mjs";

// What the commentator says, by moment. The recording of the n-th line of a moment is
// public/sons/voix/<moment>-<n>.mp3: a new or changed line needs its recording.
// A line only comments on what has just happened. It never says what to play next.
export const lines = {
  debut: [
    "Mesdames, messieurs, bonjour ! Le pastis est frais, les boules sont chaudes, c'est parti !",
    "Bienvenue au bord du terrain ! Belle partie en vue, et y a déjà du monde à la buvette.",
    "Allez, on y est ! Deux belles équipes, un bouchon, et la mauvaise foi qui va avec.",
  ],
  carreau: [
    "Oh purée ! Carreau ! Mais quel carreau !",
    "Carreau ! Magnifique ! Oh là là, la perfection !",
    "Oh le carreau ! Il lui a pris la place, et il a gardé les clés !",
    "Carreau ! Boudiou, celui-là, on en parlera encore à Noël !",
  ],
  carambolage: [
    "Oh là là, le carambolage ! C'est la rocade un quinze août !",
    "Il en sort plusieurs d'un coup ! Il a fait le ménage, et sans l'aspirateur !",
  ],
  palet: [
    "C'est frappé, et elle reste là ! Superbe palet !",
    "Oh le beau palet ! C'est propre, ça, c'est très propre.",
    "Palet ! Il tire, et il reste pour l'apéro.",
  ],
  contre: [
    "Oh, le contre ! Ça tape de partout, on se croirait au flipper !",
    "Contre ! Alors ça, ni lui ni moi, on l'avait vu venir.",
  ],
  casquette: [
    "Casquette ! Il l'a touchée, elle a même pas dit bonjour.",
    "Oh, la casquette ! Il lui a juste remis les cheveux en place.",
  ],
  trou: [
    "Oh, le trou ! Il a tiré les moustiques, peuchère.",
    "Dans le vide ! Il a rien touché du tout. C'est à cause du mistral, hein !",
    "Aïe aïe aïe, à côté ! Une boule de manquée.",
  ],
  chien: [
    "Oh non ! C'est la sienne ! Il a tué le chien !",
    "Aïe ! Il a sorti son collègue. Ça va être long, le retour en voiture.",
  ],
  biberon: [
    "Oh, le biberon ! Collée au bouchon ! Superbe !",
    "Biberon ! Elle lui fait un bisou, au bouchon !",
    "Collée ! Entre les deux, tu passes pas une feuille de cigarette.",
  ],
  bec: [
    "Oh, le bec ! Elle touche, et elle prend le point ! Bien joué !",
    "Un petit bec, et hop, à la maison ! Il dira que c'est voulu.",
  ],
  nari: [
    "Oh, le nari ! Celle-là, elle est partie voir la mer.",
    "Ouh là, c'est loin, ça. Il lui faut un taxi, pour la récupérer.",
    "Ah, dommage. Enfin, dommage… c'est surtout très mal joué.",
  ],
  dehors: [
    "Boule nulle ! Elle est sortie prendre l'air.",
    "Elle est dehors ! Allez, celle-là, on la garde pour demain.",
  ],
  // Ordinary throws. Said now and then only.
  point: [
    "Super, bien joué ! Il reprend le point.",
    "Superbe, encore ! C'est du beau jeu, ça.",
    "Ah, celle-là, elle est bien jouée. Bravo !",
    "Et voilà le point ! Tranquille, comme à la maison.",
  ],
  frappe: [
    "C'est frappé !",
    "Belle frappe ! Elle est partie au vestiaire.",
    "Bien tiré ! Celle-là, elle gênera plus personne.",
  ],
  manque: [
    "Ah, dommage. Il manquait pas grand-chose.",
    "Un petit poil à côté. Un tout petit poil.",
    "Elle a pas l'air mal, mais le point, il l'a pas.",
  ],
  serre: [
    "Oh là là, ça se joue à un cheveu !",
    "Sortez le mètre ! À l'œil, moi, je me mouille pas.",
  ],
  // End of a mène.
  petite: [
    "Et un point ! Un petit point, mais un point quand même.",
    "Un point, pas plus. Allez, c'est toujours ça de gagné.",
  ],
  mene: [
    "Belle mène ! Ça fait avancer le compteur, ça.",
    "Allez, ça marque ! Et y en a qui font la tête.",
  ],
  grosse: [
    "Oh, la grosse mène ! Ils ont dévalisé la boutique !",
    "Boudiou, ça fait mal ! Une mène comme ça, ça coupe l'appétit.",
  ],
  nulle: [
    "Mène nulle ! Tout ça pour ça. On remet les boules en place.",
    "Personne marque ! Même l'arbitre, il a haussé les épaules.",
  ],
  victoire: [
    "Treize ! C'est fini ! Quelle partie, mes amis, quelle partie !",
    "Et c'est gagné ! Bravo aux vainqueurs ! Les perdants, eux, ils paient la tournée.",
    "C'est terminé ! Bravo à tous, et rendez-vous à la buvette !",
  ],
  fanny: [
    "Treize à zéro ! Fanny ! Oh, peuchère, il va falloir l'embrasser !",
    "Fanny ! Treize à zéro ! Allez, on se met à genoux, et on fait pas d'histoires !",
  ],
};

// Lines that are only true in some games: the others leave them out.
const only = [
  [/treize/i, (g) => goalOf(g.goal) === 13],
  [/collègue/i, (g) => g.size > 1],
];
const fits = (line, g) => only.every(([word, when]) => !word.test(line) || when(g));

// Thresholds of the commentary, in metres, points and odds. Documented in docs/GAMEPLAY.md.
const close = 0.02, // two teams this close: a hair's breadth
  near = 0.6, // a boule without the point, but not far from it
  driven = 0.2,
  big = 4, // points of a big mène
  chatty = 0.45; // share of the ordinary throws that get a line

// Moments of the state `g` that deserve a line, once the boules have stopped. None is common.
export function momentsOf(g, random = Math.random) {
  const { last, result } = g,
    told = [];
  if (g.tir) return shot(g, random);
  if (last && last.k !== 3) {
    const what = calls[last.call] ? last.call : ordinary(g);
    if (what && (calls[last.call] || (!result && random() < chatty))) told.push(what);
  }
  if (result) told.push(outcome(g));
  return told;
}
// Precision shooting: twenty shots in a row, so the misses are not all commented on.
function shot({ last, result }, random) {
  const what = last.call ?? (result.points >= 3 ? "frappe" : null),
    always = what && what !== "trou" && what !== "frappe";
  return what && (always || random() < chatty) ? [what] : [];
}
function outcome({ phase, score, result, goal }) {
  // Every recording of the fanny says "treize à zéro".
  if (phase === "won")
    return score.includes(0) && goalOf(goal) === 13 ? "fanny" : "victoire";
  if (result.n < 1 || result.team < 0) return "nulle";
  return result.n === 1 ? "petite" : result.n < big ? "mene" : "grosse";
}
function ordinary(g) {
  const { last } = g,
    j = jack(g),
    order = ranking(g);
  if (last.aim.style === 2) {
    const rival = (p) => p.k !== 3 && p.player % 2 !== last.actor % 2;
    return last.before.some((p) => {
      const now = rival(p) && g.balls.find((q) => q.id === p.id);
      return rival(p) && (!now || Math.hypot(now.x - p.x, now.z - p.z) > driven);
    })
      ? "frappe"
      : null;
  }
  const mine = order.find((p) => p.id === last.id),
    best = order[0];
  if (!j || !mine) return null;
  const rival = order.find((p) => p.player % 2 !== best.player % 2);
  if (rival && gap(rival, j) - gap(best, j) < close) return "serre";
  if (points(g).team === last.actor % 2) return best === mine ? "point" : null;
  return gap(mine, j) < near ? "manque" : null;
}

// Draws the lines of each moment without repeating one before the others have been said.
// `g` is the game to comment on: only its format matters.
export function createCommentator(g = { size: 2 }, random = Math.random) {
  const decks = {},
    said = {};
  return (moment) => {
    if (!decks[moment]?.length) {
      decks[moment] = lines[moment]
        .map((line, i) => ({ line, n: i + 1, order: random() }))
        .filter(({ line }) => fits(line, g))
        .sort((a, b) => a.order - b.order)
        .map(({ n }) => n);
      // A new deck does not start with the line that closed the last one.
      if (decks[moment].length > 1 && decks[moment][0] === said[moment])
        decks[moment].push(decks[moment].shift());
    }
    said[moment] = decks[moment].shift();
    return `${moment}-${said[moment]}`;
  };
}
