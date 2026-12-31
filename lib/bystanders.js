// The players who wait on the edge of the terrain, as lib/sideline.mjs says: how they stand, walk and move their hands, and
// their shadows. Their bodies come from lib/lanceur.js. Their steps and most of their gestures are whole movements (lib/gait.mjs).
// For the rest, the feet and the hands go where they must, and the limbs follow. Described in docs/MISE-EN-SCENE.md.
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { leanOf, limbedRest, stretchesOf } from "./allure.js";
import { channels as at, gesture, turned } from "./gait.mjs";

const { PI, sin, cos, min, max } = Math,
  clamp = (v, a, b) => min(b, max(a, v)),
  mix = (a, b, u) => a + (b - a) * u,
  smooth = (a, b, v) => { const u = clamp((v - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };

// ---- How they stand

// Where the hands that are placed go, from the middle of the hips, in metres: { p: [aside, up, ahead], out: which way the elbow goes,
// turn: how far the hand turns }. The left one is the mirror of the right one, unless there are two. The others come from
// `gesture` in lib/gait.mjs.
const holds = {
  back: { p: [0.045, 0.0, -0.215], out: [1, 0, -0.5], turn: 0.9, other: { p: [0.03, 0.035, -0.235] } },
  point: { p: [0.2, 0.33, 0.6], out: [0.5, -0.9, 0], turn: 0.2 },
};
// How far the fingers bend. How much further from the body the arm, the forearm and the fingers go than on the original: the clothes are wider here.
// `roll`: how far the hands that hang turn towards the thighs.
const curls = { hang: 0.75, hips: 0.35, back: 1.7, fold: 0.3, talk: 0.3, point: 0.6 },
  wide = { hang: [0.05, 0.05], hips: [0.07, 0.3, 0.75], fold: [0.02, 0.02], talk: [0.04, 0.04] },
  roll = 0.7;
const X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0), Z = new T.Vector3(0, 0, 1),
  one = new T.Vector3(1, 1, 1),
  a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), d = new T.Vector3(), tip = new T.Vector3(), way = new T.Vector3(), knee = new T.Vector3(),
  [u1, u2, u3, u4, u5] = [1, 2, 3, 4, 5].map(() => new T.Vector3()),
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

// Which way an elbow sticks out.
const bends = (upper, fore, sign, out) => out.copy(upper).sub(fore).add(a.set(0.05 * sign, 0, -0.12));
const arm0 = () => ({ upper: new T.Vector3(), fore: new T.Vector3(), bent: new T.Vector3(), hand: new T.Quaternion(), curl: 0 });

