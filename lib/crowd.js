import * as T from "three";
import { gesture, lineup } from "./supporters.js";
import { wardrobe } from "./wardrobe.js";

const up = new T.Vector3(0, 1, 0), axis = new T.Vector3(), bend = new T.Vector3();
const point = new T.Vector3();
function joint(parent, x = 0, y = 0, z = 0) {
  const part = new T.Object3D();
  part.position.set(x, y, z);
  parent.add(part);
  return part;
}

function segment(node, start, end) {
  axis.subVectors(end, start);
  node.scale.y = axis.length();
  node.position.copy(start);
  node.quaternion.setFromUnitVectors(up, axis.normalize());
}

// Un triangle épaule-coude-poignet. Les deux os gardent leur longueur et la
// main tient son accessoire pendant la montée comme pendant la descente.
function arm(body, side, p, part) {
  const carries = side === p.hand && p.item;
  const shoulder = new T.Vector3(side * (p.shape === "fitted" ? .158 : .184), .439, 0);
  const upper = part(body, "arm", p.skin);
  const sleeve = part(body, p.row ? "farSleeve" : "sleeve", p.shirt);
  const lower = part(body, "forearm", p.skin);
  const hand = part(body, p.row ? "farHand" : "hand", p.skin);
  const drink = carries && part(body, p.item, "#fff");
  const elbow = new T.Vector3(), wrist = new T.Vector3();
  const free = side !== p.hand;
  function reach(s) {
    const seated = !!p.seat;
    // Au repos, avant-bras sur les cuisses, mains jointes ou main à la taille.
    const together = seated && !p.item && p.habit % 2 === 0;
    const hip = !seated && free && p.habit !== 0;
    if (together) wrist.set(side * .081, .19 + s.shift * side, .385);
    else if (hip) wrist.set(side * .225, .132, .077);
    else if (seated) wrist.set(side * .149, .14 + s.shift * side, .304);
    else wrist.set(side * .238, -.08 + s.shift * side, .096 + s.shift);
    let pitch = together ? 1.49 : seated ? 1.72 : hip ? 2 : 2.92;
    let roll = side * (together ? .48 : hip ? .72 : -.14);
    if (carries) {
      wrist.set(side * .212, .179 + s.shift, .287);
      wrist.lerp(point.set(side * .063, .514, .236), s.sip);
      wrist.lerp(point.set(side * .248, .804, .289), s.toast);
      pitch = 1.08 - .49 * s.sip - .81 * s.toast;
      roll = side * .76;
    } else {
      const salute = s.cheer * (free || p.habit === 0 ? 1 : .28);
      const high = .829 + .101 * Math.sin(p.phase);
      const touch = free ? s.temple : 0;
      const talk = free ? s.talk : 0;
      wrist.lerp(point.set(side * .184, .347, .354), talk);
      wrist.lerp(point.set(side * .118, .533, .151), touch);
      wrist.lerp(point.set(side * (s.gap + .022), .353, .346), s.clap);
      wrist.lerp(point.set(side * .212 + s.wave, high + s.wave, .216), salute);
      pitch += (1.02 - pitch) * talk + (.13 - pitch) * touch
        + (.22 - pitch) * s.clap + (.11 - pitch) * salute;
      roll *= 1 - Math.max(touch, s.clap, salute, talk);
      roll += side * (.27 * touch + .26 * s.clap) + s.wave * 3;
    }
    // Limiter la portée avant de résoudre le coude, y compris pendant une transition.
    axis.subVectors(wrist, shoulder).clampLength(.05, .56);
    wrist.addVectors(shoulder, axis);
    hand.position.copy(wrist);
    hand.rotation.set(pitch, side * (1.19 + .38 * s.clap), roll, "ZXY");
    if (carries) {
      hand.scale.y = .73;
      drink.position.copy(wrist);
      drink.position.x -= side * .049;
      drink.position.y += .051;
      drink.position.z += .053 - s.sip * .074;
      drink.rotation.x = -s.sip * (p.item === "sandwich" ? .56 : 1.04);
    }
    axis.subVectors(wrist, shoulder);
    const distance = axis.length();
    axis.normalize();
    // Humérus de 30 cm, avant-bras de 26 cm.
    const along = (distance * distance + .30 ** 2 - .26 ** 2) / (2 * distance);
    bend.set(side * (hip && !carries ? .58 : .32) * (1 - .78 * s.cheer), -1, -.62);
    bend.addScaledVector(axis, -bend.dot(axis)).normalize();
    elbow.copy(shoulder).addScaledVector(axis, along)
      .addScaledVector(bend, Math.sqrt(Math.max(0, .30 ** 2 - along ** 2)));
    segment(upper, shoulder, elbow);
    sleeve.position.copy(upper.position);
    sleeve.quaternion.copy(upper.quaternion);
    sleeve.scale.y = upper.scale.y;
    segment(lower, elbow, wrist);
  }
  return reach;
}

