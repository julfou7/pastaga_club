import { dressed } from "./tenues.mjs";
import { pointerOf, profileOf } from "./gesture-profiles.mjs";

// Presentation only. Keys survive bracket redraws and saved games. Height (cm), age,
// build, face width, jaw, nose projection (mm), cheeks, gesture,
// rhythm (percent), shoulder excursion (degrees), optional left hand.
const cast = {
  "Zézette": [158, 61, 0, 0, 0, 0, 0, "roulé", 103, 6],
  "Mamie Simone": [152, 78, 6, -5, -9, 3, -22, "posé", 84, 4],
  "Papi Gaston": [162, 76, -8, -8, -5, 6, -17, "roulé", 87, 5],
  "Le Facteur": [177, 42, -9, -7, 5, 4, -23, "ample", 110, 10],
  "Suzette": [164, 33, 8, 7, -9, -3, 22, "souple", 98, 8],
  "Marius": [169, 65, 0, 0, 0, 0, 0, "posé", 99, 5],
  "Le Notaire": [182, 62, 7, 8, 6, 3, 14, "posé", 92, 4],
  "Ginette": [165, 55, -7, -7, 8, 4, 27, "direct", 109, 5],
  "Riton": [174, 38, -10, -7, -9, -4, 12, "souple", 104, 7, 1],
  "Raymonde": [160, 49, -5, 6, -7, -5, -28, "direct", 117, 9, 1],
  "Le Curé": [176, 58, -6, -10, -8, 6, 10, "posé", 90, 3],
  "Bébert": [178, 52, 6, 9, -6, 5, -18, "souple", 108, 9],
  "Fanny": [168, 30, 0, 0, 0, 0, 0, "ample", 101, 8],
  "La Cigogne": [184, 28, -11, -8, -9, 6, 14, "ample", 88, 15, 1],
  "Josiane": [155, 57, 4, 9, 7, -4, 32, "ample", 94, 10],
  "Nénette": [156, 23, -7, 10, -10, -5, -25, "souple", 114, 11],
  "Balthazar": [191, 54, 9, 10, 4, 6, 26, "ample", 93, 12],
  "La Fourmi": [154, 36, -7, 4, -3, -5, -19, "posé", 107, 4],
  "Fernand": [172, 63, 7, 8, 5, -4, 19, "souple", 96, 12, 1],
  "Odette": [168, 68, -9, -9, -4, 6, 12, "ample", 89, 13],
  "La Tortue": [151, 64, 9, 11, 3, -5, -18, "roulé", 80, 3],
  "Titin": [172, 39, -10, 4, -9, -4, -18, "direct", 118, 8],
  "Monsieur Paul": [181, 68, -5, -7, 11, 2, -10, "posé", 95, 6],
  "Loulou": [188, 34, -9, -9, 8, 3, -22, "souple", 106, 12],
  "Marinette": [171, 45, 6, -6, 7, 3, -16, "posé", 86, 5],
  "Tonton Jo": [185, 56, 0, 0, 0, 0, 0, "rasant", 105, 11],
  "Jo le Bar": [181, 47, 0, 0, 0, 0, 0, "direct", 116, 9],
  "Nine": [172, 32, 0, 0, 0, 0, 0, "sec", 110, 7],
  "Toine": [164, 60, 8, 6, -10, -6, 6, "souple", 101, 11],
  "Mireille": [175, 38, -7, -9, 3, 5, 8, "posé", 96, 7],
  "Féfé": [190, 44, -5, -6, 9, 6, 28, "ample", 103, 15],
  "Gégé la Gâchette": [176, 48, 7, 8, -8, -4, -21, "sec", 120, 8],
  "La Foudre": [178, 26, 5, -6, 8, 2, -17, "sec", 119, 13, 1],
  "Le Boucher": [186, 48, 11, 11, 7, -2, 21, "rasant", 113, 16],
  "Lulu la Frappe": [162, 31, 11, 9, 6, 2, -12, "direct", 114, 14],
  "Momo": [171, 58, 3, -6, -4, 4, -23, "posé", 85, 8],
  "Paulette": [166, 54, -8, -7, 9, 2, -17, "sec", 102, 5, 1],
  "Le Cow-boy": [193, 49, -6, -8, 10, 4, 32, "ample", 96, 16],
  "Tatie Colette": [157, 69, 7, 7, -8, 4, 19, "posé", 82, 6],
  "Le Minot": [170, 20, -12, 6, -11, -5, -27, "sec", 121, 10],
  "La Comtesse": [179, 43, -9, -8, -7, 6, 28, "ample", 90, 12],
  "Nanar": [166, 62, 9, 11, 4, 3, -19, "rasant", 111, 13, 1],
  "Coco": [166, 34, 5, 9, -7, -4, 9, "souple", 98, 10, 1],
  "Le Plombier": [175, 56, 1, -5, 9, -5, 20, "rasant", 104, 8],
  "Rosalie": [174, 41, -7, -4, -10, 6, 22, "ample", 94, 14],
  "Marcello": [181, 39, -3, -9, -6, 7, 8, "souple", 108, 13],
  "L’Huissier": [188, 58, -10, -10, 8, 6, -9, "direct", 112, 7],
  "Dylan du Camping": [176, 29, -6, 5, -8, -3, -15, "ample", 97, 17, 1],
  "Yvonne": [159, 51, 7, 6, 8, 3, 14, "sec", 115, 7],
  "Capitaine Roger": [183, 70, 5, 6, 9, 6, 28, "ample", 91, 16],
};

