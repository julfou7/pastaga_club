// The jewels and small things of « Mon joueur » : wrists, neck, ears, fingers and belt. Made here, without any file: each one
// is laid on the skin of whoever wears it, whatever their build, and follows it as the clothes do. Lengths in metres, the
// body at rest: x to their left, y up, z in front. Documented in docs/PERSO-3D.md.
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const gold = "#e2ab3c", silver = "#a9b1ba", dark = "#1d232c", navy = "#112542", ivory = "#fdf8ea", red = "#d2402f", leather = "#6b3d20", wood = "#d9a25c";
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  up = V(0, 1, 0),
  TAU = 2 * Math.PI;

// The faces of some pieces near a place, to know where their surface is.
function surfaceOf(pieces, near, reach) {
  const out = [],
    a = V(), b = V(), c = V();
  for (const mesh of pieces) {
    const { position } = mesh.geometry.attributes,
      { index } = mesh.geometry,
      n = index ? index.count : position.count;
    for (let i = 0; i < n; i += 3) {
      const ids = [0, 1, 2].map((k) => (index ? index.getX(i + k) : i + k));
      a.fromBufferAttribute(position, ids[0]);
      if (a.distanceToSquared(near) > reach * reach) continue;
      b.fromBufferAttribute(position, ids[1]);
      c.fromBufferAttribute(position, ids[2]);
      out.push({ mesh, ids, a: a.clone(), b: b.clone(), c: c.clone() });
    }
  }
  // Faces by slices of height: a ray only meets those of the slices it goes through. Every change of row lays the jewels again.
  const slice = 0.01,
    slices = new Map(),
    sliceOf = (y) => Math.floor(y / slice);
  for (const f of out) {
    // The ball round it, a little too big: a ray that passes beside it is not worth a closer look.
    f.middle = V().add(f.a).add(f.b).add(f.c).divideScalar(3);
    f.round = Math.max(...[f.a, f.b, f.c].map((p) => p.distanceToSquared(f.middle))) * 1.01 + 1e-10;
    for (let k = sliceOf(Math.min(f.a.y, f.b.y, f.c.y) - 1e-6), last = sliceOf(Math.max(f.a.y, f.b.y, f.c.y) + 1e-6); k <= last; k++) {
      if (!slices.has(k)) slices.set(k, []);
      slices.get(k).push(f);
    }
  }
  const ray = new T.Ray(), hit = V(), none = [];
  // How far the skin is from `from` towards `way`: the last face met, or the first one. Null when there is none.
  return (from, way, first = false) => {
    ray.set(from, way);
    let best = null;
    for (const f of way.y === 0 ? (slices.get(sliceOf(from.y)) ?? none) : out) {
      const x = f.middle.x - from.x, y = f.middle.y - from.y, z = f.middle.z - from.z,
        ahead = x * way.x + y * way.y + z * way.z;
      if (x * x + y * y + z * z - ahead * ahead > f.round) continue;
      if (!ray.intersectTriangle(f.a, f.b, f.c, false, hit)) continue;
      const far = hit.distanceTo(from);
      if (!best || (first ? far < best.far : far > best.far)) best = { far, face: f };
    }
    return best;
  };
}
// The bones that carry a point of the body, as those of the nearest corner of a face.
function heldBy({ mesh, ids }) {
  const { skinIndex, skinWeight } = mesh.geometry.attributes,
    i = ids[0];
  return [[0, 1, 2, 3].map((k) => skinIndex.getComponent(i, k)), [0, 1, 2, 3].map((k) => skinWeight.getComponent(i, k))];
}
// The same at any point of a face, between its three corners.
function heldAt({ mesh, ids, a, b, c }, point) {
  const { skinIndex, skinWeight } = mesh.geometry.attributes,
    part = T.Triangle.getBarycoord(point, a, b, c, V()) ?? V(1, 0, 0),
    sum = new Map();
  ids.forEach((i, corner) => {
    for (let k = 0; k < 4; k++) sum.set(skinIndex.getComponent(i, k), (sum.get(skinIndex.getComponent(i, k)) ?? 0) + Math.max(0, part.getComponent(corner)) * skinWeight.getComponent(i, k));
  });
  const four = [...sum].sort((x, y) => y[1] - x[1]).slice(0, 4),
    all = four.reduce((total, [, w]) => total + w, 0) || 1;
  while (four.length < 4) four.push([0, 0]);
  return [four.map(([bone]) => bone), four.map(([, w]) => w / all)];
}
const alone = (bone) => [[bone, 0, 0, 0], [1, 0, 0, 0]];

