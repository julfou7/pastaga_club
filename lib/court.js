import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  bounds,
  radius,
  trajectory,
  guideShare,
  isShot,
  onLine,
  simulate,
  clamp,
  dist,
  tuning,
} from "./physics.mjs";
import { focusOf, isLive, jack, points, ranking, durationFor, fmtM } from "./game.mjs";
import { fx } from "./sound.mjs";
import { backstop, headTo, landing, powerOf, pullAt, range, throwing, tremble } from "./jack.mjs";
import { moodFor } from "./calls.mjs";
import { stakes } from "./stakes.mjs";
import { createCrowd } from "./crowd.js";
import { createFlatCrowd } from "./supporters.js";
import { port } from "./port.js";
import { ringModel, towel } from "./gear.js";
import { ringOf } from "./rings.mjs";
import { finale } from "./arena.js";
import {
  timing,
  throwTime,
  slowExtra,
  flatView,
  playView,
  tirView,
  usualFov,
  topView,
  reverseView,
  closeView,
  shotView,
  resultView,
  wideView,
  ringView,
  jackView,
  opposite,
  lensFov,
  lensView,
  startAt,
  guideFrom,
} from "./cameras.mjs";
import { placeTag, tag } from "./tag.mjs";
import { between } from "./film.mjs";
import { holesOf, holeShape } from "./holes.mjs";
import { soilOf, stonesOf } from "./ground.mjs";
import { ring as targetRing } from "./tir.mjs";
import { bitmap, bouleMaterial, lookOf, seeded, skinKey, softColors, texture } from "./boules.js";
import { logo } from "./obtus.mjs";

const PI = Math.PI,
  tau = 2 * PI;
