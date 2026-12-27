import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { bot, bots } from "../lib/game.mjs";
import { startCent } from "../lib/cent.mjs";
import { startDefi } from "../lib/defi.mjs";
import { people, personOf, personsOf } from "../lib/people.mjs";
import { unpack } from "../lib/pack.mjs";
import { tablesOf } from "../lib/tables.mjs";

const folder = new URL("../public/lanceur/", import.meta.url),
  file = (name) => new URL(name, folder),
  read = (name) => unpack(Uint8Array.from(gunzipSync(readFileSync(file(name + ".bin")))).buffer),
  person = (name) => ({ name, bot: false, kit: 1 }),
  game = (...players) => ({ turn: 0, players });

test("Chaque ordi a toujours la même tête, à son nom", () => {
  assert.equal(people.length, bots.length);
  const plain = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  bots.forEach((name, i) => {
    assert.ok(plain(name).startsWith(people[i]), name);
    for (const others of [bot, () => person("Ana")]) {
      const g = game(...bots.map((_, k) => (k === i ? bot(k) : others(k))));
      assert.equal(personOf(g, i), people[i]);
    }
  });
});

test("Dans une partie, deux joueurs n’ont jamais la même tête, personnes comprises", () => {
  for (const size of [2, 4, 6])
    for (let who = 0; who < 1 << size; who++) {
      const g = game(...Array.from({ length: size }, (_, i) => (who & (1 << i) ? person("J" + i) : bot(i)))),
        heads = g.players.map((_, i) => personOf(g, i));
      assert.equal(new Set(heads).size, size, JSON.stringify(heads));
      assert.deepEqual(new Set(personsOf(g)), new Set(heads));
      // The one who plays from the first seat is the usual man.
      assert.equal(heads[0], who & 1 ? "" : "marius");
    }
});

test("On va chercher d’abord celui qui joue, et personne pour une place vide", () => {
  const g = { turn: 3, players: [person("Ana"), null, bot(2), bot(3)] };
  assert.deepEqual(personsOf(g), ["zezette", "", "jo"]);
});

test("L’ordi qui remplace un joueur parti a sa tête à lui, et le résultat garde celle du joueur", () => {
  const left = { ...bot(0), standIn: true };
  assert.equal(personOf(game(left, bot(1)), 0), "marius");
  assert.equal(personOf(game({ ...left, name: "Ana", gone: "adult" }, bot(1)), 0), "");
});

test("Dans un défi, Dédé a le corps de tout le monde, et un adversaire sans boule n’est pas téléchargé", () => {
  let busy = 0;
  for (let n = 1; n <= 100; n++)
    for (const mirror of [false, true]) {
      const g = startCent("Ana", n, 0, { mirror });
      assert.equal(personOf(g, 0), "");
      assert.deepEqual(personsOf(g), g.left[1] ? ["", "fanny"] : [""], `défi ${n}`);
      busy += g.left[1] > 0;
    }
  // In some of them, the other side still has boules.
  assert.ok(busy > 0 && busy < 200, `${busy}`);
  assert.deepEqual(personsOf(startDefi("Ana", "port", 5)), [""]);
});

test("Les fichiers de chacun vont sur le corps de la base, et ses images sont là", async () => {
  const base = Object.assign({}, ...["corps", "polo", "bermuda"].map((name) => read(name).head.tables)),
    { noms: bones } = read("corps").head;
  for (const name of people) {
    const pack = read(name),
      { taille, haut, gros = {}, images, pieces, tables } = pack.head,
      open = tablesOf(pack, async () => {});
    // From the smallest to the tallest, with a hat: what the tests of the cameras are made for.
    assert.ok(taille > 0.85 && haut >= Math.max(taille, 0.9) && haut <= 1.09, `${name} ${taille} ${haut}`);
    for (const [bone, much] of Object.entries(gros)) assert.ok(bones.includes(bone) && much > 0.6 && much < 1.8, `${name} ${bone} ${much}`);
    for (const image of Object.keys(images)) assert.ok(existsSync(file(`${name}_${image}.webp`)), `${name}_${image}`);
    // Its points are those of the usual man, moved: as many of them.
    for (const [key, { forme }] of Object.entries(tables))
      if (key.endsWith(".ecart")) assert.equal(forme[0], base[key.replace(".ecart", ".points")].forme[0], `${name} ${key}`);
    for (const [piece, { image, relief }] of Object.entries(pieces)) {
      for (const one of [image, relief]) if (one) assert.ok(one in images || existsSync(file(one + ".webp")), `${name} ${piece} ${one}`);
      const points = tables[piece + ".points"].forme[0],
        faces = await open.whole(piece + ".faces");
      assert.ok(faces.every((i) => i < points), `${name} ${piece}`);
      if (!tables[piece + ".loin"]) continue;
      // Seen from afar, fewer triangles on the same points.
      const few = await open.whole(piece + ".loin");
      assert.ok(few.length < faces.length && few.every((i) => i < points), `${name} ${piece} de loin`);
    }
  }
});
