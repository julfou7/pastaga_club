import { complexion, filesOf, followed, followOf, furry, hatOf, isMoustache, layered as furOf, roofOf, usual } from "./coiffe.js";
import { freeArms, leanOf, limbedRest, limbsOf, postures, stretchesOf } from "./allure.js";
import { cupWardrobe, cupScale, fitHead, fitHem, frameOf, shapeOf } from "./cup-shape.js";
import { mark, markHead, markOver, markSettings, markUnder } from "./skin-marks.js";
import { noTraits, readTraits } from "./traits.js";
import { readyPrint, span, sponsorPrint } from "./sponsor-print.js";
import { clubKit } from "./club-kit.js";
import { clubShoe } from "./club-shoes.js";
import { panels } from "./vestiaire.mjs";
import { teams as clubs } from "./game.mjs";
import { habitOf, tissus, wayOf } from "./garde-robe.mjs";
import { backOf } from "./flocage.mjs";
import { fittedHabit, foldsFor, hung, rounded } from "./habit.js";
import { masksOf, paintHabit } from "./peinture-habit.js";
import { groups } from "./perso.mjs";
import { bottomOf, isLong, toiles } from "./garde-robe-bas.mjs";
import { paintBottom } from "./peinture-bas.js";
import { matieres, shoesOf, socksOf } from "./garde-robe-pieds.mjs";
import { paintShoes, paintSocks } from "./peinture-pieds.js";
import { brimmed, glasses, hats as hatModels } from "./garde-robe-tete.mjs";
import { paintHat, shadeHat } from "./peinture-tete.js";
// The player in the ring: people made in art/lanceur, who point crouched and shoot standing, with real gestures. The body is
// plain, and everything they wear is a piece of its own. In front of the one who aims, they let show what is behind them. Who
// is who: lib/people.mjs. When and how: lib/gesture.mjs, lib/cameras.mjs, docs/MISE-EN-SCENE.md.
import { pulseAt } from "./gesture-profiles.mjs";
import * as T from "three";
import { openPack } from "./pack.mjs";
import { inner, outer } from "./rings.mjs";
import { files as folder, preloaded } from "./scenery.js";
import { tablesOf } from "./tables.mjs";

const PI = Math.PI,
  // The number goes up with the files: phones keep them for a year (public/_headers).
  files = folder("/lanceur/", 15),
  // Each pack, and the pieces of the player it holds.
  packs = {
    corps: ["peau", "yeux", "dents", "ombre_yeux", "cils", "sourcils"],
    pieds: ["chaussures", "chaussettes"],
    polo: ["polo"],
    bermuda: ["bermuda"],
    gestes: [],
  },
  // Pictures in colour, then those that hold directions and roughness.
  colours = ["peau_couleur", "cils", "sourcils", "polo_couleur_cigales", "polo_couleur_fadas", "bermuda_couleur", "chaussures_couleur", "chaussettes_couleur"],
  reliefs = ["peau_relief", "peau_matiere", "polo_relief", "maille", "bermuda_relief", "serge", "chaussures_relief", "chaussures_matiere", "chaussettes_relief"],
  // The polo of each team: its picture, and the colour of its cotton.
  teams = [{ club: "cigales", colour: "#0d62bf" }, { club: "fadas", colour: "#d8431a" }],
  // What the others may wear in other colours.
  tints = { sourcils: "#4a3122", bermuda: "#b9a37c", chaussures: "#ffffff" },
  // The soles of his shoes, in metres: his feet are that much above the ground.
  sole = 0.016,
  // A boule in his hand: its radius, and where it sits, out of each palm.
  boule = 0.037,
  palms = { right: new T.Vector3(0.7539, -0.6569, 0.0086), left: new T.Vector3(-0.7539, -0.6569, 0.0086) };
export const preload = () => preloaded(files, [...Object.keys(packs).map((n) => n + ".bin"), ...[...colours, ...reliefs].map((n) => n + ".webp")]);

// The name of a champion on the back of the polo, in the place of what is printed there. In the picture of the polo, whose
// clear part takes the colour of the team, `k` is how much larger than 1024 points it is.
const lettering = '"Lilita One", sans-serif',
  back = { x: 760, left: 645, top: 135, right: 880, bottom: 250, plain: [760, 330], wide: 222 };
export const bare = " ";
function letter(c, k, text) {
  const [r, g, b, a] = c.getImageData(back.plain[0] * k, back.plain[1] * k, 1, 1).data,
    was = c.getImageData(back.left * k, back.top * k, (back.right - back.left) * k, (back.bottom - back.top) * k),
    { data } = was;
  // The cloth has an even alpha of its own; the ink is above it.
  for (let i = 0; i < data.length; i += 4) if (data[i + 3] > a + 7) data.set([r, g, b, a], i);
  c.putImageData(was, back.left * k, back.top * k);
  c.fillStyle = "rgb(238 229 200)";
  c.textAlign = "center";
  c.textBaseline = "middle";
  const write = (words, x, y, high) => {
    c.font = `${high * k}px ${lettering}`;
    const wide = c.measureText(words).width,
      // A long one is made narrower, never too low to be read.
      size = Math.min(1, (back.wide * k) / wide),
      tall = Math.max(size, Math.min(1, 46 / high));
    c.save();
    c.translate(x * k, y * k);
    c.scale(size, tall);
    c.fillText(words, 0, 0);
    c.restore();
  };
  // A plain back, for the words of lib/flocage.mjs.
  if (text === bare) return;
  write("CHAMPION DU PASTAGA", back.x, 141, 19);
  write(text.toUpperCase(), back.x - 4, 196, 78);
}