// Scenery of each map of lib/maps.mjs.
const sites = { port, finale };
const colorHex = ["#1598fa", "#ff5924"];
// Ring of the target in precision shooting: the color of no team.
const targetHex = "#ffca16";
// Sharpness: pixels drawn per point of screen. The boules are a few points wide on a phone.
const sharpness = { scene: 2.5, hud: 3, wide: 1.35, slow: 1.75 };
// On screen, a boule never gets smaller than this radius, in points. The jack follows, to keep its
// real size next to it.
const smallest = 6.2;
// Where the scenery of the court begins, in metres behind its near line: right behind the stands.
const behind = 1.45;
const smooth = (x) => x * x * (3 - 2 * x);
function model(canvas, gl, cam, redraw, site) {
  let engine = new T.WebGLRenderer({
    canvas,
    context: gl,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  engine.setClearColor(0, 0);
  const scene = new T.Scene(),
    arena = new T.Group(),
    held = new T.Scene();
  scene.add(arena);
  const material = (color, opts = {}) =>
    new T.MeshStandardMaterial({ color, ...opts });
  const plain = (color, opts = {}) =>
    new T.MeshBasicMaterial({ color, ...opts });
  const plane = new T.PlaneGeometry(1, 1),
    cube = new T.BoxGeometry(1, 1, 1),
    sphere = new T.SphereGeometry(1, 64, 44);
  let fixed = [];
  function make(geometry, m, x, y, z, parent = arena) {
    const ob = new T.Mesh(geometry, m);
    parent.add(ob);
    ob.position.set(x, y, -z);
    return ob;
  }
  function box(x, y, z, w, h, d, m, rot = 0) {
    let ob = make(cube, m, x, y, z);
    ob.scale.set(w, h, d);
    ob.rotation.z = rot;
    fixed.push(ob);
    return ob;
  }
  function tube(x, y, z, top, bottom, h, m, seg = 12) {
    let o = make(new T.CylinderGeometry(top, bottom, h, seg), m, x, y, z);
    fixed.push(o);
    return o;
  }
  function ground(x, z, w, d, m, alt = 0.003, parent = arena) {
    let ob = make(plane, m, x, alt, z, parent);
    ob.rotation.x = -PI / 2;
    ob.scale.set(w, d, 1);
    // The floor is also drawn alone: see `startAt` below.
    ob.layers.enable(1);
    return ob;
  }
  site.lights(scene);
  site.lights(held);
  const scenery = site.build({
    make, box, tube, ground, material, plain, fixed, arena, plane, texture, bitmap, seeded, redraw, engine,
  });
  const portraits = new T.TextureLoader().load("/visages.webp", redraw);
  portraits.colorSpace = T.SRGBColorSpace;
  const fans = createCrowd(site.supporters, portraits, site === finale);
  arena.add(fans.mesh);
  const shade = plain("#39213a", { transparent: true, opacity: 0.28, depthWrite: false });
  for (const [x, z, yaw, seated, row] of site.supporters) {
    if (row !== undefined) continue;
    const shadow = make(new T.CircleGeometry(1, 14), shade, x + (seated ? 0.32 * Math.sin(yaw) : 0), 0.009, z);
    shadow.rotation.x = -PI / 2;
    shadow.scale.set(0.405, 0.287, 1);
    fixed.push(shadow);
  }
  arena.add(towel(site.towel));
  // Throwing rings already built, by model.
  const hoops = new Map();
  function showRing(id) {
    if (!hoops.has(id)) {
      const hoop = ringModel(id);
      hoop.rotation.x = -PI / 2;
      hoop.position.y = 0.006;
      scene.add(hoop);
      hoops.set(id, hoop);
    }
    hoops.forEach((hoop, key) => (hoop.visible = key === id));
  }
  // Target circle of precision shooting, traced on the ground.
  const aimed = new T.Group();
  for (const [geometry, opacity] of [
    [new T.RingGeometry(targetRing, targetRing + 0.022, 96), 0.95],
    [new T.CircleGeometry(targetRing, 64), 0.13],
  ]) {
    const trace = plain("#fffaf0", { transparent: true, opacity, depthWrite: false });
    make(geometry, trace, 0, 0.006, 0, aimed).rotation.x = -PI / 2;
  }
  aimed.visible = false;
  scene.add(aimed);
  const batches = new Map();
  fixed.forEach((o) => {
    o.updateMatrix();
    let geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    geo.applyMatrix4(o.matrix);
    o.removeFromParent();
    if (!batches.has(o.material)) batches.set(o.material, []);
    batches.get(o.material).push(geo);
  });
  batches.forEach((v, m) => {
    make(mergeGeometries(v), m, 0, 0, 0);
    v.forEach((x) => x.dispose());
  });
  const envCanvas = bitmap(1024, 512, site.sky);
  const env = texture(envCanvas);
  env.mapping = T.EquirectangularReflectionMapping;
  site.reflect?.(envCanvas, env, redraw);
  // One material per look of boule, made when a player brings it.
  const skins = new Map();
  function skinOf(look) {
    const key = skinKey(look);
    if (!skins.has(key)) skins.set(key, bouleMaterial(look, env));
    return skins.get(key);
  }
  const jackSkin = skinOf({ kit: 3 });
  const drop = texture(
    bitmap(96, 96, (c) => {
      let g = c.createRadialGradient(48, 48, 1, 48, 48, 48);
      g.addColorStop(0, "#261626c9");
      g.addColorStop(0.55, "#1c102995");
      g.addColorStop(1, "#25161e00");
      c.fillStyle = g;
      c.fillRect(0, 0, 96, 96);
    }),
  );
  const dropM = plain("#ffffff", {
    map: drop,
    transparent: true,
    depthWrite: false,
  });
  const pool = Array.from({ length: 13 }, () => ({
    ball: make(sphere, jackSkin, 0, 0, 0, scene),
    shadow: ground(0, 0, 1, 1, dropM, 0.005, scene),
    ring: ground(0, 0, 1, 1, ringPaint(), 0.015, scene),
  }));
  // Over the shadows, which would dull the colors of the teams.
  for (const { ring } of pool) ring.renderOrder = 1;
  // Under the shadow of the trees, of the boules and under the rings.
  const pits = new T.InstancedMesh(plane.clone(), holePaint(), 48);
  const shapes = new T.InstancedBufferAttribute(new Float32Array(48 * 3), 3);
  pits.geometry.setAttribute("shape", shapes);
  pits.renderOrder = -1;
  pits.frustumCulled = false;
  pits.count = 0;
  scene.add(pits);
  const pit = new T.Object3D();
  // Stones of the ground, half buried, each with its shadow away from the sun, like the boules.
  const pebble = new T.IcosahedronGeometry(1, 1),
    most = tuning.ground.stones,
    grit = new T.InstancedMesh(pebble, material("#ffffff", { roughness: 0.95, flatShading: true }), most),
    gritShade = new T.InstancedMesh(plane.clone(), dropM, most);
  for (const m of [grit, gritShade]) {
    m.frustumCulled = false;
    m.count = 0;
    scene.add(m);
  }
  gritShade.renderOrder = -1;
  const greys = ["#a99c8c", "#c9bba6", "#8d8178", "#b79a7e", "#d8cdbb"].map((c) => new T.Color(c));
  const hero = make(sphere, jackSkin, 0, 0, 0, held);
  const previewCam = new T.OrthographicCamera(
    -1.07,
    1.07,
    1.07,
    -1.07,
    0.05,
    12,
  );
  previewCam.position.z = 4;
  engine.autoClear = false;
  let w, h;
  // Orientation of each boule: it rolls on the ground, and keeps the backspin given by the hand
  // until it lands.
  const spins = new Map(),
    axis = new T.Vector3(),
    turn = new T.Quaternion();
  function spin(p, r) {
    let s = spins.get(p.id);
    if (!s) {
      s = {
        q: new T.Quaternion().setFromEuler(
          new T.Euler(0.5 * Math.sin(p.id * 2.1), p.id * 2.4, 0.6 * Math.sin(p.id)),
        ),
        x: p.x,
        z: p.z,
        landed: p.y < 0.2,
      };
      spins.set(p.id, s);
    }
    const dx = p.x - s.x,
      dz = -(p.z - s.z),
      d = Math.hypot(dx, dz);
    if (p.y < r + 0.002) s.landed = true;
    if (d > 1e-6) {
      axis.set(dz / d, 0, -dx / d);
      s.q.premultiply(turn.setFromAxisAngle(axis, (d / r) * (s.landed ? 1 : -0.12)));
    }
    s.x = p.x;
    s.z = p.z;
    return s.q;
  }
  const lensCam = new T.PerspectiveCamera(lensFov, 1, 0.05, 60);
  // Puts the boules where they are. `scaleAt`: points per metre at a boule, for the camera to come.
  let place = () => {};
  return {
    resize(W, H, dpr) {
      w = W;
      h = H;
      engine.setPixelRatio(dpr);
      engine.setSize(w, h, false);
    },
    // `marks`: ring of each boule on the ground, by id. `lens`: the magnifier, or null.
    render(g, balls, heroInfo, crowd, marks, scaleAt, holes, stones, lens) {
      grit.count = gritShade.count = stones.length;
      stones.forEach((p, i) => {
        const scale = scaleAt({ ...p, y: 0 }),
          // Grows with the boules in the distance, to stay in proportion.
          r = p.r * (scale ? Math.max(1, smallest / (scale * radius(0))) : 1);
        pit.position.set(p.x, 0.1 * r, -p.z);
        pit.rotation.set(0, p.turn, 0);
        pit.scale.set(r * 1.15, r * 0.62, r * 0.88);
        pit.updateMatrix();
        grit.setMatrixAt(i, pit.matrix);
        grit.setColorAt(i, greys[i % greys.length]);
        pit.position.set(p.x - 0.35 * r, 0.0045, -p.z + 0.25 * r);
        pit.rotation.set(-PI / 2, 0, 0);
        pit.scale.set(r * 3.4, r * 2.7, 1);
        pit.updateMatrix();
        gritShade.setMatrixAt(i, pit.matrix);
      });
      grit.instanceMatrix.needsUpdate = gritShade.instanceMatrix.needsUpdate = true;
      if (grit.instanceColor) grit.instanceColor.needsUpdate = true;
      pits.count = Math.min(48, holes.length);
      holes.slice(-48).forEach((p, i) => {
        const { r, depth, stretch, heading } = holeShape(p),
          scale = scaleAt({ ...p, y: 0 }),
          // Grows with the boules in the distance, to stay in proportion.
          half = r * (scale ? Math.max(1, smallest / (scale * radius(0))) : 1),
          // A long trace starts at the impact and runs forwards.
          ahead = half * (stretch - 1);
        pit.scale.set(2 * half * stretch, 2 * half, 1);
        pit.position.set(p.x + ahead * Math.cos(heading), 0.004, -p.z - ahead * Math.sin(heading));
        pit.rotation.set(-PI / 2, 0, heading);
        pit.updateMatrix();
        pits.setMatrixAt(i, pit.matrix);
        shapes.setXYZ(i, depth, stretch, heading);
      });
      pits.instanceMatrix.needsUpdate = shapes.needsUpdate = true;
      arena.position.set(-g.origin.x, 0, g.origin.z);
      showRing(ringOf(g.rond, g.map));
      aimed.visible = !!g.tir;
      if (g.tir) aimed.position.set(g.tir.spot.x, 0, -g.tir.spot.z);
      // Ready before the first throw, which must not stutter.
      g.players.forEach((p, player) => p && skinOf(lookOf(g, { k: p.kit, player })));
      for (const id of spins.keys())
        if (!balls.some((p) => p.id === id)) spins.delete(id);
      place = (scaleAt) => pool.forEach(({ ball, shadow, ring }, i) => {
        const p = balls[i];
        ball.visible = shadow.visible = !!p;
        const mark = p && marks.get(p.id);
        ring.visible = !!mark;
        if (!p) return;
        const real = radius(p.k),
          scale = scaleAt(p),
          r = scale ? Math.max(real, ((smallest / scale) * real) / radius(0)) : real;
        ball.material = skinOf(lookOf(g, p));
        ball.scale.setScalar(r);
        ball.position.set(p.x, p.y + r - real, -p.z);
        ball.quaternion.copy(spin(p, real));
        shadow.position.set(p.x - p.y * 0.68, 0.005, -p.z + p.y * 0.46);
        shadow.scale.set(r * 4.1, r * 3.06, 1);
        if (!mark) return;
        const u = ring.material.uniforms,
          inner = r * 1.04;
        u.inner.value = inner;
        u.outer.value = inner + mark.width / scale;
        u.edge.value = 1.3 / scale;
        u.extent.value = u.outer.value + 3 / scale;
        u.color.value.set(mark.color);
        ring.position.set(p.x, 0.015, -p.z);
        ring.scale.set(2 * u.extent.value, 2 * u.extent.value, 1);
      });
      place(scaleAt);
      this.refresh(g, heroInfo, crowd, lens, scaleAt);
    },
    refresh(g, heroInfo, crowd, lens, scaleAt) {
      scenery.update?.({ g, rolling: crowd.rolling, time: crowd.time, calm: crowd.calm });
      fans.update(cam, crowd);
      engine.setViewport(0, 0, w, h);
      engine.clear();
      cam.updateProjectionMatrix();
      const back = arena.position.z + behind;
      if (cam.position.z > back + 0.3) {
        // From behind the end of the court, the tent and the lights would hide it. The view starts
        // at that end instead, but keeps the floor. Nothing is cut on the sides.
        cam.layers.set(1);
        engine.render(scene, cam);
        engine.clearDepth();
        cam.layers.set(0);
        startAt(cam, back);
      }
      engine.render(scene, cam);
      cam.updateProjectionMatrix();
      if (lens) {
        const { x, y, d, view } = lens,
          far = view.y / Math.sin(view.pitch);
        lensCam.position.set(view.x, view.y, -view.z);
        lensCam.rotation.set(-view.pitch, 0, 0);
        lensCam.updateMatrixWorld();
        // Boules at their real size: enlarged as in the main view, they would seem to touch.
        place(() => d / 2 / Math.tan((lensFov * PI) / 360) / far);
        // The crowd is out of sight here, no need to draw it twice.
        fans.mesh.visible = false;
        engine.setViewport(x, h - y - d, d, d);
        engine.setScissor(x, h - y - d, d, d);
        engine.setScissorTest(true);
        engine.clear();
        engine.render(scene, lensCam);
        engine.setScissorTest(false);
        fans.mesh.visible = true;
        place(scaleAt);
      }
      if (heroInfo) {
        const { x, y, d, k } = heroInfo;
        hero.material = skinOf(lookOf(g, { k, player: g.turn }));
        hero.rotation.set(0.01, k === 3 ? 0 : PI, -0.04);
        engine.setViewport(x - d / 2, h - y - d / 2, d, d);
        engine.clearDepth();
        engine.render(held, previewCam);
      }
    },
    dispose() {
      const items = new Set();
      for (let tree of [scene, held])
        tree.traverse((o) => {
          if (o.isInstancedMesh) items.add(o);
          if (o.geometry) items.add(o.geometry);
          if (o.material) items.add(o.material);
        });
      for (let m of [...items, ...skins.values()]) {
        for (const t of [m.map, m.bumpMap, m.roughnessMap]) t?.dispose();
        for (const u of Object.values(m.uniforms ?? {})) u.value?.dispose?.();
        m.dispose();
      }
      env.dispose();
      engine.dispose();
    },
  };
}

// Ring in the color of the team, painted on the ground around a boule: the boules hide it, never
// the other way round. Sizes are in metres, from the center.
function ringPaint() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      extent: { value: 1 },
      inner: { value: 0 },
      outer: { value: 0 },
      edge: { value: 0 },
      color: { value: new T.Color() },
    },
    vertexShader: `
      uniform float extent;
      varying vec2 at;
      void main() {
        at = position.xy * 2.0 * extent;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform float inner, outer, edge;
      uniform vec3 color;
      varying vec2 at;
      void main() {
        float d = length(at), soft = fwidth(d);
        float whole = smoothstep(inner - soft, inner, d) * (1.0 - smoothstep(outer + edge - soft, outer + edge, d));
        float band = 1.0 - smoothstep(outer - soft, outer, d);
        if (whole < 0.01) discard;
        // The boule darkens the ground it rests on.
        float shade = mix(0.72, 1.0, smoothstep(inner, mix(inner, outer, 0.7), d));
        gl_FragColor = vec4(mix(vec3(1.0), color * shade, band), whole);
        #include <colorspace_fragment>
      }`,
  });
}

