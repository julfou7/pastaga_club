// Presentation only. Keys survive bracket redraws and saved games. Height (cm), age,
// build, face width, jaw, nose projection (mm), hair/hat volume (%), trim, gesture,
// rhythm (percent), shoulder excursion (degrees), optional left hand.
const cast = {
  "Zézette": [158, 61, 0, 0, 0, 0, 0, "", "roulé", 103, 6],
  "Mamie Simone": [152, 78, 6, -5, -9, 3, -22, "", "posé", 84, 4],
  "Papi Gaston": [162, 76, -8, -8, -5, 6, -17, "rond", "roulé", 87, 5],
  "Le Facteur": [177, 42, -9, -7, 5, 4, -23, "rasé", "ample", 110, 10],
  "Suzette": [164, 33, 8, 7, -9, -3, 22, "rond", "souple", 98, 8],
  "Marius": [169, 65, 0, 0, 0, 0, 0, "", "posé", 99, 5],
  "Le Notaire": [182, 62, 7, 8, 6, 3, 14, "carré", "posé", 92, 4],
  "Ginette": [165, 55, -7, -7, 8, 4, 27, "", "direct", 109, 5],
  "Riton": [174, 38, -10, -7, -9, -4, 12, "rasé", "souple", 104, 7, 1],
  "Raymonde": [160, 49, -5, 6, -7, -5, -28, "nu", "direct", 117, 9, 1],
  "Le Curé": [176, 58, -6, -10, -8, 6, 10, "rasé", "posé", 90, 3],
  "Bébert": [178, 52, 6, 9, -6, 5, -18, "rond", "souple", 108, 9],
  "Fanny": [168, 30, 0, 0, 0, 0, 0, "", "ample", 101, 8],
  "La Cigogne": [184, 28, -11, -8, -9, 6, 14, "nu", "ample", 88, 15, 1],
  "Josiane": [155, 57, 4, 9, 7, -4, 32, "", "ample", 94, 10],
  "Nénette": [156, 23, -7, 10, -10, -5, -25, "nu", "souple", 114, 11],
  "Balthazar": [191, 54, 9, 10, 4, 6, 26, "rond", "ample", 93, 12],
  "La Fourmi": [154, 36, -7, 4, -3, -5, -19, "carré", "posé", 107, 4],
  "Fernand": [172, 63, 7, 8, 5, -4, 19, "", "souple", 96, 12, 1],
  "Odette": [168, 68, -9, -9, -4, 6, 12, "nu", "ample", 89, 13],
  "La Tortue": [151, 64, 9, 11, 3, -5, -18, "", "roulé", 80, 3],
  "Titin": [172, 39, -10, 4, -9, -4, -18, "rasé", "direct", 118, 8],
  "Monsieur Paul": [181, 68, -5, -7, 11, 2, -10, "carré", "posé", 95, 6],
  "Loulou": [188, 34, -9, -9, 8, 3, -22, "soleil", "souple", 106, 12],
  "Marinette": [171, 45, 6, -6, 7, 3, -16, "carré", "posé", 86, 5],
  "Tonton Jo": [185, 56, 0, 0, 0, 0, 0, "", "rasant", 105, 11],
  "Jo le Bar": [181, 47, 0, 0, 0, 0, 0, "", "direct", 116, 9],
  "Nine": [172, 32, 0, 0, 0, 0, 0, "", "sec", 110, 7],
  "Toine": [164, 60, 8, 6, -10, -6, 6, "soleil", "souple", 101, 11],
  "Mireille": [175, 38, -7, -9, 3, 5, 8, "", "posé", 96, 7],
  "Féfé": [190, 44, -5, -6, 9, 6, 28, "carré", "ample", 103, 15],
  "Gégé la Gâchette": [176, 48, 7, 8, -8, -4, -21, "soleil", "sec", 120, 8],
  "La Foudre": [178, 26, 5, -6, 8, 2, -17, "nu", "sec", 119, 13, 1],
  "Le Boucher": [186, 48, 11, 11, 7, -2, 21, "", "rasant", 113, 16],
  "Lulu la Frappe": [162, 31, 11, 9, 6, 2, -12, "soleil", "direct", 114, 14],
  "Momo": [171, 58, 3, -6, -4, 4, -23, "rasé", "posé", 85, 8],
  "Paulette": [166, 54, -8, -7, 9, 2, -17, "nu", "sec", 102, 5, 1],
  "Le Cow-boy": [193, 49, -6, -8, 10, 4, 32, "soleil", "ample", 96, 16],
  "Tatie Colette": [157, 69, 7, 7, -8, 4, 19, "", "posé", 82, 6],
  "Le Minot": [170, 20, -12, 6, -11, -5, -27, "rasé", "sec", 121, 10],
  "La Comtesse": [179, 43, -9, -8, -7, 6, 28, "rond", "ample", 90, 12],
  "Nanar": [166, 62, 9, 11, 4, 3, -19, "rasé", "rasant", 111, 13, 1],
  "Coco": [166, 34, 5, 9, -7, -4, 9, "soleil", "souple", 98, 10, 1],
  "Le Plombier": [175, 56, 1, -5, 9, -5, 20, "rond", "rasant", 104, 8],
  "Rosalie": [174, 41, -7, -4, -10, 6, 22, "rond", "ample", 94, 14],
  "Marcello": [181, 39, -3, -9, -6, 7, 8, "rasé", "souple", 108, 13],
  "L’Huissier": [188, 58, -10, -10, 8, 6, -9, "carré", "direct", 112, 7],
  "Dylan du Camping": [176, 29, -6, 5, -8, -3, -15, "soleil", "ample", 97, 17, 1],
  "Yvonne": [159, 51, 7, 6, 8, 3, 14, "nu", "sec", 115, 7],
  "Capitaine Roger": [183, 70, 5, 6, 9, 6, 28, "soleil", "ample", 91, 16],
};

