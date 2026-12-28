// Une seule requête pour les 71 prises de l’essai 7. Mono, 48 kHz, 240 échantillons de silence
// entre deux prises pour le rééchantillonnage du navigateur. Les adresses sont en secondes.
export const bank = "contacts-1.wav";
export const cuts = {};
function group(key, first, length, ids) {
  ids.forEach((id, i) => {
    cuts[key + id] = { start: (first + i * (length + 240)) / 48000, duration: length / 48000 };
  });
}
group("buis", 0, 3600, [0, 1, 2, 3]);
group("chute", 15360, 7800, [0, 1, 2, 3]);
group("clair", 47520, 5760, [0, 1, 2, 3]);
group("concasse", 71520, 14880, [0, 1, 2, 3]);
group("doux", 132000, 3800, [0, 1, 2, 3]);
group("fin", 148160, 48000, [0, 1, 2, 3]);
group("franc", 341120, 48000, [0, 1, 2, 3]);
group("gravier", 534080, 6000, [0, 1, 2]);
group("petit", 552800, 2900, [0, 1, 2, 3]);
group("pierre", 565360, 2400, [0, 1, 2, 3]);
group("plante", 575920, 5400, [0, 1, 2, 3]);
group("poussiere", 598480, 10464, [0]);
group("poussiere", 609184, 9984, [2]);
group("poussiere", 619408, 9888, [3]);
group("quai", 629536, 14880, [0, 1, 2, 3]);
group("rouleclair", 690016, 11376, [0, 1, 2]);
group("roulesourd", 724864, 4992, [0, 1, 2]);
group("salle", 740560, 48000, [0, 1, 2, 3]);
group("sourd", 933520, 5760, [0, 1, 2, 3]);
group("stabilise", 957520, 6000, [0, 1, 2]);
group("terre", 976240, 14880, [0, 1, 2, 3]);