function character(p, part) {
  const root = new T.Object3D();
  root.position.set(p.x, p.seat ? p.seat + .104 * p.size : .918 * p.size, -p.z);
  root.rotation.y = p.yaw;
  root.scale.set(p.size * p.width, p.size, p.size);
  const body = joint(root);
  const farTops = { straight: "farStraight", fitted: "farFitted", broad: "farBroad" };
  part(body, (p.row && farTops[p.shape]) || p.shape, p.shirt);
  part(body, "neck", p.skin);
  const head = joint(body);
  part(root, "hips", p.pants);
  const left = arm(body, -1, p, part), right = arm(body, 1, p, part);
  const ankleHeight = p.seat ? (p.row ? -.43 : -p.seat / p.size - .014) : -.828;
  const stance = .112 + .014 * p.habit;
  for (const sign of [-1, 1]) {
    const hip = new T.Vector3(.088 * sign, 0, 0);
    const knee = new T.Vector3(sign * (p.seat ? stance : .102), p.seat ? -.01 : -.425, p.seat ? .393 : .036);
    const ankle = new T.Vector3(stance * sign, ankleHeight,
      p.seat ? .32 + sign * .048 * p.hand : .062 * sign * p.hand);
    const thigh = part(root, p.shorts ? "shorts" : "thigh", p.pants);
    segment(thigh, hip, knee);
    if (p.shorts) segment(part(root, "knee", p.skin), hip, knee);
    segment(part(root, p.shorts ? "calf" : "shin", p.shorts ? p.skin : p.pants), knee, ankle);
    const shoe = part(root, p.row ? "farShoe" : p.clogs ? "clog" : "trainer", p.clogs || "#fff");
    shoe.position.copy(ankle);
    shoe.position.y -= .09;
    shoe.rotation.y = sign * .17;
  }
  root.updateMatrixWorld();
  const pose = {};
  const bounds = new T.Sphere(root.position, 1.36);
  function update(state) {
    const s = gesture(p, state, pose);
    body.rotation.set(s.lean, s.turn * .28, s.roll, "YXZ");
    body.position.set(p.seat ? 0 : s.shift * .51, s.breath, 0);
    head.position.set(.035 * Math.sin(s.turn), .664 - .036 * s.nod, .035 + .07 * s.nod);
    left(s);
    right(s);
    body.updateMatrixWorld(true);
  }
  return { p, bounds, head, pose, update };
}

