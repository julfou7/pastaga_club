// The logo of MS PASTAGA, the parody maker that OBTUS has for a rival: see docs/MARQUES.md. Never the real name or logo.
// Drawn around 0, 0, y downwards, about 200 wide and 140 high.
export const colours = { marine: "#16233f", blanc: "#f6f5f1", rouge: "#c22a35" };
// The two bends of its wire, the jack in the hollow of the M and the boule at the end: [x, y, radius].
export const bends = [
  [[-11, 14], [-11, -36], [-36, 2], [-42, -36], [-86, 34], [58, 34]],
  [[66, -36], [22, -36], [15, -8], [58, -8], [70, 14]],
];
export const jack = [-27, -43, 6],
  boule = [78, 27, 17];
export const line = (c, points) => {
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x, y);
  c.stroke();
};
// M and S in one bent wire: the M runs down into the ground, which rolls to a boule, and the S falls on it. A jack in the hollow of the M.
function wire(c, ink) {
  c.strokeStyle = c.fillStyle = ink;
  c.lineCap = c.lineJoin = "round";
  c.lineWidth = 12;
  for (const one of bends) line(c, one);
  c.beginPath();
  c.arc(...jack, 0, 7);
  c.fill();
  // The boule and its grooves, a gap round it.
  const disc = (r) => {
    c.beginPath();
    c.arc(boule[0], boule[1], r, 0, 7);
    c.fill();
  };
  c.save();
  c.globalCompositeOperation = "destination-out";
  disc(20.5);
  c.restore();
  disc(boule[2]);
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
export function apart(c, w, h, draw) {
  // Out of the page, see lib/boule-worker.js, there is no document.
  const sheet = globalThis.document ? Object.assign(document.createElement("canvas"), { width: w * 4, height: h * 4 }) : new OffscreenCanvas(w * 4, h * 4),
    o = sheet.getContext("2d");
  o.setTransform(4, 0, 0, 4, w * 2, h * 2);
  draw(o);
  c.drawImage(sheet, -w / 2, -h / 2, w, h);
}
export function msPastaga(c, ink) {
  c.save();
  c.translate(0, -16);
  wire(c, ink);
  c.restore();
  wired(c, "PASTAGA", 0, 51, 182, ink);
}
// Without its name, where there is little room: this box around it.
export const mark = { x: -92, y: -50, width: 188, height: 96 };
export function msMark(c, ink) {
  c.save();
  wire(c, ink);
  c.restore();
}
