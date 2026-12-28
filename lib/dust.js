// Draws the wind and the dust of lib/wind.mjs. Everything moves in the shaders: a picture only costs a few
// uniforms, and nothing at all is drawn between two gusts.
import * as T from "three";
import { airs, gustAt, raisedBy } from "./wind.mjs";
import { blow } from "./scenery.js";
import { bitmap, seeded } from "./boules.js";

const most = 54, // sprites of one landing
  landings = 8,
  wisps = 36,
  // Way of the wind in the frame of the terrain, in the three.js world: mostly across.
  way = new T.Vector2(1, 0.18).normalize();

// A soft, uneven cloud: many faint discs.
function cloudPaint(c) {
  const random = seeded(23);
  for (let i = 0; i < 44; i++) {
    const away = 34 * Math.sqrt(random()),
      turn = 2 * Math.PI * random(),
      x = 64 + away * Math.cos(turn),
      y = 64 + away * Math.sin(turn),
      r = 7 + 17 * random(),
      g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "#ffffff2c");
    g.addColorStop(1, "#ffffff00");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  }
}
const instanced = (attributes) => {
  const g = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1));
  for (const [name, [values, size]] of Object.entries(attributes)) g.setAttribute(name, new T.InstancedBufferAttribute(values, size));
  // Copying the plane has lost it.
  g.instanceCount = Math.min(...Object.values(attributes).map(([values, size]) => values.length / size));
  return g;
};
const drawing = (geometry, material, order) => {
  const mesh = new T.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = order;
  mesh.visible = false;
  return mesh;
};
const thin = { transparent: true, depthWrite: false };
// A sprite must not end in a straight line where it meets the ground.
const paint = `uniform sampler2D cloud;
  varying vec2 vAt;
  varying vec4 vColor;
  varying float vHigh, vGrain;
  void main() {
    float a = vGrain > 0.5 ? 1.0 - smoothstep(0.3, 0.5, distance(vAt, vec2(0.5))) : texture2D(cloud, vAt).a * smoothstep(0.0, 0.07, vHigh);
    gl_FragColor = vec4(vColor.rgb, vColor.a * a);
    if (gl_FragColor.a < 0.004) discard;
    #include <colorspace_fragment>
  }`;

