import { fitting } from "/lib/fitting.js";
import { usual, groups } from "/lib/perso.mjs";

const rows = [
  [
    "BORD DE MER",
    "Départ",
    {
      haut: "calanque",
      bas: "short",
      bascol: "sable",
      coupe: "boucles",
      poignet: "bracelet",
      ceinture: "chiffon",
      chapeau: "bob",
      chapeaucol: "kaki",
    },
  ],
  [
    "CLUB",
    "Campagne de tir · niveau 3",
    { haut: "mistral", bas: "jean", bascol: "marine", chapeau: "casquette", poignet: "bracelet", ceinture: "chiffon" },
  ],
  [
    "SÉLECTION",
    "Tournoi à deux · 1 titre",
    { haut: "archipel", base: "femme", coupe: "chignon", cheveux: "brun", bas: "survet", poignet: "montre", ceinture: "metre" },
  ],
  [
    "ÉDITION SPÉCIALE",
    "Premium · essai uniquement",
    { haut: "minuit", coupe: "raie", barbe: "moustache", bas: "survet", ceinture: "sacoche", poignet: "or", lunettes: "soleil" },
  ],
];
const sponsors = location.search.includes("sponsors");
if (sponsors)
  rows.splice(
    0,
    4,
    ...[
      ["Sans sponsor", "aucun", ""],
      ["TCHATCHE PIZZA", "tchatche", "Départ"],
      ["DÉCATHLONG", "decathlong", "10 victoires"],
      ["OBTUS", "obtus", "1 titre en tournoi à deux"],
    ].map(([label, id, goal]) => [label, goal, { haut: "mistral", bas: "survet", coupe: "court", poitrail: id, dossard: id, manches: id }]),
  );
window.prises = async () => {
  const canvas = document.querySelector("canvas"),
    room = fitting(canvas);
  const board = document.createElement("canvas");
  board.width = 2220;
  board.height = 2580;
  const c = board.getContext("2d");
  function label(text, x, y, size, colour = "#172e43") {
    c.fillStyle = colour;
    c.font = "bold " + size + "px sans-serif";
    c.fillText(text, x, y);
  }
  c.fillStyle = "#fcf7eb";
  c.fillRect(0, 0, 2220, 2580);
  c.fillStyle = "#112942";
  c.fillRect(0, 0, 2220, 155);
  label("PASTAGA CLUB    /    MON PERSO", 58, 54, 28, "#ffcb45");
  label(sponsors ? "Veste Mistral   ·   Sponsors au choix" : "Du loisir à la compétition", 56, 121, 51, "white");
  for (let j = 0; j < rows.length; j++) {
    const [category, goal, choices] = rows[j],
      y = 184 + 590 * j;
    c.fillStyle = j % 2 ? "#e2edf0" : "#f5ecd9";
    c.fillRect(40, y, 2140, 565);
    label(category, 78, y + 204, 23, "#14766d");
    label(groups.haut.options[choices.haut].name, 76, y + 268, 40);
    label(goal, 78, y + 320, 24);
    for (let i = 0; i < 4; i++) {
      await room.show({ ...usual, ...choices }, i % 2 === 1, i >= 2);
      const w = i < 2 ? 355 : 426,
        x = 570 + i * 355 + (i === 3 ? 71 : 0);
      c.save();
      c.beginPath();
      c.rect(x, y + 5, w, 555);
      c.clip();
      c.drawImage(canvas, x, y + 6, w, (w * 510) / 345);
      c.restore();
    }
  }
  label(
    sponsors
      ? "Moteur du jeu    •    Conditions des sponsors uniquement    •    Écusson fédéral fixe"
      : "Moteur du jeu    •    Vue de face et de dos    •    Conditions du haut uniquement",
    56,
    2560,
    24,
  );
  await fetch(sponsors ? "/sponsors.jpg" : "/vestiaire.jpg", {
    method: "POST",
    body: await new Promise((ok) => board.toBlob(ok, "image/jpeg", 0.93)),
  });
  room.dispose();
  return sponsors ? "sponsors.jpg" : "vestiaire.jpg";
};
window.pret = true;
