// Cartoon people in 3D: the thrower seen from behind, and the crowd around the piste.
import * as T from "three";

const PI = Math.PI,
  up = new T.Vector3(0, 1, 0);
const material = (color) => new T.MeshStandardMaterial({ color, roughness: 0.85 });
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
const unit = (t) => Math.max(0, Math.min(1, t));

// One look per seat: skin, hair, trousers, headgear.
const looks = [
  { skin: "#e9a878", hair: "#d98a2b", legs: "#33507d", hat: null, beard: true },
  { skin: "#d98f63", hair: "#5b2f1c", legs: "#6b4a36", hat: "beret" },
  { skin: "#f0b58c", hair: "#a8321e", legs: "#e8dcc0", hat: null, long: true },
  { skin: "#8a5534", hair: "#1d1512", legs: "#2f3b4a", hat: "cap" },
  { skin: "#e3a27a", hair: "#e6e1d8", legs: "#7c8a5c", hat: "straw" },
  { skin: "#c98558", hair: "#2a1a14", legs: "#40566e", hat: null, long: true },
];
const shirts = ["#1283e9", "#ef572b"];

// Places a unit-high cylinder between two points.
const dir = new T.Vector3();
function span(mesh, a, b) {
  dir.subVectors(b, a);
  const d = dir.length() || 1e-6;
  mesh.position.addVectors(a, b).multiplyScalar(0.5);
  mesh.scale.y = d;
  mesh.quaternion.setFromUnitVectors(up, dir.divideScalar(d));
}

