// Logos of the parody brands that make clothes, drawn for the game: see docs/MARQUES.md. Never the real name, logo or slogan of a
// brand. Each one is drawn around 0, 0, y downwards, `size` units wide once scaled.
import { drawDecathlong, decathlong } from "./brands.mjs";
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
// The « É » made of three rolling boules and their tracks.
function mark(c, ink) {
  c.strokeStyle = c.fillStyle = ink;
  c.lineCap = "round";
  c.lineWidth = 8;
  for (const [y, long] of [[-26, 46], [0, 34], [26, 46]]) {
    c.beginPath();
    c.moveTo(-34, y);
    c.lineTo(-34 + long, y);
    c.stroke();
    c.beginPath();
    c.arc(-34 + long + 15, y, 10.5, 0, 7);
    c.fill();
  }
  c.beginPath();
  c.moveTo(-34, -26);
  c.quadraticCurveTo(-52, 0, -34, 26);
  c.stroke();
  // Its accent is a jack that jumps.
  c.beginPath();
  c.arc(16, -50, 6, 0, 7);
  c.fill();
}
const brands = {
  // 200 wide.
  emesse: {
    wide: 200,
    draw(c, ink) {
      c.save();
      c.translate(0, -34);
      c.scale(1.15, 1.15);
      mark(c, ink);
      c.restore();
      words(c, "ÉMESSE", 0, 62, 196, 40, ink);
      words(c, "ON Y VA TOUS LES DIMANCHES", 0, 82, 192, 10, ink);
    },
  },
  "emesse-mot": {
    wide: 200,
    draw(c, ink) {
      c.save();
      c.translate(-72, 4);
      c.scale(0.62, 0.62);
      mark(c, ink);
      c.restore();
      words(c, "ÉMESSE", 32, 18, 132, 38, ink);
    },
  },
  // A boule that goes sideways, its track crossing out the straight way.
  travers: {
    wide: 200,
    draw(c, ink) {
      c.save();
      c.transform(1, 0, -0.22, 1, 0, 0);
      words(c, "TRAVERS", 0, 14, 184, 40, ink);
      c.restore();
      c.strokeStyle = c.fillStyle = ink;
      c.lineWidth = 5;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(-92, 30);
      c.bezierCurveTo(-30, 18, 10, 44, 74, 26);
      c.stroke();
      c.beginPath();
      c.arc(86, 24, 8, 0, 7);
      c.fill();
    },
  },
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
  decathlong: { wide: decathlong.width, draw(c, ink) { c.translate(-decathlong.width / 2, -decathlong.height / 2); drawDecathlong(c, ink); } },
};
export function drawBrand(c, brand, wide, ink) {
  const one = brands[brand];
  c.save();
  c.scale(wide / one.wide, wide / one.wide);
  one.draw(c, ink);
  c.restore();
}
