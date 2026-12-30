import { clubShoe, shoesOn } from "./club-shoes.js";
// Additional pieces follow the existing rig. Local coordinates in metres.
import * as T from "three";
import { armGirth } from "./cup-shape.js";
import { outfit } from "./vestiaire.mjs";
import { groups } from "./perso.mjs";

const navy = 0x112542,
  gold = 0xf5bc52,
  ivory = 0xfdf8ea;
const smooth = T.MathUtils.smoothstep;
const up = new T.Vector3(0, 1, 0);
// How far the clothes go on the left hip, a little to the back: what hangs from the belt lies on them, whatever the build.
// `drape(y)`: from the axis of the body, in metres, for a height at rest, as cloth hangs: never back under what holds it up.
const hip = { angle: 0.62, wide: 0.2, z: 0.01 };
function hipOf(parts) {
  const step = 0.02,
    out = new Map();
  for (const name of ["polo", "bermuda"]) {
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
// Trousers are the shorts made longer: they keep the waist and the build of the person, and bend with each leg. Below `y`,
// what went down to the knee goes down to the ankle. `cut`: how wide a leg is, in metres, by height.
const longer = { from: 0.78, hem: 0.585, to: 0.088 },
  cut = [[0.088, 0.067], [0.3, 0.076], [0.5, 0.083], [0.78, 0.1]];
function wideAt(y) {
  const i = Math.max(1, cut.findIndex(([to]) => y <= to)),
    [[a, from], [b, to]] = [cut[i - 1], cut[i]];
  return from + (to - from) * Math.max(0, (y - a) / (b - a));
}
function trousersOf({ mesh }, rest, body) {
  const { position, skinIndex, skinWeight } = mesh.geometry.attributes,
    points = position.array.slice(),
    bones = new Float32Array(position.count * 4),
    weights = new Float32Array(position.count * 4),
    legs = ["l", "r"].map((side) => ["thigh_", "calf_", "foot_"].map((bone) => ({ bone: body.index(bone + side), at: rest(bone + side) }))),
    middle = ([hip, knee, foot], y) => {
      const [a, b] = y > knee.at.y ? [hip.at, knee.at] : [knee.at, foot.at],
        t = Math.min(1, (a.y - y) / (a.y - b.y));
      // The calf is behind its bone.
      return [a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t - 0.018 * smooth(y, 0.1, 0.3) * (1 - smooth(y, 0.4, 0.55))];
    };
  for (let i = 0; i < position.count; i++) {
    const held = new Map();
    for (const key of ["getX", "getY", "getZ", "getW"]) {
      const w = skinWeight[key](i);
      if (w) held.set(skinIndex[key](i), (held.get(skinIndex[key](i)) ?? 0) + w);
    }
    const [x, y, z] = points.slice(3 * i, 3 * i + 3);
    if (y < longer.from) {
      const leg = legs.find(([, knee]) => knee.at.x * x > 0) ?? legs[0],
        s = Math.min(1, (longer.from - y) / (longer.from - longer.hem)),
        down = longer.from - s * (longer.from - longer.to),
        [cx, cz] = middle(leg, y),
        [nx, nz] = middle(leg, down),
        r = Math.hypot(x - cx, z - cz) || 1e-6,
        tight = smooth(s, 0, 0.45),
        // A little of the folds stays.
        wide = r + (wideAt(down) + 0.2 * Math.max(-0.02, Math.min(0.02, r - 0.1)) - r) * tight;
      points[3 * i] = nx + ((x - cx) / r) * wide;
      points[3 * i + 1] = down;
      points[3 * i + 2] = nz + ((z - cz) / r) * wide;
      const own = smooth(s, 0, 0.25),
        calf = 1 - smooth(down, leg[1].at.y - 0.07, leg[1].at.y + 0.07);
      for (const [bone, w] of held) held.set(bone, w * (1 - own));
      for (const [{ bone }, w] of [[leg[0], 1 - calf], [leg[1], calf]]) held.set(bone, (held.get(bone) ?? 0) + w * own);
    }
    const four = [...held].sort((a, b) => b[1] - a[1]).slice(0, 4),
      all = four.reduce((sum, [, w]) => sum + w, 0);
    four.forEach(([bone, w], k) => {
      bones[4 * i + k] = bone;
      weights[4 * i + k] = w / all;
    });
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.BufferAttribute(points, 3));
  geometry.setAttribute("skinIndex", new T.BufferAttribute(bones, 4));
  geometry.setAttribute("skinWeight", new T.BufferAttribute(weights, 4));
  geometry.setIndex([...mesh.geometry.index.array]);
  geometry.computeVertexNormals();
  return geometry;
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
  // Under the polo, as the shorts are (`layers` in lib/lanceur.js): a little further from the eye above its hem.
  function legCloth(c) {
    const key = "legs" + c;
    if (!mats.has(key)) {
      const m = cloth(c).clone();
      m.onBeforeCompile = (shader) => {
        shader.vertexShader = shader.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
          {
            vec4 other = projectionMatrix * vec4(mvPosition.xy, mvPosition.z - 0.05 * smoothstep(0.68, 0.76, position.y), 1.0);
            gl_Position.z = other.z / other.w * gl_Position.w;
          }`);
      };
      m.customProgramCacheKey = () => "trousers";
      mats.set(key, m);
    }
    return mats.get(key);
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
    const o = outfit(next),
      color = (id) => groups[id].options[o[id]].color;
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
        // Dark shoulder yoke, contrast piping, light forearm. One continuous sleeve.
        if (o.panel === 7) {
          for (const colour of [navy, 0xbb2639]) {
            if (!mats.has(colour)) mats.set(colour, new T.MeshStandardMaterial({ color: colour, side: T.DoubleSide, roughness: .85 }));
          }
          cloth.material = [mats.get(navy), mats.get(0xbb2639), mats.get(ivory)];
          const stride = segments * 6;
          // CylinderGeometry indexes vertical strips. Order by ring for horizontal piping.
          const triangles = [];
          for (let j = 0; j < rings.length - 1; j++) {
            for (let k = 0; k < segments; k++) {
              const top = j * (segments + 1) + k, bottom = top + segments + 1;
              triangles.push(top, bottom, top + 1, bottom, bottom + 1, top + 1);
            }
          }
          geo.setIndex(triangles);
          geo.clearGroups();
          geo.addGroup(0, 4 * stride, 0);
          geo.addGroup(4 * stride, stride, 1);
          geo.addGroup(5 * stride, (rings.length - 6) * stride, 2);
        }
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
      if (o.bas === "survet") band("calf_" + side, "foot_" + side, 0.86, 0.9, 0.077, 0.076, ivory);
    }
    if (o.trousers && parts.bermuda?.mesh.skeleton) {
      const { skeleton } = parts.bermuda.mesh,
        trousers = new T.SkinnedMesh(trousersOf(parts.bermuda, rest, body), legCloth(o.bas === "survet" ? navy : color("bascol")));
      trousers.bindMode = T.DetachedBindMode;
      trousers.bind(skeleton, new T.Matrix4());
      trousers.frustumCulled = false;
      trousers.castShadow = trousers.receiveShadow = true;
      root.add(trousers);
      hidden.push(parts.bermuda.mesh);
      parts.bermuda.mesh.visible = false;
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
    fade(alpha) {
      root.visible = alpha > 0.02;
      for (const m of mats.values()) {
        m.transparent = alpha < 1;
        m.opacity = alpha;
      }
      if (clubShoe(current?.pieds))
        root.traverse((m) => {
          if (m.userData.shoe) {
            m.material.transparent = alpha < 1;
            m.material.opacity = alpha;
          }
        });
    },
    dispose() {
      clear();
      for (const m of mats.values()) m.dispose();
    },
  };
}
