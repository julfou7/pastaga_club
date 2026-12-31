// Des proportions humaines pour tous les persos, mesurées sur les vrais modèles de public/lanceur.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import { fitHead, frameOf, shapeOf, skinOf } from "../lib/cup-shape.js";
import { unpack } from "../lib/pack.mjs";
import { figureOf } from "../lib/people.mjs";
import { dials } from "../lib/perso.mjs";
import { readTraits } from "../lib/traits.js";
import { tablesOf } from "../lib/tables.mjs";

const links = new Map(),
  rest = () => new Promise((ok) => setImmediate(ok)),
  open = async (name, map) => {
    const data = gunzipSync(await readFile(new URL(`../public/lanceur/${name}.bin`, import.meta.url)));
    return tablesOf(unpack(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength)), rest, map);
  },
  packs = { peau: await open("corps", links), polo: await open("polo", links), bermuda: await open("bermuda", links) },
  names = packs.peau.head.noms,
  man = {};
for (const [piece, pack] of Object.entries(packs)) man[piece] = { points: await pack.real(piece + ".points"), bones: await pack.whole(piece + ".os"), weights: await pack.whole(piece + ".poids") };

const bodies = {};
for (const name of ["", "marius", "fanny", "jo", "zezette", "tonton", "nine"]) {
  const pieces = {},
    pack = name && (await open(name, new Map(links)));
  for (const piece in man) {
    const points = man[piece].points.slice();
    if (pack && pack.has(piece + ".ecart")) (await pack.real(piece + ".ecart")).forEach((v, i) => (points[i] += v));
    pieces[piece] = { ...man[piece], points };
  }
  const joints = await (pack || packs.peau).real("repos");
  fitHead(name, joints, names, Object.values(pieces));
  bodies[name] = { pieces, joints };
}
const eyeOf = ({ joints }) => ({ y: joints[3 * names.indexOf("eye_l") + 1], z: joints[3 * names.indexOf("eye_l") + 2] });
function shaped(perso, piece) {
  const { name, look } = figureOf(perso),
    { pieces, joints } = bodies[name],
    { points, bones, weights } = pieces[piece],
    out = new Float32Array(points.length);
  shapeOf(points, out, piece, look, eyeOf(bodies[name]), skinOf(joints, names, bones, weights));
  return { points, out, bones, weights };
}
// La largeur du buste à une hauteur, sans les bras.
function wide(list, height) {
  let most = 0;
  for (let i = 0; i < list.length; i += 3) if (Math.abs(list[i + 1] - height) < 0.015 && Math.abs(list[i]) < 0.24) most = Math.max(most, 2 * Math.abs(list[i]));
  return most;
}
const all = ["homme", "femme"].flatMap((base) => ["jeune", "adulte", "ancien"].flatMap((age) => ["sec", "mince", "moyen", "costaud", "gourmand"].map((carrure) => ({ base, age, carrure }))));

test("La tête tient de 7 à 8,2 fois dans la hauteur du corps", () => {
  for (const [name, body] of Object.entries(bodies)) {
    const { points } = body.pieces.peau,
      eye = eyeOf(body);
    let top = 0,
      chin = 9;
    for (let i = 0; i < points.length; i += 3) {
      top = Math.max(top, points[i + 1]);
      if (Math.abs(points[i]) < 0.012 && points[i + 2] > eye.z - 0.02 && points[i + 1] > eye.y - 0.17) chin = Math.min(chin, points[i + 1]);
    }
    const heads = top / (top - chin);
    assert.ok(heads > 7 && heads < 8.2, `${name || "homme"} : ${heads.toFixed(2)}`);
  }
});

test("Aucune carrure ne pince la taille, et chacune se distingue", () => {
  for (const perso of all) {
    const { points, out } = shaped(perso, "polo"),
      label = Object.values(perso).join(" "),
      waist = wide(out, 1.05) / wide(points, 1.05);
    assert.ok(waist > 0.8 && waist < 1.25, `${label} : ${waist.toFixed(2)}`);
    // Les hanches suivent la taille.
    assert.ok(Math.abs(wide(out, 0.9) / wide(points, 0.9) - waist) < 0.13, label);
  }
  for (const base of ["homme", "femme"]) for (const age of ["adulte", "ancien"]) {
    const at = (carrure) => wide(shaped({ base, age, carrure }, "polo").out, 1.05);
    assert.ok(at("gourmand") > at("sec") + 0.02, `${base} ${age}`);
  }
});

