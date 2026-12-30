// The players who wait on the edge of the terrain, as lib/sideline.mjs says: how they stand, walk and move their hands, and
// their shadows. Their bodies come from lib/lanceur.js. Nothing was filmed for them: the feet and the hands go where they must,
// and the limbs follow. Described in docs/MISE-EN-SCENE.md.
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { sideline } from "./sideline.mjs";

const { PI, sin, cos, min, max } = Math,
  tau = 2 * PI,
  clamp = (v, a, b) => min(b, max(a, v)),
  smooth = (a, b, v) => { const u = clamp((v - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };

// ---- How they stand

// Where each hand goes, from the middle of the hips, in metres: { p: [aside, up, ahead], out: which way the elbow goes, turn: how far
// the forearm turns, curl: of the fingers }. The left one is the mirror of the right one, unless there are two.
const holds = {
  hang: { p: [0.265, -0.085, 0.045], out: [0.25, 0, -1], turn: 0.25, curl: 0.55 },
  hips: { p: [0.2, 0.085, 0.05], out: [1, 0.1, -0.35], turn: -0.5, curl: 0.35 },
  back: { p: [0.045, 0.0, -0.215], out: [1, 0, -0.5], turn: 0.9, curl: 0.5, other: { p: [0.03, 0.035, -0.235] } },
  fold: { p: [-0.035, 0.27, 0.185], out: [0.8, -0.7, 0.1], turn: 0.3, curl: 0.5, other: { p: [-0.04, 0.215, 0.225] } },
  talk: { p: [0.235, 0.2, 0.36], out: [0.6, -0.8, -0.2], turn: 1.1, curl: 0.3, other: { p: [0.27, -0.06, 0.09], out: [0.3, 0, -1], turn: 0.25 } },
  point: { p: [0.2, 0.33, 0.6], out: [0.5, -0.9, 0], turn: 0.2, curl: 0.6, other: { p: [0.2, 0.085, 0.05], out: [1, 0.1, -0.35], turn: -0.5 } },
  fist: { p: [0.27, 0.56, 0.26], out: [0.6, -0.7, 0.1], turn: 0.3, curl: 1.5, other: { p: [0.265, -0.085, 0.045], out: [0.25, 0, -1], turn: 0.25, curl: 1.2 } },
  cheer: { p: [0.31, 0.93, 0.08], out: [1, -0.2, 0.2], turn: 0.2, curl: 1.3 },
  sigh: { p: [0.2, 0.085, 0.05], out: [1, 0.1, -0.35], turn: -0.5, curl: 0.35 },
};
const X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0), Z = new T.Vector3(0, 0, 1),
  one = new T.Vector3(1, 1, 1),
  a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), d = new T.Vector3(), at = new T.Vector3(), way = new T.Vector3(), knee = new T.Vector3(),
  q = new T.Quaternion(), r = new T.Quaternion(), basis = new T.Matrix4(), other = new T.Matrix4();
// The turn that brings a limb from rest, along `from` with its bend towards `bend`, to `to` and `bent`.
function limb(from, bend, to, bent, out) {
  const frame = (along, side, m) => {
    a.copy(along).normalize();
    c.crossVectors(a, side).normalize();
    b.crossVectors(c, a);
    return m.makeBasis(a, b, c);
  };
  frame(from, bend, basis).transpose();
  return out.setFromRotationMatrix(frame(to, bent, other).multiply(basis));
}