// How each one shoots, then points: the styles of « Mon joueur » (lib/gesture-profiles.mjs), « - » for the usual gesture, played
// with the movements of `styles` below. Always the same for someone, and no two have the same pair. The hand
// is the one of `cast`. Only for show, like the rest.
const throws = {
  "Zézette": "piquet taupe",
  "Mamie Simone": "tranquille penseur",
  "Papi Gaston": "tranquille taupe",
  "Le Facteur": "phare grue",
  "Suzette": "archer -",
  "Marius": "- metronome",
  "Le Notaire": "piquet metronome",
  "Ginette": "eclair boxeur",
  "Riton": "faucheur boxeur",
  "Raymonde": "goeland moulin",
  "Le Curé": "tranquille metronome",
  "Bébert": "equerre penseur",
  "Fanny": "phare clocher",
  "La Cigogne": "goeland grue",
  "Josiane": "archer clocher",
  "Nénette": "equerre moulin",
  "Balthazar": "phare moulin",
  "La Fourmi": "piquet penseur",
  "Fernand": "aerien moulin",
  "Odette": "archer grue",
  "La Tortue": "equerre taupe",
  "Titin": "eclair moulin",
  "Monsieur Paul": "- penseur",
  "Loulou": "- clocher",
  "Marinette": "piquet -",
  "Tonton Jo": "equerre -",
  "Jo le Bar": "eclair -",
  "Nine": "piquet clocher",
  "Toine": "- boxeur",
  "Mireille": "archer metronome",
  "Féfé": "phare boxeur",
  "Gégé la Gâchette": "eclair taupe",
  "La Foudre": "aerien clocher",
  "Le Boucher": "equerre boxeur",
  "Lulu la Frappe": "phare -",
  "Momo": "tranquille -",
  "Paulette": "faucheur metronome",
  "Le Cow-boy": "archer boxeur",
  "Tatie Colette": "tranquille clocher",
  "Le Minot": "eclair penseur",
  "La Comtesse": "archer penseur",
  "Nanar": "plongeur taupe",
  "Coco": "plongeur -",
  "Le Plombier": "- taupe",
  "Rosalie": "phare metronome",
  "Marcello": "- moulin",
  "L’Huissier": "piquet grue",
  "Dylan du Camping": "goeland clocher",
  "Yvonne": "eclair grue",
  "Capitaine Roger": "tranquille grue",
};