test("Les bras suivent la carrure, mais ni les mains, ni les pieds, ni la tête", () => {
  const fixed = names.map((name) => /^(hand|thumb|index|middle|ring|pinky|foot|ball|head|eye)_?/.test(name)),
    arm = names.map((name) => name.startsWith("lowerarm"));
  for (const perso of all) {
    const { points, out, bones, weights } = shaped({ ...perso, tete: "ovale" }, "peau");
    let moved = 0;
    for (let i = 0; i < points.length / 3; i++) {
      const far = Math.hypot(...[0, 1, 2].map((k) => out[3 * i + k] - points[3 * i + k])),
        of = (which) => [0, 1, 2, 3].reduce((sum, k) => sum + (which[bones[4 * i + k]] ? weights[4 * i + k] : 0), 0);
      if (of(fixed) >= 255) assert.ok(far < 1e-6, Object.values(perso).join(" "));
      if (of(arm) > 200) moved = Math.max(moved, far);
    }
    if (figureOf(perso).look.build) assert.ok(moved > 0.0005, Object.values(perso).join(" "));
  }
});

const ends = [];
for (const corpulence of [-10, 10]) for (const ventre of [0, 10]) for (const epaules of [-10, 10]) ends.push({ corpulence, ventre, epaules });

test("Aux bouts des curseurs, la taille, le ventre et les épaules restent ceux de quelqu'un", () => {
  for (const perso of all.filter(({ age }) => age !== "jeune")) for (const dial of ends) {
    const { points, out } = shaped({ ...perso, ...dial }, "polo"),
      label = [...Object.values(perso), ...Object.values(dial)].join(" "),
      waist = wide(out, 1.05) / wide(points, 1.05),
      front = (list) => list.reduce((most, z, i) => (i % 3 === 2 && Math.abs(list[i - 1] - 1.03) < 0.02 && Math.abs(list[i - 2]) < 0.05 ? Math.max(most, z) : most), -9),
      { height, build, belly = 0, shoulders = 0 } = figureOf({ ...perso, ...dial }).look;
    assert.ok(waist > 0.75 && waist < 1.27, `${label} : ${waist.toFixed(2)}`);
    assert.ok(front(out) - front(points) < 0.135, `${label} : ventre ${front(out) - front(points)}`);
    assert.ok(build >= -34 && build <= 20 && belly <= 0.1001 && Math.abs(shoulders) <= 0.0221 && height >= 152 && height <= 193, label);
  }
});

test("Les épaules écartent les bras sans les allonger ni les tordre", () => {
  const { joints } = bodies[""],
    moved = frameOf(joints, names, 0.022),
    at = (list, name) => [0, 1, 2].map((k) => list[3 * names.indexOf(name) + k]);
  for (const side of ["l", "r"]) {
    assert.ok(Math.abs(Math.abs(at(moved, "upperarm_" + side)[0]) - Math.abs(at(joints, "upperarm_" + side)[0]) - 0.022) < 1e-6);
    for (const [a, b] of [["upperarm_", "lowerarm_"], ["lowerarm_", "hand_"]]) {
      const long = (list) => Math.hypot(...at(list, a + side).map((v, k) => v - at(list, b + side)[k]));
      assert.ok(Math.abs(long(moved) - long(joints)) < 1e-6);
    }
  }
  assert.deepEqual(at(moved, "head"), at(joints, "head"));
});

test("Chaque trait demandé existe dans traits.bin, reste sur la tête et ne va pas trop loin", async () => {
  const pack = await open("traits"),
    traits = await readTraits(pack),
    skin = man.peau.points,
    ask = (perso) => figureOf(perso).look.traits ?? {},
    { groups } = await import("../lib/perso.mjs"),
    asked = [
      ...["tete", "menton", "nez", "yeux", "sourcils", "bouche", "oreilles", "humeur"].flatMap((g) => Object.keys(groups[g].options).map((id) => ({ [g]: id }))),
      ...Object.keys(dials).flatMap((id) => [{ [id]: dials[id].least ?? -10 }, { [id]: 10 }]),
    ];
  for (const perso of asked) for (const [name, much] of Object.entries(ask(perso))) {
    let most = 0;
    for (const piece of ["peau", "yeux", "ombre_yeux", "cils", "sourcils"]) {
      if (!pack.has(`${piece}.${name}.qui`)) continue;
      const list = piece === "peau" ? skin : await packs.peau.real(piece + ".points"),
        out = list.slice();
      traits.move(out, piece, { [name]: much });
      for (let i = 0; i < out.length; i += 3) {
        const far = Math.hypot(out[i] - list[i], out[i + 1] - list[i + 1], out[i + 2] - list[i + 2]);
        most = Math.max(most, far);
        assert.ok(far < 1e-6 || list[i + 1] > 1.36, name);
      }
    }
    assert.ok(most > 0.0005 && most < 0.03, `${name} : ${(most * 1000).toFixed(1)} mm`);
  }
});
