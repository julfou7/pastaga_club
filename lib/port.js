// Scenery of the Vieux-Port, on the day of a big final: by day (`port`), and at night (`nuit`).
// Described in docs/MISE-EN-SCENE.md. Positions are in metres on the court: x to the right, z from
// the first circle to the far line.
import { scoreShown } from "./game.mjs";
import { preloadPeople } from "./gens.js";
import { lanterns } from "./lanterns.js";
import { decathlong, drawDecathlong, drawRicarreau, ricarreau } from "./brands.mjs";
import { breeze, crown, files as folder, floorOf, grained, meshes, painting, preloaded, reflecting, scoreBoards, shellOf, sized, small, sponsor } from "./scenery.js";
import { beam } from "./tele.js";
import * as T from "three";

const PI = Math.PI,
  tau = 2 * PI;
// The stands: `side` -1 on the left, 1 on the right, 0 at the ends, beyond the far line or, with `near`,
// behind the first circle. Same numbers as in art/port/port.py and cityhall.py. A seat out of ten is
// left out: that is the aisle.
const step = { first: 3.5, depth: 0.78, rise: 0.4, low: 0.42, pitch: 0.58 },
  end = { first: 18.9, low: 0.62 },
  start = { first: 5.4, low: 0.62 },
  stands = [
    { side: -1, rows: 6, from: -1.4, to: 14.6 },
    { side: 1, rows: 3, from: -1.4, to: 10.4 },
    { side: 0, rows: 5, from: -9.6, to: -3.5 },
    { side: 0, near: true, rows: 4, from: -5.6, to: 5.6 },
  ];
const seats = stands.flatMap(({ side, near, rows, from, to }) =>
  Array.from({ length: rows }, (_, row) =>
    Array.from({ length: Math.floor((to - from - 0.5) / step.pitch) + 1 }, (_, i) => {
      const along = from + 0.45 + i * step.pitch,
        { first, low } = side ? step : near ? start : end,
        out = first + row * step.depth;
      return i % 10 === 9 ? null : {
        x: side ? side * out : along,
        z: side ? along : near ? -out : out,
        y: low + row * step.rise,
        side,
        near,
        row,
      };
    }).filter(Boolean),
  ).flat(),
);
// Two places of the first row for each regular, to have room to lift their arms.
const front = [-1, 1].flatMap((side) => [4.7, 7.6, 9.9].map((z) => [side * step.first, z, (-side * PI) / 2, step.low]));
const supporters = [
  // Standing at the far end, on both sides of the covers, and around the tables.
  [-2.45, 17.3, 0.2], [2.75, 17.25, -0.2], [3.75, 12.5, -1.1], [5.2, 14.1, -0.6],
  ...front,
  ...seats
    .filter((s) => !s.near && !front.some(([x, z]) => s.x === x && Math.abs(s.z - z) < 0.74))
    .map(({ x, y, z, side, row }) => [x - side * 0.04, z - (side ? 0 : 0.04), (-side * PI) / 2, y, row]),
];

// The same places, for the people of lib/gens.js, in the clothes of a summer in Marseille. The shirts of the town are
// seen everywhere: only the others change colour from one seat to the next.
const shirts = ["theo", "patrick", "ines", "karim", "moussa", "leo", "bruno", "rene", "mei", "manon"],
  others = ["marcel", "nadia", "gerard", "sylvie", "lucien", "aminata", "josette", "lucie"],
  sitters = [...shirts, ...others],
  tops = [null, "#f4efe2", "#e58f6a", "#8fc1d9", "#f2cf63", "#d9705a", "#7fae9c", "#c9b6d6", "#2f4a6b"],
  bottoms = [null, "#33475f", "#cbbf9f", "#6f8aa0", "#e9e3d3", "#59626b"];
