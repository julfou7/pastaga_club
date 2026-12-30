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
// Each one gives, for a point of the boule: color (0 to 255), relief (0.5 is the surface), roughness, metalness.
// `cut`, `lip`: bottom and lit edge of the engraving. `mark`, `plate`, `hollow`: for the workshop, see lib/gravure.js.
export const matters = {
  brosse: {
    cut: "#25272a", lip: "#ffffff", mark: "#141619",
    at: ({ n, m }) => (x, y, z) => {
      // Brushed on a lathe: long strokes all around a slanting axis.
      const far = 0.62 * x + 0.72 * y + 0.31 * z, a = Math.atan2(0.76 * x - 0.65 * y, 0.95 * z - 0.2 * x - 0.23 * y),
        s = m(far * 150 + 200, a * 1.3 + 9, 3) + 0.7 * n(far * 62 + 80, a * 0.8 + 9, 7) - 0.85,
        c = 196 + 62 * s;
      return [c, c, c - 2, 0.5 + 0.05 * s, 0.34 + 0.2 * s, 1];
    },
  },
  mat: {
    cut: "#d9d6cf", lip: "#000000", mark: "#e9e6df", hollow: "#a3a6ab",
    at: ({ n, m }) => (x, y, z) => {
      const s = m(70 * x + 90, 70 * y + 90, 70 * z + 90) - 0.5, c = 25 + 7 * s + 6 * n(2 * x + 5, 2 * y + 5, 2 * z + 5);
      return [c, c, c + 1, 0.5 + 0.04 * s, 0.58 + 0.1 * s, 0.55];
    },
  },
  cloutee: {
    cut: "#2a1a08", lip: "#ffe9b0", mark: "#2a1a08", plate: ["#c89a3f", 1],
    at: ({ n, m }) => {
      // Nail heads side by side over a wooden ball, as before steel.
      const nails = Array.from({ length: 230 }, (_, i) => {
        const y = 1 - (2 * i + 1) / 230, r = Math.sqrt(1 - y * y), a = i * Math.PI * (3 - Math.sqrt(5));
        return [r * Math.cos(a), y, r * Math.sin(a)];
      });
      return (x, y, z) => {
        let near = -1, which = 0;
        for (let i = 0; i < nails.length; i++) {
          const p = nails[i], d = x * p[0] + y * p[1] + z * p[2];
          if (d > near) (near = d), (which = i);
        }
        const a = Math.acos(Math.min(1, near)), head = 1 - step(0.081, 0.09, a), foot = 1 - step(0.09, 0.108, a),
          far = 17 * Math.hypot(x, z) + 5 * n(1.4 * x + 5, 1.4 * y + 5, 1.4 * z + 5), pore = m(60 * x + 90, 9 * y + 90, 60 * z + 90),
          wood = (0.86 + 0.14 * Math.sin(2.4 * far) - 0.22 * pore) * (1 - 0.75 * (foot - head)), tone = 0.82 + 0.3 * ((which * 0.618) % 1);
        return [
          ...mix([112 * wood, 60 * wood, 26 * wood], [205 * tone, 158 * tone, 74 * tone], head),
          0.34 + 0.03 * pore + head * (0.16 + 0.34 * Math.sqrt(Math.max(0, 1 - (a / 0.09) ** 2)) - 0.03 * pore),
          0.45 + head * (0.12 * pore - 0.15), head,
        ];
      };
    },
  },
  damas: {
    cut: "#0c0d0f", lip: "#f4f6f8", mark: "#0c0d0f", plate: ["#c6c9ce", 1],
    at: ({ n, m }) => (x, y, z) => {
      const bend = 2.6 * n(2 * x + 5, 2 * y + 5, 2 * z + 5) + 0.9 * m(5 * x + 5, 5 * y + 5, 5 * z + 5) + 0.6 * y,
        wave = 0.5 + 0.5 * Math.sin(25 * bend),
        t = step(0.25, 0.75, wave) * (0.86 + 0.14 * n(30 * x, 30 * y, 30 * z));
      return [...mix([52, 55, 62], [214, 219, 224], t), 0.44 + 0.1 * t, 0.42 - 0.2 * t, 1];
    },
  },
  laiton: {
    cut: "#2f1d0b", lip: "#ffe2a0",
    at: ({ n, m }) => (x, y, z) => {
      const big = 0.65 * n(2.2 * x + 5, 2.2 * y + 5, 2.2 * z + 5) + 0.35 * m(7 * x + 5, 7 * y + 5, 7 * z + 5),
        fine = m(24 * x, 24 * y, 24 * z),
        old = step(0.4, 0.68, big + 0.16 * (fine - 0.5)),
        green = step(0.56, 0.82, big + 0.42 * (fine - 0.5)),
        c = mix(mix([222, 170, 84], [104, 66, 30], old), [104, 140, 116], 0.7 * green);
      return [...c, 0.5 - 0.05 * old + 0.05 * green * fine, 0.24 + 0.3 * old + 0.25 * green, 1 - 0.25 * old - 0.55 * green];
    },
  },
  olivier: {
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
    cut: "#4a4744", lip: "#ffffff",
    at: ({ n, m }) => (x, y, z) => {
      // Veins all run the same way, broken and bent by the noise, and fade out here and there.
      const bend = 1.5 * n(1.8 * x + 5, 1.8 * y + 5, 1.8 * z + 5) + 0.5 * m(4.5 * x + 5, 4.5 * y + 5, 4.5 * z + 5) + 0.16 * n(13 * x, 13 * y, 13 * z),
        way = 0.7 * x + 0.6 * y - 0.4 * z,
        ridge = (f, s) => 1 - Math.abs(Math.sin(f * way + 3.2 * bend + s)),
        here = step(0.25, 0.55, n(1.9 * x + 8, 1.9 * y + 3, 1.9 * z + 6)),
        vein = step(0.8, 1, ridge(2.7, 0)) * (0.35 + 0.65 * here),
        halo = step(0.45, 1, ridge(2.7, 0)) * here,
        thin = step(0.93, 1, ridge(7, 1.7)) * (1 - 0.7 * here),
        c = mix([247, 244, 239], [186, 187, 191], 0.7 * halo);
      return [...mix(c, [82, 84, 92], Math.min(0.88, 0.85 * vein + 0.38 * thin)), 0.5, 0.1, 0];
    },
  },
  lave: {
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
  glace: {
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
export function paintMatter(id, contexts, noise, random) {
  const { width: W, height: H } = contexts[0].canvas,
    at = matters[id].at({ n: noise(1), m: noise(2), crack: cells(random), random }),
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
