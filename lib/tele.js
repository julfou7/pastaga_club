// The "high" picture, for powerful devices only: light on the grit, true reflections and shadows of the
// boules, then the picture treated as on television. The usual drawing uses nothing of it.
import * as T from "three";

const glsl = (v) => `vec3(${v.map((n) => n.toFixed(4))})`;

// Light on the grain of a ground made with `grained`: `way`, to the sun, on the court.
export function reliefed(material, way, force) {
  const painted = material.onBeforeCompile,
    size = Math.hypot(...way),
    step = way.map((v) => ((v / size) * 0.004).toFixed(5));
  material.onBeforeCompile = (shader) => {
    painted(shader);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "void main() {",
        `
        float bump(vec2 at, vec2 to) { return texture2D(grain, at - to).g - texture2D(grain, at + to).g; }
        void main() {`,
      )
      .replace(
        "#include <opaque_fragment>",
        `// Two sizes of grit: the small one only shows up close.
        vec2 toSun = vec2(${step});
        float rough = bump(vPlace / 1.5, toSun / 1.5) + 0.45 * bump(vPlace.yx / 0.61, toSun.yx / 0.61);
        float lit = smoothstep(0.1, 0.6, dot(outgoingLight, vec3(0.34)) * 2.2);
        outgoingLight *= clamp(1.0 + ${force.toFixed(2)} * rough * (0.35 + 0.65 * lit), 0.35, 2.2);
        #include <opaque_fragment>`,
      );
  };
}

// What boules and their shadows need to know of the ground: its picture, and the shade of the trees.
export function groundOf({ map, shade, court, open }) {
  return {
    uniforms: { groundMap: { value: map }, groundShade: { value: shade }, toCourt: { value: new T.Matrix4() } },
    pars: `
      uniform sampler2D groundMap, groundShade;
      uniform mat4 toCourt;
      vec2 onGround(vec3 p) {
        vec3 q = (toCourt * vec4(p, 1.0)).xyz;
        return (vec2(q.x, -q.z) + vec2(${court.x.toFixed(3)}, ${(-court.near).toFixed(3)})) / vec2(${(2 * court.x).toFixed(3)}, ${(court.far - court.near).toFixed(3)});
      }
      // How much of the sun gets through the trees, 0 to 1.
      float sunAt(vec3 p) { return smoothstep(${open[0].toFixed(2)}, ${open[1].toFixed(2)}, texture2D(groundShade, onGround(p)).g); }`,
  };
}

// A boule reflects the ground it rests on, with its own shadow.
// `material` comes from `bouleMaterial`, which already dims the sun under the trees.
export function mirrored(material, ground) {
  const painted = material.onBeforeCompile,
    named = material.customProgramCacheKey;
  material.onBeforeCompile = (shader) => {
    painted(shader);
    Object.assign(shader.uniforms, ground.uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vHeart;\nvarying float vSize;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvHeart = modelMatrix[3].xyz;\nvSize = length(modelMatrix[0].xyz);");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vHeart;\nvarying float vSize;\n${ground.pars}`)
      // The usual drawing darkens the lower half to stand for the ground: here it is really seen.
      .replace("reflectedLight.indirectSpecular *= sky;", "")
      .replace(
        "#include <lights_fragment_maps>",
        `#include <lights_fragment_maps>
        // The sky is far brighter than a picture can tell.
        radiance *= 1.0 + 1.6 * smoothstep(0.55, 1.0, dot(radiance, vec3(0.34)));
        vec3 ray = inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix);
        if (ray.y < -0.02) {
          vec3 hit = vSpot - ray * (max(vSpot.y, 0.0) / ray.y);
          vec2 at = onGround(hit);
          float inside = step(abs(at.x - 0.5), 0.5) * step(abs(at.y - 0.5), 0.5) * smoothstep(-0.02, -0.16, ray.y);
          vec3 sand = texture2D(groundMap, at, 2.0).rgb * texture2D(groundShade, at).rgb;
          vec3 away = vHeart - hit;
          float far = length(away), hidden = min(1.0, vSize * vSize * abs(vHeart.y) / (far * far * far));
          radiance = mix(radiance, sand * (1.0 - 0.92 * hidden), inside);
        }`,
      );
  };
  material.customProgramCacheKey = () => named() + " mirror";
  return material;
}

// Shadows of a boule on the ground, from the real place of each lamp, soft further away, and the dark at
// its foot. `lamps`: the directional lights. `share`: part of the light that comes from each one.
export function shadowPaint(ground, lamps, share) {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { ...ground.uniforms, heart: { value: new T.Vector4() }, ways: { value: lamps.map(() => new T.Vector3()) } },
    vertexShader: `
      varying vec3 vSpot;
      void main() {
        vec4 p = modelMatrix * vec4(position, 1.0);
        vSpot = p.xyz;
        gl_Position = projectionMatrix * viewMatrix * p;
      }`,
    fragmentShader: `
      uniform vec4 heart;
      uniform vec3 ways[${lamps.length}];
      varying vec3 vSpot;
      ${ground.pars}
      void main() {
        vec3 up = heart.xyz - vec3(vSpot.x, 0.0, vSpot.z);
        float r = heart.w, light = 1.0, open = sunAt(vSpot), d, along, soft;
        ${lamps
          .map(
            (_, i) => `along = dot(up, ways[${i}]);
        d = length(up - ways[${i}] * along);
        soft = 0.1 * r + 0.07 * max(along, 0.0);
        light -= ${share[i].toFixed(3)} * open * (1.0 - smoothstep(r - soft, r + soft, d)) * step(0.0, along) * min(1.0, r / (r + 0.03 * along));`,
          )
          .join("\n")}
        float far = length(up);
        light *= 1.0 - 0.85 * min(1.0, r * r * heart.y / (far * far * far));
        gl_FragColor = vec4(0.02, 0.012, 0.01, 1.0 - light);
      }`,
  });
}

