import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// Sections elliptiques le long de l'axe Y. Chaque profil indique la hauteur,
// les deux rayons, le décalage vers l'avant et la teinte des plis du tissu.
function profile(rows, sides = 8) {
  const pos = [], colors = [], indices = [];
  rows.forEach(([y, w, d, z = 0, tint = 1], j) => {
    const color = typeof tint === "number" ? new T.Color(tint, tint, tint) : new T.Color(tint);
    for (let k = 0; k < sides; k++) {
      const angle = k * 2 * Math.PI / sides;
      pos.push(w * Math.sin(angle), y, z + d * Math.cos(angle));
      colors.push(color.r, color.g, color.b);
      if (j) {
        const a = j * sides + k, b = j * sides + (k + 1) % sides;
        indices.push(a - sides, b - sides, a, b - sides, b, a);
      }
    }
  });
  const last = (rows.length - 1) * sides;
  for (let k = 1; k < sides - 1; k++)
    indices.push(0, k + 1, k, last, last + k, last + k + 1);
  const g = new T.BufferGeometry();
  g.setIndex(indices);
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

function shirt(shape, stripes, far = false) {
  const broad = shape === "broad", fitted = shape === "fitted";
  const waist = broad ? 0.21 : fitted ? 0.133 : 0.164;
  const depth = broad ? 0.168 : fitted ? 0.094 : 0.115;
  const front = broad ? 0.051 : 0.012;
  const chest = fitted ? 0.17 : 0.196;
  const rows = [
    [0.058, 0.174, 0.114, 0, 0.47],
    [0.076, 0.18, 0.13, 0, 0.78],
    [0.085, waist + 0.022, depth + 0.02, front, 0.9],
    [0.097, waist + 0.011, depth + 0.014, front, 0.65],
    [0.112, waist + 0.018, depth + 0.011, front],
    [0.152, waist, depth, front, 0.94],
    [0.211, waist + 0.006, depth, front],
    [0.286, chest, broad ? 0.143 : 0.119, broad ? 0.029 : 0.009, 0.82],
    [0.353, chest + 0.006, fitted ? 0.14 : 0.128, fitted ? 0.031 : 0.017],
    [0.43, chest, 0.112, 0],
    [0.468, chest - 0.006, 0.089, -0.01, 0.94],
    [0.502, 0.093, 0.077, 0, 0.76],
    [0.513, 0.071, 0.068, 0, 0.49],
  ];
  if (far) return profile([rows[0], rows[2], rows[6], rows[8], rows[10], rows[12]], 7);
  if (!stripes) return profile(rows, 12);
  const bands = [];
  for (let j = 0; j < rows.length; j++) {
    const r = rows[j];
    if (j >= 5 && j < 11) {
      const prev = rows[j - 1];
      for (const f of [0.14, 0.22, 0.57, 0.65]) {
        const band = r.slice(0, 4).map((v, k) => prev[k] + f * (v - prev[k]));
        bands.push([...band, f > 0.2 && f < 0.6 ? "#263e5c" : "#fcf6e5"]);
      }
    }
    bands.push(r);
  }
  return profile(bands, 12);
}

// Main avec paume, pouce décalé et doigts de longueurs différentes.
function hand() {
  const palm = profile([[0, .027, .023], [.062, .043, .021], [.089, .038, .017]]);
  const fingers = [-1.5, -0.5, 0.5, 1.5].map((k) =>
    profile([[.079, .01, .016], [.122, .009, .012, .006],
      [.161 - k * k * .009, .007, .008, .016]], 5).translate(.018 * k, 0, 0));
  const thumb = profile([[0, .015, .016], [.049, .014, .014], [.068, .009, .01]], 5)
    .rotateZ(-.58).translate(.023, .026, .006);
  return mergeGeometries([palm, thumb, ...fingers]);
}

function clog() {
  const shoe = profile([[0, .054, .131, .065, .4], [.022, .059, .142, .065, .68],
    [.058, .059, .138, .065], [.085, .047, .10, .032], [.097, .04, .052, -.012]]);
  const vents = [-1, 0, 1].map((k) =>
    profile([[0, .009, .012, 0, .05], [.002, .008, .01, 0, .05]], 6)
      .rotateX(.32).translate(.023 * k, .078 - .004 * Math.abs(k), .146));
  return mergeGeometries([shoe, ...vents]);
}

export function wardrobe() {
  return {
    // Les spectateurs éloignés ont les mêmes articulations. Les détails de
    // moins d'un pixel (doigts, plis, semelle) ont des profils plus simples.
    farHand: profile([[0, .027, .023], [.069, .045, .023], [.15, .026, .012, .016]], 5),
    farStraight: shirt("straight", false, true),
    farFitted: shirt("fitted", false, true),
    farBroad: shirt("broad", false, true),
    farShoe: profile([[0, .05, .128, .06, "#acaaa4"], [.046, .06, .13, .06, "#4e5159"],
      [.109, .044, .058, 0, "#323437"]], 6),
    farSleeve: profile([[-.12, .036, .038], [.03, .082, .081], [.51, .074, .076, 0, .84]], 6),
    straight: shirt("straight"), broad: shirt("broad"), fitted: shirt("fitted"),
    sailor: shirt("broad", true),
    hips: profile([[-.089, .138, .081, 0, .47], [-.024, .193, .115, 0, .87],
      [.056, .182, .121, 0, .77], [.093, .163, .111, 0, .56]], 12),
    neck: profile([[.464, .079, .078, 0, .38], [.541, .062, .062, .014, .67],
      [.595, .054, .049, .025, .5]]),
    // Les segments des bras vont de 0 à 1, leur longueur dépend des articulations.
    sleeve: profile([[-.14, .035, .031, 0, .84], [-.085, .063, .056], [0, .077, .078], [.22, .078, .08],
      [.45, .076, .075, 0, .92], [.49, .078, .077, 0, .72], [.51, .076, .076]]),
    arm: profile([[.4, .061, .059, 0, .46], [.58, .064, .06], [.93, .046, .044],
      [1.09, .038, .036, 0, .79]], 6),
    forearm: profile([[-.075, .039, .035], [.15, .051, .048], [.48, .044, .04],
      [.92, .029, .026], [1.04, .026, .024]], 6),
    hand: hand(),
    thigh: profile([[-.15, .092, .089, 0, .54], [.02, .108, .108, 0, .64],
      [.37, .1, .098], [.77, .078, .078, 0, .81], [.95, .072, .077],
      [1.12, .059, .059, 0, .92]]),
    shorts: profile([[-.15, .097, .103, 0, .58], [.01, .112, .109, 0, .72],
      [.52, .103, .097], [.67, .099, .093, 0, .79], [.7, .103, .096]]),
    knee: profile([[.58, .079, .079, 0, .63], [.97, .063, .062], [1.115, .052, .054]]),
    shin: profile([[-.13, .057, .059], [.22, .069, .067, 0, .84], [.55, .058, .061],
      [.9, .052, .055, 0, .69], [.95, .058, .055], [1.04, .055, .061, 0, .65]]),
    calf: profile([[-.1, .05, .051], [.27, .058, .059, -.009], [.74, .034, .032],
      [1.06, .033, .035, 0, .68]]),
    trainer: profile([[0, .052, .122, .058, "#79746c"], [.023, .058, .137, .06, "#fffceb"],
      [.026, .058, .138, .06, "#444656"], [.066, .057, .132, .055, "#6a707a"],
      [.101, .046, .082, .004, "#42444b"], [.122, .044, .059, 0, "#323437"]], 8),
    clog: clog(),
    beer: profile([[-.075, .036, .036, 0, "#eee1b5"], [-.066, .036, .036, 0, "#aa591c"],
      [.045, .045, .045, 0, "#eea831"], [.055, .045, .045, 0, "#fff1bf"],
      [.07, .047, .047, 0, "#ffffed"]], 12),
    water: profile([[-.091, .034, .034, 0, "#71969d"], [-.022, .035, .035, 0, "#a9d8df"],
      [-.019, .035, .035, 0, "#256989"], [.022, .035, .035, 0, "#357baa"],
      [.023, .035, .035, 0, "#add0d0"], [.06, .035, .035, 0, "#b0d5da"],
      [.085, .014, .014, 0, "#e1eceb"], [.104, .015, .015, 0, "#2676a5"]]),
    sandwich: profile([[-.072, .031, .025, 0, "#c7bca5"], [.008, .044, .036, 0, "#fff4d7"],
      [.012, .043, .035, 0, "#bd6f29"], [.028, .045, .038, 0, "#e7ae54"],
      [.033, .049, .041, 0, "#577836"], [.046, .045, .037, 0, "#c34a31"],
      [.053, .045, .038, 0, "#f5d694"], [.095, .039, .034, 0, "#cb8038"],
      [.113, .024, .023, 0, "#efbd70"]], 10),
  };
}
