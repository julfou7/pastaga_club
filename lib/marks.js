// The lines of 6 and 10 m of the throw of the jack, and their figures. They are drawn with the ground, in the same
// picture: on a canvas of their own, a phone may show them one picture away from it, and they jump when the camera moves.
import * as T from "three";

// A line that keeps its width on screen, in points. In one piece, so that it stays even where it is see-through.
const stroke = (color, alpha, width, size) =>
  new T.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { color: { value: new T.Color(color) }, alpha: { value: alpha }, shown: { value: 1 }, reach: { value: width / 2 }, size },
    vertexShader: `
      attribute vec3 way;
      attribute float edge;
      uniform vec2 size;
      uniform float reach;
      void main() {
        mat4 m = projectionMatrix * viewMatrix;
        vec4 p = m * vec4(position, 1.0), q = m * vec4(position + 0.01 * way, 1.0);
        vec2 along = normalize((q.xy / q.w - p.xy / p.w) * size);
        gl_Position = p + vec4(vec2(-along.y, along.x) * edge * reach * 2.0 / size * p.w, 0.0, 0.0);
      }`,
    fragmentShader: `
      uniform vec3 color;
      uniform float alpha, shown;
      void main() {
        gl_FragColor = vec4(color, alpha * shown);
        #include <colorspace_fragment>
      }`,
  });
// Two rows of points side by side, joined into a band.
const band = (n) => {
  const index = [];
  for (let i = 0; i < n - 1; i++) index.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 2, 2 * i + 1, 2 * i + 3);
  return index;
};
const at = ({ x, y = 0, z }) => [x, y + 0.004, -z];
function lineOf(points) {
  const geometry = new T.BufferGeometry(),
    ways = points.map((_, i) => {
      const p = points[Math.max(0, i - 1)],
        q = points[Math.min(points.length - 1, i + 1)],
        d = Math.hypot(q.x - p.x, q.z - p.z) || 1;
      return [(q.x - p.x) / d, 0, (p.z - q.z) / d];
    });
  geometry.setAttribute("position", new T.Float32BufferAttribute(points.flatMap((p) => [...at(p), ...at(p)]), 3));
  geometry.setAttribute("way", new T.Float32BufferAttribute(ways.flatMap((w) => [...w, ...w]), 3));
  geometry.setAttribute("edge", new T.Float32BufferAttribute(points.flatMap(() => [-1, 1]), 1));
  geometry.setIndex(band(points.length));
  return geometry;
}
function zoneOf([near, end]) {
  // The two lines may not have as many points: they are cut by the sides of the terrain.
  const n = 48,
    along = (line, i) => {
      const k = (i / (n - 1)) * (line.length - 1),
        a = line[Math.floor(k)],
        b = line[Math.ceil(k)],
        u = k - Math.floor(k);
      return { x: a.x + (b.x - a.x) * u, y: (a.y ?? 0) * (1 - u) + (b.y ?? 0) * u, z: a.z + (b.z - a.z) * u };
    },
    geometry = new T.BufferGeometry(),
    points = Array.from({ length: n }, (_, i) => [...at(along(near, i)), ...at(along(end, i))]).flat();
  geometry.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geometry.setIndex(band(n));
  return geometry;
}

// `figure(text)`: a canvas with the text on its label, and its size in points: { canvas, w, h }.
export function createMarks(figure) {
  const scene = new T.Scene(),
    size = { value: new T.Vector2(1, 1) },
    veil = new T.MeshBasicMaterial({ color: "#fffce7", transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide, toneMapped: false }),
    strokes = [stroke("#0c254c", 0.6, 5, size), stroke("#fffce7", 1, 2.2, size)],
    labels = [0, 1].map(() => new T.Sprite(new T.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false })));
  let meshes = [],
    drawn = "",
    written = "",
    zone = null;
  const clear = () => {
    for (const mesh of meshes) {
      mesh.geometry.dispose();
      mesh.removeFromParent();
    }
    meshes = [];
  };
  const add = (geometry, material) => {
    const mesh = new T.Mesh(geometry, material);
    mesh.frustumCulled = false;
    // In the order they are added.
    mesh.renderOrder = meshes.length;
    scene.add(mesh);
    meshes.push(mesh);
  };
  labels.forEach((label, i) => {
    label.renderOrder = 10 + i;
    label.frustumCulled = false;
    scene.add(label);
  });
  return {
    // `next`: null for nothing, or { key, lines, shown, figures }. `lines`: the two lines, points { x, y, z } (`y`: height of the ground), for this
    // `key`. `shown`: from 0 to 1. `figures`: for each line { text, x, z, scale, alpha }, or null. `scale`: points per
    // metre there. `style`: what the look of the figures depends on.
    set(next, style) {
      zone = next;
      if (!zone) return;
      if (drawn !== zone.key) {
        drawn = zone.key;
        clear();
        add(zoneOf(zone.lines), veil);
        for (const line of zone.lines) for (const material of strokes) add(lineOf(line), material);
      }
      if (written !== style) {
        written = style;
        zone.figures.forEach(({ text }, i) => {
          const { canvas, w, h } = figure(text),
            map = new T.CanvasTexture(canvas);
          map.colorSpace = T.SRGBColorSpace;
          labels[i].material.map?.dispose();
          labels[i].material.map = map;
          labels[i].material.needsUpdate = true;
          labels[i].userData = { w, h };
        });
      }
      veil.opacity = 0.14 * zone.shown;
      for (const { uniforms } of strokes) uniforms.shown.value = zone.shown;
      zone.figures.forEach(({ x, y, z, scale, alpha }, i) => {
        const { w, h } = labels[i].userData;
        labels[i].visible = alpha > 0 && scale > 0;
        if (!labels[i].visible) return;
        labels[i].position.set(...at({ x, y, z }));
        labels[i].scale.set(w / scale, h / scale, 1);
        labels[i].material.opacity = alpha * zone.shown;
      });
    },
    draw(engine, cam, w, h) {
      if (!zone) return;
      size.value.set(w, h);
      engine.setViewport(0, 0, w, h);
      engine.render(scene, cam);
    },
    dispose() {
      clear();
      for (const { material } of labels) {
        material.map?.dispose();
        material.dispose();
      }
      for (const m of [veil, ...strokes]) m.dispose();
    },
  };
}