// The beam of a floodlight in the air of the evening, from `from` to `to`: faint, brighter near the lamp.
export function beam(from, to, wide) {
  const way = new T.Vector3().subVectors(to, from),
    long = way.length(),
    cone = new T.CylinderGeometry(0.35, wide, long, 40, 1, true).translate(0, -long / 2, 0),
    mesh = new T.Mesh(
      cone,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
        vertexShader: `
          varying float down;
          varying vec3 out1, toEye;
          void main() {
            vec4 p = modelViewMatrix * vec4(position, 1.0);
            down = 1.0 - uv.y;
            out1 = normalMatrix * normal;
            toEye = -p.xyz;
            gl_Position = projectionMatrix * p;
          }`,
        fragmentShader: `
          varying float down;
          varying vec3 out1, toEye;
          void main() {
            // At the rim, "down" goes a hair over 1. The power of a negative number is not a number: some graphics
            // chips then draw a dazzling point, which the halo spreads into a thick white trail.
            float edge = abs(dot(normalize(out1), normalize(toEye)));
            gl_FragColor = vec4(vec3(1.0, 0.93, 0.78) * 0.07 * pow(min(edge, 1.0), 2.5) * pow(max(0.0, 1.0 - down), 1.8), 1.0);
          }`,
      }),
    );
  mesh.position.copy(from);
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), way.normalize());
  return mesh;
}