// What is being made: small solids in two materials, cloth or metal, each with its colour and its bones.
function bench() {
  const lists = { cloth: [], metal: [] };
  return {
    lists,
    add(geometry, colour, held, { metal = false, at = null } = {}) {
      const g = geometry.index ? geometry.toNonIndexed() : geometry;
      if (g !== geometry) geometry.dispose();
      if (at) g.applyMatrix4(at);
      g.deleteAttribute("uv");
      const n = g.attributes.position.count;
      if (!g.attributes.color) {
        const c = new T.Color(colour);
        g.setAttribute("color", new T.BufferAttribute(Float32Array.from({ length: 3 * n }, (_, i) => [c.r, c.g, c.b][i % 3]), 3));
      }
      const [bones, weights] = held;
      g.setAttribute("skinIndex", new T.BufferAttribute(Uint16Array.from({ length: 4 * n }, (_, i) => bones[i % 4]), 4));
      g.setAttribute("skinWeight", new T.BufferAttribute(Float32Array.from({ length: 4 * n }, (_, i) => weights[i % 4]), 4));
      lists[metal ? "metal" : "cloth"].push(g);
    },
  };
}
// A surface made of rings of points. `colour(i, j)`: of each ring and each of its points.
function skinOf(rings, colour, closed = false) {
  const n = rings[0].length,
    m = rings.length,
    position = [], colours = [], index = [], c = new T.Color();
  rings.forEach((ring, i) => ring.forEach((p, j) => {
    position.push(p.x, p.y, p.z);
    c.set(colour(i, j));
    colours.push(c.r, c.g, c.b);
  }));
  for (let i = 0; i < (closed ? m : m - 1); i++)
    for (let j = 0; j < n; j++) {
      const a = i * n + j, b = i * n + ((j + 1) % n), d = ((i + 1) % m) * n + j, e = ((i + 1) % m) * n + ((j + 1) % n);
      index.push(a, d, b, b, d, e);
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colours, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
// A cord along points. `bumps`: beads or links along it.
function cordOf(points, thick, colour, { closed = false, sides = 6, bumps = null } = {}) {
  const rings = points.map((p, i) => {
    const n = points.length,
      along = V().subVectors(points[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], points[closed ? (i + n - 1) % n : Math.max(0, i - 1)]).normalize(),
      side = V().crossVectors(along, Math.abs(along.y) > 0.9 ? V(0, 0, 1) : up).normalize(),
      over = V().crossVectors(side, along),
      r = thick * (bumps ? bumps(i) : 1);
    return Array.from({ length: sides }, (_, j) => p.clone().addScaledVector(side, r * Math.cos((TAU * j) / sides)).addScaledVector(over, r * Math.sin((TAU * j) / sides)));
  });
  return skinOf(rings, typeof colour === "function" ? colour : () => colour, closed);
}
const frame = (at, x, y, z, scale = V(1, 1, 1)) => new T.Matrix4().makeBasis(x, y, z).scale(scale).setPosition(at);

// Around an arm or a finger: `a` to `b`, at the part `t` of the way. The hoop lies on the skin all around.
function hoopOf(cast, a, b, t, out, count = 40, first = false) {
  const along = V().subVectors(b, a).normalize(),
    middle = V().lerpVectors(a, b, t),
    front = out.clone().addScaledVector(along, -out.dot(along)).normalize(),
    side = V().crossVectors(along, front),
    way = (k) => front.clone().multiplyScalar(Math.cos((TAU * k) / count)).addScaledVector(side, Math.sin((TAU * k) / count)),
    hits = Array.from({ length: count }, (_, k) => cast(middle, way(k), first)),
    met = hits.filter(Boolean),
    usual = met.length ? met.reduce((sum, h) => sum + h.far, 0) / met.length : null;
  if (!met.length) return null;
  let far = hits.map((h) => h?.far ?? usual);
  // Something worn goes straight over the hollows.
  for (let pass = 0; pass < 3; pass++) far = far.map((r, k) => Math.max(r, (far[(k + 1) % count] + far[(k + count - 1) % count]) / 2));
  return { along, middle, front, side, way, far, count, helds: hits.map((h, k) => heldAt((h ?? met[0]).face, middle.clone().addScaledVector(way(k), h?.far ?? 0))) };
}
// What goes round a wrist follows the skin under it, or it sinks when the hand bends to hold the boule.
function follow(work, hoop, first) {
  const p = V();
  for (const kind of ["cloth", "metal"])
    for (const { attributes: { position, skinIndex, skinWeight } } of work.lists[kind].slice(first[kind]))
      for (let i = 0; i < position.count; i++) {
        p.fromBufferAttribute(position, i).sub(hoop.middle);
        const k = (Math.atan2(p.dot(hoop.side), p.dot(hoop.front)) / TAU) * hoop.count,
          [bones, weights] = hoop.helds[(Math.round(k) + hoop.count) % hoop.count];
        skinIndex.setXYZW(i, ...bones);
        skinWeight.setXYZW(i, ...weights);
      }
}
// A strap on that hoop. `wide` along the arm, `thick`, `colour(k, part)`: around it, then across it, from 0 to 1.
function strapOf(hoop, wide, thick, colour, { soft = 0.35, gap = 0.0006, across = 8, shift = 0 } = {}) {
  const profile = [];
  for (let j = 0; j <= across; j++) {
    const u = j / across, edge = Math.min(u, 1 - u) * 2;
    profile.push([(u - 0.5) * wide, gap + thick * (1 - (1 - Math.min(1, edge / soft)) ** 2 * 0.75), u]);
  }
  profile.push([wide * 0.49, 0, 1], [-wide * 0.49, 0, 0]);
  return skinOf(hoop.far.map((r, k) => profile.map(([s, h]) => hoop.middle.clone().addScaledVector(hoop.way(k), r + h).addScaledVector(hoop.along, s + shift))), (k, j) => colour(k, profile[j][2]), true);
}
// The two hollows of a wrist make a watch lean: its case is laid flat on the back of it.
function dial(work, hoop, held, { case: metal, face, hands = ivory, wide = 0.0185, square = false, shiny = true }) {
  const lift = Math.max(...[-3, -2, -1, 0, 1, 2, 3].map((k) => hoop.far[(k + hoop.count) % hoop.count] * Math.cos((TAU * k) / hoop.count))),
    base = hoop.middle.clone().addScaledVector(hoop.front, lift),
    // As they read it, the arm across the chest: noon on the side of the little finger. x to the right, y out of it, z down.
    low = hoop.side.clone().multiplyScalar(-hoop.little),
    right = V().crossVectors(hoop.front, low),
    at = (h, x = 0, z = 0, scale) => frame(base.clone().addScaledVector(hoop.front, h).addScaledVector(right, x).addScaledVector(low, z), right, hoop.front, low, scale),
    disc = (r, h, n = 28) => new T.CylinderGeometry(r, r, h, n);
  if (square) {
    work.add(new T.CylinderGeometry(wide * 1.16, wide * 1.28, 0.009, 8).rotateY(Math.PI / 8), metal, held, { at: at(0.0035, 0, 0, V(1, 1, 1.02)) });
    work.add(new T.BoxGeometry(wide * 1.5, 0.0012, wide * 1.35), silver, held, { at: at(0.0083), metal: true });
    work.add(new T.BoxGeometry(wide * 1.3, 0.0012, wide * 0.85), face, held, { at: at(0.009) });
    // 13:12, for ever.
    const lit = { 1: "bc", 2: "abged", 3: "abgcd" },
      bars = { a: [0, -1, 0], b: [0.5, -0.5, 1], c: [0.5, 0.5, 1], d: [0, 1, 0], e: [-0.5, 0.5, 1], g: [0, 0, 0] };
    [...("1312")].forEach((digit, i) => {
      for (const s of lit[digit]) {
        const [x, z, tall] = bars[s], u = 0.0034;
        work.add(new T.BoxGeometry(tall ? 0.0009 : u, 0.0006, tall ? u : 0.0009), dark, held, { at: at(0.0098, [-0.0078, -0.003, 0.003, 0.0078][i] + x * u, z * u) });
      }
    });
    for (const z of [-0.0016, 0.0016]) work.add(new T.BoxGeometry(0.0009, 0.0006, 0.0009), dark, held, { at: at(0.0098, 0, z) });
    return;
  }
  work.add(disc(wide, 0.0065), metal, held, { metal: shiny, at: at(0.0028) });
  work.add(new T.TorusGeometry(wide * 0.9, 0.0016, 8, 28).rotateX(Math.PI / 2), metal, held, { metal: shiny, at: at(0.0062) });
  work.add(disc(wide * 0.86, 0.0012), face, held, { at: at(0.0062) });
  for (let h = 0; h < 12; h++) {
    const turn = (TAU * h) / 12;
    work.add(new T.BoxGeometry(h % 3 ? 0.0016 : 0.003, 0.0005, 0.0009).rotateY(-turn), hands, held, { at: at(0.0071, Math.cos(turn) * wide * 0.7, Math.sin(turn) * wide * 0.7) });
  }
  // Ten past ten, as in the shops.
  for (const [turn, long, thick] of [[2.62, 0.48, 0.0015], [0.52, 0.7, 0.0011]])
    work.add(new T.BoxGeometry(wide * long, 0.0005, thick).translate((wide * long) / 2, 0, 0).rotateY(turn), hands, held, { at: at(0.0074) });
  work.add(disc(0.0022, 0.004, 10).rotateZ(Math.PI / 2), metal, held, { metal: shiny, at: at(0.0032, wide + 0.0015) });
}
const watches = {
  montre: { metal: silver, face: navy, bracelet: silver, links: true },
  or: { metal: gold, face: "#f6ecd2", hands: "#5b4014", bracelet: gold, links: true },
  cuir: { metal: gold, face: "#f6ecd2", hands: "#3a2a1a", bracelet: leather },
  digitale: { metal: dark, face: "#b9c4a4", bracelet: dark, square: true },
};
function wristOf(work, kind, hoop, held, beside) {
  const watch = watches[kind],
    first = { cloth: work.lists.cloth.length, metal: work.lists.metal.length };
  if (watch) {
    const { count } = hoop;
    if (watch.links) work.add(strapOf(hoop, 0.0165, 0.0028, (k, u) => (k % 2 ? new T.Color(watch.bracelet).multiplyScalar(0.62) : u > 0.3 && u < 0.7 ? new T.Color(watch.bracelet).multiplyScalar(1.12) : watch.bracelet), { soft: 0.2 }), null, held, { metal: true });
    else work.add(strapOf(hoop, 0.0185, 0.0026, (k, u) => (!watch.square && (Math.abs(u - 0.125) < 0.01 || Math.abs(u - 0.875) < 0.01) ? "#c79a62" : Math.abs(k - count / 2) < 1.5 && !watch.square ? gold : watch.bracelet), { soft: 0.25 }), null, held);
    follow(work, hoop, first);
    // The case does not bend: all of it holds to the back of the wrist.
    dial(work, hoop, hoop.helds[0], { ...watch, case: watch.metal, wide: watch.square ? 0.0165 : 0.0185 });
    return;
  }
  if (kind === "eponge") {
    work.add(strapOf(hoop, 0.062, 0.006, (k, u) => (Math.abs(u - 0.3) < 0.07 ? red : Math.abs(u - 0.7) < 0.07 ? navy : ivory), { soft: 0.3, across: 20 }), null, held);
  } else if (kind === "bracelet") {
    // Woven: slanted stripes of four threads, and two ends that hang.
    const threads = [red, "#f2b632", "#2f9e77", ivory];
    work.add(strapOf(hoop, 0.0115, 0.0018, (k, u) => threads[Math.floor((((k * 12) / hoop.count + Math.abs(u - 0.5) * 2) * 2) % 4 + 4) % 4], { soft: 0.3 }), null, held);
    tails(work, hoop, held, [red, "#2f9e77"], 0.028);
  } else if (kind === "festival") {
    // Three of them, kept since the summer.
    [["#e0318c", -0.0125], ["#12a5b8", 0], ["#f2b632", 0.0125]].forEach(([colour, shift], i) =>
      work.add(strapOf(beside(shift) ?? hoop, 0.0112, 0.0012, (k, u) => (Math.abs(u - 0.5) < 0.2 && (k + i) % 5 < 2 ? ivory : colour), { soft: 0.15, gap: 0.0006 + 0.0004 * i }), null, held));
    work.add(new T.CylinderGeometry(0.0042, 0.0042, 0.008, 12), dark, held, { at: frame(hoop.middle.clone().addScaledVector(hoop.way(6), hoop.far[6] + 0.004), hoop.along.clone().negate(), hoop.way(6 + hoop.count / 4), hoop.way(6)) });
    tails(work, hoop, held, ["#12a5b8", "#f2b632"], 0.022, 6);
  } else if (kind === "gourmette") {
    const links = 26;
    for (let i = 3; i < links - 2; i++) {
      const k = (i * hoop.count) / links,
        r = hoop.far[Math.round(k) % hoop.count] + 0.0024,
        out = hoop.way(k),
        round = hoop.way(k + hoop.count / 4),
        lean = V().copy(hoop.along).multiplyScalar(Math.cos(0.6)).addScaledVector(out, Math.sin(0.6)),
        rise = V().crossVectors(round, lean);
      work.add(new T.TorusGeometry(0.0043, 0.0013, 6, 12), silver, held, { metal: true, at: frame(hoop.middle.clone().addScaledVector(out, r), round, lean, rise, V(1.25, 0.95, 1)) });
    }
    // The plate, with a name nobody can read any more.
    const plate = [];
    for (let j = -5; j <= 5; j++) {
      const k = (j / 5) * ((2.6 * hoop.count) / links), r = Math.max(...[-2, -1, 0, 1, 2].map((d) => hoop.far[(Math.round(k) + d + hoop.count) % hoop.count])),
        w = 0.0062 * (Math.abs(j) === 5 ? 0.7 : 1), q = hoop.middle.clone().addScaledVector(hoop.way(k), r);
      plate.push([[-w, 0.0012], [-w, 0.0034], [w, 0.0034], [w, 0.0012]].map(([s, h]) => q.clone().addScaledVector(hoop.way(k), h).addScaledVector(hoop.along, s)));
    }
    work.add(skinOf(plate, () => silver), null, held, { metal: true });
  }
  follow(work, hoop, first);
}
// Loose ends of a bracelet, on the side of the little finger.
function tails(work, hoop, held, colours, long, k = (hoop.count / 4) * (hoop.little > 0 ? 1 : 3)) {
  colours.forEach((colour, i) => {
    const from = hoop.middle.clone().addScaledVector(hoop.way(k), hoop.far[k] + 0.002),
      points = Array.from({ length: 6 }, (_, j) => from.clone().addScaledVector(hoop.along, (j / 5) * long * (1 - 0.2 * i)).addScaledVector(hoop.way(k + hoop.count / 4), (i ? 1 : -1) * 0.004 * (j / 5)).addScaledVector(hoop.way(k), 0.003 * Math.sin((j / 5) * 2.2)));
    work.add(cordOf(points, 0.0012, colour, { sides: 5 }), null, held);
  });
}

// What lies on the clothes: the skin first met, or the cloth just over it. Never an arm, nor the head.
function outsideOf(body, near, reach, over = 0.07) {
  const onSkin = surfaceOf([body.skin], near, reach),
    onCloth = [...body.tops, ...body.bottoms].map((mesh) => surfaceOf([mesh], near, reach));
  return (from, way) => {
    // Under some clothes there is no skin: the cloth itself, then.
    const bare = onSkin(from, way, true) ?? onCloth.map((cast) => cast(from, way, true)).filter(Boolean).sort((a, b) => a.far - b.far)[0];
    if (!bare) return null;
    let { far, face } = bare;
    for (const cast of onCloth) {
      const met = cast(from, way);
      if (met && met.far > far && met.far < bare.far + over) ({ far, face } = met);
    }
    // It moves with what it lies on.
    return { far, held: heldAt(face, from.clone().addScaledVector(way, far)) };
  };
}
// A sheet of cloth, both sides, whose points are each held by the skin under them. `rows` of { p, out, held }.
function sheetOf(work, rows, thick, colour) {
  const n = rows[0].length,
    rings = rows.map((row) => [...row.map(({ p, out }) => p.clone().addScaledVector(out, thick)), ...row.map(({ p }) => p.clone()).reverse()]),
    g = skinOf(rings, (i, j) => colour(i, j < n ? j : 2 * n - 1 - j));
  const { position } = g.attributes,
    holds = Array.from({ length: position.count }, (_, k) => { const j = k % (2 * n); return rows[Math.floor(k / (2 * n))][j < n ? j : 2 * n - 1 - j].held; });
  g.setAttribute("held", new T.Float32BufferAttribute(holds.flatMap(([bones, weights]) => [...bones, ...weights]), 8));
  work.add(g, null, alone(0));
  const { held, skinIndex, skinWeight } = work.lists.cloth.at(-1).attributes;
  for (let i = 0; i < held.count; i++) {
    skinIndex.setXYZW(i, ...held.array.slice(8 * i, 8 * i + 4));
    skinWeight.setXYZW(i, ...held.array.slice(8 * i + 4, 8 * i + 8));
  }
  work.lists.cloth.at(-1).deleteAttribute("held");
}
const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// A towel round the neck: from the nape, over both shoulders, down the chest.
function towelOf(work, body, at) {
  const base = at("neck_01"),
    heart = base.y - 0.09,
    cast = outsideOf(body, V(0, base.y - 0.12, base.z), 0.6, 0.2),
    // The top creases over a big belly when he turns: there the towel is shorter, and lies looser.
    [chest, waist] = [0.25, 0.4].map((down) => cast(V(0.1, base.y - down, base.z), V(0, 0, 1))?.far ?? 0),
    belly = Math.min(1, Math.max(0, waist - chest + 0.03) / 0.035),
    across = 14, long = 0.3 - 0.075 * belly,
    edges = [0.85, 0.872, 0.9, 0.922],
    // Two rows close together at the edges of its stripes, or their colours run.
    steps = [...Array.from({ length: 35 }, (_, i) => i / 34), ...edges.flatMap((e) => [e - 0.0008, e + 0.0008])].sort((a, b) => a - b);
  for (const s of [1, -1]) {
    const rows = [];
    for (const t of steps) {
      const
        // From the back, over the shoulder, to the front: then straight down.
        turn = Math.PI * (0.2 + 0.8 * ease(0.07, 0.52, t)),
        drop = Math.max(0, (t - 0.42) / 0.58) * long,
        lane = 0.082 * Math.sin((Math.min(1, t / 0.26) * Math.PI) / 2) + 0.006 * ease(0.5, 1, t),
        flat = ease(0.06, 0.3, t),
        wide = 0.05 + 0.045 * ease(0.2, 0.6, t);
      rows.push(Array.from({ length: across + 1 }, (_, j) => {
        const u = j / across - 0.5,
          a = turn + (1 - flat) * u * -0.5,
          from = V(s * (lane + flat * u * wide), heart - drop, base.z),
          way = V(0, Math.sin(a), -Math.cos(a)).normalize(),
          met = cast(from, way),
          // A wide jaw comes over the shoulders: it holds nothing.
          hit = met && from.y + way.y * met.far < base.y + 0.07 ? met : null;
        return { from, way, far: hit?.far ?? null, held: hit?.held ?? null, fold: 0.0028 * Math.sin(u * 17 + 1.3 * Math.sin(t * 5 + s)) * (0.4 + flat * 0.6) };
      }));
    }
    settleSheet(rows, ({ way }) => way.z > 0.98, 0.0075);
    rows.forEach((row, i) => row.forEach(({ p, way }) => p.addScaledVector(way, (0.012 + 0.022 * belly) * ease(0.3, 0.8, steps[i]) + 0.005 * (1 - ease(0.2, 0.5, steps[i])))));
    sheetOf(work, rows, 0.0055, (i, j) => (steps[i] > edges[1] && steps[i] < edges[2] ? "#2f7d5b" : steps[i] > edges[0] && steps[i] < edges[3] ? "#c9962e" : (i + j) % 2 ? "#f1ead8" : ivory));
  }
}
// Cloth is held by what sticks out, and goes straight over the hollows. `hangs`: where it falls instead of going back in.
function settleSheet(rows, hangs, lift = 0.0035) {
  const m = rows.length, n = rows[0].length;
  const known = rows.flat().find(({ held }) => held);
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) {
    const one = rows[i][j], beside = rows[i][j - 1] ?? rows[i - 1]?.[j] ?? known;
    one.far ??= beside.far ?? 0.1;
    one.held ??= beside.held ?? known.held;
    if (i && hangs(one)) one.far = Math.max(one.far, hangs(rows[i - 1][j]) ? rows[i - 1][j].far - 0.0015 : 0);
  }
  for (let pass = 0; pass < 6; pass++) {
    const was = rows.map((row) => row.map(({ far }) => far)), f = (i, j) => was[Math.min(m - 1, Math.max(0, i))][Math.min(n - 1, Math.max(0, j))];
    rows.forEach((row, i) => row.forEach((one, j) => (one.far = Math.max(was[i][j], (f(i - 1, j) + f(i + 1, j)) / 2, (f(i, j - 1) + f(i, j + 1)) / 2))));
  }
  for (const row of rows) for (const one of row) {
    one.out = one.way;
    one.p = one.from.clone().addScaledVector(one.way, one.far + lift + Math.max(-lift * 0.6, one.fold ?? 0));
  }
}
// A scarf rolled round the neck, knotted in front.
function scarfOf(work, body, at) {
  const base = at("neck_01"),
    cast = outsideOf(body, V(0, base.y, base.z), 0.26, 0.05),
    count = 64, sides = 12, spots = [],
    red = "#a8202c", pale = "#f3e6cf";
  for (let i = 0; i < count; i++) {
    const turn = (TAU * i) / count,
      front = (1 + Math.cos(turn)) / 2,
      from = V(0, base.y + 0.028 - 0.066 * front ** 1.6, base.z),
      way = V(Math.sin(turn), 0, Math.cos(turn)),
      hit = cast(from, way);
    if (!hit) return;
    spots.push({ from, way, ...hit });
  }
  for (let pass = 0; pass < 6; pass++) {
    const was = spots.map(({ far }) => far);
    spots.forEach((one, i) => (one.far = Math.max(was[i], (was[(i + 1) % count] + was[(i + count - 1) % count]) / 2)));
  }
  const rows = [...spots, spots[0]].map(({ from, way, far, held }, i) =>
    Array.from({ length: sides + 1 }, (_, j) => {
      const a = (TAU * j) / sides + i * 0.16,
        r = 0.0125 * (1 + 0.14 * Math.sin(3 * a + i * 0.35)),
        out = V().addScaledVector(way, Math.cos(a)).addScaledVector(up, Math.sin(a) * 1.25);
      return { p: from.clone().addScaledVector(way, far + 0.008).addScaledVector(out, r), out: out.normalize(), held };
    }));
  sheetOf(work, rows, 0.0004, (i, j) => (i % 4 === 0 && j % 4 === 1 ? pale : red));
  const front = spots[0], knot = front.from.clone().addScaledVector(front.way, front.far + 0.016);
  work.add(new T.SphereGeometry(1, 18, 14), "#8f1a25", front.held, { at: frame(knot, V(1, 0, 0), up, V(0, 0, 1), V(0.0165, 0.0145, 0.0125)) });
  for (const s of [1, -1]) {
    const tail = Array.from({ length: 15 }, (_, i) => {
      const t = i / 14, wide = 0.012 + 0.034 * ease(0, 0.75, t);
      return Array.from({ length: 9 }, (_, j) => {
        const u = j / 8 - 0.5,
          from = V(s * (0.006 + 0.036 * t) + u * wide, knot.y - 0.004 - t * (0.098 - 0.034 * Math.abs(u + s * 0.25) * 2 * t), base.z),
          hit = cast(from, V(0, 0, 1));
        return { from, way: V(0, 0, 1), far: hit?.far ?? null, held: hit?.held ?? null, fold: 0.0022 * Math.cos(u * 14) + 0.009 * (1 - t) ** 2 };
      });
    });
    settleSheet(tail, () => true, 0.004);
    sheetOf(work, tail, 0.0016, (i, j) => (i === 13 ? pale : i % 4 === 2 && j % 4 === 2 ? pale : red));
  }
}
// A bum bag over the top: its strap all round, its pouch in front, a little to the left.
function pouchOf(work, body, at) {
  const waist = at("pelvis"),
    y0 = waist.y + 0.055,
    cast = outsideOf(body, V(0, y0, waist.z), 0.44, 0.2),
    count = 80, high = 6,
    ring = (k, v, wide, more = {}) => {
      const turn = (TAU * k) / count, from = V(0, y0 + v * wide + 0.012 * Math.cos(turn) * -1, waist.z), way = V(Math.sin(turn), 0, Math.cos(turn)), hit = cast(from, way);
      return { from, way, far: hit?.far ?? null, held: hit?.held ?? null, ...more };
    };
  const strap = Array.from({ length: count + 1 }, (_, k) => Array.from({ length: high + 1 }, (_, j) => ring(k, j / high - 0.5, 0.032)));
  settleSheet(strap, () => false, 0.0065);
  sheetOf(work, strap, 0.003, (i, j) => (j === 1 || j === high - 1 ? "#3a3f4a" : dark));
  const nx = 26, ny = 16, from = 1, to = 15,
    bag = Array.from({ length: nx + 1 }, (_, i) => Array.from({ length: ny + 1 }, (_, j) => {
      const u = i / nx, v = j / ny - 0.5, side = Math.max(0, 1 - Math.abs(2 * u - 1) ** 4),
        tall = 0.066 + 0.05 * side ** 0.6;
      return { ...ring(from + (to - from) * u, v - 0.1, tall), puff: 0.05 * side ** 0.5 * Math.max(0, 1 - Math.abs(2 * v) ** 3.5) ** 0.5 };
    }));
  settleSheet(bag, () => false, 0.009);
  for (const row of bag) {
    const most = row.reduce((sum, { far }) => sum + far, 0) / row.length;
    for (const one of row) one.p.addScaledVector(one.way, Math.max(0, most - one.far) * 0.6 + one.puff);
  }
  sheetOf(work, bag, 0.001, (i, j) => (j === 11 && i > 2 && i < nx - 2 ? "#f2b632" : j === 5 && i > 4 && i < nx - 4 ? "#54407d" : i < 2 || i > nx - 2 ? "#54407d" : j > 11 ? "#b9a6dd" : "#8a6fc0"));
  const pull = bag[nx - 4][11];
  work.add(new T.BoxGeometry(0.005, 0.018, 0.003), "#f2b632", pull.held, { at: frame(pull.p.clone().addScaledVector(pull.way, 0.003).add(V(0, -0.008, 0)), V().crossVectors(up, pull.way).normalize(), up, pull.way) });
}

// Round the neck, at the height where its base widens. Under an open collar, over a round one.
function neckOf(work, kind, body, at) {
  const { skin, tops } = body,
    base = at("neck_01"),
    axis = V(0, base.y, base.z),
    onSkin = surfaceOf([skin], V(0, base.y, base.z), 0.26),
    onAll = surfaceOf([skin, ...tops], V(0, base.y, base.z), 0.26),
    count = 72,
    low = { chaine: 0.062, medaille: 0.066, cochonnet: 0.066, cigale: 0.066, sifflet: 0.135 }[kind],
    down = V(0, base.y - low, base.z),
    open = !!onSkin(down, V(0, 0, 1)) && (onAll(down, V(0, 0, 1))?.far ?? 0) - onSkin(down, V(0, 0, 1)).far < 0.004,
    // The cords and the whistle go over everything.
    over = kind === "sifflet" || !open,
    points = [], helds = [];
  for (let i = 0; i < count; i++) {
    const turn = (TAU * i) / count,
      front = (1 + Math.cos(turn)) / 2,
      y = base.y + 0.022 - (low + 0.022) * front ** 2.2 ,
      from = V(0, y, axis.z),
      way = V(Math.sin(turn) * 0.9, 0, Math.cos(turn)).normalize(),
      bare = onSkin(from, way),
      dressed = over ? onAll(from, way) : bare,
      hit = dressed ?? onAll(from, way);
    if (!hit) return;
    points.push(from.addScaledVector(way, hit.far + (dressed ? 0.0016 : -0.004)));
    helds.push(heldBy(hit.face));
  }
  // A chain is straight between what holds it.
  for (let pass = 0; pass < 4; pass++) {
    const before = points.map((p) => p.clone());
    points.forEach((p, i) => {
      const middle = before[(i + 1) % count].clone().add(before[(i + count - 1) % count]).multiplyScalar(0.5);
      if (Math.hypot(middle.x, middle.z - axis.z) > Math.hypot(p.x, p.z - axis.z)) p.copy(middle);
      else p.y = middle.y;
    });
  }
  const cord = kind === "sifflet",
    fine = [];
  for (let i = 0; i < count; i++) for (let j = 0; j < 4; j++) fine.push(points[i].clone().lerp(points[(i + 1) % count], j / 4));
  const g = cordOf(fine, cord ? 0.0022 : 0.0015, cord ? (i) => (i % 8 < 4 ? navy : "#2c5fa8") : (i) => (i % 4 < 2 ? gold : "#a87420"), { closed: true, sides: 5, bumps: cord ? null : (i) => (i % 4 < 2 ? 1.25 : 0.8) });
  work.add(g, null, alone(0), { metal: !cord });
  // Each part of it follows the skin under it.
  const made = work.lists[cord ? "cloth" : "metal"].at(-1),
    { position, skinIndex, skinWeight } = made.attributes, p = V();
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i);
    let best = 0;
    for (let k = 1; k < count; k++) if (points[k].distanceToSquared(p) < points[best].distanceToSquared(p)) best = k;
    const [bones, weights] = helds[best];
    skinIndex.setXYZW(i, ...bones);
    skinWeight.setXYZW(i, ...weights);
  }
  const held = helds[0], hang = points[0], x = V(1, 0, 0),
    // It lies on the slope of the chest.
    under = V(0, hang.y - 0.028, axis.z),
    met = (over ? onAll : onSkin)(under, V(0, 0, 1)) ?? onAll(under, V(0, 0, 1)),
    rise = met ? hang.clone().sub(under.addScaledVector(V(0, 0, 1), met.far + 0.0016)).setX(0).normalize() : up,
    z = V().crossVectors(x, rise),
    size = kind === "sifflet" ? 1 : 1.2,
    put = (dx, dy, dz, scale = V(1, 1, 1)) => frame(hang.clone().addScaledVector(x, dx * size).addScaledVector(rise, dy * size).addScaledVector(z, dz * size), x, rise, z, scale.multiplyScalar(size)),
    ball = () => new T.SphereGeometry(1, 16, 12);
  if (kind !== "chaine" && kind !== "sifflet") work.add(new T.TorusGeometry(0.0032, 0.0008, 6, 14).rotateY(Math.PI / 2), gold, held, { metal: true, at: put(0, -0.003, 0.0015) });
  if (kind === "cochonnet") {
    work.add(ball(), wood, held, { at: put(0, -0.0145, 0.005, V(0.0085, 0.0085, 0.0085)) });
    work.add(new T.CylinderGeometry(0.0034, 0.0046, 0.0035, 12), gold, held, { metal: true, at: put(0, -0.0065, 0.005) });
    work.add(new T.TorusGeometry(0.0085, 0.0006, 6, 24).rotateX(Math.PI / 2), "#7a4a20", held, { at: put(0, -0.0145, 0.005) });
  } else if (kind === "cigale") {
    work.add(ball(), gold, held, { metal: true, at: put(0, -0.0165, 0.004, V(0.0042, 0.0105, 0.0036)) });
    work.add(ball(), gold, held, { metal: true, at: put(0, -0.0075, 0.0042, V(0.0056, 0.0034, 0.0036)) });
    for (const s of [-1, 1]) {
      work.add(ball(), "#8c5a14", held, { metal: true, at: put(s * 0.0054, -0.0068, 0.0052, V(0.0017, 0.0017, 0.0017)) });
      work.add(ball().applyMatrix4(new T.Matrix4().makeScale(0.0044, 0.0145, 0.0012)).rotateZ(s * 0.3), "#f0c660", held, { metal: true, at: put(s * 0.0062, -0.021, 0.0052) });
    }
  } else if (kind === "medaille") {
    work.add(new T.CylinderGeometry(0.0125, 0.0125, 0.002, 30).rotateX(Math.PI / 2), gold, held, { metal: true, at: put(0, -0.0185, 0.0035) });
    work.add(new T.TorusGeometry(0.0118, 0.0012, 6, 30), "#e8bd62", held, { metal: true, at: put(0, -0.0185, 0.0045) });
    // The two round reasons for which one kisses Fanny.
    for (const s of [-1, 1]) work.add(ball(), "#e8bd62", held, { metal: true, at: put(s * 0.0032, -0.0188, 0.0045, V(0.0038, 0.0046, 0.002)) });
  } else if (kind === "sifflet") {
    work.add(new T.TorusGeometry(0.005, 0.0011, 6, 14).rotateY(Math.PI / 2), silver, held, { metal: true, at: put(0, -0.004, 0.003) });
    work.add(new T.CylinderGeometry(0.0105, 0.0105, 0.015, 22).rotateZ(Math.PI / 2), "#ef7a1a", held, { at: put(0, -0.0195, 0.0115) });
    work.add(new T.BoxGeometry(0.0135, 0.0085, 0.024), "#ef7a1a", held, { at: put(0, -0.0135, 0.0225) });
    work.add(new T.BoxGeometry(0.0095, 0.002, 0.006), dark, held, { at: put(0, -0.0088, 0.017) });
  }
}

