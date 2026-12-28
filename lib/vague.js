// Scenery of the waste ground, behind the housing estate. Described in docs/MISE-EN-SCENE.md.
// Positions are in metres on the court: x to the right, z from the first circle to the far line. The houses
// stand beyond the far line, the works that stopped behind the first circle. The whole place turns round
// with the teams (`turns`), so each end is seen every other mène.
import { scoreShown } from "./game.mjs";
import { pitAt, soilOf, within, zonesToDraw } from "./ground.mjs";
import { tuning } from "./physics.mjs";
import { breeze, crown, files as folder, floorOf, grained, meadow, meshes, painting, patched, preloaded, reflecting, scoreBoards, shellOf, sized, small } from "./scenery.js";
import { preloadPeople } from "./gens.js";
import * as T from "three";

const PI = Math.PI;
// The place is modelled in Blender, with its light already computed: see art/vague in docs/MISE-EN-SCENE.md.
// The number changes with the files: phones keep them for a year (public/_headers).
const files = folder("/vague/", 1),
  grit = folder("/port/", 1)("gravier.webp");
const painted = ["troncs", "objets", "engins"],
  views = ["cote-lotissement", "cote-chantier"],
  others = ["piste", "terre", "dur", "mou", "ombre", "sol", "reflet", "feuilles", "herbes"].map((name) => name + ".webp");
// Fetches the scenery ahead of the game, as soon as the waste ground is chosen.
export function preload() {
  return Promise.all([
    preloaded(files, [...[...painted, ...views].map(sized), ...others, "terrain.bin"]),
    preloaded((address) => address, [grit]),
    preloadPeople(),
  ]);
}
// Mean colour of the repeated grit, on the screen's linear scale.
const mean = [0.2187, 0.2189, 0.2175];
// The dry clods of the court, a photographed ground (art/port/gravel.py): metres that one picture covers, and the
// colour that changes nothing, barely warmer than its own.
const clods = { wide: 1.2, mean: [0.22, 0.22, 0.225] };
// The picture of the light covers 40 m, and three others the court, much finer.
const court = { x: 2.7, near: -1.2, far: 16.2 },
  yard = { x: 15.8, near: -13.4, far: 19 };
const onYard = (x, z) => [(x + 20) / 40, (z + 14) / 40],
  onCourt = (x, z) => [(x + court.x) / (2 * court.x), (z - court.near) / (court.far - court.near)];
const eye = { z: 7.5, y: 2.2 },
  // The houses are close, the fields far: the wall follows them.
  place = (s, c) => {
    const edge = Math.min(yard.x / Math.abs(s || 1e-9), ((c > 0 ? yard.far : yard.near) - eye.z) / (c || 1e-9));
    return { edge, base: 0, reach: Math.max(edge + 1, c > 0 ? 24 : 34) };
  };
// Late sun on the leaves and on the straw.
const light = { sun: [1.45, 1.12, 0.66], sky: [0.34, 0.4, 0.42], rest: [0.08, 0.08, 0.06] },
  straw = { sun: [0.98, 0.84, 0.6], sky: [0.28, 0.3, 0.32], rest: [0.08, 0.07, 0.06] };
// Points across and along the picture that tells where the ground is hard or soft.
const fine = { x: 160, z: 512 };
// How deep in a furrow of the hole a spot is, from 0 to 1. They wander, and no two are alike.
const furrow = (x, z) => {
  const at = z * 3.1 + 0.35 * Math.sin(x * 4.3 + z * 1.7) + 0.5 * Math.sin(z * 2.3),
    n = Math.floor(at),
    own = Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;
  return own * Math.max(0, 1 - Math.abs(at - n - 0.5) / (0.16 + 0.2 * own));
};
// Cards of grass on the court, in the grassy zones.
const blades = 42;

