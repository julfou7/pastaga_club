// node art/lanceur/inventaire.mjs
import { writeFileSync } from "node:fs";
import { catalog } from "../../lib/vestiaire.mjs";
import { kinds, slots } from "../../lib/skins.mjs";
import { groups } from "../../lib/perso.mjs";

const equipment = Object.fromEntries(slots);
const rows = [
  "# Inventaire du vestiaire",
  "",
  "Généré par `node art/lanceur/inventaire.mjs`. Voir [le périmètre de chaque statut](VESTIAIRE.md).",
  "",
  "| Clé stable | Famille | Pièce | Accès prévu | Objectif | État |",
  "|---|---|---|---|---|---|",
];
for (const { id, slot, name, route, how, model } of catalog) {
  const condition = how?.kind === "shop" ? "Aucun achat" : how ? kinds[how.kind].text(how.n) : "Dès le départ";
  rows.push(`| \`${id}\` | ${groups[slot]?.name ?? equipment[slot]} | ${name} | ${route} | ${condition} | ${model} |`);
}
writeFileSync(new URL("../../docs/VESTIAIRE-INVENTAIRE.md", import.meta.url), rows.join("\n") + "\n");
