// The player in the ring: people made in art/lanceur, who point crouched and shoot standing, with real gestures. The body is
// plain, and everything they wear is a piece of its own. They are only seen while someone else plays, while one's own boule
// leaves and at the great moments, never in front of the one who aims. Who is who: lib/looks.mjs. When and how:
// lib/gesture.mjs, lib/cameras.mjs, docs/MISE-EN-SCENE.md.
import * as T from "three";
import { openPack } from "./pack.mjs";
import { inner, outer } from "./rings.mjs";
import { files as folder, preloaded } from "./scenery.js";

const PI = Math.PI,
  // The number goes up with the files: phones keep them for a year (public/_headers).
  files = folder("/lanceur/", 2),
  // Each pack, and the pieces of the player it holds.
  packs = {
    corps: ["peau", "yeux", "dents", "ombre_yeux", "cils", "sourcils"],
    coiffure: ["cheveux", "meches"],
    pieds: ["chaussures", "chaussettes"],
    polo: ["polo"],
    bermuda: ["bermuda"],
    gestes: [],
  },
  // Pictures in colour, then those that hold directions and roughness.
  colours = ["peau_couleur", "cils", "sourcils", "cheveux", "meches", "polo_couleur_cigales", "polo_couleur_fadas", "bermuda_couleur", "chaussures_couleur", "chaussettes_couleur"],
  reliefs = ["peau_relief", "peau_matiere", "cheveux_relief", "polo_relief", "maille", "bermuda_relief", "serge", "chaussures_relief", "chaussures_matiere", "chaussettes_relief"],
  // The polo of each team: its picture, and the colour of its cotton.
  teams = [{ club: "cigales", colour: "#0d62bf" }, { club: "fadas", colour: "#d8431a" }],
  // What the others may wear in other colours.
  tints = { sourcils: "#4a3122", cheveux: "#74513a", meches: "#74513a", bermuda: "#b9a37c", chaussures: "#ffffff" },
  // The soles of his shoes, in metres: his feet are that much above the ground.
  sole = 0.016,
  // A boule in his hand: its radius, and where it sits, out of each palm.
  boule = 0.037,
  palms = { right: new T.Vector3(0.7539, -0.6569, 0.0086), left: new T.Vector3(-0.7539, -0.6569, 0.0086) };
export const preload = () => preloaded(files, [...Object.keys(packs).map((n) => n + ".bin"), ...[...colours, ...reliefs].map((n) => n + ".webp")]);

// ---- Reading the packs (art/lanceur/alleger.py)

