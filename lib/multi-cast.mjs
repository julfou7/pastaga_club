// The server draws these seats once, after roles and the game id are known. The roster,
// bodies, gestures and actual items stay in their existing catalogues.
import { players } from "./joueurs.mjs";
import { freeSeries, seriesFor } from "./collection.mjs";

// Preferred finish, jack, ring and bag. Only the finish may yield to another player's colour.
const gear = {
  "Zézette": "nacre rose lavande cuir",
  "Mamie Simone": "olivier marbre menthe coffret",
  "Papi Gaston": "pape obtus corail cuir",
  "Le Facteur": "brosse decathlong jaune decathlong",
  "Suzette": "berlingot rose lavande valisette",
  "Marius": "bronze obtus marine toile",
  "Le Notaire": "damas tricolore zinc cuir",
  "Ginette": "marbre oranginette damier valisette",
  "Riton": "brut epique ardoise chaussette",
  "Raymonde": "laiton marbre solaire cuir",
  "Le Curé": "nacre coq laurier coffret",
  "Bébert": "plage oranginette jaune porte-boules",
  "Fanny": "or fanny tricolore concours",
  "La Cigogne": "glace fluo vert decathlong",
  "Josiane": "olivier oranginette menthe coffret",
  "Nénette": "berlingot fluo damier chaussette",
  "Balthazar": "meteorite epique solaire coffret",
  "La Fourmi": "mat obtus cible concours",
  "Fernand": "brut terrain pliant chaussette",
  "Odette": "miroir coq laurier cuir",
  "La Tortue": "cloutee terrain vert cuir",
  "Titin": "noire obtus rouge toile",
  "Monsieur Paul": "tonton tricolore zinc cuir",
  "Loulou": "dimanche ms marine decathlong",
  "Marinette": "couture ms menthe concours",
  "Tonton Jo": "tonton obtus-rouge pliant coffret",
  "Jo le Bar": "pape epique rouge cuir",
  "Nine": "lave fluo abeille concours",
  "Toine": "inox obtus jaune toile",
  "Mireille": "laiton coq lavande cuir",
  "Féfé": "or tricolore finaliste concours",
  "Gégé la Gâchette": "tendre ms cible concours",
  "La Foudre": "meteorite epique abeille decathlong",
  "Le Boucher": "brosse obtus-rouge damier cuir",
  "Lulu la Frappe": "miroir tricolore marine concours",
  "Momo": "treize ms rouge valisette",
  "Paulette": "couture tricolore lavande concours",
  "Le Cow-boy": "cloutee marbre solaire cuir",
  "Tatie Colette": "marbre rose jaune valisette",
  "Le Minot": "verre decathlong vert decathlong",
  "La Comtesse": "nacre marbre laurier cuir",
  "Nanar": "plage terrain pliant porte-boules",
  "Coco": "olivier oranginette vert porte-boules",
  "Le Plombier": "brut obtus zinc toile",
  "Rosalie": "glace rose cible decathlong",
  "Marcello": "bronze fanny solaire coffret",
  "L’Huissier": "noire obtus-rouge ardoise cuir",
  "Dylan du Camping": "berlingot decathlong pliant chaussette",
  "Yvonne": "dimanche ms cible valisette",
  "Capitaine Roger": "fume coq marine coffret",
};

export function gearOf(name) {
  const [boules, but, rond, sac] = gear[name].split(" ");
  return { boules, but: "but-" + but, rond, sac: "sac-" + sac };
}

export function castMulti(g, reserves) {
  const used = new Set(), taken = [];
  const key = (name) => name.trim().toLowerCase();
  g.players.forEach((p, i) => {
    if (!p) return;
    // Avoid the previous draw on a rematch, even if roles were exchanged.
    if (p.cast || !p.bot || p.standIn) used.add(key(p.name));
    if (!p.bot || p.standIn) {
      used.add(key(reserves[i])); // the stand-in if this person leaves
      taken.push(seriesFor(g, i, p.kit));
    }
  });
  for (const [i, p] of g.players.entries()) {
    if (!p?.bot || p.standIn) continue;
    const pool = Object.values(players).filter(({ name, role }) =>
      (p.kit === 1 || role === p.kit) && !used.has(key(name)));
    const { name } = pool[(parseInt(g.id || "0", 36) + i * 17) % pool.length];
    const kit = gearOf(name);
    kit.boules = freeSeries(kit.boules, taken);
    used.add(key(name));
    taken.push(kit.boules);
    Object.assign(p, kit, { name, cast: true });
  }
}