// The lobe of an ear: the lowest of what sticks out of the head.
function lobeOf(skin, side, eyes) {
  const { position } = skin.geometry.attributes,
    p = V(), ear = [];
  let wide = 0;
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i);
    if (p.x * side <= 0.04 || Math.abs(p.y - eyes.y) > 0.07 || p.z > eyes.z - 0.03) continue;
    wide = Math.max(wide, p.x * side);
    ear.push([p.clone(), i]);
  }
  const out = ear.filter(([q]) => q.x * side > wide - 0.017).sort((a, b) => a[0].y - b[0].y);
  if (!out.length) return null;
  // The rim sticks out most at the back. The lobe is a little in front: go down the ear from there until it ends.
  const tip = out[0][0],
    cast = surfaceOf([skin], tip, 0.07),
    far = (y, z) => cast(V(side * 0.16, y, z), V(-side, 0, 0), true)?.far ?? 1;
  let best = null;
  for (let z = tip.z + 0.002; z < tip.z + 0.02; z += 0.002) {
    let y = tip.y + 0.004, now = far(y, z);
    for (let next; y > tip.y - 0.045 && (next = far(y - 0.001, z)) - now < 0.0045; y -= 0.001) now = next;
    if (y > tip.y - 0.044 && (!best || y < best.y)) best = { y, z };
  }
  const at = V(tip.x, (best?.y ?? tip.y) + 0.0045, best?.z ?? tip.z);
  return { at: at.setX(side * (0.16 - Math.min(far(at.y, at.z), 0.12))), ids: [out[0][1]] };
}
function earOf(work, kind, body, side, eyes) {
  const lobe = lobeOf(body.skin, side, eyes);
  if (!lobe) return;
  const held = heldBy({ mesh: body.skin, ids: lobe.ids });
  if (kind === "puce") {
    work.add(new T.CylinderGeometry(0.0032, 0.0036, 0.0016, 14).rotateZ(Math.PI / 2), gold, held, { metal: true, at: new T.Matrix4().setPosition(lobe.at) });
    work.add(new T.IcosahedronGeometry(0.0027, 1), "#eaf6ff", held, { metal: true, at: new T.Matrix4().setPosition(lobe.at.clone().add(V(side * 0.0014))) });
  } else work.add(new T.TorusGeometry(0.0085, 0.0012, 8, 28).rotateY(Math.PI / 2), gold, held, { metal: true, at: new T.Matrix4().setPosition(lobe.at.clone().add(V(-side * 0.001, -0.0072))) });
}
function ringOf(work, kind, body, at, index, palm) {
  // On the hand that hangs: the other one hides its fingers under the boule.
  const side = "l",
    finger = kind === "alliance" ? "ring" : "pinky",
    a = at(`${finger}_01_${side}`), b = at(`${finger}_02_${side}`),
    hoop = hoopOf(surfaceOf([body.skin], a.clone().lerp(b, 0.5), 0.03), a, b, 0.42, palm(side), 24, true);
  if (!hoop) return;
  // Between two fingers, the skin of the other one is not his.
  const usual = [...hoop.far].sort((p, q) => p - q)[hoop.count >> 1];
  hoop.far = hoop.far.map((r) => Math.min(r, usual * 1.18));
  const held = alone(index(`${finger}_01_${side}`));
  work.add(strapOf(hoop, kind === "alliance" ? 0.0042 : 0.005, 0.0014, () => gold, { soft: 0.6, gap: 0.0003, across: 4 }), null, held, { metal: true });
  if (kind === "alliance") return;
  const put = (h, scale) => frame(hoop.middle.clone().addScaledVector(hoop.front, hoop.far[0] + h), hoop.along, hoop.front, V().crossVectors(hoop.along, hoop.front), scale);
  work.add(new T.CylinderGeometry(0.0058, 0.0048, 0.0034, 20), gold, held, { metal: true, at: put(0.0014, V(1.12, 1, 0.95)) });
  work.add(new T.CylinderGeometry(0.0033, 0.0033, 0.0006, 20), "#27324a", held, { at: put(0.0034, V(1.12, 1, 0.95)) });
}
// The cord of the glasses: from one temple to the other, behind the neck.
function glassesCord(work, body, at, eyes, index) {
  const ears = [1, -1].map((side) => lobeOf(body.skin, side, eyes)),
    onAll = surfaceOf([body.skin, ...body.tops], at("neck_01"), 0.26),
    head = alone(index("head"));
  if (!ears[0] || !ears[1]) return;
  const nape = at("neck_01"),
    points = [], count = 36;
  for (let i = 0; i <= count; i++) {
    const u = i / count,
      turn = Math.PI * (0.5 + u),
      from = ears[0].at.clone().setY(ears[0].at.y + 0.036),
      sag = Math.sin(Math.PI * u) ** 0.8,
      y = from.y - sag * (from.y - nape.y - 0.012),
      way = V(Math.sin(turn), 0, Math.cos(turn)),
      hit = onAll(V(0, y, nape.z + 0.01), way),
      wide = from.x + 0.001, deep = 0.075,
      free = Math.hypot(way.x * wide, way.z * deep);
    points.push(V(0, y, nape.z + 0.01).addScaledVector(way, Math.max(free, (hit?.far ?? 0) + 0.003)));
    if (i === 0 || i === count) points[i].set((i ? -1 : 1) * wide, y, ears[0].at.z + 0.002);
  }
  work.add(cordOf(points, 0.0014, (i) => (i % 2 ? "#2c5fa8" : ivory), { sides: 5 }), null, head);
}

