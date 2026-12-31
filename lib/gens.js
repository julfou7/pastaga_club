// The people around the court, made by art/public. Everyone shares one picture, with three levels of detail, and those
// who have the same shape are drawn in one go: full stands cost little more than a few rows.
// A site lists who stands where (`people`), in the clothes of which place (`wear`), and says what light falls on them:
//   air.ground, air.corner   picture of the light on the ground, how far left and behind it starts, its width
//   air.gap                  how bright that picture is in the shade, then in the sun
//   air.sun, sunny, sky, sand, force   way to the sun, colours and strengths of the sun, the sky and the ground
//   air.back                 second lamp, at night: `way`, `color`
//   air.stands               sun on those who sit in the stands, 0 to 1: the ground under them says nothing about it
//   air.shade, air.patch     strength of their shadows, and where to draw them
// Described in docs/MISE-EN-SCENE.md.
import * as T from "three";
import { openPack } from "./pack.mjs";
import { fetched } from "./scenery.js";
import { gesture } from "./supporters.js";

// `versions` change with the files: phones keep them for a year (public/_headers).
const files = "/gens/",
  versions = { gens: 4, marseille: 5 },
  version = (wear) => "?v=" + versions[wear],
  // Smaller picture on phones: their screen shows no more, and their memory is short.
  small = () => Math.min(screen.width, screen.height) < 700,
  // Which way every fold and every wrinkle looks: the light follows them.
  relief = (wear) => files + wear + "-relief.webp" + version(wear),
  image = (wear) => files + wear + (small() ? "-2k.webp" : ".webp") + version(wear),
  shapesOf = (wear) => files + wear + ".bin" + version(wear);
// Metres from the camera where the figures get simpler.
export const steps = [9.5, 16];
// A camera that zooms brings people closer than their distance says. `lens`: half of what it sees at one metre.
const usual = 0.4;
export const nearness = (d, lens) => d * Math.min(1, lens / usual);
export const levelAt = (d, [near, far] = steps) => (d < near ? 0 : d < far ? 1 : 2);

export function preloadPeople(wear = "gens") {
  return Promise.all([image(wear), relief(wear), shapesOf(wear)].map(fetched));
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
// `top` and `low`: colours of the two halves, to dress two people differently from the same clothes.
function cloth(map, relief, air) {
  const m = new T.MeshBasicMaterial({ map, alphaTest: 0.4, alphaToCoverage: true, side: T.DoubleSide }),
    color = (c) => ({ value: new T.Color(c ?? "#fff") });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      relief: { value: relief }, ground: { value: air.ground }, corner: { value: air.corner }, gap: { value: air.gap }, eye: { value: air.eye },
      sun: { value: air.sun }, sunny: color(air.sunny), sky: color(air.sky), sand: color(air.sand), force: { value: new T.Vector3(...air.force) },
      behind: { value: new T.Vector3(...(air.back?.way ?? [0, 1, 0])).normalize() }, lamp: color(air.back?.color ?? "#000"),
    });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float kind;\nattribute vec2 slot;\nattribute vec4 top, low;\nvarying vec3 vSpot, vWay;\nvarying mat3 vTurn;\nvarying float vKind, vLit;\nvarying vec4 vDye;")
      .replace("#include <skinbase_vertex>", ownBones)
      .replace("#include <project_vertex>", `#include <project_vertex>
        vSpot = transformed;
        vTurn = mat3(skinMatrix);
        vWay = objectNormal;
        vKind = kind;
        vLit = slot.y;
        vDye = kind > 2.5 ? vec4(0.0) : kind > 1.5 ? low : kind > 0.5 ? top : vec4(0.0);`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
        uniform sampler2D ground, relief;
        uniform vec3 eye, sun, sunny, sky, sand, force, behind, lamp;
        uniform vec3 corner;
        uniform vec2 gap;
        varying vec3 vSpot, vWay;
        varying mat3 vTurn;
        varying float vKind, vLit;
        varying vec4 vDye;`)
      .replace("#include <map_fragment>", `#include <map_fragment>
        if (vDye.a > 0.5) {
          float grey = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
          diffuseColor.rgb = vDye.rgb * min(1.25, 0.35 + 1.1 * grey);
        }
        bool skin = vKind > 2.5 && vKind < 3.5, hair = vKind > 3.5 && vKind < 4.5, eyeball = vKind > 4.5;
        vec3 way = normalize(vTurn * (texture2D(relief, vMapUv).xyz * 2.0 - 1.0));
        // The same holes in the leaves as on the ground, where this ray of sun would have landed.
        vec2 foot = vSpot.xz - sun.xz * (vSpot.y / sun.y);
        float open = max(vLit, smoothstep(gap.x, gap.y, dot(texture2D(ground, (vec2(foot.x, -foot.y) + corner.xy) / corner.z).rgb, vec3(0.34))));
        // In the shade the skin stays alive: less orange, a little brighter. The eyes too, or they would look empty.
        if (skin) diffuseColor.rgb = 1.12 * mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))), 0.14);
        if (eyeball) diffuseColor.rgb *= 1.6;
        float facing = dot(way, sun);
        // The sun goes a little way under the skin: red comes back last, past the edge of the shade.
        vec3 soft = skin ? vec3(0.42, 0.2, 0.14) : vec3(0.16);
        vec3 direct = max(vec3(0.0), (facing + soft) / (1.0 + soft)) * open;
        vec3 seen = normalize(eye - vSpot);
        float shine = max(0.0, dot(way, normalize(seen + sun))), edge = gl_FrontFacing ? pow(1.0 - clamp(dot(normalize(vWay), seen), 0.0, 1.0), 3.0) : 0.0;
        diffuseColor.rgb *= sunny * force.x * direct + sky * force.y * (0.62 + 0.38 * way.y) + sand * force.z * (0.5 - 0.5 * way.y)
          + lamp * max(vec3(0.0), (dot(way, behind) + soft) / (1.0 + soft));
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

