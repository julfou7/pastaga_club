// Appearance only. Seconds relative to the shared release, angles in degrees.
// Positive weight moves the chest over the leading foot. Both soles stay on the source clip.
export const profiles = {
  aerien: {
    label: "Le gaucher aérien",
    hand: "left",
    amplitude: 1,
    cadence: 1,
    // t, forward bend, shoulder turn, extra backward arm rotation in degrees.
    prepareFrom: -2.72,
    preparation: [
      [-3.4, 0, 0, 0], [-2.72, 12, 3, 51], [-2.35, 16, 5, 48],
      [-2, 19, 7, 45], [-1.75, 19, 9, 39], [-1.55, 17, 11, 14],
      [-1.4, 15, 12, -17], [-1.2, 11, 13, -33], [-1, 9, 13, -24],
      [-0.8, 9, 12, -15], [-0.56, 11, 10, -9], [-0.46, 13, 9, -10],
      [-0.3, 16, 7, -11], [-0.16, 17, 5, -14], [-0.08, 10, 2, -10],
      [-0.02, 0, 0, 0],
    ],
    wind: [-1.65, -0.55, -0.08],
    finish: [0.02, 0.31, 0.94],
    counter: [-0.49, 0.06, 0.78],
    stance: { transfer: [-0.25, 0, 0.5], weight: 5, bend: 14 },
    arm: { back: 16, lift: 5, inward: 9, balance: 30, trail: 6, spread: 4, gaze: 10 },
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

// Only the training character gets the new free arm. Keep the shared match profile intact.
const training = {
    ...profiles.aerien,
    // Free arm: shoulder extension, elbow correction and lateral opening.
    freeArm: [
      [-2.72, 0, 0, 0], [-1.65, 14, -4, 1], [-1.32, 38, -8, 4],
      [-0.96, 71, -18, 8], [-0.62, 95, -31, 10], [-0.42, 101, -44, 9],
      [-0.26, 92, -46, 7], [-0.14, 72, -30, 5], [0, 58, 7, 2],
      [0.13, 45, 17, 0], [0.38, 22, 8, 0], [0.85, 0, 0, 0],
    ],
    ritual: { reach: 0.8372, every: 3, start: 0.1, rise: 0.55, fall: 0.45, end: 1.35, arm: -85, elbow: -77, wrist: 24, nod: 9 },
};

export function forTraining(profile, drill) {
  return drill && profile === profiles.aerien ? training : profile;
}

// Resolve once per participant. An optional stable integer distinguishes players sharing a style.
export function profileOf(id, variant = 0) {
  if (!Object.hasOwn(profiles, id)) return null;
  const base = profiles[id];
  if (!variant) return base;
  const n = Math.abs(Math.trunc(variant));
  return {
    ...base,
    amplitude: base.amplitude * (0.96 + (n % 9) / 100),
    cadence: base.cadence * (0.97 + (Math.floor(n / 9) % 7) / 100),
    variant: n,
  };
}

export function pulseAt(t, [a, b, c]) {
  return t <= a || t >= c ? 0 : Math.sin(Math.PI / 2 * (t < b ? (t - a) / (b - a) : (c - t) / (c - b))) ** 2;
}

// Seconds from release. Columns are corrections to the shared clip, not absolute joint angles.
// Smooth interpolation keeps the motion continuous at each observed landmark.
export function preparationAt(rows, t) {
  const i = rows.findIndex(row => row[0] >= t);
  if (i <= 0) return [0, 0, 0];
  const a = rows[i - 1], b = rows[i];
  const u = (t - a[0]) / (b[0] - a[0]);
  // Hermite tangents follow the neighbouring keys instead of braking at each one.
  // Keep the extrema and the two ends at rest, including the handoff to the release.
  const slope = (j, k) => {
    const prev = rows[j - 1], key = rows[j], next = rows[j + 1];
    if (!prev || !next || (key[k] - prev[k]) * (next[k] - key[k]) <= 0) return 0;
    return (next[k] - prev[k]) / (next[0] - prev[0]);
  };
  const mix = u * u * (3 - 2 * u);
  return [1, 2, 3].map(k => a[k] + (b[k] - a[k]) * mix +
    (b[0] - a[0]) * u * (1 - u) * ((1 - u) * slope(i - 1, k) - u * slope(i, k)));
}