// On the left hip, a little to the back, what hangs from the belt lies on the shorts and comes out from under the top.
function beltOf(work, kind, body, at) {
  const angle = 0.62, waist = at("pelvis"),
    out = V(Math.cos(angle), 0, -Math.sin(angle)), side = V(Math.sin(angle), 0, Math.cos(angle)),
    near = V(0.12, waist.y - 0.06, waist.z), reach = 0.34,
    onBottom = surfaceOf(body.bottoms.length ? body.bottoms : [body.skin], near, reach), onTop = surfaceOf(body.tops, near, reach),
    from = (y, s = 0) => V(0, y, waist.z).addScaledVector(side, s);
  // The hem of the top there.
  let hem = waist.y + 0.02;
  for (let y = waist.y + 0.1; y > waist.y - 0.2; y -= 0.005) {
    if (!onTop(from(y), out)) break;
    hem = y;
  }
  // It moves a little with him: what has to be seen starts lower.
  const shown = hem - 0.03,
    far = (y, s = 0) => onBottom(from(y, s), out)?.far ?? 0,
    first = onBottom(from(hem - 0.015), out);
  if (!first) return;
  const held = heldBy(first.face),
    // Down one line from the hem, a centimetre at a time: the farthest met so far. Each line is only gone down once.
    lines = new Map(),
    down = (y, s) => {
      if (!lines.has(s)) lines.set(s, { h: hem, most: [0] });
      const line = lines.get(s);
      let k = 0;
      for (let h = hem; h >= y - 1e-6; h -= 0.01) k++;
      for (; line.most.length <= k; line.h -= 0.01) line.most.push(Math.max(line.most.at(-1), far(line.h, s)));
      return line.most[k];
    },
    // Never closer than what is above: things hang straight.
    rest = (y, s = 0, wide = 0.02) => Math.max(down(y, s - wide / 2), down(y, s + wide / 2), down(y, s)),
    spot = (y, s, h, wide) => from(y, s).addScaledVector(out, rest(y, s, wide) + h),
    put = (p, scale) => frame(p, side.clone().negate(), up, V().crossVectors(side.clone().negate(), up), scale),
    // A solid whose z goes out of the hip.
    solid = (g, colour, y, s, h, wide, more) => work.add(g, colour, held, { ...more, at: put(spot(y, s, h, wide), more?.scale) });
  // A loop of webbing comes out from under the top.
  const strap = (long, wide, colour, s = 0) => {
    const rows = [];
    for (let j = 0; j <= 6; j++) {
      const y = hem + 0.012 - (j / 6) * (long + 0.042), p = (d, h) => from(y, s + d).addScaledVector(out, rest(y, s, wide) + h);
      rows.push([p(-wide / 2, 0.001), p(wide / 2, 0.001), p(wide / 2, 0.0034), p(-wide / 2, 0.0034)]);
    }
    work.add(skinOf(rows, () => colour), null, held);
  };
  const snap = (y, s, h) => {
    // A carabiner: a long ring with its gate.
    const ring = Array.from({ length: 28 }, (_, i) => {
        const t = (TAU * i) / 28;
        return spot(y, s, h, 0.03).addScaledVector(side, 0.0115 * Math.cos(t) * (1 + 0.18 * Math.sin(t))).addScaledVector(up, 0.024 * Math.sin(t));
      });
    work.add(cordOf(ring, 0.0024, (i) => (i > 2 && i < 8 ? red : silver), { closed: true, sides: 7 }), null, held, { metal: true });
  };
  if (kind === "chiffon") {
    // Folded over the belt: two panels, their folds go down.
    [[0.21, 0.0075, 0.012], [0.165, 0.0135, -0.014]].forEach(([long, lift, s0], layer) => {
      const wide = 0.105, rows = [], nx = 22, ny = 22;
      for (let j = 0; j <= ny; j++) {
        const v = j / ny, y = hem - 0.01 - v * long, row = [];
        for (let i = 0; i <= nx; i++) {
          const u = i / nx - 0.5, spread = 0.5 + 0.5 * Math.min(1, v * 2.2), s = s0 + u * wide * spread,
            fold = 0.006 * Math.cos(u * 21 + layer * 2 + 0.6 * Math.sin(v * 3)) * (0.35 + 0.65 * v);
          row.push(from(y - 0.012 * Math.abs(u) * v, s).addScaledVector(out, rest(y, s, 0.012) + (lift + fold) * Math.min(1, v * 4) ** 2 + 0.001));
        }
        rows.push(row);
      }
      const back = rows.map((row) => row.map((p) => p.clone().addScaledVector(out, -0.0018)).reverse());
      work.add(skinOf(rows.map((row, j) => [...row, ...back[j]]), (j, i) => ([ny - 2, ny - 4].includes(j) ? navy : i % 2 && j % 2 ? "#f3ecd8" : ivory)), null, held);
    });
  } else if (kind === "metre") {
    strap(0.018, 0.018, navy);
    const y = shown - 0.048;
    solid(new T.CylinderGeometry(0.03, 0.03, 0.02, 30).rotateX(Math.PI / 2), "#f0ad1e", y, 0, 0.012, 0.05);
    solid(new T.BoxGeometry(0.03, 0.03, 0.02), "#f0ad1e", y - 0.015, 0.015, 0.012, 0.05);
    solid(new T.CylinderGeometry(0.0225, 0.0225, 0.0215, 30).rotateX(Math.PI / 2), dark, y, 0, 0.012, 0.05);
    solid(new T.CylinderGeometry(0.0165, 0.0165, 0.023, 30).rotateX(Math.PI / 2), "#f6f0e0", y, 0, 0.012, 0.05);
    solid(new T.CylinderGeometry(0.004, 0.004, 0.0245, 14).rotateX(Math.PI / 2), silver, y, 0, 0.012, 0.05, { metal: true });
    // A bit of tape sticks out, as after every argued point.
    solid(new T.BoxGeometry(0.0012, 0.026, 0.013), "#f7e27a", y - 0.04, 0.0265, 0.012, 0.05);
    for (let i = 0; i < 5; i++) solid(new T.BoxGeometry(0.0016, 0.0008, 0.007), dark, y - 0.033 - 0.0045 * i, 0.0265, 0.015, 0.05);
    solid(new T.BoxGeometry(0.004, 0.003, 0.015), silver, y - 0.053, 0.0265, 0.012, 0.05, { metal: true });
  } else if (kind === "aimant") {
    snap(shown - 0.022, 0, 0.006);
    const cord = Array.from({ length: 14 }, (_, i) => spot(shown - 0.044 - i * 0.0105, 0.003 * Math.sin(i * 0.9), 0.0065, 0.02));
    work.add(cordOf(cord, 0.0024, (i) => (i % 2 ? navy : "#3c6fb5"), { sides: 6 }), null, held);
    const y = shown - 0.192;
    solid(new T.CylinderGeometry(0.017, 0.02, 0.013, 26), red, y, 0, 0.022, 0.04);
    solid(new T.CylinderGeometry(0.02, 0.02, 0.006, 26), silver, y - 0.0095, 0, 0.022, 0.04, { metal: true });
    solid(new T.CylinderGeometry(0.006, 0.009, 0.01, 14), dark, y + 0.011, 0, 0.022, 0.04);
  } else if (kind === "sacoche") {
    for (const s of [-0.036, 0.036]) strap(0.02, 0.013, "#7d4a26", s);
    const y = shown - 0.075, box = (w, h, d, r) => {
      const shape = new T.Shape(), [a, b] = [w / 2 - r, h / 2 - r];
      shape.absarc(a, b, r * 0.6, 0, Math.PI / 2).absarc(-a, b, r * 0.6, Math.PI / 2, Math.PI).absarc(-a, -b, r, Math.PI, 1.5 * Math.PI).absarc(a, -b, r, 1.5 * Math.PI, TAU);
      return new T.ExtrudeGeometry(shape, { depth: d - 0.008, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 3, curveSegments: 6 });
    };
    solid(box(0.118, 0.112, 0.044, 0.018), leather, y, 0, 0.007, 0.12);
    solid(box(0.123, 0.066, 0.012, 0.022), "#85502a", y + 0.026, 0, 0.049, 0.12);
    solid(new T.BoxGeometry(0.016, 0.04, 0.003), "#5a3118", y + 0.0, 0, 0.0655, 0.12);
    solid(new T.CylinderGeometry(0.0062, 0.0062, 0.004, 18).rotateX(Math.PI / 2), gold, y - 0.01, 0, 0.068, 0.12, { metal: true });
  }
}