// One skeleton holds the bones of everybody: `slot` says where those of this person start.
const ownBones = T.ShaderChunk.skinbase_vertex.replaceAll("skinIndex.", "slot.x + skinIndex.");

const X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0), Z = new T.Vector3(0, 0, 1),
  twist = new T.Quaternion(), one = new T.Quaternion(), two = new T.Quaternion();

// The shadows of all of them, drawn once from the sun on a map of the ground, then laid on it. The leaves have already
// taken their share of the sun: a shadow only darkens the patches of light. Sharp at the feet, soft at the head.
// Only where people stand: near the player, the ground fills the screen and would cost for nothing.
const around = { x: 6, near: 4.4, far: 14 }; // metres
function shades(air) {
  const patch = air.patch ?? around,
    middle = new T.Vector4(0, -(patch.near + patch.far) / 2, patch.x, (patch.far - patch.near) / 2),
    target = new T.WebGLRenderTarget(640, 640, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }),
    caster = new T.ShaderMaterial({
      uniforms: { sun: { value: air.sun }, middle: { value: middle } },
      side: T.DoubleSide, depthTest: false, depthWrite: false, blending: T.NoBlending,
      vertexShader: `#include <common>
        #include <skinning_pars_vertex>
        attribute vec2 slot;
        uniform vec3 sun;
        uniform vec4 middle;
        varying float high;
        void main() {
          ${ownBones}
          #include <begin_vertex>
          #include <skinning_vertex>
          high = transformed.y;
          vec2 foot = transformed.xz - sun.xz * (high / sun.y);
          gl_Position = vec4((foot - middle.xy) / middle.zw, 0.0, 1.0);
        }`,
      fragmentShader: "varying float high;\nvoid main() { gl_FragColor = vec4(1.0, high / 2.0, 0.0, 1.0); }",
    }),
    floor = new T.Mesh(new T.PlaneGeometry(2 * middle.z, 2 * middle.w), new T.ShaderMaterial({
      uniforms: { map: { value: target.texture }, ground: { value: air.ground }, corner: { value: air.corner }, gap: { value: air.gap }, force: { value: air.shade ?? 1 }, middle: { value: middle } },
      transparent: true, depthWrite: false,
      vertexShader: `varying vec2 spot;
        void main() {
          vec4 p = modelMatrix * vec4(position, 1.0);
          spot = position.xy;
          gl_Position = projectionMatrix * viewMatrix * p;
        }`,
      fragmentShader: `uniform sampler2D map, ground;
        uniform vec4 middle;
        uniform vec3 corner;
        uniform vec2 gap;
        uniform float force;
        varying vec2 spot;
        void main() {
          vec2 at = vec2(spot.x, -spot.y) / middle.zw * 0.5 + 0.5, foot = vec2(spot.x, -spot.y) + middle.xy;
          vec4 wide = textureLod(map, at, 3.0);
          if (wide.r < 0.004) discard;
          float high = wide.g / max(wide.r, 0.02) * 2.0;
          float shade = textureLod(map, at, 0.4 + 1.4 * high).r;
          float open = smoothstep(gap.x * 0.75, gap.y * 0.9, dot(texture2D(ground, (vec2(foot.x, -foot.y) + corner.xy) / corner.z).rgb, vec3(0.34)));
          gl_FragColor = vec4(0.09, 0.055, 0.045, shade * force * (0.1 + 0.5 * open));
          #include <colorspace_fragment>
        }`,
    }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(middle.x, 0.004, middle.y);
  floor.renderOrder = -1;
  floor.layers.enable(1); // with the floor of the court: see `drawFrom` in lib/cameras.mjs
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
    dispose() { target.dispose(); caster.dispose(); floor.material.dispose(); floor.geometry.dispose(); },
  };
}

