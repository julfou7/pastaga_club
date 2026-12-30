// How one shoots. The swing itself is a clip of public/lanceur/gestes.bin (art/lanceur/geste.py), in place of `tire`: same
// moments, same release. Here, only his habits. Seconds, angles in degrees.
const habits = {
  // During the gauges, his arm goes back from this moment of the clip.
  prepareFrom: -2.72,
  ritual: { every: 3, start: 0.1, rise: 0.55, fall: 0.45, end: 1.35, arm: -26, nod: 9 },
  reaction: { every: 3, start: 0.32, end: 1.22, gap: 2, torso: 6, head: 3, shoulder: 4 },
};
const styled = (clip, hand, label, note) => ({ ...habits, clip, hand, label, note });
// `aerien` comes with the usual gestures. Each of the others has its own file, public/lanceur/tirs (art/lanceur/tirs.json).
export const profiles = {
  aerien: styled("aerien", "left", "Le gaucher aérien", "De la main gauche, bras très haut derrière."),
  phare: styled("phare", "right", "Le phare", "De la main droite, il finit la main au ciel."),
  eclair: styled("eclair", "right", "L’éclair", "De la main droite, court, sec, tout près du corps."),
  piquet: styled("piquet", "right", "Le piquet", "De la main droite, raide comme une statue."),
  archer: styled("archer", "right", "L’archer", "De la main droite, il vise de l’autre et guide la boule."),
  tranquille: styled("tranquille", "right", "Le tranquille", "De la main droite, l’autre dans le dos."),
  plongeur: styled("plongeur", "left", "Le plongeur", "De la main gauche, il finit sur une jambe."),
  goeland: styled("goeland", "left", "Le goéland", "De la main gauche, bras ouverts comme des ailes."),
  faucheur: styled("faucheur", "left", "Le faucheur", "De la main gauche, le bras finit sur l’autre épaule."),
  equerre: styled("equerre", "right", "L’équerre", "De la main droite, plié en deux, il guide la boule."),
};

// The styles offered in « Mon joueur », in order. `id`: what the device keeps (`pc-geste`), empty for the usual one.
// `film`: the gesture seen from the side, public/gestes, made with art/lanceur/scene/famille.mjs.
export const gestures = [
  { id: "", name: "Le classique", note: "De la main droite, bras souple.", film: "classique" },
  ...Object.entries(profiles).map(([id, { label: name, note }]) => ({ id, name, note, film: id })),
];

const each = (change) => new Map(Object.values(profiles).map((profile) => [profile, { ...profile, ...change }]));
// In training there is a single boule: his other hand is empty, and he blows on it.
const training = each({
  empty: true,
  ritual: { reach: 0.8372, every: 3, start: 0.1, rise: 0.55, fall: 0.45, end: 1.35, arm: -85, elbow: -77, wrist: 24, nod: 9 },
});
// The jack leaves with the same small swing in every style (`armAt`, lib/gesture.mjs): only the hand changes.
const forJack = each({ clip: null });

// What he does of his style now. `drill`: in training. `jack`: he throws the jack.
export function styleOf(profile, drill, jack = false) {
  return (jack ? forJack : drill ? training : null)?.get(profile) ?? profile;
}

// How one points. Same rules: a clip in place of `pointe` (`of`), same moments, same release. Someone has only one hand: the
// one of their style of shot. `head`: how high the head stays while he waits, for who points standing.
// `calm`: while one aims, he goes from his rest to this moment of the clip and back. Nothing moves during the gauges.
const pointing = (clip, label, note, calm, head) => ({ of: "pointe", clip: "point-" + clip, label, note, calm, head });
export const pointers = {
  clocher: pointing("clocher", "Le clocher", "Accroupi, il finit la main plus haut que la tête.", -1.6),
  boxeur: pointing("boxeur", "Le boxeur", "Accroupi, il finit le poing serré contre lui.", -2.2),
  taupe: pointing("taupe", "La taupe", "Accroupi, penché, la boule au ras du sol.", -3.2),
  penseur: pointing("penseur", "Le penseur", "Accroupi, figé longtemps, puis un geste sec.", -1.7),
  moulin: pointing("moulin", "Le moulin", "Accroupi, élan immense, il finit bras ouverts.", -2),
  grue: pointing("grue", "La grue", "Debout, il finit sur la pointe des pieds.", -1.1, 1.66),
  metronome: pointing("metronome", "Le métronome", "Debout, tout droit, son bras bat la mesure.", -2, 1.66),
};
export const pointings = [
  { id: "", name: "Le classique", note: "Accroupi, il fait sauter la boule.", film: "point-classique" },
  ...Object.entries(pointers).map(([id, { label: name, note }]) => ({ id, name, note, film: "point-" + id })),
];
const pointed = new Map();
// The style `id` of pointing for who shoots with `profile`. What he had without it, for an unknown one.
export function pointerOf(id, profile = null) {
  if (!Object.hasOwn(pointers, id)) return profile;
  const hand = profile?.hand ?? "right", key = `${id} ${hand}`;
  if (!pointed.has(key)) pointed.set(key, { ...pointers[id], hand });
  return pointed.get(key);
}

export const profileOf = (id) => (Object.hasOwn(profiles, id) ? profiles[id] : null);

export function pulseAt(t, [a, b, c]) {
  return t <= a || t >= c ? 0 : Math.sin(Math.PI / 2 * (t < b ? (t - a) / (b - a) : (c - t) / (c - b))) ** 2;
}