const written = (look, text) => backOf(look?.tenue, text);
async function normalsOf(pack, name) {
  const normals = await pack.whole(name + ".normales"),
    n = normals.length / 3,
    padded = new Int8Array(n * 4);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) padded[i * 4 + k] = normals[i * 3 + k];
  return new T.BufferAttribute(padded, 4, true);
}
// A piece ready to draw. `looks`: what its face can do. `folds`: how its cloth moves, or null. `faces`: its triangles from up
// close, then from afar (art/lanceur/loin.mjs).
async function pieceOf(pack, name, breathe) {
  const geometry = new T.BufferGeometry(),
    points = await pack.real(name + ".points"),
    n = points.length / 3,
    put = (key, list, size, whole) => geometry.setAttribute(key, new T.BufferAttribute(list, size, whole));
  put("position", points, 3);
  geometry.setAttribute("normal", await normalsOf(pack, name));
  put("uv", await pack.real(name + ".uv"), 2);
  // As floats: with whole numbers, Windows compiles each program once more at its first drawing, 50 ms every time.
  put("skinIndex", new Float32Array(await pack.whole(name + ".os")), 4);
  put("skinWeight", await pack.whole(name + ".poids"), 4, true);
  const faces = [];
  for (const key of ["faces", pack.has(name + ".loin") ? "loin" : "faces"]) faces.push(new T.BufferAttribute(await pack.whole(`${name}.${key}`), 1));
  geometry.setIndex(faces[0]);
  for (const key of pack.names) if (key.startsWith(name + ".a_")) put(key.slice(name.length + 3), await pack.real(key), pack.columns(key));
  const looks = pack.names.filter((key) => key.startsWith(name + ".mine_") && key.endsWith(".qui")).map((key) => key.slice(name.length + 6, -4));
  if (looks.length) {
    const spread = async (look, part) => {
      const who = await pack.whole(`${name}.mine_${look}.qui`),
        moved = await pack.real(`${name}.mine_${look}.${part}`),
        out = new Float32Array(n * 3);
      who.forEach((i, j) => out.set(moved.subarray(j * 3, j * 3 + 3), i * 3));
      return new T.BufferAttribute(out, 3);
    };
    geometry.morphTargetsRelative = true;
    geometry.morphAttributes.position = [];
    geometry.morphAttributes.normal = [];
    for (const look of looks) {
      geometry.morphAttributes.position.push(await spread(look, "p"));
      geometry.morphAttributes.normal.push(await spread(look, "n"));
      await breathe();
    }
  }
  return { geometry, looks, faces, folds: pack.has(name + ".plis_p") ? await foldsOf(pack, name, geometry, n, breathe) : null };
}
// The folds of a piece of cloth, simulated in advance: a small picture where each point finds its moves one after the
// other, then what they do to its normal. Each zone of the cloth (a sleeve, the back...) doses them in its own way, eight
// doses for each move, read in the gesture.
const across = 1024;
async function foldsOf(pack, name, geometry, n, breathe) {
  const moves = await pack.whole(name + ".plis_p"),
    leans = await pack.whole(name + ".plis_n"),
    zones = await pack.whole(name + ".zones"),
    count = pack.columns(name + ".plis_p") / 3,
    high = Math.ceil((n * count * 2) / across),
    data = new Int8Array(across * high * 4);
  for (let i = 0; i < n; i++) {
    if (i % 256 === 0) await breathe();
    for (let k = 0; k < count; k++)
      for (let c = 0; c < 3; c++) {
        data[(i * 2 * count + k) * 4 + c] = moves[(i * count + k) * 3 + c];
        data[((i * 2 + 1) * count + k) * 4 + c] = leans[(i * count + k) * 3 + c];
      }
  }
  const picture = new T.DataTexture(data, across, high, T.RGBAFormat, T.ByteType);
  picture.internalFormat = "RGBA8_SNORM";
  picture.needsUpdate = true;
  const half = (from) => {
    const out = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) out[i * 4 + k] = zones[i * 8 + from + k];
    return new T.BufferAttribute(out, 4, true);
  };
  geometry.setAttribute("zoneA", half(0));
  geometry.setAttribute("zoneB", half(4));
  const doses = new Float32Array(count * 8),
    uniforms = { folds: { value: picture }, doses: { value: doses }, leans: { value: [...pack.step(name + ".plis_n")] } },
    dose = "(dot(zoneA, doses[2 * k]) + dot(zoneB, doses[2 * k + 1]))";
  return {
    count,
    picture,
    doses,
    // `list`: the doses of the gesture, zone by zone.
    set(list) {
      for (let z = 0; z < 8; z++) for (let k = 0; k < count; k++) doses[k * 8 + z] = list[z * count + k] * 127;
    },
    // For the picture (`lit`) and for the shadow.
    plug(shader, lit) {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>
        attribute vec4 zoneA, zoneB;
        uniform sampler2D folds;
        uniform vec4 doses[${count * 2}];
        uniform float leans[${count}];
        vec3 foldAt(int i) { return texelFetch(folds, ivec2(i % ${across}, i / ${across}), 0).xyz; }`);
      if (lit) shader.vertexShader = shader.vertexShader.replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
        for (int k = 0; k < ${count}; k++) objectNormal += foldAt(gl_VertexID * ${2 * count} + ${count} + k) * (leans[k] * ${dose});`);
      shader.vertexShader = shader.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
        for (int k = 0; k < ${count}; k++) transformed += foldAt(gl_VertexID * ${2 * count} + k) * ${dose};`);
    },
  };
}
// The bones and the gestures. `pose(name, t)` puts everything where it is at the time `t` of a gesture, in seconds: 0 when
// the boule leaves the hand. A smooth curve goes through the positions kept, 30 a second: nothing depends on the screen.
// `keep()` remembers the pose he is in, for `pose(name, t, much)` to go from there to another gesture: `much` is what is
// left of it, from 1 to 0.
async function bodyOf(body, gestures) {
  const { noms: names, parents } = body.head,
    // Where the joints are at rest: those of the gestures, then those of the one in the ring.
    usual = await body.real("repos"),
    bones = names.map((name) => {
      const bone = new T.Bone();
      bone.name = name;
      bone.matrixAutoUpdate = bone.matrixWorldAutoUpdate = false;
      return bone;
    }),
    skeleton = new T.Skeleton(bones, names.map(() => new T.Matrix4())),
    link = names.map(() => new T.Vector3()),
    turns = names.map(() => new T.Quaternion()),
    places = names.map(() => new T.Vector3()),
    size1 = new T.Vector3(1, 1, 1),
    belly = names.indexOf("ventre"),
    // The boule of each hand, and the bone that carries this shoulder.
    held = [["boule", names.indexOf("hand_r"), "r"], ["boule_g", names.indexOf("hand_l"), "l"]],
    slides = held.map(([, , side]) => ({ from: names.indexOf("clavicle_" + side), arm: names.indexOf("upperarm_" + side), by: new T.Vector3() })),
    slid = new T.Vector3(),
    grips = held.map(() => new T.Vector3()),
    keptGrips = held.map(() => new T.Vector3()),
    offset = new T.Euler(),
    delta = new T.Quaternion(),
    local = new T.Quaternion(),
    back = new T.Quaternion(),
    spare = [0, 0, 0],
    list = {};
  // What the last pose was made of, the one kept, and one between two.
  let shown = null,
    kept = null,
    mixed = null;
  async function learn(pack, into) {
    for (const [name, g] of Object.entries(pack.head.gestes)) {
      const one = { ...g, tracks: {}, now: {} };
      for (const key of pack.names.filter((key) => key.startsWith(name + "."))) {
        const track = key.slice(name.length + 1),
          size = pack.columns(key);
        one.tracks[track] = { size, list: track === "tours" ? await pack.whole(key) : await pack.real(key) };
      }
      // A style of throw only has its bones: the face and the folds of the clothes are those of the usual gesture `de`. Someone
      // who points standing wears the folds of `plis`: the shot.
      const { de = "tire", plis = de } = g,
        worn = list[plis];
      if (into !== list) one.tracks = { ...list[de].tracks, ...one.tracks };
      // His clothes have the folds of the usual gesture, read when it is bent as he is (`tissu`), and sleeves that follow his own
      // arms (`manches`), the first two zones of the polo: art/lanceur/regestes.py.
      const { manches: sleeves, tissu: when } = one.tracks;
      if (when) {
        delete one.tracks.manches;
        delete one.tracks.tissu;
        for (const cloth of ["polo", "bermuda"]) {
          const { size, list: from } = worn.tracks[cloth],
            to = new Float32Array(g.images * size);
          for (let i = 0; i < g.images; i++) {
            const x = Math.min(worn.images - 1.001, Math.max(0, (when.list[i] - worn.debut) * worn.ips)),
              a = Math.floor(x) * size;
            for (let j = 0; j < size; j++) to[i * size + j] = from[a + j] + (from[a + size + j] - from[a + j]) * (x % 1);
            if (cloth === "polo") to.set(sleeves.list.subarray(i * sleeves.size, (i + 1) * sleeves.size), i * size);
          }
          one.tracks[cloth] = { size, list: to };
        }
      }
      for (const track in one.tracks) one.now[track] = new Float32Array(one.tracks[track].size);
      into[name] = one;
    }
  }
  await learn(gestures, list);
  // The styles that came later. They enter the list while he waits, never in the middle of a throw.
  const fresh = {};
  // The style of his last pose.
  let posed = null;
  function read(g, track, i, k) {
    const { list, size } = g.tracks[track],
      out = g.now[track],
      last = g.images - 1,
      a = Math.max(0, i - 1) * size,
      b = i * size,
      c = Math.min(last, i + 1) * size,
      d = Math.min(last, i + 2) * size,
      k2 = k * k,
      k3 = k2 * k,
      [wa, wb, wc, wd] = [-0.5 * k3 + k2 - 0.5 * k, 1.5 * k3 - 2.5 * k2 + 1, -1.5 * k3 + 2 * k2 + 0.5 * k, 0.5 * k3 - 0.5 * k2];
    for (let j = 0; j < size; j++) out[j] = list[a + j] * wa + list[b + j] * wb + list[c + j] * wc + list[d + j] * wd;
  }
  // Borrow only the arm bend. The grip, fingers, gaze and timing stay in the preparation.
  const shot = list.tire;
  read(shot, "tours", Math.round((3.25 - shot.debut) * shot.ips), 0);
  const bent = shot.now.tours.slice();
  const elbow = ["clavicle_r", "upperarm_r", "upperarm_tw_r", "lowerarm_r", "lowerarm_tw1_r", "lowerarm_tw2_r"].map(n => 4 * names.indexOf(n));
  // Each person has their own shoulders and their own head.
  // `limbs`: how long their arms and legs are, `posture`: how they hold themselves (lib/allure.js). `round`: how broad
  // they are, from 0 to 1.
  let limbs = null,
    stretches = [],
    ankle = 0,
    stance = null,
    round = 0;
  const plain = names.map(() => new T.Vector3());
  function settle(rest, own = null, held = null, build = 0) {
    const spot = (i, from = rest) => new T.Vector3().fromArray(from, i * 3);
    names.forEach((_, i) => {
      skeleton.boneInverses[i].setPosition(spot(i).negate());
      if (parents[i] >= 0) link[i].copy(spot(i)).sub(spot(parents[i]));
    });
    for (const { arm, by } of slides) by.copy(spot(arm)).sub(spot(arm, usual));
    limbs = own;
    stance = held;
    round = Math.min(1, Math.max(0, build / 20));
    stretches = stretchesOf(rest, names, limbs);
    ankle = spot(names.indexOf("foot_l")).y;
    if (!limbs) return;
    const longer = limbedRest(rest, names, limbs);
    names.forEach((_, i) => {
      plain[i].copy(link[i]);
      if (parents[i] >= 0) link[i].copy(spot(i, longer)).sub(spot(parents[i], longer));
    });
  }
  settle(usual);
  // The thumb of the body is a fifth longer than a real one, next to its fingers.
  const thumbTrim = 0.2;
  // Build local joint rotations once, using the same palm axes as squelette.py.
  // The rig is mirrored later: l is the empty right hand on screen.
  function relaxedHand(side, curl, spread = 0) {
    const joint = name => names.indexOf(name + "_" + side);
    const long = link[joint("middle_01")].clone().normalize();
    const across = link[joint("index_01")].clone().sub(link[joint("pinky_01")]);
    const palm = long.clone().cross(across).normalize().multiplyScalar(side === "l" ? 1 : -1);
    const hinge = long.clone().cross(palm).normalize();
    const pose = [];
    const bend = (name, angle) => pose.push([4 * joint(name), new T.Quaternion().setFromAxisAngle(hinge, angle)]);
    for (const [i, finger] of ["index", "middle", "ring", "pinky"].entries()) {
      // Bring the fingers together, with slightly more flexion towards the little finger.
      const axis = link[joint(finger + "_02")].clone().normalize();
      const amount = curl * (0.8 + 0.14 * i);
      const target = long.clone().addScaledVector(palm, 0.18 * amount).normalize();
      pose.push([4 * joint(finger + "_01"), new T.Quaternion().setFromUnitVectors(axis, target)]);
      bend(finger + "_02", 0.32 * amount);
      bend(finger + "_03", 0.19 * amount);
    }
    const thumb = link[joint("thumb_02")].clone().normalize();
    // Beside the palm, or away from the fingers with `spread`: a thumb that comes towards the eye is only a stump.
    const along = long.clone().addScaledVector(palm, 0.36 * (1 - spread)).addScaledVector(across.clone().normalize(), spread).normalize();
    pose.push([4 * joint("thumb_01"), new T.Quaternion().setFromUnitVectors(thumb, along)]);
    bend("thumb_02", 0.12);
    bend("thumb_03", 0.09);
    return pose;
  }
  const resting = relaxedHand("l", 1), opening = relaxedHand("r", 0.48), calm = relaxedHand("r", 1), offered = relaxedHand("r", 0.48, 0.8);
  const wrist = names.indexOf("hand_l"), knuckle = names.indexOf("middle_01_l");
  const direction = new T.Vector3(), forearm = new T.Vector3();
  function relax(pose, weight) {
    for (const [i, target] of pose) {
      local.fromArray(shown.tours, i).normalize().slerp(target, weight).toArray(shown.tours, i);
    }
  }
  // Shorten along the phalanx only, retaining its thickness and the base knuckle.
  // Each successive joint follows the previous shortened segment, even when bent.
  const segments = side => ["thumb", "index", "middle", "ring", "pinky"].flatMap(finger => {
    const root = names.indexOf(finger + "_01_" + side);
    return [1, 2, 3].map(k => {
      const bone = names.indexOf(finger + "_0" + k + "_" + side);
      const next = names.indexOf(finger + "_0" + Math.min(3, k + 1) + "_" + side);
      return { root, bone, axis: link[next].clone().normalize(), trim: finger === "thumb" ? thumbTrim : 0.16 };
    });
  });
  const empty = segments("l"), throwing = segments("r"), shorten = new T.Matrix4();
  function fitDigits(parts, weight) {
    for (const { root, bone, axis: { x, y, z }, trim } of parts) {
      const k = trim * weight;
      // I - k uuᵀ, in the bind frame.
      shorten.set(
        1 - k*x*x, -k*x*y, -k*x*z, 0,
        -k*y*x, 1 - k*y*y, -k*y*z, 0,
        -k*z*x, -k*z*y, 1 - k*z*z, 0,
        0, 0, 0, 1,
      );
      bones[bone].matrixWorld.multiply(shorten).setPosition(direction.copy(places[bone]).lerp(places[root], k));
    }
  }
  function relaxHands(t, isFree) {
    if (isFree) {
      // Straighten the wrist without losing forearm roll. Cup it gently for the breath.
      local.fromArray(shown.tours, wrist * 4).normalize();
      direction.copy(link[knuckle]).normalize().applyQuaternion(local);
      forearm.copy(link[wrist]).normalize();
      delta.setFromUnitVectors(direction, forearm);
      local.premultiply(delta).toArray(shown.tours, wrist * 4);
      relax(resting, 1);
    }
    // All styles have released by t=0. Leave the wrist and palm trajectory untouched.
    if (t > 0 && t < 0.85) {
      const u = Math.min(1, t / 0.055, (0.85 - t) / 0.4);
      relax(opening, u * u * (3 - 2 * u));
    }
  }
  // The victory is the one gesture where both hands are empty, and seen from up close: see `gagne` in art/lanceur/geste.py.
  // For the kiss, the thumb joins the tips of the first two fingers. In the file it stays wide open.
  const kissing = (() => {
    const joint = (name) => names.indexOf(name + "_r"),
      v = () => new T.Vector3(),
      long = link[joint("middle_01")].clone().normalize(),
      across = link[joint("index_01")].clone().sub(link[joint("pinky_01")]).normalize(),
      palm = long.clone().cross(across).normalize().negate(),
      [one, two, three] = [1, 2, 3].map((k) => joint("thumb_0" + k)),
      size = 1 - thumbTrim,
      // From the last joint to the middle of the pad, in metres.
      pad = 0.022,
      first = link[two].clone().normalize(),
      second = link[three].clone().normalize(),
      // The way the thumb closes, at rest.
      hinge = first.clone().cross(palm.clone().multiplyScalar(0.35).sub(across)).normalize(),
      ends = ["index", "middle"].map((finger) => [1, 2, 3].map((k) => joint(finger + "_0" + k))),
      bent = 0.3,
      goal = v(), way = v(), out = v(), knee = v(), axis = v(), last = v(), at = v(), step = v(),
      turned = new T.Quaternion(), from = new T.Matrix4(), to = new T.Matrix4(), mid = v();
    return () => {
      // Where the two fingertips are in the hand, once shortened, and just in front of their pads.
      goal.set(0, 0, 0);
      for (const chain of ends) {
        at.set(0, 0, 0);
        turned.identity();
        chain.forEach((b, k) => {
          at.add(step.copy(link[b]).applyQuaternion(turned).multiplyScalar(k ? 0.84 : 1));
          turned.multiply(local.fromArray(shown.tours, 4 * b).normalize());
        });
        at.add(step.copy(link[chain[2]]).normalize().applyQuaternion(turned).multiplyScalar(0.84 * 0.02));
        goal.addScaledVector(at.add(step.copy(palm).applyQuaternion(turned).multiplyScalar(0.016)), 0.5);
      }
      // Two bones that reach this point: the first one, and the other two, a little bent.
      const a = link[two].length() * size,
        l2 = link[three].length() * size,
        l3 = pad * size,
        b = Math.hypot(l2 + l3 * Math.cos(bent), l3 * Math.sin(bent)),
        lag = Math.atan2(l3 * Math.sin(bent), l2 + l3 * Math.cos(bent));
      way.copy(goal).sub(link[one]);
      const far = Math.min(way.length(), (a + b) * 0.995);
      way.normalize();
      const along = (far * far + a * a - b * b) / (2 * far);
      out.copy(across).addScaledVector(palm, 0.5);
      out.addScaledVector(way, -out.dot(way)).normalize();
      knee.copy(way).multiplyScalar(along).addScaledVector(out, Math.sqrt(Math.max(0, a * a - along * along)));
      last.copy(way).multiplyScalar(far).sub(knee).normalize();
      knee.normalize();
      axis.copy(out).cross(way).normalize();
      from.makeBasis(first, hinge, mid.copy(first).cross(hinge));
      to.makeBasis(knee, axis, mid.copy(knee).cross(axis));
      const base = turned.setFromRotationMatrix(to.multiply(from.transpose())).clone();
      last.applyAxisAngle(axis, -lag).applyQuaternion(back.copy(base).invert());
      return [
        [4 * one, base],
        [4 * two, new T.Quaternion().setFromUnitVectors(second, last)],
        [4 * three, new T.Quaternion().setFromAxisAngle(hinge, bent)],
      ];
    };
  })();
  const between = (t, a, b) => {
    const u = Math.min(1, Math.max(0, (t - a) / (b - a)));
    return u * u * (3 - 2 * u);
  };
  function celebrate(t) {
    // Before his fists close, once the left one drops, and once the kiss is gone.
    relax(resting, 1 - between(t, 0.02, 0.18) + between(t, 1.75, 2.25));
    relax(calm, 1 - between(t, 0.02, 0.18) + between(t, 3.9, 4.5));
    // The open hand that sends the kiss: supple, not stretched.
    relax(offered, 0.85 * between(t, 2.75, 2.95) * (1 - between(t, 3.9, 4.5)));
    const kiss = between(t, 1.7, 2.1) * (1 - between(t, 2.72, 2.93));
    if (kiss) relax(kissing(), kiss);
  }
  // Where every bone is, from what a gesture tells.
  function stand(now, chain = link) {
    for (let b = 0; b < bones.length; b++) {
      const from = parents[b];
      turns[b].fromArray(now.tours, b * 4).normalize();
      if (from < 0) places[b].fromArray(now.bassin);
      else {
        turns[b].premultiply(turns[from]);
        places[b].copy(chain[b]).applyQuaternion(turns[from]).add(places[from]);
      }
      if (b === belly) places[b].fromArray(now.ventre);
    }
  }
  // How he holds himself while nothing happens, `much` from 0 to 1. The feet stay where they are.
  const lean = new T.Euler(),
    upright = new T.Quaternion(),
    turnBy = (now, joint, x, y = 0, z = 0) => {
      const b = names.indexOf(joint),
        parent = turns[parents[b]];
      delta.setFromEuler(lean.set(x * PI / 180, y * PI / 180, z * PI / 180));
      delta.premultiply(back.copy(parent).invert()).multiply(parent).multiply(local.fromArray(now.tours, 4 * b)).toArray(now.tours, 4 * b);
    };
  function hold(now, posture, much) {
    for (const joint of ["spine_01", "spine_02", "spine_03", "neck_01", "head"]) if (posture[joint]) turnBy(now, joint, posture[joint] * much);
    const { clavicle = 0, hip = 0 } = posture,
      over = leanOf(posture) * much;
    for (const [side, sign] of [["_l", 1], ["_r", -1]]) {
      if (clavicle) turnBy(now, "clavicle" + side, 0, -sign * clavicle * much * (sign > 0 || clavicle < 0 ? 1 : 0.3));
      // The other one holds the boule, in a sleeve made for that.
      if (over && sign > 0) turnBy(now, "upperarm" + side, -0.85 * over);
    }
    if (!hip) return;
    // On one leg, the left one, which was bent: that hip goes up and out, the shoulders lean the other way.
    const roll = (hip * much * PI) / 180,
      [pelvis, on, off] = ["pelvis", "thigh_l", "thigh_r"].map((name) => names.indexOf(name)),
      [upper, lower] = ["calf_l", "foot_l"].map((name) => link[names.indexOf(name)].length()),
      long = upper + lower,
      apart = places[off].distanceTo(places[on]),
      corner = (a, b, c) => Math.acos(Math.min(1, (a * a + b * b - c * c) / (2 * a * b))),
      span = (hip, side) => places[hip].distanceTo(places[names.indexOf("foot_" + side)]),
      drop = apart * Math.sin(roll),
      // The leg he stands on is straighter by `rise`, the knee of the other one takes the rest: what a thigh and a calf turn by.
      rise = Math.max(0, Math.min(drop, long * 0.998 - span(on, "l"))),
      bendOf = (before, after) => [corner(upper, after, lower) - corner(upper, before, lower), corner(lower, after, upper) - corner(lower, before, upper)],
      bent = { l: bendOf(span(on, "l"), span(on, "l") + rise), r: bendOf(span(off, "r"), span(off, "r") + rise - drop) },
      sway = -0.6 * roll,
      was = Object.fromEntries(["thigh_r", "calf_r", "foot_r", "thigh_l", "calf_l", "foot_l"].map((name) => [name, turns[names.indexOf(name)].clone()])),
      hipWas = places[on].clone();
    turns[pelvis].premultiply(delta.setFromEuler(lean.set(0, 0, roll)));
    local.copy(turns[parents[pelvis]] ?? upright).invert().multiply(turns[pelvis]).toArray(now.tours, 4 * pelvis);
    // The hip he stands on only goes aside, by what his leg leans.
    direction.copy(link[on]).applyQuaternion(turns[pelvis]).add(places[pelvis]).sub(hipWas).negate();
    direction.x -= long * Math.sin(sway);
    direction.y += rise;
    for (let k = 0; k < 3; k++) {
      now.bassin[k] += direction.getComponent(k);
      now.ventre[k] += direction.getComponent(k);
    }
    for (const side of ["r", "l"]) {
      const bends = [["thigh_", -bent[side][0], sway], ["calf_", bent[side][1], sway], ["foot_", 0, 0]];
      let from = turns[pelvis];
      for (const [name, x, z] of bends) {
        const next = was[name + side].premultiply(delta.setFromEuler(lean.set(x, 0, z)));
        local.copy(from).invert().multiply(next).toArray(now.tours, 4 * names.indexOf(name + side));
        from = next;
      }
    }
    turnBy(now, "spine_01", 0, 0, -hip * much);
    turnBy(now, "spine_03", 0, 0, -hip * much * 0.9);
    turnBy(now, "neck_01", 0, 0, hip * much * 0.4);
  }
  // Where the boules are in his hands, whatever his arms do.
  const gripsOf = (now, out) => held.forEach(([track, b], i) => out[i].fromArray(now[track]).sub(places[b]).applyQuaternion(back.copy(turns[b]).invert()));
  const like = (now) => Object.fromEntries(Object.entries(now).map(([track, all]) => [track, new Float32Array(all.length)]));
  // Between `now` and the pose kept. A turn may be written in two ways: the nearest one is the shortest way.
  function blend(now, much) {
    mixed ??= like(now);
    for (const track in now) {
      const a = now[track],
        b = kept[track],
        out = mixed[track];
      if (track === "tours")
        for (let i = 0; i < a.length; i += 4) {
          const w = a[i] * b[i] + a[i + 1] * b[i + 1] + a[i + 2] * b[i + 2] + a[i + 3] * b[i + 3] < 0 ? -much : much;
          for (let k = i; k < i + 4; k++) out[k] = a[k] * (1 - much) + b[k] * w;
        }
      else for (let i = 0; i < a.length; i++) out[i] = a[i] + (b[i] - a[i]) * much;
    }
    return mixed;
  }
  return {
    skeleton,
    names,
    parents,
    turns,
    places,
    index: (name) => names.indexOf(name),
    usual,
    settle,
    keep() {
      if (!shown) return;
      kept ??= like(shown);
      for (const track in kept) kept[track].set(shown[track]);
      gripsOf(kept, keptGrips);
    },
    learn: (pack) => learn(pack, fresh),
    knows: (clip) => clip in list || clip in fresh,
    pose(name, t, much = 0, profile = null, lean = 0, breath = 0, free = false) {
      // A style may have its own clip of a gesture: same moments, same release (art/lanceur/geste.py). Until it is there, the usual one.
      const clip = name === (profile?.of ?? "tire") ? profile?.clip : null;
      // Never in the middle of a gesture, unless someone else was there.
      if (clip in fresh && (t < -3 || clip !== posed)) {
        list[clip] = fresh[clip];
        delete fresh[clip];
      }
      posed = clip;
      const g = list[clip] ?? list[name],
        x = Math.min(g.images - 1, Math.max(0, (t - g.debut) * g.ips)),
        i = Math.min(g.images - 2, Math.floor(x));
      for (const track in g.tracks) read(g, track, i, x - i);
      stand((shown = g.now), limbs ? plain : link);
      // The gestures were made with other shoulders: the boules follow the hands.
      held.forEach(([track], i) => {
        slid.copy(slides[i].by).applyQuaternion(turns[slides[i].from]).toArray(spare);
        for (let k = 0; k < 3; k++) shown[track][k] += spare[k];
      });
      // Not while he throws, nor when he crouches: the gesture is the one he chose.
      const easy = stance && name === "tire" ? 1 - between(t, -4.6, -3.4) : 0;
      if (limbs || easy) {
        gripsOf(shown, grips);
        if (limbs) {
          // The whole gesture grows with his legs, so his feet do not slide.
          const { legs } = limbs;
          for (let k = 0; k < 3; k++) {
            const by = (legs - 1) * (shown.bassin[k] - (k === 1 ? ankle : 0));
            shown.bassin[k] += by;
            shown.ventre[k] += by;
          }
          stand(shown);
        }
        if (easy) {
          hold(shown, stance, easy);
          stand(shown);
        }
        held.forEach(([track, b], i) => grips[i].applyQuaternion(turns[b]).add(places[b]).toArray(shown[track]));
      }
      // The other arm, as he asked, until the boule has landed. The boule it holds stays in its hand.
      const other = name === "tire" || name === "pointe" ? freeArms[profile?.libre] : null,
        lifts = other ? (other.waits ? 1 : between(t, -4.4, -3.3)) * (1 - between(t, 1.4, 2.4)) : 0;
      if (lifts) {
        gripsOf(shown, grips);
        for (const joint in other.turns) {
          const i = 4 * names.indexOf(joint);
          local.fromArray(shown.tours, i).normalize().slerp(delta.fromArray(other.turns[joint]).normalize(), lifts).toArray(shown.tours, i);
        }
        // Against the back, wherever it is.
        if (other.near) turnBy(shown, "upperarm_l", (other.near[0] + (other.near[1] - other.near[0]) * round) * lifts);
        stand(shown);
        held.forEach(([track, b], i) => grips[i].applyQuaternion(turns[b]).add(places[b]).toArray(shown[track]));
      }
      if (profile?.style && (name === "tire" || name === "pointe")) {
        // Tournament opponents use the original clock, with corrections fading before
        // every sample used by releaseOf (earliest sample at -55 ms).
        gripsOf(shown, grips);
        const { rhythm, bend, swing, counter, nod, finish } = profile;
        const low = name === "pointe";
        const load = pulseAt(t, [-1.85, -0.58 / rhythm, -0.10]);
        const ready = pulseAt(t, [-4.2, -2.65 / rhythm, -1.3]);
        const after = pulseAt(t, [0.05, 0.38 / rhythm, 1.12]);
        const tilt = (joint, x, z = 0) => {
          const b = names.indexOf(joint), parent = turns[parents[b]];
          delta.setFromEuler(offset.set(x * PI / 180, 0, z * PI / 180));
          delta.premultiply(back.copy(parent).invert()).multiply(parent).multiply(local.fromArray(shown.tours, 4 * b)).toArray(shown.tours, 4 * b);
        };
        const forward = (low ? 0.55 : 1) * bend * (load + 0.42 * ready);
        tilt("spine_01", forward, -0.24 * finish * after);
        tilt("head", nod * ready - forward * 0.8 + 0.4 * nod * after);
        tilt("upperarm_r", swing * (load - 0.35 * ready) - finish * after);
        relaxHands(t, free);
        tilt("upperarm_l", counter * (after - load * 0.65), -counter * load * 0.3);
        stand(shown);
        held.forEach(([track, b], i) => grips[i].applyQuaternion(turns[b]).add(places[b]).toArray(shown[track]));
      } else if (profile?.ritual && !profile.style && name === "tire") {
        // His habits only: the breath on his hand, the tension after a last shot. The swing is in his clip.
        gripsOf(shown, grips);
        const { ritual, reaction, empty } = profile;
        const rotate = (joint, x, y, z) => {
          const b = names.indexOf(joint), parent = turns[parents[b]];
          delta.setFromEuler(offset.set(x * PI / 180, y * PI / 180, z * PI / 180));
          delta.premultiply(back.copy(parent).invert()).multiply(parent).multiply(local.fromArray(shown.tours, 4 * b)).toArray(shown.tours, 4 * b);
        };
        if (empty) {
          // Before mirroring, _l is the free arm. Keep the throwing hand and its grip untouched.
          breath *= ritual.reach;
          rotate("upperarm_l", ritual.arm * breath, 0, -14 * breath);
          rotate("lowerarm_l", ritual.elbow * breath, 0, -21 * breath);
          relaxHands(t, true);
          if (breath) rotate("hand_l", 0, 0, ritual.wrist * breath);
        } else if (breath) {
          for (const i of elbow) local.fromArray(shown.tours, i).normalize().slerp(delta.fromArray(bent, i).normalize(), breath).toArray(shown.tours, i);
          rotate("upperarm_r", ritual.arm * breath, 0, 0);
        }
        rotate("spine_01", 0, 0, reaction.torso * lean);
        rotate("head", ritual.nod * breath, 0, reaction.head * lean);
        if (free && !empty) relaxHands(t, true);
        rotate("clavicle_l", 0, 0, reaction.shoulder * Math.abs(lean));
        stand(shown);
        held.forEach(([track, b], i) => grips[i].applyQuaternion(turns[b]).add(places[b]).toArray(shown[track]));
      }
      // Nothing left in his other hand: it does not hold the air.
      if (!profile?.ritual && !profile?.style && free && name === "tire") {
        relaxHands(Math.min(t, 0), true);
        stand(shown);
      }
      if (name === "gagne") {
        celebrate(t);
        stand(shown);
      }
      if (much > 0 && kept) {
        gripsOf(shown, grips);
        stand((shown = blend(shown, much)));
        held.forEach(([track, b], i) => grips[i].lerp(keptGrips[i], much).applyQuaternion(turns[b]).add(places[b]).toArray(shown[track]));
      }
      for (let b = 0; b < bones.length; b++) bones[b].matrixWorld.compose(places[b], turns[b], size1);
      for (const [b, longer] of stretches) bones[b].matrixWorld.multiply(longer);
      // A hand that holds a boule keeps its grip. An empty one gets fingers of the right length.
      if (name === "gagne") {
        fitDigits(empty, 1);
        fitDigits(throwing, 1);
      } else {
        if (((profile?.empty || free) && name === "tire") || (profile?.style && free)) fitDigits(empty, 1);
        if (t > 0) fitDigits(throwing, between(t, 0, 0.12));
      }
      skeleton.update();
      return { now: shown, mines: g.mines };
    },
  };
}

// A second colour in the hair. `meche`: 1 for a lock at the front, 2 for thin ones everywhere, 3 for the ends. `racine`: the
// roots keep the colour of before. `portee`: how far from the head the roots end and the ends start, see `reachOf`.
const streaks = { devant: 1, balayage: 2, pointes: 3 },
  // How many times bushy eyebrows are drawn.
  brush = 12;
const streakHead = "\nvarying vec3 vHead;\nuniform float meche, racine;\nuniform vec3 portee;\nuniform vec3 mecheTon, racineTon;" + `
// Tight curls have no way to follow: one here and there.
float curlAt(vec3 p) {
  vec3 cell = floor(p * 130.0 + 0.5 * sin(p.yzx * 300.0));
  return step(0.72, fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719))) * 43758.5453));
}
// Thin locks, along the hair: it falls to the sides at the front, and down from the crown at the back.
float streakAt(vec3 p, float odd) {
  float ahead = p.z - 0.03;
  float along = (ahead > 0.0 ? ahead : -0.075 * atan(-ahead, abs(p.x))) * 190.0 + 0.7 * (odd - 0.5) + (p.x > 0.0 ? 57.0 : 0.0);
  float lock = fract(sin(floor(along) * 12.9898) * 43758.5453), inside = fract(along);
  return step(0.62, lock) * smoothstep(0.0, 0.22, inside) * (1.0 - smoothstep(0.78, 1.0, inside));
}`,
  // The head at rest, a little larger than the skull: 1 on it.
  skull = { at: [0, 1.645, 0.048], wide: [0.074, 0.12, 0.1] },
  streaking = (strand, picture, curly = false, tip = "0.0") => `if (meche > 0.0 || racine > 0.0) {
        float far = length((vHead - vec3(${skull.at.map((n) => n.toFixed(3))})) / vec3(${skull.wide.map((n) => n.toFixed(3))}));
        float odd = fract(sin(${strand} * 78.233) * 43758.5453);
        if (racine > 0.0) diffuseColor.rgb = mix(${picture} * racineTon * clair, diffuseColor.rgb, 0.2 + 0.8 * smoothstep(0.0, 0.14, far - portee.x + 0.10 * (odd - 0.5)));
        float take = meche < 0.5 ? 0.0
          : meche < 1.5 ? (1.0 - smoothstep(0.013, 0.017, abs(vHead.x - 0.028 + 0.006 * (odd - 0.5)))) * smoothstep(0.02, 0.05, vHead.z)
          : meche < 2.5 ? ${curly ? "0.55 * curlAt(vHead)" : "0.85 * streakAt(vHead, odd)"}
          : portee.z > 1.5 ? ${tip} : portee.z > 0.5 ? smoothstep(0.0, 0.05, portee.y - vHead.y + 0.05 * (odd - 0.5)) : smoothstep(0.0, 0.16, far - portee.y + 0.12 * (odd - 0.5));
        diffuseColor.rgb = mix(diffuseColor.rgb, ${picture} * mecheTon * clair, take);
      }`;
// Where the roots end and the ends start, for a haircut: `points`, at rest.
const reaches = new WeakMap();
function reachOf(points) {
  if (!reaches.has(points)) {
    const all = [];
    for (let i = 0; i < points.length; i += 3) all.push(Math.hypot(...[0, 1, 2].map((k) => (points[i + k] - skull.at[k]) / skull.wide[k])));
    all.sort((a, b) => a - b);
    const heights = points.filter((_, i) => i % 3 === 1).sort(),
      low = heights[0],
      // Below the chin, the ends are at the bottom. Shorter, they are what stands out.
      long = low < 1.5;
    reaches.set(points, [all[Math.floor(0.12 * (all.length - 1))], long ? low + 0.42 * (heights.at(-1) - low) : all[Math.floor(0.66 * (all.length - 1))], long ? 1 : 0]);
  }
  return reaches.get(points);
}
// ---- What he is made of

// The sun reaches him through the same holes in the leaves as the ground: see `bouleMaterial` in lib/boules.js. `through`:
// what still passes elsewhere.
const holes = {
    head: `varying vec3 vSpot;
      uniform sampler2D ground;
      uniform vec3 corner, sunWay;
      uniform vec2 gap;
      uniform mat4 court;
      uniform float through;
      float sunny = 1.0;`,
    look: `{
        vec3 foot = (court * vec4(vSpot - sunWay * (vSpot.y / sunWay.y), 1.0)).xyz;
        sunny = mix(through, 1.0, smoothstep(gap.x, gap.y, dot(texture2D(ground, (vec2(foot.x, -foot.z) + corner.xy) / corner.z, 1.5).rgb, vec3(0.34))));
      }`,
  },
  // His own shadow on him and on the ground: read four times where three.js reads it seventeen, for the same softness. The
  // graphics chip mixes the four points around each of them.
  fallen = `
    #if NUM_DIR_LIGHT_SHADOWS > 0
      #define directionalShadowMap lampDepths
      uniform sampler2DShadow directionalShadowMap[NUM_DIR_LIGHT_SHADOWS];
      varying vec4 vDirectionalShadowCoord[NUM_DIR_LIGHT_SHADOWS];
      struct DirectionalLightShadow {
        float shadowIntensity;
        float shadowBias;
        float shadowNormalBias;
        float shadowRadius;
        vec2 shadowMapSize;
      };
      uniform DirectionalLightShadow directionalLightShadows[NUM_DIR_LIGHT_SHADOWS];
      float getShadow(sampler2DShadow depths, vec2 size, float much, float bias, float radius, vec4 at) {
        vec3 p = at.xyz + vec3(0.0, 0.0, bias);
        if (any(greaterThan(abs(p - 0.5), vec3(0.5)))) return 1.0;
        vec2 d = 0.64 * radius / size;
        return 0.25 * (texture(depths, p + vec3(d, 0.0)) + texture(depths, p - vec3(d, 0.0)) + texture(depths, p + vec3(d.x, -d.y, 0.0)) + texture(depths, p + vec3(-d.x, d.y, 0.0)));
      }
    #endif`,
  lambert = "reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );",
  irradiance = "vec3 irradiance = dotNL * directLight.color;",
  // How each kind of matter takes the light of a lamp.
  taken = {
    skin: `
      // Light gets under the skin: the red goes further than the blue, and lingers at the edge of the shade.
      vec3 soft = normalize(mix(geometryNormal, smoothSkin, 0.65));
      vec3 facing = vec3(dot(soft, directLight.direction), dot(normalize(mix(geometryNormal, smoothSkin, 0.3)), directLight.direction), dot(geometryNormal, directLight.direction));
      vec3 edge = vec3(0.30, 0.13, 0.08);
      vec3 inside = saturate((facing + edge) / (1.0 + edge));
      reflectedLight.directDiffuse += inside * inside * (3.0 - 2.0 * inside) * 0.35 * directLight.color * sunny * BRDF_Lambert(material.diffuseColor);
      reflectedLight.directDiffuse += inside * 0.68 * directLight.color * sunny * BRDF_Lambert(material.diffuseColor);`,
    cloth: `
      float edge = saturate((dot(geometryNormal, directLight.direction) + 0.14) / 1.14);
      reflectedLight.directDiffuse += edge * directLight.color * sunny * BRDF_Lambert(material.diffuseColor);`,
    fur: null,
    lock: `
      // A hair is a thread: it shines across, twice, and lets some light through. The white one stays weak: where many locks
      // lie the same way, it turned half a head grey.
      vec3 thread = normalize(vThread), middle = normalize(directLight.direction + geometryViewDir);
      float over = sqrt(max(0.0, 1.0 - pow(dot(thread, directLight.direction), 2.0)));
      float first = dot(normalize(thread + geometryNormal * 0.10), middle), second = dot(normalize(thread - geometryNormal * 0.16), middle);
      vec3 lamp = directLight.color * sunny * smoothstep(-0.35, 0.45, dot(geometryNormal, directLight.direction));
      reflectedLight.directDiffuse += lamp * mix(over, saturate(dot(geometryNormal, directLight.direction)), 0.55) * BRDF_Lambert(material.diffuseColor);
      reflectedLight.directSpecular += lamp * (0.014 * pow(sqrt(max(0.0, 1.0 - first * first)), 110.0) + material.diffuseColor * 0.32 * pow(sqrt(max(0.0, 1.0 - second * second)), 22.0));`,
  },
  own = {
    // `vUnder`: how much hair, then how much beard grows there.
    skin: "vec3 smoothSkin = vec3(0.0, 0.0, 1.0);\nuniform float against;\nuniform vec3 hairTone, beardTone, warmth;\nuniform sampler2D roots;\nvarying vec2 vUnder;" + markHead,
    fur: furry.fragmentHead + "\nuniform float blancs, clair;" + streakHead,
    cloth: "uniform float fluff;",
    dyed: "uniform float fluff, weaveStep, weaveForce, printed, mirrorPrint, panel, badges, floque;\nuniform sampler2D sponsorMap;\nvarying vec3 tailoring;\nuniform vec3 dye;\nuniform sampler2D weave;",
    lock: "varying vec3 vThread;\nvarying float vTone;\nuniform float blancs, clair, fils;" + streakHead,
    hair: "varying float vLayer;\nuniform float fourni, encoche;",
    // The colour of each iris, and whether it was chosen.
    iris: "uniform vec4 irisLeft, irisRight;\nvarying float vSide;",
  };
