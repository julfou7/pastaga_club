// The people around the court, made by art/public. Everyone shares one picture and one skeleton plan, with three
// levels of detail. A site lists who stands where (`people`) and says what light falls on them (`air`).
// Described in docs/MISE-EN-SCENE.md.
import * as T from "three";
import { openPack } from "./pack.mjs";
import { gesture } from "./supporters.js";

// `version` changes with the files: phones keep them for a year (public/_headers).
const files = "/gens/",
  version = "?v=1",
  // Smaller picture on phones: their screen shows no more, and their memory is short.
  small = () => Math.min(screen.width, screen.height) < 700,
  image = () => files + (small() ? "gens-2k.webp" : "gens.webp") + version;
// Metres from the camera where the figures get simpler.
export const steps = [9.5, 16];
export const levelAt = (d) => (d < steps[0] ? 0 : d < steps[1] ? 1 : 2);

export function preloadPeople() {
  new Image().src = image();
  fetch(files + "gens.bin" + version).catch(() => {});
}

function figure({ list }, part) {
  const g = new T.BufferGeometry(),
    p = list(part.p),
    size = p.length / 3,
    points = new Float32Array(p.length),
    raw = list(part.n),
    normals = new Int8Array(size * 4),
    kinds = new Float32Array(size);
  for (let i = 0; i < p.length; i++) points[i] = part.from[i % 3] + (p[i] / 65535) * part.span[i % 3];
  for (let i = 0; i < size; i++) {
    for (let k = 0; k < 3; k++) normals[4 * i + k] = raw[4 * i + k];
    kinds[i] = raw[4 * i + 3];
  }
  g.setAttribute("position", new T.BufferAttribute(points, 3));
  g.setAttribute("normal", new T.BufferAttribute(normals, 4, true));
  g.setAttribute("uv", new T.BufferAttribute(list(part.uv), 2, true));
  g.setAttribute("skinIndex", new T.BufferAttribute(list(part.j), 4));
  g.setAttribute("skinWeight", new T.BufferAttribute(list(part.w), 4, true));
  g.setAttribute("kind", new T.BufferAttribute(kinds, 1));
  g.setIndex(new T.BufferAttribute(list(part.i), 1));
  return g;
}

