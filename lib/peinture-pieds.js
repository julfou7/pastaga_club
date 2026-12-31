// Paints a model of lib/garde-robe-pieds.mjs on the pattern of its shape, in the browser: nothing to download for one more model.
// The right foot is at the bottom of the sheet, the left one above, with the same places. Around a shoe, the sheet goes from the
// heel to the toes by the inside, then back by the outside. Metres, y upwards.
import { drawBrand } from "./marques-habits.mjs";
import { federation } from "./federation.mjs";
import * as prints from "./motifs.mjs";
import { sheet } from "./peinture-habit.js";

function desk({ cut, size, choix, mirror }) {
  const canvas = sheet(size),
    c = canvas.getContext("2d"),
    m = size / cut.patron.cote,
    ink = (colour) => (colour === "choix" ? choix : colour),
    // Seen from outside, the right foot is painted the other way round, and so is everything for someone drawn that way.
    way = (left) => (left === !mirror ? 1 : -1);
  // `draw` with 0, 0 at the bottom left of a box.
  const box = ([x, y, w, h], up, draw) => {
    c.save();
    c.setTransform(m, 0, 0, -m, 0, size);
    c.translate(x, y + up);
    c.beginPath();
    c.rect(-0.004, -0.004, w + 0.008, h + 0.008);
    c.clip();
    draw(w, h);
    c.restore();
  };
  // Upright, read from outside.
  const upright = (x, y, left, draw) => {
    c.save();
    c.translate(x, y);
    c.scale(way(left), -1);
    draw();
    c.restore();
  };
  const fill = (colour, x, y, w, h) => {
    c.fillStyle = ink(colour);
    c.fillRect(x, y, w, h);
  };
  const line = (points, large, colour) => {
    c.beginPath();
    for (const [x, y] of points) c.lineTo(x, y);
    c.lineWidth = large;
    c.strokeStyle = ink(colour);
    c.stroke();
  };
  return { canvas, c, ink, box, upright, fill, line };
}
// Always the same draws.
const draws = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647;