// Portraits issus des modèles du club vus de cinq angles, atlas de 5 × 16 cases.
// Un seul tampon pour les visages. Le cou et le buste pilotent leur position.
function faces(mesh, people, texture) {
  const g = new T.BufferGeometry(), n = people.length;
  const positions = new T.BufferAttribute(new Float32Array(12 * n), 3);
  const uv = new T.BufferAttribute(new Float32Array(8 * n), 2);
  const colors = new T.BufferAttribute(new Float32Array(12 * n), 3);
  const indices = [];
  for (let i = 0; i < n * 4; i += 4) indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
  g.setIndex(indices);
  g.setAttribute("position", positions);
  g.setAttribute("uv", uv);
  g.setAttribute("color", colors);
  const map = new T.MeshBasicMaterial({ map: texture, alphaTest: .39, vertexColors: true });
  const portraits = new T.Mesh(g, map);
  portraits.frustumCulled = false;
  mesh.add(portraits);
  const center = new T.Vector3(), right = new T.Vector3(), vertical = new T.Vector3();
  const local = new T.Matrix4();
  return function update(visible, eye, cam) {
    let v = 0;
    right.setFromMatrixColumn(cam.matrixWorld, 0);
    vertical.setFromMatrixColumn(cam.matrixWorld, 1);
    // Le décor peut faire demi-tour : les visages se placent dans son repère.
    local.copy(mesh.matrixWorld).invert();
    right.transformDirection(local);
    vertical.transformDirection(local);
    for (const { p, head, pose: s, light } of visible) {
      center.setFromMatrixPosition(head.matrixWorld);
      const azimuth = Math.atan2(eye.x - center.x, eye.z - center.z);
      const delta = azimuth - p.yaw - s.turn;
      const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
      const angle = Math.min(4, Math.round(Math.abs(turn) / .384));
      const roll = s.roll - s.nod * Math.sin(turn);
      const cos = Math.cos(roll), sin = Math.sin(roll);
      // Avancer la surface au niveau des joues pour que le cou ne masque pas le menton.
      center.addScaledVector(axis.subVectors(eye, center).normalize(), .087 * p.size);
      const size = .421 * p.size;
      for (let j = 0; j < 4; j++) {
        const u = j === 1 || j === 2 ? 1 : 0, y = j >= 2 ? 1 : 0;
        const x0 = (u - .5) * size, y0 = (y - .5) * size;
        point.copy(center)
          .addScaledVector(right, x0 * cos - y0 * sin)
          .addScaledVector(vertical, x0 * sin + y0 * cos);
        positions.setXYZ(v, point.x, point.y, point.z);
        colors.setXYZ(v, light, light, light);
        uv.setXY(v++, (angle + (turn < 0 ? 1 - u : u)) / 5, 1 - (p.id + 1 - y) / 16);
      }
    }
    g.setDrawRange(0, v / 4 * 6);
    positions.needsUpdate = uv.needsUpdate = colors.needsUpdate = true;
  };
}

export function createCrowd(places, texture, night) {
  const shapes = wardrobe(), mesh = new T.Group();
  const material = new T.MeshLambertMaterial({ vertexColors: true });
  const batches = new Map();
  const people = lineup(places).map((p) => {
    const light = night ? .94 - .12 * p.row : 1;
    const parts = [];
    function part(parent, name, tint) {
      if (!batches.has(name)) batches.set(name, { count: 0 });
      const batch = batches.get(name);
      batch.count++;
      const node = joint(parent);
      parts.push({ node, batch, color: new T.Color(tint).multiplyScalar(light) });
      return node;
    }
    return { ...character(p, part), parts, light };
  });
  for (const [name, batch] of batches) {
    const group = new T.InstancedMesh(shapes[name], material, batch.count);
    group.instanceMatrix.setUsage(T.DynamicDrawUsage);
    group.setColorAt(0, new T.Color());
    group.instanceColor.setUsage(T.DynamicDrawUsage);
    group.name = name;
    group.frustumCulled = false;
    mesh.add(group);
    batch.group = group;
  }
  const portraits = faces(mesh, people, texture);
  const matrix = new T.Matrix4(), frustum = new T.Frustum(), eye = new T.Vector3();
  const visible = [];
  return {
    mesh,
    update(cam, state) {
      mesh.updateWorldMatrix(true, false);
      mesh.worldToLocal(eye.copy(cam.position));
      matrix.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(mesh.matrixWorld);
      frustum.setFromProjectionMatrix(matrix);
      visible.length = 0;
      for (const actor of people) {
        if (!frustum.intersectsSphere(actor.bounds)) continue;
        actor.update(state);
        visible.push(actor);
      }
      for (const { group } of batches.values()) group.count = 0;
      for (const actor of visible) {
        for (const { node, batch: { group }, color } of actor.parts) {
          group.setMatrixAt(group.count, node.matrixWorld);
          group.setColorAt(group.count++, color);
        }
      }
      for (const { group } of batches.values()) {
        group.instanceMatrix.needsUpdate = true;
        group.instanceColor.needsUpdate = true;
      }
      portraits(visible, eye, cam);
    },
  };
}