export const vague = {
  // The place goes round with the teams: one end, then the other.
  turns: true,
  supporters: [],
  // The five regulars: two on the sofa, two at the table, one along the boards. See lib/gens.js.
  people: [
    { who: "rene", pose: "assis1", x: -4.0, z: 4.78, yaw: PI / 2 + 0.05, high: 0.08 },
    { who: "lucien", pose: "assis2", x: -4.1, z: 5.62, yaw: PI / 2 + 0.2, high: 0.08 },
    { who: "patrick", pose: "assis3", x: 4.2, z: 5.35, yaw: -0.3, high: -0.02, busy: true },
    { who: "josette", pose: "assis1", x: 4.75, z: 3.9, yaw: -1.2, high: -0.02 },
    { who: "marcel", x: 3.35, z: 7.7, yaw: -0.95 },
  ],
  // The light on them: a low sun, the sky, the pale earth.
  air: { ground: files("sol.webp"), sun: [-0.8, 0.47, 0.27], sunny: "#ffd9a0", sky: "#d6e4f0", sand: "#e0b98a", force: [1.5, 0.62, 0.42] },
  // Drift of the shadow of a boule, for each metre of height: right, then away from the player.
  sun: [1.5, 0.5],
  towel: { x: -2.68, z: 8.2, side: -1, width: 0.2, height: 0.21 },
  lights(target) {
    const sun = new T.DirectionalLight("#ffd29a", 3);
    sun.position.set(-8, 4.7, 2.7);
    // The pale earth and the walls throw the sun back.
    const back = new T.DirectionalLight("#ffe2c0", 0.8);
    back.position.set(4, 3, -5);
    target.add(sun, back, new T.HemisphereLight("#d9e8f8", "#d0a070", 1.8));
  },
  // What the boules reflect, until the picture of the place arrives.
  sky(c, w, h) {
    const g = c.createLinearGradient(0, 0, 0, h);
    for (const [v, col] of [[0, "#8fb6dc"], [0.4, "#d9dcd8"], [0.48, "#b9a06a"], [0.51, "#a98250"], [0.7, "#cda878"], [1, "#8a6840"]])
      g.addColorStop(v, col);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  },
  reflect: reflecting(files("reflet.webp")),
  build(tools) {
    const { make, plain, box, arena, redraw, engine } = tools;
    const { picture, hold, ready, share } = painting(files, engine, redraw),
      grain = picture(grit, true, true),
      repeat = [1 / 1.5, 1 / 1.5];
    // The yard, around the court, then the court.
    const yardM = grained(picture("sol.webp"), grain, repeat, mean, 0.6),
      floor = floorOf(make, onYard);
    for (const [x0, x1, z0, z1] of [
      [-yard.x, -court.x, yard.near, yard.far], [court.x, yard.x, yard.near, yard.far],
      [-court.x, court.x, yard.near, court.near], [-court.x, court.x, court.far, yard.far],
    ])
      floor([z0, z1].map((z) => [x0, x1].map((x) => [x, 0, z])), yardM);
    // Where the ground is hard, in red, and soft, in green.
    const cells = new Uint8Array(fine.x * fine.z * 4),
      mask = new T.DataTexture(cells, fine.x, fine.z);
    mask.minFilter = mask.magFilter = T.LinearFilter;
    mask.needsUpdate = true;
    const earth = grained(picture("piste.webp"), picture("terre.webp", true), [1 / clods.wide, 1 / clods.wide], clods.mean, 0.6);
    patched(earth, { hard: picture("dur.webp"), soft: picture("mou.webp"), mask, grain }, court);
    const sway = breeze(earth, picture("ombre.webp"), court);
    // Fine enough to be dug: see `dig`.
    const steps = (from, to, n) => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n),
      piste = floorOf(make, onCourt)(steps(court.near, court.far, 290).map((z) => [...steps(-court.x, 0, 36), court.x].map((x) => [x, 0, z])), earth);
    piste.geometry.setAttribute("color", new T.BufferAttribute(new Float32Array(piste.geometry.attributes.position.array.length).fill(1), 3));
    earth.vertexColors = true;
    // White string on both sides and at both ends. The one on the left follows the ground.
    const string = plain("#f3ead6"),
      side = floorOf(make, onCourt)(steps(0, 15, 60).map((z) => [-2.011, -1.989].map((x) => [x, 0, z])), string);
    box(2, 0.006, 7.5, 0.022, 0.01, 15, string);
    for (const z of [0, 15]) box(0, 0.008, z, 4.02, 0.012, 0.024, string);

    // The houses and the fields around: one picture for each end.
    views.forEach((name, i) => {
      const middle = 180 * i,
        half = [middle - 90, middle + 90];
      make(shellOf({ eye, place, across: half, lon: half, lat: [-14, 56], top: 55.5 }), plain("#ffffff", { map: picture(sized(name)), side: T.DoubleSide }), 0, 0, 0);
    });
    make(new T.CircleGeometry(60, 40), plain("#8fb0d2", { side: T.DoubleSide }), 0, 34, eye.z).rotation.x = PI / 2;

    // Trunks, sofa, chairs, digger, caravan: their light is painted on them.
    const herbs = picture("herbes.webp"),
      moving = [];
    const arrived = hold("terrain.bin");
    meshes(files("terrain.bin")).then((parts) => {
      ["trunks", "props", "works"].forEach((key, i) => {
        const ob = make(parts[key].geometry, plain("#ffffff", { map: picture(sized(painted[i])), side: T.DoubleSide }), 0, 0, 0);
        ob.position.set(...parts[key].at);
        ob.scale.set(...parts[key].size);
      });
      moving.push(crown(parts.crown, picture("feuilles.webp"), { few: small(), ...light }), meadow(parts.grass, herbs, { few: small(), ...straw }));
      for (const { mesh } of moving.slice(-2)) arena.add(mesh);
      arrived();
      redraw();
    });

    // The grass of the court: part of the game, so it is placed by its zones.
    const spots = new Float32Array(3 * blades * 8),
      looks = new Uint8Array(4 * blades * 8),
      tufts = meadow({ points: spots, own: looks }, herbs, straw);
    arena.add(tufts.mesh);
    moving.push(tufts);
    // Gives the court its slope, if this game has one, with the light that the low sun puts on it.
    const [sx, sy, sz] = vague.air.sun;
    function dig(pit) {
      const height = (x, z) => (pit ? pitAt(pit, x, z) : [0, 0, 0]);
      for (const [{ geometry }, alt] of [[piste, 0], [side, 0.012]]) {
        const { position, color } = geometry.attributes;
        for (let i = 0; i < position.count; i++) {
          const [h, dx, dz] = height(position.getX(i), -position.getZ(i));
          position.setY(i, h + alt);
          if (!color) continue;
          const sunny = Math.max(0, sy - dx * sx + dz * sz) / Math.hypot(dx, 1, dz) / sy,
            steep = Math.min(1, Math.hypot(dx, dz) / 0.2),
            // Damp, darker earth at the bottom, and the furrows that the rain dug on its way down: they tell a hole from a stain.
            tone = (1 + 1.7 * (sunny - 1)) * (1 + (0.42 * h) / (pit?.drop ?? 1)) * (1 - 0.34 * steep * furrow(position.getX(i), -position.getZ(i)));
          color.setXYZ(i, tone, tone, tone);
        }
        position.needsUpdate = true;
        if (color) color.needsUpdate = true;
        geometry.computeBoundingSphere();
      }
    }
    dig();
    let shown = null;
    function paintZones(soil) {
      const zones = zonesToDraw(soil, tuning.ground),
        pit = soil?.set?.pit;
      for (let j = 0, k = 0; j < fine.z; j++)
        for (let i = 0; i < fine.x; i++, k += 4) {
          const x = -court.x + ((i + 0.5) / fine.x) * 2 * court.x,
            z = court.near + ((j + 0.5) / fine.z) * (court.far - court.near);
          cells[k] = cells[k + 1] = 0;
          for (const area of zones) if (area.kind !== "grass") cells[k + (area.kind === "hard" ? 0 : 1)] += Math.round(255 * within(area, x, z));
        }
      mask.needsUpdate = true;
      let n = 0;
      for (const { kind, x, z, r, turns } of zones) {
        if (kind !== "grass") continue;
        for (let i = 0; i < blades; i++, n++) {
          const away = r * Math.sqrt((i + 0.5) / blades),
            turn = 2.4 * i + turns[0];
          const [X, Z] = [x + away * Math.cos(turn), z + away * Math.sin(turn)];
          spots.set([X, -0.01 + (pit ? pitAt(pit, X, Z)[0] : 0), -Z], 3 * n);
          // Width, sun, sky, then which tuft: short straw, or a green one out of four.
          looks.set([15 + ((i * 7) % 11), 235, 240, i % 4 ? 130 + ((i * 11) % 55) : 196 + ((i * 13) % 50)], 4 * n);
        }
      }
      const { geometry } = tufts.mesh;
      geometry.instanceCount = n;
      geometry.attributes.spot.needsUpdate = geometry.attributes.own.needsUpdate = true;
    }
    paintZones();

    const setScore = scoreBoards(tools, [[-1.75, 17, 0], [1.75, -2, PI]], "#fff0d8");
    return {
      ready,
      share,
      update(state) {
        const soil = soilOf(state.g),
          key = soil ? JSON.stringify([soil.seed, soil.set]) : null;
        if (key !== shown) {
          shown = key;
          paintZones(soil);
          dig(soil?.set?.pit);
        }
        sway(state);
        // Seen from above, the grass, made of standing pictures, would lie flat, and the crowns only stay around the court.
        for (const { mesh, wind, above } of moving) {
          if (above) above.value = state.plan ? 1 : 0;
          else mesh.visible = !state.plan;
          if (!state.calm) wind.value = state.time;
        }
        setScore(scoreShown(state.g, state.rolling));
      },
    };
  },
};
