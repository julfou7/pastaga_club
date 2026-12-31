// Paints a model of lib/garde-robe.mjs on the pattern of its cut, in the browser: nothing to download for one more model.
// The pattern is in metres, the origin at the bottom left. `boites`: where each piece is. `reperes`: the middle of the chest of the
// front and of the back, and how the pattern moves going down; for a sleeve, its middle and its height along the arm.
import { drawBrand } from "./marques-habits.mjs";
import { federation } from "./federation.mjs";

const font = '"Lilita One", sans-serif',
  sheet = (n) => Object.assign(document.createElement("canvas"), { width: n, height: n });
// The masks of a cut: ribs, pocket or teeth, collar or zip, each in the alpha of a picture of its own.
export function masksOf(image) {
  const from = sheet(image.width),
    c = from.getContext("2d", { willReadFrequently: true });
  c.drawImage(image, 0, 0);
  const { data } = c.getImageData(0, 0, from.width, from.height);
  return [0, 1, 2].map((k) => {
    const out = sheet(from.width),
      picture = new ImageData(from.width, from.height);
    for (let i = 0; i < data.length; i += 4) picture.data[i + 3] = data[i + k];
    out.getContext("2d").putImageData(picture, 0, 0);
    return out;
  });
}
// `size`: of the picture. `mirror`: for someone drawn the other way round, whose words must still be read.
export function paintHabit({ model, cut, size, team, club = "", mirror = false, name = "", sponsored = false }) {
  const { patron: { cote, boites, reperes, zip: closed }, masks, shade } = cut,
    canvas = sheet(size),
    c = canvas.getContext("2d"),
    m = size / cote,
    ink = (colour) => (colour === "equipe" ? team : colour),
    // Metres, y upwards, as the pattern.
    inside = (piece, draw) => {
      if (!boites[piece]) return;
      const [x, y, w, h] = boites[piece];
      c.save();
      c.setTransform(m, 0, 0, -m, 0, size);
      c.beginPath();
      c.rect(x - 0.006, y - 0.006, w + 0.012, h + 0.012);
      c.clip();
      draw(x, y, w, h);
      c.restore();
    },
    // From the middle of the chest, x to the right of the picture, y downwards. Drawn upright.
    chest = (piece, draw) =>
      inside(piece, () => {
        const [u, v, du, dv] = reperes[piece];
        c.transform(1, 0, du, dv, u, v);
        draw();
      }),
    // Along a sleeve: x round the arm from its outside, y down the arm, 0 at the shoulder, 1 at the elbow, 2 at the wrist.
    sleeve = (piece, draw) =>
      inside(piece, (x, y, w, h) => {
        const [u, low, slope, side] = reperes[piece];
        draw({ u, side, at: (t) => low + slope * t, x, w, y, h, unit: Math.abs(slope) });
      }),
    trunk = ["devant", "dos"],
    arms = ["manche_g", "manche_d"],
    fill = (piece, colour) => {
      if (!colour) return;
      c.fillStyle = ink(colour);
      inside(piece, (x, y, w, h) => c.fillRect(x - 0.01, y - 0.01, w + 0.02, h + 0.02));
    },
    // Something drawn upright on the chest or on the back, `wide` metres.
    stamp = (piece, x, y, draw) =>
      chest(piece, () => {
        c.translate(piece === "devant" ? x : x, y);
        if (mirror) c.scale(-1, 1);
        draw();
      });
  const layers = {
    // The top of the body in another colour. `bas`: how far down from the chest.
    empiecement({ bas: front, dos = 0, forme, teinte, lisere, large = 0.011 }) {
      for (const piece of trunk)
        chest(piece, () => {
          const s = piece === "devant" ? 1 : -1,
            bas = front + (s < 0 ? dos : 0),
            low = (x) => bas + (forme === "chevron" ? 0.055 - 0.42 * Math.abs(x) : forme === "biais" ? 0.05 - 0.5 * s * x : forme === "courbe" ? 0.05 - 2.4 * x * x : 0),
            line = (gap) => {
              c.beginPath();
              for (let x = -0.4; x <= 0.401; x += 0.01) c.lineTo(x, low(x) + gap);
            };
          line(0);
          c.lineTo(0.4, -0.5);
          c.lineTo(-0.4, -0.5);
          c.fillStyle = ink(teinte);
          c.fill();
          if (!lisere) return;
          line(0.012);
          c.lineWidth = large;
          c.strokeStyle = ink(lisere);
          c.stroke();
        });
    },
    // Bands round the top of the sleeves, one under the other, that rise towards the outside of the shoulder.
    arcs({ teintes, larges, vides = [], a = 0 }) {
      for (const piece of arms)
        sleeve(piece, ({ u, at, unit, x, w }) => {
          let t = -0.6,
            down = a;
          teintes.forEach((colour, i) => {
            const from = i ? down : t * unit,
              to = down + larges[i];
            const edge = (d) => { const p = []; for (let k = 0; k <= 30; k++) { const q = x - 0.02 + ((w + 0.04) * k) / 30; p.push([q, at(0) - d - 0.05 * (1 - Math.min(1, Math.abs(q - u) / 0.2) ** 2)]); } return p; };
            c.beginPath();
            for (const [px, py] of edge(from)) c.lineTo(px, py);
            for (const [px, py] of edge(to).reverse()) c.lineTo(px, py);
            c.fillStyle = ink(colour);
            c.fill();
            down = to + (vides[i] ?? 0);
          });
        });
    },
    flancs({ teinte, large }) {
      for (const piece of trunk)
        inside(piece, (x, y, w, h) => {
          c.fillStyle = ink(teinte);
          // Up to the armpit only.
          for (const left of [x - 0.01, x + w - large]) c.fillRect(left, y - 0.01, large + 0.01, h * 0.66);
        });
    },
    // Stripes that meet at the sides: they are counted down from the chest on both pieces.
    rayures({ teinte, pas, part, a = 0, manches }) {
      c.fillStyle = ink(teinte);
      for (const piece of trunk) chest(piece, () => { for (let k = -12; k < 26; k++) if (a + k * pas > -0.075) c.fillRect(-0.5, a + k * pas, 1, pas * part); });
      if (manches === undefined) return;
      for (const piece of arms) sleeve(piece, ({ x, w, at, unit }) => { for (let d = manches; d < 2.3 * unit; d += pas) c.fillRect(x - 0.02, at(0) - d - pas * part, w + 0.04, pas * part); });
    },
    vague({ y, teinte, ombre }) {
      for (const piece of trunk)
        chest(piece, () => {
          const s = piece === "devant" ? 1 : -1,
            wave = (x, k) => y + k + 0.035 * Math.sin(9 * s * x + 0.6 + 6 * k) + 0.014 * Math.sin(21 * s * x + 9 * k);
          for (const [k, colour, alpha] of [[0.075, ombre, 0.35], [0.045, ombre, 0.7], [0.02, ombre, 1], [0, teinte, 1]]) {
            c.beginPath();
            for (let x = -0.4; x <= 0.401; x += 0.008) c.lineTo(x, wave(x, k));
            c.lineTo(0.4, -0.5);
            c.lineTo(-0.4, -0.5);
            c.globalAlpha = alpha;
            c.fillStyle = ink(colour);
            c.fill();
          }
          c.globalAlpha = 1;
        });
    },
    // The one touch of the team: a band round each sleeve. `a`: how far down the arm, 1 at the elbow, 2 at the wrist.
    brassard({ a, large = 0.026, lisere }) {
      for (const piece of arms)
        sleeve(piece, ({ x, w, at }) => {
          for (const [colour, more] of [[lisere, 0.005], ["equipe", 0]]) {
            if (!colour) continue;
            c.fillStyle = ink(colour);
            c.fillRect(x - 0.02, at(a) - large / 2 - more, w + 0.04, large + 2 * more);
          }
        });
    },
    // Three ribbons side by side that come down from the collar, in the back, and part at the bottom.
    galons({ teintes, bas, large = 0.011 }) {
      chest("dos", () => {
        teintes.forEach((colour, i) => {
          const k = (mirror ? -1 : 1) * (i - (teintes.length - 1) / 2);
          c.strokeStyle = ink(colour);
          c.lineWidth = large;
          c.beginPath();
          c.moveTo(k * large * 1.25, -0.3);
          c.lineTo(k * large * 1.25, bas - 0.035);
          c.lineTo(k * large * 1.9, bas);
          c.stroke();
        });
      });
    },
    // Flecked cloth over the sleeves, the collar, the hood and the top of the body, down to `bas`.
    chine({ bas, teinte, force = 1 }) {
      const cloth = sheet(192),
        o = cloth.getContext("2d");
      o.fillStyle = ink(model.manches);
      o.fillRect(0, 0, 192, 192);
      let n = 41;
      const draw = () => (n = (n * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 5200; i++) {
        o.fillStyle = draw() < 0.5 ? ink(teinte) : "#14161a";
        o.globalAlpha = force * (0.15 + 0.5 * draw());
        o.fillRect(draw() * 192, draw() * 192, 1 + 3 * draw(), 1);
      }
      const spread = () => {
        c.setTransform(size / 1536, 0, 0, size / 1536, 0, 0);
        c.fillStyle = c.createPattern(cloth, "repeat");
        c.fillRect(0, 0, 1536, 1536);
      };
      for (const piece of [...arms, "col", "capuche"]) inside(piece, spread);
      for (const piece of trunk)
        chest(piece, () => {
          c.beginPath();
          c.rect(-0.5, -0.5, 1, 0.5 + bas);
          c.clip();
          spread();
        });
    },
    // Three rows of bars across the chest, one colour after the other.
    barres({ y, teintes, large = 0.082, haut = 0.02, pas = 0.03 }) {
      chest("devant", () => {
        teintes.forEach((colour, i) => {
          c.fillStyle = ink(colour);
          for (let k = 0; k < 3; k++) {
            c.beginPath();
            c.roundRect(((mirror ? -1 : 1) * (i - (teintes.length - 1) / 2)) * (large + 0.008) - large / 2, y + k * pas, large, haut, 0.003);
            c.fill();
          }
        });
      });
    },
    // A ribbon sewn along the buttons, down from the collar.
    ruban({ teintes, bas, x = 0.004, large = 0.0045 }) {
      chest("devant", () =>
        teintes.forEach((colour, i) => {
          c.fillStyle = ink(colour);
          c.fillRect(-x - (i + 1) * large, -0.2, large, 0.2 + bas);
        }),
      );
    },
    // The edge of a collar, in another thread.
    lisere_col({ teinte, large = 0.005, bord = 0 }) {
      inside("col", (x, y, w, h) => {
        c.fillStyle = ink(teinte);
        c.fillRect(x - 0.01, bord ? y + h - bord - large : y - 0.01, w + 0.02, large + (bord ? 0 : 0.01));
      });
    },
    // A small woven label, along the buttons.
    etiquette({ x, y, teinte }) {
      stamp("devant", x, y, () => {
        c.fillStyle = ink(teinte);
        c.fillRect(-0.006, -0.012, 0.012, 0.024);
        c.rotate(Math.PI / 2);
        drawBrand(c, "shiltonton", 0.021, "#f6f5f1");
      });
    },
    biais_manche({ teinte }) {
      for (const piece of arms)
        sleeve(piece, ({ u, side, at, unit }) => {
          c.fillStyle = ink(teinte);
          c.beginPath();
          c.moveTo(u - side * 0.3, at(-0.7));
          c.lineTo(u + side * 0.3, at(-0.7));
          c.lineTo(u + side * 0.3, at(0.05));
          c.lineTo(u - side * 0.3, at(0.62));
          c.fill();
        });
    },
    logo({ marque, piece, x = 0, y, large, teinte, papier }) {
      stamp(piece, x, y, () => drawBrand(c, marque, large, teinte && ink(teinte), papier));
    },
    mots({ texte, piece, x = 0, y, large, haut, teinte }) {
      stamp(piece, x, y, () => {
        c.font = `100px ${font}`;
        const wide = c.measureText(texte).width,
          k = Math.min(large / wide, haut / 74);
        c.scale(k, k);
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillStyle = ink(teinte);
        c.fillText(texte, 0, 0);
      });
    },
    // Hibiscus and leaves, thrown on the cloth: never twice the same place, always the same ones.
    fleurs({ petales, feuilles, pas }) {
      for (const piece of [...trunk, ...arms, "col"])
        inside(piece, (x, y, w, h) => {
          let n = 7 + piece.length * 31;
          const draw = () => ((n = (n * 16807) % 2147483647) / 2147483647);
          const all = [];
          for (let i = 0, a = x; a < x + w + pas; a += pas, i++) for (let b = y + (i % 2) * pas * 0.5; b < y + h + pas; b += pas) all.push([a + (draw() - 0.5) * pas * 0.5, b + (draw() - 0.5) * pas * 0.5, draw() * 7, 0.8 + 0.5 * draw(), draw()]);
          const leaf = (long, wide) => {
            c.beginPath();
            c.moveTo(0, 0);
            c.quadraticCurveTo(long * 0.5, wide, long, 0);
            c.quadraticCurveTo(long * 0.5, -wide, 0, 0);
            c.fill();
          };
          for (const [a, b, turn, k, which] of all) {
            c.save();
            c.translate(a, b);
            c.rotate(turn + 1);
            for (let i = 0; i < 5; i++) {
              c.rotate(0.9 + 0.7 * ((which * 10 * (i + 1)) % 1));
              c.fillStyle = feuilles[(i + Math.floor(which * 9)) % feuilles.length];
              leaf(0.062 * k, 0.015);
              c.strokeStyle = "#0002";
              c.lineWidth = 0.0009;
              c.beginPath();
              c.moveTo(0.008, 0);
              c.lineTo(0.055 * k, 0);
              c.stroke();
            }
            c.restore();
          }
          for (const [a, b, turn, k, which] of all) {
            if (which < 0.28) continue;
            c.save();
            c.translate(a, b);
            c.rotate(turn);
            const colour = petales[Math.floor(which * 13) % petales.length],
              r = 0.027 * k;
            for (let i = 0; i < 5; i++) {
              c.rotate((2 * Math.PI) / 5);
              c.fillStyle = colour;
              c.beginPath();
              c.moveTo(0, 0);
              c.bezierCurveTo(r * 0.35, -r * 0.75, r * 1.05, -r * 0.7, r * 1.1, -r * 0.08);
              c.bezierCurveTo(r * 1.12, r * 0.5, r * 0.45, r * 0.6, 0, 0);
              c.fill();
              c.strokeStyle = "#00000024";
              c.lineWidth = 0.0008;
              for (const s of [-0.28, 0, 0.26]) {
                c.beginPath();
                c.moveTo(r * 0.2, 0);
                c.quadraticCurveTo(r * 0.6, s * r * 0.5, r * 0.95, s * r);
                c.stroke();
              }
            }
            c.fillStyle = "#7d2331";
            c.beginPath();
            c.arc(0, 0, r * 0.2, 0, 7);
            c.fill();
            c.strokeStyle = "#f4cf6a";
            c.lineWidth = r * 0.12;
            c.beginPath();
            c.moveTo(0, 0);
            c.lineTo(r * 0.55, r * 0.22);
            c.stroke();
            c.restore();
          }
        });
    },
  };
  c.fillStyle = ink(model.fond);
  c.fillRect(0, 0, size, size);
  for (const piece of arms) fill(piece, model.manches);
  fill("col", model.col);
  fill("capuche", model.capuche);
  for (const piece of ["cordon_g", "cordon_d"]) fill(piece, model.cordons);
  // What the model prints on the back gives way to the sponsor, and to the name of a champion.
  for (const [kind, how] of model.couches ?? []) if (how.piece !== "dos" || !(name || (sponsored && how.y > 0.06))) layers[kind](how);
  const pen = model.nom ?? inkOn(ink(model.fond));
  // Whole colours through the masks of the cut.
  const through = (mask, colour) => {
    if (!mask || !colour) return;
    const one = sheet(size),
      o = one.getContext("2d");
    o.drawImage(mask, 0, 0, size, size);
    o.globalCompositeOperation = "source-in";
    o.fillStyle = ink(colour);
    o.fillRect(0, 0, size, size);
    c.drawImage(one, 0, 0);
  };
  fill("sous", model.manches);
  fill("boutons", model.boutons);
  const zipped = !!model.zip;
  // The zip goes up both ends of the collar.
  if (zipped)
    inside("col", (x, y, w, h) => {
      for (const [colour, wide] of [[model.zip, 0.008], [model.dents, 0.0034]]) {
        c.fillStyle = ink(colour);
        if (w > h) for (const a of [x - 0.004, x + w - wide]) c.fillRect(a, y, wide + 0.004, h);
        else for (const a of [y - 0.004, y + h - wide]) c.fillRect(x, a, w, wide + 0.004);
      }
    });
  if (!zipped) through(masks[1], model.poche);
  through(masks[0], model.bords);
  through(masks[2], zipped ? model.zip : model.col);
  if (zipped) through(masks[1], model.dents);
  if (model.ecusson) stamp("devant", 0.086, 0.005, () => federation(c, 0, 0, 0.085));
  // Down the back: the name of a champion in the place of the team, as on the polo (`letter`, lib/lanceur.js), then the sponsor.
  if (name) {
    const { y = 0.08, encre = pen } = model.prenom ?? {};
    // On a pattern, it needs a plain patch to be read.
    if ((model.couches ?? []).some(([kind]) => kind === "rayures" || kind === "fleurs"))
      stamp("dos", 0, y + 0.016, () => {
        c.fillStyle = ink(model.fond);
        c.beginPath();
        c.roundRect(-0.135, -0.044, 0.27, 0.088, 0.012);
        c.fill();
      });
    layers.mots({ texte: "CHAMPION DU PASTAGA", piece: "dos", y: y - 0.012, large: 0.2, haut: 0.014, teinte: encre });
    layers.mots({ texte: name.toUpperCase(), piece: "dos", y: y + 0.036, large: 0.24, haut: 0.044, teinte: encre });
  } else if (club && model.club) layers.mots({ texte: club.toUpperCase(), piece: "dos", y: model.club, large: 0.2, haut: 0.03, teinte: pen });
  // The shade of the seams, over everything.
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = "multiply";
  c.drawImage(shade, 0, 0, size, size);
  return canvas;
}
// An ink that can be read on this cloth.
function inkOn(cloth) {
  const n = parseInt(cloth.slice(1), 16);
  return 0.3 * (n >> 16) + 0.6 * ((n >> 8) & 255) + 0.1 * (n & 255) > 140 ? "#16233f" : "#f3eee0";
}