// `sock`: the colour of the sock that shows in an open shoe. `choix`: the colour the player picked. `mirror`: for someone drawn
// the other way round, whose words must still be read.
export function paintShoes({ model, cut, size, choix, sock = "#ece8dc", mirror = false }) {
  const { patron: { boites, reperes }, masks, shade } = cut,
    { canvas, c, ink, box, upright, fill, line } = desk({ cut, size, choix, mirror }),
    [x0] = boites.tige,
    open = ["claquette", "sandale"].includes(model.coupe),
    feet = [[0, false], [reperes.etage, true]],
    // Both sides of both shoes. `draw` with the middle of the side at 0, 0, x towards the toes.
    sides = (draw, only) => {
      for (const [up, left] of feet)
        for (const side of only ?? ["dehors", "dedans"])
          box(boites.tige, up, () => {
            c.translate(reperes[side] - x0, 0);
            const toes = side === "dehors" ? -1 : 1;
            draw({ toes, left, side });
          });
    },
    around = (draw) => {
      for (const [up, left] of feet) box(boites.tige, up, (w, h) => draw(w, h, left));
    },
    straps = (draw) => {
      for (const [up, left] of feet) box(boites.bride, up, (w, h) => draw(w, h, left));
    };
  const layers = {
    logo({ marque, a, z, large, teinte }) {
      sides(({ toes, left }) => upright(a * toes, z, left, () => drawBrand(c, marque, large, teinte && ink(teinte))), ["dehors"]);
    },
    ecusson({ a, z, large }) {
      sides(({ toes, left }) => upright(a * toes, z, left, () => federation(c, 0, 0, large)), ["dehors"]);
    },
    // Slanted bands on the sides, or straight ones across the strap of a slide.
    bandes({ teintes, large, vide, a = 0, bride }) {
      const all = teintes.length * large + (teintes.length - 1) * vide;
      if (bride) return straps((w, h) => teintes.forEach((colour, i) => fill(colour, w * 0.32 - all / 2 + i * (large + vide), 0, large, h)));
      sides(({ toes }) =>
        teintes.forEach((colour, i) => {
          const x = a - all / 2 + i * (large + vide);
          c.fillStyle = ink(colour);
          c.beginPath();
          for (const [u, z] of [[x + 0.014, 0], [x + large + 0.014, 0], [x + large - 0.016, 0.075], [x - 0.016, 0.075]]) c.lineTo(u * toes, z);
          c.fill();
        }),
      );
    },
    eclair({ teinte }) {
      sides(({ toes }) => {
        c.fillStyle = ink(teinte);
        c.beginPath();
        for (const [a, z] of [[-0.09, 0], [-0.02, 0.022], [-0.012, 0.012], [0.085, 0.03], [0.012, 0.004], [0.004, 0.013], [-0.03, 0]]) c.lineTo(a * toes, z);
        c.fill();
      });
    },
    vague({ teintes }) {
      around((w) => {
        teintes.forEach((colour, k) => {
          c.beginPath();
          c.moveTo(0, -0.01);
          for (let x = 0; x <= w + 0.004; x += 0.004) c.lineTo(x, 0.024 - k * 0.011 + 0.008 * Math.sin((x / w) * 6 * Math.PI + k));
          c.lineTo(w, -0.01);
          c.fillStyle = ink(colour);
          c.fill();
        });
      });
    },
    rayures({ teintes, large, pas }) {
      around((w, h) => {
        const n = Math.round(w / pas);
        for (let i = 0; i < n; i++) fill(teintes[i % teintes.length], (i * w) / n, 0, large, h);
      });
    },
    carreaux({ teintes: [dark, light] }) {
      around((w, h) => {
        const pas = w / 22;
        c.globalAlpha = 0.5;
        for (let i = 0; i < 22; i++) fill(dark, i * pas, 0, pas * 0.45, h);
        for (let y = 0.006; y < h; y += pas) fill(dark, 0, y, w, pas * 0.45);
        c.globalAlpha = 0.75;
        for (let i = 0; i < 22; i++) fill(light, (i + 0.7) * pas, 0, 0.0016, h);
        for (let y = 0.006; y < h; y += pas) fill(light, 0, y + pas * 0.7, w, 0.0016);
        c.globalAlpha = 1;
      });
    },
    // A print of lib/motifs.mjs, under the sewn pieces, or over everything: paint does not choose.
    imprime: ({ motif, ...how }) => around((w, h) => prints[motif](c, how, 0, 0, w, h)),
    // The round patch of a high shoe: a boule and its grooves, on the ankle.
    pastille({ a, z, r }) {
      sides(({ toes }) => {
        c.translate(a * toes, z);
        for (const [k, colour] of [[1, ivory], [0.88, "#25304f"], [0.6, ivory]]) {
          c.beginPath();
          c.arc(0, 0, r * k, 0, 7);
          c.fillStyle = colour;
          c.fill();
        }
        c.beginPath();
        c.arc(0, 0, r * 0.6, 0, 7);
        c.clip();
        for (const d of [-0.9, -0.55]) {
          c.beginPath();
          c.arc(d * r, d * r * 0.6, r * 0.95, 0, 7);
          c.lineWidth = r * 0.1;
          c.strokeStyle = "#25304f";
          c.stroke();
        }
      });
    },
    // The tab at the back of the heel, on the seam of the sheet.
    patte({ teinte }) {
      around((w) => {
        for (const x of [0, w]) fill(teinte, x - 0.006, 0.05, 0.012, 0.018);
      });
    },
    // On the strap of a slide, on top of the foot, read by the one who looks at them.
    marque({ marque, large, teinte }) {
      straps((w, h, left) => {
        c.translate(w * 0.32, h / 2);
        c.rotate(Math.PI / 2);
        upright(0, 0, left, () => drawBrand(c, marque, large, teinte && ink(teinte)));
      });
    },
    // Years of sports halls: grey toes, rubbed edges, brown dust.
    usure() {
      const draw = draws(71);
      around((w) => {
        const toe = c.createRadialGradient(w / 2, 0.01, 0, w / 2, 0.01, 0.1);
        toe.addColorStop(0, "#5c50408c");
        toe.addColorStop(1, "#5c504000");
        fill(toe, w / 2 - 0.1, 0, 0.2, 0.12);
        const low = c.createLinearGradient(0, 0, 0, 0.03);
        low.addColorStop(0, "#6e5a3f80");
        low.addColorStop(1, "#6e5a3f00");
        fill(low, 0, 0, w, 0.03);
        for (let i = 0; i < 260; i++) {
          c.globalAlpha = 0.08 + 0.2 * draw();
          const x = w / 2 + (draw() + draw() - 1) * 0.2,
            z = draw() * draw() * 0.09;
          line([[x, z], [x + 0.012 * (draw() - 0.5), z + 0.006 * (draw() - 0.3)]], 0.0009, draw() < 0.6 ? "#4c4438" : "#fffdf4");
        }
        c.globalAlpha = 1;
      });
    },
    // Polished leather: darker towards the toes and the heel.
    patine() {
      around((w, h) => {
        if (open) return;
        for (const [x, much] of [[w / 2, 0.42], [0, 0.3], [w, 0.3]]) {
          const g = c.createRadialGradient(x, 0.02, 0, x, 0.02, 0.12);
          g.addColorStop(0, `rgba(20,8,2,${much})`);
          g.addColorStop(1, "rgba(20,8,2,0)");
          fill(g, x - 0.13, 0, 0.26, h);
        }
      });
      straps((w, h) => {
        const g = c.createLinearGradient(0, 0, 0, h);
        for (const [at, much] of [[0, 0.3], [0.5, 0], [1, 0.3]]) g.addColorStop(at, `rgba(20,8,2,${much})`);
        fill(g, 0, 0, w, h);
      });
    },
  };
  for (const [up] of feet) {
    const all = (name, colour) => box(boites[name], up, (w, h) => fill(colour, -0.004, -0.004, w + 0.008, h + 0.008));
    // The foot in its sock is in the place of the upper in an open shoe, of the tongue in one without laces.
    all("tige", open ? sock : model.fond);
    all("flanc", model.semelle);
    all("langue", model.langue ?? sock);
    all("lacets", model.lacets ?? model.fond);
    all("doublure", model.doublure ?? model.fond);
    all("dessous", model.dessous);
    all("bride", model.bride ?? model.fond);
    if (model.lisere) box(boites.flanc, up, (w, h) => fill(model.lisere, 0, h * 0.56, w, h * 0.09));
  }
  // The pieces sewn on, through the masks of the shape.
  const piece = (mask, colour) => {
    if (!mask || !colour) return;
    const one = sheet(size),
      o = one.getContext("2d");
    // The picture of the masks is half a sheet, at the top of a square one.
    for (const y of [0, size / 2]) o.drawImage(mask, 0, 0, mask.width, mask.width / 2, 0, y, size, size / 2);
    o.globalCompositeOperation = "source-in";
    o.fillStyle = ink(colour);
    o.fillRect(0, 0, size, size);
    c.drawImage(one, 0, 0);
  };
  const under = ["rayures", "carreaux", "vague", "eclair", "bandes"];
  const isUnder = (kind, how) => under.includes(kind) || (kind === "imprime" && !how.dessus);
  for (const [kind, how] of model.couches) if (isUnder(kind, how)) layers[kind](how);
  piece(masks[0], model.bout);
  piece(masks[1], model.talon);
  piece(masks[2], model.boucle ?? model.oeillets);
  for (const [kind, how] of model.couches) if (!isUnder(kind, how)) layers[kind](how);
  c.globalCompositeOperation = "multiply";
  for (const y of [0, size / 2]) c.drawImage(shade, 0, y, size, size / 2);
  return canvas;
}
const ivory = "#f3eee0";