// The player in the circle. `pose` moves him: `turn` (rad) where he faces, `back` 0..1 how far
// the arm is pulled, `thrown` 0..1 through the release, `crouch` 0..1.
export function createThrower(boules) {
  const root = new T.Group(),
    v = () => new T.Vector3();
  const cloth = material(shirts[0]),
    skin = material("#fff"),
    hair = material("#fff"),
    trousers = material("#fff"),
    hatM = material("#fff"),
    shoe = material("#f4efe2"),
    sole = material("#22355c");
  const add = (geometry, m, parent = root) => {
    const mesh = new T.Mesh(geometry, m);
    parent.add(mesh);
    return mesh;
  };
  const limb = (top, bottom, m) => add(new T.CylinderGeometry(top, bottom, 1, 14), m);
  const joint = (r, m) => add(new T.SphereGeometry(r, 16, 12), m);
  // Trunk: lathe profile, wide shoulders.
  const trunk = new T.Group();
  root.add(trunk);
  const body = add(
    new T.LatheGeometry(
      [[0, 0], [0.17, 0], [0.19, 0.08], [0.18, 0.2], [0.225, 0.38], [0.235, 0.47], [0.17, 0.55], [0.07, 0.58], [0, 0.58]].map(
        ([x, y]) => new T.Vector2(x, y),
      ),
      28,
    ),
    cloth,
    trunk,
  );
  body.scale.z = 0.68;
  const belt = add(new T.CylinderGeometry(0.178, 0.178, 0.045, 28), sole, trunk);
  belt.scale.z = 0.7;
  belt.position.y = 0.01;
  // A plain white number-like band makes the back read at a small size.
  const band = add(new T.CylinderGeometry(0.236, 0.222, 0.05, 28, 1, true), shoe, trunk);
  band.scale.z = 0.69;
  band.position.y = 0.4;
  const head = new T.Group();
  trunk.add(head);
  head.position.y = 0.57;
  const neck = add(new T.CylinderGeometry(0.06, 0.068, 0.12, 14), skin, head);
  neck.position.y = 0.02;
  const skull = add(new T.SphereGeometry(0.135, 28, 20), skin, head);
  skull.position.y = 0.18;
  skull.scale.set(0.94, 1.08, 1);
  for (const s of [-1, 1]) {
    const ear = add(new T.SphereGeometry(0.033, 10, 8), skin, head);
    ear.position.set(s * 0.13, 0.17, 0.005);
    ear.scale.x = 0.5;
  }
  const mop = add(new T.SphereGeometry(0.148, 28, 18, 0, PI * 2, 0, PI * 0.62), hair, head);
  mop.position.set(0, 0.19, 0.012);
  mop.rotation.x = 0.42;
  const tail = add(new T.CapsuleGeometry(0.085, 0.14, 6, 14), hair, head);
  tail.position.set(0, 0.07, 0.085);
  const beard = add(new T.SphereGeometry(0.1, 16, 12), hair, head);
  beard.position.set(0, 0.1, -0.07);
  const hats = {
    beret: () => {
      const o = add(new T.SphereGeometry(0.17, 24, 12), hatM, head);
      o.scale.set(1, 0.34, 1);
      o.position.set(0.02, 0.31, 0);
      return [o, "#1c2440"];
    },
    cap: () => {
      const o = new T.Group();
      add(new T.SphereGeometry(0.152, 24, 12, 0, PI * 2, 0, PI / 2), hatM, o);
      const peak = add(new T.CylinderGeometry(0.12, 0.12, 0.014, 20), hatM, o);
      peak.position.set(0, 0.01, -0.12);
      o.position.y = 0.21;
      head.add(o);
      return [o, "#f3c21b"];
    },
    straw: () => {
      const o = new T.Group();
      add(new T.CylinderGeometry(0.12, 0.15, 0.12, 24), hatM, o).position.y = 0.05;
      add(new T.CylinderGeometry(0.27, 0.28, 0.016, 28), hatM, o);
      o.position.y = 0.24;
      head.add(o);
      return [o, "#e7c987"];
    },
  };
  const worn = Object.fromEntries(Object.entries(hats).map(([k, make]) => [k, make()]));
  const sides = [-1, 1].map((s) => ({
    s,
    sleeve: limb(0.066, 0.06, cloth),
    upper: limb(0.047, 0.041, skin),
    fore: limb(0.041, 0.032, skin),
    shoulder: joint(0.075, cloth),
    elbow: joint(0.042, skin),
    palm: joint(0.05, skin),
    thigh: limb(0.092, 0.073, trousers),
    knee: joint(0.072, trousers),
    shin: limb(0.055, 0.042, skin),
    foot: joint(0.062, shoe),
    sole: joint(0.06, sole),
  }));
  for (const o of sides) {
    o.foot.scale.set(0.82, 0.62, 1.75);
    o.sole.scale.set(0.86, 0.2, 1.8);
  }
  const boule = add(new T.SphereGeometry(1, 40, 28), boules[0]);
  const shadow = add(
    new T.CircleGeometry(1, 32),
    new T.MeshBasicMaterial({ color: "#211f41", transparent: true, opacity: 0.26, depthWrite: false }),
  );
  shadow.rotation.x = -PI / 2;
  shadow.scale.set(0.42, 0.34, 1);
  shadow.position.set(-0.12, 0.002, -0.05);
  const ring = add(new T.TorusGeometry(0.42, 0.014, 8, 48), material("#f43b0a"));
  ring.rotation.x = PI / 2;
  let dressed = -1;
  function dress(seat) {
    if (seat === dressed) return;
    dressed = seat;
    const look = looks[seat % looks.length];
    cloth.color.set(shirts[seat % 2]);
    skin.color.set(look.skin);
    hair.color.set(look.hair);
    trousers.color.set(look.legs);
    for (const [name, [o, color]] of Object.entries(worn)) {
      o.visible = look.hat === name;
      if (o.visible) hatM.color.set(color);
    }
    tail.visible = !!look.long;
    beard.visible = !!look.beard;
  }
  const a = v(), b = v(), c = v(), hip = v();
  return {
    root,
    pose({ seat, k, r, turn = 0, back = 0, thrown = 0, crouch = 0 }) {
      dress(seat);
      const go = ease(unit(thrown));
      // Knees give a little when the arm goes back, and push on release.
      const low = unit(crouch * (1 - 0.45 * go) + 0.12 * back * (1 - go));
      const height = lerp(0.9, 0.5, low),
        lean = lerp(0.1, 0.42, low) + 0.16 * back * (1 - go);
      root.rotation.y = -turn;
      hip.set(0, height, 0.04 + 0.16 * low);
      trunk.position.copy(hip);
      trunk.rotation.set(-lean, 0, 0);
      head.rotation.x = lean * 0.75;
      trunk.updateMatrix();
      for (const o of sides) {
        // Legs: the knee goes forward to keep both bones at their length.
        a.set(o.s * 0.095, height, hip.z);
        c.set(o.s * 0.13, 0.07, 0.03);
        const half = a.distanceTo(c) / 2,
          bend = Math.sqrt(Math.max(0, 0.44 ** 2 - half * half));
        b.addVectors(a, c).multiplyScalar(0.5);
        b.z -= bend;
        b.x += o.s * 0.08 * low;
        span(o.thigh, a, b);
        o.knee.position.copy(b);
        span(o.shin, b, c);
        o.foot.position.set(c.x, 0.04, c.z - 0.05);
        o.sole.position.set(c.x, 0.012, c.z - 0.05);
        // Arms: angle from hanging down, positive forward. The right one throws.
        const throwing = o.s > 0;
        const angle = throwing
          ? lerp(0.12 - 1.3 * back, 2.35, go)
          : lerp(0.15 + 0.35 * back, -0.35, go);
        const out = throwing ? 0.05 : 0.12 + 0.3 * back;
        a.set(o.s * 0.225, 0.47, 0).applyMatrix4(trunk.matrix);
        o.shoulder.position.copy(a);
        dir.set(o.s * out, -Math.cos(angle), -Math.sin(angle)).normalize();
        b.copy(a).addScaledVector(dir, 0.27);
        const flex = angle + (throwing ? 0.12 + 0.25 * (1 - go) * (1 - back) : 0.45);
        dir.set(o.s * out * 0.5, -Math.cos(flex), -Math.sin(flex)).normalize();
        c.copy(b).addScaledVector(dir, 0.25);
        span(o.upper, a, b);
        o.elbow.position.copy(b);
        span(o.fore, b, c);
        o.palm.position.copy(c).addScaledVector(dir, 0.035);
        c.lerpVectors(a, b, 0.62);
        span(o.sleeve, a, c);
        if (throwing) {
          boule.visible = thrown <= 0;
          boule.material = boules[k];
          boule.scale.setScalar(r * 1.35);
          boule.position.copy(o.palm.position).addScaledVector(dir, 0.045 + r);
        }
      }
    },
  };
}

