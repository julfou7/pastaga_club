import * as T from "three";

// Les habitués du club. Maillot, short, bob, sabots, peau, moustache, taille.
const looks = [
  ["#fff7dd", "#1766a5", "#ffba13", "#ef481d", "#e79963", "#49302a", 1],
  ["#34b9db", "#173049", "#fff4d6", "#ffca22", "#b36941", "#332226", 0.96],
  ["#f35c41", "#274e62", "#173961", "#59d1be", "#f7b481", "#ded6c0", 1.04],
  ["#ffbe21", "#174c89", "#098bc4", "#fcf4da", "#8c4a32", "#25191c", 1.02],
  ["#f8eaca", "#be4831", "#eb4936", "#1597da", "#d38451", "#6a4130", 0.93],
];
const { sin, cos, sqrt } = Math;
const ease = (x) => T.MathUtils.smoothstep(x, 0, 1);

// Horloge en secondes, indépendante du débit d'images. Chacun a son temps de réponse.
function gesture(i, { time, mood, age, calm }) {
  const phase = i * 2.4;
  const t = calm ? 0 : time * (0.86 + (i % 5) * 0.07);
  const a = age - (i * 0.173) % 0.43;
  const strength = calm ? 1 : ease(a / 0.34) * ease((2.3 - a - (i % 4) * 0.12) / 0.55);
  const cheer = mood === "ole" ? strength : 0;
  const point = mood === "clap" ? strength : 0;
  const miss = mood === "aie" ? strength : 0;
  const idle = calm ? 0 : 1 - cheer - point - miss;
  const sip = idle * ease((cos(t * 0.49 + phase) - 0.82) / 0.16);
  const wave = idle * ease((sin(t * 0.73 + phase) - 0.59) / 0.38) * (1 - sip);
  const beat = calm ? 0 : sin(a * 10);
  return {
    sip, miss,
    toast: cheer * (0.89 + 0.11 * beat) + point * (0.52 + 0.09 * beat),
    arm: cheer * (i % 3 === 1 ? 0.64 : 1) + wave * 0.68 + point * 0.38,
    swing: calm ? 0 : (wave + cheer) * sin(t * 7 + phase),
    lean: idle * 0.075 * sin(t * 1.75 + phase) + miss * 0.12,
    breath: calm ? 0 : 0.013 * sin(t * 2.9 + phase) + cheer * beat * 0.035,
    glance: idle * 0.55 * sin(t * 1.24 + phase) * (1 - sip) + miss * beat * 0.42,
    nod: 0.19 + miss * 0.37 - sip * 0.43 - cheer * 0.34 + point * beat * 0.17,
  };
}

function joint(parent, x = 0, y = 0, z = 0) {
  const node = new T.Object3D();
  parent.add(node);
  node.position.set(x, y, z);
  return node;
}

// Le coude plie vers l'extérieur. Les deux segments de 31 cm suivent la main,
// y compris lorsque la chope monte aux lèvres ou que le voisin salue.
const up = new T.Vector3(0, 1, 0);
function arm(body, side, skin, oval) {
  const shoulder = new T.Vector3(side * 0.235, 0.52, 0);
  const elbow = oval(body, skin, 0, 0, 0, 0.078, 0.078, 0.078);
  const upper = oval(body, skin, 0, 0, 0, 0.091, 1, 0.091);
  const lower = oval(body, skin, 0, 0, 0, 0.076, 1, 0.076);
  const hand = joint(body);
  oval(hand, skin, 0, 0, 0, 0.076, 0.094, 0.072);
  const axis = new T.Vector3(), bend = new T.Vector3();
  function link(part, from, to) {
    part.position.lerpVectors(from, to, 0.5);
    axis.subVectors(to, from);
    part.scale.y = axis.length() / 2 + 0.045;
    part.quaternion.setFromUnitVectors(up, axis.normalize());
  }
  function reach(x, y, z) {
    hand.position.set(x, y, z);
    axis.subVectors(hand.position, shoulder);
    const half = axis.length() / 2;
    axis.normalize();
    bend.set(side * 0.68, -1, -0.5);
    bend.addScaledVector(axis, -bend.dot(axis)).normalize();
    elbow.position.lerpVectors(shoulder, hand.position, 0.5)
      .addScaledVector(bend, sqrt(Math.max(0, 0.31 ** 2 - half ** 2)));
    link(upper, shoulder, elbow.position);
    link(lower, elbow.position, hand.position);
  }
  return { hand, reach };
}

