// How one shoots. The swing itself is a clip of public/lanceur/gestes.bin (art/lanceur/geste.py), in place of `tire`: same
// moments, same release. Here, only his habits. Seconds, angles in degrees.
export const profiles = {
  aerien: {
    label: "Le gaucher aérien",
    hand: "left",
    clip: "aerien",
    // During the gauges, his arm goes back from this moment of the clip.
    prepareFrom: -2.72,
    ritual: { every: 3, start: 0.1, rise: 0.55, fall: 0.45, end: 1.35, arm: -26, nod: 9 },
    reaction: { every: 3, start: 0.32, end: 1.22, gap: 2, torso: 6, head: 3, shoulder: 4 },
  },
};

// The styles offered in « Mon joueur », in order. `id`: what the device keeps (`pc-geste`), empty for the usual one.
// `film`: the gesture seen from the side, public/gestes, made with art/lanceur/scene/famille.mjs.
export const gestures = [
  { id: "", name: "Le classique", note: "De la main droite, bras souple.", film: "classique" },
  { id: "aerien", name: profiles.aerien.label, note: "De la main gauche, bras très haut derrière.", film: "aerien" },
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

export const profileOf = (id) => (Object.hasOwn(profiles, id) ? profiles[id] : null);

export function pulseAt(t, [a, b, c]) {
  return t <= a || t >= c ? 0 : Math.sin(Math.PI / 2 * (t < b ? (t - a) / (b - a) : (c - t) / (c - b))) ** 2;
}