// The crowd. Instanced: a few draw calls whatever the number of people.
export function createCrowd(places) {
  const root = new T.Group(),
    n = places.length;
  const parts = {};
  const part = (name, geometry, y = 0) => {
    geometry.translate(0, y, 0);
    const mesh = new T.InstancedMesh(geometry, new T.MeshStandardMaterial({ roughness: 0.9 }), n);
    mesh.frustumCulled = false;
    parts[name] = mesh;
    root.add(mesh);
  };
  part("trunk", new T.CapsuleGeometry(0.19, 0.3, 5, 14), 0.3);
  part("legs", new T.CylinderGeometry(0.16, 0.13, 0.82, 12), 0.41);
  part("head", new T.SphereGeometry(0.135, 16, 12), 0);
  part("hair", new T.SphereGeometry(0.148, 16, 10, 0, PI * 2, 0, PI * 0.56), 0);
  part("brim", new T.CylinderGeometry(0.25, 0.26, 0.02, 18), 0);
  part("left", new T.CapsuleGeometry(0.047, 0.46, 4, 8), -0.26);
  part("right", new T.CapsuleGeometry(0.047, 0.46, 4, 8), -0.26);
  const skins = ["#e9a878", "#d98f63", "#f0b58c", "#8a5534", "#c98558"],
    hairs = ["#3a2418", "#d98a2b", "#e6e1d8", "#1d1512", "#a8321e"],
    tops = ["#fff3cb", "#e94727", "#2f8f83", "#ffbc0a", "#f4efe2", "#7d5ba6", "#1283e9", "#ef572b"],
    bottoms = ["#33507d", "#e8dcc0", "#6b4a36", "#2f3b4a"];
  const color = new T.Color(),
    people = places.map((p, i) => ({
      ...p,
      tall: 0.92 + ((i * 37) % 17) / 100,
      beat: ((i * 53) % 29) / 29,
      hat: i % 4 === 1,
      fan: i % 2,
    }));
  people.forEach((p, i) => {
    const paint = (name, list, j) => parts[name].setColorAt(i, color.set(list[j % list.length]));
    paint("trunk", tops, i * 5 + 1);
    paint("legs", bottoms, i * 3);
    for (const name of ["head", "left", "right"]) paint(name, skins, i * 2);
    paint("hair", p.hat ? ["#e7c987"] : hairs, i * 3 + 1);
    paint("brim", ["#e7c987"], 0);
  });
  const base = new T.Object3D(),
    piece = new T.Object3D();
  base.add(piece);
  function put(name, i, x, y, z, rx = 0, rz = 0, s = 1) {
    piece.position.set(x, y, z);
    piece.rotation.set(rx, 0, rz);
    piece.scale.setScalar(s);
    piece.updateMatrix();
    parts[name].setMatrixAt(i, piece.matrix.premultiply(base.matrix));
  }
  return {
    root,
    // `look`: where people look, in the same coordinates as their places. `mood` runs for
    // `age` seconds: "ole" jumps and raises arms, "aie" holds its head, "clap" claps.
    pose({ look, mood, age = 9, time = 0, calm }) {
      const fade = mood ? unit(age * 5) * unit((2.6 - age) * 2.5) : 0;
      people.forEach((p, i) => {
        const t = time * 7 + p.beat * 6,
          joy = mood === "ole" ? fade : 0,
          pain = mood === "aie" ? fade : 0,
          // Calm people clap even when others jump.
          clap = mood === "clap" ? fade * (p.beat > 0.3) : 0;
        const hop = calm || p.sit ? 0 : joy * 0.16 * Math.abs(Math.sin(t));
        const face = look ? Math.atan2(look.x - p.x, look.z - p.z) : p.face;
        base.position.set(p.x, (p.sit ? -0.3 : 0) + hop, -p.z);
        base.rotation.set(0, -face, 0);
        base.scale.setScalar(p.tall);
        base.updateMatrix();
        const sway = calm ? 0 : 0.03 * Math.sin(time * 1.3 + p.beat * 9);
        put("legs", i, 0, 0, 0, 0, 0, 1);
        put("trunk", i, 0, 0.72, 0, 0.16 * pain, sway);
        put("head", i, 0, 1.46, 0.02 * pain, 0.35 * pain);
        put("hair", i, 0, 1.485, -0.015, -0.25 + 0.35 * pain);
        put("brim", i, 0, 1.5, 0, 0.3 * pain, 0, p.hat ? 1 : 0);
        const beat = calm ? 0.5 : 0.5 + 0.5 * Math.sin(t * 2.2);
        for (const [name, s] of [["left", -1], ["right", 1]]) {
          // Forward-up angle of the arm, then its tilt towards the middle.
          const swing = joy * (2.75 + 0.25 * Math.sin(t + s)) + pain * 2.45 + clap * 1.45,
            tilt = s * (0.13 + 0.15 * joy) - s * (pain * 0.55 + clap * (0.2 + 0.32 * beat));
          put(name, i, s * 0.235, 1.24, 0, swing, tilt);
        }
      });
      for (const mesh of Object.values(parts)) mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