// The picture as on television. The scene is drawn aside with all its light, then: halos around what
// shines, a slight blur far behind the game, contrast, warm lights and cool shadows, darker corners.
const looks = {
  day: { exposure: 1.0, halo: 0.16, from: 0.72, boost: 1.6, contrast: 1.16, warm: [1.03, 1.0, 0.96], cool: [0.93, 0.99, 1.09], colour: 1.03, corners: 0.15, haze: [1.0, 0.82, 0.6], air: 0.035 },
  night: { exposure: 1.16, halo: 0.3, from: 0.62, boost: 2.4, contrast: 1.27, warm: [1.02, 1.0, 0.98], cool: [0.86, 0.96, 1.18], colour: 0.97, corners: 0.3, haze: [0.2, 0.3, 0.55], air: 0.025 },
};
const vertex = "varying vec2 at;\nvoid main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
export function createPicture(engine, night) {
  const look = looks[night ? "night" : "day"],
    options = { type: T.HalfFloatType, depthBuffer: false },
    scene = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4, depthTexture: new T.DepthTexture(4, 4) }),
    // Half the size, then a quarter, and so on: the wide halos cost nothing.
    downs = Array.from({ length: 5 }, () => new T.WebGLRenderTarget(4, 4, options)),
    ups = Array.from({ length: 4 }, () => new T.WebGLRenderTarget(4, 4, options)),
    pass = (fragmentShader, uniforms) =>
      new T.ShaderMaterial({ vertexShader: vertex, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: T.NoBlending }),
    quad = new T.Mesh(new T.PlaneGeometry(2, 2)),
    stage = new T.Scene(),
    eye = new T.Camera();
  quad.frustumCulled = false;
  stage.add(quad);
  const down = pass(
    `uniform sampler2D map; uniform vec2 texel; varying vec2 at;
    void main() {
      vec3 c = 4.0 * texture2D(map, at).rgb;
      for (int i = 0; i < 4; i++) c += texture2D(map, at + texel * vec2(i % 2 == 0 ? 1.0 : -1.0, i < 2 ? 1.0 : -1.0)).rgb;
      gl_FragColor = vec4(min(c / 8.0, vec3(24.0)), 1.0);
    }`,
    { map: { value: null }, texel: { value: new T.Vector2() } },
  );
  const up = pass(
    `uniform sampler2D map, under; uniform vec2 texel; uniform float first; varying vec2 at;
    vec3 shine(vec3 c) {
      float v = max(c.r, max(c.g, c.b));
      return c * smoothstep(${look.from.toFixed(2)}, ${(look.from + 0.5).toFixed(2)}, v) * ${look.boost.toFixed(2)};
    }
    void main() {
      vec3 c = vec3(0.0);
      for (int i = 0; i < 4; i++) {
        vec2 d = texel * vec2(i % 2 == 0 ? 1.0 : -1.0, i < 2 ? 1.0 : -1.0);
        vec3 a = texture2D(map, at + d).rgb, b = texture2D(map, at + 2.0 * vec2(d.x * float(i % 3 == 0), d.y * float(i % 3 != 0))).rgb;
        c += first > 0.5 ? shine(a) * 2.0 + shine(b) : a * 2.0 + b;
      }
      gl_FragColor = vec4(c / 12.0 + shine(texture2D(under, at).rgb), 1.0);
    }`,
    { map: { value: null }, under: { value: null }, texel: { value: new T.Vector2() }, first: { value: 0 } },
  );
  const finish = pass(
    `uniform sampler2D map, depth, small, smaller, halo;
    uniform float strength, focus; // of the blur, and how far the game is
    uniform vec4 frames[2]; // what is laid over the picture: left, bottom, right, top
    uniform mat4 toWorld, fromDepth;
    uniform vec3 cameraAt;
    uniform vec2 texel;
    uniform float grain;
    varying vec2 at;
    float inFrame(vec4 f) { return step(f.x, at.x) * step(at.x, f.z) * step(f.y, at.y) * step(at.y, f.w); }
    void main() {
      vec4 full = texture2D(map, at);
      vec3 c = full.rgb;
      float over = max(inFrame(frames[0]), inFrame(frames[1]));
      // How far this point is. The floor drawn first has lost its depth: it is found again from the ray.
      vec4 ray = toWorld * vec4(at * 2.0 - 1.0, 1.0, 1.0);
      vec3 way = normalize(ray.xyz / ray.w - cameraAt);
      float z = texture2D(depth, at).r;
      vec4 spot = fromDepth * vec4(vec3(at, z) * 2.0 - 1.0, 1.0);
      float dist = z >= 1.0 ? 200.0 : distance(spot.xyz / spot.w, cameraAt);
      if (way.y < -0.001) dist = min(dist, cameraAt.y / -way.y);
      float blur = strength * smoothstep(1.6 * focus, 4.2 * focus, dist) * (1.0 - over);
      vec3 soft = vec3(0.0);
      // Nothing to blur on most of the ground.
      if (blur > 0.01) for (int i = 0; i < 12; i++) {
        float a = float(i) * 2.4;
        vec2 to = at + texel * vec2(cos(a), sin(a)) * sqrt((float(i) + 0.5) / 12.0) * (3.0 + 9.0 * blur) * blur;
        soft += mix(texture2D(small, to).rgb, texture2D(smaller, to).rgb, smoothstep(0.3, 0.8, blur));
      }
      // Sharper where the game is, softer behind.
      vec3 round4 = 0.25 * (texture2D(map, at + vec2(texel.x, 0.0)).rgb + texture2D(map, at - vec2(texel.x, 0.0)).rgb
        + texture2D(map, at + vec2(0.0, texel.y)).rgb + texture2D(map, at - vec2(0.0, texel.y)).rgb);
      c = max(c + 0.35 * clamp(c - round4, -0.12, 0.12) * (1.0 - blur), 0.0);
      c = mix(c, soft / 12.0, min(1.0, blur * 1.6));
      // Warm air in the distance.
      c = mix(c, ${glsl(look.haze)}, ${look.air.toFixed(3)} * smoothstep(12.0, 80.0, dist) * (1.0 - over));
      c += ${look.halo.toFixed(3)} * texture2D(halo, at).rgb * (1.0 - 0.8 * over);
      // What shines goes over white, then comes back softly.
      c *= ${look.exposure.toFixed(3)};
      float v = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = max(mix(vec3(v), c, ${look.colour.toFixed(3)}), 0.0);
      c *= mix(${glsl(look.cool)}, ${glsl(look.warm)}, smoothstep(0.02, 0.45, v));
      vec3 s = pow(c, vec3(1.0 / 2.2));
      // Contrast around the middle grey, then a soft shoulder that never burns.
      s = 0.46 * pow(s / 0.46, vec3(${look.contrast.toFixed(3)}));
      vec3 high = max(s - 0.78, 0.0);
      s = min(s, 0.78) + 0.22 * (1.0 - exp(-high / 0.22));
      vec2 m = (at - 0.5) * vec2(0.9, 1.0);
      s *= 1.0 - ${look.corners.toFixed(3)} * smoothstep(0.16, 0.62, dot(m, m) * 1.6) * (1.0 - over);
      s += (fract(sin(dot(gl_FragCoord.xy + grain, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.014 * (1.0 - over);
      gl_FragColor = vec4(s, 1.0) * min(1.0, full.a); // lights add up there too
    }`,
    {
      map: { value: scene.texture }, depth: { value: scene.depthTexture }, small: { value: downs[0].texture }, smaller: { value: downs[1].texture }, halo: { value: ups[0].texture },
      strength: { value: 0 }, focus: { value: 10 }, fromDepth: { value: new T.Matrix4() }, frames: { value: [new T.Vector4(), new T.Vector4()] }, toWorld: { value: new T.Matrix4() },
      cameraAt: { value: new T.Vector3() }, texel: { value: new T.Vector2() }, grain: { value: 0 },
    },
  );
  const draw = (material, target) => {
    quad.material = material;
    engine.setRenderTarget(target);
    engine.render(stage, eye);
  };
  let w = 1,
    h = 1;
  return {
    resize(W, H, dpr) {
      w = W;
      h = H;
      let x = Math.round(W * dpr),
        y = Math.round(H * dpr);
      scene.setSize(x, y);
      finish.uniforms.texel.value.set(1 / x, 1 / y);
      downs.forEach((t, i) => {
        x = Math.max(2, x >> 1);
        y = Math.max(2, y >> 1);
        t.setSize(x, y);
        ups[i]?.setSize(x, y);
      });
    },
    begin() {
      engine.setRenderTarget(scene);
    },
    // To call right after the scene is drawn, while `cam` still has the projection used: see `startAt`.
    seen(cam) {
      const { fromDepth } = finish.uniforms;
      fromDepth.value.copy(cam.projectionMatrix).invert().premultiply(cam.matrixWorld);
    },
    // `cam` as usual. `frames`: x, y, width and height in points. `blur`: 0 to 1, beyond
    // the game, which is `focus` metres away.
    end(cam, frames, blur, focus, time) {
      let from = scene;
      for (const to of downs) {
        down.uniforms.map.value = from.texture;
        down.uniforms.texel.value.set(1 / from.width, 1 / from.height);
        draw(down, to);
        from = to;
      }
      for (let i = ups.length - 1; i >= 0; i--) {
        const under = i === ups.length - 1 ? downs[i + 1] : ups[i + 1];
        up.uniforms.map.value = under.texture;
        up.uniforms.under.value = downs[i].texture;
        up.uniforms.first.value = i === ups.length - 1 ? 1 : 0;
        up.uniforms.texel.value.set(0.5 / under.width, 0.5 / under.height);
        draw(up, ups[i]);
      }
      const u = finish.uniforms;
      u.strength.value = blur;
      u.focus.value = focus;
      u.cameraAt.value.copy(cam.position);
      u.toWorld.value.copy(cam.matrixWorld).multiply(cam.projectionMatrixInverse);
      u.grain.value = Math.floor(time * 24) % 97;
      u.frames.value.forEach((f, i) => {
        const r = frames[i];
        if (r) f.set(r.x / w, 1 - (r.y + r.h) / h, (r.x + r.w) / w, 1 - r.y / h);
        else f.set(2, 2, 2, 2);
      });
      quad.material = finish;
      engine.setRenderTarget(null);
      engine.setViewport(0, 0, w, h);
      engine.render(stage, eye);
    },
    dispose() {
      for (const t of [scene, ...downs, ...ups]) t.dispose();
      scene.depthTexture.dispose();
      for (const m of [down, up, finish]) m.dispose();
      quad.geometry.dispose();
    },
  };
}
