// Scenery of the boulodrome Jules Le Noir, in La Ciotat, where pétanque was born. Described in
// docs/MISE-EN-SCENE.md. Positions are in metres on the court: x to the right, z from the first
// circle to the far line. The stone wall stands beyond the far line, the bar behind the first circle.
// The whole place turns round with the teams (`turns`), so each end is seen every other mène.
import { scoreShown } from "./game.mjs";
import { preloadPeople } from "./gens.js";
import { drawOranginette, oranginette } from "./brands.mjs";
import { breeze, crown, files as folder, floorOf, grained, meshes, painting, preloaded, reflecting, scoreBoards, shellOf, sized, small, sponsor } from "./scenery.js";
import * as T from "three";

const PI = Math.PI;
// The place is modelled in Blender, with its light already computed: see art/ciotat in docs/MISE-EN-SCENE.md.
// The numbers change with the files: phones keep them for a year (public/_headers).
const files = folder("/ciotat/", 3),
  // The grit is the one of the Vieux-Port, and the leaves of plane tree those of the parc du Candou.
  grit = folder("/port/", 1)("gravier.webp"),
  leaves = folder("/candou/", 1)("feuilles.webp");
const painted = ["platanes", "mur", "bar", "scooters", "bord"],
  views = ["cote-mur", "cote-bar"],
  others = ["piste", "stabilise", "ombre", "sol"].map((name) => name + ".webp");
// Fetches the scenery ahead of the game, as soon as the boulodrome is chosen.
export function preload() {
  return Promise.all([
    preloaded(files, [...[...painted, ...views].map(sized), ...others, "reflet.webp", "boulodrome.bin", "bord.bin"]),
    preloaded((address) => address, [grit, leaves]),
    preloadPeople("marseille"),
  ]);
}
// Mean colour of the repeated grit, on the screen's linear scale.
const mean = [0.2187, 0.2189, 0.2175];
// The packed earth of the court, a photographed ground (art/port/gravel.py): metres that one picture covers, and the
// colour that changes nothing. It is bluer than the picture, to turn the court ochre.
const packed = { wide: 1.9, mean: [0.205, 0.225, 0.262] };
// The picture of the light covers 44 m, and another one the court, much finer.
const court = { x: 2.7, near: -1.2, far: 16.2 },
  yard = { x: 16, near: -14, far: 22 };
const onYard = (x, z) => [(x + 22) / 44, (z + 18) / 44],
  onCourt = (x, z) => [(x + court.x) / (2 * court.x), (z - court.near) / (court.far - court.near)];
const eye = { z: 7.5, y: 2.2 },
  // The houses and the trees around: far enough to stand on a plain drum.
  place = (s, c) => {
    const edge = Math.min(yard.x / Math.abs(s || 1e-9), ((c > 0 ? yard.far : yard.near) - eye.z) / (c || 1e-9));
    return { edge, base: 0, reach: 27 };
  };

// The benches are 47 cm high, the chairs of lib/gens.js 44 cm.
const bench = 0.03;