const standing = [
    { who: "marcel", x: -2.75, z: 17.2, yaw: 0.25 }, { who: "bruno", x: -2.1, z: 17.45, yaw: -0.15 },
    { who: "karim", x: 2.3, z: 17.3, yaw: 0.05 }, { who: "ines", x: 2.95, z: 17.2, yaw: -0.25 }, { who: "leo", x: 3.55, z: 17.35, yaw: -0.3 },
    // Around the tables, in the shade of the parasols.
    { who: "yvon", x: 3.65, z: 11.9, yaw: -1.25 }, { who: "sylvie", x: 3.6, z: 12.75, yaw: -1.0 },
    { who: "lucien", x: 4.9, z: 14.35, yaw: -0.7 }, { who: "colette", x: 5.85, z: 14.2, yaw: -0.85 },
    // Behind the first circle, on both sides of the covers.
    { who: "gerard", x: -3.0, z: -2.5, yaw: PI - 0.2 }, { who: "nadia", x: -3.65, z: -2.75, yaw: PI - 0.35 },
    { who: "patrick", x: 3.1, z: -2.6, yaw: PI + 0.25 }, { who: "josette", x: 3.75, z: -2.9, yaw: PI + 0.4 },
  ],
  people = [...standing];
{
  let seed = 7;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32,
    pick = (list) => list[Math.floor(random() * list.length)],
    alike = (p, q) => p.who === q.who && String(p.dye) === String(q.dye);
  for (const { x, y, z, side, near: behind, row } of seats) {
    // A few seats stay empty, but not in front, where one sees them.
    if (row && random() < 0.07) continue;
    let one;
    for (let tries = 0; tries < 12; tries++) {
      const who = random() < 0.5 ? pick(shirts) : pick(sitters),
        plain = row === 0 || (shirts.includes(who) && random() < 0.8);
      one = { who, pose: "assis" + (1 + Math.floor(3 * random())), x: x - side * 0.04, z: z - (side ? 0 : behind ? -0.04 : 0.04), yaw: (behind ? PI : (-side * PI) / 2) + 0.3 * (random() - 0.5), high: y - 0.44, row,
        // A few keep their hands on their knees, even when all the others clap.
        busy: random() < 0.05, dye: plain ? undefined : [pick(tops), pick(bottoms)] };
      const near = (d) => people.filter((p) => Math.hypot(p.x - x, p.z - z) < d);
      if (!near(1.7).some((p) => p.who === who) && !near(4).some((p) => alike(p, one))) break;
    }
    people.push(one);
  }
}

// The harbour is modelled in Blender, with its light already computed: see art/port in docs/MISE-EN-SCENE.md.
// The number changes with the files: phones keep them for a year (public/_headers).
const files = folder("/port/", 4);
// Pictures in two sizes, for computers and for phones.
const painted = ["pins", "tribunes", "decor", "bateaux", "bout", "face", "ville", "large", "maisons"],
  // Those that change between day and night.
  lights = [...painted, "piste", "ombre", "quai", "tour", "reflet"],
  named = (name, night) => (night ? "nuit-" : "") + (painted.includes(name) ? sized(name) : name + ".webp");
// Fetches the scenery ahead of the game, as soon as the harbour is chosen.
export function preload(night) {
  return Promise.all([
    preloaded(files, [...lights.map((n) => named(n, night)), "gravillon.webp", "aiguilles.webp", "quai.bin"]),
    preloadPeople("marseille"),
  ]);
}
// The gravel of the court, a photographed ground whose relief is already lit by the low sun (art/port/gravel.py):
// metres that one picture covers, and its mean colour, on the screen's linear scale.
const gravel = { wide: 1.7, mean: [0.2195, 0.2183, 0.2119] };
// The evening of a final: strings of bulbs from the back of a stand to the other, at both ends, with paper lanterns on the
// first one. High enough for the boules to pass below.
const strings = [
  { from: [-8.7, 5.5, 13.2], to: [7.4, 5.5, 15.2], sag: 1.3, bulbs: 30, every: 2 },
  { from: [-8.7, 5.6, 16.9], to: [7.4, 5.5, 15.2], sag: 1.2, bulbs: 30 },
  { from: [-8.7, 5.9, 20], to: [8.8, 5.9, 20], sag: 1, bulbs: 32 },
  { from: [-8.7, 5.5, -2.6], to: [7.4, 5.5, -4], sag: 1.3, bulbs: 30, every: 2 },
  { from: [-8.7, 5.6, -6.4], to: [7.4, 5.5, -4], sag: 1.2, bulbs: 30 },
];
// The picture of the light covers 40 m of the quay, and another one the court, much finer.
const wide = { left: -24, near: -14, right: 11.5, far: 24.6 },
  court = { x: 2.7, near: -1.2, far: 16.2 };
