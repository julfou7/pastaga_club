import { clubShoe, shoesOn } from "./club-shoes.js";
// Additional pieces follow the existing rig. Local coordinates in metres.
import * as T from "three";
import { armGirth } from "./cup-shape.js";
import { outfit } from "./vestiaire.mjs";

const navy = 0x112542,
  gold = 0xf5bc52,
  ivory = 0xfdf8ea;
const up = new T.Vector3(0, 1, 0);
// How far the clothes go on the left hip, a little to the back: what hangs from the belt lies on them, whatever the build.
// `drape(y)`: from the axis of the body, in metres, for a height at rest, as cloth hangs: never back under what holds it up.
const hip = { angle: 0.62, wide: 0.2, z: 0.01 };
function hipOf(parts) {
  const step = 0.02,
    out = new Map();
  for (const name of [Object.keys(parts).find((n) => n.startsWith("habit.") && parts[n].mesh.visible) ?? "polo", Object.keys(parts).find((n) => n.startsWith("bas.") && parts[n].mesh.visible) ?? "bermuda"]) {
    const list = parts[name]?.mesh.geometry.attributes.position?.array ?? [];
    for (let i = 0; i < list.length; i += 3) {
      const x = list[i], y = list[i + 1], z = list[i + 2] - hip.z;
      if (x <= 0.05 || y < 0.6 || y > 1.06 || Math.abs(Math.atan2(-z, x) - hip.angle) > hip.wide) continue;
      const row = Math.round(y / step);
      out.set(row, Math.max(out.get(row) ?? 0, Math.hypot(x, z)));
    }
  }
  return (y, from) => {
    let far = 0;
    for (let row = Math.round(from / step); row >= Math.round(y / step); row--) far = Math.max(far, out.get(row) ?? 0);
    return far || 0.2;
  };
}
export function clubKit(parent, parts) {
  const root = new T.Group(),
    hidden = [],
    poses = [],
    mats = new Map();
  parent.add(root);
  let current = null;
  const point = new T.Vector3();
  function clear() {
    for (const m of hidden) m.visible = true;
    hidden.length = poses.length = 0;
    root.traverse((m) => {
      m.geometry?.dispose();
      if (m.userData.shoe) {
        m.material.map?.dispose();
        m.material.dispose();
      }
      if (m.isInstancedMesh) {
        m.dispose();
        m.material.dispose();
      }
    });
    root.clear();
    current = null;
  }
  function cloth(c) {
    if (!mats.has(c)) mats.set(c, new T.MeshStandardMaterial({ color: c, side: T.DoubleSide, roughness: c === gold ? 0.38 : 0.85 }));
    return mats.get(c);
  }
  function piece(group, geo, c, x = 0, y = 0, z = 0) {
    const m = new T.Mesh(geo, cloth(c));
    group.add(m);
    m.position.set(x, y, z);
    return m;
  }
  const box = (g, c, x, y, z, w, h, d) => piece(g, new T.BoxGeometry(w, h, d), c, x, y, z);
  const round = (g, c, x, y, z, w, h, d) => {
    const m = piece(g, new T.SphereGeometry(1, 20, 12), c, x, y, z);
    m.scale.set(w, h, d);
    return m;
  };
  // `build`: that of lib/cup-shape.js. The sleeves follow the arms.
  function wear(next, who, body, build = 0) {
    if (current === next) return;
    clear();
    current = next;
    if (!next) return;
    const o = outfit(next);
    const bone = (name, offset = new T.Vector3()) => {
      const i = body.index(name),
        group = new T.Group();
      root.add(group);
      poses.push((b) => {
        group.quaternion.copy(b.turns[i]);
        group.position.copy(offset).applyQuaternion(group.quaternion).add(b.places[i]);
      });
      return group;
    };
    // Map a band between two joints. Axial scale follows the current bone length.
    function band(a, b, start, end, r1, r2, c) {
      const i = body.index(a),
        j = body.index(b);
      const tube = new T.CylinderGeometry(r2, r1, 1, 24, 12);
      if (end - start > 0.3) {
        const p = tube.attributes.position;
        for (let k = 0; k < p.count; k++) {
          const t = p.getY(k) + 0.5;
          const wrinkle = 1 + 0.018 * Math.sin(t * 24 + p.getX(k) * 32) * Math.sin(Math.PI * t);
          p.setXYZ(k, p.getX(k) * wrinkle, p.getY(k), p.getZ(k) * wrinkle);
        }
        tube.computeVertexNormals();
      }
      const m = piece(root, tube, c);
      poses.push((rig) => {
        const from = rig.places[i],
          to = rig.places[j];
        point.subVectors(to, from);
        m.scale.y = point.length() * (end - start);
        m.position.copy(from).addScaledVector(point, (start + end) / 2);
        m.quaternion.setFromUnitVectors(up, point.normalize());
      });
      return m;
    }
    if (clubShoe(o.pieds) && parts.chaussures?.mesh.visible) {
      hidden.push(parts.chaussures.mesh);
      parts.chaussures.mesh.visible = false;
    }
    const rest = (name) => new T.Vector3().fromArray(who.rest, body.index(name) * 3);
    const girth = armGirth(build);
    const sleeve = o.panel === 7 ? ivory : navy,
      trim = o.panel === 9 ? gold : ivory;
    for (const side of ["l", "r"]) {
      const a = "upperarm_" + side,
        b = "lowerarm_" + side,
        c = "hand_" + side;
      if (clubShoe(o.pieds)) {
        const foot = "foot_" + side;
        shoesOn(bone(foot), o.pieds, side === "l", rest(foot).y);
      }
      if (o.jacket) {
        // A single fabric surface. Each ring follows the arm centreline,
        // with a shared tangent through the elbow even when the arm bends.
        const joints = [a, b, c].map((key) => body.index(key));
        const rings = [
          [0.19, 0.055],
          [0.36, 0.066],
          [0.53, 0.069],
          [0.68, 0.066],
          [0.82, 0.061],
          [0.91, 0.06],
          [1, 0.059],
          [1.09, 0.058],
          [1.18, 0.057],
          [1.32, 0.055],
          [1.5, 0.051],
          [1.67, 0.045],
          [1.79, 0.042],
          [1.88, 0.038],
        ];
        const segments = 24;
        const geo = new T.CylinderGeometry(1, 1, 1, segments, rings.length - 1, true);
        const cloth = piece(root, geo, sleeve);
        cloth.frustumCulled = false;
        const { position, normal } = geo.attributes;
        const centers = rings.map(() => new T.Vector3());
        const tangent = new T.Vector3(),
          radial = new T.Vector3(),
          q = new T.Quaternion(),
          frame = new T.Quaternion();
        const circle = Array.from({ length: segments + 1 }, (_, i) => {
          const angle = (i * 2 * Math.PI) / segments;
          return new T.Vector3(Math.sin(angle), 0, Math.cos(angle));
        });
        poses.push((rig) => {
          const last = rings.length - 1;
          for (let j = 0; j <= last; j++) {
            const t = rings[j][0],
              k = t < 1 ? 0 : 1;
            centers[j].lerpVectors(rig.places[joints[k]], rig.places[joints[k + 1]], t - k);
          }
          // Transport the ring frame along the arm to avoid a twist at the joint.
          const axis = point.copy(up);
          frame.identity();
          for (let j = 0; j <= last; j++) {
            tangent.subVectors(centers[Math.max(0, j - 1)], centers[Math.min(last, j + 1)]).normalize();
            frame.premultiply(q.setFromUnitVectors(axis, tangent));
            axis.copy(tangent);
            for (let k = 0; k <= segments; k++) {
              const index = j * (segments + 1) + k;
              radial.copy(circle[k]).applyQuaternion(frame);
              normal.setXYZ(index, radial.x, radial.y, radial.z);
              radial.multiplyScalar(rings[j][1] * girth).add(centers[j]);
              position.setXYZ(index, radial.x, radial.y, radial.z);
            }
          }
          position.needsUpdate = normal.needsUpdate = true;
        });
        band(b, c, 0.82, 0.87, 0.041 * girth, 0.04 * girth, o.panel === 7 ? 0xbb2639 : trim);
        band(b, c, 0.88, 0.99, 0.04, 0.034, navy);
      }
    }
    if (o.poignet !== "aucun") {
      const watch = ["montre", "or"].includes(o.poignet);
      const r = o.jacket ? 0.044 : 0.037;
      const strap = band("lowerarm_l", "hand_l", o.poignet === "eponge" ? 0.74 : 0.87, 0.95, r, r - 0.002, watch ? navy : 0xe65239);
      if (watch) {
        round(strap, o.poignet === "or" ? gold : 0xcccccc, 0.002, 0, r, 0.022, 1, 0.007);

        round(strap, navy, 0.002, 0, r + 0.006, 0.016, 0.76, 0.003);
      } else band("lowerarm_l", "hand_l", 0.91, 0.925, r + 0.001, r + 0.001, ivory);
    }
    if (["chiffon", "metre", "aimant", "sacoche"].includes(o.ceinture)) {
      const waist = rest("pelvis"),
        top = waist.y + 0.018,
        drape = hipOf(parts),
        far = drape(top - 0.04, top + 0.02),
        [cos, sin] = [Math.cos(hip.angle), Math.sin(hip.angle)],
        belt = new T.Group();
      // Its x goes away from the hip.
      belt.position.set(far * cos, 0.018, hip.z - far * sin - waist.z);
      belt.rotation.y = hip.angle;
      bone("pelvis").add(belt);
      box(belt, navy, 0, -0.014, 0, 0.022, 0.04, 0.044);
      if (o.ceinture === "chiffon") {
        const geo = new T.PlaneGeometry(0.132, 0.245, 18, 24),
          p = geo.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i),
            y = p.getY(i);
          p.setXYZ(i, x * (0.79 - 1.4 * y), y + x * 0.18, 0.022 + 0.008 * Math.sin(133 * x) + drape(top - 0.122 + y, top) - far);
        }
        geo.computeVertexNormals();
        const towel = piece(belt, geo, ivory, 0, -0.122, 0);
        towel.rotation.y = Math.PI / 2;
        // Stitch stripes directly into the draped fabric.
        towel.material = [towel.material, mats.get(navy)];
        const row = 18 * 6;
        for (let j = 0; j < 24; j++) geo.addGroup(j * row, row, j === 20 || j === 22 ? 1 : 0);
      } else if (o.ceinture === "metre") {
        box(belt, 0xf7b82d, 0.02, -0.05, 0, 0.064, 0.072, 0.072);
        round(belt, navy, 0.052, -0.05, 0, 0.005, 0.022, 0.022);
      } else if (o.ceinture === "aimant") {
        box(belt, navy, 0.019, -0.1, 0, 0.007, 0.179, 0.007);
        piece(belt, new T.CylinderGeometry(0.023, 0.023, 0.024, 20), gold, 0.019, -0.19, 0);
      } else {
        box(belt, 0x66371e, 0.026, -0.063, 0, 0.066, 0.127, 0.14);
        box(belt, 0x96532a, 0.06, -0.048, 0, 0.014, 0.079, 0.14);
        round(belt, gold, 0.07, -0.068, 0, 0.005, 0.011, 0.011);
      }
    }
  }
  return {
    wear,
    materials() {
      const current = new Set();
      root.traverse((mesh) => {
        for (const material of [mesh.material ?? []].flat()) current.add(material);
      });
      return [...current];
    },
    shoeView(camera, left) {
      const shoe = root.getObjectByName(current?.pieds + (left ? "-g" : "-d"));
      if (!shoe) return;
      const target = shoe.localToWorld(new T.Vector3(0, 62, 69));
      camera.position.copy(shoe.localToWorld(new T.Vector3(left ? 780 : -780, 315, 285)));
      camera.lookAt(target);
      camera.fov = T.MathUtils.radToDeg(2 * Math.atan(Math.max(0.185, 0.39 / camera.aspect) / (2 * camera.position.distanceTo(target))));
      camera.updateProjectionMatrix();
    },
    pose(body) {
      for (const apply of poses) apply(body);
    },
    dispose() {
      clear();
      for (const m of mats.values()) m.dispose();
    },
  };
}
