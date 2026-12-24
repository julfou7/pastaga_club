// What the terrains modelled in Blender share: fetching their files, and showing them with the light
// that is already painted on them. See docs/MISE-EN-SCENE.md.
import * as T from "three";

// Smaller pictures on phones: their screen shows no more, and their memory is short.
export const small = () => Math.min(screen.width, screen.height) < 700,
  sized = (name) => name + (small() ? "-2k.webp" : ".webp");
// Address of the files of a terrain. `version` goes up with their content: phones keep them for a
// year (public/_headers).
export const files = (folder, version) => (name) => `${folder}${name}?v=${version}`;
// Fetches a scenery ahead of the game, as soon as its terrain is chosen.
export function preloaded(address, names) {
  for (const name of names)
    if (name.endsWith(".webp")) new Image().src = address(name);
    else fetch(address(name)).catch(() => {});
}
// Loads the pictures, and tells when everything has arrived. `hold` waits for another file: call what
// it returns once it is there.
export function painting(address, engine, redraw) {
  let loaded = false;
  const manager = new T.LoadingManager(() => (loaded = true)),
    loader = new T.TextureLoader(manager),
    sharp = Math.min(8, engine.capabilities.getMaxAnisotropy());
  return {
    ready: () => loaded,
    hold(name) {
      manager.itemStart(name);
      return () => manager.itemEnd(name);
    },
    picture(name, repeat) {
      const t = loader.load(address(name), redraw);
      t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = sharp;
      if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
      return t;
    },
  };
}
// Reads the meshes: the size of the header, the header in JSON, then the numbers.
export async function meshes(address) {
  const packed = (await fetch(address)).body.pipeThrough(new DecompressionStream("gzip")),
    data = await new Response(packed).arrayBuffer(),
    size = new DataView(data).getUint32(0, true),
    head = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, size))),
    kinds = { uint8: Uint8Array, uint16: Uint16Array, uint32: Uint32Array },
    list = ([at, length, kind]) => new kinds[kind](data, 4 + size + at, length);
  return Object.fromEntries(
    Object.entries(head).map(([name, part]) => {
      const geometry = new T.BufferGeometry();
      geometry.setAttribute("position", new T.BufferAttribute(list(part.p), 3, true));
      if (part.uv) geometry.setAttribute("uv", new T.BufferAttribute(list(part.uv), 2, true));
      if (part.i) geometry.setIndex(new T.BufferAttribute(list(part.i), 1));
      return [name, { ...part, geometry, points: list(part.p), own: part.own && list(part.own) }];
    }),
  );
}
// A ground whose light comes from one big picture, and whose grain comes from a small repeated one.
// `mean`: the grey of the small one that changes nothing.
export function grained(map, grain, repeat, mean, strength) {
  const m = new T.MeshBasicMaterial({ map });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { grain: { value: grain } });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec2 place;\nvarying vec2 vPlace;")
      .replace("#include <uv_vertex>", "#include <uv_vertex>\nvPlace = place;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform sampler2D grain;\nvarying vec2 vPlace;")
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        vec3 fine = texture2D(grain, vPlace * vec2(${repeat.map((v) => v.toFixed(4))})).rgb / vec3(${mean.map((v) => v.toFixed(4))});
        diffuseColor.rgb *= mix(vec3(1.0), fine, ${strength.toFixed(3)});`,
      );
  };
  return m;
}
// Makes a ground from rows of points [x, y, z]. `lit` gives the place of a point in the picture of the light.
export function floorOf(make, lit) {
  return function floor(rows, m) {
    const place = [],
      uv = [],
      position = [],
      index = [];
    rows.forEach((row, j) =>
      row.forEach(([x, y, z], i) => {
        position.push(x, y, -z);
        place.push(x, z);
        uv.push(...lit(x, z));
        if (!i || !j) return;
        const a = j * row.length + i;
        index.push(a, a - 1, a - row.length, a - 1, a - row.length - 1, a - row.length);
      }),
    );
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setAttribute("place", new T.Float32BufferAttribute(place, 2));
    g.setIndex(index);
    m.side = T.DoubleSide;
    const ob = make(g, m, 0, 0, 0);
    // The floor is also drawn alone: see `startAt` in lib/cameras.mjs.
    ob.layers.enable(1);
    return ob;
  };
}
// Bunches of leaves, always turned towards the camera, each with its own light. They sway a little.
// `sun`, `sky` and `rest`: colours of the light through the leaves, from above, and everywhere.
// `few`: a third less, slightly larger, for phones. They are stored in no order, so any part of them will do.
export function crown(part, map, { few, size = 3, sun = [1.5, 1.36, 0.75], sky = [0.3, 0.42, 0.34], rest = [0.05, 0.075, 0.05] }) {
  const n = Math.round((part.points.length / 3) * (few ? 0.65 : 1)),
    g = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1)),
    wind = { value: 0 },
    glsl = (v) => `vec3(${v.map((n) => n.toFixed(3))})`;
  g.instanceCount = n;
  g.setAttribute("spot", new T.InstancedBufferAttribute(part.points, 3, true));
  g.setAttribute("own", new T.InstancedBufferAttribute(part.own, 4, true));
  const m = new T.MeshBasicMaterial({ map, alphaTest: 0.4 });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      wind,
      from: { value: new T.Vector3(...part.at) },
      span: { value: new T.Vector3(...part.size) },
    });
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute vec3 spot;\nattribute vec4 own;\nuniform vec3 from, span;\nuniform float wind;\nvarying vec3 vLight;",
      )
      .replace(
        "#include <uv_vertex>",
        `#include <uv_vertex>
        float pick = floor(own.w * 3.99);
        vMapUv = 0.5 * (vec2(own.w * 7.0 - floor(own.w * 7.0) > 0.5 ? 1.0 - uv.x : uv.x, uv.y) + vec2(mod(pick, 2.0), floor(pick / 2.0)));
        // Sun through the leaves, then the light of the sky.
        vLight = ${glsl(sun)} * own.y + ${glsl(sky)} * own.z + ${glsl(rest)};`,
      )
      .replace(
        "#include <project_vertex>",
        `vec3 middle = from + spot * span;
        middle.xz += 0.035 * vec2(sin(wind * 0.9 + middle.x), cos(wind * 0.7 + middle.z)) * (0.6 + 0.4 * sin(wind * 0.31 + middle.x * 0.3));
        vec4 mvPosition = modelViewMatrix * vec4(middle, 1.0);
        float tilt = (own.w - 0.5) * 1.3 + 0.02 * sin(wind * 1.7 + middle.y * 3.0);
        mvPosition.xy += own.x * ${(few ? size * 1.13 : size).toFixed(2)} * mat2(cos(tilt), sin(tilt), -sin(tilt), cos(tilt)) * position.xy;
        gl_Position = projectionMatrix * mvPosition;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vLight;")
      .replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.rgb *= vLight;");
  };
  const mesh = new T.Mesh(g, m);
  mesh.frustumCulled = false;
  return { mesh, wind };
}
