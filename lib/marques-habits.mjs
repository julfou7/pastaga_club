// Logos of the parody brands that make clothes, drawn for the game: see docs/MARQUES.md. Never the real name, logo or slogan of a
// brand. Each one is drawn around 0, 0, y downwards, `size` units wide once scaled.
import { drawDecathlong, decathlong } from "./brands.mjs";
import { baton, dalle, plume } from "./lettres-marques.mjs";
import { logo as obtus, yellow } from "./obtus.mjs";

const font = '"Lilita One", sans-serif';
function words(c, text, x, y, wide, high, ink) {
  c.save();
  c.font = `100px ${font}`;
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  c.fillStyle = ink;
  c.translate(x, y);
  c.scale(wide / c.measureText(text).width, high / 72);
  c.fillText(text, 0, 0);
  c.restore();
}
const line = (c, points) => {
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x, y);
  c.stroke();
};
// M and S in one bent wire: the M runs down into the ground, which rolls to a boule, and the S falls on it. A jack in the hollow of the M.
function wire(c, ink) {
  c.strokeStyle = c.fillStyle = ink;
  c.lineCap = c.lineJoin = "round";
  c.lineWidth = 12;
  line(c, [[-11, 14], [-11, -36], [-36, 2], [-42, -36], [-86, 34], [58, 34]]);
  line(c, [[66, -36], [22, -36], [15, -8], [58, -8], [70, 14]]);
  c.beginPath();
  c.arc(-27, -43, 6, 0, 7);
  c.fill();
  // The boule and its grooves, a gap round it.
  const disc = (r) => {
    c.beginPath();
    c.arc(78, 27, r, 0, 7);
    c.fill();
  };
  c.save();
  c.globalCompositeOperation = "destination-out";
  disc(20.5);
  c.restore();
  disc(17);
  c.save();
  disc(16.5);
  c.clip();
  c.globalCompositeOperation = "destination-out";
  c.lineWidth = 2.8;
  for (const x of [52, 61]) {
    c.beginPath();
    c.arc(x, 12, 26, 0, 7);
    c.stroke();
  }
  c.restore();
}
// « PASTAGA » in the same wire, leaning.
const letters = {
  P: [[[0, 22.7], [0, 0], [15, 0], [15, 11], [0, 11]]],
  A: [[[0, 22.7], [0, 9], [9, 0], [17, 0], [17, 22.7]], [[0, 13.5], [17, 13.5]]],
  S: [[[15, 0], [0, 0], [0, 10], [15, 10], [15, 20], [0, 20]]],
  T: [[[0, 0], [17, 0]], [[8.5, 0], [8.5, 22.7]]],
  G: [[[15, 0], [0, 0], [0, 20], [15, 20], [15, 11], [8, 11]]],
};
function wired(c, text, x, y, wide, ink) {
  const steps = [...text].map((l) => Math.max(...letters[l].flat().map(([a]) => a)) + 9),
    k = wide / (steps.reduce((a, b) => a + b, 0) - 3);
  c.save();
  c.translate(x, y);
  c.transform(k, 0, -0.22 * k, k, 0, 0);
  c.translate(-wide / k / 2 + 3, -10);
  c.strokeStyle = ink;
  c.lineCap = "butt";
  c.lineJoin = "miter";
  c.lineWidth = 5.4;
  [...text].forEach((l, i) => {
    for (const one of letters[l]) line(c, one);
    c.translate(steps[i], 0);
  });
  c.restore();
}
// Drawn apart: the grooves are holes that must not go through the cloth.
function apart(c, w, h, draw) {
  const sheet = Object.assign(document.createElement("canvas"), { width: w * 4, height: h * 4 }),
    o = sheet.getContext("2d");
  o.setTransform(4, 0, 0, 4, w * 2, h * 2);
  draw(o);
  c.drawImage(sheet, -w / 2, -h / 2, w, h);
}
function msPastaga(c, ink) {
  c.save();
  c.translate(0, -16);
  wire(c, ink);
  c.restore();
  wired(c, "PASTAGA", 0, 51, 182, ink);
}
// « eldérape » in small leaning letters, each one cut by the same slit, under a boule that skids.
const cursive = {
  e: [46, (c, o, cut) => {
    o(22, 20, 22, 20);
    cut(() => { c.ellipse(21, 13, 11.5, 7, 0, Math.PI, 0); c.lineTo(32.5, 15.5); c.lineTo(9.5, 15.5); });
    cut(() => c.rect(-4, 23.5, 60, 4.2));
    cut(() => { c.moveTo(50, 27); c.lineTo(36, 27); c.lineTo(46, 34); c.lineTo(46, 27); });
  }],
  l: [17, (c, o, cut, fill) => fill(() => { c.moveTo(1, -18); c.quadraticCurveTo(12, -17, 12, -8); c.lineTo(12, 30); c.quadraticCurveTo(12, 37, 17, 40); c.quadraticCurveTo(1, 41, 1, 28); })],
  d: [48, (c, o, cut, fill) => {
    o(21, 20, 21, 20);
    cut(() => c.ellipse(21, 20, 10.5, 10, 0, 0, 7));
    fill(() => { c.moveTo(32, -18); c.quadraticCurveTo(43, -17, 43, -8); c.lineTo(43, 40); c.lineTo(32, 40); });
    cut(() => c.rect(-4, 23.5, 16, 4.2));
  }],
  r: [30, (c, o, cut, fill) => fill(() => { c.moveTo(1, 40); c.lineTo(1, 16); c.quadraticCurveTo(2, 0, 30, 0); c.lineTo(30, 10); c.quadraticCurveTo(12, 9, 12, 22); c.lineTo(12, 40); })],
  a: [48, (c, o, cut, fill) => {
    o(21, 20, 21, 20);
    cut(() => c.ellipse(21, 20, 10.5, 10, 0, 0, 7));
    fill(() => { c.moveTo(32, 0); c.lineTo(43, 0); c.lineTo(43, 40); c.lineTo(32, 40); });
    cut(() => c.rect(-4, 12.3, 16, 4.2));
  }],
  p: [47, (c, o, cut, fill) => {
    o(23, 20, 21, 20);
    cut(() => c.ellipse(23, 20, 10.5, 10, 0, 0, 7));
    fill(() => { c.moveTo(1, 0); c.lineTo(12, 0); c.lineTo(12, 58); c.quadraticCurveTo(1, 57, 1, 48); });
    cut(() => c.rect(32, 23.5, 16, 4.2));
  }],
};
function elderape(c, ink) {
  c.fillStyle = ink;
  const shape = (draw, mode = "source-over") => {
      c.globalCompositeOperation = mode;
      c.beginPath();
      draw();
      c.fill();
      c.globalCompositeOperation = "source-over";
    },
    cut = (draw) => shape(draw, "destination-out"),
    o = (x, y, a, b) => shape(() => c.ellipse(x, y, a, b, 0, 0, 7));
  c.save();
  c.translate(-91, 4);
  c.scale(0.555, 0.555);
  c.transform(1, 0, -0.5, 1, 8, 0);
  for (const l of "eldérape") {
    const e = l === "é",
      [step, draw] = cursive[e ? "e" : l];
    // Each letter on its own sheet, for its cuts to spare its neighbours.
    c.save();
    c.beginPath();
    c.rect(-6, -40, step + 4, 110);
    draw(c, o, cut, (d) => shape(d));
    if (e) shape(() => { c.moveTo(19, -7); c.lineTo(27, -21); c.lineTo(41, -21); c.lineTo(28, -7); });
    c.restore();
    c.translate(step + 1.5, 0);
  }
  c.restore();
  // The skid, in two pieces, and the boule in front.
  shape(() => { c.moveTo(-56, -24); c.bezierCurveTo(-34, -46, 8, -56, 40, -50); c.lineTo(28, -27); });
  shape(() => { c.moveTo(-50, -18); c.lineTo(8, -20); c.bezierCurveTo(2, -10, -34, -6, -50, -18); });
  cut(() => c.arc(47, -36, 19.5, 0, 7));
  shape(() => c.arc(47, -36, 16, 0, 7));
  c.save();
  c.beginPath();
  c.arc(47, -36, 15.6, 0, 7);
  c.clip();
  c.globalCompositeOperation = "destination-out";
  c.lineWidth = 2.6;
  for (const x of [23, 31]) {
    c.beginPath();
    c.arc(x, -50, 24, 0, 7);
    c.stroke();
  }
  c.restore();
}
// Words in the letters of lib/lettres-marques.mjs, around x, y being the foot of the letters. `high`: 1 for 100 units to the em.
const shapes = new Map();
function letter(c, face, l) {
  const [, d] = face[l];
  if (!shapes.has(d)) shapes.set(d, new Path2D(d));
  return shapes.get(d);
}
const widthOf = (face, text, gap) => [...text].reduce((sum, l) => sum + face[l][0] + gap, -gap);
function spell(c, face, text, x, y, { wide, high, gap = 0, each = (d) => c.fill(d) }) {
  const long = widthOf(face, text, gap),
    k = wide ? wide / long : high;
  c.save();
  c.translate(x, y);
  c.scale(k, high ?? k);
  c.translate(-long / 2, 0);
  for (const l of text) {
    each(letter(c, face, l));
    c.translate(face[l][0] + gap, 0);
  }
  c.restore();
}
// Round a circle of radius r: over the top, or under the bottom and still upright.
function bend(c, face, text, r, high, gap, under = false) {
  const long = widthOf(face, text, gap) * high,
    way = under ? -1 : 1,
    foot = under ? r + 72 * high : r;
  c.save();
  c.rotate((-way * long) / 2 / (r + 36 * high));
  for (const l of text) {
    const half = (face[l][0] * high) / 2 / (r + 36 * high);
    c.rotate(way * half);
    c.save();
    c.translate(0, -way * foot);
    c.scale(high, high);
    c.translate(-face[l][0] / 2, 0);
    c.fill(letter(c, face, l));
    c.restore();
    c.rotate(way * (half + (gap * high) / (r + 36 * high)));
  }
  c.restore();
}
const disc = (c, x, y, r) => {
  c.beginPath();
  c.arc(x, y, r, 0, 7);
};
const hole = (c, draw) => {
  c.save();
  c.globalCompositeOperation = "destination-out";
  draw();
  c.restore();
};
// Tall slab letters and their shadow, a boule that runs up on each side.
function shiltonton(c, ink) {
  c.fillStyle = c.strokeStyle = ink;
  const name = (x, y, each) => spell(c, dalle, "SHILTONTON", x, y, { wide: 156, high: 0.45, gap: 5, each });
  c.lineWidth = 5;
  name(2.6, 14.6, (d) => c.stroke(d));
  hole(c, () => name(2.6, 14.6, (d) => c.fill(d)));
  hole(c, () => { c.lineWidth = 9; c.lineJoin = "round"; name(0, 12, (d) => { c.stroke(d); c.fill(d); }); });
  name(0, 12, (d) => c.fill(d));
  for (const s of [-1, 1]) {
    c.lineWidth = 2.6;
    line(c, [[s * 99, -7], [s * 87, -7]]);
    line(c, [[s * 99, -1], [s * 87, -1]]);
    disc(c, s * 86, -4, 5);
    c.fill();
  }
  c.lineWidth = 1.5;
  for (const y of [22, 36]) line(c, [[-79, y], [80, y]]);
  spell(c, baton, "SPORTSWEAR DE TONTON", 0, 32.2, { wide: 152, high: 0.095, gap: 22 });
}
// The same one embroidered on a chest: rough stitches, three jacks, two lines.
function brode(c, ink) {
  c.fillStyle = ink;
  spell(c, dalle, "SHILTONTON", 0, 0, { wide: 196, high: 0.42, gap: 12 });
  c.fillStyle = ink;
  spell(c, baton, "PÉTANQUE", 0, 37, { wide: 86, high: 0.17, gap: 14 });
  spell(c, baton, "L'ESPRIT DE TONTON", 0, 53, { wide: 108, high: 0.1, gap: 14 });
  let n = 5;
  const draw = () => (n = (n * 16807) % 2147483647) / 2147483647;
  c.globalCompositeOperation = "source-atop";
  c.lineWidth = 1;
  for (let i = 0; i < 2600; i++) {
    const x = 200 * draw() - 100, y = 90 * draw() - 34, t = draw() * 3;
    c.strokeStyle = i % 2 ? "#ffffff55" : "#00000033";
    line(c, [[x, y], [x + 3 * Math.cos(t), y + 3 * Math.sin(t)]]);
  }
  c.globalCompositeOperation = "source-over";
  [["#25408f", -13], ["#fff", 0], ["#c8303a", 13]].forEach(([colour, x]) => { c.fillStyle = colour; disc(c, x, 12, 4.6); c.fill(); });
}
// Its trophy: a boule in the sun, blue, white and red.
function trophee(c, ink) {
  c.fillStyle = c.strokeStyle = ink;
  bend(c, baton, "SHILTONTON", 62, 0.36, 8);
  c.lineWidth = 2.4;
  for (let i = 0; i < 32; i++) {
    const t = (i / 32) * 2 * Math.PI, long = i % 2 ? 48 : 56;
    line(c, [[40 * Math.cos(t), 40 * Math.sin(t)], [long * Math.cos(t), long * Math.sin(t)]]);
  }
  c.save();
  disc(c, 0, 0, 35);
  c.clip();
  [["#2c4da0", -35], ["#fff", -12], ["#c8303a", 12]].forEach(([colour, x]) => { c.fillStyle = colour; c.fillRect(x, -35, 24, 70); });
  c.strokeStyle = "#1c2436";
  c.lineWidth = 2.6;
  for (const x of [-62, -50]) { disc(c, x, -30, 66); c.stroke(); }
  c.restore();
  c.lineWidth = 3;
  disc(c, 0, 0, 35);
  c.stroke();
  spell(c, baton, "TROPHÉE", 0, 78, { high: 0.24, gap: 10 });
}
function dedicace(c, ink, blue) {
  c.save();
  c.rotate(-0.07);
  c.fillStyle = blue;
  spell(c, plume, "Trophée", -46, -14, { high: 0.44 });
  spell(c, plume, "de Tonton", 22, 16, { high: 0.44 });
  c.strokeStyle = blue;
  c.lineWidth = 2.2;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(-72, 24);
  c.bezierCurveTo(-30, 14, 30, 36, 92, 22);
  c.stroke();
  c.restore();
  c.fillStyle = ink;
  spell(c, dalle, "SHILTONTON", 0, 48, { wide: 128, high: 0.15, gap: 30 });
  c.fillStyle = "#c8303a";
  spell(c, baton, "- DIMANCHE -", 0, 63, { high: 0.13, gap: 18 });
}
// A firecracker that plays: drawn with one line, as by hand. `paper`: what fills it, nothing for a drawing seen through.
function petard(c, ink, paper) {
  c.strokeStyle = ink;
  c.lineCap = c.lineJoin = "round";
  const form = (d, fill = paper, wide = 3.4) => {
    const one = new Path2D(d);
    if (fill) { c.fillStyle = fill; c.fill(one); }
    else hole(c, () => c.fill(one));
    c.lineWidth = wide;
    if (wide) c.stroke(one);
  };
  // The arm behind, with its hand, then the legs, the shoes.
  form("M-19 -12C-34 -8 -44 6 -46 22L-38 25C-35 12 -28 4 -16 1Z");
  form("M-46 21C-53 25 -52 37 -45 37C-38 37 -35 30 -38 24Z");
  form("M-15 32C-17 48 -14 62 -15 78L-4 78C-3 64 -2 50 2 36Z");
  form("M-1 34C1 50 7 62 9 78L20 78C18 62 14 48 11 34Z");
  form("M-16 77L-3 77C-2 81 6 82 8 87C8 90 -16 90 -17 88Z");
  form("M8 77L21 77C22 81 30 82 32 87C32 90 8 90 7 88Z");
  c.save();
  c.rotate(0.24);
  // The stick, its two bands, its cap.
  form("M-19 -40L19 -40L19 36C10 41 -10 41 -19 36Z");
  form("M-19 -24C-8 -20 8 -20 19 -24L19 -15C8 -11 -8 -11 -19 -15Z", ink, 1);
  form("M-19 18C-8 22 8 22 19 18L19 27C8 31 -8 31 -19 27Z", ink, 1);
  form("M-19 -40C-19 -46 19 -46 19 -40C19 -35 -19 -35 -19 -40Z");
  // Eyes on the jack, a mouth that holds its breath.
  c.fillStyle = ink;
  for (const x of [-10, 2]) { c.beginPath(); c.ellipse(x, -4, 2, 3.2, 0, 0, 7); c.fill(); }
  c.lineWidth = 2.6;
  c.beginPath();
  c.moveTo(-14, -11.5);
  c.lineTo(-8, -9.5);
  c.moveTo(0, -9.5);
  c.lineTo(6, -11.5);
  c.moveTo(-9, 7);
  c.quadraticCurveTo(-4, 10, 1, 6);
  c.stroke();
  // The fuse and its spark.
  c.lineWidth = 3.2;
  c.beginPath();
  c.moveTo(0, -41);
  c.bezierCurveTo(-2, -54, -16, -46, -14, -60);
  c.stroke();
  c.lineWidth = 2.8;
  for (let i = 0; i < 8; i++) {
    const t = (i * Math.PI) / 4, a = 4.5, b = i % 2 ? 8 : 11.5;
    line(c, [[-14 + a * Math.cos(t), -66 + a * Math.sin(t)], [-14 + b * Math.cos(t), -66 + b * Math.sin(t)]]);
  }
  c.restore();
  // The arm in front, that holds the boule up.
  form("M20 -6C28 -2 33 2 36 -2C40 -8 38 -16 40 -24L49 -22C50 -10 48 4 40 10C33 14 24 10 17 6Z");
  form("M37 -23C35 -32 52 -34 53 -26C54 -21 50 -19 46 -19Z");
  const ball = new Path2D();
  ball.arc(48, -39, 11, 0, 7);
  form(ball);
  c.save();
  c.clip(ball);
  c.lineWidth = 2;
  for (const x of [28, 34]) { disc(c, x, -48, 19); c.stroke(); }
  c.restore();
}
function clubPetard(c, ink, paper) {
  c.fillStyle = ink;
  c.save();
  c.translate(0, 14);
  bend(c, baton, "CLUB PÉTARD", 78, 0.32, 9);
  c.restore();
  c.save();
  c.translate(-2, 12);
  c.scale(0.86, 0.86);
  petard(c, ink, paper);
  c.restore();
}
// The Vieux-Port of the game in a ring: the sun, the basilica on its hill, the fronts, the masts, and the sardine that blocks the way out.
function vieuxPort(c, ink) {
  c.fillStyle = c.strokeStyle = ink;
  bend(c, baton, "VIEUX-PORT", 70, 0.31, 10);
  bend(c, baton, "CLUB PÉTARD", 70, 0.31, 10, true);
  c.lineCap = c.lineJoin = "round";
  const pen = (d, wide = 1.8) => { c.lineWidth = wide; c.stroke(new Path2D(d)); },
    clear = (d) => hole(c, () => c.fill(new Path2D(d)));
  c.save();
  disc(c, 0, 0, 62);
  c.clip();
  for (let i = 0; i < 17; i++) {
    const t = Math.PI + (i * Math.PI) / 16;
    c.lineWidth = 1.8;
    line(c, [[(i % 2 ? 50 : 45) * Math.cos(t), -8 + (i % 2 ? 50 : 45) * Math.sin(t)], [70 * Math.cos(t), -8 + 70 * Math.sin(t)]]);
  }
  // The hill and its pines.
  const hill = "M-64 2C-46 -4 -34 -18 -20 -20L22 -20C36 -17 48 -4 64 0L64 30L-64 30Z";
  clear(hill);
  pen(hill);
  for (const [x, y] of [[-40, -8], [-31, -13], [35, -12], [45, -6]]) { const d = `M${x - 5} ${y}C${x - 5} ${y - 7} ${x + 5} ${y - 7} ${x + 5} ${y}ZM${x} ${y}V${y + 4}`; clear(d); pen(d, 1.5); }
  // The basilica: the nave, the dome, the tower and its statue.
  const nave = "M-17 -20V-31H8V-20ZM-14 -31C-14 -40 -3 -40 -3 -31ZM6 -20V-43H16V-20ZM8 -43V-49H14V-43Z";
  clear(nave);
  pen(nave);
  pen("M-13 -24V-27M-8 -24V-27M-3 -24V-27M2 -24V-27M11 -26V-31M11 -36V-39M-8.5 -38V-41M6 -33H16", 1.6);
  pen("M11 -49V-54M9.4 -52H12.6", 2.4);
  // The fronts of the quay.
  const fronts = "M-64 -1H-44V28H-64ZM-44 4H-24V28H-44ZM-24 0H-2V28H-24ZM-2 5H20V28H-2ZM20 1H42V28H20ZM42 -2H64V28H42Z";
  clear(fronts);
  pen(fronts);
  for (const [a, y] of [[-60, 4], [-41, 9], [-21, 5], [1, 10], [23, 6], [45, 3]]) for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) pen(`M${a + i * 6.4} ${y + j * 8}v3.4`, 2);
  // The water, the boats.
  clear("M-64 24H64V64H-64Z");
  pen("M-64 24H64", 2);
  for (const [x, y, k] of [[-37, 31, 1], [-13, 29, 0.85], [38, 31, 1]]) {
    const hull = `M${x - 9 * k} ${y}H${x + 9 * k}L${x + 6 * k} ${y + 5 * k}H${x - 6 * k}Z`,
      sail = `M${x} ${y - 3}V${y - 27 * k}L${x + 9 * k} ${y - 4}ZM${x - 2} ${y - 4}V${y - 20 * k}L${x - 8 * k} ${y - 4}Z`;
    for (const d of [sail, hull]) { clear(d); pen(d); }
  }
  // The sardine.
  const fish = "M-24 47C-12 36 14 36 24 46L34 39C32 45 32 49 34 55L24 48C14 57 -12 57 -24 47Z";
  c.lineWidth = 1.8;
  pen("M-60 41q4 -3 8 0t8 0t8 0M40 42q4 -3 8 0t8 0M-46 50q4 -3 8 0t8 0M38 52q4 -3 8 0", 1.7);
  clear(fish);
  pen(fish, 2.2);
  pen("M-11 40.5C-7 45 -7 49 -11 53M-2 43q3 4 0 8M5 42q3 5 0 9M12 43q3 4 0 7", 1.6);
  disc(c, -17, 45.5, 1.7);
  c.fill();
  c.restore();
  c.lineWidth = 3;
  disc(c, 0, 0, 62);
  c.stroke();
}
// A boule hot from the forge in the place of the O, then FER as with a brush.
const brush = [
  "M14 -28C30 -33 46 -34 62 -36L60 -26C48 -25 38 -23 28 -20L24 -8L50 -12L46 -2L20 2L10 27L-3 30L8 -8L12 -20Z",
  "M74 -30C90 -34 104 -36 120 -37L117 -27C106 -26 96 -25 88 -22L85 -9L109 -13L105 -3L81 1L76 17L102 13L97 24C84 26 72 28 58 30L69 -4Z",
  "M134 -33C152 -39 176 -38 172 -19C170 -8 160 -1 150 3L166 27L152 30L138 5L130 27L117 30L130 -8ZM145 -24L140 -6C150 -8 158 -12 160 -19C161 -26 154 -27 145 -24Z",
];
function auFer(c, ink) {
  c.fillStyle = c.strokeStyle = ink;
  c.save();
  c.translate(-64, 2);
  c.lineWidth = 3.4;
  disc(c, 0, 0, 33);
  c.stroke();
  c.save();
  disc(c, 0, 0, 33);
  c.clip();
  c.lineWidth = 2.6;
  for (const [x, y, a, b, t] of [[-34, 4, 26, 44, -0.2], [-34, 4, 34, 52, -0.2], [4, 44, 50, 40, 0.15], [4, 44, 58, 48, 0.15], [44, -8, 30, 52, 0.1]]) {
    c.beginPath();
    c.ellipse(x, y, a, b, t, 0, 7);
    c.stroke();
  }
  c.restore();
  // The heat that rises.
  c.lineWidth = 3;
  c.lineCap = "round";
  for (const x of [-15, 0, 15]) c.stroke(new Path2D(`M${x} ${-39 - (x ? 0 : 3)}c-5 -5 5 -8 0 -14`));
  c.restore();
  c.save();
  c.translate(-22, 6);
  c.scale(0.7, 0.86);
  for (const d of brush) c.fill(new Path2D(d), "evenodd");
  c.restore();
  spell(c, baton, "PÉTANQUE AU", 36, -33, { wide: 116, high: 0.17, gap: 6 });
}
const both = (w, h, draw) => ({ wide: 200, draw: (c, ink, more) => apart(c, w, h, (o) => draw(o, ink, more)) });
export const brands = {
  "ms-pastaga": { wide: 200, draw: (c, ink) => apart(c, 204, 140, (o) => msPastaga(o, ink)) },
  // The same in a round stamp, worn by the washes.
  "ms-pastaga-rond": {
    wide: 200,
    draw: (c, ink) =>
      apart(c, 204, 204, (o) => {
        o.fillStyle = o.strokeStyle = ink;
        o.globalAlpha = 0.13;
        o.beginPath();
        o.arc(0, 0, 96, 0, 7);
        o.fill();
        o.globalAlpha = 1;
        o.lineWidth = 5;
        o.stroke();
        o.save();
        o.scale(0.76, 0.76);
        msPastaga(o, ink);
        o.restore();
        // Always the same cracks: more of them where the cloth folds.
        let n = 77;
        const draw = () => (n = (n * 16807) % 2147483647) / 2147483647;
        o.globalCompositeOperation = "destination-out";
        for (let i = 0; i < 1500; i++) {
          const t = draw() * 7,
            r = 100 * Math.sqrt(draw()),
            x = r * Math.cos(t),
            y = r * Math.sin(t);
          if (draw() > 0.16 + 0.8 * (r / 100) ** 5 + 0.3 * Math.exp(-(((x - 18) / 7) ** 2))) continue;
          o.globalAlpha = 0.45 + 0.55 * draw();
          o.beginPath();
          o.ellipse(x, y, 0.5 + 3.2 * draw() ** 4, 0.5 + 4.5 * draw() ** 3, draw() * 3, 0, 7);
          o.fill();
        }
      }),
  },
  elderape: { wide: 200, draw: (c, ink) => apart(c, 210, 130, (o) => elderape(o, ink)) },
  shiltonton: both(210, 90, shiltonton),
  "shiltonton-brode": both(210, 130, brode),
  "shiltonton-trophee": both(200, 190, trophee),
  "shiltonton-dos": both(210, 150, (c, ink, blue = "#3f5fc0") => dedicace(c, ink, blue)),
  "club-petard": both(210, 200, clubPetard),
  "club-petard-port": both(200, 204, vieuxPort),
  "club-petard-arc": both(210, 130, (c, ink) => { c.fillStyle = ink; c.translate(0, 42); bend(c, baton, "CLUB PÉTARD", 66, 0.34, 9); }),
  "club-petard-mot": both(210, 90, (c, ink) => { c.fillStyle = ink; spell(c, baton, "CLUB", 0, -6, { high: 0.44, gap: 10 }); spell(c, baton, "PÉTARD", 0, 38, { high: 0.44, gap: 10 }); }),
  "au-fer": both(210, 130, auFer),
  obtus: {
    wide: 196,
    draw(c) {
      c.fillStyle = "#1d1d1b";
      c.beginPath();
      c.roundRect(-98, -52, 196, 104, 14);
      c.fill();
      c.fillStyle = yellow;
      c.translate(-obtus.width / 2, -obtus.height / 2);
      c.fill(new Path2D(obtus.path), "evenodd");
    },
  },
  // The letters alone, sewn on the first caps of the game.
  "obtus-lettres": {
    wide: obtus.width,
    draw(c, ink) {
      c.fillStyle = ink;
      c.translate(-obtus.width / 2, -obtus.height / 2);
      c.fill(new Path2D(obtus.path), "evenodd");
    },
  },
  decathlong: { wide: decathlong.width, draw(c, ink) { c.translate(-decathlong.width / 2, -decathlong.height / 2); drawDecathlong(c, ink); } },
};
export function drawBrand(c, brand, wide, ink, more) {
  const one = brands[brand];
  c.save();
  c.scale(wide / one.wide, wide / one.wide);
  one.draw(c, ink, more);
  c.restore();
}