function supporter(root, [x, z, yaw, seated], i, oval, tube, ring) {
  const [shirt, shorts, hat, shoes, skin, hair, scale] = looks[i % looks.length];
  const white = "#fff9e3", black = "#172031";
  const base = joint(root, x, 0, -z);
  base.rotation.y = yaw;
  base.scale.setScalar(scale);
  const hips = joint(base, 0, seated ? (seated + 0.11) / scale : 0.81);
  const body = joint(hips);
  const head = joint(body, 0, 0.77, 0.03);
  const belly = i % 3 === 1 ? 0.243 : 0.299;
  oval(hips, shorts, 0, 0, 0, 0.267, 0.17, 0.204);
  oval(body, shirt, 0, 0.37, 0, 0.276, 0.267, 0.195);
  oval(body, shirt, 0, 0.21, 0.083, belly, 0.278, belly * 0.93);
  if (i % 5 === 0) {
    // Rayures de marinière, ajustées au galbe du ventre.
    for (const y of [0.15, 0.23, 0.31]) {
      const r = belly * sqrt(1 - ((y - 0.21) / 0.278) ** 2) + 0.014;
      tube(body, "#185790", 0, y, 0.083, r, 0.031, r * 0.93);
    }
  }
  oval(body, skin, 0, 0.604, 0.03, 0.131, 0.104, 0.146);
  // Tête, lunettes de soleil, nez et bacchantes.
  oval(head, skin, 0, 0, 0, 0.159, 0.19, 0.155);
  oval(head, hair, 0, 0.025, -0.058, 0.168, 0.154, 0.138);
  oval(head, black, 0, 0.027, 0.142, 0.05, 0.011, 0.015);
  oval(head, skin, 0, -0.017, 0.156, 0.044, 0.039, 0.054);
  oval(head, "#752f25", 0, -0.091, 0.132, 0.05, 0.029, 0.016);
  if (i % 3 !== 2) {
    tube(head, hat, 0, 0.149, 0, 0.159, 0.112, 0.166);
    tube(head, white, 0, 0.116, 0, 0.161, 0.022, 0.168);
    oval(head, hat, 0, 0.094, 0.021, 0.213, 0.023, 0.224);
  } else {
    oval(head, hat, 0, 0.113, -0.012, 0.173, 0.108, 0.18);
    oval(head, hat, 0, 0.089, 0.146, 0.146, 0.017, 0.134);
  }
  for (const s of [-1, 1]) {
    oval(head, skin, s * 0.157, -0.011, 0, 0.03, 0.048, 0.03);
    oval(head, black, s * 0.073, 0.021, 0.14, 0.071, 0.051, 0.027).rotation.y = s * 0.32;
    oval(head, "#9cdfea", s * 0.073 - 0.014, 0.038, 0.165, 0.022, 0.008, 0.006);
    oval(head, hair, s * 0.044, -0.057, 0.155, 0.056, 0.026, 0.033).rotation.z = -s * 0.25;
    const foot = joint(base, s * 0.168, 0, seated ? 0.325 : 0);
    foot.rotation.y = 0.21 * s;
    oval(hips, shorts, s * 0.15, seated ? -0.02 : -0.16, seated ? 0.164 : 0,
      0.129, seated ? 0.129 : 0.262, seated ? 0.252 : 0.143);
    const knee = seated ? hips.position.y - 0.045 : 0.47;
    oval(foot, skin, 0, knee / 2 + 0.035, 0, 0.09, knee / 2 + 0.04, 0.093);
    // Sabots ajourés à semelle contrastée et bride arrière.
    oval(foot, white, 0, 0.036, 0.047, 0.12, 0.033, 0.182);
    oval(foot, shoes, 0, 0.077, 0.084, 0.12, 0.075, 0.155);
    tube(foot, shoes, 0, 0.119, -0.012, 0.101, 0.029, 0.103);
    for (const u of [-1, 0, 1])
      oval(foot, black, 0.047 * u, 0.143 - 0.007 * Math.abs(u), 0.148, 0.013, 0.009, 0.015);
  }
  const left = arm(body, -1, skin, oval), right = arm(body, 1, skin, oval);
  oval(left.hand, skin, 0.056, 0.02, 0.019, 0.038, 0.063, 0.034);
  oval(right.hand, skin, -0.055, 0.042, 0.046, 0.036, 0.057, 0.033);
  // Chope solidaire de la main : anse, fond en verre, bière, mousse et reflet.
  const mug = joint(right.hand, -0.122, 0, 0.046);
  ring(mug, white, 0.095, 0, 0, 0.062, 0.073, 0.062);
  tube(mug, "#ff9907", 0, 0, 0, 0.082, 0.206, 0.082);
  tube(mug, "#ffdf8b", 0, -0.107, 0, 0.087, 0.022, 0.087);
  tube(mug, white, 0, 0.099, 0, 0.087, 0.048, 0.087);
  oval(mug, white, -0.034, 0.126, 0.018, 0.049, 0.031, 0.054);
  oval(mug, white, -0.042, 0.002, 0.071, 0.009, 0.071, 0.007);

  return (state) => {
    const { lean, breath, glance, nod, toast, sip, arm, swing, miss } = gesture(i, state);
    body.rotation.set(miss * 0.19, glance * 0.32, lean);
    body.position.y = breath;
    head.rotation.set(nod, glance, -lean);
    right.reach(0.422 - sip * 0.294, 0.287 + toast * 0.621 + sip * 0.395,
      0.323 + toast * 0.046 - sip * 0.063);
    right.hand.rotation.x = -sip * 0.94;
    left.reach(-0.355 - arm * 0.031 + swing * 0.09 + miss * 0.148,
      0.043 + arm * 0.935 + miss * 0.717, (seated ? 0.31 : 0.134) + arm * 0.018);
  };
}