const onQuay = (x, z) => [(x + 24) / 40, (z + 14) / 40],
  onCourt = (x, z) => [(x + court.x) / (2 * court.x), (z - court.near) / (court.far - court.near)];

// Everything further than the quay, on a wall that follows the real places: the houses on the left
// are at their distance, so that they turn as they should when the camera moves. The pictures are
// taken from the middle of the court, 2.2 m high.
const eye = { z: 7.5, y: 2.2 },
  views = {
    face: { across: [-50, 50], lon: [-50, 50], lat: [-16, 34], top: 34 },
    // The town, behind the first circle: teams face it every other mène.
    ville: { across: [125, 235], lon: [125, 235], lat: [-12, 32], top: 32 },
    // What is left between them, as fine as the rest: the open water on the right, the houses on the left.
    large: { across: [50, 125], lon: [50, 125], lat: [-20, 34], top: 34 },
    maisons: { across: [-125, -50], lon: [-125, -50], lat: [-20, 44], top: 44 },
  };
// `s` and `c`: direction, to the right and to the far line.
function place(s, c) {
  const right = s ? (s > 0 ? wide.right : wide.left) / s : Infinity,
    ahead = c ? ((c > 0 ? wide.far : wide.near) - eye.z) / c : Infinity,
    edge = Math.min(right, ahead),
    water = edge === right ? s > 0 : c > 0;
  // The fronts of the town stand 64 m behind the first circle.
  return { edge, base: water ? -1.7 : 0, reach: Math.max(edge, Math.min(95, s < 0 ? wide.left / s : 95, c < 0 ? (-64 - eye.z) / c : 95)) };
}

