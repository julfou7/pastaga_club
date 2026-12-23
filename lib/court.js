import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  bounds,
  kits,
  radius,
  trajectory,
  guideShare,
  onLine,
  simulate,
  clamp,
} from "./physics.mjs";
import { colors, jack, points, ranking, durationFor } from "./game.mjs";
import { fx } from "./sound.mjs";
import { placeTag, tag } from "./tag.mjs";

const PI = Math.PI,
  tau = 2 * PI;
const colorHex = ["#1598fa", "#ff5924"];
const smooth = (x) => x * x * (3 - 2 * x);
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}
function bitmap(w, h, draw) {
  let c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  return c;
}
function texture(bitmap) {
  const t = new T.CanvasTexture(bitmap);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
// Skin of a set, from pole to pole: colour, relief (grooves, engraving, dents) and finish.
// Match IT is satin stainless steel. Match+ is carbon steel under a black satin finish that
// wears off and bares the metal.
function skin(k) {
  const W = 2048,
    H = 1024,
    random = seeded(100 + k),
    black = k === 2,
    jack = k === 3;
  // [colour, relief, roughness + metalness]
  const base = [
    ["#c9c7c1", "#c9c7c1", "#34322f", "#d8401c"][k],
    "#808080",
    ["#0074ff", "#0068ff", "#007ae0", "#009400"][k],
  ];
  const maps = base.map((fill) =>
    bitmap(W, H, (c) => {
      c.fillStyle = fill;
      c.fillRect(0, 0, W, H);
    }),
  );
  const [colour, relief, finish] = maps.map((m) => m.getContext("2d"));
  // Draws the same mark at the same place on several maps, undistorted near the poles.
  function mark(layers, draw) {
    const v = Math.acos(1 - 2 * (0.02 + 0.96 * random())) / PI,
      u = random(),
      seed = random() * 2 ** 32;
    for (const [c, style] of layers)
      for (const shift of [-1, 0, 1]) {
        const same = seeded(seed);
        c.save();
        c.translate((u + shift) * W, v * H);
        c.scale(1 / Math.sin(v * PI), 1);
        c.rotate(same() * tau);
        c.fillStyle = c.strokeStyle = style;
        draw(c, same);
        c.restore();
      }
  }
  const blob = (r) => (c, same) => {
    c.beginPath();
    for (let i = 0; i < 9; i++) {
      const d = r * (0.55 + 0.6 * same());
      c.lineTo(d * Math.cos((i * tau) / 9), d * 0.7 * Math.sin((i * tau) / 9));
    }
    c.fill();
  };
  const scratch = (c, same) => {
    c.lineWidth = 0.7 + same();
    c.beginPath();
    c.moveTo(-10 - 40 * same(), 0);
    c.lineTo(10 + 40 * same(), 6 * same());
    c.stroke();
  };
  if (jack) {
    // Turned boxwood under a coat of paint, chipped by the boules.
    for (let y = 0; y < H; y += 3) {
      colour.fillStyle = random() > 0.5 ? "#ff8a4a22" : "#5b0e0022";
      colour.fillRect(0, y, W, 1 + 2 * random());
    }
    for (let i = 0; i < 34; i++)
      mark([[colour, "#d9b277"], [relief, "#5c5c5c"]], blob(5 + 14 * random() ** 3));
  } else {
    if (black)
      for (let i = 0; i < 420; i++)
        mark(
          [[colour, "#8f8a8226"], [finish, "#0052ff2e"]],
          blob(14 + 60 * random()),
        );
    for (let i = 0; i < 900; i++)
      mark(
        [[colour, black ? "#a8a29a55" : random() > 0.5 ? "#ffffff4a" : "#4d4a4640"]],
        scratch,
      );
    // Dents left by gravel and by other boules.
    for (let i = 0; i < 260; i++)
      mark(
        [
          [colour, black ? "#a09a9190" : "#6d6a6570"],
          [relief, "#5a5a5a70"],
          [finish, "#0078ff80"],
        ],
        blob(2 + 9 * random() ** 3),
      );
  }
  // Marks sit on four faces spread evenly around the boule, as on the photos by Obut: model,
  // maker's oval, weight, set number. "Strie 1" of the Match IT is a circle cut around each one.
  const faces = (
    jack
      ? ["OBUT", "", "", ""]
      : [kits[k].model.toUpperCase(), "OBUT", String(kits[k].gram), ["7K13", "4C51", "9M24"][k]]
  ).map((label, i) =>
    bitmap(512, 512, (c) => {
      c.translate(256, 256);
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.lineWidth = 9;
      const oval = i === 1 && !jack;
      c.font = oval
        ? "bold 74px Arial"
        : `900 ${jack ? 130 : i ? 92 : 78}px Georgia, 'Times New Roman', serif`;
      c.fillText(label, 0, 4);
      c.beginPath();
      if (oval) c.ellipse(0, 0, 157, 58, 0, 0, tau);
      if (k === 0) {
        c.moveTo(224, 0);
        c.arc(0, 0, 224, 0, tau);
      }
      c.stroke();
    })
      .getContext("2d")
      .getImageData(0, 0, 512, 512).data,
  );
  // Project the faces on the sphere: 256 px of a face are 0.8 radius.
  const front = jack ? 1 : -1,
    across = Math.sqrt(8) / 3,
    frames = [0, 1, 2, 3].map((i) => {
      const spread = i && across,
        turn = (i * tau) / 3 - 0.35,
        n = new T.Vector3(
          spread * Math.cos(turn),
          spread * Math.sin(turn),
          front * (i ? -1 / 3 : 1),
        ),
        right = new T.Vector3(0, 1, 0).cross(n).normalize();
      return [n, right, n.clone().cross(right)];
    });
  const cosines = Float64Array.from({ length: W }, (_, x) => Math.cos(((x + 0.5) * tau) / W)),
    sines = Float64Array.from({ length: W }, (_, x) => Math.sin(((x + 0.5) * tau) / W));
  const marks = bitmap(W, H, (c) => {
    const image = c.createImageData(W, H),
      alpha = new Uint32Array(image.data.buffer);
    for (let y = 0; y < H; y++) {
      const down = ((y + 0.5) * PI) / H,
        py = Math.cos(down),
        ring = Math.sin(down);
      for (let i = 0; i < 4; i++) {
        const [n, right, up] = frames[i];
        // Skip the rows that this face can't reach.
        if (py * n.y + ring * Math.hypot(n.x, n.z) < 0.65) continue;
        for (let x = 0; x < W; x++) {
          const px = -cosines[x] * ring,
            pz = sines[x] * ring;
          if (px * n.x + py * n.y + pz * n.z < 0.65) continue;
          const fx = Math.round(256 + 320 * (px * right.x + py * right.y + pz * right.z)),
            fy = Math.round(256 - 320 * (px * up.x + py * up.y + pz * up.z)),
            ink = faces[i][4 * (fy * 512 + fx) + 3];
          if (ink) alpha[y * W + x] = ink << 24;
        }
      }
    }
    c.putImageData(image, 0, 0);
  });
  // Metal pushed in: darker than the surface, with a lit lower edge.
  for (const [c, style, dy] of [
    [colour, black ? "#0a0909" : "#f4f2ec", 2],
    [colour, jack ? "#4b1206" : black ? "#a39c91" : "#3d3a37", 0],
    [relief, "#404040", 0],
  ])
    c.drawImage(
      bitmap(W, H, (m) => {
        m.drawImage(marks, 0, 0);
        m.globalCompositeOperation = "source-in";
        m.fillStyle = style;
        m.fillRect(0, 0, W, H);
      }),
      0,
      dy,
    );
  // Drawn large, stored small: phones have little graphics memory.
  return maps.map((m) =>
    bitmap(W / 2, H / 2, (c, w, h) => c.drawImage(m, 0, 0, w, h)),
  );
}
function paintedShadow() {
  return texture(
    bitmap(1024, 1024, (c, w, h) => {
      let seed = 1234567;
      const rnd = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      c.fillStyle = "#282042";
      c.strokeStyle = "#282042";
      c.lineCap = "round";
      function branch(x, y, len, ang, n) {
        let ex = x + len * Math.cos(ang),
          ey = y + len * Math.sin(ang);
        c.lineWidth = n * n * 0.85;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(ex, ey);
        c.stroke();
        if (n > 1) {
          for (let v of [-1, 1])
            branch(
              ex,
              ey,
              len * (0.6 + rnd() * 0.23),
              ang + v * (0.14 + rnd() * 0.7),
              n - 1,
            );
        } else {
          for (let i = 0; i < 110; i++) {
            let a = rnd() * tau,
              r = rnd() * 68;
            c.globalAlpha = 0.35 + rnd() * 0.65;
            c.beginPath();
            c.ellipse(
              ex + r * Math.cos(a),
              ey + r * Math.sin(a),
              5 + rnd() * 16,
              3 + rnd() * 6,
              a,
              0,
              tau,
            );
            c.fill();
          }
        }
      }
      branch(-20, 80, 254, 0.78, 6);
      branch(1000, 1170, 223, -1.7, 6);
      branch(1050, 50, 157, 2.1, 5);
      c.globalCompositeOperation = "destination-in";
      let grad = c.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, "#0000");
      grad.addColorStop(0.15, "#000");
      grad.addColorStop(0.82, "#000");
      grad.addColorStop(1, "#0000");
      c.fillStyle = grad;
      c.fillRect(0, 0, w, h);
    }),
  );
}
function model(canvas, gl, cam, redraw) {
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
  const texloader = new T.TextureLoader();
  const floorTex = texloader.load("/sand.webp", redraw);
  floorTex.colorSpace = T.SRGBColorSpace;
  floorTex.wrapS = floorTex.wrapT = T.MirroredRepeatWrapping;
  floorTex.anisotropy = Math.min(8, engine.capabilities.getMaxAnisotropy());
  floorTex.repeat.set(6, 7);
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
    return ob;
  }
  function lights(target) {
    const sun = new T.DirectionalLight("#fff0d6", 2.24);
    sun.position.set(6, 7, -4);
    target.add(sun, new T.HemisphereLight("#e2f5ff", "#e7ad7d", 1.8));
  }
  lights(scene);
  lights(held);
  ground(0, 7.3, 17, 18, plain("#fff5eb", { map: floorTex }), 0);
  const stripe = plain("#fff7d3"),
    bark = material("#885332"),
    wood = material("#bc783d"),
    edge = material("#713b21"),
    iron = material("#1e4150"),
    blue = material("#006fab"),
    yellow = material("#ffbc0a"),
    white = material("#fff3cb"),
    red = material("#e94727"),
    stone = material("#d4ac80"),
    pine = material("#315929");
  const shade = plain("#211f41", {
    transparent: true,
    opacity: 0.23,
    depthWrite: false,
  });
  const frond = plain("#ffffff", {
    map: paintedShadow(),
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });
  for (let z of [1.4, 7.6, 13.8]) {
    let f = ground(0.2, z, 7.8, 6.2, frond, 0.001);
    if (z === 7.6) f.rotation.z = PI;
  }
  for (let s of [-1, 1]) {
    box(s * 2, 0.007, 7.5, 0.018, 0.012, 15, stripe);
    for (let z = 0; z < 15; z += 2.5) {
      box(s * 2.59, 0.094, z + 1.25, 0.17, 0.19, 2.49, wood);
      box(s * 2.59, 0.023, z + 1.25, 0.18, 0.049, 2.49, edge);
      box(s * 2.59, 0.106, z + 0.12, 0.19, 0.211, 0.059, iron);
    }
    ground(s * 2.59 - 0.09, 7.5, 0.27, 15, shade);
    // Slatted benches on both sides of the piste.
    for (let i = 0; i < 4; i++)
      box(s * (3.25 + 0.105 * i), 0.46, 7, 0.096, 0.055, 2.34, wood);
    for (let i = 0; i < 3; i++)
      box(
        s * (3.62 + i * 0.026),
        0.68 + i * 0.124,
        7,
        0.064,
        0.11,
        2.34,
        wood,
        s * 0.155,
      );
    for (let i of [6.14, 7.86]) {
      box(s * 3.6, 0.59, i, 0.068, 0.95, 0.055, iron, s * 0.11);
      box(s * 3.26, 0.235, i, 0.06, 0.47, 0.055, iron);
      box(s * 3.41, 0.4, i, 0.49, 0.068, 0.053, iron);
    }
    const sh = ground(s * 3.27 - 0.32, 6.73, 1.3, 2.46, shade);
    sh.rotation.z = -0.11;
    for (let z of [4, 11.8]) {
      tube(s * 4.9, 1.7, z, 0.14, 0.26, 3.8, bark).rotation.z = s * 0.14;
      for (let j = 0; j < 12; j++) {
        let o = make(
          new T.IcosahedronGeometry(1, 1),
          j % 3 ? pine : material("#52702b"),
          s * 4.64 + Math.sin(j * 1.6) * 1.25,
          3.55 + 0.41 * Math.sin(j * 1.2),
          z + Math.cos(j * 2.43) * 1.1,
        );
        o.scale.set(1.2, 0.56, 1.05);
        fixed.push(o);
      }
    }
  }
  for (let z of [0, 15]) box(0, 0.01, z, 4.01, 0.015, 0.023, stripe);
  for (let i = -9; i < 9; i++) {
    box(i + 0.5, 0.164, 15.95, 0.993, 0.33, 0.45, stone);
    box(i + 0.5, 0.347, 15.95, 0.996, 0.063, 0.52, white);
  }
  box(0, 0.08, 15.51, 5.3, 0.16, 0.145, wood);
  const logo = texloader.load("/logo.webp", redraw);
  logo.colorSpace = T.SRGBColorSpace;
  const logoMat = plain("#ffffff", {
    map: logo,
    transparent: true,
    alphaTest: 0.04,
  });
  function parasol(s, z, accent) {
    const x = 3.64 * s;
    tube(x, 1.13, z, 0.025, 0.029, 2.28, white);
    tube(x, 0.08, z, 0.27, 0.29, 0.16, iron);
    for (let i = 0; i < 12; i++) {
      let m = i % 2 ? white : accent;
      const roof = make(
        new T.CylinderGeometry(
          0.026,
          1.21,
          0.45,
          1,
          1,
          true,
          (i * PI) / 6,
          PI / 6,
        ),
        m,
        x,
        2.29,
        z,
      );
      m.side = T.DoubleSide;
      fixed.push(roof);
      const skirt = make(
        new T.CylinderGeometry(
          1.21,
          1.22,
          0.14,
          1,
          1,
          true,
          (i * PI) / 6,
          PI / 6,
        ),
        m,
        x,
        2,
        z,
      );
      fixed.push(skirt);
    }
    const sh = make(
      new T.CircleGeometry(1, 18),
      shade,
      x - 1.6,
      0.004,
      z - 1.1,
    );
    sh.rotation.x = -PI / 2;
    sh.scale.set(1.31, 1.15, 1);
    tube(x, 0.81, z, 0.68, 0.67, 0.074, accent, 24);
    tube(x, 0.41, z, 0.068, 0.1, 0.79, iron);
    for (let n of [-1, 1]) {
      const tx = x + n * 0.26;
      tube(tx, 0.87, z - 0.23, 0.058, 0.084, 0.024, white);
      tube(tx, 0.936, z - 0.23, 0.024, 0.021, 0.12, white);
      tube(tx, 1.06, z - 0.23, 0.079, 0.046, 0.16, material("#ffdd73"), 16);
      tube(tx, 1.15, z - 0.23, 0.083, 0.08, 0.019, white);
    }
    tube(x, 0.988, z - 0.36, 0.09, 0.116, 0.27, material("#89cada"));
    tube(x, 1.17, z - 0.36, 0.035, 0.092, 0.11, white);
    tube(x, 1.27, z - 0.36, 0.053, 0.035, 0.11, blue);
  }
  parasol(1, 9.81, yellow);
  parasol(-1, 13.78, blue);
  for (let s of [-1, 1]) {
    box(s * 2.99, 0.53, 15.18, 1.68, 0.78, 0.13, blue);
    box(s * 2.99, 0.95, 15.18, 1.75, 0.064, 0.17, white);
    let brand = make(plane, logoMat, s * 2.99, 0.54, 15.106);
    brand.scale.set(1.31, 0.73, 1);
    for (let sign of [-1, 1])
      box(s * 2.99 + sign * 0.79, 0.35, 15.18, 0.06, 0.7, 0.08, edge);
  }
  // Pennants on a slack rope, well above the back wall.
  const path = [];
  for (let s of [-1, 1]) tube(4.4 * s, 1.56, 15.3, 0.028, 0.04, 3.1, iron);
  for (let i = 0; i <= 30; i++) {
    const x = 8.8 * (i / 30 - 0.5),
      y = 2.36 + x * x * 0.035;
    path.push(new T.Vector3(x, y, -15.3));
    if (i === 30) break;
    const ob = make(
      new T.ConeGeometry(0.145, 0.36, 3),
      [red, white, yellow, blue, white][i % 5],
      x + 0.14,
      y - 0.174 + 0.009 * x,
      15.3,
    );
    ob.rotation.z = PI + 0.07 * x;
    ob.rotation.y = 0.5;
    fixed.push(ob);
  }
  arena.add(
    new T.Line(
      new T.BufferGeometry().setFromPoints(path),
      new T.LineBasicMaterial({ color: 0x493a30 }),
    ),
  );
  const circle = make(
    new T.RingGeometry(0.25, 0.283, 64),
    plain("#f43b0a", { side: T.DoubleSide }),
    0,
    0.01,
    0,
    scene,
  );
  circle.rotation.x = -PI / 2;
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
  const envCanvas = bitmap(1024, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    for (const [v, col] of [
      [0, "#b4d7fc"],
      [0.28, "#498dcb"],
      [0.418, "#e1f3fc"],
      [0.48, "#38445d"],
      [0.5, "#132f41"],
      [0.52, "#90653d"],
      [0.63, "#fed396"],
      [0.85, "#d19857"],
      [1, "#814b26"],
    ])
      g.addColorStop(v, col);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 36; i++) {
      c.fillStyle = ["#3c5341", "#1b3648", "#d3c3a2", "#f4e3ba"][i % 4];
      c.fillRect(i * 30, 240 - Math.random() * 26, 24, 30);
    }
  });
  const env = texture(envCanvas);
  env.mapping = T.EquirectangularReflectionMapping;
  let vista = new Image();
  vista.onload = () => {
    let c = envCanvas.getContext("2d");
    for (let x of [0, 512]) c.drawImage(vista, x, 105, 512, 161);
    env.needsUpdate = true;
    env.needsPMREMUpdate = true;
    redraw();
  };
  vista.src = "/port.webp";
  const skins = kits.map((_, i) => {
    const [map, bumpMap, finish] = skin(i).map(texture);
    bumpMap.colorSpace = finish.colorSpace = T.NoColorSpace;
    return new T.MeshStandardMaterial({
      map,
      bumpMap,
      bumpScale: 2,
      roughnessMap: finish,
      metalnessMap: finish,
      roughness: 1,
      metalness: 1,
      envMap: env,
      envMapIntensity: 1.15,
    });
  });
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
    ball: make(sphere, skins[0], 0, 0, 0, scene),
    shadow: ground(0, 0, 1, 1, dropM, 0.005, scene),
  }));
  const hero = make(sphere, skins[0], 0, 0, 0, held);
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
  return {
    resize(W, H, dpr) {
      w = W;
      h = H;
      engine.setPixelRatio(dpr);
      engine.setSize(w, h, false);
    },
    render(g, balls, heroInfo) {
      arena.position.set(-g.origin.x, 0, g.origin.z);
      for (const id of spins.keys())
        if (!balls.some((p) => p.id === id)) spins.delete(id);
      pool.forEach(({ ball, shadow }, i) => {
        const p = balls[i];
        ball.visible = shadow.visible = !!p;
        if (!p) return;
        const r = radius(p.k);
        ball.material = skins[p.k];
        ball.scale.setScalar(r);
        ball.position.set(p.x, p.y, -p.z);
        ball.quaternion.copy(spin(p, r));
        shadow.position.set(p.x - p.y * 0.68, 0.005, -p.z + p.y * 0.46);
        shadow.scale.set(r * 4.1, r * 3.06, 1);
      });
      engine.setViewport(0, 0, w, h);
      engine.clear();
      engine.render(scene, cam);
      if (heroInfo) {
        const { x, y, d, k } = heroInfo;
        hero.material = skins[k];
        hero.rotation.set(0.01, k === 3 ? 0 : PI, -0.17);
        engine.setViewport(x - d / 2, h - y - d / 2, d, d);
        engine.clearDepth();
        engine.render(held, previewCam);
      }
    },
    dispose() {
      const items = new Set();
      for (let tree of [scene, held])
        tree.traverse((o) => {
          if (o.geometry) items.add(o.geometry);
          if (o.material) items.add(o.material);
        });
      for (let m of [...items, ...skins]) {
        for (const t of [m.map, m.bumpMap, m.roughnessMap]) t?.dispose();
        m.dispose();
      }
      env.dispose();
      engine.dispose();
    },
  };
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
function softBall(c, x, y, r, k) {
  let g = c.createLinearGradient(x, y - r, x, y + r);
  const palette =
    k === 3
      ? ["#ffb96a", "#ff3a14", "#ac1506", "#8c0e0e", "#ff6130"]
      : k === 2
        ? ["#bed0e6", "#505b68", "#101724", "#685645", "#383843"]
        : ["#7499c3", "#effbff", "#354966", "#e8c08f", "#615246"];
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
    c.fillStyle = k === 2 ? "#fff5ce" : "#1f2c42";
    c.font = "900 " + r * 0.26 + "px Arial";
    c.textAlign = "center";
    c.fillText("OBUT  " + kits[k].gram, 0, r * 0.025);
  }
  circle(c, -0.36 * r, -0.56 * r, 0.103 * r, "#fff9");
  c.restore();
}
// The same world and perspective camera are used if the browser lacks a WebGL context.
function software(canvas, project, redraw) {
  const c = canvas.getContext("2d");
  let w, h, dpr;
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
    render(g, balls, hero) {
      const b = bounds(g.origin),
        far = b.far;
      let edge = project(0, 0, far + 0.7).y;
      c.clearRect(0, 0, w, h);
      c.fillStyle = "#e7b77b";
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
        "#d0a578",
      );
      poly(
        [
          [-22, 0.33, far + 0.7],
          [22, 0.33, far + 0.7],
        ],
        "#ffdfab",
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
          "#aa6735",
        );
        poly(
          [
            [x + s * 0.55, 0.18, far],
            [x + s * 0.55, 0.18, b.near],
          ],
          "#efbb77",
          true,
          7,
        );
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
      for (let p of balls.slice().sort((a, b) => b.z - a.z)) {
        let q = project(p.x, p.y, p.z),
          s = project(p.x - 0.6 * p.y, 0, p.z),
          r = radius(p.k) * q.scale;
        c.fillStyle = "#381d1866";
        c.beginPath();
        c.ellipse(s.x, s.y, r * 1.5, r * 0.58, -0.16, 0, tau);
        c.fill();
        softBall(c, q.x, q.y, r, p.k);
      }
      if (hero) softBall(c, hero.x, hero.y, 0.46 * hero.d, hero.k);
    },
    dispose() {},
  };
}
export function createCourt(canvas, hud, back, finish) {
  const c = hud.getContext("2d");
  const cam = new T.PerspectiveCamera(42, 1, 0.05, 110),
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
    tagSpot = -1;
  const project = (x, y, z) => {
    v.set(x, y, -z).applyMatrix4(cam.matrixWorldInverse);
    const scale =
      (0.5 * H * cam.projectionMatrix.elements[5]) / Math.max(0.05, -v.z);
    return { x: v.x * scale + W * 0.5, y: H * 0.5 - v.y * scale, scale };
  };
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
    ? model(canvas, gl, cam, redraw)
    : software(canvas, project, redraw);
  function resize() {
    W = hud.clientWidth || 1;
    H = hud.clientHeight || 1;
    dpr = Math.min(devicePixelRatio || 1, W > 1550 ? 1.35 : 1.75);
    hud.width = W * dpr;
    hud.height = H * dpr;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    render.resize(W, H, dpr);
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
    for (const [width, ink] of [[5, "#fff"], [2.4, color]]) {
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
  function frame(now) {
    raf = 0;
    if (!state || disposed) return;
    const { g, aim, zoom, canPlay } = state;
    let balls = g.balls,
      follow = 0,
      focus = jack(g) || aim,
      running = !!flight;
    const b = bounds(g.origin);
    if (flight) {
      const age = Math.max(0, now - flight.start),
        t = age / (flight.end - 750);
      const ix = Math.floor(clamp(t, 0, 1) * (flight.frames.length - 1));
      balls = flight.frames[ix];
      const p = balls.find((p) => p.id === flight.move.id);
      if (p) flight.pos = p;
      focus = flight.pos || focus;
      if (flight.move.k !== 3 && t > 0.6)
        focus = balls.find((p) => p.k === 3) || focus;
      follow = smooth(clamp(t * 1.45, 0, 1));
      while (
        flight.sounds.length &&
        flight.sounds[0].t <= t * flight.duration
      ) {
        const s = flight.sounds.shift();
        fx(s.type, s);
        flight.contacts.push({ ...s, time: now });
      }
      if (age >= flight.end) {
        flight = null;
        running = false;
        view = zoom ? 1 : 0;
        returning = true;
        finish(g.seq);
      }
    }
    const dt = clamp((now - lastAt) * 0.001, 0.001, 0.1);
    lastAt = now;
    let targetZoom = zoom && !running ? 1 : 0;
    view += (targetZoom - view) * (1 - Math.exp(-dt * 12));
    if (Math.abs(view - targetZoom) < 0.002) view = targetZoom;
    if (!dirty && !running && !returning && view === targetZoom) return;
    dirty = false;
    const center = jack(g) || aim;
    const aspect = W / H,
      narrow = aspect < 0.83;
    const zc = clamp(center.z, 1.3, 14),
      // High enough to tell apart the boules around the jack, from a constant distance.
      seen = jack(g) || { x: -g.origin.x * 0.55, z: 8.25 },
      baseZ = clamp(seen.z, 4, 13) - (narrow ? 7.7 : 7);
    let pitch = narrow ? 0.54 : 0.49,
      cy = narrow ? 5 : 3.9,
      cz = baseZ,
      cx = seen.x * 0.8;
    if (zoom && !running && view > 0) {
      const pivot = jack(g) || { x: 0, z: 8.25 };
      const h = jack(g) ? (narrow ? 3.9 : 2.7) : narrow ? 8.2 : 7;
      const nextPitch = 1.18;
      cx += (pivot.x - cx) * view;
      cy += (h - cy) * view;
      cz += (pivot.z - h / Math.tan(nextPitch) - cz) * view;
      pitch += (nextPitch - pitch) * view;
    } else if (flight) {
      const aimAt = flight.move.aim;
      const goalZ = Math.max(0.2, aimAt.z - 2.85);
      cx += (aimAt.x - cx) * follow;
      cz += (goalZ - cz) * follow;
      cy += (1.62 - cy) * follow;
      pitch += (0.54 - pitch) * follow;
      if (follow > 0.86) {
        const f = smooth((follow - 0.86) / 0.14);
        cz += clamp(focus.z - aimAt.z, -1.2, 1.2) * f;
        cx += clamp(focus.x - aimAt.x, -0.82, 0.82) * f;
      }
    }
    if (returning) {
      let mix = 1 - Math.exp(-9 * dt);
      cx = cam.position.x + (cx - cam.position.x) * mix;
      cy = cam.position.y + (cy - cam.position.y) * mix;
      cz = -cam.position.z + (cz + cam.position.z) * mix;
      pitch = -cam.rotation.x + (pitch + cam.rotation.x) * mix;
      if (Math.abs(cz - baseZ) < 0.025 || zoom || running) returning = false;
    }
    cam.position.set(cx, cy, -cz);
    cam.rotation.x = -pitch;
    cam.updateMatrixWorld();
    const horizon = project(0, 0, b.far + 0.72).y;
    back.style.height = Math.max(1, horizon + 6) + "px";
    back.style.display = horizon < 0 ? "none" : "block";
    const currentKit = g.phase === "jack" ? 3 : g.players[g.turn]?.kit;
    const heroSize = Math.min(96, H * 0.115);
    // The boule in hand sits above the throw button, so that the end of the flight stays clear.
    const hero =
      !running && canPlay && !zoom && H > 530 && W > 690
        ? currentKit === 3
          ? { x: W * 0.5, y: H * 0.695, d: heroSize * 0.62, k: 3 }
          : {
              x: W * 0.5 + Math.min(W * 0.95, 790) / 2 - 90,
              y: H * 0.956 - 104 - heroSize / 2,
              d: heroSize,
              k: currentKit,
            }
        : null;
    render.render(g, balls, hero);
    c.clearRect(0, 0, W, H);
    // What the « Le point » tag must not hide.
    const busy = [];
    if (hero) {
      circle(c, hero.x, hero.y, hero.d * 0.48, null, "#fff4c292", 1.5);
    }
    if (!running && canPlay) {
      // The guide is the trace of the flight on the ground: from the side, a flight drawn in the
      // air looks bent and away from the target. It swings with the line gauge, not the ring.
      // The share counts what the camera sees: the start of the flight is behind it.
      const flown = trajectory(onLine(aim, currentKit), currentKit),
        share = guideShare(currentKit, aim.style);
      const seen = flown
        .map(([x, , z], i) => ({ p: project(x, 0, z), i }))
        // Only a role at ease when pointing sees the landing spot, the last point.
        .filter(
          ({ p, i }) =>
            p.y >= 0 && p.y <= H * (narrow ? 0.72 : 0.745) && (i < 36 || share === 1),
        );
      const shown = Math.ceil(seen.length * share);
      if (share === 1) {
        // Ties the landing spot to the ring. It says nothing of how the boule rolls.
        const [x, , z] = flown.at(-1),
          from = project(x, 0, z),
          to = project(aim.x, 0, aim.z);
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
          i === 36 ? "#ffd21e" : "#fffcf2",
          "#11274b88",
          1.2,
        );
      });
      const p = project(aim.x, 0, aim.z),
        r = clamp(22 / p.scale, 0.052, 0.23);
      drawRing(aim.x, aim.z, r, "#0c254caa", 5);
      drawRing(aim.x, aim.z, r, "#fffce7", 2.4, "#ffda2229");
      circle(c, p.x, p.y, 3.8, "#ffcd0c", "#0c2442", 1.6);
      busy.push({ x: p.x, y: p.y, r: r * p.scale + 3 });
      if (!zoom && g.phase === "jack")
        label("Cochonnet", p.x, p.y - 33, "#0a2141", "#fffade");
    }
    const rank = ranking(g),
      best = rank[0],
      // Boules that would score now. This states who holds the point, not what to play.
      scoring = new Set(
        running ? [] : rank.slice(0, points(g).n).map((a) => a.id),
      ),
      // Who holds the point right now, even while the boules roll. A boule in the air does not.
      holder = running
        ? ranking({ balls: balls.filter((p) => p.k === 3 || p.y < 0.09) })[0]
        : points(g).n
          ? best
          : null;
    // The jack comes last, so that no ring hides it.
    for (let a of balls.slice().sort((a, b) => (a.k === 3) - (b.k === 3))) {
      const q = project(a.x, a.y, a.z),
        r = q.scale * radius(a.k);
      if (q.x < 0 || q.x > W || q.y < 0 || q.y > H) continue;
      if (a.k === 3) {
        // Far boules never go under 5 px. The jack follows, to keep its real size next to them.
        const size = Math.max(r, (5 * radius(3)) / radius(0));
        if (r < 5) circle(c, q.x, q.y, size, "#f0300d");
        circle(c, q.x, q.y, size + 0.5, null, "#fff5e9", 1);
        // With the arrow above it.
        busy.push({ x: q.x, y: q.y, r: size + 3 }, { x: q.x, y: q.y - size - 9, r: 8 });
        if (!running) {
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
      } else if (a.y < 0.09) {
        const color = colorHex[a.player % 2];
        if (r < 5) softBall(c, q.x, q.y, 5, a.k);
        const edge = Math.max(r, 5);
        const thick = scoring.has(a.id) ? 4.4 : 2.2;
        circle(c, q.x, q.y, edge + thick / 2 + 0.4, null, "#fff", thick + 2);
        circle(c, q.x, q.y, edge + thick / 2, null, color, thick);
        busy.push({ x: q.x, y: q.y, r: edge + thick + 1 });
        if (!running && best?.id === a.id && view > 0.98) {
          circle(c, q.x, q.y, r + 8, null, "#fff5b4", 1.6);
        }
      }
    }
    const held = holder && project(holder.x, holder.y, holder.z);
    if (held && held.x > 0 && held.x < W && held.y > 0 && held.y < H)
      drawTag(held, Math.max(held.scale * radius(holder.k), 5) + 5, colorHex[holder.team], busy, {
        left: 6,
        // On a phone, the round buttons take the right edge.
        right: W - (W < 706 ? 66 : 6),
        top: Math.min(130, H * 0.2),
        bottom: H * (narrow ? 0.76 : 0.8),
      });
    else tagSpot = -1;
    if (flight) {
      for (const s of flight.contacts) {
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
    if (flight || returning || view !== targetZoom) redraw();
  }
  return {
    update(data) {
      state = data;
      const { g } = state;
      if (g.last && g.last.id !== played && data.animate) {
        const move = g.last;
        flight = {
          ...simulate(move, true),
          move,
          start: performance.now(),
          end: durationFor(g),
          contacts: [],
        };
        played = move.id;
        returning = false;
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
      state = { ...state, aim: { ...state.aim, line } };
      redraw();
    },
    pick(x, y) {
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
