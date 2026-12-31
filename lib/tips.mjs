import { dist } from "./physics.mjs";
import { tracing } from "./circle.mjs";
import { missesOf, placing, throwing } from "./jack.mjs";
import { isDuel, sideName, points, foe, goalOf, jack, remaining } from "./game.mjs";

// Beginner tips. They explain the rules and what is on screen, never what to play for the
// current ball. No distance or difficulty setting may appear here. See docs/GAMEPLAY.md.
// One against one, a first name takes the singular.
const to = (g, t) => (isDuel(g) ? "à " + sideName(g, t) : sideName(g, t).replace("Les", "aux")),
  of = (g, t) => (isDuel(g) ? "de " + sideName(g, t) : "des " + sideName(g, t).slice(4)),
  say = (g, t, many, one) => `${sideName(g, t)} ${isDuel(g) ? one : many}`,
  side = (g) => (isDuel(g) ? "joueur" : "équipe");
const nudged = 0.05; // metres the jack must move before it is worth explaining

// In order of priority: the first one that applies and has not been seen is shown.
// `when` gets the game, its points, the team to play and whether the reader is the one playing.
const tips = [
  {
    id: "rond",
    when: ({ g }) => tracing(g),
    text: ({ g, t }) => [
      "D’où va-t-on jouer ?",
      `${say(g, t, "ont gagné", "a gagné")} le tirage au sort : c’est ${to(g, t)} de poser le rond, puis de lancer le cochonnet. Tout le monde jouera de là, les deux pieds dedans.`,
    ],
  },
  {
    id: "rate",
    when: ({ g }) => throwing(g) && missesOf(g) > 0,
    text: ({ g, t }) => [
      "Le cochonnet change de main",
      `Chaque ${side(g)} n’a qu’un essai. C’est ${to(g, t)} de le lancer, mais ${say(g, 1 - t, "joueront", "jouera")} quand même la première boule.`,
    ],
  },
  {
    id: "pose",
    when: ({ g }) => placing(g),
    text: ({ g, t }) => [
      isDuel(g) ? "Raté des deux côtés" : "Les deux équipes ont raté",
      `C’est ${to(g, t)} de poser le cochonnet à la main, entre 6 et 10 m.`,
    ],
  },
  {
    id: "but",
    when: ({ g }) => g.phase === "jack" && g.round === 1,
    text: () => [
      "Le cochonnet, c’est le but",
      "La petite boule sert de cible. À la fin, l’équipe qui a la boule la plus près du cochonnet marque.",
    ],
  },
  {
    id: "mene",
    when: ({ g }) => g.phase === "jack" && g.round > 1 && !missesOf(g),
    text: ({ g, t }) => [
      "On repart dans l’autre sens",
      (g.history.at(-1)?.n > 0
        ? `${say(g, t, "ont marqué, donc lancent", "a marqué, donc lance")} le cochonnet.`
        : `Personne n’a marqué : c’est encore ${to(g, t)} de lancer le cochonnet.`) +
        " Le rond se pose là où était le cochonnet" +
        ({
          recul: ", reculé pour garder la place d’un lancer de 10 m.",
          bord: ", un peu écarté du bord du terrain.",
        }[g.moved] ?? "."),
    ],
  },
  {
    id: "manche",
    when: ({ g }) => g.phase === "jack" && g.round > 2 && !missesOf(g),
    text: ({ g }) => [
      "Une manche s’appelle une mène",
      `Il en faut plusieurs pour arriver à ${goalOf(g.goal)} points. ${isDuel(g) ? "Celui" : "L’équipe"} qui marque ouvre la suivante.`,
    ],
  },
  {
    id: "premiere",
    when: ({ g }) => g.phase === "play" && !g.last?.before.length,
    text: () => [
      "Première boule : on pointe",
      "Pointer, c’est envoyer sa boule le plus près possible du cochonnet. Glisse sur le terrain pour choisir où elle tombe. Ensuite elle roule, parfois sur plusieurs mètres.",
    ],
  },
  {
    id: "egalite",
    when: ({ g }) => g.tie,
    text: ({ g, t }) => [
      "Personne n’a le point",
      `${isDuel(g) ? "Aucun joueur" : "Aucune équipe"} n’a de boule mieux placée que l’autre. C’est ${to(g, t)} de jouer.`,
    ],
  },
  {
    id: "bouge",
    when: ({ g }) => {
      const old = g.last.before.find((b) => b.k === 3);
      return old && dist(old, jack(g)) > nudged;
    },
    text: () => [
      "Le cochonnet a bougé",
      "C’est permis. Il reste là où il s’est arrêté, et tout se mesure depuis sa nouvelle place.",
    ],
  },
  {
    id: "sec",
    when: ({ g, p, t }) => p.team === t && !remaining(g, 1 - t),
    text: ({ g, t }) => [
      `Pourquoi c’est encore ${to(g, t)} ?`,
      `${say(g, 1 - t, "n’ont", "n’a")} plus de boules. ${say(g, t, "finissent les leurs", "finit les siennes")} pour essayer de marquer plus de points.`,
    ],
  },
  {
    id: "point",
    when: ({ p, t }) => p.team === 1 - t,
    text: ({ g, p, t }) => [
      say(g, p.team, "ont le point", "a le point"),
      `${isDuel(g) ? "Sa" : "Leur"} boule est la plus près du cochonnet. C’est donc ${to(g, t)} de jouer, jusqu’à faire mieux.`,
    ],
  },
  {
    id: "rejoue",
    when: ({ g, p, t }) => p.team === 1 - t && g.last.actor % 2 === t,
    text: ({ g, p, t }) => [
      `Pourquoi c’est encore ${to(g, t)} ?`,
      `${say(g, p.team, "ont", "a")} toujours la boule la plus près. ${isDuel(g) ? "La personne" : "L’équipe"} qui n’a pas le point rejoue tant qu’il lui reste des boules.`,
    ],
  },
  {
    id: "choix",
    when: ({ g, t, playing }) => playing && !!foe(g, t),
    text: () => [
      "Pointer ou tirer ?",
      "Pointer, c’est placer sa boule plus près. Tirer, c’est chasser une boule adverse. Plus la boule adverse est collée au cochonnet, plus il est dur de faire mieux en pointant.",
    ],
  },
  {
    id: "compte",
    when: ({ p }) => p.n > 1,
    text: ({ g, p }) => [
      "Plusieurs boules peuvent compter",
      `${say(g, p.team, "ont", "a")} ${p.n} boules plus près que la meilleure d’en face. Si la mène s’arrêtait là, ça ferait ${p.n} points.`,
    ],
  },
  {
    id: "gestes",
    when: ({ g, playing }) => playing && g.phase === "play",
    text: () => [
      "Trois façons de pointer",
      "« Pointer » tombe tôt et roule : le geste pardonne, le terrain un peu moins. « Portée » passe par-dessus les boules et les cailloux. Longueur dans le vert, elle s’arrête sur place. Trop longue, elle file. « Rouler » a la jauge la plus facile, mais elle roule longtemps : c’est le terrain qui décide de la fin.",
    ],
  },
  {
    id: "tirs",
    when: ({ g, t, playing }) => playing && !!foe(g, t),
    text: () => [
      "Tirer plein fer ou tirer court",
      "Pose le cercle sur la boule : elle vole jusqu’à elle. Pose-le 2 ou 3 m avant : le vert est plus large, surtout de loin, mais la boule finit au rebond et en roulant. Le gravier la dévie, et elle peut emporter tes boules.",
    ],
  },
];

