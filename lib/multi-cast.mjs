// The server draws these seats once, after roles and the game id are known. The roster,
// bodies, gestures and actual items stay in their existing catalogues.
import { players } from "./joueurs.mjs";
import { freeSeries, seriesFor } from "./collection.mjs";

// Preferred finish, jack, ring and bag. Only the finish may yield to another player's colour.
const gear = {
  "Zézette": "marbre rose lavande valisette",
  "Mamie Simone": "tonton marbre menthe coffret",
  "Papi Gaston": "pape obtus corail coffret",
  "Le Facteur": "brosse decathlong jaune decathlong",
  "Suzette": "berlingot rose lavande valisette",
  "Marius": "bronze obtus marine toile",
  "Le Notaire": "damas tricolore zinc cuir",
  "Ginette": "inox oranginette damier valisette",
  "Riton": "brut epique ardoise chaussette",
  "Raymonde": "laiton marbre solaire cuir",
  "Le Curé": "nacre coq laurier coffret",
  "Bébert": "plage oranginette jaune porte-boules",
  "Fanny": "or fanny tricolore concours",
  "La Cigogne": "glace fluo vert decathlong",
  "Josiane": "brosse oranginette menthe coffret",
  "Nénette": "plage fluo damier chaussette",
  "Balthazar": "verre epique solaire coffret",
  "La Fourmi": "couture ms cible concours",
  "Fernand": "brut terrain pliant chaussette",
  "Odette": "miroir coq laurier cuir",
  "La Tortue": "cloutee terrain vert cuir",
  "Titin": "noire obtus rouge decathlong",
  "Monsieur Paul": "olivier marbre zinc cuir",
  "Loulou": "dimanche ms marine decathlong",
  "Marinette": "dimanche ms menthe decathlong",
  "Tonton Jo": "tonton obtus-rouge pliant coffret",
  "Jo le Bar": "pape epique rouge cuir",
  "Nine": "lave fluo abeille concours",
  "Toine": "inox obtus jaune decathlong",
  "Mireille": "laiton coq lavande cuir",
  "Féfé": "meteorite coq finaliste concours",
  "Gégé la Gâchette": "brosse ms cible toile",
  "La Foudre": "treize epique abeille concours",
  "Le Boucher": "brosse obtus-rouge damier cuir",
  "Lulu la Frappe": "noire tricolore marine toile",
  "Momo": "dimanche ms rouge valisette",
  "Paulette": "tendre tricolore lavande concours",
  "Le Cow-boy": "cloutee marbre solaire cuir",
  "Tatie Colette": "tonton rose jaune valisette",
  "Le Minot": "inox decathlong vert decathlong",
  "La Comtesse": "nacre marbre laurier cuir",
  "Nanar": "plage terrain pliant porte-boules",
  "Coco": "cloutee oranginette vert porte-boules",
  "Le Plombier": "brut obtus zinc toile",
  "Rosalie": "glace rose cible decathlong",
  "Marcello": "bronze fanny solaire coffret",
  "L’Huissier": "mat obtus-rouge ardoise cuir",
  "Dylan du Camping": "berlingot decathlong pliant chaussette",
  "Yvonne": "dimanche ms cible valisette",
  "Capitaine Roger": "fume obtus-rouge marine cuir",
};

export function gearOf(name) {
  const [boules, but, rond, sac] = gear[name].split(" ");
  return { boules, but: "but-" + but, rond, sac: "sac-" + sac };
}

// Reserve signature finishes first, after humans. When two players want the same
// tone, assign all remaining favourites before looking for substitutes.
export const legends = ["Fanny", "La Fourmi", "Monsieur Paul", "Nine", "Féfé", "Capitaine Roger"];
export function equipCast(g) {
  if (g.kid || g.players.some((p) => p?.kid)) return;
  const worn = [], seats = [];
  for (const [i, p] of g.players.entries()) {
    if (!p) continue;
    if (!p.bot || p.standIn) worn.push(seriesFor(g, i, p.kit));
    else if (Object.hasOwn(gear, p.name)) seats.push(p);
  }
  seats.sort((a, b) => Number(legends.includes(b.name)) - Number(legends.includes(a.name)) ||
    players[b.name].stars - players[a.name].stars);
  const pending = [];
  for (const p of seats) {
    Object.assign(p, gearOf(p.name), { cast: true });
    if (freeSeries(p.boules, worn) === p.boules) worn.push(p.boules);
    else pending.push(p);
  }
  for (const p of pending) {
    p.boules = freeSeries(p.boules, worn, players[p.name].stars >= 3);
    worn.push(p.boules);
  }
}

export function castMulti(g, reserves) {
  const used = new Set();
  const key = (name) => name.trim().toLowerCase();
  g.players.forEach((p, i) => {
    if (!p) return;
    // Avoid the previous draw on a rematch, even if roles were exchanged.
    if (p.cast || !p.bot || p.standIn) used.add(key(p.name));
    if (!p.bot || p.standIn) {
      used.add(key(reserves[i])); // the stand-in if this person leaves
    }
  });
  for (const [i, p] of g.players.entries()) {
    if (!p?.bot || p.standIn) continue;
    const pool = Object.values(players).filter(({ name, role }) =>
      (p.kit === 1 || role === p.kit) && !used.has(key(name)));
    const { name } = pool[(parseInt(g.id || "0", 36) + i * 17) % pool.length];
    used.add(key(name));
    p.name = name;
  }
  equipCast(g);
}
