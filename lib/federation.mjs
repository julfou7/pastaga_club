// A rooster with three tail feathers and a jack, in a hexagonal cloth patch.
export function federation(c, x, y, size, board = false) {
  c.save();
  c.translate(x, y);
  c.scale(size / 100, size / 100);
  const gold = "#ffd16c",
    navy = "#0b2345",
    red = "#eb3443",
    white = "#fff9e9";
  function path(d, colour) {
    c.fillStyle = colour;
    c.fill(new Path2D(d));
  }
  path("M0 -49 L44 -30 V24 L0 49 L-44 24 V-30Z", gold);
  path("M0 -46 L41 -28 V22 L0 46 L-41 22 V-28Z", navy);
  c.strokeStyle = gold;
  c.setLineDash([2, 2]);
  c.lineWidth = 0.75;
  c.stroke(new Path2D("M0 -43L38 -26V20L0 43L-38 20V-26Z"));
  path("M-8 9Q-25 -3 -34 11Q-29 -10 -13 -3Q-25 -16 -36 -7Q-27 -27 -9 -11Q-18 -25 -28 -21Q-12 -36 -3 -9L3 6Z", "#438fff");
  path("M-20 -9Q-2 3 5 -19Q7 -30 21 -24L26 -17L19 -15Q21 15 3 13Q-11 12 -20 -9", white);
  path("M5 -23Q1 -31 8 -30Q11 -40 16 -31Q25 -36 21 -25Q13 -29 5 -23M19 -14Q31 -14 24 -6Q20 -5 19 -14", red);
  path("M21 -20L32 -17L21 -15", gold);
  for (const [a, b, r, fill] of [
    [16, -20, 2, navy],
    [28, 5, 5, gold],
  ]) {
    c.fillStyle = fill;
    c.beginPath();
    c.arc(a, b, r, 0, Math.PI * 2);
    c.fill();
  }
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = white;
  c.font = "900 16px sans-serif";
  c.fillText("FFP", 0, 24);
  if (board) {
    c.textAlign = "left";
    c.font = "900 44px sans-serif";
    c.fillText("FF PASTAGA", 58, -14);
    c.fillStyle = gold;
    c.font = "bold 23px sans-serif";
    c.fillText("& JEU PROVENÇAL", 60, 23);
  }
  c.restore();
}