// Print left by a boule: gravel pressed down, barely hollow, with a faint rim. The sun comes from the
// right, at the far end, as for the shadow of the boules. Keep the shading low: with more contrast,
// the print looks as deep as a crater. No outline and no team color, so that it is never taken for a
// boule or for the aim.
function holePaint() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute vec3 shape;
      varying vec2 at;
      varying float seed;
      varying vec3 form;
      void main() {
        at = position.xy * 2.0;
        form = shape;
        seed = instanceMatrix[3].x * 37.0 + instanceMatrix[3].z * 91.0;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec2 at;
      varying float seed;
      varying vec3 form;
      void main() {
        float angle = atan(at.y, at.x),
          d = length(at) * (1.08 + 0.06 * sin(angle * 3.0 + seed) + 0.04 * sin(angle * 7.0 + seed * 1.7));
        if (d > 1.0) discard;
        // Way out of the print, first along the throw, then on the ground.
        vec2 out1 = vec2(at.x / form.y, at.y) / max(length(vec2(at.x / form.y, at.y)), 0.001);
        float c = cos(form.z), s = sin(form.z),
          side = dot(vec2(c * out1.x - s * out1.y, s * out1.x + c * out1.y), vec2(0.83, 0.56));
        float bowl = 1.0 - smoothstep(0.4, 0.76, d),
          rim = smoothstep(0.52, 0.74, d) * (1.0 - smoothstep(0.74, 1.0, d));
        // Below 0: in the shade. Above 0: in the light.
        float light = bowl * (-0.36 - 0.1 * side * smoothstep(0.0, 0.5, d)) + rim * (0.1 + 0.2 * side);
        // A scrape fades out forwards, as the boule leaves the ground.
        light *= 1.0 - 0.55 * min(1.0, form.y - 1.0) * smoothstep(-0.3, 0.9, at.x);
        gl_FragColor = vec4(light < 0.0 ? vec3(0.055, 0.024, 0.014) : vec3(1.0, 0.86, 0.62), abs(light) * form.x);
        #include <colorspace_fragment>
      }`,
  });
}

function circle(c, x, y, r, fill, line, width = 2) {
  if (!(r > 0 && Number.isFinite(x + y + r))) return;
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (line) {
    c.lineWidth = width;
    c.strokeStyle = line;
    c.stroke();
  }
}
function softBall(c, x, y, r, look) {
  const { kit: k } = look,
    [palette, ink] = softColors(look);
  let g = c.createLinearGradient(x, y - r, x, y + r);
  [0, 0.32, 0.49, 0.59, 1].forEach((a, i) => g.addColorStop(a, palette[i]));
  circle(c, x, y, r, g, "#392c38", 1);
  c.save();
  c.clip();
  c.translate(x, y);
  c.rotate(-0.25);
  let dark = c.createRadialGradient(-r * 0.34, -r * 0.51, 0, 0, 0, r);
  dark.addColorStop(0, "#fffa");
  dark.addColorStop(0.24, "#fff0");
  dark.addColorStop(0.82, "#11224142");
  dark.addColorStop(1, "#1122379c");
  circle(c, 0, 0, r, dark);
  if (k === 0) circle(c, 0, 0, r * 0.7, null, "#313742", r * 0.04);
  if (k !== 3 && r > 17) {
    const size = (r * 0.9) / logo.width;
    c.save();
    c.scale(size, size);
    c.translate(-logo.width / 2, -logo.height / 2);
    c.fillStyle = ink;
    c.fill(new Path2D(logo.path), "evenodd");
    c.restore();
  }
  circle(c, -0.36 * r, -0.56 * r, 0.103 * r, "#fff9");
  c.restore();
}
// The same world and perspective camera are used if the browser lacks a WebGL context.
function software(canvas, project, redraw, night) {
  const c = canvas.getContext("2d");
  let w, h, dpr;
  const fans = createFlatCrowd((night ? finale : port).supporters, redraw);
  const sand = new Image();
  sand.onload = redraw;
  sand.src = "/sand.webp";
  function poly(pts, color, stroke = false, lw = 2) {
    c.beginPath();
    for (let p of pts) {
      let q = project(...p);
      c.lineTo(q.x, q.y);
    }
    if (stroke) {
      c.strokeStyle = color;
      c.lineWidth = lw;
      c.stroke();
    } else {
      c.closePath();
      c.fillStyle = color;
      c.fill();
    }
  }
  return {
    resize(W, H, R) {
      w = W;
      h = H;
      dpr = R;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
    },
    render(g, balls, hero, crowd, marks, scaleAt, holes, stones) {
      const b = bounds(g.origin),
        far = b.far;
      let edge = project(0, 0, far + 0.7).y;
      c.clearRect(0, 0, w, h);
      c.fillStyle = night ? "#b9ad98" : "#e7b77b";
      c.fillRect(0, edge, w, h);
      if (sand.naturalWidth) {
        let size = Math.max(225, h * 0.72);
        for (let i = 0; i < w; i += size)
          for (let j = Math.min(0, edge); j < h; j += size) {
            if (j + size < edge) continue;
            let cut = clamp((edge - j) / size, 0, 0.999);
            c.drawImage(
              sand,
              0,
              cut * sand.height,
              sand.width,
              sand.height * (1 - cut),
              i,
              j + cut * size,
              size,
              (1 - cut) * size,
            );
          }
      }
      poly(
        [
          [-22, 0.3, far + 0.7],
          [22, 0.3, far + 0.7],
          [22, 0, far + 0.7],
          [-22, 0, far + 0.7],
        ],
        night ? "#2a3fb4" : "#d0a578",
      );
      poly(
        [
          [-22, 0.33, far + 0.7],
          [22, 0.33, far + 0.7],
        ],
        night ? "#5d70dd" : "#ffdfab",
        true,
        6,
      );
      for (let x of [b.left, b.right]) {
        const s = x === b.left ? -1 : 1,
          z = far - 4;
        poly(
          [
            [x, 0, far],
            [x, 0, b.near],
          ],
          "#fff4d7",
          true,
        );
        poly(
          [
            [x + s * 0.55, 0, far],
            [x + s * 0.55, 0.18, far],
            [x + s * 0.55, 0.18, b.near],
            [x + s * 0.55, 0, b.near],
          ],
          night ? "#2a3fb4" : "#aa6735",
        );
        poly(
          [
            [x + s * 0.55, 0.18, far],
            [x + s * 0.55, 0.18, b.near],
          ],
          night ? "#5d70dd" : "#efbb77",
          true,
          7,
        );
        if (night) continue;
        let a = x + s * 1.68;
        poly(
          [
            [a, 0, z],
            [a, 2.52, z],
          ],
          "#fff5e5",
          true,
          5,
        );
        for (let i = 0; i < 8; i++)
          poly(
            [
              [a, 2.55, z],
              [a - 1.28 + i * 0.32, 2, z],
              [a - 1.28 + (i + 1) * 0.32, 2, z],
            ],
            i % 2 ? "#fff3d4" : s > 0 ? "#ffbf02" : "#057fc5",
          );
      }
      poly(
        [
          [b.left, 0, far],
          [b.right, 0, far],
        ],
        "#fff7cf",
        true,
      );
      if (g.tir)
        poly(
          Array.from({ length: 49 }, (_, i) => [
            g.tir.spot.x + targetRing * Math.cos((i * tau) / 48),
            0,
            g.tir.spot.z + targetRing * Math.sin((i * tau) / 48),
          ]),
          "#fffaf0",
          true,
          3,
        );
      for (const p of holes) {
        const { r, depth, stretch, heading } = holeShape(p),
          cos = Math.cos(heading),
          sin = Math.sin(heading);
        poly(
          Array.from({ length: 24 }, (_, i) => {
            const along = 0.7 * r * (stretch * Math.cos((i * tau) / 24) + stretch - 1),
              aside = 0.7 * r * Math.sin((i * tau) / 24);
            return [p.x + along * cos - aside * sin, 0, p.z + along * sin + aside * cos];
          }),
          `rgba(66, 36, 24, ${0.28 * depth})`,
        );
      }
      for (const { x, z, r } of stones) {
        const q = project(x, 0, z);
        circle(c, q.x, q.y, r * q.scale, "#a3937f", "#5b443566", 1);
      }
      fans(c, project, g.origin, crowd);
      for (let p of balls.slice().sort((a, b) => b.z - a.z)) {
        let q = project(p.x, p.y, p.z),
          s = project(p.x - 0.6 * p.y, 0, p.z),
          r = radius(p.k) * q.scale;
        c.fillStyle = "#381d1866";
        c.beginPath();
        c.ellipse(s.x, s.y, r * 1.5, r * 0.58, -0.16, 0, tau);
        c.fill();
        softBall(c, q.x, q.y, r, lookOf(g, p));
      }
      if (hero) softBall(c, hero.x, hero.y, 0.46 * hero.d, lookOf(g, { k: hero.k, player: g.turn }));
    },
    dispose() {},
  };
}
// `map`: a key of `maps` in lib/maps.mjs. The finale is filmed as on television.
export function createCourt(canvas, hud, back, finish, map = "port") {
  const televised = map === "finale";
  const c = hud.getContext("2d");
  const cam = new T.PerspectiveCamera(usualFov, 1, 0.05, 110),
    v = new T.Vector3(),
    ray = new T.Raycaster();
  let W,
    H,
    dpr,
    state,
    dirty = true,
    raf = 0,
    flight = null,
    played = -1,
    view = 0,
    lastAt = 0,
    disposed = false,
    returning = false,
    // On television: camera on air, end of the wide view that opens a mène, reaction of the crowd.
    cut = "play",
    opening = 0,
    // End of the look at the throwing ring, at the start of a mène.
    ringUntil = 0,
    round = -1,
    mood = null,
    lastHero = null,
    lastLens = null,
    tagSpot = -1,
    // Time between two pictures of the throw in progress. A phone that can't keep up draws fewer
    // pixels from then on.
    pace = [],
    drawnAt = 0,
    slow = false;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const project = (x, y, z) => {
    v.set(x, y, -z).applyMatrix4(cam.matrixWorldInverse);
    // Behind the camera. The fallback without WebGL draws lines that start there.
    if (televised && gl && v.z > -0.05) return { x: -1e5, y: -1e5, scale: 0 };
    const scale =
      (0.5 * H * cam.projectionMatrix.elements[5]) / Math.max(0.05, -v.z);
    return { x: v.x * scale + W * 0.5, y: H * 0.5 - v.y * scale, scale };
  };
  // Strengths of the jack last drawn, with their time.
  let seenRuns = [];
  const redraw = () => {
    dirty = true;
    if (!raf && !disposed) raf = requestAnimationFrame(frame);
  };
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  const render = gl
    ? model(canvas, gl, cam, redraw, sites[map] ?? port)
    : software(canvas, project, redraw, televised);
  function resize() {
    W = hud.clientWidth || 1;
    H = hud.clientHeight || 1;
    const wide = W > 1550 ? sharpness.wide : Infinity,
      screen = devicePixelRatio || 1;
    dpr = Math.min(screen, sharpness.hud, wide);
    hud.width = W * dpr;
    hud.height = H * dpr;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    render.resize(W, H, Math.min(screen, slow ? sharpness.slow : sharpness.scene, wide));
    cam.aspect = W / H;
    cam.updateProjectionMatrix();
    redraw();
  }
  const obs = new ResizeObserver(resize);
  obs.observe(hud);
  resize();
  function drawRing(x, z, r, color, weight = 2, fill = null) {
    c.beginPath();
    for (let i = 0; i <= 44; i++) {
      const p = project(
        x + r * Math.cos((i * tau) / 44),
        0.005,
        z + r * Math.sin((i * tau) / 44),
      );
      c.lineTo(p.x, p.y);
    }
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    c.strokeStyle = color;
    c.lineWidth = weight;
    c.stroke();
  }
  // Where a pointed boule lands: a soft patch, darker outline so that it reads on sand and shadow, and
  // no mark in the middle. Where the boule stops is never drawn.
  function drawZone({ x, z }, r) {
    for (let i = 5; i >= 1; i--) {
      const size = (r * i) / 5;
      c.beginPath();
      for (let j = 0; j <= 44; j++) {
        const p = project(x + size * Math.cos((j * tau) / 44), 0.005, z + size * Math.sin((j * tau) / 44));
        c.lineTo(p.x, p.y);
      }
      c.fillStyle = "#fffce71f";
      c.fill();
    }
    c.save();
    c.setLineDash([5, 6]);
    drawRing(x, z, r, "#0c254c88", 3.4);
    drawRing(x, z, r, "#fffce7d0", 1.6);
    c.restore();
  }
  // Aim of a precision shot: four marks around the point, which leave the target in sight.
  function drawSight({ x, z }) {
    c.lineCap = "round";
    for (const [width, ink] of [[5.4, "#0c254c"], [2.6, "#fffce7"]])
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const from = project(x + 0.18 * dx, 0, z + 0.2 * dz),
          to = project(x + 0.27 * dx, 0, z + 0.32 * dz);
        c.beginPath();
        c.moveTo(from.x, from.y);
        c.lineTo(to.x, to.y);
        c.lineWidth = width;
        c.strokeStyle = ink;
        c.stroke();
      }
  }
  // The throw of the jack: the legal zone, then an arrow for the direction and the strength.
  function drawRun(aim, run, now) {
    const { left, right, far } = bounds(state.g.origin),
      turn = Math.asin(clamp(aim.x / Math.hypot(aim.x, aim.z), -1, 1));
    const arc = (d) => {
      const points = [];
      for (let a = -0.5; a <= 0.5; a += 0.025) {
        const x = (d + 0.25) * Math.sin(a),
          z = Math.min((d + 0.25) * Math.cos(a), far - backstop);
        if (x >= left && x <= right) points.push(project(x, 0.004, z));
      }
      return points;
    };
    const trace = (points, color, width, dash = []) => {
      c.setLineDash(dash);
      c.beginPath();
      for (const p of points) c.lineTo(p.x, p.y);
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke();
    };
    const [near, end] = range.map(arc);
    c.save();
    c.lineCap = "round";
    c.beginPath();
    for (const p of [...near, ...end.slice().reverse()]) c.lineTo(p.x, p.y);
    c.fillStyle = "#fffce724";
    c.fill();
    for (const points of [near, end]) {
      trace(points, "#0c254c99", 5);
      trace(points, "#fffce7", 2.2);
    }
    c.setLineDash([]);
    range.forEach((d, i) => {
      const p = [near, end][i].at(-1);
      if (p) label(d + " m", p.x + 4, p.y, "#0a2141", "#fffade");
    });
    // The strength: an arrow that leaves the ring, grows, heats up and trembles. It always stops well
    // before the zone and its color changes evenly, so that it never tells where the jack will land.
    const real = run == null ? { d: tuning.jack.from, turn: 0 } : tremble(run, now),
      power = powerOf(real.d),
      jolt = calm ? 0 : power ** 1.5 * 0.05,
      angle = turn + real.turn + jolt * Math.sin(now / 11),
      reach = 0.95 + 1.9 * power,
      wide = 0.075 + 0.075 * power,
      on = (along, aside) =>
        project(along * Math.sin(angle) + aside * Math.cos(angle), 0.01, along * Math.cos(angle) - aside * Math.sin(angle)),
      neck = reach - 0.36 - 0.14 * power,
      heat = `hsl(${Math.round(50 - 50 * power)} 100% ${Math.round(56 - 6 * power)}%)`;
    c.beginPath();
    for (const [along, aside] of [[0.12, -wide * 0.6], [neck, -wide], [neck, -wide * 2.5], [reach, 0], [neck, wide * 2.5], [neck, wide], [0.12, wide * 0.6]]) {
      const p = on(along, aside);
      c.lineTo(p.x, p.y);
    }
    c.closePath();
    c.lineJoin = "round";
    c.lineWidth = 6;
    c.strokeStyle = "#0c254c";
    c.stroke();
    c.fillStyle = run == null ? "#fffce7" : heat;
    c.fill();
    // The jack in hand, in the ring.
    const hand = project(jolt * Math.sin(now / 13), 0.03, jolt * Math.cos(now / 9));
    circle(c, hand.x, hand.y, Math.max(8, 0.06 * hand.scale), "#f0300d", "#fff5e9", 2.5);
    c.restore();
  }
  function label(text, x, y, bg, fg) {
    c.font = "900 " + (W < 600 ? 12 : 14) + 'px "Nunito Variable", sans-serif';
    c.textAlign = "center";
    c.textBaseline = "middle";
    let w = c.measureText(text).width + 18;
    x = clamp(x, w / 2 + 6, W - w / 2 - 6);
    c.beginPath();
    c.roundRect(x - w / 2, y - 13, w, 26, 10);
    c.fillStyle = bg;
    c.fill();
    c.fillStyle = fg;
    c.fillText(text, x, y + 0.5);
  }
  // « Le point » next to the boule that holds it, linked by a short stem.
  function drawTag(q, r, color, busy, area) {
    const p = placeTag({ x: q.x, y: q.y, r }, busy, area, tagSpot),
      dx = p.x - q.x,
      dy = p.y - q.y,
      len = Math.hypot(dx, dy);
    tagSpot = p.spot;
    c.lineCap = "round";
    for (const [width, ink] of [[3.8, "#fff"], [1.8, color]]) {
      c.beginPath();
      c.moveTo(q.x + (dx / len) * (r + 2), q.y + (dy / len) * (r + 2));
      c.lineTo(p.x, p.y);
      c.lineWidth = width;
      c.strokeStyle = ink;
      c.stroke();
    }
    c.beginPath();
    c.roundRect(p.x - tag.w / 2, p.y - tag.h / 2, tag.w, tag.h, 9);
    c.fillStyle = color;
    c.fill();
    c.lineWidth = 1.6;
    c.strokeStyle = "#fff";
    c.stroke();
    c.font = '900 12px "Nunito Variable", sans-serif';
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "#fff";
    c.fillText("Le point", p.x, p.y + 0.5);
  }
  // How far, from 0 to 1, a shot has sent a boule behind the impact, struck or thrown. Both cameras
  // look up to follow it. Never comes back during the throw.
  function runAway(balls) {
    const { move, frames } = flight,
      start = (id) => frames[0].find((p) => p.id === id)?.z ?? 0;
    if (calm || !isShot(move.aim.style) || move.k === 3) return 0;
    const farthest = Math.max(
      0,
      ...balls.filter((p) => p.k !== 3 && p.z - start(p.id) > 0.05).map((p) => p.z - move.aim.z),
    );
    flight.away = Math.max(flight.away ?? 0, clamp((farthest - 0.5) / 4, 0, 1));
    return flight.away;
  }
  function react(g, now) {
    const { k, call, id, fault } = flight.move;
    const kind = k === 3 ? (fault && "aie") : moodFor(call, g.tir ? g.result?.points >= 3 : ranking(g)[0]?.id === id);
    if (!kind) return;
    mood = { kind, start: now, heat: stakes(g) };
    if (televised) fx("crowd", { mood: kind, heat: mood.heat });
  }
  // Plays the contacts of the throw up to `time`, in seconds, and keeps them for the drawing.
  function contacts(time, now) {
    const { move, sounds, touch } = flight;
    while (sounds.length && sounds[0].t <= time) {
      const s = sounds.shift(),
        call = s.type === "hit" && s.t === touch && move.call;
      fx(s.type, { ...s, style: move.aim.style, call });
      flight.contacts.push({ ...s, time: now, call });
      if (call === "carreau") flight.crack = now;
    }
  }
  // A carreau shakes the camera for a third of a second, just enough to feel the blow.
  function shake(now) {
    const u = flight?.crack ? (now - flight.crack) / 330 : 1;
    if (calm || u >= 1) return;
    const swing = 0.0075 * (1 - u) ** 2;
    cam.rotation.x += swing * Math.cos(u * 26);
    cam.rotation.z += 0.6 * swing * Math.sin(u * 21);
    cam.updateMatrixWorld();
  }
  // The crack of a carreau, drawn where the steel meets: a flash, a ring on the ground and sparks.
  // Gone in under half a second, so that the boules stay readable.
  function drawCrack(s, now) {
    const u = (now - s.time) / 450;
    if (u >= 1) return;
    const p = project(s.x, 0.04, s.z),
      out = 1 - (1 - u) ** 3,
      reach = clamp(p.scale * 0.42, 52, 120);
    c.save();
    c.lineCap = "round";
    if (u < 0.3) {
      c.globalAlpha = 0.85 * (1 - u / 0.3);
      const r = reach * 0.6,
        glow = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      glow.addColorStop(0, "#fffef2");
      glow.addColorStop(0.35, "#ffe9a0aa");
      glow.addColorStop(1, "#ffd95a00");
      circle(c, p.x, p.y, r, glow);
    }
    c.globalAlpha = 0.9 * (1 - u) ** 1.5;
    drawRing(s.x, s.z, 0.06 + 0.5 * out, "#fff7d6", 1 + 4 * (1 - u));
    if (!calm) {
      c.strokeStyle = "#fff3b8";
      for (let i = 0; i < 12; i++) {
        // Fixed angles, mostly upwards: nothing here depends on chance.
        const angle = -Math.PI * (0.06 + 0.08 * i) + 0.1 * Math.sin(i * 5),
          far = reach * (0.55 + 0.45 * Math.abs(Math.sin(i * 2.3))),
          from = far * out * 0.7,
          to = far * out;
        c.lineWidth = 2.6 * (1 - u) + 0.4;
        c.beginPath();
        c.moveTo(p.x + Math.cos(angle) * from, p.y + Math.sin(angle) * from + 18 * u * u);
        c.lineTo(p.x + Math.cos(angle) * to, p.y + Math.sin(angle) * to + 18 * u * u);
        c.stroke();
      }
    }
    c.restore();
  }
  // At the Vieux-Port the camera then rises to its usual place; in the final it is a cut.
  function leaveRing() {
    if (!ringUntil) return;
    ringUntil = 0;
    returning = !televised && !calm;
    dirty = true;
  }
  // Seconds into a pointed throw when the boule comes near the jack `goal`: time for the close view.
  function arrival({ frames, duration, firstDrop, move }, goal) {
    const near = frames.findIndex((list) => list.some((p) => p.id === move.id && dist(p, goal) < 2.2)),
      lands = firstDrop?.t ?? 1;
    if (move.aim.style !== 0) return lands * timing.cutPoint;
    // Far too short: the view from the circle keeps it in sight.
    return near < 0 ? Infinity : Math.max(lands * timing.cutPoint, (near / frames.length) * duration);
  }
  // The camera of the Vieux-Port: it follows the boule, then comes back above the circle.
  function followed(now) {
    const { g, aim, zoom } = state,
      b = bounds(g.origin),
      narrow = W / H < 0.83,
      // After a precision shot, the camera comes above the circle to show what is left in it.
      close = zoom || (!!g.tir && g.phase === "end");
    let balls = g.balls,
      follow = 0,
      focus = focusOf(g) || aim,
      running = !!flight;
    if (flight) {
      const age = Math.max(0, now - flight.start),
        time = throwTime(age / (flight.shown / flight.duration), flight.impact),
        t = time / flight.duration;
      balls = between(flight.frames, clamp(t, 0, 1));
      const p = balls.find((p) => p.id === flight.move.id);
      if (p) flight.pos = p;
      focus = flight.pos || focus;
      if (flight.move.k !== 3 && t > 0.6)
        focus = (g.tir ? g.tir.spot : balls.find((p) => p.k === 3)) || focus;
      follow = smooth(clamp(t * 1.45, 0, 1));
      contacts(time, now);
      if (age >= flight.end) {
        react(g, now);
        flight = null;
        running = false;
        view = close ? 1 : 0;
        returning = true;
        finish(g.seq);
      }
    }
    const dt = clamp((now - lastAt) * 0.001, 0.001, 0.1);
    lastAt = now;
    let targetZoom = close && !running ? 1 : 0;
    view += (targetZoom - view) * (1 - Math.exp(-dt * 12));
    if (Math.abs(view - targetZoom) < 0.002) view = targetZoom;
    if (ringUntil && now > ringUntil) leaveRing();
    if (!dirty && !running && !returning && !ringUntil && view === targetZoom) return null;
    dirty = false;
    // High enough to tell apart the boules around the jack, from a constant distance.
    const seen = focusOf(g) || { x: -g.origin.x * 0.55, z: 8.25 };
    const throwing = flight ? flight.move.k === 3 : g.phase === "jack",
      from = throwing ? { x: -g.origin.x * 0.55, z: 8.25 } : seen;
    let { x: cx, y: cy, z: cz, pitch, yaw, fov = usualFov } = (g.tir ? tirView : !gl ? flatView : throwing ? jackView : playView)(from, narrow, H, state.foot);
    if (close && !running && view > 0) {
      const pivot = focusOf(g) || { x: 0, z: 8.25 };
      const h = focusOf(g) ? (narrow ? 3.9 : 2.7) : narrow ? 8.2 : 7;
      const nextPitch = 1.18;
      cx += (pivot.x - cx) * view;
      cy += (h - cy) * view;
      cz += (pivot.z - h / Math.tan(nextPitch) - cz) * view;
      pitch += (nextPitch - pitch) * view;
      yaw -= yaw * view;
      fov += (usualFov - fov) * view;
    } else if (flight && (!throwing || !gl)) {
      // A pointed boule is aimed well before the jack: the camera goes to where it is headed.
      const aimAt = (!g.tir && !isShot(flight.move.aim.style) && jack({ balls: flight.frames[0] })) || flight.move.aim;
      const goalZ = Math.max(0.2, aimAt.z - 2.85);
      cx += (aimAt.x - cx) * follow;
      cz += (goalZ - cz) * follow;
      cy += (1.62 - cy) * follow;
      pitch += (0.54 - pitch) * follow;
      yaw -= yaw * follow;
      fov += (usualFov - fov) * follow;
      if (follow > 0.86) {
        const f = smooth((follow - 0.86) / 0.14);
        cz += clamp(focus.z - aimAt.z, -1.2, 1.2) * f;
        cx += clamp(focus.x - aimAt.x, -0.82, 0.82) * f;
      }
      pitch -= 0.21 * runAway(balls);
    }
    if (ringUntil && !running) ({ x: cx, y: cy, z: cz, pitch, yaw, fov = usualFov } = ringView(narrow));
    else if (returning) {
      const mix = 1 - Math.exp(-9 * dt),
        goal = { y: cy, z: cz };
      cx = cam.position.x + (cx - cam.position.x) * mix;
      cy = cam.position.y + (cy - cam.position.y) * mix;
      cz = -cam.position.z + (cz + cam.position.z) * mix;
      pitch = -cam.rotation.x + (pitch + cam.rotation.x) * mix;
      yaw = -cam.rotation.y + (yaw + cam.rotation.y) * mix;
      fov = cam.fov + (fov - cam.fov) * mix;
      if (Math.hypot(cz - goal.z, cy - goal.y) < 0.025 || zoom || running) returning = false;
    }
    look({ x: cx, y: cy, z: cz, yaw, pitch, fov });
    const horizon = project(0, 0, b.far + 0.72).y;
    back.style.height = Math.max(1, horizon + 6) + "px";
    back.style.display = horizon < 0 ? "none" : "block";
    return { balls, running, moving: returning || ringUntil || view !== targetZoom };
  }
  function look({ x, y, z, yaw, pitch, fov = usualFov }) {
    cam.position.set(x, y, -z);
    cam.rotation.set(-pitch, -yaw, 0, "YXZ");
    cam.fov = fov;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }
  // The cameras of a televised final, and its slow motion.
  function broadcast(now) {
    const { g, zoom, canPlay } = state,
      b = bounds(g.origin),
      narrow = W / H < 0.83,
      middle = { x: -g.origin.x * 0.55, z: 8.25 };
    const throwing = flight ? flight.move.k === 3 : g.phase === "jack",
      circleView = g.tir ? tirView : !gl ? flatView : throwing ? jackView : playView;
    let balls = g.balls,
      running = !!flight,
      share = 0;
    if (flight) {
      const T0 = flight.shown / flight.duration,
        time = clamp(throwTime(Math.max(0, now - flight.start) / T0, flight.impact), 0, flight.duration);
      share = time / flight.duration;
      balls = between(flight.frames, share);
      contacts(time, now);
      if (now - flight.start >= flight.end) {
        react(g, now);
        flight = null;
        running = false;
        balls = g.balls;
        view = zoom ? 1 : 0;
        finish(g.seq);
      }
    }
    const dt = clamp((now - lastAt) * 0.001, 0.001, 0.1);
    lastAt = now;
    const targetZoom = zoom && !running ? 1 : 0;
    view += (targetZoom - view) * (1 - Math.exp(-dt * 12));
    if (Math.abs(view - targetZoom) < 0.002) view = targetZoom;
    if (opening && now > opening) {
      opening = 0;
      dirty = true;
    }
    if (ringUntil && !opening && now > ringUntil) leaveRing();
    if (!dirty && !running && !opening && !ringUntil && !mood && view === targetZoom) return null;
    dirty = false;

    // Picks the camera. Changing camera is a cut, as on television: nothing slides across the piste.
    const spot = focusOf(g) || middle;
    let next, shot;
    if (!gl) {
      // The fallback only knows how to draw the piste from the circle.
      next = "play";
      shot = circleView(spot, narrow, H, state.foot);
    } else if (flight) {
      const { move, start } = flight,
        before = g.tir ? spot : jack({ balls: flight.frames[0] }),
        goal = move.k === 3 || !before ? move.aim : before,
        hits = isShot(move.aim.style) && move.k !== 3,
        lands = flight.firstDrop?.t ?? 1,
        cutAt = hits
          ? (flight.touch ?? lands) - timing.lead
          : (flight.near ??= arrival(flight, goal));
      if (flight.rival) {
        next = "reverse";
        shot = reverseView(move.k === 3 ? goal : before || goal, b, narrow);
      } else if (share * flight.duration < cutAt || move.k === 3) {
        next = "play";
        shot = circleView(throwing ? middle : before || middle, narrow, H, state.foot);
      } else if (hits) {
        next = "shot";
        shot = shotView(move.aim, b, narrow, runAway(balls));
      } else {
        next = "close";
        flight.closeAt ??= now;
        // Keeps the thrown boule in the picture when it stops far from the jack.
        const p = balls.find((p) => p.id === move.id) || goal,
          far = clamp(Math.hypot(p.x - goal.x, p.z - goal.z) / 2, 0, 1);
        shot = closeView(
          { x: goal.x + (p.x - goal.x) * 0.35 * far, z: goal.z + (p.z - goal.z) * 0.35 * far },
          calm ? 0 : clamp((now - flight.closeAt) / Math.max(400, flight.end - (flight.closeAt - start)), 0, 1),
          narrow,
        );
      }
    } else if (opening) {
      next = "wide";
      shot = wideView(b, narrow);
    } else if (ringUntil && view === 0) {
      next = "ring";
      shot = ringView(narrow);
    } else if (!isLive(g) && g.phase !== "won" && focusOf(g) && view === 0) {
      next = "result";
      shot = resultView(spot, narrow);
    } else if (isLive(g) && !canPlay && state.rival && view === 0) {
      next = "reverse";
      shot = reverseView(spot, b, narrow);
    } else {
      next = "play";
      shot = circleView(spot, narrow, H, state.foot);
      if (view > 0) {
        const top = { fov: usualFov, ...topView(focusOf(g) || { x: 0, z: 8.25 }, !!focusOf(g), narrow) };
        shot = { fov: usualFov, ...shot };
        for (const k in shot) shot[k] += (top[k] - shot[k]) * view;
      }
    }
    cut = next;
    look(shot);
    const horizon = project(
      shot.x + 24 * Math.sin(shot.yaw),
      0,
      shot.z + 24 * Math.cos(shot.yaw),
    ).y;
    back.style.height = Math.max(1, horizon + 6) + "px";
    back.style.display = horizon < 0 ? "none" : "block";
    return { balls, running, moving: opening || ringUntil || mood || view !== targetZoom };
  }
  function keepPace(now) {
    if (flight && drawnAt) pace.push(now - drawnAt);
    drawnAt = flight ? now : 0;
    if (flight || !pace.length) return;
    const middle = pace.sort((a, b) => a - b)[pace.length >> 1];
    // Under 50 pictures a second, even a 60 Hz screen misses some.
    if (!slow && pace.length > 20 && middle > 20) {
      slow = true;
      resize();
    }
    pace = [];
  }
  const scaleAt = (a) => project(a.x, a.y, a.z).scale;
  // The magnifier, while nothing rolls. On a phone, on the side of the ground left free by the jack,
  // and above the round buttons.
  function lensOf(g, running, moving) {
    const spot = jack(g);
    if (!gl || running || moving || g.tir || state.zoom || !spot || !isLive(g)) return null;
    if (televised && cut !== "play") return null;
    const boules = g.balls.filter((p) => p.k !== 3 && !p.out),
      narrow = W / H < 0.83,
      wide = W >= 700 && W > 1.3 * H;
    if (!boules.length || (!narrow && !wide)) return null;
    const view = lensView(spot, boules);
    if (wide) {
      const d = Math.round(Math.min(H * 0.38, W * 0.21));
      return { x: Math.round(W - 90 - d), y: H > 550 ? 132 : 66, d, view };
    }
    const left = project(spot.x, 0, spot.z).x > W * 0.42,
      above = H * 0.47 - 52,
      // Between the banner and the tools, on the right.
      d = Math.round(Math.min(W * 0.32, H * 0.155, left ? W : above - Math.min(televised ? 156 : 116, H * 0.26)));
    return { x: left ? 8 : W - 8 - d, y: Math.round(left ? H * 0.36 : above - d), d, view };
  }
  function frame(now) {
    raf = 0;
    if (!state || disposed) return;
    keepPace(now);
    const { g, aim, zoom, canPlay } = state;
    if (mood && now - mood.start > 2800) {
      mood = null;
      dirty = true;
    }
    const watching = (balls) => {
      const focus = (flight && balls?.find((b) => b.id === flight.move.id)) || focusOf(g) || aim;
      return {
        target: { x: g.origin.x + focus.x, z: g.origin.z + focus.z },
        attention: flight ? Math.sin(PI * clamp((now - flight.start) / flight.end, 0, 1)) : 0,
        rolling: !!flight, mood: mood?.kind, heat: mood?.heat, age: mood ? (now - mood.start) / 1000 : 9, time: now / 1000, calm,
      };
    };
    // Entre les coups, la trajectoire, les repères et le HUD ne changent pas.
    if (!dirty && render.refresh) {
      render.refresh(g, lastHero, watching(), lastLens, scaleAt);
      raf = requestAnimationFrame(frame);
      return;
    }
    const drawn = televised ? broadcast(now) : followed(now);
    if (!drawn) return;
    shake(now);
    const { balls, running, moving } = drawn,
      narrow = W / H < 0.83;
    const currentKit = g.phase === "jack" ? 3 : g.players[g.turn]?.kit;
    const heroSize = Math.min(96, H * 0.115);
    // The boule in hand sits above the throw button, so that the end of the flight stays clear.
    const hero =
      !running && canPlay && !zoom && state.run == null && !state.pull && H > 530 && W > 690
        ? currentKit === 3
          ? { x: W * 0.5 + 205, y: H - 82, d: heroSize * 0.62, k: 3 }
          : {
              x: W * 0.5 + Math.min(W * 0.95, 790) / 2 - 90,
              y: H * 0.956 - 104 - heroSize / 2,
              d: heroSize,
              k: currentKit,
            }
        : null;
    const rank = ranking(g),
      best = rank[0],
      // Boules that would score now. This states who holds the point, not what to play.
      scoring = new Set(
        running ? [] : rank.slice(0, points(g).n).map((a) => a.id),
      ),
      // Who holds the point right now, even while the boules roll. A boule in the air does not.
      holder = running
        ? ranking({ ...g, balls: balls.filter((p) => !p.out && (p.k === 3 || p.y < 0.09)) })[0]
        : points(g).n
          ? best
          : null;
    const marks = new Map();
    for (const a of balls)
      if (g.tir) {
        // The target and the boule just thrown stand out. The obstacles stay plain.
        if (a.y < 0.09 && !a.out && (a.id === g.tir.target || a.id === g.last?.id))
          marks.set(a.id, { color: a.id === g.tir.target ? targetHex : colorHex[0], width: 3.2 });
      } else if (a.k !== 3 && a.y < 0.09 && !a.out)
        marks.set(a.id, { color: colorHex[a.player % 2], width: scoring.has(a.id) ? 5.4 : 3.2 });
    // Size of a boule on screen, as drawn.
    const drawn3d = (a, scale) => Math.max(scale * radius(a.k), (smallest * radius(a.k)) / radius(0));
    lastHero = hero;
    const lens = (lastLens = lensOf(g, running, moving));
    // The state already knows the holes of the throw in progress: each one waits for its impact.
    const holes = (g.holes ?? []).filter((p) => p.id !== flight?.move.id);
    if (flight) holes.push(...holesOf(flight.contacts));
    render.render(g, balls, hero, watching(balls), marks, scaleAt, holes, stonesOf(soilOf(g), g.origin, tuning.ground), lens);
    c.clearRect(0, 0, W, H);
    // What the « Le point » tag must not hide.
    const busy = [];
    if (lens) {
      const { x, y, d } = lens;
      busy.push({ x: x + d / 2, y: y + d / 2, r: d * 0.62 });
      c.lineWidth = 7;
      c.strokeStyle = "#0c254c";
      c.strokeRect(x, y, d, d);
      c.lineWidth = 3.5;
      c.strokeStyle = "#fffdf4";
      c.strokeRect(x, y, d, d);
    }
    if (hero) {
      circle(c, hero.x, hero.y, hero.d * 0.48, null, "#fff4c292", 1.5);
    }
    if (!running && canPlay && throwing(g)) {
      drawRun(aim, state.run, now);
      if (state.run != null) seenRuns = [...seenRuns.slice(-7), { now, run: state.run }];
    }
    else if (!running && canPlay && !aim.idle) {
      // The guide is the trace of the flight on the ground: from the side, a flight drawn in the
      // air looks bent and away from the target. It swings with the line gauge, not the ring.
      // The share counts the last metres before the landing spot, or before the jack for a shot,
      // whatever the camera shows. Nothing is drawn beyond: the roll is for the player to judge.
      const heading = onLine(aim, currentKit),
        flown = trajectory(heading, currentKit),
        share = guideShare(currentKit, aim.style);
      const end = isShot(aim.style) ? jack(g)?.z : heading.z;
      const start = g.tir || currentKit === 3 ? 0 : (end ?? 0) - guideFrom(narrow);
      const seen = flown
        .map(([x, , z], i) => ({ p: project(x, 0, z), i, z }))
        // Only a role at ease when pointing sees the landing spot, the last point.
        .filter(
          ({ p, i, z }) =>
            z >= start &&
            p.y >= 0 &&
            p.y <= H * (narrow ? 0.72 : 0.745) &&
            // A pointed boule: the dots stop at the edge of the landing patch.
            (currentKit === 3 || isShot(aim.style)
              ? i < 36 || share === 1
              : z < heading.z - tuning.point.zone[currentKit]),
        );
      const shown = Math.ceil(seen.length * share);
      if (currentKit === 3) {
        // The jack is aimed at where it stops: this ties its landing spot to the ring.
        const [x, , z] = flown.at(-1),
          from = project(x, 0, z),
          to = project(heading.x, 0, heading.z);
        c.save();
        c.setLineDash([3, 7]);
        c.lineCap = "round";
        c.lineWidth = 2;
        c.strokeStyle = "#fffcf2b0";
        c.beginPath();
        c.moveTo(from.x, from.y);
        c.lineTo(to.x, to.y);
        c.stroke();
        c.restore();
        for (let i = 0; i <= 1; i += 0.125)
          busy.push({ x: from.x + (to.x - from.x) * i, y: from.y + (to.y - from.y) * i, r: 4 });
      }
      seen.slice(0, shown).forEach(({ p, i }) => {
        let r = i === 36 ? 4 : clamp(0.015 * p.scale, 2, 4);
        busy.push({ x: p.x, y: p.y, r: r + 2 });
        circle(
          c,
          p.x,
          p.y,
          r,
          i === 36 && currentKit === 3 ? "#ffd21e" : "#fffcf2",
          "#11274b88",
          1.2,
        );
      });
      const p = project(aim.x, 0, aim.z),
        r = clamp(22 / p.scale, 0.052, 0.23);
      if (g.tir) drawSight(aim);
      else if (currentKit !== 3 && !isShot(aim.style)) drawZone(aim, tuning.point.zone[currentKit]);
      else {
        drawRing(aim.x, aim.z, r, "#0c254caa", 5);
        drawRing(aim.x, aim.z, r, "#fffce7", 2.4, "#ffda2229");
        circle(c, p.x, p.y, 3.8, "#ffcd0c", "#0c2442", 1.6);
      }
      const size = currentKit !== 3 && !isShot(aim.style) ? tuning.point.zone[currentKit] : r;
      busy.push({ x: p.x, y: p.y, r: size * p.scale + 3 });
      if (!zoom && g.phase === "jack")
        label("Cochonnet", p.x, p.y - 33, "#0a2141", "#fffade");
    }
    // The jack comes last, so that no ring hides it.
    for (let a of balls.slice().sort((a, b) => (a.k === 3) - (b.k === 3))) {
      const q = project(a.x, a.y, a.z),
        size = drawn3d(a, q.scale);
      if (q.x < 0 || q.x > W || q.y < 0 || q.y > H) continue;
      // A boule drawn larger than it is still rests on the ground.
      if (gl) q.y -= size - q.scale * radius(a.k);
      if (a.k === 3 && !a.out) {
        if (!gl) circle(c, q.x, q.y, size, "#f0300d");
        circle(c, q.x, q.y, size + 0.6, null, "#fff5e9", 1);
        // With the arrow above it.
        busy.push({ x: q.x, y: q.y, r: size + 3 }, { x: q.x, y: q.y - size - 9, r: 8 });
        if (!running && (!g.tir || a.id === g.tir.target)) {
          const y = q.y - size - 4;
          // Neither team's color, so that the jack is never taken for a boule.
          c.fillStyle = "#fffdf4";
          c.strokeStyle = "#071c43";
          c.lineWidth = 2;
          c.beginPath();
          c.moveTo(q.x, y);
          c.lineTo(q.x - 5.5, y - 11);
          c.lineTo(q.x + 5.5, y - 11);
          c.closePath();
          c.stroke();
          c.fill();
        }
      } else if (marks.has(a.id)) {
        const { color, width } = marks.get(a.id);
        if (!gl) {
          // Without WebGL there is no ground to paint on: the ring goes around the boule.
          if (q.scale * radius(a.k) < size) softBall(c, q.x, q.y, size, lookOf(g, a));
          circle(c, q.x, q.y, size + width / 2 + 0.4, null, "#fff", width + 2);
          circle(c, q.x, q.y, size + width / 2, null, color, width);
        }
        busy.push({ x: q.x, y: q.y, r: size + width + 1 });
      }
    }
    const held = holder && project(holder.x, holder.y, holder.z);
    if (held && held.x > 0 && held.x < W && held.y > 0 && held.y < H)
      drawTag(held, drawn3d(holder, held.scale) + 5, colorHex[holder.team], busy, {
        left: 6,
        // On a phone, the tools take the right edge.
        right: W - (W < 706 ? 66 : 6),
        // Under the banners, which are lower on a phone.
        top: narrow ? Math.min(televised ? 170 : 130, H * 0.28) : Math.min(130, H * 0.2),
        bottom: H * (narrow ? 0.76 : 0.8),
      });
    else tagSpot = -1;
    // Only once it has stopped: until then, nothing says how far the jack goes.
    const stopped = flight?.move.k === 3 && now - flight.start >= flight.shown && balls.find((b) => b.id === flight.move.id);
    if (stopped && !stopped.out) {
      const p = project(stopped.x, 0, stopped.z);
      label(fmtM(Math.hypot(stopped.x, stopped.z) - 0.25), p.x, p.y + 28, "#0a2141", "#fffade");
    }
    if (flight) {
      for (const s of flight.contacts) {
        if (s.call === "carreau") drawCrack(s, now);
        let p = project(s.x, 0.02, s.z);
        let u = (now - s.time) / 360;
        if (u > 1) continue;
        c.globalAlpha = (1 - u) * 0.74;
        for (let i = 0; i < 13; i++)
          circle(
            c,
            p.x + Math.sin(i * 3.6) * u * (8 + i * 1.95),
            p.y - u * (15 + ((i * 7) % 26)) + u * u * 22,
            2.3 * (1 - u) + 0.6,
            s.type === "ground" ? "#ffdf99" : "#fffbd9",
          );
        c.globalAlpha = 1;
      }
    }
    if (flight || moving || mood || state.run != null) redraw();
    else if (!zoom && !calm) {
      if (render.refresh) raf = requestAnimationFrame(frame);
      else redraw();
    }
  }
  return {
    update(data) {
      // Anything the player does ends the opening view.
      if (state && (state.aim !== data.aim || state.zoom !== data.zoom) && state.g === data.g) {
        opening = 0;
        leaveRing();
      }
      // The target moves back for the next precision shot: the camera glides to it.
      if (state?.g.tir && data.g.tir && state.g.seq !== data.g.seq && !data.g.last) returning = true;
      // News from the game must not let go of a jack that the player is pulling back.
      state = state?.pull && data.canPlay ? { ...data, aim: state.aim, run: state.run, pull: state.pull } : data;
      const { g } = state;
      // A mène begins: the arena on television, then the ring at our feet. Precision shooting only
      // shows it before the first shot.
      if (!g.last && !data.animate && g.round !== round) {
        round = g.round;
        if (g.phase === "jack" || round === 1) {
          const wide = televised && g.phase === "jack";
          opening = wide ? performance.now() + timing.opening : 0;
          // The fallback without WebGL has no ring to show.
          ringUntil = gl ? (opening || performance.now()) + timing.ring : 0;
        }
      }
      if (g.last && g.last.id !== played && data.animate) {
        const move = g.last;
        const sim = simulate(move, true),
          end = durationFor(g),
          slowed = move.call === "carreau",
          touch = sim.sounds.find((s) => s.type === "hit")?.t;
        flight = {
          ...sim,
          move,
          start: performance.now(),
          end,
          // Time on screen for the throw itself, slow motion left out.
          shown: end - 750 - (slowed ? slowExtra : 0),
          touch,
          impact: (slowed && touch) || null,
          rival: data.rival,
          contacts: [],
        };
        played = move.id;
        returning = false;
        opening = ringUntil = 0;
      }
      if (!g.last) {
        played = -1;
        flight = null;
      }
      redraw();
    },
    // Swings the guide while the player sets the line of a shot.
    swing(line) {
      if (!state) return;
      opening = 0;
      state = { ...state, aim: { ...state.aim, line } };
      redraw();
    },
    // Distance of the jack while the player holds it back, or null once it is over.
    run(d) {
      if (d == null) seenRuns = [];
      if (!state || (state.run === d && !state.pull)) return;
      opening = 0;
      leaveRing();
      state = { ...state, run: d, pull: null };
      redraw();
    },
    // Where the jack lands if the player lets go at `time`, with the tremor last seen on screen.
    letGo(time) {
      const { aim, run, pull } = state,
        last = seenRuns.findLast((s) => s.now <= time) ?? { now: time, run };
      return landing(aim, pull ? run : last.run, last.now);
    },
    // The jack pulled back by `x`, `y` points. Returns the throw it gives, or null if it stays in hand.
    pull(x, y) {
      if (!state) return null;
      opening = 0;
      leaveRing();
      const { g } = state,
        run = pullAt(x, y, H),
        view = (gl ? jackView : flatView)({ x: -g.origin.x * 0.55, z: 8.25 }, W / H < 0.83, H);
      let aim = state.aim;
      if (run != null) {
        const to = opposite(view, x, y);
        aim = { ...aim, ...headTo(g, { x: (to.x * 8.25) / to.z, z: 8.25 }) };
      }
      state = { ...state, aim, run, pull: { x, y } };
      redraw();
      return run == null ? null : { aim, run };
    },
    pick(x, y) {
      if (televised && cut !== "play") {
        opening = 0;
        redraw();
        return null;
      }
      ray.setFromCamera(new T.Vector2((x / W) * 2 - 1, 1 - (y / H) * 2), cam);
      const p = ray.ray.intersectPlane(
        new T.Plane(new T.Vector3(0, 1, 0), 0),
        v,
      );
      return p && p.z < 0 ? { x: p.x, z: -p.z } : null;
    },
    dispose() {
      disposed = true;
      obs.disconnect();
      cancelAnimationFrame(raf);
      render.dispose();
    },
  };
}
