// The seated crowd of the finale. Each person is a picture taken beforehand from a 3D model, from
// five angles: see docs/MISE-EN-SCENE.md. One draw call for the whole crowd.
import * as T from "three";

// Layout of public/finale/*.webp: 16 people, 5 angles each, 12 cells per line of 160 x 288 px.
const sheet = { people: 16, angles: 5, step: 22, columns: 12, cell: [160 / 1920, 288 / 2016] };
// Size of a cell in metres, and how far below the hips it starts.
const size = { width: 1.04, height: 1.872, base: 0.63 };
// People who clap in the second sheet. The others raise their arms.
const clappers = new Set([0, 1, 2, 5, 8, 10, 13, 14]);

const vertexShader = `
  attribute vec4 place; // x, y, z, side
  attribute vec4 person; // who, height, light, beat
  attribute float claps;
  uniform float age;
  uniform float mood; // 0 calm, 1 clap, 2 cheer
  uniform float bounce;
  uniform float clock;
  varying vec2 cell;
  varying float light;
  varying float moved;
  void main() {
    float start = person.w * 0.4 * bounce;
    float on = step(start, age) * step(age, 2.7 - person.w * 0.6 * bounce);
    moved = on * (mood > 1.5 ? 1.0 : mood > 0.5 ? claps * step(0.2, person.w) : 0.0);
    vec3 hips = (modelMatrix * vec4(place.xyz, 1.0)).xyz;
    vec3 eye = cameraPosition - hips;
    float towards = atan(eye.x, eye.z);
    // Angle between where the person looks, across the piste, and the camera.
    float turn = towards + place.w * 1.5707963;
    turn = atan(sin(turn), cos(turn));
    float angle = min(floor(abs(degrees(turn)) / ${sheet.step.toFixed(1)} + 0.5), ${(sheet.angles - 1).toFixed(1)});
    float index = person.x * ${sheet.angles.toFixed(1)} + angle;
    vec2 corner = uv;
    if (turn < 0.0) corner.x = 1.0 - corner.x;
    vec2 at = vec2(mod(index, ${sheet.columns.toFixed(1)}), floor(index / ${sheet.columns.toFixed(1)}));
    cell = (at + vec2(corner.x, 1.0 - corner.y)) * vec2(${sheet.cell.join(", ")});
    cell.y = 1.0 - cell.y;
    light = person.z;
    vec3 right = vec3(cos(towards), 0.0, -sin(towards));
    float hop = moved * bounce * (mood > 1.5 ? 0.07 : 0.015) * abs(sin(age * (mood > 1.5 ? 8.0 : 15.0) + person.w * 6.0));
    // Les pieds restent au sol. Le buste se penche et les épaules respirent.
    float phase = person.w * 6.28 + person.x;
    float t = clock * (1.3 + person.w);
    float upper = smoothstep(0.31, 0.84, uv.y);
    float lean = 0.057 * sin(t + phase) + 0.026 * sin(0.45 * t + phase);
    float lift = 0.021 * sin(1.42 * t + phase);
    if (mood < -0.5) {
      float wince = on * (0.5 + 0.5 * sin(age * 7.0 + phase));
      lift -= 0.085 * wince;
      lean += 0.08 * wince;
    }
    vec3 p = hips + right * ((uv.x - 0.5) * ${size.width} * person.y + upper * bounce * lean);
    p.y += upper * bounce * lift;
    p.y += (uv.y * ${size.height} - ${size.base}) * person.y + hop;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    // Flat pictures would sink into the bench: compare their depth as if they were closer.
    vec4 front = projectionMatrix * viewMatrix * vec4(p + normalize(eye) * 0.26, 1.0);
    gl_Position.z = front.z / front.w * gl_Position.w;
  }
`;
const fragmentShader = `
  uniform sampler2D calm;
  uniform sampler2D lively;
  varying vec2 cell;
  varying float light;
  varying float moved;
  void main() {
    vec4 color = moved > 0.5 ? texture2D(lively, cell) : texture2D(calm, cell);
    if (color.a < 0.3) discard;
    gl_FragColor = vec4(color.rgb * light, color.a);
    #include <colorspace_fragment>
  }
`;

export function createCrowd(seats, redraw) {
  let seed = 20260813;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  const recent = [];
  const people = seats
    .filter(() => random() > 0.07)
    .map((seat) => {
      // Never the same person twice within a few seats, in the row or in the one below.
      let who;
      do who = Math.floor(random() * sheet.people);
      while (recent.slice(-5).includes(who) || recent.slice(-31, -25).includes(who));
      recent.push(who);
      const { x, y, z, side, row } = seat,
        forward = 0.18 + 0.06 * random(),
        aside = (random() - 0.5) * 0.12;
      return {
        place: [
          x - side * forward + (side ? 0 : aside),
          y + 0.1,
          -(z + (side ? aside : -forward)),
          side,
        ],
        // The floodlights are on the piste: the higher the row, the darker.
        person: [who, 0.95 + 0.1 * random(), (0.86 - 0.1 * row) * (0.86 + 0.28 * random()), random()],
        claps: clappers.has(who) ? 1 : 0,
      };
    });
  const n = people.length,
    plane = new T.PlaneGeometry(1, 1, 1, 5),
    geometry = new T.InstancedBufferGeometry();
  geometry.index = plane.index;
  geometry.setAttribute("position", plane.attributes.position);
  geometry.setAttribute("uv", plane.attributes.uv);
  geometry.instanceCount = n;
  const attributes = { place: 4, person: 4, claps: 1 };
  for (const [name, width] of Object.entries(attributes))
    geometry.setAttribute(name, new T.InstancedBufferAttribute(new Float32Array(n * width), width));
  const load = (file) => {
    const t = new T.TextureLoader().load(`/finale/${file}.webp`, redraw);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  const uniforms = {
    calm: { value: load("assis") },
    lively: { value: load("ovation") },
    age: { value: 9 },
    mood: { value: 0 },
    bounce: { value: 1 },
    clock: { value: 0 },
  };
  const mesh = new T.Mesh(
    geometry,
    new T.ShaderMaterial({ vertexShader, fragmentShader, uniforms, transparent: true }),
  );
  mesh.frustumCulled = false;
  // After the see-through ground, which would leave a pale line around everyone.
  mesh.renderOrder = 1;
  const eye = new T.Vector3(),
    last = new T.Vector3(1e6, 0, 0);
  return {
    mesh,
    update(cam, { mood, age, calm, time }) {
      uniforms.mood.value = mood === "ole" ? 2 : mood === "clap" ? 1 : mood === "aie" ? -1 : 0;
      uniforms.clock.value = time;
      uniforms.age.value = age;
      uniforms.bounce.value = calm ? 0 : 1;
      mesh.updateWorldMatrix(true, false);
      mesh.worldToLocal(eye.copy(cam.position));
      if (eye.distanceToSquared(last) < 0.01) return;
      last.copy(eye);
      // Soft edges need the farthest people drawn first.
      const away = ({ place: [x, y, z] }) => (x - eye.x) ** 2 + (y - eye.y) ** 2 + (z - eye.z) ** 2;
      people.sort((a, b) => away(b) - away(a));
      for (const name of Object.keys(attributes)) {
        const a = geometry.attributes[name];
        people.forEach((p, i) => {
          if (a.itemSize === 1) a.setX(i, p[name]);
          else a.array.set(p[name], i * a.itemSize);
        });
        a.needsUpdate = true;
      }
    },
  };
}
