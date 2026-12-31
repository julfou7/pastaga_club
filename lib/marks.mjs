// The marks on someone's skin: freckles, lines, red cheeks, tan lines, a mole, a scar, a plaster, a tattoo. They are painted by the
// skin of lib/lanceur.js, with lib/skin-marks.js, from one picture for everybody, public/lanceur/marques.webp, made by
// art/lanceur/marques.py.
// Documented in docs/PERSO-3D.md.
//
// Where a drawing goes: `at`, its middle on the picture of the skin, `to`, from that picture to metres, across then up. Both are
// written by marques.py. `side`: the arms and the legs share their place on the picture, 1 is his left, -1 his right, 0 the face.
const forearm = { at: [0.5211, 0.3073], to: [0.193, 1.29, 1.324, -0.146] },
  calf = { at: [0.4492, 0.0955], to: [-3.09, 0.763, 0.907, 5.641] },
  places = { brasgauche: { ...forearm, side: 1 }, brasdroit: { ...forearm, side: -1 }, molletgauche: { ...calf, side: 1 }, molletdroit: { ...calf, side: -1 } },
  // A cell of the picture and one of its three layers, and how wide it is drawn, in metres.
  drawings = { ancre: [0, 0], cigale: [0, 1], soleil: [0, 2], boules: [1, 0] };
const mole = (at, to) => ({ kind: "mole", at, to, side: 0, wide: 0.0055 }),
  signs = {
    grain: mole([0.6198, 0.6173], [0.308, 0.012, -0.042, 0.42]),
    // The other cheek: the picture of the face is the same on both sides.
    graindroit: mole([0.3802, 0.6173], [0.308, -0.012, 0.042, 0.42]),
    grainlevre: mole([0.5693, 0.5826], [0.31, -0.002, 0.238, 0.377]),
    cicatrice: { kind: "scar", cell: 2, layer: 0, at: [0.6086, 0.7674], to: [0.429, 0.121, 0.0, 0.578], side: 0, wide: 0.032 },
    pansement: { kind: "plaster", cell: 1, layer: 1, at: [0.6376, 0.6354], to: [0.348, -0.057, 0.043, 0.414], side: 0, wide: 0.05 },
    doigt: { kind: "plaster", cell: 1, layer: 1, at: [0.2849, 0.0523], to: [1.04, -0.206, -0.187, -1.054], side: -1, wide: 0.05 },
  },
  // How much of each a choice brings, from 0 to 1. The settings add to it.
  spread = { rousseur: { freckles: 0.75 }, joues: { red: 0.75 }, rides: { lines: 0.65 } };
const least = (v) => Math.round(Math.min(1.25, v) * 100) / 100;

// What the shader needs for a look of lib/perso.mjs, or null when there is nothing to paint.
export function marksFor({ signe, rousseurs = 0, rougeur = 0, plis = 0, bronzage, tatouage, tatoulieu }) {
  const { freckles = 0, red = 0, lines = 0 } = spread[signe] ?? {},
    summer = bronzage === "boulodrome",
    out = {
      freckles: least(freckles + rousseurs / 10),
      red: least(red + rougeur / 10 + (summer ? 0.45 : 0)),
      lines: least(lines + plis / 10),
      // The shirt, then the glasses of the other days.
      shirt: bronzage === "teeshirt" || summer ? 1 : 0,
      shades: bronzage === "lunettes" || summer ? 1 : 0,
      stamps: [signs[signe], drawings[tatouage] && { kind: "ink", cell: drawings[tatouage][0], layer: drawings[tatouage][1], wide: tatoulieu?.startsWith("mollet") ? 0.1 : 0.095, ...places[tatoulieu] }].map((s) => s ?? null),
    };
  return out.freckles || out.red || out.lines || out.shirt || out.shades || out.stamps.some(Boolean) ? out : null;
}