const drinks = (held) => held === "pastis" || held === "rose";
// Slow habits of each person, always the same: see `gesture`.
export function habits(p, i, [held, hand]) {
  const part = (k) => { const v = Math.sin((i + 1) * 12.9898 * k) * 43758.5453; return v - Math.floor(v); };
  return { ...p, phase: part(1) * 2 * Math.PI, speed: 0.75 + 0.4 * part(2), delay: 0.07 + 0.42 * part(3), habit: Math.floor(4 * part(4)), seat: p.high,
    // The hand that gestures: the one that holds the glass if there is one, else the free one.
    hand: drinks(held) ? (hand === "l" ? 1 : -1) : hand ? (hand === "l" ? -1 : 1) : part(5) < 0.4 ? -1 : 1,
    item: drinks(held) ? "beer" : held || p.busy ? "sandwich" : null };
}

// All the bones, in one picture for the graphics card. Only those who moved are written again.
class Bones extends T.Skeleton {
  constructor(people) {
    super(people.flatMap((one) => one.bones), people.flatMap((one) => one.rest));
    this.computeBoneTexture();
  }
  update() {}
  write(from, count) {
    for (let k = from; k < from + count; k++) moved.multiplyMatrices(this.bones[k].matrixWorld, this.boneInverses[k]).toArray(this.boneMatrices, 16 * k);
    this.boneTexture.needsUpdate = true;
  }
}
const moved = new T.Matrix4(), still = new T.Matrix4();

// Everyone who has the same shape at the same level of detail, drawn together. `limit`: how many at most.
function batch(shape, material, skeleton, limit) {
  const g = new T.InstancedBufferGeometry().copy(shape),
    rows = { slot: 2, top: 4, low: 4 },
    list = [];
  for (const [name, size] of Object.entries(rows)) g.setAttribute(name, new T.InstancedBufferAttribute(new Float32Array(size * limit), size).setUsage(T.DynamicDrawUsage));
  const mesh = new T.SkinnedMesh(g, material);
  mesh.bindMode = T.DetachedBindMode;
  mesh.bind(skeleton, still);
  mesh.frustumCulled = false;
  let shown = "";
  return {
    mesh, list,
    // Sends who is in the list, if it has changed.
    send() {
      const key = list.map((one) => one.first).join();
      mesh.visible = list.length > 0;
      g.instanceCount = list.length;
      if (key === shown) return;
      shown = key;
      list.forEach((one, i) => {
        for (const [name, size] of Object.entries(rows)) g.attributes[name].array.set(one[name], size * i);
      });
      for (const name of Object.keys(rows)) g.attributes[name].needsUpdate = true;
    },
    dispose() { g.dispose(); },
  };
}

function person(who, p, i, shapes, air) {
  const root = new T.Group(),
    joints = who.joints.map((q) => new T.Vector3(...q)),
    pose = who.poses[p.pose ?? "soi"] ?? who.poses.soi,
    bones = joints.map(() => new T.Bone()),
    parents = shapes.parents,
    turns = bones.map((_, k) => new T.Quaternion().fromArray(pose.q, 4 * k)),
    // Chairs and sticks stay on the ground: they follow a last bone, which never moves.
    fixed = new T.Bone();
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
  root.add(fixed);
  const color = (c) => (c ? [...new T.Color(c).toArray(), 1] : [0, 0, 0, 0]),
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
  const add = (k, axis, angle) => bones[k].quaternion.multiply(twist.setFromAxisAngle(axis, angle));
  // Brings an arm towards another attitude, `k` from 0 to 1.
  const reach = (side, pose, k) => {
    if (k > 0.01) for (const b of arms[side]) bones[b].quaternion.slerp(one.fromArray(pose.q, 4 * b), k);
  };
  return {
    bones: [...bones, fixed],
    rest: [...joints.map((q) => new T.Matrix4().makeTranslation(-q.x, -q.y, -q.z)), new T.Matrix4()],
    first: i * (bones.length + 1),
    slot: [i * (bones.length + 1), p.high === undefined ? 0 : air.stands],
    top: color(p.dye?.[0]),
    low: color(p.dye?.[1]),
    // Behind the barriers and in the shade of the stands, nobody would see their shadow.
    casts: ((p.high ?? 0) < 0.2 || air.stands > 0) && p.z > 0,
    who: p.who,
    sphere: new T.Sphere(new T.Vector3(p.x, (p.high ?? 0) + who.tall / 2, -p.z), who.tall * 0.62),
    update(state) {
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
      root.updateMatrixWorld(true);
    },
  };
}