// White hairs among the others: `blancs` of them, one strand after the other. `strand`: its number, `wide`: how many of them in a
// point of the screen, where they melt together. `clair`: how much the colour is made lighter, for the pictures that are dark.
const greying = (strand, wide, drawn = true) => {
  const white = (tone) => `diffuseColor.rgb = mix(diffuseColor.rgb, ${tone} * vec3(0.70, 0.68, 0.64) * clair, white_);`,
    share = `float white_ = mix(blancs, step(fract(sin(${strand} * 12.9898) * 43758.5453), blancs), 0.6 * (1.0 - smoothstep(0.4, 1.4, ${wide})));`;
  // What has no picture is wax: all of it turns together.
  return `if (blancs > 0.0) {
        #ifdef USE_MAP
        ${share}
        ${white(drawn ? "sampledDiffuseColor.rgb" : "vec3(1.0)")}
        #else
        float white_ = blancs;
        ${white("vec3(1.0)")}
        #endif
      }`;
};
// A few white hairs already show a lot among dark ones.
const greyed = (much = 0) => much ** 1.6;
// A material of three.js, with the sun of the scenery and what `kind` adds to it: skin lets light in, cloth catches it on
// its edges, hair shines across.
function lit(m, kind, daylight, more = {}) {
  const weave = kind === "cloth" || kind === "dyed";
  taken.fur ??= taken.lock;
  if (kind === "lock" || kind === "fur") more = { blancs: { value: 0 }, clair: { value: 1 }, fils: { value: 150 }, meche: { value: 0 }, racine: { value: 0 }, portee: { value: new T.Vector3() }, mecheTon: { value: new T.Color() }, racineTon: { value: new T.Color() }, ...more };
  // The eyebrows alone are ever bushy, or cut by a notch.
  if (kind === "hair") more = { fourni: { value: 0 }, encoche: { value: 0 }, ...more };
  m.userData.own = more;
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, daylight, more);
    let v = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vSpot;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvSpot = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    if (kind === "lock" || kind === "fur") v = "varying vec3 vHead;\n" + v.replace("#include <begin_vertex>", "#include <begin_vertex>\nvHead = position;");
    // Bushy eyebrows: the same hairs drawn again above the skin, combed upwards and outwards.
    if (kind === "hair")
      v = "varying float vLayer;\nuniform float fourni;\n" + v.replace("#include <begin_vertex>", `#include <begin_vertex>
          vLayer = float(gl_InstanceID) / ${(brush - 1).toFixed(1)};
          if (fourni > 1.5) {
            // Joined: the same eyebrow once more, slid over the gap above the nose.
            if (gl_InstanceID > 0) transformed += vec3(-0.0085 * sign(position.x), 0.0, 0.0022);
          } else transformed += fourni * vLayer * (0.0060 * normal + vec3(0.0050 * sign(position.x), 0.0095 - 0.0040 * vLayer, 0.0));`);
    if (kind === "lock")
      v = v
        .replace("#include <common>", "#include <common>\nattribute vec3 fil;\nattribute float ton;\nvarying vec3 vThread;\nvarying float vTone;")
        .replace("#include <defaultnormal_vertex>", `#include <defaultnormal_vertex>
          vec3 along = fil;
          #ifdef USE_SKINNING
          along = (skinMatrix * vec4(along, 0.0)).xyz;
          #endif
          vThread = normalMatrix * along;
          vTone = ton;`);
    if (kind === "fur")
      v = v
        .replace("#include <common>", `#include <common>\n${furry.vertexHead}`)
        .replace("#include <defaultnormal_vertex>", `#include <defaultnormal_vertex>\n${furry.thread}`)
        .replace("#include <begin_vertex>", `#include <begin_vertex>\n${furry.move}`);
    if (kind === "skin") v = v.replace("#include <common>", "#include <common>\nattribute vec2 sous;\nvarying vec2 vUnder;\nvarying float vSide;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvUnder = sous;\nvSide = position.x;");
    if (kind === "iris") v = "varying float vSide;\n" + v.replace("#include <begin_vertex>", "#include <begin_vertex>\nvSide = position.x;");
    if (kind === "dyed") v = "varying vec3 tailoring;\n" + v.replace("#include <begin_vertex>", "#include <begin_vertex>\ntailoring = position;");
    shader.vertexShader = v;
    let direct = T.ShaderChunk.lights_physical_pars_fragment.replace(irradiance, "vec3 irradiance = dotNL * directLight.color * sunny;");
    const take = taken[weave ? "cloth" : kind];
    if (take) direct = direct.replace(lambert, take);
    let f = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${holes.head}\n${own[kind] ?? ""}`)
      .replace("#include <shadowmap_pars_fragment>", fallen)
      .replace("#include <lights_physical_pars_fragment>", direct)
      .replace("#include <lights_fragment_begin>", `${holes.look}\n${kind === "skin" ? "smoothSkin = nonPerturbedNormal;" : ""}\n#include <lights_fragment_begin>`);
    if (kind === "dyed")
      f = f
        // The picture holds the seams and what is printed. The cotton takes the colour of the team.
        .replace("#include <map_fragment>", `
          // Polo atlas (couture.py), in 1024px coordinates from the top left.
          // Reflect only the two prints. Keep the original footprint across patch edges.
          vec2 px = vec2(vMapUv.x, 1.0 - vMapUv.y) * 1024.0;
          float flip = 1.0;
          if (mirrorPrint > 2.5) {
            // Painted the right way round already (lib/peinture-habit.js).
          } else if (mirrorPrint > 1.5) {
            // The front of a hat.
            if (abs(px.x - 512.0) < 190.0 && px.y < 500.0) {
              px.x = 1024.0 - px.x;
              flip = -1.0;
            }
          } else if (mirrorPrint > 0.5) {
            if (abs(px.x - 761.0) < 118.0 && abs(px.y - 190.0) < 70.0) {
              px.x = 1522.0 - px.x;
              flip = -1.0;
            } else if (abs(px.x - 311.0) < 32.0 && abs(px.y - 162.0) < 32.0) {
              px.x = 622.0 - px.x;
              flip = -1.0;
            }
          }
          vec2 printUV = vec2(px.x / 1024.0, vMapUv.y);
          vec2 axis = vec2(flip, 1.0);
          diffuseColor *= textureGrad(map, printUV, axis * dFdx(vMapUv), axis * dFdy(vMapUv));
          vec3 clothTone = dye;
          if (panel >= 6.0) {
            // Pattern in the rest pose. The badge, zipper and piping travel with the jersey.
            vec3 navy = vec3(.009,.024,.068), ivory = vec3(.96,.95,.86);
            vec3 trim = panel == 9.0 ? vec3(.94,.56,.12) : vec3(.71,.025,.049);
            float x = tailoring.x, y = tailoring.y;
            float edge = max(.0008,fwidth(y)+fwidth(x));
            float seam = y - .62*x;
            float wing = y + .45*abs(x);
            clothTone = panel == 7.0 ? ivory : panel == 9.0 ? navy : dye;
            if(panel == 6.0) {
              clothTone = mix(clothTone,ivory,1.-smoothstep(.022,.022+edge,abs(wing-1.23)));
              if (wing<1.175) clothTone *= .58;
            } else {
              if (y>1.42 || abs(x)>.175) clothTone=navy;
              if (seam>1.38 && x<-.02) clothTone=trim;
              if (abs(seam-1.35)<.014 && x<-.018) clothTone=navy;
              if (abs(x)>.138 && y<1.36) clothTone=dye;
              if (panel==8.0 && wing<1.18) clothTone=navy;
              if (panel==9.0) {
                float tile = abs(fract(wing*26.)-.5);
                clothTone+=vec3(.035,.04,.05)*smoothstep(.4,.48,tile);
                if(abs(wing-1.17)<.009)clothTone=trim;
              }
              if (y<1.015) clothTone=navy;
              if (tailoring.z<0.0 && y>1.19 && y<1.39) clothTone=navy;
              // Continue the jacket fabric past the shoulder without the polo cuff.
              if (abs(x)>.185 && y<1.36) clothTone=navy;
              if (tailoring.z>0.0) {
                float zip = abs(x);
                if (zip<.009) clothTone=navy;
                if (zip<.0028) clothTone=mix(vec3(.22),ivory,.42+.18*sin(y*640.));
                if(zip<.005 && abs(y-1.346)<.018) clothTone=vec3(.87,.63,.25);
                vec2 crest = vec2(x+.092,y-1.283);
                if(badges<1.5 && abs(crest.x)<.039 && abs(crest.y)<.024) {
                  clothTone=navy;
                  if(abs(crest.x-.4*crest.y)<.026 && abs(crest.y)<.014)
                    clothTone=abs(crest.x-.4*crest.y)<.008?trim:ivory;
                }
              }
            }
          } else if (panel > 0.5) {
            float x = tailoring.x, y = tailoring.y;
            float line = panel < 1.5 ? abs(y-1.13) - 0.058 :
                         panel < 2.5 ? 0.126-abs(x) :
                         panel < 3.5 ? abs(y-1.16-x*0.78)-0.034 :
                         panel < 4.5 ? abs(fract(y*9.0)-0.5)-0.088 :
                         abs(y-1.13-abs(x)*0.60)-0.036;
            float edge = max(fwidth(line),0.002);
            clothTone = mix(mix(dye,vec3(0.92),0.76),dye,smoothstep(-edge,edge,line));
          }
          float inked = saturate(diffuseColor.a * 2.0 - 1.0) * (gl_FrontFacing ? printed : 0.0);
          // Their own badge takes the place of the one the polo of the club was made with.
          if (badges > 1.5 && mirrorPrint < 2.5 && tailoring.z > 0.0 && abs(abs(tailoring.x) - 0.09) < 0.075 && abs(tailoring.y - 1.3) < 0.09) {
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.98), step(0.02, inked));
            inked = 0.0;
          }
          diffuseColor.rgb *= mix(clothTone, vec3(1.0), inked);
          // The inside of a painted garment: its lining alone.
          if (mirrorPrint > 2.5 && !gl_FrontFacing) diffuseColor.rgb = dye;
          if (panel>=7.0 && abs(tailoring.x)>.185 && tailoring.y<1.36)
            diffuseColor.rgb=clothTone;
          if (badges > .5 && gl_FrontFacing) {
            // Rest-space patch coordinates keep the club lettering, crest and zip clear.
            vec3 p = tailoring;
            bool sleeve = abs(p.x) > .177;
            bool back = p.z < 0.;
            float row = sleeve ? 2. : back ? 1. : 0.;
            vec2 pos = sleeve ? vec2((abs(p.x)-.211)*sign(p.x),p.y-1.408)/vec2(.065,.022)
              : back ? vec2(-p.x,p.y-1.145)/vec2(.244,.065)
              : vec2(p.x+.083,p.y-1.292)/vec2(.112,.0326);
            if (badges>1.5 && !back && !sleeve && p.x>0. && p.y>1.25) {row=3.; pos=vec2((p.x-.086)*.25,p.y-1.30)/.085;}
            if (mirrorPrint>.5 && mirrorPrint!=3.) pos.x=-pos.x;
            // One print per shoulder. Never project through to the opposite face.
            if (sleeve && back) pos.x=2.;
            vec2 uvPatch = vec2(.5+pos.x,(row+.5-pos.y)/8.);
            // Their own words on the back, in the lower half of the picture.
            if (floque>0. && back && !sleeve) {
              pos=vec2(-p.x,p.y-floque)/${span.toFixed(3)};
              if (mirrorPrint>.5 && mirrorPrint!=3.) pos.x=-pos.x;
              uvPatch=vec2(.5+pos.x,.5+(.5-pos.y)/2.);
            }
            // Bounded: from one patch to the next, the jump would draw a line in the colour of the whole picture.
            vec4 patchInk = textureGrad(sponsorMap,uvPatch,clamp(dFdx(uvPatch),-.02,.02),clamp(dFdy(uvPatch),-.02,.02));
            if(max(abs(pos.x),abs(pos.y))<.5) diffuseColor.rgb=mix(diffuseColor.rgb,patchInk.rgb,patchInk.a);
          }
          diffuseColor.a = 1.0;`)
        .replace("#include <normal_fragment_maps>", `
          vec3 mapN = texture2D(normalMap, vNormalMapUv).xyz * 2.0 - 1.0;
          mapN.xy = mapN.xy * normalScale + (texture2D(weave, vNormalMapUv * weaveStep).xy * 2.0 - 1.0) * weaveForce;
          normal = normalize(tbn * mapN);`);
    if (kind === "lock") f = f.replace("#include <map_fragment>", `#include <map_fragment>\n${greying("floor(vMapUv.x * fils)", "fwidth(vMapUv.x) * fils")}
      #ifdef USE_MAP
      ${streaking("floor(vMapUv.x * fils)", "sampledDiffuseColor.rgb", false, "smoothstep(0.45, 0.8, 1.0 - fract(min(vMapUv.y, 0.999) * 2.0) + 0.3 * (odd - 0.5))")}
      #else
      ${streaking("floor(vHead.x * 900.0)", "vec3(1.0)")}
      #endif
      diffuseColor.rgb *= vTone;`)
      // A lock has no back: both of its sides take the light of the hair around it.
      .replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal = nonPerturbedNormal = normalize(vNormal);");
    // The eyebrows and the eyelashes are fuller than their picture.
    if (kind === "hair") f = f.replace("#include <map_fragment>", `#include <map_fragment>
      diffuseColor.a = min(1.0, diffuseColor.a * 1.35);
      if (fourni > 0.5 && fourni < 1.5) {
        // Each hair has its own length.
        float hair = (vMapUv.x + (vMapUv.y > 0.32 ? 0.7 : -0.7) * vMapUv.y) * 62.0;
        float tall = fract(sin(floor(hair) * 12.9898) * 43758.5453);
        tall = 0.08 + 0.95 * tall * tall;
        // It narrows to a point.
        diffuseColor.a *= vLayer > 0.0 ? 1.0 - smoothstep(0.55, 0.95, abs(fract(hair) - 0.5) * 1.5 + 0.7 * vLayer / tall) : 1.0;
        diffuseColor.a *= smoothstep(0.1, 0.5, diffuseColor.a);
        // The picture is a little blue: it shows on white hairs.
        diffuseColor.rgb = diffuse * dot(sampledDiffuseColor.rgb, vec3(0.36, 0.34, 0.30)) * (1.0 + 0.8 * vLayer) * vec3(1.12, 1.0, 0.84);
      }
      if (encoche > 0.0) diffuseColor.a *= vMapUv.y > 0.32 ? 1.0 : smoothstep(0.014, 0.020, abs(vMapUv.x - 0.58 - 0.35 * (vMapUv.y - 0.15)));`);
    // The iris is a disc in the picture of the skin (`OEIL`, art/lanceur/visage.py): its threads stay, their colour changes.
    if (kind === "iris") f = f.replace("#include <map_fragment>", `#include <map_fragment>
      {
        vec4 iris = vSide > 0.0 ? irisLeft : irisRight;
        float disc = iris.a * (1.0 - smoothstep(0.0300, 0.0345, distance(vec2(vMapUv.x, vMapUv.y), vec2(0.880, 0.115))));
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(iris.rgb, vec3(dot(iris.rgb, vec3(0.2126, 0.7152, 0.0722))), 0.4) * dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)) * 8.5, disc);
      }`);
    if (kind === "fur") f = f.replace("#include <map_fragment>", `${greying("dot(floor(vMapUv * 38.0), vec2(1.0, 57.0))", "max(fwidth(vMapUv.x), fwidth(vMapUv.y)) * 38.0", false)}\n${streaking("dot(floor(vMapUv * 38.0), vec2(1.0, 57.0))", "vec3(1.0)", true)}\n${furry.cut}`);
    if (kind === "skin")
      f = f.replace("#include <map_fragment>", `#include <map_fragment>
        {
          diffuseColor.rgb *= warmth;
          ${markUnder}
          // Hair lighter than the skin lets it show: a shaved white head stays the colour of the face.
          vec3 bare = diffuseColor.rgb;
          // The roots: dots where the hair is thin, all of the skin where it is thick.
          vec4 root = texture2D(roots, vMapUv * 26.0);
          vec2 thick = mix(vUnder, smoothstep(vec2(0.0), vec2(0.22), vUnder - 0.8 * (1.0 - root.a) * (1.0 - vUnder)), 0.6);
          diffuseColor.rgb = mix(diffuseColor.rgb, hairTone * (0.4 + 0.5 * root.r) * mix(1.0, 0.5, smoothstep(0.80, 0.94, vUnder.x)), 0.97 * thick.x * smoothstep(0.0, 0.35, vUnder.x) * mix(1.0, 0.4, smoothstep(0.03, 0.25, dot(hairTone * 0.65 - bare, vec3(0.333)))));
          diffuseColor.rgb = mix(diffuseColor.rgb, beardTone * (0.4 + 0.5 * root.r) * mix(1.0, 0.75, smoothstep(0.80, 0.94, vUnder.y)), 0.97 * thick.y * smoothstep(0.0, 0.35, vUnder.y) * mix(1.0, 0.4, smoothstep(0.03, 0.25, dot(beardTone * 0.65 - bare, vec3(0.333)))));
          ${markOver}
        }`);
    shader.fragmentShader = f.replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
      {
        // The ground hides the sky from what looks down.
        vec3 up = inverseTransformDirection(normal, viewMatrix);
        float sky = mix(0.55, 1.0, smoothstep(-0.8, 0.7, up.y)) * mix(0.72, 1.0, smoothstep(0.0, 0.9, vSpot.y));
        reflectedLight.indirectDiffuse *= sky;
        reflectedLight.indirectSpecular *= sky * sky;
        ${kind === "skin" ? `// The ears and the nose let the sun through when it is behind.
        float thin = texture2D(aoMap, vAoMapUv).b;
        vec3 toSun = normalize((viewMatrix * vec4(sunWay, 0.0)).xyz);
        float within = saturate(-dot(smoothSkin, toSun) * 0.8 + 0.25) * saturate(dot(-geometryViewDir, toSun) * 0.6 + 0.5);
        reflectedLight.directDiffuse += vec3(1.0, 0.24, 0.10) * diffuseColor.rgb * against * smoothstep(0.55, 1.0, thin) * within * sunny;` : ""}
        ${weave ? `// Little sky gets inside the clothes.
        if (!gl_FrontFacing) {
          reflectedLight.indirectDiffuse *= 0.45;
          reflectedLight.indirectSpecular *= 0.2;
        }
        // The fluff of the cotton shines against the light, on the edges.
        float rim = pow(1.0 - saturate(dot(normal, geometryViewDir)), 3.0);
        reflectedLight.indirectDiffuse += fluff * rim * diffuseColor.rgb * (0.5 + 0.5 * sky);` : ""}
      }`);
  };
  m.customProgramCacheKey = () => "player " + kind;
  return m;
}
// Two pieces that touch would show through each other at the slightest gap. The depth of one of them is moved a little, in
// metres, towards the eye (+) or away from it (-): the right one is in front, and nothing moves on screen. `inside` is 1 on
// cloth seen from the inside, `below` when he is seen from the front and from below: through the leg of the shorts, they
// then hide the polo. `loose` is 1 for the players on the edge, seen from far: they walk, and no fold was simulated for that.
const glance = `vec3 eye = normalize(-mvPosition.xyz);
      float inside = 1.0 - smoothstep(-0.5, -0.15, dot(vNormal, eye));
      float below = smoothstep(0.75, 0.9, dot(eye, normalize((modelViewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz))) * (1.0 - smoothstep(0.05, 0.2, dot(eye, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz))));`,
  seat = "smoothstep(0.07, 0.10, -position.z) * (1.0 - smoothstep(0.11, 0.14, abs(position.x)))",
  nape = "0.016 * (1.0 - smoothstep(1.585, 1.615, position.y)) * (1.0 - smoothstep(-0.005, 0.015, position.z))",
  layers = {
    // Under the polo, but no longer below its hem. Over a top that is `tucked` in.
    bermuda: `mix(-mix(0.03, 0.09, loose) * smoothstep(0.68, 0.76, position.y) * (1.0 - 1.3 * inside * max(below * smoothstep(0.08, 0.12, abs(position.x)), ${seat})), 0.026, tucked * smoothstep(0.86, 0.90, position.y))`,
    // The thighs under the shorts.
    peau: "-mix(0.045, 0.09 + 0.15 * (1.0 - smoothstep(0.08, 0.16, abs(position.x))), loose) * smoothstep(mix(0.60, 0.44, loose), mix(0.68, 0.52, loose), position.y) * (1.0 - smoothstep(0.98, 1.04, position.y)) * (1.0 - smoothstep(0.22, 0.27, abs(position.x)))",
  };
const layered = (shader, much, seen, tucked) => {
  if (seen) {
    shader.uniforms.loose = { value: 0 };
    shader.uniforms.tucked = tucked;
    shader.vertexShader = "uniform float loose, tucked;\n" + shader.vertexShader;
  }
  shader.vertexShader = shader.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
    {
      ${seen ? glance : "float inside = 0.0, below = 0.0, loose = 0.0, tucked = 0.0;"}
      vec4 other = projectionMatrix * vec4(mvPosition.xy, mvPosition.z + ${much}, 1.0);
      gl_Position.z = other.z / other.w * gl_Position.w;
    }`);
};
// Where his shadows may fall: he stays within `wide` metres of the middle and below `tall`, and they fade out before `far`.
// The ground further away has nothing to draw. `lamps`: those that cast them.
function around(lamps, wide = 0.85, tall = 2.1, far = 3.4) {
  const way = new T.Vector3(),
    falls = lamps.map((l) => {
      way.subVectors(l.position, l.target.position);
      return [(-way.x * tall) / way.y, (-way.z * tall) / way.y];
    }),
    turns = 72,
    points = [0, 0, 0],
    faces = [];
  for (let i = 0; i < turns; i++) {
    const a = (i / turns) * 2 * PI,
      [x, z] = [Math.cos(a), Math.sin(a)];
    // As far as this way goes before it leaves the shadow of a post that thick.
    let long = wide;
    for (const [fx, fz] of falls) {
      const along = x * fx + z * fz,
        aside = Math.abs(x * fz - z * fx),
        length = Math.hypot(fx, fz);
      if (along <= 0) continue;
      const side = (wide * length) / Math.max(1e-6, aside);
      long = Math.max(long, (side * along) / length < length ? side : along + Math.sqrt(Math.max(0, wide * wide - aside * aside)));
    }
    long = Math.min(far, long) / Math.cos(PI / turns);
    points.push(x * long, 0, z * long);
    faces.push(0, 1 + ((i + 1) % turns), 1 + i);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geometry.setAttribute("normal", new T.Float32BufferAttribute(points.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  geometry.setIndex(faces);
  return geometry;
}
// The ground takes his shadow, where the sun reaches it. `lift`: above the ground, in metres.
function catcher(geometry, lift, daylight) {
  const m = new T.ShadowMaterial({ transparent: true, depthWrite: false });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, daylight);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vSpot;")
      .replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvSpot = (modelMatrix * vec4(position, 1.0)).xyz;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vSpot;\nuniform sampler2D ground;\nuniform vec3 corner;\nuniform vec2 gap;\nuniform mat4 court;")
      .replace("#include <shadowmap_pars_fragment>", fallen)
      .replace("gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );", `
        vec3 foot = (court * vec4(vSpot, 1.0)).xyz;
        // A little larger than on him: the edges of the holes are soft.
        float open = smoothstep(gap.x * 0.75, gap.y * 0.9, dot(texture2D(ground, (vec2(foot.x, -foot.z) + corner.xy) / corner.z).rgb, vec3(0.34)));
        gl_FragColor = vec4(0.075, 0.046, 0.04, (1.0 - getShadowMask()) * (0.1 + 0.56 * open) * (1.0 - smoothstep(2.6, 3.4, length(vSpot.xz))));`);
  };
  const mesh = new T.Mesh(geometry, m);
  mesh.position.y = lift;
  mesh.receiveShadow = true;
  mesh.renderOrder = -1;
  return mesh;
}

// ---- The player

export function warmPiece(pieces, one, draw) {
  // The same body may already be visible while a new render target warms up.
  const visible = pieces.map(mesh => mesh.visible);
  try {
    for (const mesh of pieces) mesh.visible = !one || mesh === one;
    draw();
  } finally {
    pieces.forEach((mesh, i) => { mesh.visible = visible[i]; });
  }
}

// `site`, `env` and `daylight`: the scenery, what it reflects and where its sun goes, as in lib/court.js. He has a scene of
// his own, drawn over the other one with the same depth: his shadows cost nothing to the scenery. `lite`: smaller shadows,
// for a device short of memory. `next(run)`: runs something with a coming picture, when nothing else needs the device.
// `spare()`: how many ms of work each of these pictures can bear.
export function createThrower({ engine, site, env, daylight, lite = false, next, spare }) {
  const stage = new T.Scene(),
    suns = new T.Group(),
    him = new T.Group(),
    light = { ...daylight, through: { value: 0.3 } },
    sharp = Math.min(8, engine.capabilities.getMaxAnisotropy()),
    // The pieces drawn. `whose`: the only one who wears it, or undefined.
    parts = {},
    images = {},
    used = [],
    // The neighbours of each point of his meshes, by piece: the packs of the others are written with them.
    meshes = new Map(),
    // Those who can take their turn in the ring, by name: "" is the man of the packs above. The others have his bones, his
    // gestures and the folds of his clothes: their pack says how far each of their points is from his, then holds what only
    // they have. One set of pieces is drawn, and `change` gives it the shape, the pictures and the colours of one of them.
    people = new Map();
  site.lights(suns);
  // Around him, not around the ground.
  const middle = new T.Vector3(0, 0.8, 0),
    lamps = suns.children.filter((l) => l.isDirectionalLight).slice(0, site.night ? 3 : 1),
    full = suns.children.map((l) => ({ l, color: l.color.clone(), under: l.groundColor?.clone() }));
  for (const l of lamps) {
    l.position.add(middle);
    l.target.position.copy(middle);
    suns.add(l.target);
    l.castShadow = true;
    const fine = lite ? 1024 : 2048,
      depths = new T.DepthTexture(fine, fine);
    // Read as `fallen` does. What three.js writes in colour besides is of no use.
    depths.compareFunction = T.LessEqualCompare;
    depths.minFilter = depths.magFilter = T.LinearFilter;
    l.shadow.map = new T.WebGLRenderTarget(fine, fine, { depthTexture: depths });
    l.shadow.mapSize.setScalar(fine);
    Object.assign(l.shadow.camera, { left: -1.25, right: 1.25, bottom: -1.25, top: 1.25, near: 1, far: 22 });
    l.shadow.camera.updateProjectionMatrix();
    l.shadow.bias = -0.0005;
    l.shadow.normalBias = 0.009;
    l.shadow.radius = 1.6;
  }
  light.lampDepths = { value: lamps.map((l) => l.shadow.map.depthTexture) };
  // On the ground, then on the throwing ring, which stands a little higher.
  const shade = [catcher(around(lamps), 0.004, light), catcher(new T.RingGeometry(inner, outer, 64).rotateX(-PI / 2), 0.0137, light)],
    // The boule in his hand is one of the game, drawn with the others. Here it only throws its shadow.
    ball = new T.Mesh(new T.SphereGeometry(0.037, 20, 14), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  ball.castShadow = true;
  him.position.y = sole;
  stage.add(suns, him, ball, ...shade);

  let body = null,
    gone = false,
    team = 0,
    // The one in the ring.
    worn = null,
    // The colours of someone else than them on their body, and what is printed on the back of the polo: see `dress`.
    dyed = null,
    printed = "",
    // What is left to do before they can show up without holding up a picture: see `prepare`.
    todo = [],
    waiting = false,
    rest = 0;
  // Between two pieces of work: never too much of it in a row.
  const breathe = async () => {
    if (performance.now() < rest) return;
    await new Promise(next);
    if (gone) throw new Error("gone");
    rest = performance.now() + spare();
  };

  async function pictureOf(name, coloured) {
    const options = { imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" },
      blob = await (await fetch(files(name + ".webp"))).blob();
    let t;
    try {
      // Decoded aside. The transparent part of a polo tells its colour: it must come out as it was written.
      t = new T.Texture(await createImageBitmap(blob, options));
      t.flipY = false;
    } catch {
      t = await new T.TextureLoader().loadAsync(files(name + ".webp"));
    }
    t.colorSpace = coloured ? T.SRGBColorSpace : T.NoColorSpace;
    t.anisotropy = sharp;
    if (["maille", "serge", "coiffes/poils"].includes(name) || name.endsWith("/fibres")) t.wrapS = t.wrapT = T.RepeatWrapping;
    t.needsUpdate = true;
    return t;
  }
  // The polos with a name on the back, by club and name: null while they are made.
  const prints = new Map();
  async function print(club, text) {
    const key = `${club} ${text}`;
    if (!text || prints.has(key)) return;
    prints.set(key, null);
    const blob = await (await fetch(files(`polo_couleur_${club}.webp`))).blob(),
      polo = await createImageBitmap(blob, { premultiplyAlpha: "none", colorSpaceConversion: "none" }),
      canvas = document.createElement("canvas"),
      size = (canvas.width = canvas.height = polo.width);
    await document.fonts.load(`78px ${lettering}`, text.toUpperCase()).catch(() => {});
    const c = canvas.getContext("2d", { willReadFrequently: true });
    c.drawImage(polo, 0, 0);
    polo.close();
    letter(c, size / 1024, text);
    const t = new T.Texture(await createImageBitmap(canvas, { imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" }));
    t.flipY = false;
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = sharp;
    t.needsUpdate = true;
    await send([t]);
    prints.set(key, t);
  }
  // To the memory of the graphics chip, one with each picture.
  async function send(textures) {
    for (const t of textures) {
      await new Promise(next);
      if (gone) throw new Error("gone");
      engine.initTexture(t);
      t.image.close?.();
      used.push(t);
    }
  }
  const against = { value: 2.2 },
    plain = (options) => new T.MeshStandardMaterial({ envMap: env, envMapIntensity: 0.7, roughness: 1, ...options }),
    // Laid on the skin, and melting into it.
    thin = (map, color) =>
      lit(plain({ envMapIntensity: 0.1, map, color, roughness: 0.9, side: T.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), "hair", light),
    cloth = ({ map, normalMap, weave, dye, roughness, fluff, step, force = 0.55, printed = 1 }) =>
      lit(plain({ map, normalMap, roughness, side: T.DoubleSide }), "dyed", light, {
        fluff: { value: fluff }, dye: { value: new T.Color(dye) }, weave: { value: weave }, weaveStep: { value: step }, weaveForce: { value: force }, printed: { value: printed }, mirrorPrint: { value: 0 }, panel: { value: 0 }, badges:{value:0}, floque:{value:0}, sponsorMap:{value:null},
      });
  // Hair cut out by how much of a point it covers. The canvas stays full: otherwise the page would show through his beard.
  const whole = { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.ZeroFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor };
  // What only one person wears is made of one of these: a cap of hair, full except on its border, locks that shine along the
  // hair, cloth, something hard, glass.
  const matters = {
    fourrure: (map, _, { penche, frise, plein = 0 }) => lit(plain({ map, envMapIntensity: 0.2, roughness: 0.75, alphaToCoverage: true, ...whole }), "fur", light, { penche: { value: penche }, frise: { value: frise }, plein: { value: plein } }),
    coiffure: (map) => lit(plain({ map, envMapIntensity: 0.22, roughness: 0.6, side: T.DoubleSide, alphaTest: 0.5, alphaToCoverage: true, ...whole }), "lock", light),
    // Thick locks, made whole: nothing to see through, and no ends to draw over (art/lanceur/mint.py).
    sculptee: (map) => lit(plain({ map, envMapIntensity: 0.22, roughness: 0.6, side: T.DoubleSide, alphaTest: 0.5, alphaToCoverage: true, ...whole }), "lock", light, { fils: { value: 520 } }),
    // The ends of the hair, drawn over it: they melt into the skin.
    pointes: (map) => lit(plain({ map, envMapIntensity: 0.22, roughness: 0.6, side: T.DoubleSide, transparent: true, depthWrite: false }), "lock", light),
    cire: () => lit(plain({ envMapIntensity: 0.22, roughness: 0.6 }), "lock", light),
    calotte: (map, normalMap, { couleur }) => lit(plain({ map, normalMap, envMapIntensity: 0.22, color: couleur, roughness: 0.6, transparent: true, depthWrite: true, alphaTest: 0.04 }), "cap", light),
    meches: (map, _, { couleur }) => lit(plain({ map, envMapIntensity: 0.22, color: couleur, roughness: 0.6, side: T.DoubleSide, alphaTest: 0.42 }), "lock", light),
    tissu: (map, normalMap, { couleur, rugueux = 0.9, duvet = 0.3, pas = 60, force = 0.5 }) => cloth({ map, normalMap, weave: images.serge, dye: couleur, roughness: rugueux, fluff: duvet, step: pas, force }),
    dur: (_, __, { couleur, rugueux = 0.25 }) => lit(plain({ color: couleur, roughness: rugueux }), "eye", light),
    metal: (_, __, { couleur, rugueux = 0.28 }) => lit(plain({ color: couleur, roughness: rugueux, metalness: 0.3 }), "eye", light),
    verre: (_, __, { couleur, force = 0.2 }) => lit(plain({ color: couleur, roughness: 0.06, envMapIntensity: 1.2, side: T.DoubleSide, transparent: true, opacity: force, depthWrite: false }), "eye", light),
  };
  // What the skin takes from the hair on it, and how it is tanned: see `adorn`.
  const under = { hairTone: { value: new T.Color() }, beardTone: { value: new T.Color() }, warmth: { value: new T.Color(1, 1, 1) }, roots: { value: null }, ...markSettings(T) },
    irises = { irisLeft: { value: new T.Vector4() }, irisRight: { value: new T.Vector4() } },
    wardrobe = {
    peau: () => lit(plain({ map: images.peau_couleur, normalMap: images.peau_relief, aoMap: images.peau_matiere, roughnessMap: images.peau_matiere }), "skin", light, { against, ...under }),
    // The eyes read their picture in a corner of the skin. A clear shell holds the shade of the eyelids.
    yeux: () => lit(plain({ envMapIntensity: 0.8, map: images.peau_couleur, roughness: 0.09 }), "iris", light, irises),
    // The teeth and the tongue too.
    dents: () => lit(plain({ envMapIntensity: 0.22, map: images.peau_couleur, roughness: 0.3 }), "eye", light),
    ombre_yeux() {
      const m = new T.MeshBasicMaterial({ color: "#1b0b07", transparent: true, depthWrite: false });
      m.onBeforeCompile = (shader) => {
        shader.vertexShader = shader.vertexShader
          .replace("#include <common>", "#include <common>\nattribute float noir;\nvarying float vDark;")
          .replace("#include <begin_vertex>", "#include <begin_vertex>\nvDark = noir;");
        shader.fragmentShader = shader.fragmentShader
          .replace("#include <common>", "#include <common>\nvarying float vDark;")
          .replace("#include <opaque_fragment>", "diffuseColor.a *= vDark * 0.92;\n#include <opaque_fragment>");
      };
      return m;
    },
    cils: () => thin(images.cils, "#1c130e"),
    sourcils: () => thin(images.sourcils, tints.sourcils),
    chaussures: () => lit(plain({ map: images.chaussures_couleur, normalMap: images.chaussures_relief, aoMap: images.chaussures_matiere, roughnessMap: images.chaussures_matiere, side: T.DoubleSide }), "cloth", light, { fluff: { value: 0 } }),
    // Their stripes take the colour of the team.
    chaussettes: () => cloth({ map: images.chaussettes_couleur, normalMap: images.chaussettes_relief, weave: images.chaussettes_relief, dye: teams[0].colour, roughness: 0.92, fluff: 0.35, step: 1, force: 0 }),
    polo: () => cloth({ map: images.polo_couleur_cigales, normalMap: images.polo_relief, weave: images.maille, dye: teams[0].colour, roughness: 0.86, fluff: 0.5, step: 113 }),
    bermuda: () => cloth({ map: images.bermuda_couleur, normalMap: images.bermuda_relief, weave: images.serge, dye: tints.bermuda, roughness: 0.9, fluff: 0.3, step: 77, printed: 0 }),
  };
  // What each piece takes from the one who wears it, besides its shape.
  const fit = {
    peau: (m, { images }) => Object.assign(m, { map: images.peau_couleur, normalMap: images.peau_relief, aoMap: images.peau_matiere, roughnessMap: images.peau_matiere }),
    yeux: (m, { images }) => (m.map = images.peau_couleur),
    dents: (m, { images }) => (m.map = images.peau_couleur),
    bermuda(m, { name, images, colours }) {
      const { dye, printed } = m.userData.own;
      m.map = images.bermuda_couleur;
      dye.value.set(colours.bermuda);
      // The picture of a plain one only holds its seams.
      printed.value = name && Object.hasOwn(images, "bermuda_couleur") ? 1 : 0;
    },
  };
  for (const name of ["sourcils", "chaussures"]) fit[name] = (m, { colours }) => m.color.set(colours[name]);
  // What draws a shadow, with the settings three.js would give it: made here, it can be compiled ahead like the rest.
  function shadowOf(mesh) {
    const { side, map = null, alphaTest } = mesh.material;
    return (mesh.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, colorWrite: false, side: side === T.DoubleSide ? side : T.BackSide, map, alphaTest }));
  }
  shadowOf(ball);
  // `whose`: the only one who wears it. `layer`: see `layers`.
  function wear(name, { geometry, looks, folds, faces }, m = wardrobe[name](), whose, layer = layers[name]) {
    const painted = m.onBeforeCompile,
      key = m.customProgramCacheKey,
      cut = name.startsWith("habit.");
    if (layer) (m.userData.own ??= {}).tucked = { value: 0 };
    if (folds || layer) {
      m.onBeforeCompile = (shader, r) => {
        painted(shader, r);
        folds?.plug(shader, true);
        if (layer) layered(shader, layer, true, m.userData.own.tucked);
        if (cut) rounded(shader);
      };
      m.customProgramCacheKey = () => `${key.call(m)} ${folds?.count} ${layer} ${cut}`;
    }
    const mesh = new T.SkinnedMesh(geometry, m);
    mesh.bindMode = T.DetachedBindMode;
    mesh.bind(body.skeleton, new T.Matrix4());
    // The layers of fur would cost more than their shadow is worth: the head already throws one.
    mesh.castShadow = !["ombre_yeux", "cils"].includes(name) && (name === "sourcils" || !geometry.isInstancedBufferGeometry) && !(whose && m.transparent && !m.alphaTest);
    if (mesh.castShadow) {
      const dark = shadowOf(mesh);
      if (folds) {
        dark.onBeforeCompile = (shader) => {
          folds.plug(shader, false);
          if (layer) layered(shader, layer, false);
          if (cut) rounded(shader);
        };
        dark.customProgramCacheKey = () => `shadow ${folds.count} ${layer} ${cut}`;
      }
    }
    mesh.receiveShadow = name !== "ombre_yeux";
    mesh.renderOrder = { ombre_yeux: 1, sourcils: 2, cils: 3 }[name] ?? (whose && m.transparent ? 4 : 0);
    mesh.frustumCulled = false;
    mesh.visible = !whose;
    // Whatever he does.
    mesh.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 1.6);
    parts[name] = { mesh, looks, folds, faces, whose };
    him.add(mesh);
  }
  const wears = (who, name) => (parts[name].whose ?? who.name) === who.name && !who.without.includes(name),
    piecesOf = (who) => Object.keys(parts).filter((name) => wears(who, name)).map((name) => parts[name].mesh);
  async function load() {
    const opened = Object.fromEntries(await Promise.all(Object.keys(packs).map(async (n) => [n, tablesOf(await openPack(files(n + ".bin")), breathe, meshes)])));
    folded = opened.polo;
    body = await bodyOf(opened.corps, opened.gestes);
    await Promise.all([...colours, ...reliefs].map(async (n, i) => (images[n] = await pictureOf(n, i < colours.length))));
    under.roots.value = images.poils = await pictureOf("coiffes/poils", false);
    for (const [pack, names] of Object.entries(packs))
      for (const name of names) {
        const piece = await pieceOf(opened[pack], name, breathe);
        if (name === "polo") fitHem(piece.geometry.attributes.position.array);
        if (name === "peau") piece.geometry.setAttribute("sous", new T.BufferAttribute(new Uint8Array(piece.geometry.attributes.position.count * 2), 2, true));
        // Drawn once for everybody, `brush` times when bushy.
        if (name === "sourcils") {
          const { index, attributes, morphAttributes } = piece.geometry;
          piece.geometry = Object.assign(new T.InstancedBufferGeometry(), { index, attributes, morphAttributes, morphTargetsRelative: true, instanceCount: 1 });
        }
        wear(name, piece);
        await breathe();
      }
    await send([...Object.values(images), ...Object.values(parts).flatMap(({ folds }) => folds?.picture ?? [])]);
    const shapes = Object.fromEntries(Object.entries(parts).map(([name, { mesh: { geometry: { attributes } } }]) => [name, { position: attributes.position, normal: attributes.normal }]));
    await fetchHead("");
    people.set("", { name: "", ready: false, size: 1, tall: 1, wide: {}, rest: body.usual, without: [], images, colours: tints, shapes });
    thrower.renew();
  }
  // Each style of throw has its own file, asked for the first time someone uses it. True once there is nothing to wait for.
  // Nobody is prepared again once it is there: it kept everyone out of the ring, for good on a slow device.
  const asked = new Map();
  function learn(profile) {
    const clip = profile?.clip;
    if (!clip || body.knows(clip)) return true;
    if (!asked.has(clip)) {
      asked.set(clip, false);
      openPack(files(`tirs/${clip}.bin`)).then((pack) => body.learn(tablesOf(pack, breathe))).catch(() => asked.set(clip, true));
    }
    return asked.get(clip);
  }
  // Someone else.
  async function bring(name) {
    const pack = tablesOf(await openPack(files(name + ".bin")), breathe, new Map(meshes)),
      { taille: size, haut: tall, gros: wide = {}, sans: without = [], couleurs, images: pictures, pieces } = pack.head,
      man = people.get(""),
      // What is not theirs is his.
      who = { name, ready: false, size, tall, wide, rest: await pack.real("repos"), without, images: Object.create(images), colours: { ...tints, ...couleurs }, shapes: {} };
    await Promise.all(Object.entries(pictures).map(async ([n, coloured]) => (who.images[n] = await pictureOf(`${name}_${n}`, coloured))));
    for (const key of pack.names.filter((key) => key.endsWith(".ecart"))) {
      const piece = key.slice(0, -6),
        points = await pack.real(key),
        { array } = man.shapes[piece].position;
      for (let i = 0; i < points.length; i++) points[i] += array[i];
      who.shapes[piece] = { position: new T.BufferAttribute(points, 3), normal: await normalsOf(pack, piece) };
      await breathe();
    }
    // Before anything is measured on their head: the hair, the beard and the hats follow it.
    const own = [];
    for (const [n, made] of Object.entries(pieces)) if (!["coupe", "barbe"].includes(n)) own.push([n, made, await pieceOf(pack, n, breathe)]);
    fitHead(name, who.rest, body.names, [
      ...Object.entries(who.shapes).map(([piece, { position }]) => ({ piece: parts[piece].mesh.geometry, points: position.array })),
      ...own.map(([, , piece]) => ({ piece: piece.geometry, points: piece.geometry.attributes.position.array })),
    ].map(({ piece, points }) => ({ points, bones: piece.attributes.skinIndex.array, weights: piece.attributes.skinWeight.array })));
    await send(Object.values(who.images));
    // The hair comes from the library: see lib/coiffe.js.
    for (const [n, made, piece] of own) {
      wear(`${name}.${n}`, piece, matters[made.matiere](who.images[made.image], who.images[made.relief], made), name, made.matiere === "meches" ? nape : undefined);
      await breathe();
    }
    await fetchHead(name);
    people.set(name, who);
    todo.push(...steps(who));
  }
  // ---- What is worn on the head

  // The files of lib/coiffe.js, by name: { pieces, under } once there, null if one never comes.
  const finery = new Map(),
    // Each piece on each head, by person: { position, normal } by name of part.
    heads = new Map(),
    // The pictures of the hats, shared by the caps worn in several ways, and what is painted on them, by model, colour and side.
    hatPictures = new Map(),
    paintedHats = new Map();
  function hatPicture(n) {
    if (!hatPictures.has(n)) hatPictures.set(n, n.endsWith("_relief") ? pictureOf("coiffes/" + n, false) : (async () => shadeHat(await createImageBitmap(await (await fetch(files(`coiffes/${n}.webp`))).blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" })))());
    return hatPictures.get(n);
  }
  async function fetchFinery(file) {
    if (finery.has(file)) return;
    finery.set(file, undefined);
    try {
      const pack = tablesOf(await openPack(files(`coiffes/${file}.bin`)), breathe, new Map()),
        pictures = {},
        pieces = [],
        { patron } = pack.head;
      let shade = null;
      if (patron) {
        await document.fonts.load('100px "Lilita One"').catch(() => {});
        for (const n of pack.head.prend ?? Object.keys(pack.head.images)) {
          if (n.endsWith("_relief")) pictures[n] = await hatPicture(n);
          else {
            shade = await hatPicture(n);
            pictures[n] = new T.CanvasTexture(shade);
            pictures[n].colorSpace = T.SRGBColorSpace;
          }
        }
      } else for (const [n, coloured] of Object.entries(pack.head.images)) if (n !== "poils") pictures[n] = await pictureOf("coiffes/" + n, coloured);
      await send(Object.values(pictures));
      for (const [n, how] of Object.entries(pack.head.pieces)) {
        const piece = await pieceOf(pack, n, breathe),
          part = `coiffe.${file}.${n}`;
        if (how.matiere === "fourrure") piece.geometry = furOf(piece.geometry, how.couches);
        wear(part, piece, matters[how.matiere](how.image === "poils" ? images.poils : pictures[how.image], pictures[how.relief], how), "coiffe", ["coiffure", "sculptee"].includes(how.matiere) ? nape : undefined);
        parts[part].layers = how.couches;
        parts[part].first = { position: piece.geometry.attributes.position, normal: piece.geometry.attributes.normal, poil: piece.geometry.attributes.poil };
        parts[part].thick = ["coiffure", "sculptee"].includes(how.matiere);
        parts[part].planted = how.matiere === "coiffure";
        parts[part].dark = how.sombre;
        parts[part].fixed = !!how.fixe;
        pieces.push(part);
        if (how.matiere === "coiffure") {
          const ends = part + ".fin";
          wear(ends, piece, matters.pointes(pictures[how.image]), "coiffe", nape);
          parts[ends].mesh.renderOrder = 1;
          Object.assign(parts[ends], { thick: true, first: parts[part].first, planted: parts[part].planted });
          pieces.push(ends);
        }
        await breathe();
      }
      const roots = pack.has("sous.qui") ? { who: await pack.whole("sous.qui"), much: await pack.whole("sous.fort") } : null;
      finery.set(file, { pieces, roots, patron, shade });
      todo.push(...first(pieces.map((n) => parts[n].mesh)));
    } catch (e) {
      if (gone) throw e;
      finery.set(file, null);
    }
  }
  // ---- The clothes with a cut of their own: lib/garde-robe.mjs

  // By name of cut: undefined while it comes, null if it never does. Then what is painted, by model, team and side.
  const cuts = new Map(),
    painted = new Map();
  let folded = null;
  // What `look` wears that has a cut: the top, the bottom, the shoes and the socks. `usual`: the piece it takes the place of.
  const slots = { habit: { of: habitOf, usual: "polo" }, bas: { of: bottomOf, usual: "bermuda" }, pieds: { of: shoesOf, usual: "chaussures" }, chaussette: { of: socksOf, usual: "chaussettes" } },
    cutsOf = (look) => Object.entries(slots).flatMap(([slot, { of }]) => {
      const model = of(look);
      if (!model) return [];
      // Under trousers, only the bottom of long socks: the rest would come through.
      // A high shoe is a low one under wide trousers, whose hem it would cross.
      const low = slot === "chaussette" ? isLong(look.tenue.bas) && { haute: "basse" }[model.coupe] : slot === "pieds" && isLong(look.tenue.bas) && bottomOf(look).coupe !== "jogging" && { montante: "basket" }[model.coupe],
        coupe = low || model.coupe;
      return { model, slot, top: slot === "habit", name: (slot === "habit" ? "" : slot + "-") + coupe, part: `${slot}.${coupe}` };
    }),
    clothOf = ({ tissu = "maille" }) => tissus[tissu] ?? toiles[tissu] ?? matieres[tissu];
  const fetchCut = (look) => Promise.all(cutsOf(look).map(fetchOne));
  async function fetchOne({ model, slot, top, name, part }) {
    if (cuts.has(name)) return;
    cuts.set(name, undefined);
    try {
      const file = "habits/" + name,
        pack = tablesOf(await openPack(files(file + ".bin")), breathe, new Map()),
        [relief, shade, zones] = await Promise.all([pictureOf(file + "_relief", false), ...["_ombre", "_zones"].map(async (n) => createImageBitmap(await (await fetch(files(file + n + ".webp"))).blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" }))]),
        piece = await pieceOf(pack, "habit", breathe),
        suit = { who: await pack.whole("suit.qui"), much: await pack.whole("suit.part") };
      // Both shoes read the same half sheet.
      if (slot === "pieds") {
        relief.wrapT = T.RepeatWrapping;
        relief.repeat.y = 2;
      }
      await document.fonts.load('100px "Lilita One"').catch(() => {});
      if (top) {
        hung(piece.geometry, body.names);
        piece.folds = await foldsOf(await foldsFor(folded, suit, piece.geometry, breathe), "polo", piece.geometry, suit.who.length / 6, breathe);
      }
      await send([relief, ...(top ? [piece.folds.picture] : [])]);
      const cloth_ = clothOf(model);
      wear(part, piece, cloth({ ...cloth_, map: null, normalMap: relief, weave: images[cloth_.weave], dye: "#fff" }), "habit", slot === "bas" ? layers.bermuda : undefined);
      Object.assign(parts[part], { cloth: top && "polo", first: { position: piece.geometry.attributes.position, normal: piece.geometry.attributes.normal, skinIndex: piece.geometry.attributes.skinIndex, skinWeight: piece.geometry.attributes.skinWeight }, suit });
      // The skin that a tank top uncovers: the one of the body stops under the sleeves (`epaules`, art/lanceur/habiller.py). Same material.
      let bare = null;
      if (pack.has("epaules.points")) {
        const { geometry } = (bare = await pieceOf(pack, "epaules", breathe)), n = geometry.attributes.position.count;
        geometry.setAttribute("sous", new T.BufferAttribute(new Uint8Array(n * 2), 2, true));
        wear("epaules", bare, parts.peau.mesh.material, "habit");
        const { position, normal, skinIndex, skinWeight } = geometry.attributes;
        Object.assign(parts.epaules, { first: { position, normal, skinIndex, skinWeight }, suit: { who: await pack.whole("epaules.qui"), much: await pack.whole("epaules.part") } });
        todo.push(...first([parts.epaules.mesh]));
      }
      cuts.set(name, { part, bare: bare && "epaules", patron: pack.head.patron, shade, masks: masksOf(zones), shapes: new Map() });
      zones.close();
      todo.push(...first([parts[part].mesh]));
    } catch (e) {
      if (gone) throw e;
      cuts.set(name, null);
    }
  }
  // Puts it on, or takes it off. `side`: 1 for someone drawn the other way round.
  const clothed = {};
  const badged = (look) => !!look.tenue.ecusson;
  const sponsored = (look) => !!look.tenue.dossard && look.tenue.dossard !== "aucun";
  // What must read the right way round once his stance is mirrored: each one paints itself for a side, and again when `pose`
  // turns him to the other hand.
  const readable = { clothes: [], hat: [] };
  let mirrored = false;
  const legible = (kind, paint) => {
    readable[kind].push(paint);
    paint(mirrored ? 1 : 0);
  };
  function turnTo(left) {
    if (left === mirrored) return;
    mirrored = left;
    for (const paint of [...readable.clothes, ...readable.hat]) paint(left ? 1 : 0);
  }
  function clothe(who, look, which, text = "", tint = null) {
    readable.clothes.length = 0;
    const on = cutsOf(look).flatMap((one) => (cuts.get(one.name) ? { ...one, cut: cuts.get(one.name) } : []));
    for (const { part } of [...cuts.values()].filter(Boolean)) parts[part].mesh.visible = on.some(({ cut }) => cut.part === part);
    if (parts.epaules) parts.epaules.mesh.visible = on.some(({ cut }) => cut.bare);
    for (const [slot, { usual }] of Object.entries(slots)) parts[usual].mesh.visible = !on.some((one) => one.slot === slot) && (slot === "habit" || wears(who, usual));
    for (const { model, slot, top, cut } of on) {
      const { mesh, first: from, suit } = parts[cut.part],
        worn = top ? wayOf(look) : null,
        way = worn && { ...worn, low: !bottomOf(look) },
        key = `${who.name} ${look.key} ${look.build ?? 0} ${look.belly ?? 0} ${look.shoulders ?? 0} ${way?.name ?? ""} ${!!way?.tucked && way.low}`,
        own = mesh.material.userData.own;
      if (clothed[slot] !== `${cut.part} ${key}`) {
        clothed[slot] = `${cut.part} ${key}`;
        if (!cut.shapes.has(key)) {
          if (cut.shapes.size > 12) cut.shapes.delete(cut.shapes.keys().next().value);
          const how = { who, man: people.get("") ?? who, look, names: body.names };
          cut.shapes.set(key, {
            cloth: fittedHabit({ ...how, from, suit, mesh, way, patron: cut.patron, even: cut.bare ? 40 : 0, piece: { habit: "habit", bas: "bermuda" }[slot] ?? slots[slot].usual }),
            ...(cut.bare && { skin: fittedHabit({ ...how, from: parts[cut.bare].first, suit: parts[cut.bare].suit, mesh: parts[cut.bare].mesh, piece: "peau" }) }),
          });
        }
        const { cloth: shape, skin: under } = cut.shapes.get(key);
        for (const [name, a] of Object.entries(shape)) mesh.geometry.setAttribute(name, a);
        if (under) for (const [name, a] of Object.entries(under)) parts[cut.bare].mesh.geometry.setAttribute(name, a);
        shaded = 0;
      }
      // A computer has colours of its own, not those of the menu.
      const picked = (group) => groups[group].options[look.tenue[group]]?.color ?? { bascol: tint?.bermuda ?? tints.bermuda, piedscol: tint?.shoes ?? "#ece4d4" }[group] ?? "#f1ede2",
        chosen = picked({ pieds: "piedscol", chaussette: "chausscol" }[slot] ?? "bascol"),
        // The colour of the sock that shows in the shoe.
        sock = { choix: picked("chausscol") }[socksOf(look)?.fond] ?? socksOf(look)?.fond,
        paint = (side) => {
          const how = { model, cut, choix: chosen, mirror: !!side },
            skin = top ? `${look.tenue.haut} ${which} ${side} ${sponsored(look)} ${badged(look)} ${written(look, text) ? "floc" : text}` : `${cut.part} ${look.tenue[{ bas: "bas", pieds: "pieds", chaussette: "chaussettes" }[slot]]} ${side} ${chosen} ${slot === "pieds" ? sock : ""}`;
          if (!painted.has(skin)) {
            if (painted.size > 19) {
              const [old, t] = painted.entries().next().value;
              t.dispose();
              painted.delete(old);
            }
            const size = slot === "chaussette" ? 768 : lite ? 1024 : 1536,
              t = new T.CanvasTexture(slot === "pieds" ? paintShoes({ ...how, size, sock }) : slot === "chaussette" ? paintSocks({ ...how, size }) : top ? paintHabit({ model, cut, size, team: teams[which].colour, club: clubs[which], mirror: !!side, name: text, sponsored: sponsored(look), back: !!written(look, text), badge: badged(look) }) : paintBottom({ ...how, size }));
            t.colorSpace = T.SRGBColorSpace;
            t.anisotropy = sharp;
            painted.set(skin, t);
          }
          mesh.material.map = painted.get(skin);
          own.mirrorPrint.value = 3 + side;
        };
      legible("clothes", paint);
      own.dye.value.set(model.doublure ?? (model.fond === "choix" ? chosen : model.fond)).multiplyScalar(0.8);
      const cloth_ = clothOf(model);
      mesh.material.roughness = cloth_.roughness;
      own.fluff.value = cloth_.fluff;
      own.weave.value = images[cloth_.weave];
      own.weaveStep.value = cloth_.step;
      own.weaveForce.value = cloth_.force;
    }
    const tucked = on.some(({ top }) => top) && wayOf(look)?.tucked ? 1 : 0;
    for (const { mesh } of [parts.bermuda, ...on.filter(({ slot }) => slot === "bas").map(({ cut }) => parts[cut.part])]) mesh.material.userData.own.tucked.value = tucked;
    return on.find((one) => one.top)?.cut.part ?? "polo";
  }
  // What someone changed on their own face: one file for everybody, fetched for the first of them (lib/traits.js).
  let traits = null,
    traitsAsked = null;
  const fetchTraits = () => (traitsAsked ??= openPack(files("traits.bin")).then((pack) => readTraits(tablesOf(pack, breathe))).catch((e) => {
    if (gone) throw e;
    return noTraits;
  }).then((all) => (traits = all)));
  // The picture of the marks: fetched for the first of them too.
  let marksAsked = null,
    marksHere = false;
  const fetchMarks = () => (marksAsked ??= pictureOf("marques", false).then((t) => void (under.marks.value = t), (e) => {
    if (gone) throw e;
  }).then(() => (marksHere = true)));
  // The skin of `who` with these features, kept while the same ones are asked for.
  function skinOf(who, look) {
    const plain = (who.shapes.peau ?? people.get("").shapes.peau).position.array;
    if (!look?.traits || !traits) return plain;
    if (who.traced?.look !== look) {
      const own = plain.slice();
      traits.move(own, "peau", look.traits);
      who.traced = { look, own };
    }
    return who.traced.own;
  }
  const styleOf = (name, look) => {
      const own = usual[name];
      if (!look?.coiffe) return own;
      return look.coiffe;
    },
    fetchHead = async (name, look) => {
      if (look?.traits && !traits) await fetchTraits();
      if (look?.marks && !marksHere) await fetchMarks();
      for (const file of filesOf(styleOf(name, look))) await fetchFinery(file);
    },
    dressed = (name, look) => (!look?.traits || !!traits) && (!look?.marks || marksHere) && filesOf(styleOf(name, look)).every((file) => finery.get(file) !== undefined) && cutsOf(look).every(({ name: cut }) => cuts.get(cut) !== undefined);
  // The pieces of `file` on the head of `who`, with the face that `look` gives them.
  function fitted(who, look, file, hat = null) {
    const key = `${who.name} ${look?.name ?? look?.key ?? ""} ${file} ${hat?.name ?? ""}`;
    if (heads.has(key)) return heads.get(key);
    if (heads.size > 60) heads.delete(heads.keys().next().value);
    const man = people.get("") ?? who,
      skin = man.shapes.peau,
      hers = who.shapes.peau ?? skin,
      traced = skinOf(who, look),
      eye = { x: 0, y: who.rest[3 * body.index("eye_l") + 1], z: who.rest[3 * body.index("eye_l") + 2] },
      slot = file.split("-")[0],
      out = {};
    man.follow ??= followOf(skin.position.array);
    const hatted = slot === "chapeau" && hatOf(skin.position.array, traced, body.usual[3 * body.index("eye_l") + 1]);
    const wide = slot === "lunettes" ? 0.03 : 0.007;
    for (const part of finery.get(file).pieces) {
      const { first: from, layers: fur } = parts[part],
        p = from.position.array,
        // Kept with the piece: the pointed ends of the hair share its points.
        ways = slot === "chapeau" ? null : (from.ways ??= man.follow(p, wide)),
        q = ways ? followed(p, ways, skin.position.array, traced) : new Float32Array(p.length),
        close = ways?.near,
        normal = fur ? new Int8Array(from.normal.array.length) : null;
      if (!ways) for (let i = 0; i < p.length; i += 3) hatted(p, q, i);
      else if (fur) close.forEach((near, n) => {
        for (let k = 0; k < 3; k++) normal[4 * n + k] = hers.normal.array[(near / 3) * 4 + k];
      });
      if (look?.width || look?.jaw || look?.detail) shapeOf(q, q, "coiffe", look, eye);
      out[part] = { position: new T.BufferAttribute(q, 3), normal: normal ? new T.BufferAttribute(normal, 4, true) : from.normal };
      if (fur) out[part].poil = from.poil;
      if (!hat || slot !== "coupe") continue;
      const middle = [0, eye.y + 0.03, eye.z - 0.085],
        room = (hat.room ??= roofOf(hat.pieces(), middle, brimmed(hat.name.slice(8)))),
        poil = fur && from.poil.clone();
      for (let i = 0; i < q.length; i += 3) {
        const r = Math.hypot(q[i] - middle[0], q[i + 1] - middle[1], q[i + 2] - middle[2]),
          left = room(q[i], q[i + 1], q[i + 2]);
        if (!left || left.least === Infinity) continue;
        // Under the hat, but never under the skin where it shows.
        const s = traced,
          n = close[i / 3],
          free = Math.max(left.least - (left.deep ? 0.006 : 0.0025), left.deep ? 0 : Math.hypot(s[n] - middle[0], s[n + 1] - middle[1], s[n + 2] - middle[2]) + 0.001) - r;
        if (fur) poil.setX(i / 3, Math.min(poil.getX(i / 3), Math.max(0, free) * 20));
        else if (free < 0) for (let k = 0; k < 3; k++) q[i + k] += ((q[i + k] - middle[k]) / r) * free;
      }
      if (fur) out[part].poil = poil;
    }
    heads.set(key, out);
    return out;
  }
  // The hat someone has on: one of the library, or the one of the body they have.
  function hatOn(who, look, style, worn) {
    const file = worn.find((n) => n.startsWith("chapeau"));
    if (file) {
      const shapes = fitted(who, look, file);
      return { name: file, pieces: () => Object.entries(shapes).map(([n, { position }]) => ({ p: position.array, index: parts[n].faces[0].array })) };
    }
    const own = style.chapeau === undefined && (parts[who.name + ".chapeau"] ?? parts[who.name + ".bandeau"]);
    return own ? { name: "own", pieces: () => [{ p: own.mesh.geometry.attributes.position.array, index: own.faces[0].array }] } : null;
  }
  // Black hair is never quite black in the sun.
  const shadeOf = (colour) => {
      const c = new T.Color(colour);
      // In the shade, under a blue sky, a yellow turns green: blond hair keeps a little more red.
      const green = c.b < 0.5 * c.r ? Math.min(c.g, 0.55 * c.r) : c.g;
      return c.setRGB(Math.max(c.r, 0.017), Math.max(green, 0.013), Math.max(c.b, 0.011));
    },
    paint = (m, colour) => {
      const to = m.userData.own?.dye?.value ?? m.color;
      m.userData.first ??= to.clone();
      if (colour) to.set(colour);
      else to.copy(m.userData.first);
    };
  function hatPainting(name, file, choix, mirror) {
    const model = hatModels[name],
      { patron, shade } = finery.get(file),
      key = `${name} ${model.fond === "choix" ? choix : ""} ${mirror}`;
    if (!paintedHats.has(key)) {
      if (paintedHats.size > 11) {
        const [old, t] = paintedHats.entries().next().value;
        t.dispose();
        paintedHats.delete(old);
      }
      const t = new T.CanvasTexture(paintHat({ model, patron, shade, choix, mirror }));
      t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = sharp;
      paintedHats.set(key, t);
    }
    return paintedHats.get(key);
  }
  // `piece`: the frame, its arms or the lenses, both together or one colour each.
  function glaze(m, piece, model, picked) {
    m.userData.usual ??= { color: m.color.clone(), opacity: m.opacity };
    m.color.copy(m.userData.usual.color);
    m.opacity = m.userData.usual.opacity;
    if (piece === "verres") {
      if (model.verres) m.color.set(model.verres);
      if (model.force) m.opacity = model.force;
      return;
    }
    const colour = (piece === "branches" && model.branches) || model.monture;
    if (colour !== "choix") m.color.set(colour);
    else if (picked) m.color.set(picked);
  }
  let adorned = null,
    hats = [];
  function adorn(who, look, tint) {
    const style = styleOf(who.name, look),
      hair = (look?.coiffe && style.cheveux) ?? tint?.hair ?? style.cheveux ?? "#74513a",
      beard = style.poils ?? hair,
      lip = style.moustachecol ?? beard,
      white = { coupe: greyed(style.blancs), barbe: greyed(style.poilsblancs) };
    if (adorned && adorned.who === who && adorned.look === look && adorned.tint === tint) return;
    adorned = { who, look, tint };
    readable.hat.length = 0;
    const roots = parts.peau.mesh.geometry.attributes.sous,
      worn = filesOf(style).filter((file) => finery.get(file)),
      bearded = worn.some((n) => n.startsWith("barbe-") && !isMoustache(n)),
      pale = new T.Color(0.6, 0.58, 0.55),
      // Clipped, the hair has no length of another colour.
      rooted = ["rase", "zero", "militaire"].includes(style.coupe) ? undefined : style.racines;
    roots.array.fill(0);
    for (const name in parts) if (parts[name].whose === "coiffe") parts[name].mesh.visible = false;
    const hat = hatOn(who, look, style, worn);
    // Those of the library are painted the right way round.
    hats = [who.name + ".chapeau"];
    for (const file of worn) {
      const shapes = fitted(who, look, file, hat),
        moustache = isMoustache(file),
        slot = moustache ? "barbe" : file.split("-")[0],
        { roots: under_, pieces } = finery.get(file);
      for (const part of pieces) {
        const { mesh } = parts[part];
        for (const key in shapes[part]) mesh.geometry.setAttribute(key, shapes[part][key]);
        mesh.visible = true;
        if (slot === "coupe" || slot === "barbe") mesh.material.color.copy(shadeOf(slot === "coupe" ? hair : moustache ? lip : beard));
        else if (slot === "chapeau") {
          if (!parts[part].fixed) legible("hat", (side) => (mesh.material.map = hatPainting(style.chapeau, file, style.chapeaucol ?? tint?.hat ?? tint?.band ?? "#efe6cf", !!side)));
        } else glaze(mesh.material, part.split(".").pop(), glasses[style.lunettes], style.lunettescol ?? tint?.glasses);
        // What grows between the locks is in their shadow.
        if (parts[part].dark) mesh.material.color.multiplyScalar(parts[part].dark);
        // The pictures of hair are half dark.
        if (parts[part].thick) mesh.material.color.multiplyScalar(2.1);
        const own = mesh.material.userData.own;
        if (own?.blancs) [own.blancs.value, own.clair.value] = [white[slot] ?? 0, (parts[part].thick ? 2.1 : 1) * (parts[part].dark ?? 1)];
        if (own?.meche) {
          const streaked = slot === "coupe";
          own.meche.value = streaked ? (streaks[style.meche] ?? 0) : 0;
          own.racine.value = streaked && rooted ? 1 : 0;
          if (own.meche.value) own.mecheTon.value.copy(shadeOf(style.mechecol));
          if (own.racine.value) own.racineTon.value.copy(shadeOf(rooted));
          if (own.meche.value || own.racine.value) {
            own.portee.value.fromArray(reachOf(shapes[part].position?.array ?? mesh.geometry.attributes.position.array));
            // Short and planted lock by lock: each one has its end.
            if (!own.portee.value.z && parts[part].planted) own.portee.value.z = 2;
          }
        }
      }
      // The skin takes one colour only under the beard and the moustache.
      if (under_ && !(moustache && lip !== beard && bearded)) under_.who.forEach((i, j) => (roots.array[2 * i + (slot === "barbe" ? 1 : 0)] = under_.much[j]));
    }
    roots.needsUpdate = true;
    under.hairTone.value.copy(shadeOf(rooted ?? hair)).lerp(pale, 0.7 * white.coupe);
    under.beardTone.value.copy(shadeOf(bearded ? beard : lip)).lerp(pale, 0.7 * white.barbe);
    mark(under, look?.marks);
    under.warmth.value.set(1, 1, 1);
    if (tint?.peau) {
      const [to, from] = [new T.Color(tint.peau), new T.Color(complexion[who.name])];
      under.warmth.value.setRGB(to.r / from.r, to.g / from.g, to.b / from.b);
    }
    // The eyebrows are a little darker than the beard, but never lost on the skin.
    const brow = parts.sourcils.mesh.material.color.copy(shadeOf(beard)).lerp(pale, 0.7 * (bearded || worn.some(isMoustache) ? white.barbe : Math.max(white.barbe, white.coupe))),
      // Thick, they may be lighter.
      most = look?.brow === "broussaille" ? 1.05 : 0.34;
    brow.multiplyScalar(look?.brow === "broussaille" ? 0.9 + 0.5 * brow.r : 0.55);
    if (brow.r > most) brow.multiplyScalar(most / brow.r);
    const { mesh: brows } = parts.sourcils,
      kind = { broussaille: 1, mono: 2 }[look?.brow] ?? 0;
    brows.geometry.instanceCount = [1, brush, 2][kind];
    brows.material.userData.own.fourni.value = kind;
    brows.material.userData.own.encoche.value = look?.brow === "encoche" ? 1 : 0;
    // Someone who chose a hat, or none, takes off the one of the body they have.
    for (const [piece, slot] of [["chapeau", "chapeau"], ["bandeau", "chapeau"], ["lunettes", "lunettes"], ["verres", "lunettes"]]) {
      const own = parts[`${who.name}.${piece}`];
      if (own) own.mesh.visible = style[slot] === undefined;
    }
    shaded = 0;
  }
  // Where the joints of someone are, with shoulders of their own.
  let framed = null;
  function settled(who, look) {
    const wide = look?.shoulders ?? 0,
      limbs = limbsOf(look),
      posture = postures[look?.posture] ?? null,
      build = look?.build ?? 0;
    if (framed?.who !== who || framed.wide !== wide || framed.posture !== posture || framed.build !== build || framed.limbs?.legs !== limbs?.legs || framed.limbs?.arms !== limbs?.arms) {
      framed = { who, wide, limbs, posture, build, body: wide ? Object.create(who, { rest: { value: frameOf(who.rest, body.names, wide) } }) : who };
      body.settle(framed.body.rest, limbs, posture, build);
    }
    return framed.body;
  }
  // Gives the pieces to someone.
  function change(who) {
    if (worn === who) return;
    kit.wear(null);
    adorned = gazed = null;
    outfits.reset();
    rival = null;
    worn = who;
    settled(who, null);
    him.scale.setScalar(who.size);
    him.position.y = sole * who.size;
    for (const name in parts) {
      const { mesh, whose } = parts[name],
        shape = who.shapes[name];
      mesh.visible = wears(who, name);
      if (whose) continue;
      if (shape) for (const key in shape) mesh.geometry.setAttribute(key, shape[key]);
      fit[name]?.(mesh.material, who);
    }
    dyed = null;
    // His shadow is the one of someone else.
    shaded = 0;
  }
  // Gives the one in the ring the colours of `tint` (lib/joueurs.mjs), or their own back. What is not in it stays theirs.
  function dye(tint) {
    if (dyed === tint) return;
    dyed = tint;
    const { name, colours } = worn,
      own = (piece, color, to = (m) => m.color) => {
        const m = parts[`${name}.${piece}`]?.mesh.material;
        if (!m) return;
        m.userData.first ??= to(m).clone();
        if (color) to(m).set(color);
        else to(m).copy(m.userData.first);
      },
      cotton = (m) => m.userData.own.dye.value;
    own("chapeau", tint?.hat, cotton);
    own("bandeau", tint?.band, cotton);
    own("lunettes", tint?.glasses);
    parts.chaussures.mesh.material.color.set(tint?.shoes ?? colours.chaussures);
    fit.bermuda(parts.bermuda.mesh.material, worn);
    if (!tint?.bermuda) return;
    // Without the drawing of theirs, if it has one.
    const short = parts.bermuda.mesh.material;
    short.map = images.bermuda_couleur;
    short.userData.own.printed.value = 0;
    cotton(short).set(tint.bermuda);
  }
  // The colour of the eyes: `iris`, one for each side, or null for their own. All of them are painted over those of the usual man.
  let gazed = null;
  function gaze(iris) {
    if (gazed && gazed.iris === iris) return;
    gazed = { iris };
    parts.yeux.mesh.material.map = (iris ? people.get("") ?? worn : worn).images.peau_couleur;
    for (const [i, side] of ["irisLeft", "irisRight"].entries()) {
      const c = new T.Color(iris?.[i] ?? "#000");
      irises[side].value.set(c.r, c.g, c.b, iris ? 1 : 0);
    }
  }
  // Kept from one picture to the next, never made again.
  const hand = { right: { p: new T.Vector3(), q: new T.Quaternion() }, left: { p: new T.Vector3(), q: new T.Quaternion() } },
    spare3 = new T.Vector3(),
    face = {},
    // How far the looks of his face go on this head.
    strength = { plisse: 0.7, sourire: 0.8 },
    calm = { sourire: 0.35, sourcils: 0.4, plisse: 0.5 },
    furrows = { marius: 1, tonton: 1, zezette: 0.8 };
  const away = new T.PerspectiveCamera(20, 1, 0.1, 5);
  // Nobody sees him from here: he is drawn once, entirely out of the picture.
  away.position.set(0, -40, 0);
  away.lookAt(0, -80, 0.01);
  away.updateMatrixWorld();
  // From behind, nobody sees his face: it is not drawn.
  const faces = ["yeux", "dents", "ombre_yeux", "cils", "sourcils"];
  // His shadows last until this moment, in ms, while he only breathes.
  let shaded = 0;
  engine.shadowMap.autoUpdate = false;
  const draw = (cam) => engine.render(stage, cam),
    // With his shadows.
    drawAll = (cam) => {
      engine.shadowMap.needsUpdate = true;
      draw(cam);
    },
    // Shadows are drawn elsewhere than on the screen, and their programs are not the same.
    aside = new T.WebGLRenderTarget(1, 1),
    compiled = [];
  // His triangles: all of them from up close (0), or few from afar (1), where the small ones would only be a burden.
  function carve(far) {
    for (const name in parts) {
      const { mesh, faces, layers: fur } = parts[name];
      mesh.geometry.setIndex(faces[far]);
      if (fur) mesh.geometry.instanceCount = fur;
    }
  }
  // Asks for the programs of a piece, and of its shadow, without waiting for them.
  function compile(mesh, cam) {
    compiled.push(engine.compileAsync(mesh, cam, stage));
    if (!mesh.castShadow) return;
    const { material } = mesh,
      target = engine.getRenderTarget();
    mesh.material = mesh.customDepthMaterial;
    engine.setRenderTarget(aside);
    compiled.push(engine.compileAsync(mesh, cam, stage));
    engine.setRenderTarget(target);
    mesh.material = material;
  }
  // What makes someone ready to show up, one step with each picture.
  // The first drawing of new pieces, out of sight: their programs, then their points.
  const first = (pieces) => [
    ...pieces.map((mesh) => (cam) => compile(mesh, cam)),
    () => {
      waiting = true;
      Promise.all(compiled.splice(0))
        .catch(() => {})
        .then(() => (waiting = false));
    },
  ];
  function steps(who) {
    const pieces = piecesOf(who),
      fresh = who.name ? pieces.filter((mesh) => Object.values(parts).some((part) => part.mesh === mesh && part.whose)) : [...pieces, ball, shade[0]];
    return [
      ...fresh.map((mesh) => (cam) => compile(mesh, cam)),
      () => {
        waiting = true;
        Promise.all(compiled.splice(0))
          .catch(() => {})
          .then(() => (waiting = false));
      },
      // The first drawing of each piece sends its points: out of sight, one after the other, then all together.
      ...[...pieces, null].map((one) => () => {
        change(who);
        thrower.pose("tire", 0, 0);
        warmPiece(pieces, one, () => {
          for (const far of [1, 0]) {
            carve(far);
            drawAll(away);
          }
        });
        // The next picture finds the shadows of the one in it.
        shaded = 0;
      }),
      () => {
        change(who);
        adorn(who, null, null);
        drawAll(away);
        shaded = 0;
        who.ready = true;
      },
    ];
  }
  // The light of the place: how far it has turned round, and what is left of it, for each colour.
  function dim(turn, dark) {
    suns.rotation.y = shade[0].rotation.y = turn;
    for (const { l, color, under } of full) {
      l.color.copy(color);
      if (under) l.groundColor.copy(under);
      if (!dark) continue;
      l.color.multiply(dark);
      if (under) l.groundColor.multiply(dark);
    }
    for (const name in parts) {
      const m = parts[name].mesh.material;
      if (!m.envMap) continue;
      m.envMapRotation.y = turn;
      m.userData.shine ??= m.envMapIntensity;
      m.envMapIntensity = m.userData.shine * (dark ? dark.g : 1);
    }
    against.value = dark ? 2.2 * dark.g : 2.2;
  }
  const printsOnKit = sponsorPrint();
  const outfits = cupWardrobe(him, parts, (...what) => traits?.move(...what)), kit = clubKit(him, parts, { env });
  let rival = null,
    // What his face says when nothing happens: a player of the village, not a guard. `look.mood` changes it.
    mood = calm;
  let coming = null;
  const thrower = {
    // Whether someone can show up at once.
    has: (name = "", look = null) => !!people.get(name)?.ready && dressed(name, look),
    // How tall they are next to the man of the packs above, with what each has on the head.
    size: (name = "", look = null) => (people.get(name)?.tall ?? 1) * cupScale(name, look),
    // Fetches the man of the packs above.
    load: () => (coming = load()),
    // Fetches the others, one after the other: the game does without those who do not come.
    invite(names) {
      for (const name of names) {
        if (!name || people.has(name)) continue;
        people.set(name, null);
        coming = coming.then(() => bring(name)).catch(() => {});
      }
    },
    // Fetches what these people wear on their head: [{ name, look }].
    groom(guests) {
      // Not behind the bodies still on their way.
      if (guests.some(({ look }) => look?.traits)) this.trace();
      if (guests.some(({ look }) => look?.marks)) void fetchMarks().catch(() => {});
      // Their styles of throw: a computer does not wait for them.
      if (guests.some(({ look }) => look?.motion)) void coming?.then(() => guests.forEach(({ look }) => [look?.motion?.tire, look?.motion?.pointe].forEach((style) => learn(style)))).catch(() => {});
      for (const { look } of guests) if (look?.tenue) readyPrint(look.tenue);
      for (const { name, look } of guests) if ((look?.coiffe || cutsOf(look).length) && !dressed(name, look)) coming = coming.then(() => fetchHead(name, look)).then(() => fetchCut(look)).then(() => {
        // Worked out ahead, one piece with each picture.
        const who = people.get(name);
        if (!who) return;
        const style = styleOf(name, look),
          worn = filesOf(style).filter((file) => finery.get(file));
        // Under the hat of their own, it waits for the shape of that hat.
        if (style.chapeau !== undefined) for (const file of worn) todo.push(() => fitted(who, look, file, hatOn(who, look, style, worn)));
      }).catch(() => {});
    },
    // Fetches what a face needs to change, before anyone asks for it.
    trace: () => void fetchTraits().catch(() => {}),
    // The same for the marks of the skin.
    stain: () => void fetchMarks().catch(() => {}),
    // To do again when the way pictures are drawn has changed.
    renew(keepReady = false) {
      todo = [];
      for (const who of people.values()) {
        if (!who) continue;
        if (!keepReady) who.ready = false;
        todo.push(...steps(who));
      }
    },
    // One step with each picture, unless they have better to do (`later`). To call inside its drawing, so that the programs
    // are made for the same target, and before `dress`: it may put someone else in the clothes of the one in the ring. Tells
    // whether that may have held up the picture.
    prepare(cam, later) {
      if (waiting) return true;
      if (later || !todo.length) return false;
      todo.shift()(cam);
      return true;
    },
    // Puts him at the time `t` of a gesture, turned by `yaw` towards where he throws, as `yaw` in lib/cameras.mjs. Tells where
    // his two hands hold a boule, in the frame of the ring: { p, q }, `p` as a place of three.js. `much`: what is left of the
    // pose that `keep` remembers, from 1 to 0, while he goes from one gesture to another.
    // `jack`: it is the jack that leaves his hand, with the same small swing in every style.
    pose(gesture, t, yaw, much, profile = null, lean = 0, breath = 0, free = false, jack = false) {
      // An opponent of the tournament has styles of their own (lib/cup-looks.mjs).
      profile ??= (!jack && rival?.[gesture]) || rival;
      learn(profile);
      const { now, mines } = body.pose(gesture, t, much, profile, lean, breath, free);
      const aerial = profile?.hand === "left";
      turnTo(aerial);
      // Reflect the entire stance, including cloth and feet. Hand keys retain clip roles.
      him.scale.x = aerial ? -him.scale.y : him.scale.y;
      under.turned.value = aerial ? -1 : 1;
      parts.polo.mesh.material.userData.own.mirrorPrint.value = aerial ? 1 : 0;
      for (const hat of hats) if (parts[hat]) parts[hat].mesh.material.userData.own.mirrorPrint.value = aerial ? 2 : 0;
      him.rotation.y = PI - yaw;
      mines.forEach((name, i) => (face[name] = now.mines[i]));
      const brows = face.sourcils + (mood.sourcils ?? 0),
       looks = {
        oeil_r: face.ferme, oeil_l: Math.max(face.ferme, face.ferme_g), plisse: Math.min(1, face.plisse * (mood.plisse ?? 1) + 0.23 * Math.abs(lean)),
        sourcils_haut: Math.max(0, brows), sourcils_bas: Math.max(0, -brows), sourire: Math.max(face.sourire, mood.sourire ?? 0), souffle: Math.max(face.souffle, 0.7 * breath), bouche: face.bouche,
      };
      for (const name in parts) {
        const { mesh, looks: own, folds, cloth } = parts[name];
        if (cloth && !mesh.visible) continue;
        folds?.set(now[cloth ?? name]);
        own.forEach((look, k) => (mesh.morphTargetInfluences[k] = (looks[look] ?? 0) * (strength[look] ?? 1)));
      }
      kit.pose(body);
      him.updateMatrixWorld();
      // In a smaller or larger hand the boule keeps its size: it stays against the palm.
      const at = (side, spot, bone) => {
        const { p, q } = hand[side];
        p.fromArray(spot).applyMatrix4(him.matrixWorld);
        q.copy(body.turns[body.index(bone)]);
        if (aerial) {
          q.y *= -1;
          q.z *= -1;
          side = side === "right" ? "left" : "right";
        }
        q.premultiply(him.quaternion);
        p.addScaledVector(spare3.copy(palms[side]).applyQuaternion(q), (1 - him.scale.y) * boule);
      };
      at("right", now.boule, "hand_r");
      at("left", now.boule_g, "hand_l");
      ball.position.copy(hand.right.p);
      return hand;
    },
    shoeView: kit.shoeView,
    learn,
    keep: () => body.keep(),
    // Makes the polo of a team with `text` on the back, before it is needed.
    print: (which, text) => print(teams[which].club, text).catch(() => prints.delete(`${teams[which].club} ${text}`)),
    // `which`: his team, 0 or 1. `name`: who he is, among those who can show up. `tint`: other colours than theirs, always
    // the same object for the same ones. `text`: on the back of the polo, once `print` has made it.
    // `hand`: the one he plays with in the pose to come, or everything readable would be painted twice.
    dress(which, name = "", tint = null, text = "", look = null, hand = look?.motion?.hand) {
      turnTo(hand === "left");
      change(people.get(name));
      dye(tint);
      outfits.wear(look, worn, body);
      const own = settled(worn, look);
      gaze(look?.iris);
      adorn(worn, look, tint);
      const top = clothe(worn, look, which, text, tint);
      printsOnKit.apply(look?.tenue, parts[top].mesh.material.userData.own, top !== "polo", text);
      // The kit puts back what its last outfit hid: the usual shoes stay off under a pair of their own, whatever was worn before.
      const shod = parts.chaussures.mesh.visible && !clubShoe(look?.tenue?.pieds);
      kit.wear(look?.tenue ?? null, own, body, look?.build);
      parts.chaussures.mesh.visible = shod;
      rival = look?.motion;
      mood = look?.mood ?? calm;
      // The lines of the forehead are in the picture of the skin: they come with age.
      parts.peau.mesh.material.normalScale.setScalar(look?.age ? 0.35 + 0.65 * Math.min(1, Math.max(0, (look.age - 30) / 35)) : (furrows[name] ?? 0.6));
      parts.polo.mesh.material.userData.own.panel.value = panels[look?.tenue?.haut] ?? look?.detail?.panel ?? 0;
      him.position.y = sole * him.scale.y;
      const { club } = teams[which],
        words = written(look, text) ? bare : text,
        shown = words && prints.get(`${club} ${words}`) ? words : "";
      if (words === bare && !prints.has(`${club} ${bare}`)) thrower.print(which, bare);
      if (team === which && shown === printed) return;
      team = which;
      printed = shown;
      parts.polo.mesh.material.map = shown ? prints.get(`${club} ${shown}`) : images["polo_couleur_" + club];
      for (const name of ["polo", "chaussettes"]) parts[name].mesh.material.userData.own.dye.value.set(teams[which].colour);
    },
    // His shadows, to call before the picture he is in: they are drawn elsewhere, and leaving a picture for a while costs a lot
    // to a phone. `turn`: how far the scenery has turned round, and its lamps with it. `held`: whether the boule is still in his
    // hand. `idle`: he only breathes, so 30 times a second are enough.
    shade({ turn, held, idle = false }) {
      const at = performance.now();
      if (idle && at < shaded) return;
      shaded = at + 32;
      suns.rotation.y = turn;
      ball.visible = held;
      // Nobody sees him from there: only the lamps do.
      for (const name in parts) parts[name].mesh.frustumCulled = true;
      drawAll(away);
      ball.visible = false;
      for (const name in parts) parts[name].mesh.frustumCulled = false;
    },
    // Then himself, with the same settings. `dark`: what is left of the light, for each colour. `behind`: seen from behind.
    draw(cam, { turn, dark, behind = false }) {
      dim(turn, dark);
      // How many points of the picture a metre takes at him. His face keeps all its triangles longer than his back.
      const tall = engine.domElement.height / (2 * Math.tan((cam.fov * PI) / 360) * cam.position.distanceTo(middle));
      carve(tall < (behind ? 500 : 160) ? 1 : 0);
      // The teeth only show behind open lips.
      for (const name of faces) parts[name].mesh.visible = !behind && (name !== "dents" || face.bouche > 0.02);
      draw(cam);
    },
    // Someone who waits for their turn, dressed as `how` says, with a body of their own: see lib/bystanders.js. They are made of
    // the same pieces, few triangles each, and the same programs. `mesh`: to give to `company`. Null while they are not there.
    copy(how) {
      if (!thrower.has(how.name, how.look)) return null;
      const { team: which, name, tint, text, look } = how;
      // The name on their back is still being made.
      if ((text || written(look, text)) && prints.get(`${teams[which].club} ${written(look, text) ? bare : text}`) === null) return null;
      thrower.dress(which, name, tint, text, look);
      thrower.pose("tire", -6, 0);
      const { names, parents } = body,
        mesh = new T.Group(),
        bones = names.map(() => Object.assign(new T.Bone(), { matrixAutoUpdate: false, matrixWorldAutoUpdate: false })),
        skeleton = new T.Skeleton(bones, body.skeleton.boneInverses.map((m) => m.clone())),
        made = [], copiedParts = {}, copyPrint = sponsorPrint();
      mesh.scale.setScalar(him.scale.y);
      mesh.visible = false;
      for (const [piece, { mesh: from, faces: lists, folds, layers: fur, cloth }] of Object.entries(parts)) {
        if ((!from.visible && !(piece === "chaussures" && clubShoe(look?.tenue?.pieds))) || ["dents", "ombre_yeux", "cils"].includes(piece) || piece.endsWith(".fin")) continue;
        // Only what is made again for each person is copied, the rest is shared.
        const geometry = fur ? new T.InstancedBufferGeometry() : new T.BufferGeometry();
        for (const [key, a] of Object.entries(from.geometry.attributes)) geometry.setAttribute(key, key === "sous" || (["position", "normal"].includes(key) && look) ? a.clone() : a);
        geometry.setIndex(lists[1]);
        if (fur) {
          const few = Math.min(fur, 6);
          geometry.setAttribute("couche", new T.InstancedBufferAttribute(Float32Array.from({ length: few }, (_, i) => (i + 1) / few), 1));
          geometry.instanceCount = few;
        }
        const { material } = from,
          kept = material.userData,
          own = {};
        // three.js would write these settings, pictures included, as text.
        material.userData = {};
        const m = material.clone();
        material.userData = kept;
        const settings = { ...kept.own, ...(folds && { doses: { value: new Float32Array(folds.doses.length) } }) };
        for (const [key, { value }] of Object.entries(settings)) own[key] = { value: value?.isTexture ? value : value instanceof Float32Array ? value.slice() : Array.isArray(value) ? value.map((v) => v.clone()) : (value?.clone?.() ?? value) };
        if (piece === "polo" || cloth) {
          own.sponsorMap = { value: null };
          copyPrint.apply(look?.tenue, own, !!cloth, text);
        }
        own.loose = { value: 1 };
        m.userData = { shine: kept.shine ?? m.envMapIntensity };
        m.onBeforeCompile = (shader, r) => {
          material.onBeforeCompile(shader, r);
          Object.assign(shader.uniforms, own);
        };
        m.customProgramCacheKey = material.customProgramCacheKey;
        const copy = new T.SkinnedMesh(geometry, m);
        copy.bindMode = T.DetachedBindMode;
        copy.bind(skeleton, new T.Matrix4());
        copy.receiveShadow = from.receiveShadow;
        copy.renderOrder = from.renderOrder;
        copy.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 1.35);
        mesh.add(copy);
        made.push(copy);
        copiedParts[piece] = { mesh: copy };
      }
      const copyKit = clubKit(mesh, copiedParts, { skeleton, env });
      copyKit.wear(look?.tenue ?? null, settled(worn, look), body, look?.build);
      copyKit.pose(body);
      stage.add(mesh);
      todo.push(...first(made));
      shaded = 0;
      return {
        mesh, bones, skeleton, names, parents,
        // Where their joints are at rest, and how high the soles are.
        rest: settled(worn, look).rest, sole, limbs: limbsOf(look), posture: postures[look?.posture] ?? null,
        kitPose: copyKit.pose,
        dispose() {
          copyPrint.dispose();
          copyKit.dispose();
          mesh.removeFromParent();
          for (const { geometry, material } of made) {
            geometry.dispose();
            material.dispose();
          }
          skeleton.dispose();
        },
      };
    },
    // Draws those of `list` that are in the picture, in the light of the place.
    company(cam, list, { turn, dark }) {
      if (!list.length) return;
      dim(turn, dark);
      const others = [him, ...shade].map((o) => [o, o.visible]);
      for (const [o] of others) o.visible = false;
      for (const { mesh } of list) {
        mesh.visible = true;
        for (const { material: m } of mesh.children) if (m?.envMap) {
          m.envMapRotation.y = turn;
          m.envMapIntensity = m.userData.shine * (dark ? dark.g : 1);
        }
      }
      draw(cam);
      for (const { mesh } of list) mesh.visible = false;
      for (const [o, seen] of others) o.visible = seen;
    },
    dispose() {
      gone = true;
      printsOnKit.dispose();
      kit.dispose();
      outfits.dispose();
      for (const [name, { mesh }] of Object.entries(parts)) {
        // The shapes of the others leave with his.
        for (const who of people.values()) for (const key in who?.shapes[name]) mesh.geometry.setAttribute(key + who.name, who.shapes[name][key]);
        for (const cut of cuts.values()) if (cut?.part === name) for (const [key, shape] of cut.shapes) for (const a in shape) mesh.geometry.setAttribute(a + key, shape[a]);
        for (const [head, shapes] of heads) for (const key in shapes[name]) mesh.geometry.setAttribute(key + head, shapes[name][key]);
        mesh.geometry.dispose();
        mesh.material.dispose();
        mesh.customDepthMaterial?.dispose();
      }
      for (const t of [...used, ...painted.values(), ...paintedHats.values()]) t.dispose();
      for (const o of [ball, ...shade]) {
        o.geometry.dispose();
        o.material.dispose();
        o.customDepthMaterial?.dispose();
      }
      aside.dispose();
      for (const l of lamps) l.shadow.dispose();
      body?.skeleton.dispose();
    },
  };
  return thrower;
}
