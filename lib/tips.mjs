import { dist } from "./physics.mjs";
import { missesOf, placing, throwing } from "./jack.mjs";
import { teams, points, foe, goalOf, jack, remaining } from "./game.mjs";

// Beginner tips. They explain the rules and what is on screen, never what to play for the
// current ball. No distance or difficulty setting may appear here. See docs/GAMEPLAY.md.
const to = (t) => teams[t].replace("Les", "aux");
const nudged = 0.05; // metres the jack must move before it is worth explaining

// In order of priority: the first one that applies and has not been seen is shown.
// `when` gets the game, its points, the team to play and whether the reader is the one playing.
const tips = [
  {
    id: "rate",
    when: ({ g }) => throwing(g) && missesOf(g) > 0,
    text: ({ t }) => [
      "Le cochonnet change de main",
      `Chaque équipe n’a qu’un essai. C’est ${to(t)} de le lancer, mais ${teams[1 - t]} joueront quand même la première boule.`,
    ],
  },
  {
    id: "pose",
    when: ({ g }) => placing(g),
    text: ({ t }) => [
      "Les deux équipes ont raté",
      `C’est ${to(t)} de poser le cochonnet à la main, entre 6 et 10 m.`,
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
        ? `${teams[t]} ont marqué, donc lancent le cochonnet.`
        : `Personne n’a marqué : c’est encore ${to(t)} de lancer le cochonnet.`) +
        ` Une manche s’appelle une mène, et il en faut plusieurs pour arriver à ${goalOf(g.goal)} points.`,
    ],
  },
  {
    id: "premiere",
    when: ({ g }) => g.phase === "play" && !g.last?.before.length,
    text: () => [
      "Première boule : on pointe",
      "Pointer, c’est envoyer sa boule le plus près possible du cochonnet. Touche le terrain pour choisir où elle tombe. Ensuite elle roule, parfois sur plusieurs mètres.",
    ],
  },
  {
    id: "egalite",
    when: ({ g }) => g.tie,
    text: ({ t }) => [
      "Personne n’a le point",
      `Aucune équipe n’a de boule mieux placée que l’autre. C’est ${to(t)} de jouer.`,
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
    text: ({ t }) => [
      `Pourquoi c’est encore ${to(t)} ?`,
      `${teams[1 - t]} n’ont plus de boules. ${teams[t]} finissent les leurs pour essayer de marquer plus de points.`,
    ],
  },
  {
    id: "point",
    when: ({ p, t }) => p.team === 1 - t,
    text: ({ p, t }) => [
      `${teams[p.team]} ont le point`,
      `Leur boule est la plus près du cochonnet. C’est donc ${to(t)} de jouer, jusqu’à faire mieux.`,
    ],
  },
  {
    id: "rejoue",
    when: ({ g, p, t }) => p.team === 1 - t && g.last.actor % 2 === t,
    text: ({ p, t }) => [
      `Pourquoi c’est encore ${to(t)} ?`,
      `${teams[p.team]} ont toujours la boule la plus près. L’équipe qui n’a pas le point rejoue tant qu’il lui reste des boules.`,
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
    text: ({ p }) => [
      "Plusieurs boules peuvent compter",
      `${teams[p.team]} ont ${p.n} boules plus près que la meilleure d’en face. Si la mène s’arrêtait là, ça ferait ${p.n} points.`,
    ],
  },
  {
    id: "gestes",
    when: ({ g, playing }) => playing && g.phase === "play",
    text: () => [
      "Deux façons de pointer",
      "« Pointer » tombe tôt et roule : le geste pardonne, le terrain un peu moins. « Portée » passe par-dessus les boules de devant et roule peu, mais son geste est plus dur.",
    ],
  },
  {
    id: "tirs",
    when: ({ g, t, playing }) => playing && !!foe(g, t),
    text: () => [
      "Deux façons de tirer",
      "« Au fer » vole jusqu’à la boule visée. « Raspaille » roule au ras du sol : l’aiguille est plus lente, mais le gravier et les cailloux la dévient, et elle peut emporter tes boules.",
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
      ? `${why}${teams[team]} étaient la seule équipe à avoir encore des boules : chacune vaut 1 point.`
      : `${why}Personne ne marque, car aucune équipe n’était la seule à avoir encore des boules.`;
  }
  if (team < 0)
    return "Aucune équipe n’a de boule mieux placée que l’autre : personne ne marque.";
  if (!foe(g, team))
    return `${teams[1 - team]} n’ont plus de boule sur le terrain : chaque boule en jeu des ${teams[team].slice(4)} vaut 1 point.`;
  return n > 1
    ? `${n} boules des ${teams[team].slice(4)} sont plus près du cochonnet que la meilleure d’en face : ${n} points.`
    : `Une seule boule des ${teams[team].slice(4)} est plus près du cochonnet que la meilleure d’en face : 1 point.`;
}
