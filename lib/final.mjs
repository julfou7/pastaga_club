// The last screen of a game, seen by the player who holds the device: what it says. Display: app/Final.jsx.
// Documented in docs/GAMEPLAY.md. Read, never spoken: these lines have no recording. They fit one player or a
// team, on any terrain, and say nothing of the gender of anyone.
import { isDuel, sideName } from "./game.mjs";
import { moodOf, pick } from "./recap.mjs";
import { isCup, isFinal, isThrough } from "./tournoi.mjs";

export const quips = {
  won: {
    fanny: ["Zéro en face. Même pas un point pour la politesse.", "Fanny attend quelqu’un. Et c’est pas ici."],
    remontee: ["Quelle remontée ! En face, ça commandait déjà à boire.", "Le champagne était au frais. Mais pour l’autre camp."],
    serre: ["Un petit point. Au comptoir, dis que c’était facile.", "À un point près, on pleurait. Là, on trinque."],
    large: ["C’est plus une partie, c’est une visite guidée.", "En face, heureusement que le pastis était bon."],
    partie: ["Tournée générale ! C’est les perdants qui paient.", "La Bonne Mère a tout vu. Elle valide.", "Le pastis a meilleur goût, d’un coup."],
  },
  lost: {
    fanny: ["Zéro. Au moins, le score est facile à retenir.", "Zéro point. Même mon chat, il en aurait mis un."],
    remontee: ["Le champagne était au frais. Il va y rester.", "C’était gagné. Et puis il a fallu jouer la fin."],
    ordis: ["Perdre contre une machine… Même le grille-pain, il rigole.", "Les ordis ont gagné. Et eux, ils boivent même pas."],
    serre: ["Un point. Un tout petit point. N’en parlons plus.", "À un point près, c’était l’inverse. C’est ça qui fait mal."],
    large: ["Heureusement que le pastis était bon.", "On dira qu’on s’échauffait."],
    partie: ["C’est la faute du terrain. C’est toujours la faute du terrain.", "On dira que les boules étaient neuves.", "Qui perd paie sa tournée. C’est écrit nulle part, mais quand même."],
  },
};
// In a tournament (lib/tournoi.mjs): after each round won, and once it is over.
const cup = {
  through: [
    { title: "En quart !", quips: ["Un tour de passé. Le pastis attendra.", "Seize équipes au départ, et vous êtes encore là."] },
    { title: "En demie !", quips: ["Ça commence à vous connaître, au bar du tournoi.", "En face, ils plient déjà les chaises."] },
    { title: "En finale !", quips: ["Le Pastaga Masters. Repasse ton polo.", "La Bonne Mère a réservé sa place."] },
  ],
  title: { title: "Champions !", quips: ["Quatre tours, zéro défaite. Le village en parlera jusqu’à l’hiver.", "La coupe est pour vous. L’addition aussi."] },
  final: { title: "Finalistes !", quips: ["Une finale au Masters, ça se raconte. Pas trop fort, mais ça se raconte.", "À une partie du titre. Une seule."] },
  out: { title: "Éliminés…", quips: ["Le tournoi continue sans vous. La buvette aussi.", "Vous connaissez le chemin, maintenant. On recommence ?"] },
};
const plain = ["La Bonne Mère en a vu des parties, mais celle-là !"];

// `mine`: the team of this player, or -1 when nobody in particular looks at the screen.
export function finalOf(g, mine) {
  const mood = mine < 0 ? "seen" : mine === g.lead ? "won" : "lost";
  if (isCup(g)) {
    const { title, quips } = isThrough(g) ? cup.through[g.cup.round] : g.cup.over === "title" ? cup.title : isFinal(g.cup) ? cup.final : cup.out;
    return { mood, title, quip: pick(quips, String(g.id ?? "")) };
  }
  return {
    mood,
    title: { won: "Gagné !", lost: "Perdu…", seen: `${sideName(g, g.lead)} ${isDuel(g) ? "gagne" : "gagnent"} !` }[mood],
    quip: pick(quips[mood]?.[moodOf(g)] ?? quips[mood]?.partie ?? plain, String(g.id ?? "")),
  };
}