// Forward inclination, counter-swing, preparatory nod, follow-through.
const styles = {
  roulé: [8, 4, 2, 3], posé: [3, 2, 5, 2], ample: [7, 14, 3, 9],
  souple: [5, 9, 4, 6], direct: [2, 6, 1, 5], rasant: [10, 9, 2, 4], sec: [1, 5, 3, 3],
};
export const cupLooks = Object.fromEntries(Object.entries(cast).map(([name, row]) => {
  const [height, age, build, width, jaw, nose, volume, trim, style, rhythm, swing, left] = row;
  const [bend, counter, nod, finish] = styles[style];
  return [name, { name, height, age, build, width, jaw, nose, volume, trim,
    motion: { style, bend, counter, nod, finish, rhythm: rhythm / 100, swing, hand: left ? "left" : "right" } }];
}));

// Index in cast, not in a tournament bracket. Haircut, shirt panel, beard and hem.
const cuts = [
  "- bob cap crop bob", "- wave side curl high", "grey crop - bob wave",
  "side cap high cap bob", "crop curl grey wave high", "- - - crop bob",
  "wave cap high crop side", "grey curl cap bob high", "side wave curl grey bob",
  "side crop wave curl cap",
].join(" ").split(" ");
Object.values(cupLooks).forEach((look, i) => {
  const cut = cuts[i];
  if (cut === "-") return;
  const { width, jaw, volume, nose } = look;
  look.detail = {
    cut, panel: 1 + (i * 3 + Math.abs(jaw)) % 5, hem: (i % 4 - 2) * 0.032,
    bridge: nose * 0.038, cheek: volume / 30, chin: jaw / 11,
    eyes: (width - jaw) / 22, arch: Math.sign(volume) * (0.4 + Math.abs(nose) / 11),
    shave: [3, 8, 10, 18, 22, 28, 35, 39, 41, 45].includes(i),
    colour: look.age >= 60 ? [0x9c9387,0xd5cbbd,0x756b60][i%3] :
      [0x38241b,0x241b19,0x673729,0x352824,0xa97543,0x171519,0x52291a][(i+Math.abs(nose))%7],
  };
});