const kinds = { i1: Int8Array, u1: Uint8Array, i2: Int16Array, u2: Uint16Array };
// The neighbours of each point of a mesh written before it: their mean foretells it.
async function neighbours(faces, n, breathe) {
  const seen = new Set(),
    start = new Uint32Array(n + 1),
    pairs = [];
  for (let i = 0; i < faces.length; i += 3) {
    if (i % 3072 === 0) await breathe();
    for (let k = 0; k < 3; k++) {
      const p = faces[i + k],
        q = faces[i + ((k + 1) % 3)],
        [a, b] = p < q ? [p, q] : [q, p],
        key = a * 65536 + b;
      if (seen.has(key)) continue;
      seen.add(key);
      pairs.push(a, b);
      start[b + 1]++;
    }
  }
  for (let i = 0; i < n; i++) start[i + 1] += start[i];
  const at = start.slice(),
    list = new Uint16Array(pairs.length / 2);
  for (let i = 0; i < pairs.length; i += 2) list[at[pairs[i + 1]]++] = pairs[i];
  return { start, list };
}
// `whole` gives the numbers of a table as they are, `real` brings them back to their true size. Each number is written as
// the gap with the line before (`ordre` 1), with the run of the two before (2), or with its neighbours on the mesh.
// `meshes`: the neighbours already known, by piece.
function tablesOf({ head, list }, breathe, meshes = new Map()) {
  const { tables } = head;
  async function whole(name) {
    const { ou: from, forme: [rows, columns], genre, ordre = 1, voisins } = tables[name],
      total = rows * columns,
      out = new kinds[genre](total),
      wide = out.BYTES_PER_ELEMENT === 2,
      raw = list([from, total * out.BYTES_PER_ELEMENT, "uint8"]);
    let near = null;
    if (voisins) {
      const part = name.split(".")[0];
      if (!meshes.has(part)) meshes.set(part, await neighbours(await whole(part + ".faces"), rows, breathe));
      near = meshes.get(part);
    }
    let at = 0;
    for (let c = 0; c < columns; c++) {
      let value = 0,
        run = 0;
      for (let row = 0, l = c; row < rows; row++, l += columns, at++) {
        if (row % 4096 === 0) await breathe();
        const z = wide ? raw[at] | (raw[at + total] << 8) : raw[at],
          gap = (z >>> 1) ^ -(z & 1);
        if (near) {
          const a = near.start[row],
            b = near.start[row + 1];
          let sum = 0;
          for (let k = a; k < b; k++) sum += out[near.list[k] * columns + c];
          out[l] = (b > a ? Math.floor(sum / (b - a)) : row ? out[l - columns] : 0) + gap;
        } else out[l] = value += ordre === 2 ? (run += gap) : gap;
      }
    }
    return out;
  }
  async function real(name) {
    const { forme: [, columns], bas, pas } = tables[name],
      a = await whole(name),
      out = new Float32Array(a.length),
      each = Array.isArray(pas);
    for (let i = 0; i < a.length; i++) out[i] = (bas ? bas[i % columns] : 0) + a[i] * (each ? pas[i % columns] : pas);
    return out;
  }
  return { head, whole, real, names: Object.keys(tables), has: (name) => name in tables, columns: (name) => tables[name].forme[1], step: (name) => tables[name].pas };
}
async function normalsOf(pack, name) {
  const normals = await pack.whole(name + ".normales"),
    n = normals.length / 3,
    padded = new Int8Array(n * 4);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) padded[i * 4 + k] = normals[i * 3 + k];
  return new T.BufferAttribute(padded, 4, true);
}
// A piece ready to draw. `looks`: what its face can do. `folds`: how its cloth moves, or null.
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
  geometry.setIndex(new T.BufferAttribute(await pack.whole(name + ".faces"), 1));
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
  return { geometry, looks, folds: pack.has(name + ".plis_p") ? await foldsOf(pack, name, geometry, n, breathe) : null };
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
async function bodyOf(body, gestures) {
  const { noms: names, parents } = body.head,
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
    list = {};
  for (const [name, g] of Object.entries(gestures.head.gestes)) {
    const one = (list[name] = { ...g, tracks: {}, now: {} });
    for (const key of gestures.names.filter((key) => key.startsWith(name + "."))) {
      const track = key.slice(name.length + 1),
        size = gestures.columns(key);
      one.tracks[track] = { size, list: track === "tours" ? await gestures.whole(key) : await gestures.real(key) };
      one.now[track] = new Float32Array(size);
    }
  }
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
  return {
    skeleton,
    turns,
    index: (name) => names.indexOf(name),
    // Where the joints are at rest: each person has their own shoulders and their own head.
    stand(rest) {
      const spot = (i) => new T.Vector3().fromArray(rest, i * 3);
      names.forEach((_, i) => {
        skeleton.boneInverses[i].setPosition(spot(i).negate());
        if (parents[i] >= 0) link[i].copy(spot(i)).sub(spot(parents[i]));
      });
    },
    pose(name, t) {
      const g = list[name],
        x = Math.min(g.images - 1, Math.max(0, (t - g.debut) * g.ips)),
        i = Math.min(g.images - 2, Math.floor(x)),
        { now } = g;
      for (const track in g.tracks) read(g, track, i, x - i);
      for (let b = 0; b < bones.length; b++) {
        const from = parents[b];
        turns[b].fromArray(now.tours, b * 4).normalize();
        if (from < 0) places[b].fromArray(now.bassin);
        else {
          turns[b].premultiply(turns[from]);
          places[b].copy(link[b]).applyQuaternion(turns[from]).add(places[from]);
        }
        if (b === belly) places[b].fromArray(now.ventre);
        bones[b].matrixWorld.compose(places[b], turns[b], size1);
      }
      skeleton.update();
      return g;
    },
  };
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
    lock: `
      // A hair is a thread: it shines across, twice, and lets some light through.
      vec3 thread = normalize(vThread), middle = normalize(directLight.direction + geometryViewDir);
      float over = sqrt(max(0.0, 1.0 - pow(dot(thread, directLight.direction), 2.0)));
      float first = dot(normalize(thread + geometryNormal * 0.10), middle), second = dot(normalize(thread - geometryNormal * 0.16), middle);
      vec3 lamp = directLight.color * sunny * smoothstep(-0.35, 0.45, dot(geometryNormal, directLight.direction));
      reflectedLight.directDiffuse += lamp * mix(over, saturate(dot(geometryNormal, directLight.direction)), 0.55) * BRDF_Lambert(material.diffuseColor);
      reflectedLight.directSpecular += lamp * (0.055 * pow(sqrt(max(0.0, 1.0 - first * first)), 70.0) + material.diffuseColor * 0.55 * pow(sqrt(max(0.0, 1.0 - second * second)), 22.0));`,
  },
  own = {
    skin: "vec3 smoothSkin = vec3(0.0, 0.0, 1.0);\nuniform float against;",
    cloth: "uniform float fluff;",
    dyed: "uniform float fluff, weaveStep, weaveForce, printed;\nuniform vec3 dye;\nuniform sampler2D weave;",
    lock: "varying vec3 vThread;\nvarying float vTone;",
  };