// `scene` holds what happens at the feet of the player, `arena` turns round with the scenery.
export function createDust(map, scene, arena) {
  const air = airs[map],
    cloud = new T.CanvasTexture(bitmap(128, 128, cloudPaint)),
    random = seeded(41);

  // Landings, each one in turn.
  const count = most * landings,
    from = new Float32Array(4 * count).fill(-1e3), // x, z, time, height of the ground
    push = new Float32Array(4 * count), // right, up, away, size
    look = new Float32Array(4 * count), // force, grain or cloud, life, turn
    tint = new Float32Array(3 * count),
    raised = instanced({ from: [from, 4], push: [push, 4], look: [look, 4], tint: [tint, 3] }),
    puffs = drawing(
      raised,
      new T.ShaderMaterial({
        ...thin,
        uniforms: { cloud: { value: cloud }, time: { value: 0 }, wind: { value: new T.Vector2() } },
        vertexShader: `attribute vec3 tint;
          attribute vec4 from, push, look;
          uniform float time;
          uniform vec2 wind;
          varying vec2 vAt;
          varying vec4 vColor;
          varying float vHigh, vGrain;
          void main() {
            float t = time - from.z, u = t / look.z;
            vGrain = look.y;
            vAt = uv;
            if (u < 0.0 || u >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
            // A grain falls back. A cloud is slowed by the air, grows and goes with the wind.
            float slowed = (1.0 - exp(-4.0 * t)) / 4.0, size = push.w * (vGrain > 0.5 ? 1.0 : 0.35 + 0.95 * sqrt(u));
            vec3 at = vGrain > 0.5
              ? vec3(from.x + push.x * t, max(0.004, push.y * t - 4.9 * t * t), from.y + push.z * t)
              : vec3(from.x + push.x * slowed + wind.x * t * t, push.y * slowed + 0.03 * t + 0.3 * size, from.y + push.z * slowed + wind.y * t * t);
            vColor = vec4(tint, look.x * (vGrain > 0.5 ? 1.0 - u * u : smoothstep(0.0, 0.06, u) * (1.0 - u) * (1.0 - u)));
            float c = cos(look.w), s = sin(look.w);
            vec2 corner = mat2(c, s, -s, c) * position.xy * size;
            vec3 aside = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
            at += aside * corner.x + up * corner.y;
            vHigh = at.y;
            at.y += from.w;
            gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
          }`,
        fragmentShader: paint,
      }),
      2,
    );
  let next = 0,
    zero = null,
    until = 0;

  // Gusts. `lane`: where a wisp starts along the terrain, its delay, its size, its own number.
  const lane = new Float32Array(4 * wisps);
  for (let i = 0; i < wisps; i++) lane.set([2 - 21 * ((i + random()) / wisps), 2.6 * random(), 1 + 1.2 * random(), random()], 4 * i);
  const shared = { age: { value: 0 }, force: { value: 0 }, clear: { value: 0 }, way: { value: way } },
    // Nothing crosses the court while someone aims.
    crossing = `uniform float age, force, clear;
      uniform vec2 way;
      float open(vec2 at) {
        float court = (1.0 - smoothstep(2.1, 2.9, abs(at.x))) * step(at.y, 3.0);
        return (1.0 - clear * court) * smoothstep(-7.0, -4.5, at.x) * (1.0 - smoothstep(4.5, 7.0, at.x));
      }`,
    drift = drawing(
      instanced({ lane: [lane, 4] }),
      new T.ShaderMaterial({
        ...thin,
        uniforms: { ...shared, cloud: { value: cloud }, tone: { value: new T.Color(air.dust) }, haze: { value: air.haze } },
        vertexShader: `attribute vec4 lane;
          uniform vec3 tone;
          uniform float haze;
          varying vec2 vAt;
          varying vec4 vColor;
          varying float vHigh, vGrain;
          ${crossing}
          void main() {
            float along = -7.0 + (2.6 + 1.6 * lane.w) * (age - lane.y);
            vec2 at = vec2(0.0, lane.x) + way * along;
            at.y += 0.25 * sin(along * 0.9 + lane.w * 30.0);
            vAt = lane.w > 0.5 ? uv : 1.0 - uv;
            vGrain = 0.0;
            vec3 foot = (modelMatrix * vec4(at.x, 0.0, at.y, 1.0)).xyz;
            // Low and long, but round from above. Those that would pass in front of the eye fade.
            vec3 aside = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
            float tall = lane.z * mix(0.8, 0.36, abs(up.y));
            foot.y += 0.3 * tall;
            vColor = vec4(tone, 0.36 * haze * force * open(at) * smoothstep(2.5, 5.0, distance(foot, cameraPosition)));
            vec3 p = foot + aside * position.x * lane.z * 1.7 + up * position.y * tall;
            vHigh = p.y;
            gl_Position = vColor.a > 0.003 ? projectionMatrix * viewMatrix * vec4(p, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
          }`,
        fragmentShader: paint,
      }),
      3,
    );
  scene.add(puffs);
  arena.add(drift);

  // Leaves or straw, rolled along the ground.
  let litter = null;
  if (air.litter) {
    const { count: n, colors, size } = air.litter,
      own = new Float32Array(4 * n),
      shades = new Float32Array(3 * n);
    for (let i = 0; i < n; i++) {
      own.set([1 - 18 * ((i + random()) / n), 3 * random(), 0.75 + 0.5 * random(), random()], 4 * i);
      new T.Color(colors[i % colors.length]).toArray(shades, 3 * i);
    }
    litter = drawing(
      instanced({ own: [own, 4], shade: [shades, 3] }),
      new T.ShaderMaterial({
        side: T.DoubleSide,
        uniforms: { ...shared, size: { value: new T.Vector2(...size) } },
        vertexShader: `attribute vec4 own;
          attribute vec3 shade;
          uniform vec2 size;
          varying vec2 vAt;
          varying vec3 vShade;
          ${crossing}
          void main() {
            float t = max(0.0, age - own.y), along = -7.0 + (2.3 + 1.9 * own.w) * t, turn = 5.0 * t + 40.0 * own.w;
            vec2 at = vec2(0.0, own.x) + way * along;
            at.y += 0.35 * sin(along * 0.8 + own.w * 50.0);
            // It hops, and tumbles as it goes.
            float hop = abs(sin(t * (2.2 + 2.0 * own.w)));
            vec3 side = vec3(cos(turn * 0.6), 0.6 * sin(turn), sin(turn * 0.6)), tip = normalize(cross(side, vec3(0.3 * cos(turn), 1.0, 0.2)));
            vec3 p = vec3(at.x, 0.05 + (0.08 + 0.3 * own.w) * hop * force, at.y);
            // It shrinks away where a cloud would fade.
            float shown = own.z * smoothstep(0.1, 0.4, force) * open(at);
            p += shown * (normalize(side) * position.x * size.x + tip * position.y * size.y);
            vAt = position.xy * 2.0;
            vShade = shade * (0.8 + 0.3 * abs(sin(turn)));
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          }`,
        fragmentShader: `varying vec2 vAt;
          varying vec3 vShade;
          void main() {
            // Five blunt points, like a leaf of plane tree. Straw is too thin for it to show.
            float a = atan(vAt.y, vAt.x);
            if (length(vAt) > 0.72 + 0.26 * cos(5.0 * a)) discard;
            gl_FragColor = vec4(vShade, 1.0);
            #include <colorspace_fragment>
          }`,
      }),
      0,
    );
    arena.add(litter);
  }

  let quiet = 0,
    clear = 0,
    last = 0;
  return {
    // A boule lands: `s` is its sound, `now` the time in seconds. `few`: the device can't keep up.
    // `plume`: a missed shot throws dust and gravel up and ahead, instead of a small puff.
    raise(s, zone, now, few, plume) {
      const { amount, dust } = raisedBy(s, map, zone, plume);
      if (amount < 0.03) return;
      zero ??= now;
      // Two boules that clash hide what is right under them: their dust starts around them and skims the ground.
      const clash = s.type === "hit",
        rim = clash ? 0.06 : 0;
      const n = Math.round((plume || clash ? 14 + 40 * amount : 6 + 14 * amount) * (few ? 0.5 : 1)),
        tone = new T.Color(dust),
        start = most * next;
      next = (next + 1) % landings;
      for (let i = 0; i < most; i++) {
        const k = start + i,
          grain = i % 5 > 2 ? 1 : 0,
          turn = 2.39996 * i + s.x * 40,
          // The way of the boule: the gravel is thrown ahead, each stone at its own speed.
          ahead = plume ? (grain ? 0.06 + 0.24 * random() : 0.03 + 0.27 * random()) : 0.09,
          high = plume ? 1.9 : 1,
          // Some of a plume is thicker, and lets less light through.
          shade = grain ? 0.55 : plume ? 0.72 + 0.26 * random() : 1,
          out = (grain ? 0.35 + 0.6 * random() : (plume ? 0.3 + 1.5 * random() : clash ? 0.6 + 1.2 * random() : 0.25 + 0.5 * random())) * (0.5 + 0.5 * amount);
        from.set([s.x + rim * Math.cos(turn), -s.z + rim * Math.sin(turn), i < n ? now - zero : -1e3, s.low ?? 0], 4 * k);
        // It goes on a little the way of the boule.
        push.set(
          [
            out * Math.cos(turn) + ahead * (s.vx ?? 0),
            (grain ? 0.8 + 1.1 * random() : 0.18 + 0.4 * random()) * (0.45 + 0.55 * amount) * high,
            out * Math.sin(turn) - ahead * (s.vz ?? 0),
            grain ? (0.01 + 0.012 * random()) * (plume ? 1.4 : 1) : (0.2 + 0.24 * random()) * (plume ? 1.35 : 1) * (0.55 + 0.45 * amount),
          ],
          4 * k,
        );
        look.set([grain ? 0.9 : (plume ? 0.5 : clash ? 0.6 : 0.4) * (0.45 + 0.55 * amount), grain, grain ? (0.3 + 0.25 * random()) * (plume ? 1.7 : 1) : 0.8 + 0.8 * random(), 6.28 * random()], 4 * k);
        // The grains are bits of the ground itself, darker than its dust.
        tint.set([tone.r, tone.g, tone.b].map((v, c) => v * shade ** (1 + 0.5 * c)), 3 * k);
      }
      for (const name of ["from", "push", "look", "tint"]) raised.attributes[name].needsUpdate = true;
      until = now + 1.7;
    },
    // `aiming`: the court stays clear. `still`: no gust at all, during a gauge or on a slow device.
    update({ time, now, calm, turned, aiming, still }) {
      const step = Math.min(0.1, Math.max(0, now - last));
      last = now;
      quiet += Math.sign((still ? 1 : 0) - quiet) * Math.min(Math.abs((still ? 1 : 0) - quiet), 4 * step);
      clear += Math.sign((aiming ? 1 : 0) - clear) * Math.min(Math.abs((aiming ? 1 : 0) - clear), 2.5 * step);
      const gust = calm ? { age: 0, force: 0 } : gustAt(time, air.every),
        force = gust.force * (1 - quiet);
      blow.value = 0.6 * gust.force;
      shared.age.value = gust.age;
      shared.force.value = force;
      shared.clear.value = clear;
      drift.visible = force > 0.01;
      if (litter) litter.visible = force > 0.01;
      puffs.visible = zero !== null && now < until;
      puffs.material.uniforms.time.value = now - (zero ?? 0);
      const pull = (calm ? 0 : 0.12 + 0.35 * gust.force) * (turned ? -1 : 1);
      puffs.material.uniforms.wind.value.copy(way).multiplyScalar(pull);
    },
    // The magnifier shows the boules, not the wind.
    hide() {
      for (const mesh of [puffs, drift, litter]) if (mesh) mesh.visible = false;
    },
    dispose: () => {
      cloud.dispose();
      blow.value = 0;
    },
  };
}
