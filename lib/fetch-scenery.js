// Fetches the scenery of a map ahead of the game, with the code that draws it. The promise ends when its files are there.
const sceneries = {
  port: () => import("./port.js").then(({ preload }) => preload(false)),
  nuit: () => import("./port.js").then(({ preload }) => preload(true)),
  candou: () => import("./candou.js").then(({ preload }) => preload()),
  vague: () => import("./vague.js").then(({ preload }) => preload()),
  finale: () => import("./ciotat.js").then(({ preload }) => preload()),
  masters: () => import("./masters.js").then(({ preload }) => preload()),
};
// Nothing to fetch for « Au hasard »: the map is not known yet.
export const fetchScenery = (map) => Promise.all([import("./court.js"), sceneries[map]?.()]).catch(() => {});
