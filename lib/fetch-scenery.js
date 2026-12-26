// Fetches the scenery of a map ahead of the game, with the code that draws it. The promise ends when its files are there.
const sceneries = {
  port: () => import("./port.js").then(({ preload }) => preload(false)),
  nuit: () => import("./port.js").then(({ preload }) => preload(true)),
  candou: () => import("./candou.js").then(({ preload }) => preload()),
  vague: () => import("./vague.js").then(({ preload }) => preload()),
  finale: () => import("./ciotat.js").then(({ preload }) => preload()),
  masters: () => import("./masters.js").then(({ preload }) => preload()),
};
// The player in the ring (lib/lanceur.js) comes after the scenery, and nothing waits for him: the game does without him
// until he is there. Neither a child nor someone who wants less motion ever sees him.
const fetchPlayer = () => import("./lanceur.js").then(({ preload }) => preload());
// Nothing to fetch for « Au hasard »: the map is not known yet. `child`: for a game of the child mode.
export function fetchScenery(map, child = false) {
  const scenery = Promise.all([import("./court.js"), sceneries[map]?.()]).catch(() => {});
  if (sceneries[map] && !child && !matchMedia("(prefers-reduced-motion: reduce)").matches) scenery.then(fetchPlayer).catch(() => {});
  return scenery;
}