export function createStance({ names, parents, rest: usual, bones, skeleton, kitPose, limbs = null, posture = null }) {
  const n = names.length,
    rest = limbedRest(usual, names, limbs),
    stretches = stretchesOf(usual, names, limbs),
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
        across, palm: joints[bone("middle_01_" + s)].clone().sub(joints[hand]),
        // The arm as it is, seen from the chest, and as it was when the gesture changed: { upper, fore, bent, hand, curl }.
        now: arm0(), was: arm0(), of: null, since: 1,
      };
    }),
    // From the hip to the ankle, at rest.
    legs = joints[bone("thigh_l")].y - joints[bone("foot_l")].y,
    // Someone small has shorter arms, and hips closer to the ground.
    size = legs / 0.858;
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
    return { elbow: d.copy(from).addScaledVector(way, along).addScaledVector(knee, Math.sqrt(max(0, l1 * l1 - along * along))), end: tip.copy(from).addScaledVector(way, long) };
  }
  const spin = (out, list, k, much = 1) => {
      a.set(list[k], list[k + 1], list[k + 2]).multiplyScalar(much);
      const angle = a.length();
      return angle > 1e-6 ? out.setFromAxisAngle(a.divideScalar(angle), angle) : out.identity();
    },
    [hips, chest, look, part] = [0, 1, 2, 3].map(() => new T.Quaternion()),
    ankles = sides.map(() => new T.Vector3()),
    moves = {}, // what each gesture gives at this moment
    stirs = new Float32Array(12),
    were = new Float32Array(12);
  const hangs = (leanOf(posture) * PI) / 180;
  let doing = null,
    since = 1,
    easy = 0;
  // `p`: someone of lib/sideline.mjs. `time`: in seconds. `dt`: since the last time. `size`: how much their body is enlarged.
  return function pose(p, time, dt, enlarged = 1) {
    const t = time + 40 * p.seed,
      { seed, calm, walks: w } = p,
      walk = p.trip?.now,
      breath = sin(t * 1.5),
      // The weight goes from one leg to the other, as in the gesture. Less so while someone gets ready to throw.
      much = 1 - 0.5 * calm,
      // From the terrain to the body.
      inside = ({ x, z, high }, out) => {
        const [dx, dz] = [(x - p.x) / enlarged, (z - p.z) / enlarged];
        return out.set(-dx * cos(p.yaw) + dz * sin(p.yaw), high / enlarged, dx * sin(p.yaw) + dz * cos(p.yaw));
      };
    for (const name in moves) moves[name].fresh = false;
    const move = (name) => {
      const m = (moves[name] ??= { list: new Float32Array(36), fresh: false });
      if (!m.fresh) gesture(name, t, seed, m.list);
      m.fresh = true;
      return m.list;
    };
    // From one gesture to the next.
    if (doing !== p.does) {
      since = doing ? 0 : 1;
      doing = p.does;
      were.set(stirs);
    }
    since = min(1, since + dt / 1.1);
    const body = move(holds[p.does] ? "hang" : p.does),
      eased = smooth(0, 1, since);
    for (let k = 0; k < 12; k++) stirs[k] = mix(were[k], body[k], eased);
    local.forEach((l) => l.identity());
    set.fill(false);
    // The feet first: they stay where they are on the ground.
    const tread = (i, more = 0) => {
      const { ball, foot, s } = sides[i],
        on = p.feet[s],
        pitch = on.pitch + more;
      turn[foot].setFromAxisAngle(Y, turned(p.yaw - on.yaw)).multiply(q.setFromAxisAngle(X, pitch));
      inside(on, ankles[i]).setY(ankles[i].y + joints[ball].y).sub(a.copy(link[ball]).applyQuaternion(turn[foot]));
      local[ball].setFromAxisAngle(X, clamp(on.toes - pitch, -0.9, 0.25));
    };
    tread(0);
    tread(1);
    // The hips.
    place[pelvis].copy(joints[pelvis]).add(a.set(stirs[0], stirs[1], stirs[2]).multiplyScalar(legs * much * (1 - w)));
    if (walk) place[pelvis].y += (walk[at.hips] - p.trip.gait.stood) * legs * w;
    spin(turn[pelvis], stirs, 3, much);
    if (walk) turn[pelvis].slerp(spin(hips, walk, at.pelvis), w);
    // How they hold themselves (lib/allure.js): less while they walk, or when their hands have to stay on them.
    easy += ((1 - 0.5 * w) * (["hang", "talk"].includes(p.does) ? 1 : 0.5) - easy) * min(1, dt * 2 || 1);
    const own = (joint) => ((posture?.[joint] ?? 0) * easy * PI) / 180,
      hip = own("hip") * (1 - w);
    if (hip) {
      turn[pelvis].premultiply(q.setFromAxisAngle(Z, hip));
      place[pelvis].x += 0.4 * hip * legs;
    }
    // Low enough for both legs, and no lower for who stands: their knees are straight. While walking, the heel of the one behind comes up first.
    let low = -0.025 * (1 - w);
    for (const [i, side] of sides.entries()) {
      const hip = a.copy(link[side.thigh]).applyQuaternion(turn[pelvis]).add(place[pelvis]),
        long = 0.996 * (side.up.length() + side.shin.length()),
        { x, y, z } = hip,
        lack = () => y - ankles[i].y - Math.sqrt(max(0, long * long - (x - ankles[i].x) ** 2 - (z - ankles[i].z) ** 2));
      if (walk) for (let more = 0.08; more < 0.75 && lack() > 0.004; more += 0.08) tread(i, more);
      low = max(low, lack());
    }
    place[pelvis].y -= low;
    // The back.
    const bend = 0.02 + 0.012 * breath + (p.does === "point" ? 0.05 : 0) + 0.05 * p.whisper,
      yaw = -p.head.yaw,
      // Whoever whispers leans towards the other one, who is on their left or on their right.
      close = -0.07 * p.whisper * p.mate * Math.sign(sin(p.yaw) || 1);
    if (walk) spin(chest, walk, at.chest).premultiply(q.copy(hips).invert());
    for (const i of [spine1, spine2, spine3]) {
      local[i].setFromAxisAngle(X, bend / 3).multiply(q.setFromAxisAngle(Y, yaw * 0.07)).multiply(q.setFromAxisAngle(Z, close / 3)).multiply(spin(q, stirs, 6, much / 3));
      if (walk) local[i].slerp(part.identity().slerp(chest, 1 / 3), w);
      if (posture) local[i].premultiply(q.setFromAxisAngle(X, own(names[i]))).premultiply(q.setFromAxisAngle(Z, -0.6 * hip));
    }
    // The head: a nod for whoever listens.
    const nod = (p.nods ? 0.09 * max(0, sin(t * 5.2)) * smooth(0.35, 0.8, sin(t * 0.9 + 9 * seed)) : 0) + 0.02 * p.whisper * sin(t * 3.7) * sin(t * 1.1);
    local[neck].setFromAxisAngle(Y, yaw * 0.32).multiply(q.setFromAxisAngle(X, p.head.pitch * 0.35 - bend * 0.5));
    local[head].setFromAxisAngle(Y, yaw * 0.47).multiply(q.setFromAxisAngle(X, p.head.pitch * 0.6 - bend * 0.5 + nod)).multiply(spin(q, stirs, 9, mix(p.does === "talk" ? 0.4 : 0.5, 0.12, calm)));
    if (walk) {
      spin(look, walk, at.head, 0.85).premultiply(q.copy(spin(q, walk, at.chest)).invert());
      for (const i of [neck, head]) local[i].slerp(part.identity().slerp(look, 0.5), w);
    }
    if (posture) for (const i of [neck, head]) local[i].multiply(q.setFromAxisAngle(X, own(names[i])));
    for (const i of [spine1, spine2, spine3, neck, head]) follow(i);
    r.copy(turn[spine3]).invert();
    const chestward = r.clone();
    for (const [i, side] of sides.entries()) {
      const { sign, now, was } = side,
        right = sign < 0,
        // Whoever points uses the hand on that side.
        leads = p.does === "point" && p.aims ? ((yaw > 0) === !right) : right === seed < 0.75,
        // Some only put one hand on the hip. Whoever points keeps the other one there.
        name = p.does === "hips" && seed > 0.55 && !leads ? "hang" : p.does === "point" && !leads ? "hips" : p.does;
      local[side.clavicle].setFromAxisAngle(Z, sign * 0.01 * breath).premultiply(q.setFromAxisAngle(Y, -sign * own("clavicle")));
      follow(side.clavicle);
      set[side.upper] = set[side.lower] = set[side.hand] = true;
      follow(side.upper);
      if (side.of !== name) {
        side.since = side.of ? 0 : 1;
        side.far = side.of === "back" || name === "back";
        side.of = name;
        for (const k of ["upper", "fore", "bent", "hand"]) was[k].copy(now[k]);
        was.curl = now.curl;
      }
      side.since = min(1, side.since + dt / 1.1);
      const { upper, fore, bent, hand } = now,
        hold = holds[name],
        // The hand, from where the fingers and the index point.
        grip = (list, k, out, more = 0) => limb(side.palm, side.across, u1.fromArray(list, k).setX(list[k] + more * sign), u2.fromArray(list, k + 3), out);
      if (hold) {
        const to = leads ? hold : { ...hold, ...hold.other };
        // The hands go with the hips, or with the chest when they are high.
        q.copy(turn[pelvis]).slerp(turn[spine3], smooth(-0.05, 0.12, to.p[1]));
        if (name === "point" && p.aims) q.premultiply(r.setFromAxisAngle(Y, yaw * 0.6));
        const goal = u1.fromArray(to.p).multiplyScalar(size).multiply(a.set(sign, 1, 1)).applyQuaternion(q).add(place[pelvis]);
        bent.fromArray(to.out).multiply(a.set(sign, 1, 1)).applyQuaternion(q);
        const { elbow, end } = reach(place[side.upper], side.arm, side.fore, goal, bent);
        upper.copy(elbow).sub(place[side.upper]).normalize();
        fore.copy(end).sub(elbow).normalize();
        limb(side.fore, side.elbow, fore, bent, hand).premultiply(r.setFromAxisAngle(fore, sign * to.turn));
        for (const v of [upper, fore, bent]) v.applyQuaternion(chestward);
        hand.premultiply(chestward);
      } else {
        const list = move(name),
          k = right ? 24 : 12;
        upper.fromArray(list, k).setX(list[k] + wide[name][0] * sign).normalize();
        fore.fromArray(list, k + 3).setX(list[k + 3] + wide[name][1] * sign).normalize();
        bends(upper, fore, sign, bent);
        grip(list, k + 6, hand, wide[name][2]);
        if (name === "hang") hand.premultiply(r.setFromAxisAngle(fore, sign * roll));
      }
      now.curl = curls[name];
      if (side.since < 1) {
        // Around the belly, not through it.
        const u = smooth(0, 1, side.since),
          round = sin(PI * u);
        for (const k of ["upper", "fore", "bent"]) now[k].lerp(was[k], 1 - u);
        upper.x += 0.12 * round * sign;
        fore.add(a.set((side.far ? 0.5 : 0.15) * round * sign, 0, side.far ? 0 : 0.4 * round));
        upper.normalize();
        fore.normalize();
        hand.slerp(was.hand, 1 - u);
        now.curl = mix(was.curl, now.curl, u);
      }
      // From here on, seen from the body.
      const [arm, low2, out2] = [u3.copy(upper), u4.copy(fore), u5.copy(bent)].map((v) => v.applyQuaternion(turn[spine3])),
        palm = turn[side.hand].copy(hand).premultiply(turn[spine3]);
      // Arms that hang stay straight down, whatever the back does.
      if (!hold && hangs) {
        q.setFromAxisAngle(X, -0.85 * hangs * easy);
        for (const v of [arm, low2, out2]) v.applyQuaternion(q);
        palm.premultiply(q);
      }
      let curl = now.curl;
      if (walk) {
        const k = at[side.s],
          w = p.swings,
          more = p.trip.gait.style === "marche" ? 0.05 : 0.02;
        arm.lerp(a.fromArray(walk, k + at.arm).setX(a.x + more * sign).normalize(), w).normalize();
        low2.lerp(a.fromArray(walk, k + at.fore).setX(a.x + more * sign).normalize(), w).normalize();
        out2.normalize().lerp(bends(arm, low2, sign, u1), w);
        grip(walk, k + at.fingers, part);
        if (p.trip.gait.style === "marche") part.premultiply(r.setFromAxisAngle(low2, sign * roll));
        palm.slerp(part, w);
        curl = mix(curl, { ramasse: 0.45, dos: 1.7 }[p.trip.gait.style] ?? 0.75, w);
      }
      limb(side.arm, side.elbow, arm, out2, turn[side.upper]);
      limb(side.fore, side.elbow, low2, out2, turn[side.lower]);
      // The forearm turns with the hand, half of the way.
      q.copy(palm).multiply(r.copy(turn[side.lower]).invert());
      turn[side.lower].premultiply(r.setFromAxisAngle(low2, 0.5 * turned(2 * Math.atan2(q.x * low2.x + q.y * low2.y + q.z * low2.z, q.w))));
      // A finger moves now and then, even when nothing else does.
      const fidgets = smooth(0.55, 0.9, sin(t * 0.31 + 4 * seed + (right ? 0 : 2.4)));
      for (const [k, i] of side.fingers.entries()) {
        const own = 0.3 * fidgets * sin(t * 2.6 + Math.floor(k / 3) * 0.9);
        local[i].setFromAxisAngle(side.across, -sign * (curl + own) * [0.55, 0.75, 0.5][k % 3]);
      }
      for (const [k, i] of side.thumbs.entries()) local[i].setFromAxisAngle(side.across, -sign * (curl + 0.4 * fidgets * sin(t * 1.9)) * [0.12, 0.25, 0.3][k]);
      // The legs: from the hip to the foot, the knee between where the body and the foot look.
      set[side.thigh] = set[side.calf] = set[side.foot] = true;
      follow(side.thigh);
      const aside = 0.5 * turned(p.yaw - p.feet[side.s].yaw),
        point = c.set(sin(aside), 0.05, cos(aside)).clone();
      if (walk) point.lerp(a.fromArray(walk, at[side.s] + at.knee), 0.8 * w);
      const leg = reach(place[side.thigh], side.up, side.shin, ankles[i], point),
        k = leg.elbow.clone(),
        f = leg.end.clone();
      limb(side.up, side.kneed, k.clone().sub(place[side.thigh]), point, turn[side.thigh]);
      limb(side.shin, side.kneed, f.sub(k), point, turn[side.calf]);
    }
    for (let i = 0; i < n; i++) {
      follow(i);
      bones[i].matrixWorld.compose(place[i], turn[i], one);
    }
    for (const [i, longer] of stretches) bones[i].matrixWorld.multiply(longer);
    skeleton.update();
    kitPose?.({ places: place, turns: turn });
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
        whole = mergeGeometries(figure.mesh.children.filter(({ geometry }) => geometry && !geometry.isInstancedBufferGeometry && geometry.index).map(({ geometry: { index, attributes: { position, skinIndex, skinWeight } } }) => {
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
    place(list, { time, turn, dark, heightAt, steady = false }) {
      const dt = clamp(time - last, 0, 0.1),
        seen = [];
      last = time;
      for (const p of list) {
        const one = figures.get(p.seat);
        p.drawn = !!one;
        if (!one) continue;
        const { mesh } = one.figure;
        one.pose(p, time, dt, mesh.scale.y);
        mesh.position.set(p.x, heightAt(p.x, p.z) + one.figure.sole * mesh.scale.y, -p.z);
        mesh.rotation.y = PI - p.yaw;
        mesh.updateMatrixWorld();
        one.shade.place(turn, dark);
        one.shade.caster.visible = !p.hidden;
        if (!p.hidden) seen.push(one.figure);
      }
      for (const [seat, one] of figures) if (!list.some((p) => p.seat === seat)) one.shade.caster.visible = false;
      if (seen.length && !steady && tick++ % 2 === 0) shades.draw(engine);
      return seen;
    },
    dispose() {
      for (const seat of [...figures.keys()]) drop(seat);
      shades.dispose();
    },
  };
}
const same = (a, b) => ["name", "tint", "look", "text", "team"].every((k) => a[k] === b[k]);