// Tip for the turn that starts, or null. `seen` holds the ids already shown in this game.
export function tipFor(g, { playing = false, seen = new Set() } = {}) {
  if (g.phase !== "jack" && g.phase !== "play") return null;
  const now = { g, playing, p: points(g), t: g.turn % 2 };
  const tip = tips.find((x) => !seen.has(x.id) && x.when(now));
  if (!tip) return null;
  const [title, text] = tip.text(now);
  return { id: tip.id, title, text };
}

// Explains the points of the mène that just ended.
export function resultTip(g) {
  const { team, n, reason } = g.result;
  if (reason === "But nul") {
    const why = "Le cochonnet est sorti ou trop près du rond : la mène s’arrête. ";
    return n > 0
      ? `${why}${say(g, team, "étaient la seule équipe à avoir encore des boules", "avait encore des boules et l’autre n’en avait plus")} : chacune vaut 1 point.`
      : `${why}Personne ne marque, car ${isDuel(g) ? "il aurait fallu avoir encore des boules et que l’autre n’en ait plus" : "aucune équipe n’était la seule à avoir encore des boules"}.`;
  }
  if (team < 0)
    return `${isDuel(g) ? "Aucun joueur" : "Aucune équipe"} n’a de boule mieux placée que l’autre : personne ne marque.`;
  if (!foe(g, team))
    return `${say(g, 1 - team, "n’ont", "n’a")} plus de boule sur le terrain : chaque boule en jeu ${of(g, team)} vaut 1 point.`;
  return n > 1
    ? `${n} boules ${of(g, team)} sont plus près du cochonnet que la meilleure d’en face : ${n} points.`
    : `Une seule boule ${of(g, team)} est plus près du cochonnet que la meilleure d’en face : 1 point.`;
}
