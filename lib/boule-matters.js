// What the boules that are not plain steel are made of: damask steel, old brass, olive wood, marble, lava, ice. Each one
// is drawn point by point in space, so that it has neither seam nor pinch at the poles. Only for show: weight, size,
// bounces and sounds stay those of the role. Documented in docs/GAMEPLAY.md.
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const step = (from, to, v) => {
  const t = Math.min(1, Math.max(0, (v - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
// Distance to the closest border between two cells scattered in space: 0 on a crack.
function cells(random) {
  const spots = Float32Array.from({ length: 3 * 4096 }, random);
  return (x, y, z) => {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
    let near = 9, next = 9;
    for (let a = -1; a < 2; a++)
      for (let b = -1; b < 2; b++)
        for (let c = -1; c < 2; c++) {
          const n = 3 * (((i + a) & 15) | (((j + b) & 15) << 4) | (((k + c) & 15) << 8)),
            dx = i + a + spots[n] - x, dy = j + b + spots[n + 1] - y, dz = k + c + spots[n + 2] - z,
            d = dx * dx + dy * dy + dz * dz;
          if (d < near) (next = near), (near = d);
          else if (d < next) next = d;
        }
    return Math.sqrt(next) - Math.sqrt(near);
  };
}
// The belt of the engravings, the same as in lib/gravure.js: a groove around it never crosses a letter. How far a point is
// from it, and how far along, in radians.
const belt = (() => {
  const side = Math.sqrt(8) / 3, unit = (v) => v.map((k) => k / Math.hypot(...v)),
    face = (i) => { const turn = (i * 2 * Math.PI) / 3 - 0.35; return [side * Math.cos(turn), side * Math.sin(turn), 1 / 3]; },
    axis = (i) => { const [x, y, z] = face(i); return unit([x, y, z - 1]); },
    [A, B, C] = [1, 2, 3].map(axis), dot = (v, x, y, z) => v[0] * x + v[1] * y + v[2] * z;
  return {
    up: (x, y, z) => Math.asin(Math.max(-1, Math.min(1, dot(A, x, y, z)))),
    along: (x, y, z) => Math.atan2(dot(B, x, y, z), dot(C, x, y, z)),
  };
})();
// Axes of the seam of a ball: its four lobes hold the four engravings of lib/gravure.js, two on each side.
const seam = () => {
  const side = Math.sqrt(8) / 3, f = [0, 1, 2, 3].map((i) => { const turn = (i * 2 * Math.PI) / 3 - 0.35, s = i && side; return [s * Math.cos(turn), s * Math.sin(turn), i ? 1 / 3 : -1]; }),
    unit = (v) => v.map((k) => k / Math.hypot(...v)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    // Up: between two of them. The seam goes highest a half-quarter away from their plane.
    Z = unit(f[0].map((k, i) => k + f[1][i])), P = unit(f[0].map((k, i) => k - f[1][i])), Q = cross(Z, P), h = Math.SQRT1_2;
  return [P.map((k, i) => h * (k + Q[i])), P.map((k, i) => h * (Q[i] - k)), Z];
};
// Each one gives, for a point of the boule: color (0 to 255), relief (0.5 is the surface), roughness, metalness.
// `ages`: how it wears, see `carve` in lib/gravure.js.
// `cut`, `lip`: bottom and lit edge of the engraving. `mark`, `plate`, `hollow`: for the workshop, see lib/gravure.js.
export const matters = {
  brosse: {
    ages: { soft: 0.5, tan: 0.5 },
    cut: "#25272a", lip: "#ffffff", mark: "#141619",
    at: ({ n, m, far: calm }) => (x, y, z) => {
      // Brushed on a lathe: long strokes all around a slanting axis.
      const far = 0.62 * x + 0.72 * y + 0.31 * z, a = Math.atan2(0.76 * x - 0.65 * y, 0.95 * z - 0.2 * x - 0.23 * y),
        ring = [Math.cos(a), Math.sin(a)], s = m(far * 150 + 200, 1.6 * ring[0] + 9, 1.6 * ring[1] + 3) + 0.7 * n(far * 62 + 80, 1.1 * ring[0] + 9, 1.1 * ring[1] + 7) - 0.85,
        c = 196 + (calm ? 14 : 62) * s;
      return [c, c, c - 2, 0.5 + 0.05 * s, 0.34 + 0.2 * s, 1];
    },
  },
  mat: {
    ages: { soft: 0.9, coat: [150, 148, 144], rust: 0.35, tan: 0.5 },
    cut: "#d9d6cf", lip: "#8d9096", mark: "#e9e6df", hollow: "#a3a6ab",
    at: ({ n, m }) => (x, y, z) => {
      const s = m(70 * x + 90, 70 * y + 90, 70 * z + 90) - 0.5, c = 25 + 7 * s + 6 * n(2 * x + 5, 2 * y + 5, 2 * z + 5);
      return [c, c, c + 1, 0.5 + 0.04 * s, 0.58 + 0.1 * s, 0.55];
    },
  },
  cloutee: {
    ages: { soft: 0.4, chip: [240, 205, 130], rust: 0.3, tan: 0.6 },
    cut: "#2a1a08", lip: "#ffe9b0", mark: "#2a1a08", plate: ["#c89a3f", 1],
    at: ({ n, m, far: calm }) => {
      // Nail heads side by side over a wooden ball, as before steel.
      // From afar: fewer and bigger ones on blackened wood, or it all melts into the tone of the sand.
      const many = calm ? 70 : 230, nails = Array.from({ length: many }, (_, i) => {
        const y = 1 - (2 * i + 1) / many, r = Math.sqrt(1 - y * y), a = i * Math.PI * (3 - Math.sqrt(5));
        return [r * Math.cos(a), y, r * Math.sin(a)];
      });
      return (x, y, z) => {
        let near = -1, which = 0;
        for (let i = 0; i < nails.length; i++) {
          const p = nails[i], d = x * p[0] + y * p[1] + z * p[2];
          if (d > near) (near = d), (which = i);
        }
        if (calm) {
          const head = 1 - step(0.1, 0.14, Math.acos(Math.min(1, near)));
          return [...mix([34, 18, 10], [255, 220, 120], head), 0.5, 0.5, 0.25 * head];
        }
        const a = Math.acos(Math.min(1, near)), head = 1 - step(0.081, 0.09, a), foot = 1 - step(0.09, 0.108, a),
          far = 17 * Math.hypot(x, z) + 5 * n(1.4 * x + 5, 1.4 * y + 5, 1.4 * z + 5), pore = m(60 * x + 90, 9 * y + 90, 60 * z + 90),
          wood = (0.86 + 0.14 * Math.sin(2.4 * far) - 0.22 * pore) * (1 - 0.75 * (foot - head)), tone = 0.82 + 0.3 * ((which * 0.618) % 1);
        return [
          ...mix([66 * wood, 33 * wood, 16 * wood], [214 * tone, 160 * tone, 66 * tone], head),
          0.34 + 0.03 * pore + head * (0.16 + 0.34 * Math.sqrt(Math.max(0, 1 - (a / 0.09) ** 2)) - 0.03 * pore),
          0.45 + head * (0.12 * pore - 0.15), head,
        ];
      };
    },
  },
  damas: {
    ages: { soft: 0.6, rust: 0.7, tan: 0.7 },
    cut: "#0c0d0f", lip: "#f4f6f8", mark: "#0c0d0f", plate: ["#c6c9ce", 1],
    at: ({ n, m, far }) => (x, y, z) => {
      const bend = 2.6 * n(2 * x + 5, 2 * y + 5, 2 * z + 5) + 0.9 * m(5 * x + 5, 5 * y + 5, 5 * z + 5) + 0.6 * y,
        wave = 0.5 + 0.5 * Math.sin((far ? 7 : 25) * bend),
        t = (far ? 0.5 + 0.5 * step(0.2, 0.8, wave) : step(0.25, 0.75, wave)) * (0.86 + 0.14 * n(30 * x, 30 * y, 30 * z));
      return [...mix([52, 55, 62], [214, 219, 224], t), 0.44 + 0.1 * t, 0.42 - 0.2 * t, 1];
    },
  },
  laiton: {
    ages: { soft: 1, chip: [250, 214, 130], tan: 0.8 },
    cut: "#2f1d0b", lip: "#ffe2a0",
    at: ({ n, m, far }) => (x, y, z) => {
      const big = 0.65 * n(2.2 * x + 5, 2.2 * y + 5, 2.2 * z + 5) + 0.35 * m(7 * x + 5, 7 * y + 5, 7 * z + 5),
        fine = m(24 * x, 24 * y, 24 * z),
        old = step(0.4, 0.68, big + 0.16 * (fine - 0.5)),
        green = step(0.56, 0.82, big + 0.42 * (fine - 0.5)),
        c = mix(mix([222, 170, 84], [104, 66, 30], old), [104, 140, 116], 0.7 * green);
      // From afar: polished yellow, dark where hands never go. Its metal would show the ground, so it is nearly paint.
      if (far) return [...mix([255, 204, 84], [122, 72, 30], step(0.58, 0.64, big)), 0.5, 0.45, 0.25];
      return [...c, 0.5 - 0.05 * old + 0.05 * green * fine, 0.24 + 0.3 * old + 0.25 * green, 1 - 0.25 * old - 0.55 * green];
    },
  },
  olivier: {
    ages: { soft: 0.7, chip: [236, 200, 146], tan: 0.7 },
    cut: "#2a1405", lip: "#ffe0ae",
    at: ({ n, m }) => (x, y, z) => {
      // The trunk goes across the boule, off its middle: rings on one side, long veins on the other.
      const a = x + 0.55 + 0.35 * (n(1.6 * x + 5, 1.6 * y + 5, 1.6 * z + 5) - 0.5),
        b = z * 0.9 + 0.3 * y + 0.3 * (n(1.9 * x + 9, 1.9 * y + 2, 1.9 * z + 7) - 0.5),
        far = Math.hypot(a, b) * 11 + 1.1 * m(4 * x + 5, 4 * y + 5, 4 * z + 5),
        ring = far - Math.floor(far),
        dark = step(0.45, 0.93, ring) * (1 - step(0.93, 1, ring)),
        heart = step(0.45, 0.75, n(2.4 * x + 3, 0.9 * y + 3, 2.4 * z + 3)),
        grain = m(42 * x, 7 * y + 20, 42 * z);
      let c = mix([226, 170, 100], [150, 88, 40], 0.75 * dark);
      c = mix(c, [92, 48, 20], 0.55 * heart * (0.5 + 0.5 * dark));
      return [...c.map((v) => v * (0.86 + 0.24 * grain)), 0.5, 0.16, 0];
    },
  },
  marbre: {
    ages: { soft: 0.12, chip: [246, 244, 238], tan: 0.2 },
    cut: "#3d3a38", lip: "#ffffff", mark: "#3d3a38",
    at: ({ n, m }) => (x, y, z) => {
      // Long veins across the whole block, all leaning the same way, that thin out and split.
      const bend = 0.34 * n(1.7 * x + 5, 1.7 * y + 5, 1.7 * z + 5) + 0.13 * m(5 * x + 5, 5 * y + 5, 5 * z + 5) + 0.035 * n(17 * x + 20, 17 * y + 20, 17 * z + 20),
        way = 0.7 * x + 0.62 * y - 0.36 * z,
        near = (gap, shift) => { const t = (way + bend * 1.5 + shift) / gap; return Math.abs(t - Math.round(t)) * gap; },
        here = n(2.3 * x + 8, 2.3 * y + 3, 2.3 * z + 6),
        wide = 0.006 + 0.045 * step(0.4, 0.8, here),
        vein = 1 - step(0.2 * wide, wide, near(0.52, 0.1)), halo = (1 - step(0, 0.17, near(0.52, 0.1))) * step(0.3, 0.7, here),
        cross = 0.55 * x - 0.35 * y + 0.75 * z + 0.7 * bend, u = cross / 0.7, thin = (1 - step(0.002, 0.012, Math.abs(u - Math.round(u)) * 0.7)) * step(0.42, 0.62, here),
        c = mix([246, 243, 238], [178, 180, 186], 0.75 * halo);
      return [...mix(c, [70, 72, 80], Math.min(0.9, 0.85 * vein + 0.5 * thin)), 0.5, 0.1, 0];
    },
  },
  brut: {
    ages: { soft: 1, rust: 1, tan: 1 },
    cut: "#1c1b1a", lip: "#d8d4cc", mark: "#1c1b1a",
    at: ({ n, m }) => (x, y, z) => {
      // Straight from the forge: scale, soot, and the blue and straw colors that heat leaves on steel.
      const big = n(2 * x + 5, 2 * y + 5, 2 * z + 5), mid = m(7 * x + 9, 7 * y + 9, 7 * z + 9), fine = m(32 * x + 40, 32 * y + 40, 32 * z + 40),
        scale = step(0.44, 0.6, 0.55 * mid + 0.3 * big + 0.15 * fine), straw = step(0.5, 0.75, big);
      let c = mix([158, 157, 155], [84, 82, 82], scale);
      c = mix(c, [176, 140, 100], 0.5 * straw * (1 - scale));
      return [...c.map((v) => v * (0.84 + 0.32 * fine)), 0.5 + 0.12 * (fine - 0.5) - 0.05 * scale, 0.52 + 0.28 * scale, 0.9 - 0.3 * scale];
    },
  },
  fume: {
    ages: { soft: 0.9, coat: [150, 130, 112], rust: 0.4, tan: 0.8 },
    cut: "#1a0f09", lip: "#ffcf9a", mark: "#ffd9ab",
    at: ({ n, m }) => (x, y, z) => {
      // Bronze over a flame: bright on one side, nearly black on the other, with smoke in between.
      const smoke = 0.5 * n(2.2 * x + 5, 2.2 * y + 5, 2.2 * z + 5) + 0.22 * m(6 * x + 5, 6 * y + 5, 6 * z + 5) + 0.28 * (0.5 + 0.5 * (0.5 * x - 0.8 * y + 0.3 * z)),
        dark = step(0.4, 0.62, smoke), fine = m(60 * x + 90, 60 * y + 90, 60 * z + 90) - 0.5;
      return [...mix([206, 128, 78], [52, 30, 22], dark).map((v) => v * (1 + 0.08 * fine)), 0.5 + 0.02 * fine, 0.24 + 0.16 * dark + 0.06 * fine, 1];
    },
  },
  miroir: {
    ages: { soft: 0.6, coat: [168, 167, 165], tan: 0.4 },
    cut: "#15171b", lip: "#ffffff", mark: "#15171b",
    at: ({ n }) => (x, y, z) => [240, 242, 246, 0.5, 0.035 + 0.03 * n(3 * x + 5, 3 * y + 5, 3 * z + 5), 1],
  },
  verre: {
    ages: { soft: 0.12, chip: [246, 244, 238], tan: 0.2 },
    cut: "#e7e2d6", lip: "#ffffff", mark: "#efe9da", clear: true,
    at: ({ n, m, random }) => {
      // Smoked glass, darker in its heart, with the bubbles of a blower.
      const bubbles = Array.from({ length: 70 }, () => {
        const y = 2 * random() - 1, r = Math.sqrt(1 - y * y), a = 7 * random();
        return [r * Math.cos(a), y, r * Math.sin(a), 0.012 + 0.035 * random() ** 3];
      });
      return (x, y, z) => {
        const swirl = Math.sin(7 * (y + 0.5 * x) + 6 * n(1.6 * x + 5, 1.6 * y + 5, 1.6 * z + 5) + 2 * m(4 * x + 5, 4 * y + 5, 4 * z + 5)),
          band = step(-0.4, 0.9, swirl);
        let shine = 0, rim = 0;
        for (const [a, b, c, r] of bubbles) {
          const d = Math.hypot(x - a, y - b, z - c);
          if (d > r) continue;
          rim = Math.max(rim, step(0.62, 0.95, d / r)); shine = Math.max(shine, 1 - step(0, 0.3, Math.hypot(x - a + 0.35 * r, y - b - 0.4 * r, z - c) / r));
        }
        const c = mix(mix([24, 20, 20], [94, 72, 56], 0.85 * band), [212, 190, 160], Math.max(0.55 * rim, 0.9 * shine));
        return [...c, 0.5, 0.05, 0];
      };
    },
  },
  meteorite: {
    ages: { soft: 0.4, rust: 0.8, tan: 0.6 },
    cut: "#0d0e10", lip: "#ffffff", mark: "#0d0e10", plate: ["#c9ccd1", 1],
    at: ({ n, m, far }) => {
      // The crystals of iron from the sky, cut and etched: blades that cross on the four faces of an octahedron.
      const ways = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map((v) => v.map((k) => k / Math.sqrt(3)));
      const wide = far ? 0.24 : 0.085;
      return (x, y, z) => {
        const wob = 0.03 * (m(6 * x + 5, 6 * y + 5, 6 * z + 5) - 0.5);
        let best = -1, tone = 0, edge = 1;
        ways.forEach(([a, b, c], i) => {
          const d = (a * x + b * y + c * z + wob) / wide, k = Math.floor(d), f = d - k,
            here = n(3.2 * x + 3 * i + ((k * 1.7) % 7) + 9, 3.2 * y + 5 * i + 9, 3.2 * z + 9 + ((k * 2.3) % 5));
          if (here > best && f < 0.86) { best = here; tone = 0.35 + 0.65 * ((((i * 0.37 + k * 0.618) % 1) + 1) % 1); edge = Math.min(f, 0.86 - f) * wide; }
        });
        const line = 1 - step(0.001, 0.006, edge), c = mix([112, 116, 124], [226, 229, 234], tone).map((v) => v * (1 - (far ? 0.3 : 0.72) * line));
        return [...c, 0.5 + 0.05 * tone - 0.1 * line, 0.22 + 0.3 * (1 - tone), 1];
      };
    },
  },
  nacre: {
    ages: { soft: 0.12, chip: [246, 244, 238], tan: 0.2 },
    cut: "#5a4a52", lip: "#ffffff", mark: "#5a4a52",
    at: ({ n, m }) => (x, y, z) => {
      // The inside of a shell: thin layers, each with its own pale color.
      const t = 3.1 * n(1.9 * x + 5, 1.9 * y + 5, 1.9 * z + 5) + 1.1 * m(5 * x + 5, 5 * y + 5, 5 * z + 5) + 0.5 * y, w = 2 * Math.PI * t,
        layer = 9 * t - Math.floor(9 * t), rim = 0.25 * (1 - step(0, 0.3, layer));
      return [230 + 15 * Math.sin(w) - 16 * rim, 222 + 9 * Math.sin(w + 2.4) - 16 * rim, 219 + 14 * Math.sin(w + 4.4) - 14 * rim, 0.5 + 0.03 * layer, 0.12 + 0.08 * rim, 0.32];
    },
  },
  berlingot: {
    ages: { soft: 0.12, chip: [246, 244, 238], tan: 0.2 },
    cut: "#7a2140", lip: "#ffffff", mark: "#7a2140", plate: ["#fff4ea", 0], clear: true,
    at: ({ n, m }) => (x, y, z) => {
      // Boiled sugar pulled and twisted: stripes that turn from one pole to the other.
      const turn = Math.atan2(z, x) + 2.1 * y + 0.5 * (n(1.5 * x + 5, 1.5 * y + 5, 1.5 * z + 5) - 0.5), f = (9 * turn) / (2 * Math.PI), k = Math.abs(f - Math.round(f)) * 2,
        white = step(0.52, 0.6, k), hair = 1 - step(0.02, 0.05, Math.abs(k - 0.76)), milk = m(9 * x + 9, 9 * y + 9, 9 * z + 9),
        c = mix([226 + 16 * milk, 74 + 26 * milk, 126 + 24 * milk], [255, 247, 238], white);
      return [...mix(c, [214, 92, 138], 0.8 * hair * white), 0.5 + 0.05 * white, 0.09, 0];
    },
  },
  lave: {
    ages: { soft: 0.12, chip: [246, 244, 238], tan: 0.2 },
    cut: "#d3c4a2", lip: "#6d5f58", mark: "#d3c4a2", plate: ["#1d1b1b", 0], hollow: "#050404", glow: true,
    at: ({ n, m, crack }) => (x, y, z) => {
      const s = 2.7, wob = 0.5 * (n(5 * x + 5, 5 * y + 5, 5 * z + 5) - 0.5),
        d = crack(s * x + 5 + wob, s * y + 5 + wob, s * z + 5 - wob),
        hot = step(0.3, 0.7, n(1.7 * x + 4, 1.7 * y + 4, 1.7 * z + 4)),
        fire = 1 - step(0.015, 0.05 + 0.09 * hot, d),
        core = 1 - step(0, 0.04 + 0.03 * hot, d),
        rock = 0.55 * m(12 * x, 12 * y, 12 * z) + 0.45 * m(34 * x, 34 * y, 34 * z),
        c = mix([20 + 44 * rock, 17 + 38 * rock, 17 + 36 * rock], mix([196, 18, 4], [255, 196, 60], core * hot), fire * (0.35 + 0.65 * hot));
      return [...c, 0.18 + 0.42 * step(0, 0.2, d) + 0.24 * rock, 0.86, 0];
    },
  },
  // The four of MS PASTAGA, the rival of OBTUS (lib/ms-pastaga.mjs): navy, white and a touch of red.
  dimanche: {
    ages: { soft: 0.5, tan: 0.4 },
    cut: "#16233f", lip: "#ffffff", mark: "#16233f",
    at: ({ n, m, far: calm }) => (x, y, z) => {
      // Satin steel with an enamelled belt between two white threads.
      const up = Math.abs(belt.up(x, y, z)), s = m(44 * x + 60, 9 * y + 60, 44 * z + 60) + 0.6 * n(90 * x + 99, 20 * y + 60, 90 * z + 99) - 0.8, c = 206 + 20 * s,
        edge = calm ? 0.19 : 0.125, soft = calm ? 0.02 : 0.004, enamel = 1 - step(edge - soft, edge + soft, up),
        thread = calm ? 0 : 1 - step(0.007, 0.011, Math.abs(up - 0.098)),
        // From afar: a pale thread on each side, and less metal, or the steel takes the tone of the ground and the belt is lost.
        pale = calm ? 1 - step(0.05, 0.09, Math.abs(up - 0.27)) : 0, gap = 1 - step(0.004, 0.012, Math.abs(up - edge));
      return [...mix(mix([c, c, c + 2], [22, 35, 63], enamel), [246, 245, 241], Math.max(enamel * thread, pale)), 0.5 + 0.02 * s - 0.2 * gap, 0.34 + 0.12 * s - 0.12 * enamel, (calm ? 0.5 : 1) * (1 - Math.max(enamel, pale))];
    },
  },
  tendre: {
    ages: { soft: 1, tan: 0.6 },
    cut: "#1b1d22", lip: "#ffffff", mark: "#1b1d22", plate: ["#c3c4c6", 1],
    at: ({ m, random, far: calm }) => {
      // Soft steel beaten by hand: each blow leaves a shallow dish against the next, with navy left in the joints.
      const many = calm ? 60 : 260, blows = Array.from({ length: many }, (_, i) => {
        const y = 1 - (2 * i + 1) / many, r = Math.sqrt(1 - y * y), a = i * Math.PI * (3 - Math.sqrt(5)), v = [r * Math.cos(a), y, r * Math.sin(a)].map((k) => k + (1.5 * (random() - 0.5)) / Math.sqrt(many)), l = Math.hypot(...v);
        return [...v.map((k) => k / l), random()];
      }), wide = 1.9 / Math.sqrt(many);
      return (x, y, z) => {
        let near = -1, next = -1, tone = 0;
        for (const [a, b, c, t] of blows) {
          const d = x * a + y * b + z * c;
          if (d > near) (next = near), (near = d), (tone = t);
          else if (d > next) next = d;
        }
        const a = Math.acos(Math.min(1, near)), joint = (Math.acos(Math.min(1, next)) - a) / wide, flat = step(calm ? 0.12 : 0.05, calm ? 0.3 : 0.2, joint), k = Math.min(1, a / wide), s = m(80 * x + 90, 80 * y + 90, 80 * z + 90) - 0.5, c = 190 + 30 * tone + 8 * s;
        return [...mix([24, 33, 54], [c, c, c + 1], flat), 0.36 + 0.24 * k * k - 0.16 * (1 - flat), 0.26 + 0.1 * tone + 0.35 * (1 - flat), 0.35 + 0.65 * flat];
      };
    },
  },
  treize: {
    ages: { soft: 0.7, chip: [170, 170, 172], tan: 0.3 },
    cut: "#eceae4", lip: "#8d9096", mark: "#eceae4", plate: ["#17191d", 0.4], hollow: "#050506",
    at: ({ n, far: calm }) => (x, y, z) => {
      // Woven carbon, whose squares keep their shape up to a bare cap on each side, and a red thread all around.
      const up = belt.up(x, y, z), tall = Math.abs(up), u = (belt.along(x, y, z) * 72) / (2 * Math.PI), v = (Math.asinh(Math.tan(Math.max(-1.3, Math.min(1.3, up)))) * 72) / (2 * Math.PI),
        i = Math.floor(u), j = Math.floor(v), over = (((i + j) % 4) + 4) % 4 < 2, a = u - i - 0.5, b = v - j - 0.5,
        bend = 1 - 1.5 * (over ? b * b : a * a), fibre = 0.5 + 0.5 * Math.sin((over ? b : a) * 38), cap = step(1.2, 1.22, tall),
        c = (over ? 62 : 30) * (0.55 + 0.45 * bend) + 7 * fibre, plain = 34 + 8 * n(3 * x + 5, 3 * y + 5, 3 * z + 5),
        red = calm ? 1 - step(0.07, 0.1, tall) : 1 - step(0.024, 0.028, tall), seam = calm ? 0 : 1 - step(0.003, 0.01, Math.abs(tall - 0.03));
      const base = calm ? 30 : c + (plain - c) * cap;
      return [...mix([base, base + 1, base + 4], [194, 42, 53], red), 0.48 + (1 - cap) * 0.06 * (over ? bend : -bend) - 0.16 * seam, 0.3 + 0.08 * fibre * (1 - cap), 0.45 * (1 - red)];
    },
  },
  couture: {
    ages: { soft: 0.12, chip: [150, 146, 140], tan: 0.4 },
    cut: "#16233f", lip: "#ffffff", mark: "#16233f",
    at: ({ n, m, far: calm }) => {
      // Two pieces of white leather sewn with one red thread, which winds between the engravings as on a tennis ball.
      const count = 3000, wide = 0.72, thin = 1 - wide, tall = 2 * Math.sqrt(wide * thin), way = new Float32Array(count + 1), frame = seam(), pitch = 0.092;
      const at = (t) => [wide * Math.cos(t) + thin * Math.cos(3 * t), wide * Math.sin(t) - thin * Math.sin(3 * t), tall * Math.sin(2 * t)],
        posts = Array.from({ length: 64 }, (_, i) => at((i * Math.PI) / 32));
      for (let i = 0; i < count; i++) { const a = at((i * 2 * Math.PI) / count), b = at(((i + 1) * 2 * Math.PI) / count); way[i + 1] = way[i] + Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }
      const turns = Math.round(way[count] / pitch);
      return (x0, y0, z0) => {
        const [x, y, z] = frame.map((v) => v[0] * x0 + v[1] * y0 + v[2] * z0), close = (p) => x * p[0] + y * p[1] + z * p[2];
        // The closest place of the seam: among a few, then between them.
        let t = 0, near = -1;
        for (let i = 0; i < 64; i++) { const d = close(posts[i]); if (d > near) (near = d), (t = (i * Math.PI) / 32); }
        if (near > 0.93) for (let by = Math.PI / 64; by > 0.0008; by /= 2) for (const way of [-by, by]) { const d = close(at(t + way)); if (d > near) { near = d; t += way; break; } }
        const away = Math.acos(Math.min(1, near));
        const skin = n(2.4 * x + 5, 2.4 * y + 5, 2.4 * z + 5), pore = m(64 * x + 90, 64 * y + 90, 64 * z + 90) - 0.5, tone = 240 + 10 * (skin - 0.5) + 7 * pore, leather = [tone, tone - 4, tone - 14];
        if (calm) return [...mix(leather, [190, 38, 50], 1 - step(0.075, 0.12, away)), 0.5, 0.5, 0];
        const turn = ((((t / (2 * Math.PI)) % 1) + 1) % 1) * count, k = Math.min(count - 1, Math.floor(turn)), s = ((way[k] + (way[k + 1] - way[k]) * (turn - k)) / way[count]) * turns,
          lean = s + away * 4.6, one = Math.abs(lean - Math.round(lean)) * pitch, stitch = (1 - step(0.011, 0.016, one)) * (1 - step(0.094, 0.1, away)) * step(0.004, 0.009, away),
          fold = 1 - step(0.004, 0.012, away), hole = 1 - step(0.008, 0.014, Math.hypot(one, away - 0.1)), swell = 0.05 * (1 - step(0.02, 0.2, away));
        return [...mix(mix(leather, [120, 108, 96], Math.max(0.8 * fold, 0.7 * hole)), [194, 34, 47], stitch), 0.5 + swell + 0.03 * pore + 0.16 * stitch - 0.25 * Math.max(fold * (1 - stitch), hole), 0.5 + 0.12 * pore + 0.1 * stitch, 0];
      };
    },
  },
  glace: {
    ages: { soft: 0.12, chip: [246, 244, 238], tan: 0.2 },
    cut: "#5f8fa6", lip: "#ffffff", clear: true,
    at: ({ n, m, random }) => {
      // Flat cracks right through the block, each one stopping somewhere.
      const planes = Array.from({ length: 11 }, () => {
        const v = [random() - 0.5, random() - 0.5, random() - 0.5], l = Math.hypot(...v) || 1;
        return [...v.map((k) => k / l), 1.3 * (random() - 0.5), 10 * random()];
      });
      return (x, y, z) => {
        const bend = 0.16 * (n(3 * x + 5, 3 * y + 5, 3 * z + 5) - 0.5) + 0.05 * (m(11 * x, 11 * y, 11 * z) - 0.5);
        let split = 0, veil = 0;
        for (const [a, b, c, far, s] of planes) {
          const d = a * x + b * y + c * z - far + bend;
          if (d > 0.3 || d < -0.03) continue;
          const here = step(0.42, 0.6, n(1.5 * x + s, 1.5 * y + s, 1.5 * z + s));
          split = Math.max(split, here * (1 - step(0, 0.016, Math.abs(d))));
          // The face of the crack seen through the ice, on one side only.
          if (d > 0) veil = Math.max(veil, here * (1 - d / 0.3) * (0.5 + 0.5 * m(8 * x, 8 * y, 8 * z)));
        }
        const heart = step(0.45, 0.8, 0.7 * n(2 * x + 7, 2 * y + 7, 2 * z + 7) + 0.3 * m(9 * x, 9 * y, 9 * z)),
          bubble = step(0.8, 0.86, m(30 * x, 30 * y, 30 * z)) * step(0.4, 0.6, n(3 * x, 3 * y, 3 * z));
        let c = mix([134, 178, 190], [222, 236, 239], 0.8 * heart);
        c = mix(c, [246, 252, 252], Math.max(0.95 * split, 0.6 * veil, 0.6 * bubble));
        return [...c, 0.5 - 0.15 * split, 0.05 + 0.3 * split + 0.15 * heart, 0];
      };
    },
  },
};
// The three pictures of a boule: color, relief, finish (roughness in green, metalness in blue).
export function paintMatter(id, contexts, noise, random, far = false) {
  const { width: W, height: H } = contexts[0].canvas,
    at = matters[id].at({ n: noise(1), m: noise(2), crack: cells(random), random, far }),
    images = contexts.map((c) => c.createImageData(W, H)),
    [colour, relief, shine] = images.map((i) => i.data);
  for (let v = 0, o = 0; v < H; v++) {
    const down = ((v + 0.5) * Math.PI) / H, y = Math.cos(down), ring = Math.sin(down);
    for (let u = 0; u < W; u++, o += 4) {
      const turn = ((u + 0.5) * 2 * Math.PI) / W,
        [r, g, b, high, rough, metal] = at(-Math.cos(turn) * ring, y, Math.sin(turn) * ring);
      colour[o] = r; colour[o + 1] = g; colour[o + 2] = b;
      relief[o] = relief[o + 1] = relief[o + 2] = 255 * high;
      shine[o + 1] = 255 * rough; shine[o + 2] = 255 * metal;
      colour[o + 3] = relief[o + 3] = shine[o + 3] = 255;
    }
  }
  contexts.forEach((c, i) => c.putImageData(images[i], 0, 0));
}
