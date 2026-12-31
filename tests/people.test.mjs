import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { bot, bots, startKid } from "../lib/game.mjs";
import { startCent } from "../lib/cent.mjs";
import { bodyOf, dressOf, people, personOf, personsOf } from "../lib/people.mjs";
import { newLook, sentLook } from "../lib/perso.mjs";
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

const ana = { ...person("Ana"), perso: { base: "femme", coupe: "carre", cheveux: "roux", poils: "roux" } };

test("Une personne a le même perso à toutes les places, quels que soient les autres", () => {
  for (let n = 0; n < 50; n++) {
    const me = { ...person("Léo"), perso: sentLook(newLook()) },
      seen = new Set();
    for (const size of [2, 4, 6]) for (let i = 0; i < size; i++) seen.add(dressOf(game(...Array.from({ length: size }, (_, k) => (k === i ? me : k % 2 ? ana : bot(k)))), i).look);
    // Le même objet, sinon il serait rhabillé à chaque image.
    assert.equal(seen.size, 1);
    // Chez un autre joueur, après le réseau.
    assert.equal(dressOf(JSON.parse(JSON.stringify(game(me))), 0).look, [...seen][0]);
    assert.equal(personOf(game(me), 0), bodyOf(me.perso));
  }
});

test("Sans perso envoyé, il vient du prénom : le même partout, et pas celui d’un autre", () => {
  const of = (name, i = 0) => dressOf(game(...Array.from({ length: 4 }, (_, k) => (k === i ? { ...person(name), perso: {} } : bot(k)))), i);
  for (const i of [1, 2, 3]) assert.deepEqual(of("Ludo", i), of("Ludo"));
  assert.notDeepEqual(of("Ludo").look, of("Julian").look);
});

test("La barbe et les cheveux ont la même couleur, dans tout ce que reçoit la 3D", () => {
  const { tint, look } = dressOf(game(ana), 0);
  assert.equal(tint.hair, "#b3511f");
  assert.equal(look.coiffe.cheveux, tint.hair);
  assert.equal(look.coiffe.poils, tint.hair);
  for (let n = 0; n < 500; n++) {
    const { tint, look } = dressOf(game({ ...person("x"), perso: sentLook(newLook()) }), 0);
    for (const colour of [...Object.values(tint), look.coiffe.chapeaucol, look.coiffe.lunettescol]) assert.match(colour, /^#[0-9a-f]{6}$/);
    assert.ok(look.height >= 152 && look.height <= 193);
  }
});

test("Le nom dans le dos est toujours celui du joueur qui porte le maillot", () => {
  const julian = { ...person("Julian"), maillot: "maillot-prenom", perso: { base: "homme" } };
  for (const players of [[julian, bot(1), ana, bot(3)], [ana, bot(1), julian, bot(3)]]) {
    const g = game(...players);
    for (const i of [0, 2]) assert.equal(dressOf(g, i).text, g.players[i] === julian ? "Julian" : "");
    assert.equal(personOf(g, players.indexOf(ana)), "fanny");
  }
});

test("On va chercher d’abord celui qui joue, et personne pour une place vide", () => {
  const g = { turn: 3, players: [ana, null, bot(2), bot(3)] };
  assert.deepEqual(personsOf(g), ["zezette", "fanny", "jo"]);
});

test("L’ordi qui remplace un joueur parti a sa tête à lui, et le résultat garde celle du joueur", () => {
  const left = { ...bot(0), perso: ana.perso, standIn: true };
  assert.equal(personOf(game(left, bot(1)), 0), "marius");
  assert.equal(personOf(game({ ...left, name: "Ana", gone: "adult" }, bot(1)), 0), "fanny");
});

test("Dans un défi, Dédé a le corps de tout le monde, et un adversaire sans boule n’est pas téléchargé", () => {
  let busy = 0;
  for (let n = 1; n <= 100; n++)
    for (const mirror of [false, true]) {
      const g = startCent("Ana", n, 0, { mirror });
      if (!mirror) g.players[0].perso = ana.perso;
      const me = mirror ? "" : "fanny";
      assert.equal(personOf(g, 0), me);
      assert.deepEqual(personsOf(g), g.left[1] && mirror ? ["", "fanny"] : [me], `défi ${n}`);
      busy += g.left[1] > 0;
    }
  // In some of them, the other side still has boules.
  assert.ok(busy > 0 && busy < 200, `${busy}`);
});

test("Les fichiers de chacun vont sur le corps de la base, et ses images sont là", async () => {
  const base = Object.assign({}, ...["corps", "polo", "bermuda"].map((name) => read(name).head.tables)),
    { noms: bones } = read("corps").head;
  for (const name of [...people, "enfant"]) {
    const pack = read(name),
      { taille, haut, gros = {}, images, pieces, tables } = pack.head,
      open = tablesOf(pack, async () => {});
    // From the smallest to the tallest, with a hat: what the tests of the cameras are made for.
    if (name === "enfant") assert.ok(taille > 0.7 && taille < 0.8 && haut >= taille && haut < 0.85, `${name} ${taille} ${haut}`);
    else assert.ok(taille > 0.85 && haut >= Math.max(taille, 0.9) && haut <= 1.09, `${name} ${taille} ${haut}`);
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

test("La place d’un enfant a un corps d’enfant, le même chez tout le monde et toute la partie", () => {
  const seen = new Set();
  for (let n = 0; n < 200; n++) {
    const g = { ...startKid("candou", true), id: `partie ${n}` },
      { look } = dressOf(g, 0);
    assert.equal(personOf(g, 0), "enfant");
    // The parent keeps their own.
    assert.notEqual(personOf(g, 1), "enfant");
    // As the other devices receive it, and after some throws.
    assert.equal(dressOf({ ...JSON.parse(JSON.stringify(g)), seq: 9 }, 0).look, look);
    // The one of the adult who owns the device is never shown instead.
    const lent = { ...g, kid: undefined, players: [{ ...g.players[0], kid: true, perso: newLook() }, g.players[1]] };
    assert.equal(dressOf(lent, 0).look, look);
    assert.ok(!look.coiffe.barbe && look.height === 132, JSON.stringify(look));
    for (const brand of ["ricarreau", "vinoboulie"]) assert.ok(!JSON.stringify(look).toLowerCase().includes(brand), brand);
    // Once they have left, their boules keep the same body.
    assert.equal(dressOf({ ...g, players: [{ ...bot(0), gone: "kid" }, g.players[1]] }, 0).look, look);
    seen.add(look);
  }
  assert.equal(seen.size, 4);
});

test("Un adulte ne peut pas avoir le corps d’un enfant, quoi que son appareil envoie", () => {
  assert.ok(!people.includes("enfant"));
  const dressed = (perso, more = {}) => personOf({ id: "a", players: [{ name: "Ana", perso, ...more }, bot(1)] }, 0);
  for (let n = 0; n < 500; n++) assert.notEqual(dressed(newLook()), "enfant");
  for (const slot of Object.keys(newLook())) {
    const sent = sentLook({ ...newLook(), [slot]: "enfant" });
    assert.notEqual(sent?.[slot], "enfant", slot);
    assert.notEqual(dressed(sent), "enfant", slot);
  }
  assert.notEqual(dressed(undefined, { name: "enfant" }), "enfant");
  for (const { name } of bots) assert.notEqual(personOf({ id: "a", players: [{ name, bot: true }] }, 0), "enfant");
});
