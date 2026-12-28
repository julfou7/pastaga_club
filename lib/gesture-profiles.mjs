// Appearance only. Seconds relative to the shared release, angles in degrees.
// Positive weight moves the chest over the leading foot. Both soles stay on the source clip.
export const profiles = {
  aerien: {
    label: "Le gaucher aérien",
    hand: "left",
    amplitude: 1,
    cadence: 1,
    wind: [-1.65, -0.55, -0.08],
    finish: [0.02, 0.31, 0.94],
    counter: [-0.49, 0.06, 0.78],
    stance: { transfer: [-0.25, 0, 0.5], weight: 5, bend: 14 },
    arm: { back: 16, lift: 5, inward: 9, balance: 30, trail: 6, spread: 4, gaze: 10 },
    ritual: { every: 3, start: 0.1, rise: 0.55, fall: 0.45, end: 1.35, arm: -26, nod: 9 },
    reaction: { every: 3, start: 0.32, end: 1.22, gap: 2, torso: 6, head: 3, shoulder: 4 },
  },
};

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