// Small drawings for the socks, 2 cm high at most, around 0, 0.
const blob = (c, colour, draw) => {
  c.fillStyle = colour;
  c.beginPath();
  draw();
  c.fill();
};
const motifs = {
  olive(c, [dark, light], n) {
    c.rotate(n % 2 ? 0.5 : -0.6);
    blob(c, light, () => c.ellipse(0.006, 0.0085, 0.0072, 0.0022, 0.6, 0, 7));
    blob(c, light, () => c.ellipse(-0.005, 0.009, 0.0062, 0.002, 2.4, 0, 7));
    blob(c, dark, () => c.ellipse(0, 0, 0.0056, 0.0078, 0, 0, 7));
    blob(c, "#b5402f", () => c.arc(0, -0.0055, 0.0016, 0, 7));
  },
  citron(c, [yellow, leaf], n) {
    c.rotate(n % 2 ? 0.7 : -0.5);
    blob(c, leaf, () => c.ellipse(0.005, 0.0098, 0.0062, 0.0024, 0.5, 0, 7));
    blob(c, yellow, () => c.ellipse(0, 0, 0.0066, 0.0084, 0, 0, 7));
    blob(c, yellow, () => c.ellipse(0, -0.0085, 0.002, 0.0026, 0, 0, 7));
  },
  boule(c, [steel, wood], n) {
    if (n % 2) return blob(c, wood, () => c.arc(0, 0, 0.0036, 0, 7));
    blob(c, steel, () => c.arc(0, 0, 0.0082, 0, 7));
    c.strokeStyle = "#59616a";
    c.lineWidth = 0.0009;
    for (const y of [-0.0022, 0.0022]) {
      c.beginPath();
      c.ellipse(0, y, 0.0078, 0.0024, 0, Math.PI, 2 * Math.PI);
      c.stroke();
    }
    blob(c, "#ffffffa0", () => c.arc(-0.003, 0.004, 0.0017, 0, 7));
  },
  cigale(c, [dark, wing]) {
    for (const s of [-1, 1]) blob(c, wing, () => c.ellipse(s * 0.0052, -0.004, 0.0038, 0.0115, s * 0.32, 0, 7));
    blob(c, dark, () => c.ellipse(0, -0.0015, 0.0036, 0.0095, 0, 0, 7));
    blob(c, dark, () => c.ellipse(0, 0.0085, 0.0058, 0.003, 0, 0, 7));
    for (const s of [-1, 1]) blob(c, "#a8493b", () => c.arc(s * 0.005, 0.0092, 0.0014, 0, 7));
  },
  sardine(c, [silver, back], n) {
    if (n % 2) c.scale(-1, 1);
    blob(c, silver, () => c.ellipse(0, 0, 0.0135, 0.0042, 0, 0, 7));
    blob(c, back, () => c.ellipse(0, 0.0012, 0.0128, 0.0026, 0, 0, Math.PI));
    blob(c, silver, () => [[0.011, 0], [0.0185, 0.0048], [0.0165, 0], [0.0185, -0.0048]].forEach(([x, y]) => c.lineTo(x, y)));
    blob(c, "#16233f", () => c.arc(-0.0095, 0.0006, 0.0011, 0, 7));
  },
};
export function paintSocks({ model, cut, size, choix, mirror = false }) {
  const { patron: { boites, reperes }, shade } = cut,
    { canvas, c, ink, box, upright, fill } = desk({ cut, size, choix, mirror });
  for (const [name, left] of [["droite", false], ["gauche", true]]) {
    const { fond, couches } = left && model.gauche ? model.gauche : model;
    box(boites[name], 0, (w, h) => {
      fill(fond, -0.004, -0.004, w + 0.008, h + 0.008);
      const outside = w * reperes.dehors,
        layers = {
          rayures({ teinte, large, pas, bas = Infinity }) {
            for (let y = h - 0.036 - large; y > -large && bas-- > 0; y -= pas) fill(teinte, 0, y, w, large);
          },
          anneau: ({ teinte, z, large }) => fill(teinte, 0, h - z - large, w, large),
          pois({ teinte }) {
            c.fillStyle = ink(teinte);
            for (let i = 0; i < 10; i++)
              for (let j = 0, y = h - 0.05; y > 0; y -= 0.026, j++) {
                c.beginPath();
                c.arc(((i + (j % 2) / 2) * w) / 10, y, 0.0062, 0, 7);
                c.fill();
              }
          },
          raies({ teinte, n }) {
            for (let i = 0; i < n; i++) fill(teinte, (i * w) / n, 0, w / n / 2, h);
          },
          damier({ teinte, n }) {
            const u = w / n;
            for (let j = 0, y = h - 0.036; y > 0; y -= u, j++) for (let i = j % 2; i < n; i += 2) fill(teinte, i * u, y - u, u, u);
          },
          // Mixed threads. `fort`: a thick wool.
          chine({ fort }) {
            const draw = draws(47);
            for (let i = 0; i < 1500; i++) {
              c.globalAlpha = (fort ? 0.2 : 0.09) + 0.12 * draw();
              fill(draw() < 0.5 ? "#fff8ea" : "#1a130c", draw() * w, draw() * h, 0.0014, (fort ? 0.006 : 0.003) + 0.005 * draw());
            }
            c.globalAlpha = 1;
          },
          // Small drawings all around, one row between the next.
          semis({ motif, teintes, pas, n, taille = 1 }) {
            for (let j = 0, y = h - 0.050; y > -0.01; y -= pas, j++)
              for (let i = 0; i <= n; i++) {
                c.save();
                c.translate(((i + (j % 2) / 2) * w) / n, y);
                c.scale(taille, taille);
                motifs[motif](c, teintes, i + j);
                c.restore();
              }
          },
          // Knitted stitch by stitch: firs, then a zigzag and dots.
          jacquard({ teinte }) {
            const u = w / 44,
              rows = ["#...", "....", "#.#.", ".#.#", "....", "..#..#..#..", ".....#.....", "....###....", "...#####...", ".....#.....", "....###....", "...#####...", "..#######..", ".....#.....", "....", ".#.#", "#.#.", "...."];
            for (let j = 0, y = h - 0.036; y > 0; y -= u, j++) {
              const row = rows[j % rows.length];
              for (let i = 0; i < 44; i++) if (row[i % row.length] === "#") fill(teinte, i * u, y - u, u * 1.04, u * 1.04);
            }
          },
          flammes({ teintes }) {
            teintes.forEach((colour, k) => {
              const n = 7, u = w / n, up = h * (0.62 - 0.17 * k);
              c.fillStyle = ink(colour);
              c.beginPath();
              c.moveTo(0, 0);
              for (let i = 0; i < n; i++) {
                const x = i * u, high = up * (i % 2 ? 0.72 : 1);
                c.lineTo(x, up * 0.38);
                c.bezierCurveTo(x + u * 0.1, high * 0.7, x + u * 0.5, high * 0.7, x + u * 0.42, high);
                c.bezierCurveTo(x + u * 0.95, high * 0.75, x + u * 0.75, up * 0.5, x + u, up * 0.38);
              }
              c.lineTo(w, 0);
              c.fill();
            });
          },
          // A hole where the skin shows, dark at its edge, and one that was darned.
          trous({ fil }) {
            for (const [at, z, r] of [[-0.02, 0.085, 0.012], [0.035, 0.15, 0.008], [-0.05, 0.16, 0.007]]) {
              for (const [k, colour] of [[1.3, "#77705c"], [1, "#c08a68"]]) {
                c.beginPath();
                for (let i = 0; i < 12; i++) c.lineTo(outside + at + r * k * (1 + 0.14 * Math.sin(i * 2.4)) * Math.cos(i * 0.5236), h - z + 1.3 * r * k * Math.sin(i * 0.5236));
                c.closePath();
                c.fillStyle = colour;
                c.fill();
              }
            }
            for (let i = -4; i <= 4; i++) {
              fill(fil, outside + 0.022 + i * 0.0028, h - 0.112, 0.0012, 0.026);
              fill(fil, outside + 0.009, h - 0.0995 + i * 0.0028, 0.026, 0.0012);
            }
          },
          losanges({ teintes: [one, thread] }) {
            const u = w / 6;
            for (let i = 0; i < 6; i++)
              for (let y = h - 0.075, j = 0; y > -0.05; y -= 0.075, j++) {
                c.fillStyle = ink(one);
                c.beginPath();
                for (const [a, b] of [[0, 0], [u / 2, 0.0375], [u, 0], [u / 2, -0.0375]]) c.lineTo(i * u + a, y + b);
                c.fill();
              }
            c.strokeStyle = ink(thread);
            c.lineWidth = 0.0013;
            c.setLineDash([0.004, 0.0025]);
            for (let i = -8; i < 14; i++)
              for (const s of [1, -1]) {
                c.beginPath();
                c.moveTo(i * u, h - 0.0375);
                c.lineTo(i * u + (s * u * h) / 0.075, -0.0375);
                c.stroke();
              }
            c.setLineDash([]);
          },
          logo: ({ marque, z, large, teinte }) => upright(outside, h - z, !left, () => drawBrand(c, marque, large, teinte && ink(teinte))),
          ecusson: ({ z, large }) => upright(outside, h - z, !left, () => federation(c, 0, 0, large)),
        };
      for (const [kind, how] of couches) layers[kind](how);
    });
  }
  c.globalCompositeOperation = "multiply";
  c.drawImage(shade, 0, 0, size, size);
  return canvas;
}
