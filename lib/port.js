// Scenery of the Vieux-Port, in full sun. Positions are in metres on the court: x to the right,
// z from the first circle to the far line.
import { drawPlate, drawRicarreau, plate, ricarreau } from "./brands.mjs";
import * as T from "three";

const PI = Math.PI,
  tau = 2 * PI;
function paintedShadow({ texture, bitmap }) {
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
// Moves the shadow of the foliage as in a light breeze: whole branches drift by about 6 cm, leaves
// flutter by 1 cm. The shader does it all, so the shadow is never painted again.
export function breeze(material) {
  const wind = { value: 0 };
  let last = 0;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.wind = wind;
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float wind;")
      .replace(
        "#include <map_fragment>",
        `vec2 at = vMapUv;
        float gust = 0.65 + 0.35 * sin(wind * 0.31 + at.y * 2.0);
        at += gust * 0.008 * vec2(sin(wind * 0.9 + at.y * 4.0), 0.7 * sin(wind * 0.7 + at.x * 5.0));
        at += gust * 0.0013 * vec2(sin(wind * 2.9 + at.y * 38.0), sin(wind * 3.3 + at.x * 34.0));
        diffuseColor *= texture2D(map, at);`,
      );
  };
  // Has its own clock: the breeze picks up where it was after a pause, without a jump.
  return ({ time, calm }) => {
    if (!calm) wind.value += Math.min(0.1, Math.max(0, time - last));
    last = time;
  };
}
// The wear of an old square, painted over the sand: hollows gone dark, bald patches, loose gravel in the
// corners. Scenery only: what plays is in lib/ground.mjs.
function wornEarth({ texture, bitmap, seeded }) {
  return texture(
    bitmap(768, 1536, (c, w, h) => {
      const rnd = seeded(41);
      const patch = (x, y, r, color, strength) => {
        c.save();
        c.translate(x, y);
        c.rotate(rnd() * PI);
        c.scale(1, 0.45 + 0.4 * rnd());
        const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
        g.addColorStop(0, color);
        g.addColorStop(0.4, color);
        g.addColorStop(1, color.slice(0, 7) + "00");
        c.globalAlpha = strength;
        c.fillStyle = g;
        c.fillRect(-r, -r, 2 * r, 2 * r);
        c.restore();
      };
      // Each stain is several patches, so that its edge is never a plain oval.
      for (let i = 0; i < 30; i++) {
        const x = rnd() * w,
          y = rnd() * h,
          r = 90 + 130 * rnd(),
          dark = i % 3 !== 0;
        for (let j = 0; j < 9; j++)
          patch(
            x + (rnd() - 0.5) * 1.5 * r, y + (rnd() - 0.5) * 1.5 * r, r * (0.35 + 0.5 * rnd()),
            dark ? "#6b3f1f" : "#f3d7a4", dark ? 0.06 : 0.1,
          );
      }
      // Loose gravel gathers in drifts.
      for (let i = 0; i < 70; i++) {
        const x = rnd() * w,
          y = rnd() * h,
          spread = 35 + 80 * rnd();
        for (let j = 0; j < 90; j++) {
          const px = x + (rnd() + rnd() - 1) * spread,
            py = y + (rnd() + rnd() - 1) * spread * 1.6,
            r = 0.7 + 1.5 * rnd();
          c.globalAlpha = 0.35;
          c.fillStyle = "#4a2c1a";
          c.fillRect(px - r, py, 2.2 * r, 1.5 * r);
          c.globalAlpha = 0.75;
          c.fillStyle = ["#c9a67c", "#e6cda4", "#9c7f64", "#b98d62"][Math.floor(rnd() * 4)];
          c.fillRect(px - r, py - r, 1.8 * r, 1.5 * r);
        }
      }
    }),
  );
}
// Bunches of leaves on the crowns of the trees, around the points `hearts` (three.js world): still quads
// in one mesh, darker below. The picture is the one of the parc du Candou, four bunches in a square.
function leaves(hearts, map, rnd) {
  map.colorSpace = T.SRGBColorSpace;
  const position = [], uv = [], color = [], index = [],
    [middle, across, up] = [new T.Vector3(), new T.Vector3(), new T.Vector3()],
    turn = new T.Euler();
  for (const heart of hearts)
    for (let i = 0; i < 12; i++) {
      const a = rnd() * tau,
        h = rnd() * 2 - 1,
        r = Math.sqrt(1 - h * h),
        size = 0.62 + 0.3 * rnd(),
        light = 0.62 + 0.4 * ((h + 1) / 2) + 0.16 * rnd(),
        cell = [Math.floor(rnd() * 2) / 2, Math.floor(rnd() * 2) / 2],
        first = position.length / 3;
      middle.set(heart.x + 1.05 * r * Math.cos(a), heart.y + 0.46 * h, heart.z + 0.92 * r * Math.sin(a));
      turn.set((rnd() - 0.5) * 0.9, (rnd() - 0.5) * 1.8, (rnd() - 0.5) * 1.1);
      across.set(size, 0, 0).applyEuler(turn);
      up.set(0, size, 0).applyEuler(turn);
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        position.push(...["x", "y", "z"].map((k) => middle[k] + u * across[k] + v * up[k]));
        uv.push(cell[0] + (u + 1) / 4, cell[1] + (v + 1) / 4);
        color.push(light, light, light * 0.9);
      }
      index.push(first, first + 1, first + 2, first, first + 2, first + 3);
    }
  const g = new T.BufferGeometry();
  for (const [name, list, n] of [["position", position, 3], ["uv", uv, 2], ["color", color, 3]])
    g.setAttribute(name, new T.Float32BufferAttribute(list, n));
  g.setIndex(index);
  return new T.Mesh(g, new T.MeshBasicMaterial({ map, vertexColors: true, alphaTest: 0.4, side: T.DoubleSide }));
}
export const port = {
  // x, z, orientation vers le jeu, hauteur du banc si assis.
  supporters: [
    [-1.65, 15.28, 0.26], [-0.55, 15.27, 0.05], [0.54, 15.31, -0.07], [1.64, 15.29, -0.25],
    [-3.46, 9.48, 1.31], [-3.08, 10.84, 1.09], [3.65, 11.77, -0.91], [3.04, 13.23, -0.74],
    [-3.39, 6.46, PI / 2, 0.49], [-3.39, 7.52, PI / 2, 0.49],
    [3.39, 6.46, -PI / 2, 0.49], [3.39, 7.52, -PI / 2, 0.49],
  ],
  towel: { x: -2.59, z: 8.7, side: -1, width: 0.17, height: 0.19 },
  lights(target) {
    const sun = new T.DirectionalLight("#fff0d6", 2.24);
    sun.position.set(6, 7, -4);
    target.add(sun, new T.HemisphereLight("#e2f5ff", "#e7ad7d", 1.8));
  },
  // What the boules reflect: the sky, the quay, then the photo of the port.
  sky(c, w, h) {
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
  },
  reflect(envCanvas, env, redraw) {
    let vista = new Image();
    vista.onload = () => {
      let c = envCanvas.getContext("2d");
      for (let x of [0, 512]) c.drawImage(vista, x, 105, 512, 161);
      env.needsUpdate = true;
      env.needsPMREMUpdate = true;
      redraw();
    };
    vista.src = "/port.webp";
  },
  build(tools) {
    const { make, box, tube, ground, material, plain, fixed, arena, plane, texture, bitmap, seeded, redraw, engine } = tools;
    const texloader = new T.TextureLoader();
    const floorTex = texloader.load("/sand.webp", redraw);
    floorTex.colorSpace = T.SRGBColorSpace;
    floorTex.wrapS = floorTex.wrapT = T.MirroredRepeatWrapping;
    floorTex.anisotropy = Math.min(8, engine.capabilities.getMaxAnisotropy());
    floorTex.repeat.set(6, 7);
    ground(0, 7.3, 17, 18, plain("#fff5eb", { map: floorTex }), 0);
    // The quay goes on behind the thrower, with the same grain.
    const apronTex = texloader.load("/sand.webp", redraw);
    apronTex.colorSpace = T.SRGBColorSpace;
    apronTex.wrapS = apronTex.wrapT = T.MirroredRepeatWrapping;
    apronTex.repeat.set(6, 7 / 3);
    apronTex.offset.y = -7 / 3;
    ground(0, -4.7, 17, 6, plain("#fff5eb", { map: apronTex }), 0);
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
      map: paintedShadow(tools),
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    });
    const sway = breeze(frond);
    const worn = plain("#ffffff", { map: wornEarth(tools), transparent: true, depthWrite: false });
    worn.map.anisotropy = Math.min(8, engine.capabilities.getMaxAnisotropy());
    ground(0, 7.5, 5.1, 16.4, worn, 0.0005).renderOrder = -2;
    for (let z of [1.4, 7.6, 13.8]) {
      let f = ground(0.2, z, 7.8, 6.2, frond, 0.001);
      if (z === 7.6) f.rotation.z = PI;
    }
    const foliage = [];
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
          // Only the dark heart of the crown: the leaves around it hide its edges.
          o.scale.set(0.72, 0.28, 0.62);
          fixed.push(o);
          foliage.push(o.position);
        }
      }
    }
    arena.add(leaves(foliage, texloader.load("/candou/feuilles.webp?v=1", redraw), seeded(41)));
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
    // RICARREAU, the drink of the terrace: a plate on every white side of the blue parasol, and a
    // sign on the ground, on the right.
    const small = plain("#ffffff", {
      map: texture(
        bitmap(512, 106, (c, w, h) => {
          c.scale(w / plate.width, h / plate.height);
          drawPlate(c);
        }),
      ),
      transparent: true,
      alphaTest: 0.04,
    });
    for (let i = 0; i < 12; i += 2) {
      const a = ((i + 0.5) * PI) / 6,
        side = make(plane, small, -3.64 + 1.186 * Math.sin(a), 2, 13.78 - 1.186 * Math.cos(a));
      side.scale.set(0.56, 0.116, 1);
      side.rotation.y = a;
    }
    const sign = plain("#ffffff", {
      map: texture(
        bitmap(1024, 640, (c, w, h) => {
          c.fillStyle = "#fffaf0";
          c.fillRect(0, 0, w, h);
          const size = (w * 0.92) / ricarreau.width;
          c.translate(w * 0.04, (h - size * ricarreau.height) / 2);
          c.scale(size, size);
          drawRicarreau(c);
        }),
      ),
    });
    const at = { x: 3.17, y: 0.43, z: 12.4 };
    box(at.x, at.y, at.z + 0.02, 0.96, 0.62, 0.03, blue);
    for (const e of [-1, 1]) box(at.x + e * 0.4, 0.2, at.z + 0.05, 0.04, 0.4, 0.04, edge);
    make(plane, sign, at.x, at.y, at.z).scale.set(0.9, 0.5625, 1);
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
    return { update: sway };
  },
};
