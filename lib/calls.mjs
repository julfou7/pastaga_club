import { dist, gap, isShot } from "./physics.mjs";

// Distances in metres that decide which name a throw gets. Documented in docs/GAMEPLAY.md.
export const limits = {
  driven: 0.2, // the target counts as driven away
  carreau: 0.1, // the thrown boule stops where the target was
  palet: 0.5, // the thrown boule stays close to where the target was
  casquette: 0.05, // the target was touched but did not leave its place
  aimed: 0.3, // a shot that misses everything was aimed at a boule
  biberon: 0.005, // the boule rests against the jack
  nari: 1.5, // the boule stops very far from the jack
};
export const calls = {
  chien: ["On a tué le chien !", "C’est une boule de son équipe qui part."],
  carreau: ["Carreau !", "La boule prend la place de l’autre."],
  carambolage: ["Carambolage !", "Plusieurs boules adverses chassées d’un coup."],
  palet: ["Palet !", "Boule chassée, et la sienne reste tout près."],
  contre: ["Contre !", "La boule chassée tape autre chose au passage."],
  casquette: ["Casquette !", "Touchée, mais elle n’a pas bougé."],
  trou: ["Trou !", "Rien touché. C’est la faute au gratton."],
  biberon: ["Biberon !", "Collée au bouchon."],
  bec: ["Bec !", "Elle touche une boule et prend le point."],
  nari: ["Oh, le nari !", "La boule est à plus d’un mètre cinquante du bouchon."],
  dehors: ["Boule nulle !", "Son point d’appui est sorti du terrain."],
};

// How the crowd takes a throw: "ole", "aie", or "clap" for a boule that takes the point.
const moods = {
  carreau: "ole", carambolage: "ole", palet: "ole", contre: "ole", biberon: "ole", bec: "ole",
  chien: "aie", casquette: "aie", trou: "aie", nari: "aie", dehors: "aie",
};
export const moodFor = (call, tookPoint) => moods[call] ?? (tookPoint ? "clap" : null);

// Key of the notable throw in `calls`, or null for an ordinary one.
export function callFor({ before, actor, id, aim }, { end, contacts }) {
  const at = (list, i) => list.find((p) => p.id === i);
  const thrown = at(end, id),
    boules = before.filter((p) => p.k !== 3);
  const moved = (p) => (at(end, p.id) ? dist(p, at(end, p.id)) : Infinity);
  const driven = (p) => moved(p) > limits.driven;
  // Boules the thrown one touched itself, in order.
  const touched = contacts
    .filter((c) => c.includes(id))
    .map(([a, b]) => at(boules, a === id ? b : a))
    .filter(Boolean);
  if (isShot(aim.style)) return shotCall();
  return pointCall();

  function shotCall() {
    const adverse = (p) => p.player % 2 !== actor % 2;
    if (!touched.length) {
      const jackHit = contacts.some((c) => c.includes(id));
      return !jackHit && boules.some((p) => dist(p, aim) < limits.aimed) ? "trou" : null;
    }
    const chased = boules.filter((p) => adverse(p) && driven(p));
    if (!chased.length && touched.some((p) => !adverse(p) && driven(p))) return "chien";
    const target = touched.find(adverse);
    if (!target) return null;
    if (moved(target) < limits.casquette) return chased.length ? null : "casquette";
    if (!driven(target)) return null;
    const stay = thrown ? dist(thrown, target) : Infinity;
    if (stay <= limits.carreau) return "carreau";
    if (chased.length > 1) return "carambolage";
    if (stay <= limits.palet) return "palet";
    return contacts.some((c) => c.includes(target.id) && !c.includes(id)) ? "contre" : null;
  }

  function pointCall() {
    if (!thrown) return "dehors";
    const jack = end.find((p) => p.k === 3);
    if (!jack) return null;
    const mine = gap(thrown, jack);
    if (mine <= limits.biberon) return "biberon";
    if (mine > limits.nari) return "nari";
    const best = end.every((p) => p.k === 3 || p.id === id || gap(p, jack) > mine);
    return touched.length && best ? "bec" : null;
  }
}