// A material of three.js, with the sun of the scenery and what `kind` adds to it: skin lets light in, cloth catches it on
// its edges, hair shines across.
function lit(m, kind, daylight, more = {}) {
  const weave = kind === "cloth" || kind === "dyed";
  m.userData.own = more;
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, daylight, more);
    let v = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vSpot;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvSpot = (modelMatrix * vec4(transformed, 1.0)).xyz;");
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
    shader.vertexShader = v;
    let direct = T.ShaderChunk.lights_physical_pars_fragment.replace(irradiance, "vec3 irradiance = dotNL * directLight.color * sunny;");
    const take = taken[weave ? "cloth" : kind];
    if (take) direct = direct.replace(lambert, take);
    let f = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${holes.head}\n${own[kind] ?? ""}`)
      .replace("#include <lights_physical_pars_fragment>", direct)
      .replace("#include <lights_fragment_begin>", `${holes.look}\n${kind === "skin" ? "smoothSkin = nonPerturbedNormal;" : ""}\n#include <lights_fragment_begin>`);
    if (kind === "dyed")
      f = f
        // The picture holds the seams and what is printed. The cotton takes the colour of the team.
        .replace("#include <map_fragment>", `#include <map_fragment>
          diffuseColor.rgb *= mix(dye, vec3(1.0), saturate(diffuseColor.a * 2.0 - 1.0) * (gl_FrontFacing ? printed : 0.0));
          diffuseColor.a = 1.0;`)
        .replace("#include <normal_fragment_maps>", `
          vec3 mapN = texture2D(normalMap, vNormalMapUv).xyz * 2.0 - 1.0;
          mapN.xy = mapN.xy * normalScale + (texture2D(weave, vNormalMapUv * weaveStep).xy * 2.0 - 1.0) * weaveForce;
          normal = normalize(tbn * mapN);`);
    if (kind === "lock") f = f.replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.rgb *= vTone;");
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
// then hide the polo.
const glance = `vec3 eye = normalize(-mvPosition.xyz);
      float inside = 1.0 - smoothstep(-0.5, -0.15, dot(vNormal, eye));
      float below = smoothstep(0.75, 0.9, dot(eye, normalize((modelViewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz))) * (1.0 - smoothstep(0.05, 0.2, dot(eye, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz))));`,
  seat = "smoothstep(0.07, 0.10, -position.z) * (1.0 - smoothstep(0.11, 0.14, abs(position.x)))",
  nape = "0.016 * (1.0 - smoothstep(1.585, 1.615, position.y)) * (1.0 - smoothstep(-0.005, 0.015, position.z))",
  layers = {
    // Under the polo, but no longer below its hem.
    bermuda: `-0.03 * smoothstep(0.68, 0.76, position.y) * (1.0 - 1.3 * inside * max(below * smoothstep(0.08, 0.12, abs(position.x)), ${seat}))`,
    // The thighs under the shorts.
    peau: "-0.045 * smoothstep(0.60, 0.68, position.y) * (1.0 - smoothstep(0.98, 1.04, position.y)) * (1.0 - smoothstep(0.22, 0.27, abs(position.x)))",
    // His head back, the skin of the neck folds under the hair.
    cheveux: nape,
    meches: nape,
  };