// Une seule passe par forme pour tout le groupe. Les pivots ne sont pas dans la
// scène : leurs matrices sont locales au terrain, y compris au changement de mène.
export function createSupporters(places) {
  const root = new T.Group(), mesh = new T.Group(), batches = [];
  const material = new T.MeshLambertMaterial();
  function shape(geometry) {
    const parts = [];
    batches.push({ geometry, parts });
    return (parent, color, x, y, z, w, h, d) => {
      const node = joint(parent, x, y, z);
      node.scale.set(w, h, d);
      parts.push({ node, color });
      return node;
    };
  }
  const oval = shape(new T.SphereGeometry(1, 10, 7));
  const tube = shape(new T.CylinderGeometry(1, 1, 1, 12));
  const ring = shape(new T.TorusGeometry(1, 0.21, 5, 12));
  const poses = places.map((p, i) => supporter(root, p, i, oval, tube, ring));
  const draw = batches.map(({ geometry, parts }) => {
    const instances = new T.InstancedMesh(geometry, material, parts.length);
    instances.instanceMatrix.setUsage(T.DynamicDrawUsage);
    instances.frustumCulled = false;
    parts.forEach(({ color }, i) => instances.setColorAt(i, new T.Color(color)));
    mesh.add(instances);
    return () => {
      parts.forEach(({ node }, i) => instances.setMatrixAt(i, node.matrixWorld));
      instances.instanceMatrix.needsUpdate = true;
    };
  });
  return {
    mesh,
    update(state) {
      for (const pose of poses) pose(state);
      root.updateMatrixWorld();
      for (const refresh of draw) refresh();
    },
  };
}

// Sans WebGL, silhouettes simplifiées aux mêmes places et au même rythme.
export function paintSupporters(c, project, origin, places, state) {
  function oval(fill, x, y, w, h) {
    c.fillStyle = fill;
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, 2 * Math.PI);
    c.fill();
  }
  places.forEach(([x, z, , seat], i) => {
    const p = project(x - origin.x, 0, z - origin.z);
    if (p.scale <= 0 || p.x < -p.scale || p.x > c.canvas.width + p.scale) return;
    const [shirt, shorts, hat, shoes, skin, hair, size] = looks[i % looks.length];
    const { lean, breath, arm, swing, toast, sip, miss } = gesture(i, state);
    const h = seat ? seat + 0.11 : 0.81;
    c.save();
    c.translate(p.x, p.y);
    c.scale(p.scale * size, -p.scale * size);
    for (const s of [-1, 1]) {
      oval(skin, s * 0.15, h / 2, 0.088, h / 2);
      oval(shoes, s * 0.15, 0.065, 0.126, 0.077);
    }
    oval(shorts, 0, h - 0.085, 0.282, 0.23);
    c.translate(0, h + breath);
    c.rotate(lean);
    oval(shirt, 0, 0.29, 0.29, 0.35);
    oval(skin, 0, 0.756, 0.164, 0.183);
    oval(hair, 0, 0.701, 0.108, 0.033);
    oval("#192436", 0, 0.788, 0.153, 0.037);
    oval(hat, 0, 0.91, 0.17, 0.083);
    oval(hat, 0, 0.864, 0.222, 0.022);
    const glass = 0.41 - 0.37 * sip, level = 0.29 + toast * 0.63 + sip * 0.37;
    c.lineWidth = 0.125;
    c.lineCap = "round";
    c.strokeStyle = skin;
    c.beginPath();
    c.moveTo(-0.2, 0.52);
    c.lineTo(-0.4 + swing * 0.11, 0.08 + arm * 0.9 + miss * 0.68);
    c.moveTo(0.2, 0.52);
    c.lineTo(glass + 0.08, level);
    c.stroke();
    c.fillStyle = "#ed920a";
    c.fillRect(glass - 0.081, level - 0.11, 0.162, 0.22);
    oval("#fff9dc", glass, level + 0.11, 0.092, 0.042);
    c.restore();
  });
}
