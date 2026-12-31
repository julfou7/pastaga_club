import { clubShoe, shoesOn } from "./club-shoes.js";
// Additional pieces follow the existing rig. Local coordinates in metres.
import * as T from "three";
import { armGirth } from "./cup-shape.js";
import { jewelsOf } from "./bijoux.js";
import { outfit } from "./vestiaire.mjs";

const navy = 0x112542,
  gold = 0xf5bc52,
  ivory = 0xfdf8ea;
const up = new T.Vector3(0, 1, 0);
// `skeleton`: that of a copy, instead of the one of the body. `env`: what metal reflects.
export function clubKit(parent, parts, { skeleton = null, env = null } = {}) {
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
  function jewel(kind) {
    if (!mats.has(kind)) mats.set(kind, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, envMap: env, ...(kind === "metal" ? { roughness: 0.28, metalness: 0.75, envMapIntensity: 1.1 } : { roughness: 0.75, envMapIntensity: 0.4 }) }));
    return mats.get(kind);
  }
  function piece(group, geo, c, x = 0, y = 0, z = 0) {
    const m = new T.Mesh(geo, cloth(c));
    group.add(m);
    m.position.set(x, y, z);
    return m;
  }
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
    // The jewels follow the skin and the clothes: they have the bones of the body.
    for (const [kind, geometry] of Object.entries(jewelsOf(o, parts, who.rest, (name) => body.index(name)))) {
      const mesh = new T.SkinnedMesh(geometry, jewel(kind));
      mesh.bindMode = T.DetachedBindMode;
      mesh.bind(skeleton ?? body.skeleton, new T.Matrix4());
      mesh.frustumCulled = false;
      mesh.receiveShadow = true;
      root.add(mesh);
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