export function createStance({ names, parents, rest, bones, skeleton }) {
  const n = names.length,
    joints = names.map((_, i) => new T.Vector3().fromArray(rest, 3 * i)),
    link = joints.map((p, i) => (parents[i] < 0 ? p.clone() : p.clone().sub(joints[parents[i]]))),
    local = names.map(() => new T.Quaternion()),
    turn = names.map(() => new T.Quaternion()),
    place = names.map(() => new T.Vector3()),
    set = names.map(() => false), // turns given as a whole, not from their parent
    bone = (name) => names.indexOf(name),
    [pelvis, spine1, spine2, spine3, neck, head] = ["pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "head"].map(bone),
    sides = ["r", "l"].map((s) => {
      const [upper, lower, hand, thigh, calf, foot, ball, clavicle] = ["upperarm_", "lowerarm_", "hand_", "thigh_", "calf_", "foot_", "ball_", "clavicle_"].map((k) => bone(k + s)),
        arm = joints[lower].clone().sub(joints[upper]),
        fore = joints[hand].clone().sub(joints[lower]),
        up = joints[calf].clone().sub(joints[thigh]),
        shin = joints[foot].clone().sub(joints[calf]),
        across = joints[bone("index_01_" + s)].clone().sub(joints[bone("pinky_01_" + s)]).normalize();
      return {
        s, sign: s === "l" ? 1 : -1, upper, lower, hand, thigh, calf, foot, ball, clavicle, arm, fore, up, shin,
        // Which way the elbow and the knee stick out at rest.
        elbow: arm.clone().normalize().sub(fore.clone().normalize()), kneed: up.clone().normalize().sub(shin.clone().normalize()).setX(0).add(new T.Vector3(0, 0, 0.02)),
        fingers: ["index", "middle", "ring", "pinky"].flatMap((f) => [1, 2, 3].map((k) => bone(`${f}_0${k}_${s}`))),
        thumbs: [1, 2, 3].map((k) => bone(`thumb_0${k}_${s}`)),
        across, now: { p: new T.Vector3(), out: new T.Vector3(), turn: 0, curl: 0 },
      };
    }),
    legs = joints[bone("thigh_l")].y - joints[bone("foot_l")].y,
    // Someone small has shorter arms, and hips closer to the ground.
    size = legs / 0.858,
    stand = joints[bone("foot_l")].y;
  let begun = false;
  // Everything between two bones that are placed by hand follows its parent.
  function follow(i) {
    if (parents[i] < 0) return;
    if (!set[i]) turn[i].copy(turn[parents[i]]).multiply(local[i]);
    place[i].copy(link[i]).applyQuaternion(turn[parents[i]]).add(place[parents[i]]);
  }
  // Two bones towards `goal`, bent towards `bent`. All in the frame of the body.
  function reach(from, first, second, goal, bent) {
    const [l1, l2] = [first.length(), second.length()];
    way.copy(goal).sub(from);
    const long = clamp(way.length(), 0.25, 0.998 * (l1 + l2));
    way.normalize();
    const along = (long * long + l1 * l1 - l2 * l2) / (2 * long);
    knee.copy(bent).addScaledVector(way, -bent.dot(way)).normalize();
    return { elbow: d.copy(from).addScaledVector(way, along).addScaledVector(knee, Math.sqrt(max(0, l1 * l1 - along * along))), end: at.copy(from).addScaledVector(way, long) };
  }
  // `p`: someone of lib/sideline.mjs. `time`: in seconds. `dt`: since the last time. `over`: whether they step over the boards.
  return function pose(p, time, dt, over = 0) {
    const t = time + 40 * p.seed,
      { seed } = p,
      speed = p.speed / sideline.pace,
      moves = max(speed, 0.55 * p.turning),
      does = holds[p.does] ?? holds.hang,
      breath = sin(t * 1.5),
      // The weight goes from one leg to the other now and then.
      lean = (1 - moves) * clamp(1.6 * sin(t * 0.23 + 5 * seed) + 0.6 * sin(t * 0.11), -1, 1),
      step = p.step * tau,
      jump = p.act === "cheer" ? Math.abs(sin(t * 7)) * 0.05 : 0,
      talks = p.talk;
    local.forEach((l) => l.identity());
    set.fill(false);
    // The hips.
    place[pelvis].copy(joints[pelvis]).add(a.set(0.028 * lean + 0.014 * speed * sin(step), -0.018 - 0.012 * moves + 0.013 * speed * cos(2 * step) + jump - 0.01 * Math.abs(lean), 0.004));
    turn[pelvis].setFromAxisAngle(Y, 0.1 * speed * sin(step)).multiply(q.setFromAxisAngle(Z, 0.045 * lean));
    // The back.
    const bend = 0.02 + 0.035 * speed + (p.act === "sigh" ? 0.09 : 0) + 0.02 * talks * sin(t * 2.3) + 0.012 * breath + (p.does === "point" ? 0.05 : 0),
      yaw = -p.head.yaw;
    for (const i of [spine1, spine2, spine3])
      local[i].setFromAxisAngle(X, bend / 3).multiply(q.setFromAxisAngle(Y, yaw * 0.07 - 0.055 * speed * sin(step) + 0.012 * talks * sin(t * 1.7))).multiply(q.setFromAxisAngle(Z, -0.026 * lean));
    // The head: a nod for whoever listens, and for whoever talks.
    const nod = (p.nods ? 0.09 * max(0, sin(t * 5.2)) * smooth(0.35, 0.8, sin(t * 0.9 + 9 * seed)) : 0) + 0.05 * talks * sin(t * 4.1) * sin(t * 1.3),
      tilt = 0.05 * sin(t * 0.37 + 7 * seed) + 0.05 * talks * sin(t * 1.9);
    local[neck].setFromAxisAngle(Y, yaw * 0.32).multiply(q.setFromAxisAngle(X, p.head.pitch * 0.35 - bend * 0.5));
    local[head].setFromAxisAngle(Y, yaw * 0.47).multiply(q.setFromAxisAngle(X, p.head.pitch * 0.6 - bend * 0.5 + nod)).multiply(q.setFromAxisAngle(Z, tilt));
    for (const i of [spine1, spine2, spine3, neck, head]) follow(i);
    const ease = begun ? 1 - Math.exp(-dt / 0.17) : 1;
    for (const side of sides) {
      const { sign, now } = side,
        right = sign < 0,
        // Whoever points uses the hand on that side.
        leads = p.does === "point" && p.aims ? ((yaw > 0) === !right) : right === seed < 0.75,
        // Some only raise one arm, or put one hand on the hip.
        half = p.does === "hips" && seed > 0.55 && !leads,
        to = half ? holds.hang : leads ? does : { ...does, ...does.other };
      a.fromArray(to.p).multiplyScalar(size);
      if (p.does === "talk" && leads) a.add(b.set(0.05 * sin(t * 2.1), 0.075 * sin(t * 3.3) * (0.5 + 0.5 * sin(t * 0.8)), 0.05 * sin(t * 2.7)));
      if (p.does === "talk" && !leads && sin(t * 0.7) > 0.2) a.set(0.24, 0.13 + 0.05 * sin(t * 3.1), 0.3).multiplyScalar(size);
      if (p.act === "cheer") a.y += 0.05 * sin(t * 9 + sign);
      if (p.act === "fist" && leads) a.y += 0.07 * sin(t * 11);
      if (to === holds.hang) a.add(b.set(0.012 * speed, 0.03 * speed, 0.19 * speed * -sign * sin(step) - 0.004 * breath));
      a.x *= sign;
      now.p.lerp(a, begun && to === holds.hang && speed > 0.5 ? max(ease, 0.35) : ease);
      now.out.lerp(b.fromArray(to.out ?? does.out).setX((to.out ?? does.out)[0] * sign), ease);
      now.turn += ((to.turn ?? does.turn) - now.turn) * ease;
      now.curl += ((to.curl ?? does.curl) - now.curl) * ease;
      // The shoulder goes up with the arm.
      const raised = smooth(0.35, 0.9, now.p.y / size);
      local[side.clavicle].setFromAxisAngle(Z, sign * (0.3 * raised + 0.01 * breath));
      follow(side.clavicle);
      set[side.upper] = set[side.lower] = true;
      follow(side.upper);
      // The hands go with the hips when they hang, with the chest otherwise.
      const chest = smooth(-0.05, 0.12, now.p.y);
      q.copy(turn[pelvis]).slerp(turn[spine3], chest);
      if (p.does === "point" && leads && p.aims) q.premultiply(r.setFromAxisAngle(Y, yaw * 0.6));
      const goal = c.copy(now.p).applyQuaternion(q).add(place[pelvis]).clone(),
        bent = now.out.clone().applyQuaternion(q),
        { elbow, end } = reach(place[side.upper], side.arm, side.fore, goal, bent),
        e = elbow.clone(),
        h = end.clone();
      limb(side.arm, side.elbow, e.clone().sub(place[side.upper]), bent, turn[side.upper]);
      const fore = h.sub(e);
      limb(side.fore, side.elbow, fore, bent, turn[side.lower]);
      turn[side.lower].premultiply(r.setFromAxisAngle(fore.clone().normalize(), sign * now.turn));
      for (const [k, i] of side.fingers.entries()) local[i].setFromAxisAngle(side.across, -sign * now.curl * [0.55, 0.75, 0.5][k % 3]);
      for (const [k, i] of side.thumbs.entries()) local[i].setFromAxisAngle(side.across, -sign * now.curl * [0.12, 0.25, 0.3][k]);
      // The legs. A foot stays where it is while it is down: it goes back as fast as the body goes forward.
      const phase = (p.step + (right ? 0.5 : 0)) % 1,
        down = 0.6,
        // How far the body goes while one foot is down.
        stride = (p.speed * down) / (0.55 + 0.4 * max(moves, 0.02)),
        swing = phase > down ? (phase - down) / (1 - down) : 0,
        ahead = phase < down ? stride * (0.5 - phase / down) : stride * (-0.5 + swing * swing * (3 - 2 * swing)),
        lift = swing ? sin(swing * PI) : 0,
        drift = p.speed > 0.05 && Math.abs(p.drift ?? 0) > 0.3 ? p.drift : 0,
        // Heel first, then the toes push.
        roll = speed * (swing ? 0.75 * (1 - smooth(0, 0.35, swing)) * 1 - 0.32 * smooth(0.55, 1, swing) : -0.32 * (1 - smooth(0, 0.14, phase)) + 0.75 * smooth(0.42, down, phase)),
        width = joints[side.foot].x * (1 - 0.35 * speed) - sign * 0.02,
        spread = sign * (0.13 + 0.1 * seed) * (1 - 0.7 * speed),
        idle = 1 - moves,
        foot = new T.Vector3(width + -sin(drift) * ahead, stand + (0.05 * moves + 0.17 * over) * lift + jump + 0.115 * max(0, roll), cos(drift) * ahead + joints[side.foot].z + idle * (sign > 0 ? 0.03 : -0.03) * (seed > 0.5 ? 1 : -1) + 0.02 * roll);
      set[side.thigh] = set[side.calf] = set[side.foot] = true;
      follow(side.thigh);
      const point = c.set(sin(spread * 0.7) + 0.0, 0.05, 1).clone(),
        leg = reach(place[side.thigh], side.up, side.shin, foot, point),
        k = leg.elbow.clone(),
        f = leg.end.clone();
      limb(side.up, side.kneed, k.clone().sub(place[side.thigh]), point, turn[side.thigh]);
      limb(side.shin, side.kneed, f.sub(k), point, turn[side.calf]);
      turn[side.foot].setFromAxisAngle(Y, spread * 0.6).multiply(q.setFromAxisAngle(X, roll));
      local[side.ball].setFromAxisAngle(X, -0.8 * max(0, roll) * (swing ? 1 - swing : 1));
    }
    begun = true;
    for (let i = 0; i < n; i++) {
      follow(i);
      bones[i].matrixWorld.compose(place[i], turn[i], one);
    }
    skeleton.update();
  };
}

// ---- Their shadows

// Each one has a square of one picture, seen from the sun, laid at their feet. It is drawn once for two pictures.
const cells = [3, 2],
  fine = 256;
function createShades(air, daylight) {
  const target = new T.WebGLRenderTarget(cells[0] * fine, cells[1] * fine, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }),
    scene = new T.Scene(),
    eye = new T.Camera(),
    sun = new T.Vector3(...air.sun).normalize(),
    long = min(3, (1.8 * Math.hypot(sun.x, sun.z)) / sun.y),
    half = long / 2 + 0.62,
    flat = new T.PlaneGeometry(2, 2).rotateX(-PI / 2);
  scene.matrixWorldAutoUpdate = false;
  return {
    add(figure, cell) {
      const spot = { value: new T.Vector4() }, // the middle of the square on the ground, its height, its half width
        ray = { value: new T.Vector3() },
        corner = { value: new T.Vector2(((cell % cells[0]) + 0.5) / cells[0], (Math.floor(cell / cells[0]) + 0.5) / cells[1]) },
        share = { value: new T.Vector2(1 / cells[0], 1 / cells[1]) },
        whole = mergeGeometries(figure.mesh.children.filter(({ geometry }) => !geometry.isInstancedBufferGeometry && geometry.index).map(({ geometry: { index, attributes: { position, skinIndex, skinWeight } } }) => {
          // Only the points that are used.
          const g = new T.BufferGeometry(),
            known = new Map(),
            list = [];
          const order = Array.from(index.array, (i) => known.get(i) ?? (known.set(i, list.length), list.push(i) - 1)),
            take = (from, size) => { const out = new Float32Array(list.length * size); list.forEach((i, k) => { for (let j = 0; j < size; j++) out[k * size + j] = from.getComponent(i, j); }); return new T.BufferAttribute(out, size); };
          g.setAttribute("position", take(position, 3));
          g.setAttribute("skinIndex", take(skinIndex, 4));
          g.setAttribute("skinWeight", take(skinWeight, 4));
          return g.setIndex(order);
        })),
        caster = new T.SkinnedMesh(whole, new T.ShaderMaterial({
          uniforms: { spot, ray, corner, share },
          side: T.DoubleSide, depthTest: false, depthWrite: false, blending: T.NoBlending,
          vertexShader: `#include <common>
            #include <skinning_pars_vertex>
            uniform vec4 spot;
            uniform vec3 ray;
            uniform vec2 corner, share;
            varying float high;
            void main() {
              #include <skinbase_vertex>
              #include <begin_vertex>
              #include <skinning_vertex>
              vec3 at = (modelMatrix * vec4(transformed, 1.0)).xyz;
              high = max(0.0, at.y - spot.y);
              vec2 foot = clamp((at.xz - ray.xz * (high / ray.y) - spot.xz) / spot.w, -0.96, 0.96);
              gl_Position = vec4((corner + 0.5 * foot * share) * 2.0 - 1.0, 0.0, 1.0);
            }`,
          fragmentShader: "varying float high;\nvoid main() { gl_FragColor = vec4(1.0, high / 2.0, 0.0, 1.0); }",
        })),
        floor = new T.Mesh(flat, new T.ShaderMaterial({
          uniforms: { map: { value: target.texture }, spot, corner, share, much: { value: air.shade ?? 1 }, ground: daylight.ground, edge: daylight.corner, gap: daylight.gap, court: daylight.court, left: { value: 1 } },
          transparent: true, depthWrite: false,
          vertexShader: `uniform vec4 spot;
            varying vec2 at;
            varying vec3 seen;
            void main() {
              at = position.xz;
              seen = vec3(spot.x + position.x * spot.w, spot.y + 0.012, spot.z + position.z * spot.w);
              gl_Position = projectionMatrix * viewMatrix * vec4(seen, 1.0);
            }`,
          fragmentShader: `uniform sampler2D map, ground;
            uniform vec2 corner, share, gap;
            uniform vec3 edge;
            uniform mat4 court;
            uniform float much, left;
            varying vec2 at;
            varying vec3 seen;
            void main() {
              vec2 uv = corner + 0.5 * at * share;
              vec4 wide = textureLod(map, uv, 3.0);
              float around = 1.0 - smoothstep(0.8, 0.94, max(abs(at.x), abs(at.y)));
              if (wide.r < 0.004 || around <= 0.0) discard;
              float high = wide.g / max(wide.r, 0.02) * 2.0,
                shade = textureLod(map, uv, 0.6 + 1.3 * high).r;
              vec3 foot = (court * vec4(seen, 1.0)).xyz;
              float open = smoothstep(gap.x * 0.75, gap.y * 0.9, dot(texture2D(ground, (vec2(foot.x, -foot.z) + edge.xy) / edge.z).rgb, vec3(0.34)));
              gl_FragColor = vec4(0.075, 0.046, 0.04, left * around * shade * much * (0.14 + 0.5 * open));
            }`,
        }));
      caster.bindMode = T.DetachedBindMode;
      caster.bind(figure.skeleton, new T.Matrix4());
      caster.frustumCulled = floor.frustumCulled = false;
      caster.matrixAutoUpdate = false;
      floor.renderOrder = -1;
      scene.add(caster);
      figure.mesh.add(floor);
      return {
        caster,
        // `turn`: how far the scenery, and its sun, have turned round.
        place(turn, dark) {
          const { x, y, z } = figure.mesh.position;
          ray.value.copy(sun).applyAxisAngle(Y, turn);
          const aside = Math.hypot(ray.value.x, ray.value.z) || 1;
          spot.value.set(x - (ray.value.x / aside) * (long / 2), y - figure.sole * figure.mesh.scale.y, z - (ray.value.z / aside) * (long / 2), half);
          floor.material.uniforms.left.value = dark ? dark.g : 1;
          caster.matrixWorld.copy(figure.mesh.matrixWorld);
        },
        dispose() {
          caster.removeFromParent();
          floor.removeFromParent();
          whole.dispose();
          caster.material.dispose();
          floor.material.dispose();
        },
      };
    },
    draw(engine) {
      const before = engine.getRenderTarget();
      engine.setRenderTarget(target);
      engine.clear();
      engine.render(scene, eye);
      engine.setRenderTarget(before);
    },
    dispose() {
      target.dispose();
      flat.dispose();
    },
  };
}