// What each has on the head, at the names of lib/perso.mjs (and « epis », « ondes », « bandeau » of lib/coiffe.js): haircut,
// beard, hat, glasses. No hat nor glasses named: those of the body they have. The colours are in lib/joueurs.mjs, one for the
// hair, the beard and the eyebrows. The six who gave their body are not here: they keep their own head.
const heads = {
  "Mamie Simone": "boucles",
  "Papi Gaston": "couronne aucune - vue",
  "Le Facteur": "court moustache casquette",
  "Suzette": "carre",
  "Le Notaire": "raie bouc aucun vue",
  "Ginette": "carre",
  "Riton": "epis courte",
  "Raymonde": "chignon",
  "Le Curé": "couronne aucune - rondes",
  "Bébert": "couronne moustache petard-bob",
  "La Cigogne": "queue",
  "Josiane": "boucles",
  "Nénette": "tresse aucune petard-bob",
  "Balthazar": "banane guidon beret",
  "La Fourmi": "chignon",
  "Fernand": "court moustache",
  "Odette": "ondes",
  "La Tortue": "carre aucune capeline",
  "Titin": "rase jours obtus-filet",
  "Monsieur Paul": "couronne courte",
  "Loulou": "ondes jours aucun soleil",
  "Marinette": "queue aucune ms-casquette vue",
  "Toine": "couronne gauloise bob",
  "Mireille": "carre aucune aucun",
  "Féfé": "rase bouc",
  "Gégé la Gâchette": "banane moustache aucun soleil",
  "La Foudre": "boucles",
  "Le Boucher": "brosse gauloise",
  "Lulu la Frappe": "queue aucune fede-casquette",
  "Momo": "ondes moustache",
  "Paulette": "chignon",
  "Le Cow-boy": "court guidon paille",
  "Tatie Colette": "boucles",
  "Le Minot": "epis aucune elderape-casquette",
  "La Comtesse": "chignon aucune beret",
  "Nanar": "couronne longue petard-filet",
  "Coco": "locks",
  "Le Plombier": "court moustache fer-casquette",
  "Rosalie": "tresse",
  "Marcello": "banane jours aucun soleil",
  "L’Huissier": "raie aucune aucun rondes",
  "Dylan du Camping": "ondes courte",
  "Yvonne": "ondes aucune ms-casquette",
  "Capitaine Roger": "court courte marin",
};
function headOf(line) {
  const [coupe, barbe = "aucune", chapeau = "-", lunettes = "-"] = line.split(" ");
  return { coupe, barbe, chapeau: chapeau === "-" ? undefined : chapeau, lunettes: lunettes === "-" ? undefined : lunettes };
}
// The rest of their face, small enough to stay a face, the panel of their shirt and the length of their shorts. `i`: their
// place in `cast`, not in a tournament.
function detailOf([, , , width, jaw, nose, cheeks], i) {
  return {
    panel: 1 + (i * 3 + Math.abs(jaw)) % 5, hem: (i % 4 - 2) * 0.032,
    bridge: nose * 0.023, cheek: cheeks / 50, chin: jaw / 18,
    eyes: (width - jaw) / 36, arch: Math.sign(cheeks) * (0.25 + Math.abs(nose) / 18),
  };
}

// What each one's face says at rest, see `calm` in lib/lanceur.js: from the serious one to the one who laughs at everything.
const moods = [[0.8, 0.6], [0.55, 0.45], [1, 0.8], [0.7, 0.35], [0.6, 0.85], [0.9, 0.5], [0.4, 0.6]];
const moodOf = (i) => ({ sourire: moods[i % 7][0], sourcils: moods[i % 7][1], plisse: 0.6 });

// Forward inclination, counter-swing, preparatory nod, follow-through.
const styles = {
  roulé: [8, 4, 2, 3], posé: [3, 2, 5, 2], ample: [7, 14, 3, 9],
  souple: [5, 9, 4, 6], direct: [2, 6, 1, 5], rasant: [10, 9, 2, 4], sec: [1, 5, 3, 3],
};
export const cupLooks = Object.fromEntries(Object.entries(cast).map(([name, row], i) => {
  const [height, age, build, width, jaw, nose, , style, rhythm, swing, left] = row;
  const [shot, point] = throws[name].split(" "),
    hand = left ? "left" : "right",
    tire = profileOf(shot);
  const [bend, counter, nod, finish] = styles[style];
  return [name, { name, key: name, tenue: dressed[name], coiffe: heads[name] && headOf(heads[name]), detail: heads[name] && detailOf(row, i), mood: moodOf(i), height, age, build, width, jaw, nose,
    motion: { style, bend, counter, nod, finish, rhythm: rhythm / 100, swing, hand, tire, pointe: point === "-" ? null : pointerOf(point, { hand }) } }];
}));
