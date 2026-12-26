// The logo of L'ÉPIQUE, the sports daily of the game: a parody, its letters drawn for the game from straight lines and
// a few curves. Never trace the logo of a real paper, nor use its file.
// Each letter stands upright, its capitals from 0 (top) to 100 (foot), and `at` gives its place. The drawing leans them.
const letters = [
  { at: 0, path: "M-8 0H32V76H70L64 100H0V17H-8Z" }, // L
  { at: 52, path: "M0 0H29V20L12 44H-4L5 22H0Z" }, // the apostrophe
  { at: 97, path: "M-8 0H68L63 24H32V38H60V61H32V76H71L65 100H0V17H-8Z" }, // É
  { at: 97, path: "M22 -11L36 -36H66L44 -11Z" }, // its accent
  { at: 180, path: "M-8 0H42Q76 0 76 33Q76 67 42 67H32V100H0V17H-8ZM32 22V45H37Q45 45 45 33.5Q45 22 37 22Z" }, // P
  { at: 270, path: "M-8 0H32V100H0V17H-8Z" }, // I
  { at: 314, path: "M40 -2C67 -2 82 16 82 50C82 84 67 102 40 102C13 102 -2 84 -2 50C-2 16 13 -2 40 -2ZM40 22C33 22 31 32 31 50C31 68 33 78 40 78C47 78 49 68 49 50C49 32 47 22 40 22Z" }, // Q
  { at: 314, path: "M44 68H68L92 116H62Z" }, // its tail
  { at: 412, path: "M-8 0H32V63Q32 77 40.5 77Q49 77 49 63V0H81V65Q81 102 40.5 102Q0 102 0 65V17H-8Z" }, // U
  { at: 507, path: "M-8 0H68L63 24H32V38H60V61H32V76H71L65 100H0V17H-8Z" }, // E
];
// `lean`: how far the letters slant. `box`: the pale plate behind, around the capitals, slanted like them.
const lean = 0.24,
  long = 578,
  box = { side: 34, up: 52, down: 52 };
export const epique = { red: "#d8180f", paper: "#f7f2e4", width: long + 2 * box.side };
// Draws it around (x, y), the capitals `tall` high and centred on `y`.
export function drawEpique(c, x, y, tall) {
  const k = tall / 100;
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  c.transform(1, 0, -lean, 1, 0, 0);
  c.fillStyle = epique.paper;
  c.fillRect(-epique.width / 2, -50 - box.up, epique.width, 100 + box.up + box.down);
  c.fillStyle = epique.red;
  for (const { at, path } of letters) {
    c.save();
    c.translate(at - long / 2, -50);
    c.fill(new Path2D(path), "evenodd");
    c.restore();
  }
  c.restore();
}
