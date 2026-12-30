// What the terrains modelled in Blender share: fetching their files, and showing them with the light
// that is already painted on them. See docs/MISE-EN-SCENE.md.
import * as T from "three";
import { openPack } from "./pack.mjs";

const PI = Math.PI;

// Smaller pictures on phones: their screen shows no more, and their memory is short.
export const small = () => Math.min(screen.width, screen.height) < 700,
  sized = (name) => name + (small() ? "-2k.webp" : ".webp");
// Address of the files of a terrain. `version` goes up with their content: phones keep them for a
// year (public/_headers).
export const files = (folder, version) => (name) => `${folder}${name}?v=${version}`;
// Keeps a file for later, without ever failing: the game asks for it again.
export const fetched = (address) =>
  /\.webp(\?|$)/.test(address)
    ? new Promise((done) => {
        const image = new Image();
        image.onload = image.onerror = done;
        image.src = address;
      })
    : fetch(address).then((answer) => answer.arrayBuffer()).catch(() => {});
// Fetches a scenery ahead of the game, as soon as its terrain is chosen. The promise ends with the last file.
export function preloaded(address, names) {
  return Promise.all(names.map((name) => fetched(address(name))));
}
// Loads the pictures, and tells when everything has arrived. `hold` waits for another file: call what
// it returns once it is there.
export function painting(address, engine, redraw) {
  let loaded = false,
    share = 0;
  const manager = new T.LoadingManager(() => (loaded = true), (_, done, all) => (share = done / all)),
    loader = new T.TextureLoader(manager),
    sharp = Math.min(8, engine.capabilities.getMaxAnisotropy());
  return {
    ready: () => loaded,
    // Part of the files that has arrived, from 0 to 1.
    share: () => (loaded ? 1 : share),
    hold(name) {
      manager.itemStart(name);
      return () => manager.itemEnd(name);
    },
    // `whole`: `name` is already a full address, from the files of another terrain.
    picture(name, repeat, whole) {
      const t = loader.load(whole ? name : address(name), redraw);
      t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = sharp;
      if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
      return t;
    },
  };
}
// What the boules reflect: a picture of everything around, with the far line in its middle.
export const reflecting = (address) => (canvas, env, redraw) => {
  const around = new Image();
  around.onload = () => {
    const c = canvas.getContext("2d"),
      { width: w, height: h } = canvas;
    // The boules look for the far line at the first quarter.
    for (const x of [-w / 4, (3 * w) / 4]) c.drawImage(around, x, 0, w, h);
    env.needsUpdate = true;
    env.needsPMREMUpdate = true;
    redraw();
  };
  around.src = address;
};
// Reads the meshes of a scenery.
export async function meshes(address) {
  const { head, list } = await openPack(address);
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
// `mean`: the grey of the small one that changes nothing. `broken`: mixes two places of the small one, so that
// its repetition cannot be seen.
export function grained(map, grain, repeat, mean, strength, broken) {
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
        vec2 tile = vPlace * vec2(${repeat.map((v) => v.toFixed(4))});
        vec3 fine = ${
          broken
            ? `mix(texture2D(grain, tile).rgb, texture2D(grain, tile + vec2(0.37, 0.61)).rgb,
          smoothstep(-0.25, 0.25, sin(vPlace.x * 2.3 + 1.7 * sin(vPlace.y * 1.1)) + sin(vPlace.y * 1.9 + 1.3 * sin(vPlace.x * 1.7))))`
            : "texture2D(grain, tile).rgb"
        } / vec3(${mean.map((v) => v.toFixed(4))});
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
    // The floor is also drawn alone: see `drawFrom` in lib/cameras.mjs.
    ob.layers.enable(1);
    return ob;
  };
}
// Force of the gust that passes, from 0 to 1 (lib/wind.mjs): leaves, shade and grass all move more with it.
export const blow = { value: 0 };
// Moves the shade of the trees on the court as in a light breeze: whole branches drift by about 6 cm,
// leaves flutter by 1 cm. The shader does it all, so the shade is never painted again.
// `material` comes from `grained`. `shade` is the picture of the shade over the court: half width `x`,
// from `near` to `far`.
export function breeze(material, shade, { x, near, far }) {
  const wind = { value: 0 },
    painted = material.onBeforeCompile;
  let last = 0;
  material.onBeforeCompile = (shader) => {
    painted(shader);
    Object.assign(shader.uniforms, { wind, blow, shade: { value: shade } });
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float wind, blow;\nuniform sampler2D shade;")
      .replace(
        "vec3 fine =",
        `vec2 at = vPlace;
        float gust = 0.65 + 0.35 * sin(wind * 0.31 + at.y * 0.4) + 0.7 * blow;
        at += gust * 0.045 * vec2(sin(wind * 0.9 + at.y * 0.7), 0.8 * sin(wind * 0.7 + at.x * 0.8));
        at += gust * 0.008 * vec2(sin(wind * 2.9 + at.y * 6.5), sin(wind * 3.3 + at.x * 6.0));
        diffuseColor.rgb *= texture2D(shade, (at + vec2(${x.toFixed(3)}, ${(-near).toFixed(3)})) / vec2(${(2 * x).toFixed(3)}, ${(far - near).toFixed(3)})).rgb;
        vec3 fine =`,
      );
  };
  // Has its own clock: the breeze picks up where it was after a pause, without a jump.
  return ({ time, calm }) => {
    if (!calm) wind.value += Math.min(0.1, Math.max(0, time - last));
    last = time;
  };
}
// What stands far away, on a wall all around, painted with a picture taken from `eye`, in the middle of
// the court. In degrees: `across`, the part to build, from the far line to the right; `lon` and `lat`,
// what the picture covers; `top`, the top of the wall. `place(s, c)` tells, for a direction to the
// right and to the far line, where the ground of the game ends (`edge`), the height of what follows
// (`base`), and how far the wall stands (`reach`).
export function shellOf({ eye, across, lon, lat, top, place }) {
  const rad = PI / 180,
    position = [],
    uv = [],
    index = [],
    n = Math.ceil((across[1] - across[0]) / 2.5),
    // Rings on the ground, closer to each other near the camera, then steps up the wall.
    rings = 9,
    steps = 15;
  for (let j = 0; j < rings + steps; j++)
    for (let i = 0; i <= n; i++) {
      const turn = across[0] + ((across[1] - across[0]) * i) / n,
        s = Math.sin(turn * rad),
        c = Math.cos(turn * rad),
        { edge, base, reach } = place(s, c),
        r = edge * (reach / edge) ** Math.min(1, j / (rings - 1)),
        foot = Math.atan2(base - eye.y, r) / rad,
        up = foot + (top - foot) * Math.max(0, (j - rings + 1) / steps);
      position.push(r * s, eye.y + r * Math.tan(up * rad), -(eye.z + r * c));
      uv.push((turn - lon[0]) / (lon[1] - lon[0]), (up - lat[0]) / (lat[1] - lat[0]));
      if (!i || !j) continue;
      const k = j * (n + 1) + i;
      index.push(k, k - 1, k - n - 1, k - 1, k - n - 2, k - n - 1);
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return g;
}
// Bunches of leaves, always turned towards the camera, each with its own light. They sway a little.
// `sun`, `sky` and `rest`: colours of the light through the leaves, from above, and everywhere.
// `few`: a third less, slightly larger, for phones. They are stored in no order, so any part of them will do.
// Seen from above, half of what the leaves leave free around the middle of the court, in metres.
const clear = { x: 2.9, z: 9 };
export function crown(part, map, { few, size = 3, sun = [1.5, 1.36, 0.75], sky = [0.3, 0.42, 0.34], rest = [0.05, 0.075, 0.05] }) {
  const n = Math.round((part.points.length / 3) * (few ? 0.65 : 1)),
    g = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1)),
    wind = { value: 0 },
    above = { value: 0 },
    glsl = (v) => `vec3(${v.map((n) => n.toFixed(3))})`;
  g.instanceCount = n;
  g.setAttribute("spot", new T.InstancedBufferAttribute(part.points, 3, true));
  g.setAttribute("own", new T.InstancedBufferAttribute(part.own, 4, true));
  const m = new T.MeshBasicMaterial({ map, alphaTest: 0.4 });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      wind,
      blow,
      above,
      from: { value: new T.Vector3(...part.at) },
      span: { value: new T.Vector3(...part.size) },
    });
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute vec3 spot;\nattribute vec4 own;\nuniform vec3 from, span;\nuniform float wind, blow, above;\nvarying vec3 vLight;",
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
        middle.xz += 0.035 * vec2(sin(wind * 0.9 + middle.x), cos(wind * 0.7 + middle.z)) * (0.6 + 0.4 * sin(wind * 0.31 + middle.x * 0.3) + 1.6 * blow);
        // Seen from above: the crowns are brought down under the height where that view starts, in the same order, and
        // no spray hangs over the court.
        float spread = own.x * ${(few ? size * 1.13 : size).toFixed(2)};
        if (above > 0.5) {
          middle.y = min(middle.y, 2.1 + 0.012 * middle.y);
          if (abs(middle.x) < ${clear.x.toFixed(1)} + 0.6 * spread && abs(middle.z + 7.5) < ${clear.z.toFixed(1)} + 0.6 * spread) spread = 0.0;
        }
        vec4 mvPosition = modelViewMatrix * vec4(middle, 1.0);
        float tilt = (own.w - 0.5) * 1.3 + (0.02 + 0.05 * blow) * sin(wind * 1.7 + middle.y * 3.0);
        mvPosition.xy += spread * mat2(cos(tilt), sin(tilt), -sin(tilt), cos(tilt)) * position.xy;
        gl_Position = projectionMatrix * mvPosition;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vLight;")
      .replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.rgb *= vLight;");
  };
  const mesh = new T.Mesh(g, m);
  mesh.frustumCulled = false;
  return { mesh, wind, above };
}
// Hand-turned score boards, at `spots`: x, z, turn. They show the real score, in the team colors, once
// the boules have stopped. `light`: colour of the light on them. Returns the function that turns the cards.
export function scoreBoards({ make, box, material, plain, texture, bitmap }, spots, light = "#ffffff") {
  const cards = texture(bitmap(512, 256, () => {})),
    paper = plain(light, { map: cards }),
    frame = material("#24323a");
  let shown = "";
  function setScore(score) {
    const text = score.join(" ");
    if (text === shown) return;
    shown = text;
    const c = cards.image.getContext("2d");
    c.fillStyle = "#24323a";
    c.fillRect(0, 0, 512, 256);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = '800 190px "Nunito Variable", Arial, sans-serif';
    score.forEach((n, i) => {
      c.fillStyle = "#f6f1e4";
      c.fillRect(14 + i * 246, 14, 238, 228);
      c.fillStyle = i ? "#c83d10" : "#0b63b8";
      c.fillText(n, 133 + i * 246, 138);
    });
    cards.needsUpdate = true;
  }
  setScore([0, 0]);
  for (const [x, z, turn] of spots) {
    // 5 cm behind the numbers: closer, it shows through them from far away, seen through `startAt` (lib/cameras.mjs).
    const back = z + 0.07 * Math.cos(turn);
    make(new T.PlaneGeometry(0.92, 0.46), paper, x, 1.2, z).rotation.y = turn;
    box(x, 1.2, back, 0.98, 0.52, 0.04, frame);
    box(x, 0.48, back, 0.05, 0.96, 0.05, frame);
  }
  return setScore;
}
// Tufts of grass: upright cards that turn towards the camera, each with its own light.
// `map` holds four tufts, that stand on the bottom of their square. `size`: width of the largest card (m).
// `points` and `own` are laid out as for `crown`. Those too close to the camera shrink out of its way.
export function meadow({ points, own, at = [0, 0, 0], size: span = [1, 1, 1] }, map, { few, size = 3, sun, sky, rest }) {
  const g = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1).translate(0, 0.5, 0)),
    wind = { value: 0 },
    glsl = (v) => `vec3(${v.map((n) => n.toFixed(3))})`;
  g.instanceCount = Math.round((points.length / 3) * (few ? 0.7 : 1));
  g.setAttribute("spot", new T.InstancedBufferAttribute(points, 3, !(points instanceof Float32Array)));
  g.setAttribute("own", new T.InstancedBufferAttribute(own, 4, true));
  const m = new T.MeshBasicMaterial({ map, alphaTest: 0.3, alphaToCoverage: true });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { wind, blow, from: { value: new T.Vector3(...at) }, span: { value: new T.Vector3(...span) } });
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute vec3 spot;\nattribute vec4 own;\nuniform vec3 from, span;\nuniform float wind, blow;\nvarying vec3 vLight;",
      )
      .replace(
        "#include <uv_vertex>",
        `#include <uv_vertex>
        float pick = floor(own.w * 3.99), odd = fract(own.w * 37.0);
        vMapUv = 0.5 * (vec2(odd > 0.5 ? 0.998 - 0.996 * uv.x : 0.002 + 0.996 * uv.x, 0.004 + 0.99 * uv.y) + vec2(mod(pick, 2.0), 1.0 - floor(pick / 2.0)));
        // Darker at the foot, where the light does not reach.
        vLight = (${glsl(sun)} * own.y + ${glsl(sky)} * own.z + ${glsl(rest)}) * (0.62 + 0.38 * smoothstep(0.0, 0.3, uv.y)) * (0.86 + 0.28 * fract(own.w * 91.0));`,
      )
      .replace(
        "#include <project_vertex>",
        `vec3 foot = (modelMatrix * vec4(from + spot * span, 1.0)).xyz;
        float tall = own.x * ${(few ? size * 1.12 : size).toFixed(2)} * smoothstep(0.7, 1.6, distance(foot.xz, cameraPosition.xz));
        vec3 aside = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]));
        float bend = position.y * position.y * tall * (0.05 * sin(wind * 1.3 + foot.x * 0.9 + foot.z * 0.5) + 0.02 * sin(wind * 3.1 + foot.x * 4.0) + blow * (0.13 + 0.05 * sin(wind * 4.0 + foot.x * 2.0)));
        // Seen from above, they lie back a little: standing straight, they would look like steps.
        vec3 up = normalize(vec3(0.0, 1.0, 0.0) + 0.55 * vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]));
        vec4 mvPosition = viewMatrix * vec4(foot + aside * (position.x * tall + bend) + up * position.y * tall, 1.0);
        gl_Position = projectionMatrix * mvPosition;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vLight;")
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        diffuseColor.rgb *= vLight;
        // Rounded and ragged at the foot: cut straight, a card shows on the bare ground.
        vec2 at = fract(vMapUv * 2.0);
        diffuseColor.a *= step(0.36 * (at.x - 0.5) * (at.x - 0.5) + 0.022 * sin(at.x * 71.0) * sin(at.x * 29.0) + 0.018, at.y);`,
      );
  };
  const mesh = new T.Mesh(g, m);
  mesh.frustumCulled = false;
  return { mesh, wind };
}
// Paints zones on a ground made with `grained`: two other pictures of it, hard and soft, shown where `mask` says
// so, in red and green. `area` as for `breeze`. `grain` breaks the edges.
export function patched(material, { hard, soft, mask, grain }, { x, near, far }) {
  const painted = material.onBeforeCompile;
  material.onBeforeCompile = (shader) => {
    painted(shader);
    Object.assign(shader.uniforms, { hard: { value: hard }, soft: { value: soft }, mask: { value: mask }, crumbs: { value: grain } });
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform sampler2D hard, soft, mask, crumbs;")
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        vec2 zone = texture2D(mask, (vPlace + vec2(${x.toFixed(3)}, ${(-near).toFixed(3)})) / vec2(${(2 * x).toFixed(3)}, ${(far - near).toFixed(3)})).rg;
        float crumb = 1.6 * (texture2D(crumbs, vPlace * 0.21).g + texture2D(crumbs, vPlace.yx * 0.83).g) - 0.7;
        zone = smoothstep(vec2(0.2), vec2(0.8), zone + 0.55 * crumb * zone * (1.0 - zone) * 4.0);
        diffuseColor.rgb = mix(mix(diffuseColor.rgb, texture2D(hard, vMapUv).rgb, zone.r), texture2D(soft, vMapUv).rgb, zone.g);`,
      )
      // The clods of the bare earth stop where the ground is packed, and fade where it is dug up.
      .replace(/fine, ([\d.]+)\)/, "fine, $1 * (1.0 - 0.85 * zone.r) * (1.0 - 0.35 * zone.g))");
  };
}
// A parody logo of lib/brands.mjs over a sign painted in the scenery: the light of that sign is already in its picture,
// so `tint` gives the new one the light of the place. `at`: middle of the sign, 3 cm in front of it: closer, they mix
// when seen from far. `size`: wide and high, in metres. `turn`: 0 faces the first circle, PI turns its back to it.
// `lift`: moves the logo up, by a part of the height, where the boards of the court hide the foot of the sign.
export function sponsor({ make, plain, texture, bitmap }, [draw, box], { at: [x, y, z], size: [wide, high], turn = 0, paper = "#ffffff", tint = "#ffffff", fill = 0.7, lift = 0 }) {
  const w = 1024,
    h = Math.round((w * high) / wide),
    k = Math.min((0.86 * w) / box.width, (fill * h) / box.height),
    map = texture(
      bitmap(w, h, (c) => {
        c.fillStyle = paper;
        c.fillRect(0, 0, w, h);
        c.translate((w - k * box.width) / 2, (h - k * box.height) / 2 - lift * h);
        c.scale(k, k);
        draw(c);
      }),
    );
  const sign = make(new T.PlaneGeometry(wide, high), plain(tint, { map }), x, y, z);
  sign.rotation.y = turn;
  return sign;
}