// ---- All of them

export function createBystanders({ engine, site, daylight }) {
  const shades = createShades(site.air, daylight),
    figures = new Map(); // by seat
  let tick = 0,
    last = 0;
  const drop = (seat) => {
    const one = figures.get(seat);
    one?.shade.dispose();
    one?.figure.dispose();
    figures.delete(seat);
  };
  return {
    // Makes the next one of `wanted` ([{ seat, ...how }], see `dressOf` in lib/people.mjs) that is missing. Tells whether that may
    // have held up the picture.
    prepare(him, wanted) {
      for (const [seat, { how }] of figures) if (!wanted.some((w) => w.seat === seat && same(w, how))) drop(seat);
      const how = wanted.find(({ seat, name, look }) => !figures.has(seat) && him.has(name, look));
      if (!how) return false;
      const figure = him.copy(how);
      if (!figure) return false;
      const cell = [0, 1, 2, 3, 4, 5].find((i) => ![...figures.values()].some((one) => one.cell === i)),
        shade = shades.add(figure, cell);
      figures.set(how.seat, { how, figure, cell, shade, pose: createStance(figure) });
      return true;
    },
    // Puts those of `list` (lib/sideline.mjs) where they are. `heightAt(x, z)`: of the ground. Returns what `company` of
    // lib/lanceur.js draws.
    place(list, { time, turn, dark, heightAt }) {
      const dt = clamp(time - last, 0, 0.1),
        seen = [];
      last = time;
      for (const p of list) {
        const one = figures.get(p.seat);
        if (!one) continue;
        const { mesh } = one.figure,
          off = Math.abs(p.x + p.ox),
          [near, far] = sideline.boards;
        one.pose(p, time, dt, p.speed ? smooth(near - 0.5, near, off) * (1 - smooth(far - 0.05, far + 0.1, off)) : 0);
        mesh.position.set(p.x, heightAt(p.x, p.z) + one.figure.sole * mesh.scale.y, -p.z);
        mesh.rotation.y = PI - p.yaw;
        mesh.updateMatrixWorld();
        one.shade.place(turn, dark);
        one.shade.caster.visible = !p.hidden;
        if (!p.hidden) seen.push(one.figure);
      }
      for (const [seat, one] of figures) if (!list.some((p) => p.seat === seat)) one.shade.caster.visible = false;
      if (seen.length && tick++ % 2 === 0) shades.draw(engine);
      return seen;
    },
    dispose() {
      for (const seat of [...figures.keys()]) drop(seat);
      shades.dispose();
    },
  };
}
const same = (a, b) => ["name", "tint", "look", "text", "team"].every((k) => a[k] === b[k]);