export function createPeople(site, redraw, engine) {
  const mesh = new T.Group(),
    wear = site.wear ?? "gens",
    loader = new T.TextureLoader(),
    ground = loader.load(site.air.ground, redraw),
    { corner = [20, 14, 40], gap = [0.16, 0.5], stands = 0 } = site.air,
    air = { ...site.air, ground, stands, corner: new T.Vector3(...corner), gap: new T.Vector2(...gap), sun: new T.Vector3(...site.air.sun).normalize(), eye: new T.Vector3() },
    shadows = shades(air),
    trash = [ground, shadows];
  ground.colorSpace = T.SRGBColorSpace;
  mesh.add(shadows.floor);
  let crowd = [], batches = new Map(), bones, gone = false, tick = 0, mood;
  Promise.all([openPack(shapesOf(wear)), loader.loadAsync(image(wear)), loader.loadAsync(relief(wear))]).then(([shapes, map, folds]) => {
    trash.push(map, folds);
    if (gone) return trash.forEach((one) => one.dispose());
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    const known = site.people.filter((p) => shapes.head.people[p.who]),
      m = cloth(map, folds, air);
    crowd = known.map((p, i) => person(shapes.head.people[p.who], p, i, shapes.head, air));
    bones = new Bones(crowd);
    trash.push(m, bones);
    for (const name of new Set(known.map((p) => p.who))) {
      const limit = known.filter((p) => p.who === name).length,
        forms = shapes.head.people[name].levels.map((part) => figure(shapes, part)),
        levels = forms.map((g) => batch(g, m, bones, limit)),
        dark = batch(forms[2], shadows.caster, bones, limit);
      dark.mesh.layers.set(2);
      batches.set(name, { levels, dark });
      trash.push(...forms, ...levels, dark);
      mesh.add(...levels.map((one) => one.mesh), dark.mesh);
    }
    redraw();
  });
  const frustum = new T.Frustum(), matrix = new T.Matrix4(), { eye } = air;
  return {
    mesh,
    // For whatever else the sun lights through the leaves.
    light: { ground, corner: air.corner, gap: air.gap },
    ready: () => crowd.length > 0,
    update(cam, state) {
      if (!crowd.length) return;
      tick++;
      // Nobody is left with their hands in the air: this picture may be the last one before a gauge.
      const turned = mood !== state.mood;
      mood = state.mood;
      mesh.updateWorldMatrix(true, false);
      mesh.worldToLocal(eye.copy(cam.position));
      frustum.setFromProjectionMatrix(matrix.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(mesh.matrixWorld));
      for (const { levels, dark } of batches.values()) for (const one of [...levels, dark]) one.list.length = 0;
      crowd.forEach((one, i) => {
        const seen = frustum.intersectsSphere(one.sphere),
          level = levelAt(nearness(eye.distanceTo(one.sphere.center), 1 / cam.projectionMatrix.elements[5]), site.steps),
          { levels, dark } = batches.get(one.who);
        // Far away, one picture out of two is enough, except for hands that clap: they would jerk.
        if (seen && (level < 2 || state.share != null || !one.shown || turned || state.calm || (tick + i) % 2)) {
          one.update(state);
          bones.write(one.first, one.bones.length);
        }
        one.shown = seen;
        if (!seen) return;
        levels[level].list.push(one);
        if (one.casts) dark.list.push(one);
      });
      for (const { levels, dark } of batches.values()) for (const one of [...levels, dark]) one.send();
      // They move slowly: their shadows too. `steady`: not at all, or one picture out of two would come later than the others.
      if (tick % 2 && !state.steady) shadows.draw(engine, mesh);
    },
    dispose() {
      gone = true;
      trash.forEach((one) => one.dispose());
    },
  };
}