const layered = (shader, much, seen) => {
  shader.vertexShader = shader.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
    {
      ${seen ? glance : "float inside = 0.0, below = 0.0;"}
      vec4 other = projectionMatrix * vec4(mvPosition.xy, mvPosition.z + ${much}, 1.0);
      gl_Position.z = other.z / other.w * gl_Position.w;
    }`);
};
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
      .replace("gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );", `
        vec3 foot = (court * vec4(vSpot, 1.0)).xyz;
        // A little larger than on him: the edges of the holes are soft.
        float open = smoothstep(gap.x * 0.75, gap.y * 0.9, dot(texture2D(ground, (vec2(foot.x, -foot.z) + corner.xy) / corner.z).rgb, vec3(0.34)));
        gl_FragColor = vec4(0.075, 0.046, 0.04, (1.0 - getShadowMask()) * (0.1 + 0.56 * open) * (1.0 - smoothstep(2.6, 3.4, length(vSpot.xz))));`);
  };
  const mesh = new T.Mesh(geometry.rotateX(-PI / 2), m);
  mesh.position.y = lift;
  mesh.receiveShadow = true;
  mesh.renderOrder = -1;
  return mesh;
}

// ---- The player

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
    lamps = suns.children.filter((l) => l.isDirectionalLight),
    full = suns.children.map((l) => ({ l, color: l.color.clone(), under: l.groundColor?.clone() }));
  lamps.slice(0, site.night ? 3 : 1).forEach((l) => {
    l.position.add(middle);
    l.target.position.copy(middle);
    suns.add(l.target);
    l.castShadow = true;
    l.shadow.mapSize.setScalar(lite ? 1024 : 2048);
    Object.assign(l.shadow.camera, { left: -1.25, right: 1.25, bottom: -1.25, top: 1.25, near: 1, far: 22 });
    l.shadow.bias = -0.0005;
    l.shadow.normalBias = 0.009;
    l.shadow.radius = 1.6;
  });
  // On the ground, then on the throwing ring, which stands a little higher.
  const shade = [catcher(new T.PlaneGeometry(7, 7), 0.004, light), catcher(new T.RingGeometry(inner, outer, 64), 0.0137, light)],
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

  // `name`: the file. `like`: what it is, when it is made to be repeated.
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
    if (["maille", "serge"].includes(name)) t.wrapS = t.wrapT = T.RepeatWrapping;
    t.needsUpdate = true;
    return t;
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
        fluff: { value: fluff }, dye: { value: new T.Color(dye) }, weave: { value: weave }, weaveStep: { value: step }, weaveForce: { value: force }, printed: { value: printed },
      });
  // What only one person wears is made of one of these: a cap of hair, full except on its border, locks that shine along the
  // hair, cloth, something hard, glass.
  const matters = {
    calotte: (map, normalMap, { couleur }) => lit(plain({ map, normalMap, envMapIntensity: 0.22, color: couleur, roughness: 0.6, transparent: true, depthWrite: true, alphaTest: 0.04 }), "cap", light),
    meches: (map, _, { couleur }) => lit(plain({ map, envMapIntensity: 0.22, color: couleur, roughness: 0.6, side: T.DoubleSide, alphaTest: 0.42 }), "lock", light),
    tissu: (map, normalMap, { couleur, rugueux = 0.9, duvet = 0.3, pas = 60, force = 0.5 }) => cloth({ map, normalMap, weave: images.serge, dye: couleur, roughness: rugueux, fluff: duvet, step: pas, force }),
    dur: (_, __, { couleur, rugueux = 0.25 }) => lit(plain({ color: couleur, roughness: rugueux }), "eye", light),
    verre: (_, __, { couleur, force = 0.2 }) => lit(plain({ color: couleur, roughness: 0.06, envMapIntensity: 1.2, transparent: true, opacity: force, depthWrite: false }), "eye", light),
  };
  const wardrobe = {
    peau: () => lit(plain({ map: images.peau_couleur, normalMap: images.peau_relief, aoMap: images.peau_matiere, roughnessMap: images.peau_matiere }), "skin", light, { against }),
    // The eyes read their picture in a corner of the skin. A clear shell holds the shade of the eyelids.
    yeux: () => lit(plain({ envMapIntensity: 0.8, map: images.peau_couleur, roughness: 0.09 }), "eye", light),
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
    cheveux: () => matters.calotte(images.cheveux, images.cheveux_relief, { couleur: tints.cheveux }),
    meches: () => matters.meches(images.meches, null, { couleur: tints.meches }),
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
  for (const name of ["sourcils", "cheveux", "meches", "chaussures"]) fit[name] = (m, { colours }) => m.color.set(colours[name]);
  // What draws a shadow, with the settings three.js would give it: made here, it can be compiled ahead like the rest.
  function shadowOf(mesh) {
    const { side, map = null, alphaTest } = mesh.material;
    return (mesh.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: side === T.DoubleSide ? side : T.BackSide, map, alphaTest }));
  }
  shadowOf(ball);
  function wear(name, { geometry, looks, folds }, m = wardrobe[name](), whose) {
    const layer = layers[name],
      painted = m.onBeforeCompile,
      key = m.customProgramCacheKey;
    if (folds || layer) {
      m.onBeforeCompile = (shader, r) => {
        painted(shader, r);
        folds?.plug(shader, true);
        if (layer) layered(shader, layer, true);
      };
      m.customProgramCacheKey = () => `${key.call(m)} ${folds?.count} ${name}`;
    }
    const mesh = new T.SkinnedMesh(geometry, m);
    mesh.bindMode = T.DetachedBindMode;
    mesh.bind(body.skeleton, new T.Matrix4());
    mesh.castShadow = !["ombre_yeux", "cils"].includes(name) && !(whose && m.transparent && !m.alphaTest);
    if (mesh.castShadow) {
      const dark = shadowOf(mesh);
      if (folds) {
        dark.onBeforeCompile = (shader) => {
          folds.plug(shader, false);
          if (layer) layered(shader, layer, false);
        };
        dark.customProgramCacheKey = () => `shadow ${folds.count} ${name}`;
      }
    }
    mesh.receiveShadow = name !== "ombre_yeux";
    mesh.renderOrder = { ombre_yeux: 1, sourcils: 2, cils: 3 }[name] ?? (whose && m.transparent ? 4 : 0);
    mesh.frustumCulled = false;
    mesh.visible = !whose;
    parts[name] = { mesh, looks, folds, whose };
    him.add(mesh);
  }
  const wears = (who, name) => (parts[name].whose ?? who.name) === who.name && !who.without.includes(name),
    piecesOf = (who) => Object.keys(parts).filter((name) => wears(who, name)).map((name) => parts[name].mesh);
  async function load() {
    const opened = Object.fromEntries(await Promise.all(Object.keys(packs).map(async (n) => [n, tablesOf(await openPack(files(n + ".bin")), breathe, meshes)])));
    body = await bodyOf(opened.corps, opened.gestes);
    await Promise.all([...colours, ...reliefs].map(async (n, i) => (images[n] = await pictureOf(n, i < colours.length))));
    for (const [pack, names] of Object.entries(packs))
      for (const name of names) {
        wear(name, await pieceOf(opened[pack], name, breathe));
        await breathe();
      }
    await send([...Object.values(images), ...Object.values(parts).flatMap(({ folds }) => folds?.picture ?? [])]);
    const shapes = Object.fromEntries(Object.entries(parts).map(([name, { mesh: { geometry: { attributes } } }]) => [name, { position: attributes.position, normal: attributes.normal }]));
    people.set("", { name: "", ready: false, size: 1, rest: await opened.corps.real("repos"), without: [], images, colours: tints, shapes });
    thrower.renew();
  }
  // Someone else.
  async function bring(name) {
    const pack = tablesOf(await openPack(files(name + ".bin")), breathe, new Map(meshes)),
      { taille: size, sans: without = [], couleurs, images: pictures, pieces } = pack.head,
      man = people.get(""),
      // What is not theirs is his.
      who = { name, ready: false, size, rest: await pack.real("repos"), without, images: Object.create(images), colours: { ...tints, ...couleurs }, shapes: {} };
    await Promise.all(Object.entries(pictures).map(async ([n, coloured]) => (who.images[n] = await pictureOf(`${name}_${n}`, coloured))));
    for (const key of pack.names.filter((key) => key.endsWith(".ecart"))) {
      const piece = key.slice(0, -6),
        points = await pack.real(key),
        { array } = man.shapes[piece].position;
      for (let i = 0; i < points.length; i++) points[i] += array[i];
      who.shapes[piece] = { position: new T.BufferAttribute(points, 3), normal: await normalsOf(pack, piece) };
      await breathe();
    }
    await send(Object.values(who.images));
    for (const [n, made] of Object.entries(pieces)) {
      const key = `${name}.${n}`,
        piece = await pieceOf(pack, n, breathe);
      wear(key, piece, matters[made.matiere](who.images[made.image], who.images[made.relief], made), name);
      await breathe();
    }
    people.set(name, who);
    todo.push(...steps(who));
  }
  // Gives the pieces to someone.
  function change(who) {
    if (worn === who) return;
    worn = who;
    body.stand(who.rest);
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
    const { rest } = people.get("");
    for (const [side, bone] of [["right", "upperarm_r"], ["left", "upperarm_l"]]) {
      const at = body.index(bone) * 3;
      slide[side].fromArray(who.rest, at).sub(spare3.fromArray(rest, at));
    }
  }
  // Kept from one picture to the next, never made again.
  const hand = { right: { p: new T.Vector3(), q: new T.Quaternion() }, left: { p: new T.Vector3(), q: new T.Quaternion() } },
    // How far the shoulders of the one in the ring are from those of the gestures.
    slide = { right: new T.Vector3(), left: new T.Vector3() },
    spare3 = new T.Vector3(),
    face = {},
    // How far the looks of his face go on this head.
    strength = { plisse: 0.7, sourire: 0.8 };
  const away = new T.PerspectiveCamera(20, 1, 0.1, 5);
  // Nobody sees him from here: he is drawn once, entirely out of the picture.
  away.position.set(0, -40, 0);
  away.lookAt(0, -80, 0.01);
  away.updateMatrixWorld();
  const draw = (cam) => engine.render(stage, cam),
    // Shadows are drawn elsewhere than on the screen, and their programs are not the same.
    aside = new T.WebGLRenderTarget(1, 1),
    compiled = [];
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
        for (const mesh of pieces) mesh.visible = !one || mesh === one;
        draw(away);
      }),
      () => (who.ready = true),
    ];
  }
  let coming = null;
  const thrower = {
    // Whether someone can show up at once.
    has: (name = "") => !!people.get(name)?.ready,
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
    // To do again when the way pictures are drawn has changed.
    renew() {
      todo = [];
      for (const who of people.values()) {
        if (!who) continue;
        who.ready = false;
        todo.push(...steps(who));
      }
    },
    // One step with each picture, unless they have better to do (`later`). To call inside its drawing, so that the programs
    // are made for the same target, and never when someone is in it. Tells whether that may have held up the picture.
    prepare(cam, later) {
      if (waiting) return true;
      if (later || !todo.length) return false;
      todo.shift()(cam);
      return true;
    },
    // Puts him at the time `t` of a gesture, turned by `yaw` towards where he throws, as `yaw` in lib/cameras.mjs. Tells where
    // his two hands hold a boule, in the frame of the ring: { p, q }, `p` as a place of three.js.
    pose(gesture, t, yaw) {
      const { now, mines } = body.pose(gesture, t);
      him.rotation.y = PI - yaw;
      mines.forEach((name, i) => (face[name] = now.mines[i]));
      const looks = {
        oeil_r: face.ferme, oeil_l: Math.max(face.ferme, face.ferme_g), plisse: face.plisse,
        sourcils_haut: Math.max(0, face.sourcils), sourcils_bas: Math.max(0, -face.sourcils), sourire: face.sourire, souffle: face.souffle, bouche: face.bouche,
      };
      for (const name in parts) {
        const { mesh, looks: own, folds } = parts[name];
        folds?.set(now[name]);
        own.forEach((look, k) => (mesh.morphTargetInfluences[k] = (looks[look] ?? 0) * (strength[look] ?? 1)));
      }
      // Behind closed lips, they are not drawn.
      parts.dents.mesh.visible = face.bouche > 0.02;
      him.updateMatrixWorld();
      // The gestures were made for the man of the packs above. With other shoulders the hand is elsewhere, and in a larger or
      // smaller one the boule keeps its size: it stays against the palm.
      const at = (side, spot, letter) => {
        const { p, q } = hand[side];
        p.copy(slide[side]).applyQuaternion(body.turns[body.index("clavicle_" + letter)]).add(spare3.fromArray(spot)).applyMatrix4(him.matrixWorld);
        q.copy(body.turns[body.index("hand_" + letter)]).premultiply(him.quaternion);
        p.addScaledVector(spare3.copy(palms[side]).applyQuaternion(q), (1 - him.scale.x) * boule);
      };
      at("right", now.boule, "r");
      at("left", now.boule_g, "l");
      ball.position.copy(hand.right.p);
      return hand;
    },
    // `which`: his team, 0 or 1. `name`: who he is, among those who can show up.
    dress(which, name = "") {
      change(people.get(name));
      if (team === which) return;
      team = which;
      parts.polo.mesh.material.map = images["polo_couleur_" + teams[which].club];
      for (const name of ["polo", "chaussettes"]) parts[name].mesh.material.userData.own.dye.value.set(teams[which].colour);
    },
    // `turn`: how far the scenery has turned round, and its lamps with it. `held`: whether the boule is still in his hand.
    // `dark`: what is left of the light, for each colour.
    draw(cam, { turn, held, dark }) {
      suns.rotation.y = turn;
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
      ball.visible = held;
      draw(cam);
    },
    dispose() {
      gone = true;
      for (const [name, { mesh }] of Object.entries(parts)) {
        // The shapes of the others leave with his.
        for (const who of people.values()) for (const key in who?.shapes[name]) mesh.geometry.setAttribute(key + who.name, who.shapes[name][key]);
        mesh.geometry.dispose();
        mesh.material.dispose();
        mesh.customDepthMaterial?.dispose();
      }
      for (const t of used) t.dispose();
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
