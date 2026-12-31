// Paints a model of lib/garde-robe-bas.mjs on the pattern of its cut, in the browser: nothing to download for one more model.
// Each leg is one piece, opened between the legs: its side seam is in the middle, straight. `reperes`: where that seam is on the
// sheet, where the ground is, and which way the back of the leg goes.
import { drawBrand } from "./marques-habits.mjs";
import { federation } from "./federation.mjs";
import { flowers, font, sheet } from "./peinture-habit.js";

const legs = { g: "jambe_g", d: "jambe_d" };
// `choix`: the colour the player picked. `mirror`: for someone drawn the other way round, whose words must still be read.
export function paintBottom({ model, cut, size, choix, mirror = false }) {
  const { patron: { cote, boites, reperes }, masks, shade } = cut,
    canvas = sheet(size),
    c = canvas.getContext("2d"),
    m = size / cote,
    ink = (colour) => (colour === "choix" ? choix : colour),
    // `draw` in metres: across from the side seam towards the back, up from the ground.
    leg = (side, draw, turned = true) => {
      const [x, y, w, h] = boites[legs[side]],
        [u, floor, back] = reperes[legs[side]];
      c.save();
      c.setTransform(m, 0, 0, -m, 0, size);
      c.beginPath();
      c.rect(x - 0.008, y - 0.008, w + 0.016, h + 0.016);
      c.clip();
      c.translate(u, floor);
      if (turned) c.scale(back, 1);
      draw({ back, w, low: y - floor, high: y + h - floor });
      c.restore();
    },
    both = (draw) => {
      for (const side of ["g", "d"]) leg(side, draw);
    },
    // Upright, read from outside.
    stamp = (side, a, z, draw) =>
      leg(side, ({ back }) => {
        c.translate(a * back, z);
        c.scale(mirror ? -1 : 1, -1);
        draw();
      }, false),
    // On the same leg of the person seen, whichever way he is drawn.
    own = (side) => (mirror ? { g: "d", d: "g" }[side] : side),
    line = (points, large, colour) => {
      c.beginPath();
      for (const [a, z] of points) c.lineTo(a, z);
      c.lineWidth = large;
      c.strokeStyle = ink(colour);
      c.stroke();
    },
    // Always the same draws.
    draws = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647;
  const layers = {
    // Bands along the side seam, one next to the other.
    bandes({ teintes, large, vide }) {
      both(({ low, high }) =>
        teintes.forEach((colour, i) => {
          c.fillStyle = ink(colour);
          c.fillRect((i - teintes.length / 2) * (large + vide) + vide / 2, low - 0.02, large, high - low + 0.04);
        }),
      );
    },
    cote({ teinte, large, a = 0 }) {
      both(({ low, high }) => {
        c.fillStyle = ink(teinte);
        c.fillRect(a - large / 2, low - 0.02, large, high - low + 0.04);
      });
    },
    passepoil({ teinte, a, z0, z1, large }) {
      both(() => line([[a + 0.02, z0], [a, z0 + 0.05], [a, z1]], large, teinte));
    },
    // Slanted bars at the bottom of the leg, on its side.
    chevrons({ teintes, z, haut, pas }) {
      both(() =>
        teintes.forEach((colour, i) => {
          const at = z - i * pas;
          c.fillStyle = ink(colour);
          c.beginPath();
          c.moveTo(-0.045, at);
          c.lineTo(0.045, at + 0.05);
          c.lineTo(0.045, at + 0.05 + haut);
          c.lineTo(-0.045, at + haut);
          c.fill();
        }),
      );
    },
    // A sharp panel from the knee down, and its shade.
    eclair({ teinte, ombre }) {
      both(() => {
        for (const [colour, d] of [[ombre, 0.03], [teinte, 0]]) {
          c.fillStyle = ink(colour);
          c.beginPath();
          for (const [a, z] of [[-0.004, 0.66], [-0.1 - d, 0.5], [-0.045 - d, 0.42], [-0.1 - d, 0.3], [0.012, 0.13], [0.012 + d, 0.3], [0.03 + d, 0.44], [0.01 + d, 0.56]]) c.lineTo(a, z);
          c.fill();
        }
        line([[-0.004, 1.1], [-0.004, 0.62]], 0.006, teinte);
      });
    },
    // Worn cloth: paler on the front of the thigh and on the knee, white threads along the seams.
    delave() {
      const draw = draws(29);
      both(() => {
        for (const [a, z, wide, tall, force] of [[-0.15, 0.7, 0.09, 0.2, 0.34], [-0.15, 0.47, 0.085, 0.1, 0.22], [0.15, 0.82, 0.08, 0.1, 0.2], [0.14, 0.36, 0.07, 0.14, 0.12]]) {
          c.save();
          c.translate(a, z);
          c.scale(wide, tall);
          const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
          g.addColorStop(0, `rgba(255,255,255,${force})`);
          g.addColorStop(1, "rgba(255,255,255,0)");
          c.fillStyle = g;
          c.fillRect(-1, -1, 2, 2);
          c.restore();
        }
        for (let i = 0; i < 1500; i++) {
          c.globalAlpha = 0.05 + 0.1 * draw();
          c.fillStyle = draw() < 0.6 ? "#fff" : "#0b1220";
          c.fillRect(draw() * 0.72 - 0.36, draw() * 1.0, 0.0012, 0.01 + 0.03 * draw());
        }
        c.globalAlpha = 1;
      });
    },
    // The visible thread of a pair of jeans.
    surpiqures({ teinte }) {
      both(({ high }) => {
        c.setLineDash([0.0032, 0.0016]);
        for (const d of [0.004, 0.0085]) line([[d, 1.1], [d, 0]], 0.0013, teinte);
        for (const d of [0.005, 0.01]) line([[-0.105 + d, high - 0.035], [-0.012 + d, high - 0.165]], 0.0013, teinte);
        for (const d of [0.0035, 0.0085]) c.strokeRect(0.085 + d, high - 0.215 + d, 0.12 - 2 * d, 0.13 - 2 * d);
        line([[0.09, high - 0.15], [0.145, high - 0.175], [0.2, high - 0.15]], 0.0014, teinte);
        line([[0.09, high - 0.157], [0.145, high - 0.182], [0.2, high - 0.157]], 0.0014, teinte);
        line([[-0.4, 0.116], [0.4, 0.116]], 0.0013, teinte);
        c.setLineDash([]);
      });
    },
    // Threads of linen, thick then thin, both ways.
    flammes() {
      const draw = draws(53);
      both(() => {
        for (let i = 0; i < 1900; i++) {
          c.globalAlpha = 0.04 + 0.09 * draw();
          c.fillStyle = draw() < 0.55 ? "#fff" : "#2a2116";
          const long = 0.012 + 0.05 * draw();
          if (draw() < 0.5) c.fillRect(draw() * 0.72 - 0.36, draw() * 1.0, 0.0011, long);
          else c.fillRect(draw() * 0.72 - 0.36, draw() * 1.0, long, 0.0011);
        }
        c.globalAlpha = 1;
      });
    },
    // The ironed crease of the front.
    pli() {
      both(() => {
        line([[-0.155, 0.85], [-0.145, 0.07]], 0.0022, "#ffffff38");
        line([[-0.152, 0.85], [-0.142, 0.07]], 0.0018, "#00000024");
      });
    },
    cotele({ pas }) {
      both(({ low, high }) => {
        for (let a = -0.38; a < 0.38; a += pas) {
          c.fillStyle = "#0000003d";
          c.fillRect(a, low - 0.02, pas * 0.34, high - low + 0.04);
          c.fillStyle = "#ffffff1f";
          c.fillRect(a + pas * 0.52, low - 0.02, pas * 0.28, high - low + 0.04);
        }
      });
    },
    // Rings all the way round. `bandes`: [from, height, colour], counted up from the hem.
    anneaux({ bandes }) {
      both(({ low }) => { for (const [z, haut, colour] of bandes) { c.fillStyle = ink(colour); c.fillRect(-0.5, low + z, 1, haut); } });
    },
    // Upright stripes, all around. `part`: how much of each step they take.
    rayures({ teinte, pas, part }) {
      both(({ low, high }) => {
        c.fillStyle = ink(teinte);
        for (let k = -24; k <= 24; k++) c.fillRect((k - part / 2) * pas, low - 0.02, part * pas, high - low + 0.04);
      });
    },
    // Mixed threads, pale and dark.
    chine() {
      const draw = draws(71);
      both(() => {
        for (let i = 0; i < 2600; i++) {
          c.globalAlpha = 0.05 + 0.1 * draw();
          c.fillStyle = draw() < 0.5 ? "#fff" : "#0b1220";
          c.fillRect(draw() * 0.8 - 0.4, draw() * 1.05, 0.0013, 0.005 + 0.014 * draw());
        }
        c.globalAlpha = 1;
      });
    },
    // Houndstooth: a square with a tooth on two of its corners.
    pied_de_poule({ teinte, pas }) {
      both(({ low, high }) => {
        const h = pas / 2;
        c.fillStyle = ink(teinte);
        c.beginPath();
        for (let x = -24; x < 24; x++)
          for (let z = low - pas; z < high + pas; z += pas) {
            const a = x * pas;
            c.rect(a, z, h, h);
            for (const [p, q] of [[a + h, z], [a, z + h]]) {
              c.moveTo(p, q);
              c.lineTo(p + h / 2, q);
              c.lineTo(p, q + h / 2);
              c.closePath();
              c.moveTo(p + h, q);
              c.lineTo(p + h, q + h / 2);
              c.lineTo(p + h / 2, q + h);
              c.lineTo(p, q + h);
              c.closePath();
            }
          }
        c.fill();
      });
    },
    // Drops of paint, more on the thighs, some of them running.
    taches({ teintes }) {
      const draw = draws(83);
      both(() => {
        for (let i = 0; i < 95; i++) {
          const a = draw() * 0.7 - 0.35, z = 0.1 + 0.85 * Math.sqrt(draw()), big = draw() ** 3, r = 0.002 + 0.02 * big;
          c.fillStyle = ink(teintes[Math.floor(draw() * teintes.length)]);
          c.globalAlpha = 0.92;
          c.beginPath();
          for (let k = 0; k < 14; k++) { const q = r * (0.88 + 0.22 * draw()), t = (k / 14) * 2 * Math.PI; c.lineTo(a + q * Math.cos(t), z + q * Math.sin(t)); }
          c.closePath();
          c.fill();
          if (big > 0.35) c.fillRect(a - 0.0018, z - r - 0.03 * draw(), 0.0036, r + 0.03 * draw());
        }
        c.globalAlpha = 1;
      });
    },
    // Woodland shapes, laid one over the other.
    camouflage({ teintes }) {
      const draw = draws(37);
      both(() =>
        teintes.forEach((colour, n) => {
          c.fillStyle = ink(colour);
          for (let i = 0; i < 70 - 12 * n; i++) {
            const a = draw() * 0.8 - 0.4, z = draw() * 1.1, wide = 0.02 + 0.035 * draw(), tall = wide * (0.35 + 0.3 * draw()), lean = draw() * 0.9 - 0.45;
            c.beginPath();
            for (let k = 0; k < 11; k++) {
              const t = (k / 11) * 2 * Math.PI, q = 0.6 + 0.7 * draw(), x = q * wide * Math.cos(t), y = q * tall * Math.sin(t);
              c.lineTo(a + x - lean * y, z + y + lean * x);
            }
            c.closePath();
            c.lineJoin = "round";
            c.lineWidth = 0.008;
            c.strokeStyle = c.fillStyle;
            c.stroke();
            c.fill();
          }
        }),
      );
    },
    // Patches sewn by hand. `pieces`: [leg, a, height, wide, tall, colour, kind].
    pieces({ pieces }) {
      for (const [jambe, a, z, wide, tall, colour, kind] of pieces)
        leg(own(jambe), () => {
          c.translate(a, z);
          c.rotate(0.05 + a * 0.4);
          c.fillStyle = "#00000040";
          c.fillRect(-wide / 2 - 0.002, -tall / 2 - 0.003, wide + 0.004, tall + 0.004);
          c.fillStyle = ink(colour);
          c.fillRect(-wide / 2, -tall / 2, wide, tall);
          if (kind === "carreaux") {
            c.fillStyle = "#0000004d";
            for (let k = 0; k < 4; k++) { c.fillRect(-wide / 2 + (k + 0.25) * wide / 4, -tall / 2, wide / 9, tall); c.fillRect(-wide / 2, -tall / 2 + (k + 0.25) * tall / 4, wide, tall / 9); }
          }
          c.strokeStyle = "#f3eee0";
          c.lineWidth = 0.0016;
          c.setLineDash([0.006, 0.004]);
          c.strokeRect(-wide / 2 + 0.005, -tall / 2 + 0.005, wide - 0.01, tall - 0.01);
          c.setLineDash([]);
        });
    },
    // A tartan: wide bands both ways, darker where they cross, and a thin bright line.
    ecossais({ teintes: [wide, dark, bright], pas }) {
      both(({ low, high }) => {
        for (const [colour, from, part, force] of [[wide, 0, 0.42, 0.6], [dark, 0.08, 0.09, 0.7], [dark, 0.25, 0.09, 0.7], [bright, 0.7, 0.035, 0.85]]) {
          c.fillStyle = colour;
          c.globalAlpha = force;
          for (let k = -6; k < 6; k++) c.fillRect((k + from) * pas, low - 0.02, part * pas, high - low + 0.04);
          for (let k = 0; k < 8; k++) c.fillRect(-0.5, low + (k + from) * pas, 1, part * pas);
        }
        c.globalAlpha = 1;
      });
    },
    // Ironed pleats, all turned the same way.
    plis({ pas, haut = 0.1 }) {
      both(({ low, high }) => {
        for (let a = -8 * pas; a < 8 * pas; a += pas) {
          const g = c.createLinearGradient(a, 0, a + pas * 0.4, 0);
          g.addColorStop(0, "#0000006b");
          g.addColorStop(1, "#00000000");
          c.fillStyle = g;
          c.fillRect(a, low - 0.02, pas * 0.4, high - low + 0.02 - haut);
          c.fillStyle = "#ffffff2e";
          c.fillRect(a - 0.0016, low - 0.02, 0.0016, high - low + 0.02 - haut);
        }
      });
    },
    // A turned-up hem, with a ribbon at its edge.
    revers({ teintes }) {
      both(({ low }) => {
        c.fillStyle = "#00000014";
        c.fillRect(-0.5, low - 0.02, 1, 0.052);
        teintes.forEach((colour, i) => {
          c.fillStyle = ink(colour);
          c.fillRect(-0.5, low + 0.033 + i * 0.0036, 1, 0.0036);
        });
      });
    },
    vague({ teinte, ombre }) {
      both(({ low }) => {
        for (const [k, colour, alpha] of [[0.05, ombre, 0.35], [0.028, ombre, 0.8], [0, teinte, 1]]) {
          c.beginPath();
          c.moveTo(-0.5, low - 0.1);
          for (let a = -0.5; a <= 0.5; a += 0.008) c.lineTo(a, low + 0.045 + k + 0.024 * Math.sin(11 * a + 7 * k + 0.4) + 0.01 * Math.sin(27 * a));
          c.lineTo(0.5, low - 0.1);
          c.globalAlpha = alpha;
          c.fillStyle = ink(colour);
          c.fill();
        }
        c.globalAlpha = 1;
      });
    },
    fleurs(how) {
      for (const side of ["g", "d"]) leg(side, ({ low, high, w }) => flowers(c, { ...how, n: side === "g" ? 97 : 211 }, -w / 2, low, w, high - low));
    },
    logo({ marque, jambe, a, z, large, teinte }) {
      stamp(own(jambe), a, z, () => drawBrand(c, marque, large, teinte && ink(teinte)));
    },
    ecusson({ jambe, a, z, large }) {
      stamp(own(jambe), a, z, () => federation(c, 0, 0, large));
    },
    etiquette({ a, z }) {
      stamp(own("d"), a, z, () => {
        c.fillStyle = "#15171c";
        c.fillRect(-0.011, -0.006, 0.022, 0.012);
        drawBrand(c, "shiltonton", 0.019, blanc);
      });
    },
    mots({ texte, jambe, a, z, large, teinte }) {
      stamp(own(jambe), a, z, () => {
        c.font = `100px ${font}`;
        const k = large / c.measureText(texte).width;
        c.scale(k, k);
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillStyle = ink(teinte);
        c.fillText(texte, 0, 0);
      });
    },
  };
  c.fillStyle = ink(model.fond);
  c.fillRect(0, 0, size, size);
  // Whole colours through the masks of the cut, under what is printed.
  for (const [mask, colour] of [[masks[1], model.poche], [masks[2], model.pressions]]) {
    if (!mask || !colour) continue;
    const one = sheet(size),
      o = one.getContext("2d");
    o.drawImage(mask, 0, 0, size, size);
    o.globalCompositeOperation = "source-in";
    o.fillStyle = ink(colour);
    o.fillRect(0, 0, size, size);
    c.drawImage(one, 0, 0);
  }
  for (const [kind, how] of model.couches ?? []) layers[kind](how);
  // The ribs of the ankle stay plain.
  if (model.bords && model.coupe === "jogging") {
    const one = sheet(size),
      o = one.getContext("2d");
    o.drawImage(masks[0], 0, 0, size, size);
    o.globalCompositeOperation = "source-in";
    o.fillStyle = ink(model.bords);
    o.fillRect(0, 0, size, size);
    c.drawImage(one, 0, 0);
  }
  // The little shorts sewn under a skirt.
  for (const side of ["dessous_g", "dessous_d"]) {
    if (!boites[side]) continue;
    const [x, y, w, h] = boites[side];
    c.fillStyle = model.dessous ?? "#22252b";
    c.fillRect((x - 0.01) * m, size - (y + h + 0.01) * m, (w + 0.02) * m, (h + 0.02) * m);
  }
  // The shade of the seams, over everything.
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = "multiply";
  c.drawImage(shade, 0, 0, size, size);
  return canvas;
}
const blanc = "#f6f5f1";
