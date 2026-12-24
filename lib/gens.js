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
  // Which way every fold and every wrinkle looks: the light follows them.
  relief = files + "relief.webp" + version,
  image = () => files + (small() ? "gens-2k.webp" : "gens.webp") + version;
// Metres from the camera where the figures get simpler.
export const steps = [9.5, 16];
export const levelAt = (d) => (d < steps[0] ? 0 : d < steps[1] ? 1 : 2);

export function preloadPeople() {
  for (const address of [image(), relief]) new Image().src = address;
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
function cloth(map, relief, air, where, dye) {
  const m = new T.MeshBasicMaterial({ map, alphaTest: 0.4, alphaToCoverage: true, side: T.DoubleSide }),
    color = (c) => ({ value: new T.Color(c ?? "#fff") });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      where: { value: where }, relief: { value: relief }, ground: { value: air.ground }, eye: { value: air.eye }, sun: { value: air.sun }, sunny: color(air.sunny), sky: color(air.sky), sand: color(air.sand),
      force: { value: new T.Vector3(...air.force) }, dyes: { value: [new T.Color(dye?.[0] ?? "#fff"), new T.Color(dye?.[1] ?? "#fff")] },
      dyed: { value: new T.Vector2(dye?.[0] ? 1 : 0, dye?.[1] ? 1 : 0) },
    });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float kind;\nuniform mat4 where;\nvarying vec3 vSpot, vWay;\nvarying mat3 vTurn;\nvarying float vKind;")
      .replace("#include <project_vertex>", `#include <project_vertex>
        vSpot = (where * vec4(transformed, 1.0)).xyz;
        vTurn = mat3(where) * mat3(skinMatrix);
        vWay = mat3(where) * objectNormal;
        vKind = kind;`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
        uniform sampler2D ground, relief;
        uniform vec3 eye, sun, sunny, sky, sand, force, dyes[2];
        uniform vec2 dyed;
        varying vec3 vSpot, vWay;
        varying mat3 vTurn;
        varying float vKind;`)
      .replace("#include <map_fragment>", `#include <map_fragment>
        float cut = vKind > 2.5 ? 0.0 : vKind > 1.5 ? dyed.y : vKind > 0.5 ? dyed.x : 0.0;
        if (cut > 0.0) {
          float grey = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
          diffuseColor.rgb = (vKind > 1.5 ? dyes[1] : dyes[0]) * min(1.25, 0.35 + 1.1 * grey);
        }
        bool skin = vKind > 2.5 && vKind < 3.5, hair = vKind > 3.5 && vKind < 4.5, eyeball = vKind > 4.5;
        vec3 way = normalize(vTurn * (texture2D(relief, vMapUv).xyz * 2.0 - 1.0));
        // The same holes in the leaves as on the ground, where this ray of sun would have landed.
        vec2 foot = vSpot.xz - sun.xz * (vSpot.y / sun.y);
        float open = smoothstep(0.16, 0.5, dot(texture2D(ground, vec2((foot.x + 20.0) / 40.0, (14.0 - foot.y) / 40.0)).rgb, vec3(0.34)));
        // In the shade the skin stays alive: less orange, a little brighter. The eyes too, or they would look empty.
        if (skin) diffuseColor.rgb = 1.12 * mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))), 0.14);
        if (eyeball) diffuseColor.rgb *= 1.6;
        float facing = dot(way, sun);
        // The sun goes a little way under the skin: red comes back last, past the edge of the shade.
        vec3 soft = skin ? vec3(0.42, 0.2, 0.14) : vec3(0.16);
        vec3 direct = max(vec3(0.0), (facing + soft) / (1.0 + soft)) * open;
        vec3 seen = normalize(eye - vSpot);
        float shine = max(0.0, dot(way, normalize(seen + sun))), edge = gl_FrontFacing ? pow(1.0 - max(0.0, dot(normalize(vWay), seen)), 3.0) : 0.0;
        diffuseColor.rgb *= sunny * force.x * direct + sky * force.y * (0.62 + 0.38 * way.y) + sand * force.z * (0.5 - 0.5 * way.y);
        // Against the light, a bright line runs along the figure.
        diffuseColor.rgb += sunny * (0.05 + diffuseColor.rgb) * open * 1.3 * edge * max(0.0, dot(-seen, sun) + 0.35);
        // Skin and hair shine a little, cloth catches light on its edges.
        if (skin) diffuseColor.rgb += sunny * open * 0.13 * pow(shine, 18.0) + sky * 0.05 * edge;
        else if (eyeball) diffuseColor.rgb += sky * 0.35 * pow(max(0.0, dot(reflect(-seen, way), normalize(vec3(0.3, 0.9, 0.5)))), 60.0);
        else if (hair) diffuseColor.rgb += sunny * diffuseColor.rgb * open * 0.7 * pow(shine, 12.0);
        else diffuseColor.rgb += sky * diffuseColor.rgb * 0.35 * edge;
        // Bright clothes keep their folds instead of burning out.
        diffuseColor.rgb = diffuseColor.rgb / (0.86 + 0.24 * diffuseColor.rgb);`);
  };
  m.customProgramCacheKey = () => "gens";
  return m;
}

const X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0), Z = new T.Vector3(0, 0, 1),
  twist = new T.Quaternion(), one = new T.Quaternion(), two = new T.Quaternion();

// The shadows of all of them, drawn once from the sun on a map of the ground, then laid on it. The leaves have already
// taken their share of the sun: a shadow only darkens the patches of light. Sharp at the feet, soft at the head.
// Only where people stand: near the player, the ground fills the screen and would cost for nothing.
const patch = { x: 6, near: 4.4, far: 14 }; // metres
function shades(air) {
  const middle = new T.Vector4(0, -(patch.near + patch.far) / 2, patch.x, (patch.far - patch.near) / 2),
    target = new T.WebGLRenderTarget(640, 640, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }),
    caster = (where) => new T.ShaderMaterial({
      uniforms: { where: { value: where }, sun: { value: air.sun }, middle: { value: middle } },
      side: T.DoubleSide, depthTest: false, depthWrite: false, blending: T.NoBlending,
      vertexShader: `#include <common>
        #include <skinning_pars_vertex>
        uniform mat4 where;
        uniform vec3 sun;
        uniform vec4 middle;
        varying float high;
        void main() {
          #include <skinbase_vertex>
          #include <begin_vertex>
          #include <skinning_vertex>
          vec3 spot = (where * vec4(transformed, 1.0)).xyz;
          high = spot.y;
          vec2 foot = spot.xz - sun.xz * (spot.y / sun.y);
          gl_Position = vec4((foot - middle.xy) / middle.zw, 0.0, 1.0);
        }`,
      fragmentShader: "varying float high;\nvoid main() { gl_FragColor = vec4(1.0, high / 2.0, 0.0, 1.0); }",
    }),
    floor = new T.Mesh(new T.PlaneGeometry(2 * middle.z, 2 * middle.w), new T.ShaderMaterial({
      uniforms: { map: { value: target.texture }, ground: { value: air.ground }, middle: { value: middle } },
      transparent: true, depthWrite: false,
      vertexShader: `varying vec2 spot;
        void main() {
          vec4 p = modelMatrix * vec4(position, 1.0);
          spot = position.xy;
          gl_Position = projectionMatrix * viewMatrix * p;
        }`,
      fragmentShader: `uniform sampler2D map, ground;
        uniform vec4 middle;
        varying vec2 spot;
        void main() {
          vec2 at = vec2(spot.x, -spot.y) / middle.zw * 0.5 + 0.5, foot = vec2(spot.x, -spot.y) + middle.xy;
          vec4 wide = textureLod(map, at, 3.0);
          if (wide.r < 0.004) discard;
          float high = wide.g / max(wide.r, 0.02) * 2.0;
          float shade = textureLod(map, at, 0.4 + 1.4 * high).r;
          float open = smoothstep(0.12, 0.45, dot(texture2D(ground, vec2((foot.x + 20.0) / 40.0, (14.0 - foot.y) / 40.0)).rgb, vec3(0.34)));
          gl_FragColor = vec4(0.09, 0.055, 0.045, shade * (0.1 + 0.5 * open));
          #include <colorspace_fragment>
        }`,
    }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(middle.x, 0.004, middle.y);
  floor.renderOrder = -1;
  floor.layers.enable(1); // with the floor of the court: see `startAt` in lib/court.js
  const eye = new T.Camera();
  eye.layers.set(2);
  return {
    floor, caster,
    draw(engine, group) {
      const before = engine.getRenderTarget();
      engine.setRenderTarget(target);
      engine.clear();
      engine.render(group, eye);
      engine.setRenderTarget(before);
    },
    dispose() { target.dispose(); },
  };
}

const drinks = (held) => held === "pastis" || held === "rose";
// Slow habits of each person, always the same: see `gesture`.
function habits(p, i, [held, hand]) {
  const part = (k) => { const v = Math.sin((i + 1) * 12.9898 * k) * 43758.5453; return v - Math.floor(v); };
  return { ...p, phase: part(1) * 2 * Math.PI, speed: 0.75 + 0.4 * part(2), delay: 0.07 + 0.42 * part(3), habit: Math.floor(4 * part(4)), seat: p.high,
    // The hand that gestures: the one that holds the glass if there is one, else the free one.
    hand: drinks(held) ? (hand === "l" ? 1 : -1) : hand ? (hand === "l" ? -1 : 1) : part(5) < 0.4 ? -1 : 1,
    item: drinks(held) ? "beer" : held || p.busy ? "sandwich" : null };
}

function person(who, p, i, shapes, maps, air, shadows) {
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
    m = cloth(...maps, air, root.matrix, p.dye),
    levels = who.shapes.map((g) => {
      const mesh = new T.SkinnedMesh(g, m);
      mesh.boundingSphere = new T.Sphere(new T.Vector3(0, who.tall / 2, 0), who.tall * 0.62);
      mesh.bind(skeleton, new T.Matrix4());
      root.add(mesh);
      return mesh;
    }),
    // Its shadow, from its simplest shape. Behind the barriers, nobody would see it.
    dark = p.high === undefined && p.z > 0 && shadows.caster(root.matrix),
    at = (name) => shapes.bones.indexOf(name),
    spine = [at("spine_02"), at("spine_03")],
    [neck, head] = [at("neck_01"), at("head")],
    arms = Object.fromEntries(["l", "r"].map((side) => [side, ["clavicle_", "upperarm_", "lowerarm_", "hand_"].map((b) => at(b + side))])),
    { applaudit1: shut, applaudit2: open, bravo, tempe, boit } = who.poses,
    [held, holder] = who.holds,
    // Two hands on a stick, or a phone that films: these arms do nothing else.
    free = ["l", "r"].filter((side) => held !== "canne" && side !== holder),
    own = habits(p, i, who.holds),
    s = {};
  if (dark) {
    const cast = new T.SkinnedMesh(who.shapes[2], dark);
    cast.frustumCulled = false;
    cast.layers.set(2);
    cast.bind(skeleton, new T.Matrix4());
    root.add(cast);
  }
  const add = (k, axis, angle) => bones[k].quaternion.multiply(twist.setFromAxisAngle(axis, angle));
  // Brings an arm towards another attitude, `k` from 0 to 1.
  const reach = (side, pose, k) => {
    if (k > 0.01) for (const b of arms[side]) bones[b].quaternion.slerp(one.fromArray(pose.q, 4 * b), k);
  };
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
      if (s.clap > 0.01 && free.length === 2)
        for (const k of [...arms.l, ...arms.r]) {
          one.fromArray(shut.q, 4 * k).slerp(two.fromArray(open.q, 4 * k), Math.min(1, (s.gap - 0.02) / 0.092));
          bones[k].quaternion.slerp(one, s.clap);
        }
      const side = own.hand > 0 ? "l" : "r";
      for (const arm of free) {
        // One in four raises a single arm.
        reach(arm, bravo, s.cheer * (own.habit === 3 && arm !== side ? 0.15 : 1));
        if (s.cheer > 0.01) add(arms[arm][1], Z, s.wave * 2);
      }
      if (free.includes(side)) reach(side, tempe, s.temple);
      if (drinks(held)) {
        reach(holder, boit, s.sip);
        reach(holder, bravo, s.toast * 0.55);
      }
      if (held === "eventail") add(arms[holder][3], Y, state.calm ? 0 : 0.28 * Math.sin(state.time * 6.5));
    },
    dispose() { skeleton.dispose(); m.dispose(); if (dark) dark.dispose(); },
  };
}

export function createPeople(site, redraw, engine) {
  const mesh = new T.Group(),
    crowd = [],
    loader = new T.TextureLoader(),
    picture = (address) => {
      const t = loader.load(address, redraw);
      t.colorSpace = T.SRGBColorSpace;
      return t;
    },
    air = { ...site.air, ground: picture(site.air.ground), sun: new T.Vector3(...site.air.sun).normalize(), eye: new T.Vector3() };
  const shadows = shades(air);
  mesh.add(shadows.floor);
  let loaded = false, odd = false;
  Promise.all([openPack(files + "gens.bin" + version), loader.loadAsync(image()), loader.loadAsync(relief)]).then(([shapes, map, folds]) => {
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    const known = site.people.filter((p) => shapes.head.people[p.who]);
    for (const name of new Set(known.map((p) => p.who))) {
      const who = shapes.head.people[name];
      who.shapes = who.levels.map((part) => figure(shapes, part));
    }
    known.forEach((p, i) => {
      const one = person(shapes.head.people[p.who], p, i, shapes.head, [map, folds], air, shadows);
      crowd.push(one);
      mesh.add(one.root);
    });
    loaded = true;
    redraw();
  });
  const frustum = new T.Frustum(), matrix = new T.Matrix4(), { eye } = air;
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
      // One picture out of two is enough: they move slowly.
      if (loaded && (odd = !odd)) shadows.draw(engine, mesh);
    },
    dispose() {
      air.ground.dispose();
      shadows.dispose();
      crowd.forEach((one) => one.dispose());
    },
  };
}
