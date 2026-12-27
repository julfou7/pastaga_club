// The strings of bulbs and the paper lanterns of an evening in the open air. Described in docs/MISE-EN-SCENE.md.
// Two drawings in all, whatever their number: what is solid, then the light around each lamp.
import * as T from "three";

// Paper of the lanterns: red, amber, blue, cream. Linear colours, as in the shaders.
const papers = [[1, 0.13, 0.04], [1, 0.5, 0.07], [0.09, 0.34, 0.85], [1, 0.72, 0.4]],
  gold = [1, 0.62, 0.22],
  dark = [0.004, 0.005, 0.009];
// They hang over the court: from high up, they would hide the boules. The camera that looks down doesn't see them.
const fromAbove = "if (viewMatrix[1][2] > 0.72) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }";

// `strings`: { from, to, sag, bulbs, every }. `from` and `to` are [x, height, z] on the court. One lantern
// under a bulb out of `every`, or none without `every`. `bright`: how far the bulbs go over white, for the picture of lib/tele.js.
export function lanterns(strings, bright = 1) {
  const position = [],
    color = [],
    fold = [],
    lamps = [];
  // A form in one colour. `ribs`: folds of the paper from the bottom to the top.
  const solid = (geometry, [x, y, z], tint, ribs = 0) => {
    const g = geometry.index ? geometry.toNonIndexed() : geometry,
      { position: p, uv } = g.attributes;
    for (let i = 0; i < p.count; i++) {
      position.push(p.getX(i) + x, p.getY(i) + y, p.getZ(i) + z);
      color.push(...tint);
      fold.push(ribs * uv.getY(i));
    }
    g.dispose();
  };
  strings.forEach(({ from, to, sag, bulbs, every }) => {
    const at = (t) => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - 4 * sag * t * (1 - t), -(from[2] + (to[2] - from[2]) * t)],
      line = new T.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => new T.Vector3(...at(i / 12))));
    solid(new T.TubeGeometry(line, 36, 0.011, 4), [0, 0, 0], dark);
    for (const [x, y, z] of [from, to]) solid(new T.CylinderGeometry(0.035, 0.05, y, 8), [x, y / 2, -z], dark);
    for (let i = 1; i < bulbs; i++) {
      const [x, y, z] = at(i / bulbs);
      lamps.push([x, y - 0.07, z, 0.27, ...gold, 1]);
      if (!every || i % every) continue;
      const paper = papers[Math.floor(i / every) % papers.length],
        low = y - 0.36;
      solid(new T.SphereGeometry(0.2, 16, 12).scale(1, 0.9, 1), [x, low, z], paper, 9);
      for (const side of [-1, 1]) solid(new T.CylinderGeometry(0.075, 0.075, 0.03, 10), [x, low + side * 0.18, z], dark);
      lamps.push([x, low, z, 0.62, ...paper, 0]);
    }
  });

  const g = new T.BufferGeometry();
  for (const [name, list, size] of [["position", position, 3], ["tint", color, 3], ["fold", fold, 1]]) g.setAttribute(name, new T.Float32BufferAttribute(list, size));
  const forms = new T.Mesh(
    g,
    new T.ShaderMaterial({
      vertexShader: `attribute vec3 tint;
        attribute float fold;
        varying vec3 paint;
        varying float rib;
        void main() {
          ${fromAbove}
          paint = tint;
          rib = fold;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      // The light inside is a little below the middle; each fold of the paper keeps a thin shadow.
      fragmentShader: `varying vec3 paint;
        varying float rib;
        void main() {
          float high = rib / 9.0, inside = 1.0 - 0.55 * smoothstep(0.0, 0.6, abs(high - 0.45));
          vec3 c = rib > 0.0 ? paint * inside * (1.0 - 0.22 * smoothstep(0.3, 0.5, abs(fract(rib) - 0.5))) : paint;
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );

  // A flat piece that always faces the camera, for each lamp: the bulb in its middle, its halo around.
  const quads = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2, 2));
  quads.instanceCount = lamps.length;
  quads.setAttribute("spot", new T.InstancedBufferAttribute(new Float32Array(lamps.flatMap((l) => l.slice(0, 4))), 4));
  quads.setAttribute("tint", new T.InstancedBufferAttribute(new Float32Array(lamps.flatMap((l) => l.slice(4))), 4));
  const glow = new T.Mesh(
    quads,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `attribute vec4 spot, tint;
        varying vec2 at;
        varying vec4 paint;
        void main() {
          ${fromAbove}
          at = position.xy;
          paint = tint;
          vec4 p = modelViewMatrix * vec4(spot.xyz, 1.0);
          p.xy += position.xy * spot.w;
          gl_Position = projectionMatrix * p;
        }`,
      fragmentShader: `varying vec2 at;
        varying vec4 paint;
        void main() {
          float far = length(at), halo = pow(max(0.0, 1.0 - far), 2.6);
          vec3 c = paint.rgb * halo * mix(0.2, 0.42, paint.a) + paint.a * vec3(1.0, 0.8, 0.5) * ${bright.toFixed(1)} * (1.0 - smoothstep(0.13, 0.2, far));
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  // They surround the court: always in the picture, or nearly.
  forms.frustumCulled = glow.frustumCulled = false;
  return [forms, glow];
}
