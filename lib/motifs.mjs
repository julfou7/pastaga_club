// Prints that several clothes share: hats (lib/peinture-tete.js) and shoes (lib/peinture-pieds.js). Each fills the box x, y, w, h of
// a canvas in metres, and always comes out the same.
const draws = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647;
const blob = (c, draw, x, y, r, flat = 1, turn = 0, rough = 0.5) => {
  c.beginPath();
  for (let k = 0; k < 12; k++) {
    const t = (k / 12) * 2 * Math.PI,
      q = r * (1 - rough / 2 + rough * draw()),
      [a, b] = [q * Math.cos(t), q * flat * Math.sin(t)];
    c.lineTo(x + a * Math.cos(turn) - b * Math.sin(turn), y + a * Math.sin(turn) + b * Math.cos(turn));
  }
  c.closePath();
  c.fill();
};
const grid = (x, y, w, h, pas, each) => {
  for (let j = 0, v = y; v < y + h + pas; v += pas * 0.86, j++) for (let u = x + (j % 2) * pas * 0.5; u < x + w + pas; u += pas) each(u, v);
};
// Woodland shapes, laid one over the other.
export function camouflage(c, { teintes, pas = 0.03 }, x, y, w, h) {
  const draw = draws(37);
  for (const colour of teintes) {
    c.fillStyle = colour;
    grid(x, y, w, h, pas * 1.25, (u, v) => blob(c, draw, u + pas * draw(), v + pas * draw(), pas * (0.4 + 0.25 * draw()), 0.55, draw() * 1.6 - 0.8, 0.7));
  }
}
// A leopard: broken rings around a warmer middle.
export function leopard(c, { teintes: [dark, warm], pas = 0.014 }, x, y, w, h) {
  const draw = draws(59);
  grid(x, y, w, h, pas, (u, v) => {
    const [a, b, turn] = [u + pas * 0.3 * (draw() - 0.5), v + pas * 0.3 * (draw() - 0.5), draw() * 6];
    c.fillStyle = warm;
    blob(c, draw, a, b, pas * 0.27, 0.85, turn);
    c.strokeStyle = dark;
    c.lineWidth = pas * 0.15;
    c.lineCap = "round";
    for (let k = 0; k < 3; k++) {
      c.beginPath();
      c.arc(a, b, pas * 0.3, turn + k * 2.1, turn + k * 2.1 + 0.9 + 0.7 * draw());
      c.stroke();
    }
  });
}
// The seeds of a watermelon, point up.
export function graines(c, { teinte, pas = 0.026 }, x, y, w, h) {
  c.fillStyle = teinte;
  grid(x, y, w, h, pas, (u, v) => {
    c.beginPath();
    c.moveTo(u, v + 0.0046);
    c.bezierCurveTo(u + 0.0036, v, u + 0.0026, v - 0.0036, u, v - 0.0036);
    c.bezierCurveTo(u - 0.0026, v - 0.0036, u - 0.0036, v, u, v + 0.0046);
    c.fill();
  });
}
// Drops of paint.
export function taches(c, { teintes, n = 60 }, x, y, w, h) {
  const draw = draws(83);
  for (let i = 0; i < n; i++) {
    c.fillStyle = teintes[Math.floor(draw() * teintes.length)];
    blob(c, draw, x + w * draw(), y + h * draw(), 0.0018 + 0.012 * draw() ** 2.5, 1, 0, 0.25);
  }
}