// Light of the open air on a figure: the sun, broken by the leaves as on the ground, the sky and the sand.
// `dye`: colours of the top and of the lower half, to dress two people differently from the same clothes.
function cloth(map, air, where, dye) {
  const m = new T.MeshBasicMaterial({ map, alphaTest: 0.45, side: T.DoubleSide }),
    color = (c) => ({ value: new T.Color(c ?? "#fff") });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      where: { value: where }, ground: { value: air.ground }, sun: { value: air.sun }, sunny: color(air.sunny), sky: color(air.sky), sand: color(air.sand),
      force: { value: new T.Vector3(...air.force) }, dyes: { value: [new T.Color(dye?.[0] ?? "#fff"), new T.Color(dye?.[1] ?? "#fff")] },
      dyed: { value: new T.Vector2(dye?.[0] ? 1 : 0, dye?.[1] ? 1 : 0) },
    });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float kind;\nuniform mat4 where;\nvarying vec3 vSpot, vWay;\nvarying float vKind;")
      .replace("#include <project_vertex>", `#include <project_vertex>
        vSpot = (where * vec4(transformed, 1.0)).xyz;
        vWay = mat3(where) * objectNormal;
        vKind = kind;`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
        uniform sampler2D ground;
        uniform vec3 sun, sunny, sky, sand, force, dyes[2];
        uniform vec2 dyed;
        varying vec3 vSpot, vWay;
        varying float vKind;`)
      .replace("#include <map_fragment>", `#include <map_fragment>
        float cut = vKind > 1.5 ? dyed.y : vKind > 0.5 ? dyed.x : 0.0;
        if (cut > 0.0) {
          float grey = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
          diffuseColor.rgb = (vKind > 1.5 ? dyes[1] : dyes[0]) * min(1.25, 0.35 + 1.1 * grey);
        }
        vec3 way = normalize(vWay) * (gl_FrontFacing ? 1.0 : -1.0);
        // The same holes in the leaves as on the ground, where this ray of sun would have landed.
        vec2 foot = vSpot.xz - sun.xz * (vSpot.y / sun.y);
        float open = smoothstep(0.16, 0.5, dot(texture2D(ground, vec2((foot.x + 20.0) / 40.0, (14.0 - foot.y) / 40.0)).rgb, vec3(0.34)));
        float direct = max(0.0, (dot(way, sun) + 0.18) / 1.18) * open;
        diffuseColor.rgb *= sunny * force.x * direct + sky * force.y * (0.62 + 0.38 * way.y) + sand * force.z * (0.5 - 0.5 * way.y);
        // Bright clothes keep their folds instead of burning out.
        diffuseColor.rgb = diffuseColor.rgb / (0.86 + 0.24 * diffuseColor.rgb);`);
  };
  m.customProgramCacheKey = () => "gens";
  return m;
}

const X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0), Z = new T.Vector3(0, 0, 1),
  twist = new T.Quaternion(), one = new T.Quaternion(), two = new T.Quaternion();

// Slow habits of each person, always the same: see `gesture`.
function habits(p, i) {
  const part = (k) => { const v = Math.sin((i + 1) * 12.9898 * k) * 43758.5453; return v - Math.floor(v); };
  return { ...p, phase: part(1) * 2 * Math.PI, speed: 0.75 + 0.4 * part(2), delay: 0.07 + 0.42 * part(3), habit: Math.floor(4 * part(4)), hand: part(5) < 0.4 ? -1 : 1, seat: p.high, item: null };
}

function person(who, p, i, shapes, map, air) {
  const root = new T.Group(),
    joints = who.joints.map((q) => new T.Vector3(...q)),
    pose = who.poses[p.pose ?? "soi"] ?? who.poses.soi,
    bones = joints.map(() => new T.Bone()),
    parents = shapes.parents,
    turns = bones.map((_, k) => new T.Quaternion().fromArray(pose.q, 4 * k)),
    // Chairs and sticks stay on the ground: they follow a last bone, which never moves.
    still = new T.Bone();
  root.position.set(p.x, p.high ?? 0, -p.z);
  root.rotation.y = p.yaw;
  root.updateMatrix();
  bones.forEach((b, k) => {
    b.position.copy(joints[k]);
    if (parents[k] >= 0) {
      b.position.sub(joints[parents[k]]);
      bones[parents[k]].add(b);
    } else {
      b.position.add(new T.Vector3(...pose.at));
      root.add(b);
    }
  });
  root.add(still);
  const skeleton = new T.Skeleton([...bones, still], [...joints.map((q) => new T.Matrix4().makeTranslation(-q.x, -q.y, -q.z)), new T.Matrix4()]),
    m = cloth(map, air, root.matrix, p.dye),
    levels = who.shapes.map((g) => {
      const mesh = new T.SkinnedMesh(g, m);
      mesh.boundingSphere = new T.Sphere(new T.Vector3(0, who.tall / 2, 0), who.tall * 0.62);
      mesh.bind(skeleton, new T.Matrix4());
      root.add(mesh);
      return mesh;
    }),
    at = (name) => shapes.bones.indexOf(name),
    spine = [at("spine_02"), at("spine_03")],
    [neck, head] = [at("neck_01"), at("head")],
    arms = shapes.bones.flatMap((b, k) => (/^(clavicle|upperarm|lowerarm|hand)/.test(b) ? [k] : [])),
    [shut, open] = ["applaudit1", "applaudit2"].map((k) => who.poses[k]),
    own = habits(p, i),
    s = {};
  const add = (k, axis, angle) => bones[k].quaternion.multiply(twist.setFromAxisAngle(axis, angle));
  return {
    root,
    sphere: new T.Sphere(new T.Vector3(p.x, (p.high ?? 0) + who.tall / 2, -p.z), who.tall * 0.62),
    update(state, level) {
      levels.forEach((mesh, k) => (mesh.visible = k === level));
      gesture(own, state, s);
      bones.forEach((b, k) => b.quaternion.copy(turns[k]));
      const lean = (s.lean - (p.high !== undefined ? 0.1 : 0.014)) * 0.5;
      for (const k of spine) {
        add(k, X, lean + s.breath * 0.8);
        add(k, Y, s.turn * 0.14);
        add(k, Z, s.roll * 0.35);
      }
      add(neck, Y, s.turn * 0.3);
      add(head, Y, s.turn * 0.42);
      add(head, X, s.nod * 0.8);
      // A glass or a fan in the hand: no clapping.
      if (s.clap > 0.01 && shut && !p.busy)
        for (const k of arms) {
          one.fromArray(shut.q, 4 * k).slerp(two.fromArray(open.q, 4 * k), Math.min(1, (s.gap - 0.02) / 0.092));
          bones[k].quaternion.slerp(one, s.clap);
        }
    },
    dispose() { skeleton.dispose(); m.dispose(); },
  };
}

export function createPeople(site, redraw) {
  const mesh = new T.Group(),
    crowd = [],
    loader = new T.TextureLoader(),
    picture = (address) => {
      const t = loader.load(address, redraw);
      t.colorSpace = T.SRGBColorSpace;
      return t;
    },
    air = { ...site.air, ground: picture(site.air.ground), sun: new T.Vector3(...site.air.sun).normalize() };
  let loaded = false;
  Promise.all([openPack(files + "gens.bin" + version), loader.loadAsync(image())]).then(([shapes, map]) => {
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    const known = site.people.filter((p) => shapes.head.people[p.who]);
    for (const name of new Set(known.map((p) => p.who))) {
      const who = shapes.head.people[name];
      who.shapes = who.levels.map((part) => figure(shapes, part));
    }
    known.forEach((p, i) => {
      const one = person(shapes.head.people[p.who], p, i, shapes.head, map, air);
      crowd.push(one);
      mesh.add(one.root);
    });
    loaded = true;
    redraw();
  });
  const frustum = new T.Frustum(), matrix = new T.Matrix4(), eye = new T.Vector3();
  return {
    mesh,
    ready: () => loaded,
    update(cam, state) {
      mesh.updateWorldMatrix(true, false);
      mesh.worldToLocal(eye.copy(cam.position));
      frustum.setFromProjectionMatrix(matrix.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(mesh.matrixWorld));
      for (const one of crowd) {
        one.root.visible = frustum.intersectsSphere(one.sphere);
        if (one.root.visible) one.update(state, levelAt(eye.distanceTo(one.sphere.center)));
      }
    },
    dispose() {
      air.ground.dispose();
      crowd.forEach((one) => one.dispose());
    },
  };
}