export const ciotat = {
  // The boulodrome goes round with the teams: one end, then the other.
  turns: true,
  // A quiet place: the regulars, on the benches, at the tables, and along the boards, in the summer clothes of Marseille.
  people: [
    // On the side of the wall. Two friends on the bench, a family at the corner, those who comment every throw.
    { who: "marcel", x: -3.45, z: 7.2, yaw: 1.0 },
    { who: "rene", x: -6.12, z: 9.2, yaw: PI / 2, pose: "assis1", high: bench },
    { who: "gerard", x: -6.12, z: 10.1, yaw: PI / 2 - 0.15, pose: "assis2", high: bench },
    { who: "josette", x: -3.5, z: 10.9, yaw: 0.9 },
    { who: "patrick", x: -3.55, z: 13.4, yaw: 0.65 },
    { who: "sylvie", x: -3.6, z: 18.92, yaw: 0.3, pose: "assis3", high: bench },
    { who: "theo", x: -0.95, z: 17.6, yaw: 0.1 },
    { who: "ines", x: -0.3, z: 17.75, yaw: -0.05 },
    { who: "lucien", x: 2.6, z: 17.5, yaw: -0.3 },
    { who: "aminata", x: 3.55, z: 9.0, yaw: -0.9 },
    { who: "moussa", x: 3.65, z: 9.9, yaw: -1.0 },
    { who: "yvon", x: 3.55, z: 12.4, yaw: -0.9 },
    { who: "nadia", x: 6.02, z: 15.2, yaw: -PI / 2, pose: "assis1", high: bench },
    // On the side of the bar.
    { who: "bruno", x: 3.45, z: 5.4, yaw: -1.1 },
    { who: "colette", x: -3.6, z: 3.2, yaw: 1.5 },
    { who: "karim", x: -2.4, z: -2.7, yaw: PI - 0.2 },
    { who: "mei", x: 1.0, z: -3.0, yaw: PI + 0.1 },
    { who: "leo", x: 1.55, z: -2.85, yaw: PI + 0.2 },
    { who: "manon", x: 3.7, z: -4.52, yaw: PI, pose: "assis2", high: bench },
  ],
  wear: "marseille",
  // The light on them: see lib/gens.js.
  air: { ground: files("sol.webp"), corner: [22, 18, 44], sun: [0.69, 1, 0.58], sunny: "#ffeccb", sky: "#e6f2ff", sand: "#cdb795", force: [1.4, 0.6, 0.45] },
  // For the simple drawing, without WebGL.
  supporters: [
    [-3.45, 7.2, PI / 2 + 0.1], [3.45, 5.6, -PI / 2 - 0.1],
    [-6.12, 9.2, PI / 2, 0.47], [-6.12, 10.1, PI / 2, 0.47],
    [3.6, 9.4, -PI / 2 + 0.1], [6.02, 15.2, -PI / 2, 0.47],
    [-3.6, 13.4, PI / 2 + 0.4], [-0.9, 17.6, 0.1], [1.6, 17.9, -0.2],
    [-3.6, 18.92, 0.3, 0.47], [3.7, -4.52, PI, 0.47],
    [-2.4, -2.7, PI - 0.2], [1.1, -3.1, PI + 0.15], [-3.7, 2.4, PI / 2 - 0.2], [2.9, 17.4, -0.4],
  ],
  // Drift of the shadow of a boule, for each metre of height: right, then away from the player.
  sun: [-0.69, 0.58],
  towel: { x: -2.62, z: 8.2, side: -1, width: 0.15, height: 0.17 },
  lights(target) {
    const sun = new T.DirectionalLight("#ffeccb", 2.7);
    sun.position.set(5, 7.2, 4.2);
    // The pale grit throws the sun back at the faces, at both ends.
    const back = new T.DirectionalLight("#ffeeda", 1);
    back.position.set(-3, 3, -8);
    target.add(sun, back, new T.HemisphereLight("#e6f2ff", "#cdb795", 1.9));
  },
  // What the boules reflect, until the picture of the place arrives.
  sky(c, w, h) {
    const g = c.createLinearGradient(0, 0, 0, h);
    for (const [v, col] of [[0, "#a9d0ee"], [0.25, "#7fa35a"], [0.42, "#4c6c37"], [0.49, "#8d7a5e"], [0.51, "#b7a07c"], [0.7, "#dccaa9"], [1, "#96805c"]])
      g.addColorStop(v, col);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  },
  reflect: reflecting(files("reflet.webp")),
  build(tools) {
    const { make, plain, arena, redraw, engine } = tools;
    const { picture, hold, ready, share } = painting(files, engine, redraw);
    // The yard, around the court, then the court.
    const yardM = grained(picture("sol.webp"), picture(grit, true, true), [1 / 1.5, 1 / 1.5], mean, 0.7),
      floor = floorOf(make, onYard);
    for (const [x0, x1, z0, z1] of [
      [-yard.x, -court.x, yard.near, yard.far], [court.x, yard.x, yard.near, yard.far],
      [-court.x, court.x, yard.near, court.near], [-court.x, court.x, court.far, yard.far],
    ])
      floor([z0, z1].map((z) => [x0, x1].map((x) => [x, 0, z])), yardM);
    const earth = grained(picture("piste.webp"), picture("stabilise.webp", true), [1 / packed.wide, 1 / packed.wide], packed.mean, 1),
      sway = breeze(earth, picture("ombre.webp"), court);
    floorOf(make, onCourt)([court.near, court.far].map((z) => [-court.x, court.x].map((x) => [x, 0, z])), earth);

    // The houses, the flats and the pines around: one picture for each end.
    views.forEach((name, i) => {
      const middle = 180 * i,
        half = [middle - 90, middle + 90];
      make(shellOf({ eye, place, across: half, lon: half, lat: [-8, 62], top: 61.5 }), plain("#ffffff", { map: picture(sized(name)), side: T.DoubleSide }), 0, 0, 0);
    });
    make(new T.CircleGeometry(30, 40), plain("#8fbbe6", { side: T.DoubleSide }), 0, 50, -eye.z).rotation.x = PI / 2;

    // Trunks, wall, bar, benches, scooters, then the chairs, the table and the radio around the court (art/ciotat/bord.py):
    // their light is painted on them.
    let bunches = null,
      wood = null;
    const arrived = hold("boulodrome.bin");
    Promise.all(["boulodrome.bin", "bord.bin"].map((name) => meshes(files(name)))).then((packs) => {
      const parts = Object.assign({}, ...packs);
      const [trunks] = ["trunks", "wall", "bar", "scooters", "bord"].map((key, i) => {
        const ob = make(parts[key].geometry, plain("#ffffff", { map: picture(sized(painted[i])), side: T.DoubleSide }), 0, 0, 0);
        ob.position.set(...parts[key].at);
        ob.scale.set(...parts[key].size);
        return ob;
      });
      wood = trunks;
      bunches = crown(parts.crown, picture(leaves, false, true), { few: small(), sun: [1.34, 1.2, 0.64] });
      arena.add(bunches.mesh);
      arrived();
      redraw();
    });
    // One sponsor only, on the wall at the end.
    sponsor(tools, [drawOranginette, oranginette], { at: [-3.9, 1.85, 21.5], size: [2.92, 0.97], tint: "#d9cfbd" });
    const setScore = scoreBoards(tools, [[-1.75, 17, 0], [1.75, -2, PI]]);
    return {
      ready,
      share,
      update(state) {
        sway(state);
        // Seen from above, the crowns would hide the court.
        if (bunches) {
          bunches.mesh.visible = wood.visible = !state.plan;
          if (!state.calm) bunches.wind.value = state.time;
        }
        setScore(scoreShown(state.g, state.rolling));
      },
    };
  },
};
