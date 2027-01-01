import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { anyLook, clearedFor, plainFor, dials, dialsIn, newLook, goalFor, groups, groupsIn, has, hides, lookOf, missing, offered, optionsIn, ready, sentLook, shortLook, tabs, usual, wardrobe } from "../lib/perso.mjs";
import { filesOf } from "../lib/coiffe.js";
import { glasses, hats } from "../lib/garde-robe-tete.mjs";
import { habits } from "../lib/garde-robe.mjs";
import { bottoms } from "../lib/garde-robe-bas.mjs";
import { figureFor } from "../lib/people.mjs";
import { entrances, quipOf, steps } from "../lib/quips.mjs";
import { serve } from "../lib/service.mjs";
import { keptWith, numbersOf, skins } from "../lib/skins.mjs";
import { database } from "./helpers.mjs";

const all = { numbers: { level: 9, xp: 1e6, contrats: 1e3, titres: 1, wins: 1e3, games: 1e3, campagne: 24, cent: 100, stars: 200, hits: 1e4, boules: 1e5, carreaux: 1e3, fers: 1e3, defi: 365 }, kept: [] },
  none = { numbers: numbersOf(), kept: [] };

test("chaque emplacement est dans un seul onglet, ou sert de couleur à un autre", () => {
  const opened = Object.values(tabs).flatMap((t) => t.groups),
    tints = Object.values(groups).flatMap((g) => g.tint ?? []);
  assert.deepEqual([...opened, ...tints].sort(), Object.keys(groups).sort());
  for (const id of opened) assert.ok(groups[id].name, id);
});
test("le départ existe et il est libre partout", () => {
  for (const [id, { first, none, options }] of Object.entries(groups)) {
    assert.ok(options[first] && !options[first].how, id);
    if (none) assert.ok(options[none] && !options[none].how, id);
  }
});
test("le corps, le visage, les cheveux et les couleurs sont toujours libres", () => {
  const body = [...tabs.corps.groups, ...tabs.visage.groups, ...tabs.tete.groups.filter((id) => !["chapeau", "lunettes", "boucle", "bouclecote"].includes(id))];
  for (const [id, g] of Object.entries(groups))
    if (body.includes(id) || g.colours) for (const o of Object.values(g.options)) assert.equal(o.how, undefined, id);
});
test("ce qui se gagne dit comment, et rien ne se vend encore", () => {
  for (const [id, { slot, how }] of Object.entries(wardrobe)) {
    const option = id.slice(slot.length + 1),
      goal = goalFor(slot, option, none);
    assert.ok(goal.tag && goal.text, id);
    assert.equal(has(slot, option, all), how.kind !== "shop", id);
    assert.equal(has(slot, option, none), false, id);
    assert.equal(has(slot, option, { ...none, kept: [id] }), true, id);
    assert.ok(!Object.hasOwn(skins, id), id);
  }
});
test("rien n'est retenu tant que la 3D manque", () => {
  assert.equal(keptWith([], all.numbers, Object.values(wardrobe)).length > 0, ready);
});
test("un perso reçu d'un appareil est trié", () => {
  assert.deepEqual(sentLook({ chapeau: "visiere", pieds: "palmes", nez: "droit", __proto__: null, bidule: { a: 1 } }), { chapeau: "visiere" });
  // Ce qui n'a pas encore de modèle ne part pas.
  assert.deepEqual(sentLook({ haut: "costume" }), ready ? {} : { haut: "costume" });
  for (const odd of [null, undefined, 3, "abc", [1, 2]]) assert.deepEqual(sentLook(odd), {});
});
test("un choix inconnu ou pas gagné redevient celui de départ", () => {
  assert.deepEqual(lookOf(null, all), usual);
  assert.deepEqual(lookOf({ haut: "costume", chapeau: "toString", nez: 3, bidule: "x" }, none), usual);
  assert.deepEqual(lookOf({ chapeau: "visiere" }, none), usual);
  assert.equal(lookOf({ chapeau: "visiere" }, all).chapeau, "visiere");
});
test("on ne garde que ce qui change, et on le retrouve", () => {
  assert.deepEqual(shortLook(usual), {});
  const look = anyLook(all);
  assert.deepEqual(lookOf(shortLook(look), all), look);
});
test("au hasard, seulement ce qu'on a", () => {
  for (let i = 0; i < 200; i++) {
    const look = anyLook(none);
    assert.deepEqual(lookOf(look, none), look);
  }
});
test("un nouveau joueur reçoit un perso qui se tient, sans rien à gagner", () => {
  const seen = new Set();
  for (let i = 0; i < 2000; i++) {
    const look = newLook();
    seen.add(JSON.stringify(look));
    assert.deepEqual(lookOf(look, none), look);
    assert.deepEqual(lookOf(sentLook(look), none), look);
    assert.equal(look.poils, look.cheveux);
    assert.ok(look.base === "homme" || look.barbe === "aucune");
    assert.ok(!["mer", "rose"].includes(look.cheveux));
  }
  assert.ok(seen.size > 1990);
});
test("la liste donnée à la 3D nomme chaque emplacement et chaque variante", () => {
  const text = readFileSync(new URL("../docs/PERSO-3D.md", import.meta.url), "utf8");
  for (const [id, g] of Object.entries(groups))
    for (const [o, { color }] of Object.entries(g.options)) {
      const line = text.split("\n").find((l) => l.startsWith(`| \`${id}\` |`) && l.includes(`\`${o}\``));
      assert.ok(line && (!color || line.includes(color)), `${id} ${o}`);
    }
});
test("un réglage fin est un nombre entier dans ses bornes, sinon il n'existe pas", () => {
  for (const [id, { row, name, ends, least = -10 }] of Object.entries(dials)) {
    assert.ok(!Object.hasOwn(groups, id) && Object.values(tabs).some((t) => t.groups.includes(row)) && dialsIn(row).includes(id) && name && ends.length === 2, id);
    for (const v of [least, 10, 3]) if (v) {
      assert.deepEqual(sentLook({ [id]: v }), { [id]: v });
      assert.equal(lookOf({ [id]: v }, none)[id], v);
    }
    for (const v of [0, 11, least - 1, 2.5, "3", null, NaN, [2]]) assert.deepEqual(sentLook({ [id]: v }), {}, `${id} ${v}`);
  }
});
test("chaque réglage fin change le perso en 3D, des deux côtés, et le document le nomme", () => {
  const text = readFileSync(new URL("../docs/PERSO-3D.md", import.meta.url), "utf8"),
    drawn = (look) => JSON.stringify(figureFor(look)),
    plain = drawn(usual);
  for (const [id, { name, ends, least = -10 }] of Object.entries(dials)) {
    if (least) assert.notEqual(drawn({ ...usual, [id]: least }), plain, id);
    assert.notEqual(drawn({ ...usual, [id]: 10 }), plain, id);
    assert.equal(drawn({ ...usual, [id]: 0 }), plain, id);
    const line = text.split("\n").find((l) => l.startsWith(`| \`${id}\` |`));
    assert.ok(line && [name, ...ends, `${least} à 10`].every((said) => line.includes(said)), id);
  }
});
test("le tirage ne pousse aucun réglage au bout et ne cumule pas les traits marqués", () => {
  for (let i = 0; i < 1000; i++) for (const [look, most, far] of [[anyLook(none), 3, 5], [newLook(), 2, 3]]) {
    for (const [id, { row }] of Object.entries(dials)) assert.ok(Math.abs(look[id] ?? 0) <= (tabs.corps.groups.includes(row) || ["blancs", "poilsblancs"].includes(id) ? 5 : far), id);
    assert.ok(["menton", "nez", "yeux", "sourcils", "bouche", "oreilles"].filter((id) => look[id] !== usual[id]).length <= most, "trop de traits marqués");
  }
});
test("une moustache d’avant, rangée parmi les barbes, garde la même tête", () => {
  for (const id of ["moustache", "guidon", "gauloise"]) {
    const old = { base: "homme", barbe: id, poils: "roux" };
    assert.deepEqual(shortLook(old), { base: "homme", moustache: id, poils: "roux" }.base === usual.base ? { moustache: id, poils: "roux" } : { base: "homme", moustache: id, poils: "roux" });
    const { coiffe } = figureFor(old).look;
    assert.deepEqual([coiffe.barbe, coiffe.moustache, coiffe.moustachecol], ["aucune", id, coiffe.poils]);
    assert.equal(lookOf(old, all).moustache, id);
    assert.equal(sentLook(old).moustache, id);
  }
});
test("en ligne, le perso part avec les boules et suit un changement dans le salon", async () => {
  const db = database(),
    ana = "a".repeat(32),
    call = async (token, action, op) =>
      (await serve(new Request("http://localhost/api/club", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, action, ...op }) }), db)).json();
  const made = await call(ana, "create", { size: 1, name: "Ana", level: 1, boules: "plage", perso: { coupe: "afro", haut: "peignoir", nez: "rien" } });
  assert.deepEqual(made.game.players[0].perso, { coupe: "afro" });
  const next = await call(ana, "kit", { code: made.code, version: made.version, name: "Ana", kit: 0, level: 1, boules: "plage", perso: { base: "homme" } });
  assert.deepEqual(next.game.players[0].perso, { base: "homme" });
  // Changer de rôle, ou un jeu resté ouvert qui n'envoie rien, ne fait pas perdre son perso.
  const role = await call(ana, "kit", { code: made.code, version: next.version, name: "Ana", kit: 2, level: 1, boules: "plage" });
  assert.deepEqual(role.game.players[0].perso, { base: "homme" });
});
test("une option sans modèle disparaît du menu et de tous les persos", () => {
  const state = { launched: true, gone: ["haut:marcel", "humeur:concentre", "humeur:ronchon", "humeur:malin", "humeur:doute"] };
  assert.ok(!optionsIn("haut", state).some(([id]) => id === "marcel"));
  // Un seul choix : la ligne entière se cache.
  assert.deepEqual(groupsIn("geste", state), ["victoire"]);
  assert.equal(lookOf({ haut: "marcel", bas: "jean" }, all, state).haut, "polo");
  for (let i = 0; i < 100; i++) assert.notEqual(anyLook(all, Math.random, state).haut, "marcel");
  // Une ligne entière, sauf son départ.
  assert.deepEqual(optionsIn("haut", { launched: true, gone: ["haut"] }).map(([id]) => id), ["polo"]);
  // Un seul modèle, mais plusieurs couleurs : la ligne reste.
  assert.deepEqual(groupsIn("tenue", { launched: true, gone: ["haut", "porthaut", "bas", "pieds", "chaussettes", "chausscol", "poignet", "poignetcote", "bague", "ceinture", "cou"] }), ["bas", "pieds"]);
  // Avant la mise en ligne, un perso gardé ne perd rien.
  assert.ok(optionsIn("haut", { ...state, launched: false }).some(([id]) => id === "marcel"));
});
test("une mèche et des racines ne concernent que ceux qui les choisissent", () => {
  const plain = figureFor(usual).look;
  for (const id of ["meche", "mechecol", "racines"]) assert.ok(!(id in plain.coiffe), id);
  assert.ok(!("brow" in plain));
  const dyed = figureFor({ ...usual, cheveux: "decolore", meche: "pointes", mechecol: "rose", sourcils: "broussaille" }).look;
  assert.equal(dyed.brow, "broussaille");
  assert.equal(dyed.coiffe.meche, "pointes");
  assert.equal(dyed.coiffe.mechecol, groups.mechecol.options.rose.color);
  assert.ok(dyed.coiffe.racines);
});
test("ce qui manque existe, et n'est jamais le départ", () => {
  for (const key of missing) {
    const [slot, id] = key.split(":");
    assert.ok(id === undefined ? groups[slot] : groups[slot]?.options[id] && usual[slot] !== id, key);
  }
});
test("chaque choix montré change le perso en 3D, et chaque choix qui ne change rien est caché", () => {
  // Un homme et une femme, avec de quoi voir la couleur d'un chapeau, de lunettes ou d'une barbe.
  const bases = ["homme", "femme"].map((base) => ({ ...usual, base, barbe: "courte", moustache: "croc", poils: base === "homme" ? "noir" : "roux", chapeau: "casquette", lunettes: "vue", tatouage: "ancre", meche: "devant" })),
    drawn = (look) => {
      const { name, tint, look: { key: _, ...rest } } = figureFor(look, "Ludo");
      for (const slot of ["coupe", "chapeau", "lunettes"]) rest[slot] = filesOf({ [slot]: rest.coiffe[slot], port: rest.coiffe.port }).join();
      // Several models share a shape: what is painted on it counts.
      rest.models = [hats[rest.coiffe.chapeau], glasses[rest.coiffe.lunettes]];
      rest.barbe = filesOf({ barbe: rest.coiffe.barbe, moustache: rest.coiffe.moustache }).filter((f) => !f.startsWith("coupe")).join();
      const { cheveux, poils, moustachecol, chapeaucol, lunettescol, meche, mechecol, racines } = rest.coiffe;
      return JSON.stringify([name, tint, { ...rest, coiffe: { cheveux, poils, moustachecol, chapeaucol, lunettescol, meche, mechecol, racines } }]);
    };
  for (const [group, { options }] of Object.entries(groups)) {
    const ids = Object.keys(options),
      shown = ids.filter((id) => !hides(group, id, offered)),
      of = (id) => bases.map((look) => drawn({ ...look, [group]: id })).join();
    assert.equal(new Set(shown.map(of)).size, shown.length, group);
    for (const id of ids) if (!shown.includes(id)) assert.ok(shown.some((o) => of(o) === of(id)), `${group}:${id} a un modèle`);
  }
});
test("chaque étape a son nom et sa question, et chaque choix visible du corps, de la tête et de la tenue a sa blague", () => {
  for (const id of Object.keys(tabs)) assert.ok(steps[id].name && steps[id].ask, id);
  assert.ok(entrances.length > 3);
  for (const id of ["corps", "visage", "tete", "tenue", "sponsors"])
    for (const row of groupsIn(id, offered)) for (const [option] of optionsIn(row, offered)) assert.ok(quipOf(row, option), `${row}:${option}`);
});
test("rien de ce qui est porté ne cache ce que l'on choisit, et rien n'est perdu", () => {
  const worn = { ...usual, coupe: "long", barbe: "longue", chapeau: "bob", lunettes: "soleil", haut: "survet", bas: "jean", poignet: "bracelet", ceinture: "sacoche" };
  for (const row of ["tete", "menton", "nez", "yeux", "sourcils", "bouche", "oreilles", "signe", "coupe", "barbe", "humeur", "peau", "bronzage"]) {
    const { look } = clearedFor(row, worn);
    assert.deepEqual([look.chapeau, look.lunettes], ["aucun", "aucune"], row);
  }
  for (const row of ["menton", "bouche", "tete", "signe"]) assert.equal(clearedFor(row, worn).look.barbe, "aucune", row);
  assert.equal(clearedFor("oreilles", worn).look.coupe, "chignon");
  assert.equal(clearedFor("tatouage", worn).look.haut, "polo");
  assert.equal(clearedFor("tatouage", { ...worn, tatoulieu: "molletdroit" }).look.bas, "bermuda");
  assert.deepEqual(clearedFor("coupe", worn).off, ["chapeau", "lunettes"]);
  // Ce que l'on est en train de choisir se voit toujours, et le perso gardé ne change pas.
  for (const { groups: rows } of Object.values(tabs)) for (const row of rows) for (const [id] of optionsIn(row, offered)) assert.equal(clearedFor(row, { ...worn, [row]: id }).look[row], id, row);
  assert.equal(worn.chapeau, "bob");
  assert.deepEqual(clearedFor("coupe", usual), { look: usual, off: [] });
  // Un nouveau vêtement à manches longues ou à col haut s'enlève aussi.
  const long = ["veste", "capuche", "sweat", "bateau", "doudoune", "polo-long", "zippe", "chemise-longue"];
  for (const [haut, { coupe }] of Object.entries(habits)) assert.equal(clearedFor("tatouage", { ...worn, haut }).look.haut !== haut, long.includes(coupe), haut);
  // Un bas long aussi, pour un tatouage au mollet.
  for (const [bas, { coupe }] of Object.entries(bottoms)) assert.equal(clearedFor("tatouage", { ...worn, bas, tatoulieu: "molletdroit" }).look.bas !== bas, ["jogging", "pantalon", "cargo"].includes(coupe), bas);
  // Les vignettes aussi.
  for (const row of ["menton", "tete", "oreilles", "chapeau", "peau"]) assert.equal(plainFor(row, worn).barbe, "aucune", row);
  assert.equal(plainFor("oreilles", worn).coupe, "court");
});
test("aucun effet de l’écran ne rend la promesse de scrollTo à React, qui planterait en changeant de ligne", () => {
  const text = readFileSync(new URL("../app/Player.jsx", import.meta.url), "utf8");
  assert.doesNotMatch(text, /return [^;\n]*\.scroll(To|By|IntoView)\(/);
  assert.doesNotMatch(text, /useEffect\(\(\) => [^{\n]*\.scroll(To|By|IntoView)\(/);
});

test("les couleurs de la moustache ne sont proposées que si la 3D les montre", async () => {
  const { ownLip } = await import("../lib/beards.mjs"),
    { filesOf, isMoustache } = await import("../lib/coiffe.js");
  for (const barbe of Object.keys(groups.barbe.options))
    for (const moustache of Object.keys(groups.moustache.options)) assert.equal(ownLip({ barbe, moustache }), filesOf({ barbe, moustache }).some(isMoustache), `${barbe} ${moustache}`);
});