function harbour(night) {
  return {
    // The harbour goes round with the teams: the hill in front, then the town.
    turns: true,
    // For the simple drawing, without WebGL.
    supporters,
    night,
    people,
    // Its lights and its ground suit the picture of lib/tele.js.
    high: true,
    wear: "marseille",
    // The stands are full: only those of the first rows, close to the camera, need every detail.
    steps: [6.5, 11],
    // By day the low sun, on the right behind the player. At night the two pairs of floodlights.
    air: night
      ? { ground: files("nuit-quai.webp"), corner: [24, 14, 40], gap: [0.008, 0.16], stands: 1, shade: 0.55, patch: { x: 6, near: 4.4, far: 18.5 },
          sun: [7.2, 9, 5.8], sunny: "#fff3dc", sky: "#8da0cf", sand: "#a98660", force: [0.7, 0.2, 0.3], back: { way: [-3, 7, -12], color: "#8a7850" } }
      : { ground: files("quai.webp"), corner: [24, 14, 40], stands: 1, patch: { x: 6, near: 4.4, far: 18.5 },
          sun: [1.1, 1, 1], sunny: "#ffdca8", sky: "#dcebff", sand: "#d8a876", force: [1.35, 0.6, 0.45] },
    // Drift of the shadow of a boule, for each metre of height: right, then away from the player.
    sun: night ? [-0.12, 0.1] : [-1.1, 1],
    towel: { x: -2.62, z: 8.7, side: -1, width: 0.05, height: 0.28 },
    lights(target) {
      if (night) {
        // The floodlights of both ends.
        const main = new T.DirectionalLight("#fff3dc", 2.3),
          back = new T.DirectionalLight("#fff3dc", 1.5);
        main.position.set(5, 6, 6);
        back.position.set(-4, 6, -9);
        target.add(main, back, new T.HemisphereLight("#8da0cf", "#a98660", 1.15));
        return;
      }
      // The end of an afternoon: the sun is low, on the right, behind the player.
      const sun = new T.DirectionalLight("#ffdca8", 3);
      sun.position.set(6.2, 5.6, 5.6);
      target.add(sun, new T.HemisphereLight("#dcebff", "#d8a876", 1.9));
    },
    // What the boules reflect, until the picture of the harbour arrives.
    sky(c, w, h) {
      const g = c.createLinearGradient(0, 0, 0, h);
      for (const [v, col] of night
        ? [[0, "#0d1b40"], [0.42, "#2c4470"], [0.49, "#6d5644"], [0.51, "#8d6a48"], [0.7, "#c99c6c"], [1, "#7d5c3c"]]
        : [[0, "#7fb2e2"], [0.42, "#cfe2ee"], [0.49, "#c7a77c"], [0.51, "#9c7950"], [0.7, "#dcb98a"], [1, "#94703f"]])
        g.addColorStop(v, col);
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
    },
    reflect: reflecting(files(named("reflet", night))),
    build({ make, plain, arena, texture, bitmap, redraw, engine, material, box, high }) {
      const { picture, hold, ready, share } = painting(files, engine, redraw),
        shown = (name) => picture(named(name, night)),
        grain = picture("gravillon.webp", true);
      // The quay, around the court, then the court.
      const quay = plain("#ffffff", { map: shown("quai") }),
        floor = floorOf(make, onQuay);
      for (const [x0, x1, z0, z1] of [
        [wide.left, -court.x, wide.near, wide.far], [court.x, wide.right, wide.near, wide.far],
        [-court.x, court.x, wide.near, court.near], [-court.x, court.x, court.far, wide.far],
      ])
        floor([z0, z1].map((z) => [x0, x1].map((x) => [x, 0, z])), quay);
      const earth = grained(shown("piste"), grain, [1 / gravel.wide, 1 / gravel.wide], gravel.mean, 1, high),
        shade = shown("ombre"),
        sway = breeze(earth, shade, court);
      floorOf(make, onCourt)([court.near, court.far].map((z) => [-court.x, court.x].map((x) => [x, 0, z])), earth);

      // Everything around: across the water in front, finely, then the rest of the harbour.
      const wall = (view, map) => make(shellOf({ eye, place, ...view }), plain("#ffffff", { map, side: T.DoubleSide }), 0, 0, 0),
        around = shown("tour");
      for (const [name, view] of Object.entries(views)) wall(view, shown(name));
      // The sky above, further than the picture in front and starting lower, so that nothing shows between
      // them when the camera moves. Its seam is behind the player, like the one of the picture.
      const above = new T.SphereGeometry(120, 32, 10, PI / 2, tau, 0, (68 * PI) / 180);
      make(above, plain("#ffffff", { map: around, side: T.BackSide }), 0, eye.y, -eye.z);
      const { position, uv } = above.attributes;
      for (let i = 0; i < position.count; i++) {
        const up = (Math.asin(Math.min(1, position.getY(i) / 120)) * 180) / PI;
        uv.setXY(i, 1 - uv.getX(i), Math.min(0.999, (up + 20) / 90));
      }

      // Stands, parasols, flags, boats of the quay, trunks: their light is painted on them.
      let needles = null;
      const arrived = hold("quai.bin");
      meshes(files("quai.bin")).then((parts) => {
        const show3d = (part, name) => {
          const ob = make(part.geometry, plain("#ffffff", { map: shown(name), side: T.DoubleSide }), 0, 0, 0);
          ob.position.set(...part.at);
          ob.scale.set(...part.size);
          return ob;
        };
        show3d(parts.trunks, "pins");
        show3d(parts.stands, "tribunes");
        show3d(parts.props, "decor");
        show3d(parts.boats, "bateaux");
        show3d(parts.bout, "bout");
        needles = crown(parts.crown, picture("aiguilles.webp"), {
          few: small(),
          ...(night
            ? { sun: [0.05, 0.06, 0.06], sky: [0.08, 0.1, 0.12], rest: [0.16, 0.15, 0.1] }
            : { sun: [1.5, 1.15, 0.62], sky: [0.34, 0.44, 0.42], rest: [0.06, 0.08, 0.06] }),
        });
        arena.add(needles.mesh);
        arrived();
        redraw();
      });

      // Lamps of the floodlights, and their halo.
      if (night) {
        const lamp = plain(high ? new T.Color(4, 3.75, 3.2) : "#ffffff"),
          halo = new T.SpriteMaterial({
            map: texture(
              bitmap(128, 128, (c) => {
                const g = c.createRadialGradient(64, 64, 2, 64, 64, 64);
                for (const [v, col] of [[0, "#fffdf0ff"], [0.16, "#fff3d0a0"], [0.45, "#ffe9b428"], [1, "#ffe9b400"]]) g.addColorStop(v, col);
                c.fillStyle = g;
                c.fillRect(0, 0, 128, 128);
              }),
            ),
            transparent: true,
            depthWrite: false,
            blending: T.AdditiveBlending,
          });
        const glow = (x, y, z, size) => {
          const s = new T.Sprite(halo);
          s.position.set(x, y, -z);
          s.scale.setScalar(size);
          arena.add(s);
        };
        for (const [x, z, way] of [[-3.05, 18, -1], [7, 17.2, -1], [7.2, -6.2, 1], [-6.8, -3.9, 1]])
          for (const dx of [-0.62, -0.21, 0.21, 0.62]) {
            const face = make(new T.PlaneGeometry(0.25, 0.22), lamp, x + dx, 5.44, z + 0.37 * way);
            face.rotation.set(0.5, way > 0 ? PI : 0, 0, "YXZ");
            glow(x + dx, 5.44, z + 0.42 * way, 1.5);
          }
        for (const part of lanterns(strings, high ? 3.2 : 1)) arena.add(part);
        // Their light in the air, towards the court.
        if (high)
          for (const [x, z] of [[-3.05, 18], [7, 17.2], [7.2, -6.2], [-6.8, -3.9]])
            arena.add(beam(new T.Vector3(x, 5.44, -z), new T.Vector3(x * 0.1, 0, -7.5 - 0.35 * (z - 7.5)), 2.6));
        for (const [x, z] of [[-11.4, 14], [9.6, 20.6]]) for (let i = 0; i < 4; i++) glow(x + 0.66, 8.25 + 0.62 * i, z - 0.7, 1.3);
      }

      // Two sponsors only, one at each end: a pastis under the pines, a sports shop in front of the town hall.
      const tools = { make, plain, texture, bitmap };
      // A drink stays out of a game where a child plays: the sign painted under it shows instead.
      const pastis = sponsor(tools, [drawRicarreau, ricarreau], { at: [2.12, 0.37, 16.585], size: [2.06, 0.62], tint: night ? "#efe4cc" : "#b9b3a6", lift: 0.09 });
      sponsor(tools, [drawDecathlong, decathlong], { at: [-2.12, 0.47, -1.585], size: [2.06, 0.62], turn: PI, tint: night ? "#efe4cc" : "#a99f92" });
      const setScore = scoreBoards({ make, box, material, plain, texture, bitmap }, [[-1.75, 16.78, 0], [1.75, -1.82, PI]], night ? "#e4dccb" : "#ffffff");
      return {
        ready,
        share,
        court: { map: earth.map, shade, court, open: night ? [0.3, 0.8] : [0.25, 0.75] },
        update(state) {
          pastis.visible = !state.g.players.some((p) => p?.kid);
          sway(state);
          // Seen from above, the pines only stay around the court.
          if (needles) {
            needles.above.value = state.plan ? 1 : 0;
            if (!state.calm) needles.wind.value = state.time;
          }
          setScore(scoreShown(state.g, state.rolling));
        },
      };
    },
  };
}
export const port = harbour(false),
  nuit = harbour(true);