export const belts = ["banane", "chiffon", "metre", "aimant", "sacoche"];
// What `wears` asks for, as two geometries: cloth and metal. `rest`: where the joints are, `index`: the number of a bone.
export function jewelsOf(wears, parts, rest, index) {
  const work = bench(),
    seen = (test) => Object.keys(parts).filter((n) => test(n) && parts[n].mesh.visible).map((n) => parts[n].mesh),
    body = {
      skin: parts.peau?.mesh,
      tops: seen((n) => n === "polo" || (n.startsWith("habit.") && !n.endsWith(".fin"))),
      bottoms: seen((n) => n === "bermuda" || (n.startsWith("bas.") && !n.endsWith(".fin"))),
    },
    at = (name) => V().fromArray(rest, index(name) * 3),
    // Away from the palm: across the fingers, then the arm.
    palm = (side) => V().crossVectors(at(`index_01_${side}`).sub(at(`hand_${side}`)), at(`pinky_01_${side}`).sub(at(`hand_${side}`))).multiplyScalar(side === "l" ? 1 : -1).normalize();
  if (!body.skin) return {};
  const eyes = at("head").add(V(0, 0.075, 0.085));
  if ((wears.poignet ?? "aucun") !== "aucun") {
    const side = wears.poignetcote === "droite" ? "r" : "l",
      a = at("lowerarm_" + side), b = at("hand_" + side), t = wears.poignet === "eponge" ? 0.83 : 0.93,
      cast = surfaceOf([body.skin, ...body.tops], a.clone().lerp(b, t), 0.1),
      hoop = hoopOf(cast, a, b, t, palm(side));
    // On which side the little finger is.
    if (hoop) hoop.little = Math.sign(at(`pinky_01_${side}`).sub(at(`index_01_${side}`)).dot(hoop.side));
    if (hoop) wristOf(work, wears.poignet, hoop, alone(index("lowerarm_" + side)), (by) => hoopOf(cast, a, b, t + by / a.distanceTo(b), palm(side)));
  }
  if (wears.cou === "serviette") towelOf(work, body, at);
  else if (wears.cou === "foulard") scarfOf(work, body, at);
  else if (wears.cou === "cordon") glassesCord(work, body, at, eyes, index);
  else if ((wears.cou ?? "aucun") !== "aucun") neckOf(work, wears.cou, body, at);
  if ((wears.boucle ?? "aucune") !== "aucune") for (const [side, key] of [[1, "gauche"], [-1, "droite"]]) if ([key, "deux"].includes(wears.bouclecote ?? "deux")) earOf(work, wears.boucle, body, side, eyes);
  if ((wears.bague ?? "aucune") !== "aucune") ringOf(work, wears.bague, body, at, index, palm);
  if (wears.ceinture === "banane") pouchOf(work, body, at);
  else if (belts.includes(wears.ceinture)) beltOf(work, wears.ceinture, body, at);
  return Object.fromEntries(Object.entries(work.lists).filter(([, list]) => list.length).map(([kind, list]) => {
    const g = mergeGeometries(list);
    for (const one of list) one.dispose();
    return [kind, g];
  }));
}
