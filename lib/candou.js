// Scenery of the parc du Candou, in Carmaux, set up for a big contest. Described in docs/MISE-EN-SCENE.md.
// Positions are in metres on the court: x to the right, z from the first circle to the far line.
// The arcades stand beyond the far line, the pavilion behind the first circle. The whole park turns
// round with the teams (`turns`), so each end is seen every other mène.
import { scoreShown } from "./game.mjs";
import * as T from "three";
import { preloadPeople } from "./gens.js";
import { openPack } from "./pack.mjs";

const PI = Math.PI,
  tau = 2 * PI;
// Smaller pictures on phones: their screen shows no more, and their memory is short.
const small = () => Math.min(screen.width, screen.height) < 700,
  painted = ["troncs", "pavillon", "arcades"],
  sized = (name) => name + (small() ? "-2k.webp" : ".webp");
// Fetches the scenery ahead of the game, as soon as the park is chosen.
export function preload() {
  for (const name of [...painted.map(sized), "sol.webp", "sable.webp", "herbe.webp", "bois.webp", "feuilles.webp", "massifs.webp"])
    new Image().src = files + name + version;
  fetch(files + "parc.bin" + version).catch(() => {});
  preloadPeople();
}
// Outline of a leaf of plane tree: one half, then the other.
const side = [[0, 0], [0.2, -0.1], [0.42, 0.1], [0.27, 0.27], [0.52, 0.55], [0.24, 0.58], [0.13, 0.8], [0, 1]],
  planeLeaf = [...side, ...side.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
// Mean colour of the repeated pictures, on the screen's linear scale.
const means = { sand: [0.268, 0.311, 0.328], turf: [0.215, 0.2, 0.25] };
// The only stand: three rows, on one side of the arcades, so that the arches and the steps stay in sight.
const stand = { x: 3.05, count: 7, pitch: 0.6, z: 17.7, rows: 3, depth: 0.74, low: 0.42, rise: 0.36 };
const sitters = ["patrick", "nadia", "rene", "aminata", "marcel", "gerard", "leo", "sylvie", "bruno", "mei", "lucien"],
  tops = ["#d8d2c2", "#7c9a6a", "#b8584a", "#5b83a8", "#e0b75a", "#8a6f9a", "#4f6b6a", "#d99a7a"],
  bottoms = ["#5a6472", "#a3987c", "#3f4f66", "#7a6a55"];
const seats = Array.from({ length: stand.rows }, (_, row) =>
  Array.from({ length: stand.count }, (_, i) => [
    stand.x + i * stand.pitch, stand.z + row * stand.depth - 0.06, 0, stand.low + row * stand.rise, row,
  ])).flat().filter((_, i) => i % 6 !== 4);
// The same people as along the court, sitting, in other clothes: from that far, nobody can tell.
const stands = seats.map(([x, z, yaw, seat], i) => ({
  who: sitters[(i * 3 + (i >> 3)) % sitters.length], pose: "assis" + (1 + ((i * 5 + (i >> 2)) % 3)),
  x, z, yaw, high: seat - 0.44, busy: i % 7 === 3 || i % 7 === 4, dye: [tops[(i * 5) % tops.length], bottoms[(i * 3) % bottoms.length]],
}));

// The park is modelled in Blender, with its light already computed: see art/candou in docs/MISE-EN-SCENE.md.
// `version` changes with the files: phones keep them for a year (public/_headers).
const files = "/candou/",
  version = "?v=1";
async function meshes() {
  const { head, list } = await openPack(files + "parc.bin" + version);
  return Object.fromEntries(
    Object.entries(head).map(([name, part]) => {
      const geometry = new T.BufferGeometry();
      geometry.setAttribute("position", new T.BufferAttribute(list(part.p), 3, true));
      if (part.uv) geometry.setAttribute("uv", new T.BufferAttribute(list(part.uv), 2, true));
      if (part.i) geometry.setIndex(new T.BufferAttribute(list(part.i), 1));
      return [name, { ...part, geometry, points: list(part.p), own: part.own && list(part.own) }];
    }),
  );
}
// A ground whose light comes from one big picture, and whose grain comes from a small repeated one.
// `mean`: the grey of the small one that changes nothing.
function grained(map, grain, repeat, mean, strength) {
  const m = new T.MeshBasicMaterial({ map });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { grain: { value: grain } });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec2 place;\nvarying vec2 vPlace;")
      .replace("#include <uv_vertex>", "#include <uv_vertex>\nvPlace = place;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform sampler2D grain;\nvarying vec2 vPlace;")
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        vec3 fine = texture2D(grain, vPlace * vec2(${repeat.map((v) => v.toFixed(4))})).rgb / vec3(${mean.map((v) => v.toFixed(4))});
        diffuseColor.rgb *= mix(vec3(1.0), fine, ${strength.toFixed(3)});`,
      );
  };
  return m;
}
// The picture of the light covers 40 m, from 14 m before the first circle.
const lit = (x, z) => [(x + 20) / 40, (z + 14) / 40];
// Bunches of leaves, always turned towards the camera, each with its own light. They sway a little.
// `few`: a third less, slightly larger, for phones. They are stored in no order, so any part of them will do.
function crown(part, map, few) {
  const n = Math.round((part.points.length / 3) * (few ? 0.65 : 1)),
    g = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1)),
    wind = { value: 0 };
  g.instanceCount = n;
  g.setAttribute("spot", new T.InstancedBufferAttribute(part.points, 3, true));
  g.setAttribute("own", new T.InstancedBufferAttribute(part.own, 4, true));
  const m = new T.MeshBasicMaterial({ map, alphaTest: 0.4 });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      wind,
      from: { value: new T.Vector3(...part.at) },
      span: { value: new T.Vector3(...part.size) },
    });
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute vec3 spot;\nattribute vec4 own;\nuniform vec3 from, span;\nuniform float wind;\nvarying vec3 vLight;",
      )
      .replace(
        "#include <uv_vertex>",
        `#include <uv_vertex>
        float pick = floor(own.w * 3.99);
        vMapUv = 0.5 * (vec2(own.w * 7.0 - floor(own.w * 7.0) > 0.5 ? 1.0 - uv.x : uv.x, uv.y) + vec2(mod(pick, 2.0), floor(pick / 2.0)));
        // Sun through the leaves, then the light of the sky.
        vLight = vec3(1.5, 1.36, 0.75) * own.y + vec3(0.30, 0.42, 0.34) * own.z + vec3(0.05, 0.075, 0.05);`,
      )
      .replace(
        "#include <project_vertex>",
        `vec3 middle = from + spot * span;
        middle.xz += 0.035 * vec2(sin(wind * 0.9 + middle.x), cos(wind * 0.7 + middle.z)) * (0.6 + 0.4 * sin(wind * 0.31 + middle.x * 0.3));
        vec4 mvPosition = modelViewMatrix * vec4(middle, 1.0);
        float tilt = (own.w - 0.5) * 1.3 + 0.02 * sin(wind * 1.7 + middle.y * 3.0);
        mvPosition.xy += own.x * ${few ? "3.4" : "3.0"} * mat2(cos(tilt), sin(tilt), -sin(tilt), cos(tilt)) * position.xy;
        gl_Position = projectionMatrix * mvPosition;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vLight;")
      .replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.rgb *= vLight;");
  };
  const mesh = new T.Mesh(g, m);
  mesh.frustumCulled = false;
  return { mesh, wind };
}
// Dust in the sun: a ray under each hole of the leaves, found on the light of the ground, and a thin haze at the far
// end. They only add light, and leave the court clear near the player.
function dust(ground, air) {
  const rnd = (i, k) => { const v = Math.sin(i * 91.7 + k * 47.3) * 43758.5453; return v - Math.floor(v); },
    count = 70,
    g = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1)),
    foot = new Float32Array(count * 4),
    uniforms = {
      ground: { value: ground }, time: { value: 0 }, sun: { value: new T.Vector3(...air.sun).normalize() },
      tint: { value: new T.Color(air.sunny) }, eye: { value: new T.Vector3() },
    },
    common = { uniforms, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide };
  for (let i = 0; i < count; i++) foot.set([-9 + 18 * rnd(i, 1), 4 - 25 * rnd(i, 2), 0.35 + 0.75 * rnd(i, 3), rnd(i, 4)], 4 * i);
  g.setAttribute("foot", new T.InstancedBufferAttribute(foot, 4));
  g.instanceCount = count;
  const rays = new T.Mesh(g, new T.ShaderMaterial({
    ...common,
    vertexShader: `attribute vec4 foot;
      uniform sampler2D ground;
      uniform vec3 sun, eye;
      uniform float time;
      varying vec2 at;
      varying float force;
      void main() {
        at = uv;
        vec3 from = vec3(foot.x, 0.0, foot.y);
        float open = 0.0;
        for (int i = -1; i < 2; i++) open += dot(texture2D(ground, vec2((from.x + 0.25 * float(i) + 20.0) / 40.0, (14.0 - from.z) / 40.0)).rgb, vec3(0.111));
        force = smoothstep(0.2, 0.5, open) * smoothstep(5.0, 10.0, distance(eye, from)) * (0.7 + 0.3 * sin(time * 0.35 + foot.w * 40.0));
        vec3 side = normalize(cross(sun, eye - from));
        vec3 p = from + sun * (uv.y * 8.5) + side * position.x * foot.z * (force > 0.01 ? 1.0 : 0.0);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `uniform vec3 tint;
      varying vec2 at;
      varying float force;
      void main() {
        float across = sin(at.x * 3.14159), along = smoothstep(0.0, 0.12, at.y) * (1.0 - smoothstep(0.35, 1.0, at.y));
        gl_FragColor = vec4(tint * across * across * along * force * 0.2, 1.0);
      }`,
  }));
  rays.frustumCulled = false;
  const haze = [0, 1].flatMap((end) => [13.9, 16.9].map((z) => {
    const veil = new T.Mesh(new T.PlaneGeometry(44, 11), new T.ShaderMaterial({
      ...common,
      vertexShader: "varying vec2 at;\nvoid main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 tint;
        varying vec2 at;
        void main() {
          float glow = exp(-pow((at.x - 0.36) * 2.6, 2.0)) * smoothstep(0.0, 0.16, at.y) * (1.0 - smoothstep(0.35, 1.0, at.y));
          gl_FragColor = vec4(tint * (0.018 + 0.075 * glow), 1.0);
        }`,
    }));
    veil.position.set(0, 5.5, end ? z - 15 : -z);
    veil.userData.end = end;
    return veil;
  }));
  const all = new T.Group();
  all.add(rays, ...haze);
  return {
    all,
    update({ time, calm, plan, turned }, eye) {
      all.visible = !plan;
      if (!calm) uniforms.time.value = time;
      all.worldToLocal(uniforms.eye.value.copy(eye));
      haze.forEach((veil) => (veil.visible = veil.userData.end === (turned ? 1 : 0)));
    },
  };
}
export const candou = {
  // The park goes round with the teams: one end, then the other.
  turns: true,
  // Who stands where: see lib/gens.js. `busy`: this one does not clap.
  people: [
    // Along the lawn, on the left, then on the right. Couples, friends, a family: people come in twos and threes.
    { who: "rene", x: -3.35, z: 5.7, yaw: 0.95 },
    { who: "josette", x: -3.5, z: 6.75, yaw: 0.75 },
    { who: "yvon", x: -3.4, z: 8.7, yaw: 1.05 },
    { who: "lucien", x: -4.05, z: 9.45, yaw: 0.9 },
    { who: "nadia", x: -3.75, z: 10.5, yaw: 0.8 },
    { who: "lucie", x: -3.15, z: 11.0, yaw: 0.9 },
    { who: "gerard", x: -2.9, z: 13.0, yaw: 0.5 },
    { who: "theo", x: -3.75, z: 13.6, yaw: 0.55 },
    { who: "marcel", x: 3.3, z: 5.9, yaw: -0.75 },
    { who: "sylvie", x: 4.0, z: 6.5, yaw: -0.9 },
    { who: "patrick", x: 3.6, z: 7.6, yaw: -0.95 },
    { who: "colette", x: 3.4, z: 8.8, yaw: -0.8 },
    { who: "leo", x: 3.0, z: 10.0, yaw: -0.85 },
    { who: "manon", x: 3.35, z: 10.6, yaw: -0.8 },
    { who: "ines", x: 3.95, z: 11.1, yaw: -0.7 },
    { who: "karim", x: 2.95, z: 12.6, yaw: -0.6 },
    { who: "moussa", x: 3.6, z: 13.3, yaw: -0.5 },
    { who: "aminata", x: 4.35, z: 13.1, yaw: -0.65 },
    // Behind the barriers of the pavilion.
    { who: "bruno", x: -3.3, z: -2.2, yaw: PI - 0.3 },
    { who: "mei", x: -2.5, z: -2.3, yaw: PI - 0.15 },
    { who: "sylvie", x: -1.7, z: -2.35, yaw: PI - 0.1, dye: ["#5f8f9c", "#5f8f9c"] },
    { who: "theo", x: 1.6, z: -2.35, yaw: PI + 0.1, dye: ["#b4553d", "#5b6470"] },
    { who: "patrick", x: 2.3, z: -2.3, yaw: PI + 0.2, dye: ["#c9d2b4", "#6b5f4a"] },
    { who: "ines", x: 3.3, z: -2.1, yaw: PI + 0.35, dye: ["#e8c56a", "#7a3f4a"] },
    ...stands,
  ],
  // The light on them: the sun of the scenery and its holes in the leaves, the sky, the sand.
  air: { ground: files + "sol.webp" + version, sun: [-0.62, 0.74, -0.5], sunny: "#ffe9c4", sky: "#dcebea", sand: "#e6c39c", force: [1.5, 0.62, 0.42] },
  supporters: [],
  towel: { x: -2.62, z: 8.2, side: -1, width: 0.12, height: 0.26 },
  lights(target) {
    const sun = new T.DirectionalLight("#fff2d8", 2);
    sun.position.set(6, 8, -4);
    // The light sand throws the sun back at the fronts, which face the player at both ends.
    const back = new T.DirectionalLight("#ffeeda", 1.5);
    back.position.set(-3, 3, 9);
    target.add(sun, back, new T.HemisphereLight("#eef8ea", "#cdb299", 1.9));
  },
  // What the boules reflect: leaves with holes of sky, then the sand.
  sky(c, w, h) {
    const g = c.createLinearGradient(0, 0, 0, h);
    for (const [v, col] of [
      [0, "#a9d4ee"], [0.2, "#6f9f57"], [0.42, "#3f6b35"], [0.49, "#2c4327"], [0.51, "#8c7862"], [0.7, "#dcc3a4"], [1, "#94765a"],
    ])
      g.addColorStop(v, col);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 170; i++) {
      c.fillStyle = ["#e9f7ff", "#cfe9a0", "#2f552b", "#86b45c"][i % 4];
      c.beginPath();
      c.arc((i * 97) % w, 20 + ((i * 53) % 190), 3 + (i % 7), 0, tau);
      c.fill();
    }
  },
  build(tools) {
    const { make, box, material, plain, fixed, arena, texture, bitmap, seeded, redraw, engine } = tools;
    const rnd = seeded(2024),
      sharp = Math.min(8, engine.capabilities.getMaxAnisotropy());
    const plank = material("#d9a860"),
      metal = material("#9aa3ab", { metalness: 0.5, roughness: 0.5 }),
      stripe = plain("#fbf8ee");
    const add = (geometry, m, x = 0, y = 0, z = 0, turn = 0) => {
      const ob = make(geometry, m, x, y, z);
      ob.rotation.y = turn;
      fixed.push(ob);
      return ob;
    };

    let loaded = false;
    const manager = new T.LoadingManager(() => (loaded = true)),
      loader = new T.TextureLoader(manager),
      picture = (name, repeat) => {
        const t = loader.load(files + name + version, redraw);
        t.colorSpace = T.SRGBColorSpace;
        t.anisotropy = sharp;
        if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
        return t;
      };
    const shade = picture("sol.webp"),
      sand = grained(shade, picture("sable.webp", true), [1 / 1.5, 1 / 1.5], means.sand, 1),
      turf = grained(shade, picture("herbe.webp", true), [1 / 1.6, 1 / 1.6], means.turf, 1);
    function floor(rows, m) {
      const place = [],
        uv = [],
        position = [],
        index = [];
      rows.forEach((row, j) =>
        row.forEach(([x, y, z], i) => {
          position.push(x, y, -z);
          place.push(x, z);
          uv.push(...lit(x, z));
          if (!i || !j) return;
          const a = j * row.length + i;
          index.push(a, a - 1, a - row.length, a - 1, a - row.length - 1, a - row.length);
        }),
      );
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
      g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
      g.setAttribute("place", new T.Float32BufferAttribute(place, 2));
      g.setIndex(index);
      m.side = T.DoubleSide;
      const ob = make(g, m, 0, 0, 0);
      // The floor is also drawn alone: see `startAt` in lib/cameras.mjs.
      ob.layers.enable(1);
      return ob;
    }
    floor([-14, 29].map((z) => [-12, 12].map((x) => [x, 0, z])), sand);
    // The lawns: a ragged edge, then a gentle slope. Same shape as in Blender.
    const edge = (s, z) => 4.55 + 0.16 * Math.sin(z * 1.3 + s) + 0.09 * Math.sin(z * 3.7),
      border = (s, z) => (z > -3.6 ? edge(s, z) : z > -5.4 ? edge(s, z) + (-3.6 - z) * 2.5 : 9.2);
    for (const s of [-1, 1]) {
      const rows = [];
      for (let z = -14; z <= 29; z += 0.5)
        rows.push([0, 0.12, 0.5, 2, 6, 17].map((d) => [
          s * (border(s, z) + d),
          0.035 * Math.min(1, d / 0.12) + d * 0.07 + (d > 1 ? 0.05 * Math.sin(z * 0.7 + d) : 0) + 0.004,
          z,
        ]));
      floor(rows, turf);
    }

    // The court: white lines. Its planks are part of the meshes.
    for (const s of [-1, 1]) box(s * 2, 0.007, 7.5, 0.022, 0.012, 15, stripe);
    for (const z of [0, 15]) box(0, 0.01, z, 4.02, 0.015, 0.026, stripe);

    // Trunks, pavilion, planks, barriers: their light is painted on them.
    let leaves = null,
      wood = null;
    const show3d = (part, name) => {
      const ob = make(part.geometry, plain("#ffffff", { map: picture(sized(name)), side: T.DoubleSide }), 0, 0, 0);
      ob.position.set(...part.at);
      ob.scale.set(...part.size);
      return ob;
    };
    manager.itemStart("parc.bin");
    meshes().then((parts) => {
      wood = show3d(parts.trunks, painted[0]);
      show3d(parts.built, painted[1]);
      show3d(parts.arcades, painted[2]);
      leaves = crown(parts.crown, picture("feuilles.webp"), small());
      arena.add(leaves.mesh);
      manager.itemEnd("parc.bin");
      redraw();
    });
    // The wood all around: a picture taken from the middle of the court, on a drum around the park.
    const around = [],
      seen = [],
      faces = [],
      turns = 72,
      heights = [-1.2, 1, 4, 8, 13, 19, 26, 36];
    for (let i = 0; i <= turns; i++)
      heights.forEach((y, j) => {
        const a = (i / turns) * tau,
          r = 20.6;
        around.push(r * Math.sin(a), y, -(7.5 - r * Math.cos(a)));
        // The picture looks towards the pavilion, from 8° below the horizon to 62° above.
        seen.push(0.5 - i / turns, ((Math.atan2(y - 2.2, r) * 180) / PI + 8) / 70);
        const k = i * heights.length + j;
        if (i && j) faces.push(k, k - 1, k - heights.length, k - 1, k - heights.length - 1, k - heights.length);
      });
    const drum = new T.BufferGeometry();
    drum.setAttribute("position", new T.Float32BufferAttribute(around, 3));
    drum.setAttribute("uv", new T.Float32BufferAttribute(seen, 2));
    drum.setIndex(faces);
    make(drum, plain("#ffffff", { map: picture("bois.webp", true), side: T.DoubleSide }), 0, 0, 0);
    make(new T.CircleGeometry(21, 40), plain("#7fa6dc", { side: T.DoubleSide }), 0, 35, 7.5).rotation.x = PI / 2;

    // Beds of flowers at the edge of the lawn.
    const beds = picture("massifs.webp");
    for (const [i, [x, z, wide]] of [
      [-4.95, 1.2, 1.9], [-5, 13.6, 2.3], [5.05, 0.1, 1.8], [5, 11.9, 1.6], [-4.95, 7.1, 1.4], [5.05, 6.9, 1.2],
    ].entries()) {
      const face = new T.PlaneGeometry(1.6, 0.8);
      const uv = face.attributes.uv;
      for (let k = 0; k < 4; k++) uv.setY(k, 0.5 * uv.getY(k) + (i % 2 ? 0 : 0.5));
      const m = plain("#ffffff", { map: beds, alphaTest: 0.4, side: T.DoubleSide });
      for (const d of [-0.3, 0, 0.3]) make(face, m, x, 0.3, z + d * wide).scale.set(d ? 0.6 : 0.75, d ? 0.75 : 1, 1);
    }

    // Dead leaves, blown against the planks. They stop no boule: all of them are out of the court.
    const dead = ["#8a4f22", "#b67a33", "#6b3d1d"].map((color) => plain(color, { side: T.DoubleSide })),
      leaf = new T.ShapeGeometry(new T.Shape(planeLeaf.map(([x, y]) => new T.Vector2(0.12 * x, 0.12 * y - 0.05))));
    for (let i = 0; i < 120; i++) {
      const s = i % 2 ? 1 : -1,
        ob = add(leaf, dead[i % 3], s * (2.75 + 1.7 * rnd() ** 1.7), 0.012 + 0.01 * rnd(), -1 + 17.5 * rnd());
      ob.rotation.set(-PI / 2 + 0.35 * (rnd() - 0.5), 0.35 * (rnd() - 0.5), rnd() * tau);
    }

    // Two folding chairs for the regulars.
    for (const x of [-0.55, 0.35]) {
      box(x, 0.42, -2.55, 0.42, 0.03, 0.4, plank);
      box(x, 0.72, -2.76, 0.42, 0.3, 0.03, plank);
      for (const e of [-0.18, 0.18]) for (const d of [-0.2, 0.16]) box(x + e, 0.21, -2.55 + d, 0.03, 0.42, 0.03, metal);
    }
    // Two cards hung on a bar, at both ends, turned by hand. They show the real score.
    const cards2 = texture(bitmap(512, 256, () => {})),
      paper = plain("#ffffff", { map: cards2, alphaTest: 0.5 });
    let shown = "";
    function setScore(score) {
      const text = score.join(" ");
      if (text === shown) return;
      shown = text;
      const c = cards2.image.getContext("2d");
      c.clearRect(0, 0, 512, 256);
      c.textAlign = "center";
      c.textBaseline = "middle";
      score.forEach((n, i) => {
        // In the shade of the trees: not quite white.
        c.fillStyle = "#e9e3d6";
        c.fillRect(20 + i * 256, 30, 216, 226);
        c.fillStyle = "#6d6a63";
        for (const x of [62, 194]) c.fillRect(x + i * 256 - 5, 0, 10, 52);
        c.font = '900 180px "Nunito Variable", Arial, sans-serif';
        c.fillStyle = i ? "#b93a12" : "#0d58a0";
        c.fillText(n, 128 + i * 256, 152);
      });
      cards2.needsUpdate = true;
    }
    setScore([0, 0]);
    const boards = [[-1.7, 16.3, 0], [1.7, -1.35, PI]].map(([x, z, turn]) => {
      const board = new T.Group();
      board.position.set(x, 0, -z);
      board.rotation.y = turn;
      arena.add(board);
      make(new T.PlaneGeometry(0.84, 0.42), paper, 0, 1.36, 0, board);
      make(new T.BoxGeometry(0.96, 0.03, 0.03), metal, 0, 1.57, 0, board);
      make(new T.BoxGeometry(0.045, 1.58, 0.045), metal, 0, 0.79, 0.03, board);
      return board;
    });
    const motes = dust(shade, candou.air);
    arena.add(motes.all);
    return {
      ready: () => loaded,
      update(state) {
        motes.update(state, state.eye);
        // Only the one in front of the player: the other would stand in the way, seen from behind.
        boards.forEach((board, end) => (board.visible = end === (state.turned ? 1 : 0)));
        // Seen from above, the crowns would hide the court.
        if (leaves) {
          leaves.mesh.visible = wood.visible = !state.plan;
          if (!state.calm) leaves.wind.value = state.time;
        }
        setScore(scoreShown(state.g, state.rolling));
      },
    };
  },
};
