import { traceTerrain } from "./terrain-trace.mjs";
import { drawnRadius, smallestInPlan } from "./plan-size.mjs";
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  bounds,
  gap,
  radius,
  isShot,
  simulate,
  clamp,
  dist,
  tuning,
} from "./physics.mjs";
import { isKid, kidTarget } from "./kid.mjs";
import { scoreShown, verdictOn, focusOf, foe, isLive, jack, points, ranking, durationFor, fmtGap, fmtM } from "./game.mjs";
import { contactTrack } from "./contact-track.mjs";
import { fx, lag } from "./sound.mjs";
import { backstop, headTo, landing, marksAt, powerOf, pullAt, range, throwing, tremble } from "./jack.mjs";
import { room, tracing } from "./circle.mjs";
import { ageOf, isOver, moodOf } from "./applause.mjs";
import { moodFor } from "./calls.mjs";
import { reactionOf } from "./reaction.mjs";
import { cheerOf, decisive, stakes } from "./stakes.mjs";
import { createPeople } from "./gens.js";
import { createFlatCrowd } from "./supporters.js";
import { nuit, port } from "./port.js";
import { ringModel, towel } from "./gear.js";
import { createBags } from "./bag-models.js";
import { bagSpots } from "./bag-spots.mjs";
import { outer, ringOf } from "./rings.mjs";
import { candou } from "./candou.js";
import { ciotat } from "./ciotat.js";
import { lightsOn, masters } from "./masters.js";
import { vague } from "./vague.js";
import {
  timing,
  screenTime,
  throwTime,
  slowExtra,
  flatView,
  floorView,
  childFoot,
  playView,
  tirView,
  usualFov,
  topView,
  eye,
  acrossView,
  followView,
  playerView,
  portrait,
  praiseAt,
  measureBox,
  planBox,
  planView,
  closeView,
  groundReach,
  groundView,
  shotView,
  resultView,
  slowView,
  reviewBox,
  grandView,
  watchTurn,
  watched as pools,
  nextView,
  drawOf,
  lasts,
  lowView,
  sideView,
  strays,
  chaseView,
  holds,
  gameView,
  parkView,
  ringView,
  jackFollow,
  behindThrow,
  goesBehind,
  jackView,
  ownFollow,
  ownStay,
  ownView,
  traceView,
  groundAt,
  screenAt,
  opposite,
  inLens,
  lensFov,
  lensView,
  overHead,
  zoomReach,
  zoomView,
  drawFrom,
} from "./cameras.mjs";
import { keepsClear, keepOnLine, lensPlace, placeTag, slideIn, tag } from "./tag.mjs";
import { createMarks } from "./marks.js";
import { isLaidOut } from "./solo.mjs";
import { between } from "./film.mjs";
import { detailOf, isReplayed, looksOf, mayReplay, replayTime, shownAt, timeAt } from "./replay.mjs";
import { holesOf, holeShape } from "./holes.mjs";
import { mostStones } from "./cent.mjs";
import { heapsOf, reliefOf, soilOf, stonesOf, zoneAt } from "./ground.mjs";
import { mapOf, maps } from "./maps.mjs";
import { createParty, createQuality, powerful, rested, showSideline } from "./pace.mjs";
import { ring as targetRing } from "./tir.mjs";
import { seriesFor } from "./collection.mjs";
import { flatJack } from "./jack-skin.js";
import { faceOf } from "./jacks.mjs";
import { createEngraver } from "./engraver.js";
import { bitmap, bouleMaterial, dulled, isSlow, jackLook, lookOf, numbered, seeded, skinKey, softColors, texture } from "./boules.js";
import { logo } from "./obtus.mjs";
import { createPicture, groundOf, mirrored, shadowPaint } from "./tele.js";
import { createDust } from "./dust.js";
import { createQueue, dropPicture, nextPicture, openScreen } from "./screen.js";
import { digs } from "./wind.mjs";
import { hasGame, isSame } from "./pings.mjs";
import { createHop } from "./hop.mjs";
import { createThrower } from "./lanceur.js";
import { createBystanders } from "./bystanders.js";
import { createSideline, masks, sidelineClock } from "./sideline.mjs";
import { dressOf, guestsOf, personOf, personsOf, printsOf } from "./people.mjs";
import { closer, isWhole, towards, whole } from "./closer.mjs";
import { pointerOf, profileOf, styleOf, usualOwn } from "./gesture-profiles.mjs";
import { breathAt, tensionAt, armAt, fromHand, gestureFor, gestureOf, gestures, gladAt, idleAt, inHand, lead, manner, momentAt, moments, nextGesture, releaseOf, rustlesOf, shownAim, swingOf, throwingAt, waitingAt, windupAt } from "./gesture.mjs";

const PI = Math.PI,
  tau = 2 * PI;
// Scenery of each map of lib/maps.mjs.
const sites = { port, nuit, candou, vague, finale: ciotat, masters };
const colorHex = ["#1598fa", "#ff5924"];
// The ranks of the measures: the same as in their list (`--team`, app/globals.css), dark enough for a white figure.
const rankHex = ["#0074d4", "#e35322"];
// Ring of the target in precision shooting: the color of no team.
const targetHex = "#ffca16";
// Sharpness: pixels drawn per point of screen. The boules are a few points wide on a phone.
// The adaptive ceilings are in lib/pace.mjs.
// `high`: the picture of lib/tele.js, which sharpens it again.
const sharpness = { scene: 2.5, high: 2, hud: 3, wide: 1.35 };
// On screen, a boule never gets smaller than this radius, in points: the real size up to 6 m, then
// 1.2 times at 8 m and 1.5 times at 10 m, or a boule would be a speck on a phone. The stones follow, to
// keep their real size next to it. The jack too, but it has its own floor: it has no outline, and must
// be found from the ring. Only the picture changes, never the measures.
const smallest = 3;
// What the page may put over the ground while the jack is thrown.
const panels = ".topscore, .score, .toolset, .pace, .side, .turnbar, .leading, .attendance, .watch, .controls, .talkbar, .talk, .tip, .thumbs";
// Those at the top of a phone held upright.
const banners = ".topscore, .score, .tirscore, .turnbar, .leading, .pace, .toolset .round, .offer";
// Where the scenery of the court begins, in metres behind its near line: right behind the stands.
const behind = 1.45;
// Ring of a boule, in points: the dark line against the boule, then the color of the team.
const thin = { away: 0.7, width: 1.5 },
  thick = { away: 0.7, width: 2.3 },
  // From above, every boule in play is on screen at once: a little softer.
  faint = { away: 0.7, width: 1.5, alpha: 0.9 };
// What was chosen on this device, or null.
const chosen = (key) => {
  try {
    return localStorage.getItem("pc-" + key);
  } catch {
    return null;
  }
};
const keep = (key, value) => {
  try {
    localStorage.setItem("pc-" + key, value);
  } catch {}
};
const smooth = (x) => x * x * (3 - 2 * x);
// The figures written on the ground: « 6 m ».
const figureFont = '"Nunito Variable", sans-serif',
  figureSize = () => (innerWidth < 600 ? 12 : 14);
function figureOf(text) {
  const font = `900 ${figureSize()}px ${figureFont}`,
    fine = 2 * Math.min(devicePixelRatio || 1, 3),
    h = 26,
    ruler = document.createElement("canvas").getContext("2d");
  ruler.font = font;
  const w = Math.ceil(ruler.measureText(text).width) + 18,
    // A clear edge, so that the label stays smooth.
    canvas = bitmap((w + 2) * fine, (h + 2) * fine, (c) => {
      c.scale(fine, fine);
      c.beginPath();
      c.roundRect(1, 1, w, h, 10);
      c.fillStyle = "#0a2141";
      c.fill();
      c.font = font;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillStyle = "#fffade";
      c.fillText(text, w / 2 + 1, h / 2 + 1.5);
    });
  return { canvas, w: w + 2, h: h + 2 };
}
// `high`: the picture of powerful devices, see lib/tele.js.
function model({ canvas, gl, show }, cam, redraw, site, map, high, sides) {
  let engine = new T.WebGLRenderer({
    canvas,
    context: gl,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  engine.setClearColor(0, 0);
  const queue = createQueue(gl);
  const scene = new T.Scene(),
    arena = new T.Group(),
    held = new T.Scene();
  scene.add(arena);
  const material = (color, opts = {}) =>
    new T.MeshStandardMaterial({ color, ...opts });
  const plain = (color, opts = {}) =>
    new T.MeshBasicMaterial({ color, ...opts });
  const plane = new T.PlaneGeometry(1, 1),
    cube = new T.BoxGeometry(1, 1, 1),
    sphere = new T.SphereGeometry(1, 64, 44);
  let fixed = [];
  function make(geometry, m, x, y, z, parent = arena) {
    const ob = new T.Mesh(geometry, m);
    parent.add(ob);
    ob.position.set(x, y, -z);
    return ob;
  }
  function box(x, y, z, w, h, d, m, rot = 0) {
    let ob = make(cube, m, x, y, z);
    ob.scale.set(w, h, d);
    ob.rotation.z = rot;
    fixed.push(ob);
    return ob;
  }
  function tube(x, y, z, top, bottom, h, m, seg = 12) {
    let o = make(new T.CylinderGeometry(top, bottom, h, seg), m, x, y, z);
    fixed.push(o);
    return o;
  }
  function ground(x, z, w, d, m, alt = 0.003, parent = arena) {
    let ob = make(plane, m, x, alt, z, parent);
    ob.rotation.x = -PI / 2;
    ob.scale.set(w, d, 1);
    // The floor is also drawn alone: see `drawFrom` in lib/cameras.mjs.
    ob.layers.enable(1);
    return ob;
  }
  // The sun goes round with the scenery, for the boules on the court and the one in hand.
  const suns = [scene, held].map((where) => {
    const sun = new T.Group();
    site.lights(sun);
    where.add(sun);
    return sun;
  });
  const scenery = site.build({
    make, box, tube, ground, material, plain, fixed, arena, plane, texture, bitmap, seeded, redraw, engine, high,
  });
  const fans = createPeople(site, redraw, engine);
  arena.add(fans.mesh);
  // A soft shade at the feet of those who stand: their real shadow is drawn there.
  const soft = plain("#ffffff", { map: texture(bitmap(96, 96, (c) => {
    const g = c.createRadialGradient(48, 48, 2, 48, 48, 48);
    g.addColorStop(0, "#2a1c1ad0");
    g.addColorStop(0.45, "#2a1c1a80");
    g.addColorStop(1, "#2a1c1a00");
    c.fillStyle = g;
    c.fillRect(0, 0, 96, 96);
  })), transparent: true, depthWrite: false });
  const feet = site.people.filter((p) => p.high === undefined).map((p) => ground(p.x + 0.03, p.z - 0.03, 0.78, 0.6, soft, 0.009));
  arena.add(towel(site.towel));
  // Throwing rings already built, by model.
  const hoops = new Map();
  function showRing(id) {
    if (!hoops.has(id)) {
      const hoop = ringModel(id);
      hoop.rotation.x = -PI / 2;
      hoop.position.y = 0.006;
      scene.add(hoop);
      hoops.set(id, hoop);
    }
    hoops.forEach((hoop, key) => (hoop.visible = key === id));
  }
  // Target circle of precision shooting, traced on the ground.
  const aimed = new T.Group();
  for (const [geometry, opacity] of [
    [new T.RingGeometry(targetRing, targetRing + 0.022, 96), 0.95],
    [new T.CircleGeometry(targetRing, 64), 0.13],
  ]) {
    const trace = plain("#fffaf0", { transparent: true, opacity, depthWrite: false });
    make(geometry, trace, 0, 0.006, 0, aimed).rotation.x = -PI / 2;
  }
  aimed.visible = false;
  scene.add(aimed);
  const air = createDust(map, scene, arena);
  const batches = new Map();
  fixed.forEach((o) => {
    o.updateMatrix();
    let geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    geo.applyMatrix4(o.matrix);
    o.removeFromParent();
    if (!batches.has(o.material)) batches.set(o.material, []);
    batches.get(o.material).push(geo);
  });
  batches.forEach((v, m) => {
    make(mergeGeometries(v), m, 0, 0, 0);
    v.forEach((x) => x.dispose());
  });
  // Strength of the blur far away, from 0 to 1. Light: the public stays recognisable.
  const haze = 0.5;
  let picture = high ? createPicture(engine, site.night) : null;
  const earth = high && scenery.court ? groundOf(scenery.court) : null,
    lamps = suns[0].children.filter((l) => l.isDirectionalLight),
    share = lamps.map((l) => (0.72 * l.intensity) / lamps.reduce((all, { intensity }) => all + intensity, 0));
  const envCanvas = bitmap(1024, 512, site.sky);
  const env = texture(envCanvas);
  env.mapping = T.EquirectangularReflectionMapping;
  site.reflect?.(envCanvas, env, redraw);
  const bags = createBags(scene, env);
  // The sun on the boules: the same holes in the leaves as on the ground.
  const daylight = {
    ground: { value: fans.light.ground },
    corner: { value: fans.light.corner },
    gap: { value: fans.light.gap },
    court: { value: new T.Matrix4() },
    sunWay: { value: new T.Vector3(0, 1, 0) },
  };
  // One material per look of boule, made when a player brings it.
  const skins = new Map();
  let engraver = null;
  function skinOf(look, dull = false) {
    const key = skinKey(look) + (dull ? "|dull" : "");
    if (!skins.has(key) && dull) skins.set(key, dulled(skinOf(look)));
    else if (!skins.has(key) && look.no) skins.set(key, numbered(skinOf({ ...look, no: 0 }), look.no));
    else if (!skins.has(key)) {
      // Small at once, then in full from the worker: nothing stops when someone comes in with engraved boules.
      const slow = isSlow(look),
        m = bouleMaterial(look, env, slow ? 256 : 1024, daylight);
      skins.set(key, earth && look.kit !== 3 ? mirrored(m, earth) : m);
      if (slow) (engraver ??= createEngraver()).draw(look, 1024).then((drawn) => drawn && dress(m, drawn));
    }
    return skins.get(key);
  }
  // Its twins (another number of the set, without its shine) carry the same pictures.
  function dress({ map: old }, [map, bumpMap, shine]) {
    bumpMap.colorSpace = shine.colorSpace = T.NoColorSpace;
    for (const m of [...skins.values()].filter((one) => one.map === old)) {
      for (const t of [m.map, m.bumpMap, m.roughnessMap]) t.dispose();
      Object.assign(m, { map, bumpMap, roughnessMap: shine, metalnessMap: shine });
    }
    redraw();
  }
  const jackSkin = skinOf(jackLook({ map }));
  const drop = texture(
    bitmap(96, 96, (c) => {
      let g = c.createRadialGradient(48, 48, 1, 48, 48, 48);
      g.addColorStop(0, "#261626c9");
      g.addColorStop(0.55, "#1c102995");
      g.addColorStop(1, "#25161e00");
      c.fillStyle = g;
      c.fillRect(0, 0, 96, 96);
    }),
  );
  const dropM = plain("#ffffff", {
    map: drop,
    transparent: true,
    depthWrite: false,
  });
  const sunny = site.sun ?? [-0.68, -0.46],
    facing = sunny.map((v) => -v), // the scenery has turned round, and the sun with it
    // Shadow of a boule on the ground, drawn for a radius of 1.
    reach = 1.7 + Math.hypot(...sunny),
    castM = plain("#ffffff", { map: texture(bitmap(128, 128, (c) => castPaint(c, sunny, reach))), transparent: true, depthWrite: false });
  const pool = Array.from({ length: 13 }, () => ({
    ball: make(sphere, jackSkin, 0, 0, 0, scene),
    shadow: ground(0, 0, 1, 1, earth ? shadowPaint(earth, lamps, share) : castM, 0.005, scene),
    ring: ground(0, 0, 1, 1, ringPaint(), 0.015, scene),
  }));
  // Over the shadows, which would darken one side of it only.
  for (const { ring } of pool) {
    ring.renderOrder = 0.5;
    // Its shader places it.
    ring.frustumCulled = false;
  }
  // Under the shadow of the trees, of the boules and under the rings.
  const pits = new T.InstancedMesh(plane.clone(), holePaint(), 48);
  const shapes = new T.InstancedBufferAttribute(new Float32Array(48 * 3), 3);
  pits.geometry.setAttribute("shape", shapes);
  pits.renderOrder = -1;
  pits.frustumCulled = false;
  pits.count = 0;
  scene.add(pits);
  const pit = new T.Object3D();
  // Worn patches, grey with gravel: seen from the circle, where their stones are too small.
  const worn = new T.InstancedMesh(
    plane.clone(),
    plain("#ffffff", { map: texture(high ? bitmap(1024, 1024, gravelPaint) : bitmap(256, 256, (c) => wornPaint(c))), transparent: true, depthWrite: false }),
    Math.max(1, ...Object.values(maps).map((m) => m.ground?.heaps?.count ?? 0)),
  );
  worn.renderOrder = -2;
  worn.frustumCulled = false;
  worn.count = 0;
  scene.add(worn);
  // Stones of the ground, half buried, each with its shadow away from the sun, like the boules.
  const pebble = new T.IcosahedronGeometry(1, 1),
    most = Math.max(mostStones, ...Object.values(maps).map((m) => m.ground?.stones ?? tuning.ground.stones)),
    grit = new T.InstancedMesh(pebble, material("#ffffff", { roughness: 0.95, flatShading: true }), most),
    gritShade = new T.InstancedMesh(plane.clone(), dropM, most);
  for (const m of [grit, gritShade]) {
    m.frustumCulled = false;
    m.count = 0;
    scene.add(m);
  }
  gritShade.renderOrder = -1;
  const greys = ["#a99c8c", "#c9bba6", "#8d8178", "#b79a7e", "#d8cdbb"].map((c) => new T.Color(c));
  const hero = make(sphere, jackSkin, 0, 0, 0, held);
  const previewCam = new T.OrthographicCamera(
    -1.07,
    1.07,
    1.07,
    -1.07,
    0.05,
    12,
  );
  previewCam.position.z = 4;
  engine.autoClear = false;
  // The lines of the throw of the jack.
  const lines = createMarks(figureOf);
  let w, h;
  // Orientation of each boule: it rolls on the ground, and keeps the backspin given by the hand
  // until it lands.
  const spins = new Map(),
    axis = new T.Vector3(),
    turn = new T.Quaternion();
  function spin(p, r) {
    let s = spins.get(p.id);
    // In the hand of a player: it leaves with the turn the hand gives it.
    if (p.q) {
      if (!s) spins.set(p.id, (s = { q: new T.Quaternion() }));
      s.q.copy(p.q);
      s.x = p.x;
      s.z = p.z;
      s.landed = false;
      return s.q;
    }
    if (!s) {
      s = {
        q: new T.Quaternion().setFromEuler(
          // On its side, so that its ribs and its marks are seen from above too.
          new T.Euler(0.9 + 0.35 * Math.sin(p.id * 2.1), p.id * 2.4, 0.6 * Math.sin(p.id)),
        ),
        x: p.x,
        z: p.z,
        landed: p.y < 0.2,
      };
      spins.set(p.id, s);
    }
    const dx = p.x - s.x,
      dz = -(p.z - s.z),
      d = Math.hypot(dx, dz);
    if (p.y < r + 0.002) s.landed = true;
    if (d > 1e-6) {
      axis.set(dz / d, 0, -dx / d);
      s.q.premultiply(turn.setFromAxisAngle(axis, (d / r) * (s.landed ? 1 : -0.12)));
    }
    s.x = p.x;
    s.z = p.z;
    return s.q;
  }
  const lensCam = new T.PerspectiveCamera(lensFov, 1, 0.05, 60);
  // Drift of a shadow for each metre of height, to the right and away from the player.
  let drift = sunny;
  // Puts the boules where they are. `scaleAt`: points per metre at a boule, for the camera to come.
  let place = () => {},
    turned = false,
    nearLine = 0; // of the court, in the three.js world
  // Height of the ground at a spot, from the ring, or null where all of it is level.
  let hill = null;
  const flat = new T.Quaternion(),
    upright = new T.Vector3(0, 1, 0),
    lean = new T.Vector3();
  // Which way is up on the ground at a spot.
  function normalAt(x, z) {
    const d = 0.03;
    return hill ? lean.set((hill(x - d, z) - hill(x + d, z)) / 2 / d, 1, (hill(x, z + d) - hill(x, z - d)) / 2 / d).normalize() : lean.copy(upright);
  }
  // Puts something flat on the ground: at its height, `alt` above it, and lying on its slope. It is a little higher in the
  // bend of a slope, which would swallow its edges.
  function lay(ob, x, alt, z) {
    ob.position.set(x, alt, -z);
    if (!hill) return;
    const up = normalAt(x, z);
    ob.position.y += hill(x, z) + 0.05 * (1 - up.y) + (up.y < 0.9999 ? 0.004 : 0);
    ob.quaternion.premultiply(flat.setFromUnitVectors(upright, up));
  }
  let least = smallest,
    // The player in the ring, once the game asks for him, and how he was last put: see `pose`.
    him = null,
    // Those who wait on the edge of the terrain: see lib/bystanders.js.
    waiting = null,
    stance = null,
    fitted = 0,
    busy = false;
  return {
    // Fetches him. `next`, `spare` and `lite`: see lib/lanceur.js.
    invite(next, spare, lite) {
      engine.shadowMap.enabled = true;
      him = createThrower({ engine, site, env, daylight, lite, next, spare });
      if (sides) waiting = createBystanders({ engine, site, daylight });
      him.load().catch(() => {
        waiting?.dispose();
        him?.dispose();
        him = waiting = null;
      });
    },
    // Fetches the others of the game, by name: see lib/people.mjs.
    gather(names, guests, prints) {
      him?.invite(names);
      him?.groom(guests);
      for (const { team, text } of prints) him?.print(team, text);
    },
    // The part of the ground with words to read now, or null: see lib/masters.js.
    get reads() {
      return scenery.reads?.() ?? null;
    },
    // Whether bringing someone in held up the last picture.
    get busy() {
      return busy;
    },
    // Whether someone can show up at once, and how tall they are next to the usual man.
    has: (name, look) => !!him?.has(name, look),
    size: (name, look) => him?.size(name, look) ?? 1,
    // His next step before he can show up, while nothing is drawn: behind the players who are introduced.
    // `wanted`: the others, for the edge of the terrain.
    rehearse(wanted) {
      if (!him) return;
      picture?.begin();
      if (!him.prepare(cam, false) && wanted) waiting.prepare(him, wanted);
      engine.setRenderTarget(null);
    },
    // Puts `name` in a gesture, and tells where his hands are. `much`: what is left of the pose that `keep` remembers.
    pose(how) {
      const { gesture, t, yaw, team, name, tint, text, much } = (stance = how);
      him.dress(team, name, tint, text, how.look, how.profile?.hand);
      return him.pose(gesture, t, yaw, much, how.profile, how.lean, how.breath, how.free, how.jack);
    },
    keep: () => him.keep(),
    // The graphics card has not finished the pictures it already has.
    full: winding => queue.full(performance.now(), winding),
    // False while the files of the scenery are still on their way.
    get ready() {
      return (scenery.ready?.() ?? true) && (fans.ready?.() ?? true);
    },
    // How much of them has arrived, from 0 to 1.
    get share() {
      return 0.75 * (scenery.share?.() ?? 1) + 0.25 * ((fans.ready?.() ?? true) ? 1 : 0);
    },
    resize(W, H, dpr) {
      w = W;
      h = H;
      engine.setPixelRatio(dpr);
      engine.setSize(w, h, false);
      picture?.resize(w, h, dpr);
    },
    // Back to the usual picture, for a device that can't keep up. What is already on the ground stays.
    simplify() {
      picture?.dispose();
      picture = null;
      engine.setRenderTarget(null);
      // Loaded bodies remain usable while the new target warms up.
      him?.renew(true);
    },
    // `relief`: height of the ground at a spot, or null. `marks`: ring of each boule on the ground, by id. `lens`: the magnifier, or null. `lit`: id of the
    // only boule to keep its shine, or null for all of them.
    render(g, balls, heroInfo, crowd, marks, scaleAt, holes, stones, heaps, lens, floor = smallest, lit = null, relief = null) {
      least = floor;
      hill = relief;
      turned = isTurned(site, g);
      drift = turned ? facing : sunny;
      worn.count = heaps.length;
      heaps.forEach((p, i) => {
        // Each one turned its own way.
        pit.rotation.set(-PI / 2, 0, 2.4 * i);
        lay(pit, p.x, 0.003, p.z);
        pit.scale.set(2.5 * p.r, 2.5 * p.r, 1);
        pit.updateMatrix();
        worn.setMatrixAt(i, pit.matrix);
      });
      worn.instanceMatrix.needsUpdate = true;
      grit.count = gritShade.count = stones.length;
      stones.forEach((p, i) => {
        const scale = scaleAt({ ...p, y: 0 }),
          // Grows with the boules in the distance, to stay in proportion.
          r = p.r * (scale ? Math.max(1, smallest / (scale * radius(0))) : 1);
        pit.position.set(p.x, 0.1 * r + (hill?.(p.x, p.z) ?? 0), -p.z);
        pit.rotation.set(0, p.turn, 0);
        // A big one stands as high as a boule feels it: the player can see what would stop it.
        pit.scale.set(r * 1.15, r * (p.r < tuning.ground.hop.big ? 0.62 : tuning.ground.hop.rise - 0.1), r * 0.88);
        pit.updateMatrix();
        grit.setMatrixAt(i, pit.matrix);
        grit.setColorAt(i, greys[i % greys.length]);
        pit.rotation.set(-PI / 2, 0, 0);
        lay(pit, p.x + 0.5 * drift[0] * r, 0.0045, p.z + 0.5 * drift[1] * r);
        pit.scale.set(r * 3.4, r * 2.7, 1);
        pit.updateMatrix();
        gritShade.setMatrixAt(i, pit.matrix);
      });
      grit.instanceMatrix.needsUpdate = gritShade.instanceMatrix.needsUpdate = true;
      if (grit.instanceColor) grit.instanceColor.needsUpdate = true;
      pits.count = Math.min(48, holes.length);
      holes.slice(-48).forEach((p, i) => {
        const { r, depth, stretch, heading } = holeShape(p),
          scale = scaleAt({ ...p, y: 0 }),
          // Grows with the boules in the distance, to stay in proportion.
          half = r * (scale ? Math.max(1, smallest / (scale * radius(0))) : 1),
          // A long trace starts at the impact and runs forwards.
          ahead = half * (stretch - 1);
        pit.scale.set(2 * half * stretch, 2 * half, 1);
        pit.rotation.set(-PI / 2, 0, heading);
        lay(pit, p.x + ahead * Math.cos(heading), 0.004, p.z + ahead * Math.sin(heading));
        pit.updateMatrix();
        pits.setMatrixAt(i, pit.matrix);
        shapes.setXYZ(i, depth, stretch, heading);
      });
      pits.instanceMatrix.needsUpdate = shapes.needsUpdate = true;
      arena.rotation.y = turned ? PI : 0;
      for (const sun of suns) sun.rotation.y = arena.rotation.y;
      arena.position.set(-g.origin.x, -(hill?.level ?? 0), g.origin.z - (turned ? 15 : 0));
      arena.updateMatrixWorld();
      daylight.court.value.copy(arena.matrixWorld).invert();
      daylight.sunWay.value.set(-drift[0], 1, drift[1]).normalize();
      nearLine = g.origin.z;
      showRing(ringOf(g.rond));
      hoops.forEach((hoop) => {
        hoop.rotation.set(-PI / 2, 0, 0);
        lay(hoop, 0, 0.006, 0);
        if (!hill) return;
        // It does not bend: it rests on what stands highest under it.
        const { x, y, z } = normalAt(0, 0),
          under = Array.from({ length: 24 }, (_, i) => [outer * Math.cos((i * tau) / 24), outer * Math.sin((i * tau) / 24)]);
        hoop.position.y += Math.max(0, ...under.map(([a, b]) => hill(a, b) + (a * x - b * z) / y));
      });
      bags.place(bagSpots(g), lay, drift);
      aimed.visible = !!g.tir;
      if (g.tir) aimed.position.set(g.tir.spot.x, 0, -g.tir.spot.z);
      // Ready before the first throw, which must not stutter.
      skinOf(jackLook(g));
      g.players.forEach((p, player) => p && skinOf(lookOf(g, { k: p.kit, player })));
      // They reflect what stands around them.
      for (const skin of skins.values()) skin.envMapRotation.y = arena.rotation.y;
      if (earth) {
        earth.uniforms.toCourt.value.copy(arena.matrixWorld).invert();
      }
      for (const id of spins.keys())
        if (!balls.some((p) => p.id === id)) spins.delete(id);
      place = (scaleAt, near) => pool.forEach(({ ball, shadow, ring }, i) => {
        const p = balls[i];
        // The magnifier shows the ground, without the one in the ring nor what he holds.
        ball.visible = !!p && !(near && p.q);
        // In a hand, it is part of the shadow of the player.
        shadow.visible = !!p && !p.q;
        const mark = p && marks.get(p.id);
        ring.visible = !!mark;
        if (!p) return;
        const real = radius(p.k),
          scale = scaleAt(p),
          r = drawnRadius(p, scale, least, balls);
        ball.material = skinOf(lookOf(g, p), lit != null && p.k !== 3 && p.id !== lit);
        ball.scale.setScalar(r);
        // Held in a hand, it is already where the hand is.
        const low = p.q || !hill ? 0 : hill(p.x, p.z);
        ball.position.set(p.x, low + p.y + r - real, -p.z);
        ball.quaternion.copy(spin(p, real));
        // The drawing already holds the drift of a boule at rest.
        const high = Math.max(0, p.y - real);
        shadow.scale.set(2 * r * reach, 2 * r * reach, 1);
        shadow.rotation.set(-PI / 2, 0, turned ? PI : 0);
        lay(shadow, p.x + high * drift[0], 0.005, p.z + high * drift[1]);
        if (earth) {
          const u = shadow.material.uniforms,
            wide = 9 * r + 3.6 * p.y;
          shadow.position.set(p.x, 0.005, -p.z);
          shadow.scale.set(wide, wide, 1);
          shadow.rotation.set(-PI / 2, 0, 0);
          u.heart.value.set(ball.position.x, ball.position.y, ball.position.z, r);
          lamps.forEach((l, k) => u.ways.value[k].copy(l.position).applyQuaternion(suns[0].quaternion).normalize());
        }
        // From above, the boules drawn larger than they are would cover a jack that lies against them: it comes over
        // them, straight towards the camera, so that it stays at its place on the screen.
        if (p.k === 3 && least === smallestInPlan && scale) {
          const wide = Math.max(radius(0), least / scale),
            rise = Math.min(2 * wide, 6 * (wide - radius(0)));
          ball.position.lerp(cam.position, rise / Math.max(1, cam.position.y - ball.position.y));
        }
        if (!mark) return;
        const u = ring.material.uniforms,
          inner = r + mark.away / scale;
        u.inner.value = inner;
        u.outer.value = inner + mark.width / scale;
        u.edge.value = 0.9 / scale;
        u.extent.value = u.outer.value + 3 / scale;
        u.heart.value.copy(ball.position);
        u.foot.value.set(p.x, low + 0.015, -p.z);
        u.lean.value.copy(normalAt(p.x, p.z));
        u.color.value.set(mark.color);
        u.alpha.value = mark.alpha ?? 1;
      });
      place(scaleAt);
      this.refresh(g, heroInfo, crowd, lens, scaleAt);
    },
    // A boule lands, at `now` in seconds: see lib/dust.js.
    raise: (s, zone, ...rest) => air.raise({ ...s, low: hill?.(s.x, s.z) ?? 0 }, zone, ...rest),
    // The lines of 6 and 10 m for the next pictures, or null: see lib/marks.js.
    measure(zone) {
      lines.set(zone, `${figureSize()}:${document.fonts?.check(`900 14px ${figureFont}`)}`);
    },
    // `moved`: the boules in the hands of the player have, and nothing else.
    refresh(g, heroInfo, crowd, lens, scaleAt, moved = false) {
      if (moved) place(scaleAt);
      const { x, z } = crowd.target;
      // The camera and scenery are fixed between the two stops.
      if (!moved || !crowd.gauging) {
        scenery.update?.({ g, mood: crowd, rolling: crowd.rolling, time: crowd.time, calm: crowd.calm, plan: crowd.plan, turned, eye: cam.position, yaw: -cam.rotation.y, pitch: -cam.rotation.x, now: crowd.now, gauging: crowd.gauging, entry: crowd.entry, wide: crowd.wide, aim: crowd.aim });
        air.update({ ...crowd, turned });
        // From straight above, their portraits would lie on their backs.
        fans.mesh.visible = !crowd.plan;
        for (const shade of feet) shade.visible = !crowd.plan;
        if (!crowd.plan) fans.update(cam, turned ? { ...crowd, target: { x: -x, z: 15 - z } } : crowd);
      }
      picture?.begin();
      // Everything that is drawn elsewhere comes first: a phone draws the picture in one go.
      const shown = crowd.player && { ...crowd.player, turn: arena.rotation.y, held: crowd.player.t < 0, dark: scenery.dark?.() };
      // The others get ready out of sight, less often while someone is there, who then takes his place back.
      const later = crowd.gauging || crowd.rolling || (shown && crowd.now < fitted + 0.03);
      busy = !!him?.prepare(cam, later);
      if (him && !busy && !later && crowd.edge) busy = waiting.prepare(him, crowd.edge.wanted);
      if (busy && shown) {
        fitted = crowd.now;
        this.pose(stance);
      }
      if (shown) him.shade(shown);
      const edge = him && crowd.edge ? crowd.sidelines.figures(() => waiting.place(crowd.edge.people, { time: crowd.time, steady: crowd.steady, turn: arena.rotation.y, dark: scenery.dark?.(), heightAt: (x, z) => hill?.(x, z) ?? 0 })) : [];
      picture?.begin();
      engine.setViewport(0, 0, w, h);
      engine.clear();
      cam.updateProjectionMatrix();
      const back = nearLine + behind;
      drawFrom(engine, scene, cam, back);
      if (edge.length) him.company(cam, edge, { turn: arena.rotation.y, dark: scenery.dark?.() });
      if (shown) him.draw(cam, shown);
      picture?.seen(cam);
      cam.updateProjectionMatrix();
      if (lens) {
        const { x, y, w: wide, h: tall, view } = lens;
        lensCam.fov = view.fov;
        lensCam.aspect = wide / tall;
        lensCam.updateProjectionMatrix();
        lensCam.position.set(view.x, view.y, -view.z);
        lensCam.rotation.set(-view.pitch, -view.yaw, 0, "YXZ");
        lensCam.updateMatrixWorld();
        // Closer than the main view, so the boules get their real size back here.
        place(() => tall / 2 / Math.tan((view.fov * PI) / 360) / view.far, true);
        // The crowd is out of sight here, no need to draw it twice.
        fans.mesh.visible = false;
        air.hide();
        engine.setViewport(x, h - y - tall, wide, tall);
        engine.setScissor(x, h - y - tall, wide, tall);
        engine.setScissorTest(true);
        engine.clear();
        // It looks from the same place as the game: a flag behind the player would fill it.
        scenery.magnified?.(true);
        drawFrom(engine, scene, lensCam, back);
        scenery.magnified?.(false);
        engine.setScissorTest(false);
        fans.mesh.visible = !crowd.plan;
        place(scaleAt);
      }
      if (heroInfo) {
        const { x, y, d, k } = heroInfo;
        hero.material = skinOf(lookOf(g, { k, player: g.turn }));
        hero.rotation.set(0.01, k === 3 ? 0 : PI, -0.04);
        engine.setViewport(x - d / 2, h - y - d / 2, d, d);
        engine.clearDepth();
        engine.render(held, previewCam);
      }
      picture?.end(
        cam,
        [lens, heroInfo && { x: heroInfo.x - heroInfo.d / 2, y: heroInfo.y - heroInfo.d / 2, w: heroInfo.d, h: heroInfo.d }],
        haze * (crowd.plan ? 0 : crowd.ground || crowd.near ? 1 : crowd.rolling ? 0.6 : 0.25),
        Math.max(1.5, Math.hypot(cam.position.x - x + g.origin.x, cam.position.y, cam.position.z + z - g.origin.z)),
        crowd.calm ? 0 : crowd.time,
      );
      lines.draw(engine, cam, w, h);
      queue.sent(performance.now());
      show();
    },
    dispose() {
      engraver?.dispose();
      const items = new Set();
      for (let tree of [scene, held])
        tree.traverse((o) => {
          if (o.isInstancedMesh) items.add(o);
          if (o.geometry) items.add(o.geometry);
          if (o.material) items.add(o.material);
        });
      for (let m of [...items, ...skins.values()]) {
        for (const t of [m.map, m.bumpMap, m.roughnessMap]) t?.dispose();
        for (const u of Object.values(m.uniforms ?? {})) u.value?.dispose?.();
        m.dispose();
      }
      picture?.dispose();
      waiting?.dispose();
      him?.dispose();
      fans.dispose?.();
      air.dispose();
      lines.dispose();
      env.dispose();
      engine.dispose();
    },
  };
}

// Shadow of a boule of radius 1 resting on the ground: black where it touches, then stretched away
// from the sun. `drift`: how far it goes for each unit of height. `reach`: half width of the picture.
function castPaint(c, drift, reach) {
  const unit = 64 / reach,
    long = Math.hypot(...drift);
  c.translate(64, 64);
  c.scale(unit, unit);
  c.rotate(Math.atan2(-drift[1], drift[0]));
  const spot = (x, wide, stops) => {
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    for (const [at, alpha] of stops) g.addColorStop(at, `rgb(24 14 26 / ${alpha})`);
    c.save();
    c.translate(x, 0);
    c.scale(wide * 1.12, 1.12);
    c.fillStyle = g;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  };
  spot(long, Math.hypot(1, long), [[0, 0.66], [0.72, 0.6], [1, 0]]);
  spot(0, 1.35, [[0, 0.8], [0.6, 0.6], [1, 0]]);
}
// Ring around a boule, painted on the ground so that the boules hide it, never the other way round. From wherever it is
// seen, it follows the outline of the boule and touches it: around its foot, or with some ground left in between, the
// boule looked off its middle, all the more as its underside takes the tone of the ground.
// Sizes are in metres, from the middle of the boule, `heart`.
const ringShape = `
  uniform vec3 heart;
  // The axes of the picture at the boule.
  void seen(out vec3 sight, out vec3 side, out vec3 up) {
    sight = normalize(heart - cameraPosition);
    side = normalize(cross(sight, vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1])));
    up = cross(side, sight);
  }`;
function ringPaint() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      extent: { value: 1 },
      heart: { value: new T.Vector3() },
      // A spot of the ground under it, and which way is up there.
      foot: { value: new T.Vector3() },
      lean: { value: new T.Vector3(0, 1, 0) },
      inner: { value: 0 },
      outer: { value: 0 },
      edge: { value: 0 },
      alpha: { value: 1 },
      color: { value: new T.Color() },
    },
    vertexShader: `
      uniform float extent;
      uniform vec3 foot, lean;
      varying vec3 at;
      ${ringShape}
      void main() {
        vec3 sight, side, up;
        seen(sight, side, up);
        // A frame around it, thrown on the ground along the sight.
        vec3 way = heart + 2.0 * extent * position.x * side + 2.0 * extent * position.y * up - cameraPosition;
        at = cameraPosition + way * dot(cameraPosition - foot, lean) / max(-dot(way, lean), 0.001);
        gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
      }`,
    fragmentShader: `
      uniform float inner, outer, edge, alpha;
      uniform vec3 color;
      varying vec3 at;
      ${ringShape}
      void main() {
        vec3 sight, side, up;
        seen(sight, side, up);
        // Where this point is seen, on the picture at the boule.
        vec3 way = at - cameraPosition;
        way *= distance(heart, cameraPosition) / dot(way, sight);
        float d = length(vec2(dot(way, side), dot(way, up))), soft = fwidth(d);
        float whole = (1.0 - smoothstep(outer + edge - soft, outer + edge, d));
        float band = smoothstep(inner - soft, inner, d) * (1.0 - smoothstep(outer - soft, outer, d));
        if (whole < 0.01) discard;
        // A dark hairline on both sides keeps the color apart from the boule, and from a ground of the same tone.
        gl_FragColor = vec4(mix(vec3(0.02, 0.03, 0.08), color, band), alpha * whole * mix(0.7, 0.95, band));
        #include <colorspace_fragment>
      }`,
  });
}
// Top view of a worn patch: grey dust with a ragged edge, strewn with gravel.
// `gravel`: how many small stones.
function wornPaint(c, gravel = 900) {
  for (const [x, y, r] of [
    [128, 128, 96], [84, 96, 66], [170, 88, 62], [178, 158, 66], [104, 176, 64], [58, 146, 44], [138, 52, 42], [206, 118, 40],
  ]) {
    const haze = c.createRadialGradient(x, y, r * 0.2, x, y, r);
    haze.addColorStop(0, "#8f867b78");
    haze.addColorStop(0.6, "#91887c50");
    haze.addColorStop(1, "#978e8200");
    c.fillStyle = haze;
    c.fillRect(0, 0, 256, 256);
  }
  // Always the same drawing. The golden angle spreads the gravel evenly.
  for (let i = 0; i < gravel; i++) {
    const away = 118 * Math.sqrt(i / 900),
      x = 128 + away * Math.cos(2.39996 * i) + 3 * Math.sin(i * 7.3),
      y = 128 + away * Math.sin(2.39996 * i) + 3 * Math.cos(i * 4.1),
      size = 0.9 + 1.1 * Math.abs(Math.sin(i * 12.9));
    c.globalAlpha = 0.85 * (1 - (away / 122) ** 3);
    c.fillStyle = "#4d474666";
    c.fillRect(x + 0.6, y + 0.8, 2 * size, 1.6 * size);
    c.fillStyle = ["#cfc7ba", "#a59c90", "#7d756c", "#ddd5c7"][i % 4];
    c.fillRect(x, y, 2 * size, 1.5 * size);
  }
  c.globalAlpha = 1;
}

// The same patch for the high picture: stones of all shapes, lit from the right, each with its shadow.
function gravelPaint(c) {
  c.save();
  c.scale(4, 4);
  wornPaint(c, 0);
  c.restore();
  const random = seeded(11);
  for (let i = 0; i < 5200; i++) {
    const away = 480 * Math.sqrt(random()),
      angle = tau * random(),
      x = 512 + away * Math.cos(angle),
      y = 512 + away * Math.sin(angle),
      // Many small ones, a few large ones.
      size = 1.6 + 6.5 * random() ** 5 + 1.6 * random(),
      flat = 0.6 + 0.4 * random(),
      lean = PI * random();
    c.globalAlpha = 0.95 * (1 - (away / 490) ** 3) * (0.55 + 0.45 * random());
    c.fillStyle = "#5b4c3f";
    c.beginPath();
    c.ellipse(x - 0.35 * size, y - 0.3 * size, size, size * flat, lean, 0, tau);
    c.fill();
    const [light, middle, dark] = [["#e3d8c6", "#b9ab98", "#7f7365"], ["#c4b9ab", "#978b7e", "#62594f"], ["#d9c3a2", "#ab9274", "#735f4a"], ["#aaa29a", "#7b746d", "#4d4843"]][Math.floor(4 * random())],
      shine = c.createLinearGradient(x + 0.8 * size, y + 0.7 * size, x - 0.8 * size, y - 0.7 * size);
    shine.addColorStop(0, light);
    shine.addColorStop(0.5, middle);
    shine.addColorStop(1, dark);
    c.fillStyle = shine;
    c.beginPath();
    c.ellipse(x, y, size, size * flat, lean, 0, tau);
    c.fill();
  }
  c.globalAlpha = 1;
}

// Print left by a boule: gravel pressed down, barely hollow, with a faint rim. The sun comes from the
// right, at the far end, as for the shadow of the boules. Keep the shading low: with more contrast,
// the print looks as deep as a crater. No outline and no team color, so that it is never taken for a
// boule or for the aim.
function holePaint() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute vec3 shape;
      varying vec2 at;
      varying float seed;
      varying vec3 form;
      void main() {
        at = position.xy * 2.0;
        form = shape;
        seed = instanceMatrix[3].x * 37.0 + instanceMatrix[3].z * 91.0;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec2 at;
      varying float seed;
      varying vec3 form;
      void main() {
        float angle = atan(at.y, at.x),
          d = length(at) * (1.08 + 0.06 * sin(angle * 3.0 + seed) + 0.04 * sin(angle * 7.0 + seed * 1.7));
        if (d > 1.0) discard;
        // Way out of the print, first along the throw, then on the ground.
        vec2 out1 = vec2(at.x / form.y, at.y) / max(length(vec2(at.x / form.y, at.y)), 0.001);
        float c = cos(form.z), s = sin(form.z),
          side = dot(vec2(c * out1.x - s * out1.y, s * out1.x + c * out1.y), vec2(0.83, 0.56));
        float bowl = 1.0 - smoothstep(0.4, 0.76, d),
          rim = smoothstep(0.52, 0.74, d) * (1.0 - smoothstep(0.74, 1.0, d));
        // Below 0: in the shade. Above 0: in the light.
        float light = bowl * (-0.36 - 0.1 * side * smoothstep(0.0, 0.5, d)) + rim * (0.1 + 0.2 * side);
        // A scrape fades out forwards, as the boule leaves the ground.
        light *= 1.0 - 0.55 * min(1.0, form.y - 1.0) * smoothstep(-0.3, 0.9, at.x);
        gl_FragColor = vec4(light < 0.0 ? vec3(0.055, 0.024, 0.014) : vec3(1.0, 0.86, 0.62), abs(light) * form.x);
        #include <colorspace_fragment>
      }`,
  });
}

function circle(c, x, y, r, fill, line, width = 2) {
  if (!(r > 0 && Number.isFinite(x + y + r))) return;
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (line) {
    c.lineWidth = width;
    c.strokeStyle = line;
    c.stroke();
  }
}
function softBall(c, x, y, r, look) {
  const { kit: k } = look,
    [palette, ink] = softColors(look);
  let g = c.createLinearGradient(x, y - r, x, y + r);
  [0, 0.32, 0.49, 0.59, 1].forEach((a, i) => g.addColorStop(a, palette[i]));
  circle(c, x, y, r, g, "#392c38", 1);
  c.save();
  c.clip();
  c.translate(x, y);
  c.rotate(-0.25);
  let dark = c.createRadialGradient(-r * 0.34, -r * 0.51, 0, 0, 0, r);
  // The jack is painted wood: no shine.
  dark.addColorStop(0, k === 3 ? "#fff3" : "#fffa");
  dark.addColorStop(0.24, "#fff0");
  dark.addColorStop(0.82, "#11224142");
  dark.addColorStop(1, "#1122379c");
  circle(c, 0, 0, r, dark);
  if (k === 0) circle(c, 0, 0, r * 0.7, null, "#313742", r * 0.04);
  if (k !== 3 && r > 17) {
    const size = (r * 0.9) / logo.width;
    c.save();
    c.scale(size, size);
    c.translate(-logo.width / 2, -logo.height / 2);
    c.fillStyle = ink;
    c.fill(new Path2D(logo.path), "evenodd");
    c.restore();
  }
  if (k !== 3) circle(c, -0.36 * r, -0.56 * r, 0.103 * r, "#fff9");
  c.restore();
}
// The same world and perspective camera are used if the browser lacks a WebGL context.
function software(canvas, project, redraw, { supporters, night }) {
  const c = canvas.getContext("2d");
  let w, h, dpr;
  const fans = createFlatCrowd(supporters, redraw);
  const sand = new Image();
  sand.onload = redraw;
  sand.src = "/sand.webp";
  function poly(pts, color, stroke = false, lw = 2) {
    c.beginPath();
    for (let p of pts) {
      let q = project(...p);
      c.lineTo(q.x, q.y);
    }
    if (stroke) {
      c.strokeStyle = color;
      c.lineWidth = lw;
      c.stroke();
    } else {
      c.closePath();
      c.fillStyle = color;
      c.fill();
    }
  }
  return {
    resize(W, H, R) {
      w = W;
      h = H;
      dpr = R;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
    },
    render(g, balls, hero, crowd, marks, scaleAt, holes, stones, heaps) {
      const b = bounds(g.origin),
        far = b.far;
      let edge = project(0, 0, far + 0.7).y;
      c.clearRect(0, 0, w, h);
      c.fillStyle = night ? "#b9ad98" : "#e7b77b";
      c.fillRect(0, edge, w, h);
      if (sand.naturalWidth) {
        let size = Math.max(225, h * 0.72);
        for (let i = 0; i < w; i += size)
          for (let j = Math.min(0, edge); j < h; j += size) {
            if (j + size < edge) continue;
            let cut = clamp((edge - j) / size, 0, 0.999);
            c.drawImage(
              sand,
              0,
              cut * sand.height,
              sand.width,
              sand.height * (1 - cut),
              i,
              j + cut * size,
              size,
              (1 - cut) * size,
            );
          }
      }
      poly(
        [
          [-22, 0.3, far + 0.7],
          [22, 0.3, far + 0.7],
          [22, 0, far + 0.7],
          [-22, 0, far + 0.7],
        ],
        night ? "#2a3fb4" : "#d0a578",
      );
      poly(
        [
          [-22, 0.33, far + 0.7],
          [22, 0.33, far + 0.7],
        ],
        night ? "#5d70dd" : "#ffdfab",
        true,
        6,
      );
      for (let x of [b.left, b.right]) {
        const s = x === b.left ? -1 : 1,
          z = far - 4;
        poly(
          [
            [x, 0, far],
            [x, 0, b.near],
          ],
          "#fff4d7",
          true,
        );
        poly(
          [
            [x + s * 0.55, 0, far],
            [x + s * 0.55, 0.18, far],
            [x + s * 0.55, 0.18, b.near],
            [x + s * 0.55, 0, b.near],
          ],
          night ? "#2a3fb4" : "#aa6735",
        );
        poly(
          [
            [x + s * 0.55, 0.18, far],
            [x + s * 0.55, 0.18, b.near],
          ],
          night ? "#5d70dd" : "#efbb77",
          true,
          7,
        );
        if (night) continue;
        let a = x + s * 1.68;
        poly(
          [
            [a, 0, z],
            [a, 2.52, z],
          ],
          "#fff5e5",
          true,
          5,
        );
        for (let i = 0; i < 8; i++)
          poly(
            [
              [a, 2.55, z],
              [a - 1.28 + i * 0.32, 2, z],
              [a - 1.28 + (i + 1) * 0.32, 2, z],
            ],
            i % 2 ? "#fff3d4" : s > 0 ? "#ffbf02" : "#057fc5",
          );
      }
      poly(
        [
          [b.left, 0, far],
          [b.right, 0, far],
        ],
        "#fff7cf",
        true,
      );
      if (g.tir)
        poly(
          Array.from({ length: 49 }, (_, i) => [
            g.tir.spot.x + targetRing * Math.cos((i * tau) / 48),
            0,
            g.tir.spot.z + targetRing * Math.sin((i * tau) / 48),
          ]),
          "#fffaf0",
          true,
          3,
        );
      for (const p of holes) {
        const { r, depth, stretch, heading } = holeShape(p),
          cos = Math.cos(heading),
          sin = Math.sin(heading);
        poly(
          Array.from({ length: 24 }, (_, i) => {
            const along = 0.7 * r * (stretch * Math.cos((i * tau) / 24) + stretch - 1),
              aside = 0.7 * r * Math.sin((i * tau) / 24);
            return [p.x + along * cos - aside * sin, 0, p.z + along * sin + aside * cos];
          }),
          `rgba(66, 36, 24, ${0.28 * depth})`,
        );
      }
      for (const p of heaps)
        poly(
          Array.from({ length: 32 }, (_, i) => [p.x + p.r * Math.cos((i * tau) / 32), 0, p.z + p.r * Math.sin((i * tau) / 32)]),
          "#8f867b66",
        );
      for (const { x, z, r } of stones) {
        const q = project(x, 0, z);
        circle(c, q.x, q.y, r * q.scale, "#a3937f", "#5b443566", 1);
      }
      fans(c, project, g.origin, crowd);
      for (let p of balls.slice().sort((a, b) => b.z - a.z)) {
        let q = project(p.x, p.y, p.z),
          s = project(p.x - 0.6 * p.y, 0, p.z),
          r = radius(p.k) * q.scale;
        c.fillStyle = "#381d1866";
        c.beginPath();
        c.ellipse(s.x, s.y, r * 1.5, r * 0.58, -0.16, 0, tau);
        c.fill();
        softBall(c, q.x, q.y, r, lookOf(g, p));
      }
      if (hero) softBall(c, hero.x, hero.y, 0.46 * hero.d, lookOf(g, { k: hero.k, player: g.turn }));
    },
    dispose() {},
  };
}
// The scenery of some maps goes round with the teams: every other mène shows its other end.
// Precision shooting stays at one end: its rounds are only shots.
const isTurned = (site, g) => !!site.turns && !g.tir && g.round % 2 === 0;
// `map`: a key of `maps` in lib/maps.mjs. A final is filmed as on television.
// `onCloser`: told when the closer look starts and ends. `onReading`: the same while the camera reads the words of the floor.
export function createCourt(canvas, hud, back, finish, map = "port", onCloser = () => {}, onReading = () => {}, gestureId = new URLSearchParams(globalThis.location?.search).get("geste"), pointId = "", metrics = null) {
  let profile = profileOf(gestureId), aerial = profile?.hand === "left", pointer = pointerOf(pointId, profile);
  // What he does of his own in `gesture`, and how high his head is while he waits.
  const styleIn = (gesture, drill, jack) => (gesture === "pointe" ? pointer : styleOf(profile, drill, jack)),
    headIn = (gesture) => (gesture === "pointe" && pointer?.head) || gestures[gesture].head;
  // How the camera frames whoever plays: some opponents of a tournament stand to point.
  const frameOf = (g, who, gesture) => (gesture === "pointe" && dressOf(g, who).look?.motion?.pointe?.head ? "tire" : gesture);
  const site = sites[mapOf(map)],
    // The entrance of the players, in the dark, takes longer. Not when the device asks for fewer movements.
    openingTime = (!matchMedia("(prefers-reduced-motion: reduce)").matches && site.intro) || timing.opening,
    { televised } = maps[mapOf(map)];
  const c = hud.getContext("2d");
  const cam = new T.PerspectiveCamera(usualFov, 1, 0.05, 160),
    v = new T.Vector3(),
    ray = new T.Raycaster();
  let W,
    H,
    dpr,
    state,
    dirty = true,
    raf = 0,
    flight = null,
    played = -1,
    over = -Infinity, // when a throw has ended, until the page answers: see `conclude`
    view = 0,
    lastAt = 0,
    disposed = false,
    returning = false,
    // On television: camera on air, end of the wide view that opens a mène, reaction of the crowd.
    cut = "play",
    opening = 0,
    heralded = 0, // when the opening view of a hall ends, once its air has started
    patience = 0, // until when the opening view waits for the scenery
    // The players are being introduced in front of the court: pictures drawn since everything is there.
    covered = true,
    warm = 0,
    // End of the look at the throwing ring, at the start of a mène.
    ringUntil = 0,
    round = -1,
    mood = null,
    press = 0, // how far the camera has drawn in: see `drawIn`
    pressedAt = 0,
    lastHero = null,
    lastLens = null,
    tagSpot = -1,
    // The marks of the throw of the jack: the throw they are for, how long the player has had them in sight (ms), the last
    // picture that counted, or 0 when the time stands still, and the call for the picture where they start to go.
    zoneMarks = { key: "", seen: 0, at: 0, wake: 0 },
    // The same for what the game shows by itself on the ground, and whether the player was already looking closer.
    aids = { key: "", seen: 0, at: 0, wake: 0 },
    wasClose = false,
    // The camera over the words of the floor: how far on its way, from 0 to 1, the time of the last picture, which part of the
    // ground, and whether the player wants to play at once.
    readAt = { u: 0, at: 0, plate: null, hurry: false, told: false },
    hopping = createHop(),
    // Time of the last picture, or 0 when the drawing had stopped. A device that can't keep up draws
    // fewer pixels from then on, and its scenery stands still while a gauge runs.
    lastIdle = -Infinity,
    drawnAt = 0,
    slow = false,
    gauging = false,
    // While a gauge of a shot runs: the camera is at his shoulder.
    preparing = null;
  const sidelines = sidelineClock();
  const quality = createQuality();
  const sides = showSideline(navigator, window.screen, matchMedia("(pointer: coarse)").matches);
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // The player in the ring (lib/lanceur.js), seen whoever plays. `player`: where he is in his gesture on the last picture, or
  // null when he is not in it. `hindered`: a chore held up the
  // last picture.
  let player = null,
    asked = false,
    guests = null, // the seats of the game whose people have been sent for
    // The others, on the edge of the terrain (lib/sideline.mjs), and whether this device has room for them. `onStage`: the seat
    // of the one that the picture shows in the ring, or -1. `edgeAt`: when they last moved, in seconds.
    party = sides ? createParty() : null,
    onStage = -1,
    edgeAt = 0,
    shownEdge = [],
    masked = { key: "", seats: new Set() },
    dressing = { of: null, key: "", list: [] },
    hindered = false,
    // One's own player while one aims: see `ready`. `loose`: the strength of the jack that has just been let go, and when.
    mine = null,
    loose = { power: 0, at: -Infinity },
    // The boules of the last picture, those in his hands included.
    lastSeen = [],
    // The moment that belongs to him on this picture, whoever plays: see `honour`.
    star = null,
    hailed = 0;
  const edge = sides ? createSideline() : null;
  // How each player is dressed, for lib/bystanders.js: made again when one of them changes.
  function wantedNow(g) {
    const key = `${g.round}|${g.phase}`;
    if (dressing.of !== g.players || dressing.key !== key) dressing = { of: g.players, key, list: g.players.flatMap((p, seat) => (p ? [{ seat, team: seat % 2, ...dressOf(g, seat) }] : [])) };
    return dressing.list;
  }
  // Those who wait for their turn, at this moment. Null when the game does not show them. Nobody stands in front of a boule, of
  // the jack, of where one aims or of whoever throws: they stay out of the picture until the next view.
  function edgeNow(now, balls, plan) {
    const { g, aim } = state;
    shownEdge = [];
    // Alone in training, nobody waits.
    if (!staged(g) || g.drill || !party.here || plan || (!isLive(g) && g.phase !== "end" && g.phase !== "won")) return null;
    const time = sidelines.time(now) / 1000,
      over = !isLive(g) && !flight,
      thrown = flight && now >= flight.start ? balls?.find((p) => p.id === flight.move.id) : null,
      // Whoever has just thrown stays in the ring as long as the view shows it, and in a challenge.
      ring = [flight ? flight.move.actor : over && !isLaidOut(g) && cut !== "play" ? -1 : standing(g), onStage],
      people = edge.step({ g, dt: time - edgeAt, ring, ball: thrown, flying: !!flight, over }),
      key = `${cut}|${g.seq}|${!!flight}|${over}|${turn.view ?? ""}`,
      from = { x: cam.position.x, y: cam.position.y, z: -cam.position.z },
      spots = [...(balls ?? onGround(g)).filter((p) => !p.out && !p.q), ...(state.canPlay && aim && !aim.idle ? [{ x: aim.x, y: 0, z: aim.z }] : []), ...(player ? [{ x: 0, y: 0.1, z: 0 }, { x: 0, y: 1.6, z: 0 }] : [])];
    edgeAt = time;
    if (masked.key !== key) masked = { key, seats: new Set() };
    for (const p of people) if (masks(from, p, spots)) masked.seats.add(p.seat);
    shownEdge = people.filter((p) => !masked.seats.has(p.seat));
    return { people: people.map((p) => Object.assign(p, { hidden: masked.seats.has(p.seat) })), wanted: wantedNow(g) };
  }
  // Work for the coming pictures, a little at a time: never while a boule flies or a gauge runs.
  const chores = [];
  // Height of the ground at a spot, from the ring. Null on a level terrain, and without WebGL, which draws none.
  let relief = null;
  const heightAt = (x, z) => (relief ? relief(x, z) : 0),
    onLens = (lens, p) => inLens(lens, { ...p, y: (p.y ?? 0) + heightAt(p.x, p.z) });
  // `y` is measured from the ground at that spot.
  const project = (x, y, z) => {
    v.set(x, y + heightAt(x, z), -z).applyMatrix4(cam.matrixWorldInverse);
    const m = cam.projectionMatrix.elements;
    // Behind the camera. The fallback without WebGL draws lines that start there.
    if ((televised || cut === "player" || cut === "own" || cut === "result" || cut === "slow" || cut === "above" || cut === "back" || cut === "face" || cut === "corner") && gl && v.z > -0.05) return { x: -1e5, y: -1e5, scale: 0 };
    const scale =
      (0.5 * H * m[5]) / Math.max(0.05, -v.z);
    // `m[8]` and `m[9]`: the closer look is not in the middle of the picture.
    return { x: v.x * scale + W * 0.5 * (1 - m[8]), y: H * 0.5 * (1 + m[9]) - v.y * scale, scale };
  };
  // The closer look (lib/closer.mjs): the part of the picture on screen, the one it goes to, and the situation it is for.
  let part = whole,
    wanted = whole,
    partFor = "",
    partAt = 0,
    told = false;
  const situation = () => `${state.g.id}:${state.g.seq}:${state.g.turn}:${state.g.phase}:${!!state.zoom}`;
  function crop() {
    if (isWhole(part)) cam.clearViewOffset();
    else cam.setViewOffset(W, H, part.x * W, part.y * H, part.w * W, part.w * H);
  }
  function widen(cutTo = false) {
    wanted = whole;
    if (cutTo || calm) part = whole;
  }
  // One step of the way, before a picture. The usual view comes back for the next throw, and for another situation.
  function approach(now) {
    if (flight || opening || partFor !== situation()) widen();
    part = towards(part, wanted, clamp((now - partAt) / 1000, 0.001, 0.05));
    partAt = now;
    crop();
    if (told === isWhole(wanted)) onCloser((told = !told));
  }
  // Strengths of the jack last drawn, with their time.
  let seenRuns = [];
  // One more picture to come, never two: what `frame` calls may have asked for it already.
  const again = () => {
      if (!raf && !disposed) raf = nextPicture(frame);
    },
    redraw = () => {
      dirty = true;
      again();
    };
  // The high picture, where the place is made for it. `pc-rendu` forces one or the other, for a trial.
  const wish = chosen("rendu");
  let high = !!site.high && (wish ? wish === "haute" : powerful(navigator) && rested(chosen("rendu-lent") ?? 0, Date.now()));
  const target = openScreen(canvas, { alpha: true, antialias: true, powerPreference: "high-performance" }),
    { gl } = target;
  const stopTrace = traceTerrain(target.canvas);
  const lostContext = () => metrics?.current?.lost();
  if (gl && metrics) target.canvas.addEventListener("webglcontextlost", lostContext);
  const render = gl
    ? model(target, cam, redraw, site, mapOf(map), high, sides)
    : software(canvas, project, redraw, site);
  function resize() {
    W = hud.clientWidth || 1;
    H = hud.clientHeight || 1;
    const wide = W > 1550 ? sharpness.wide : Infinity,
      screen = devicePixelRatio || 1;
    dpr = Math.min(screen, sharpness.hud, wide);
    hud.width = W * dpr;
    hud.height = H * dpr;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    render.resize(W, H, quality.ratio(W, H, Math.min(screen, high ? sharpness.high : sharpness.scene, wide)));
    widen(true);
    cam.clearViewOffset();
    cam.aspect = W / H;
    cam.updateProjectionMatrix();
    redraw();
  }
  const obs = new ResizeObserver(resize);
  obs.observe(hud);
  resize();
  function drawRing(x, z, r, color, weight = 2, fill = null) {
    // Enough sides to look round in the closer look too.
    const sides = isWhole(part) ? 44 : 120;
    c.beginPath();
    for (let i = 0; i <= sides; i++) {
      const p = project(
        x + r * Math.cos((i * tau) / sides),
        0.005,
        z + r * Math.sin((i * tau) / sides),
      );
      c.lineTo(p.x, p.y);
    }
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    c.strokeStyle = color;
    c.lineWidth = weight;
    c.stroke();
  }
  // Where a pointed boule lands, or what a shot aims at: a soft patch, darker outline so that it reads on sand and shadow, and
  // no mark in the middle. Where the boule stops is never drawn.
  // The same marker in the magnifier: its outline only, the boule underneath stays clear.
  function drawLensZone(lens, { x, z }, r) {
    c.save();
    c.beginPath();
    c.rect(lens.x, lens.y, lens.w, lens.h);
    c.clip();
    c.beginPath();
    for (let j = 0; j <= 60; j++) {
      const p = onLens(lens, { x: x + r * Math.cos((j * tau) / 60), z: z + r * Math.sin((j * tau) / 60) });
      c.lineTo(p.x, p.y);
    }
    c.setLineDash([5, 6]);
    c.lineWidth = 3.4;
    c.strokeStyle = "#0c254c88";
    c.stroke();
    c.lineWidth = 1.8;
    c.strokeStyle = "#fffce7";
    c.stroke();
    c.restore();
  }
  // What to beat, for the one who plays: a circle around the jack that touches the near edge of the best boule of the
  // other team. A boule that comes inside scores. The same in the magnifier `lens`, or on the ground when it is null.
  // Returns its radius in metres, 0 when there is none.
  function drawGoal(lens, spot, rival) {
    const r = Math.hypot(rival.x - spot.x, rival.z - spot.z) - radius(rival.k);
    // Against the jack, there is no room left to come in.
    if (r < 2 * radius(3)) return 0;
    c.save();
    c.beginPath();
    if (lens) c.rect(lens.x, lens.y, lens.w, lens.h);
    else c.rect(0, 0, W, H);
    c.clip();
    c.beginPath();
    for (let j = 0; j <= 90; j++) {
      const x = spot.x + r * Math.cos((j * tau) / 90),
        z = spot.z + r * Math.sin((j * tau) / 90),
        p = lens ? onLens(lens, { x, z }) : project(x, 0.005, z);
      c.lineTo(p.x, p.y);
    }
    c.fillStyle = "#fffdf42e";
    c.fill();
    c.lineWidth = 3.6;
    c.strokeStyle = "#0a214155";
    c.stroke();
    c.lineWidth = 1.8;
    c.strokeStyle = "#fffdf4";
    c.stroke();
    c.restore();
    return r;
  }
  // Over what a child must look at, an arrow. `up`: how far it hops, in points.
  function drawPointer(x, y, up) {
    c.beginPath();
    for (const [dx, dy] of [[0, 0], [-10, -11], [-4, -11], [-4, -22], [4, -22], [4, -11], [10, -11]]) c.lineTo(x + dx, y - up + dy);
    c.closePath();
    c.lineJoin = "round";
    c.strokeStyle = "#071c43";
    c.lineWidth = 4;
    c.stroke();
    c.fillStyle = "#ffca1c";
    c.fill();
  }
  // The gap of that boule, beside it and linked by a stem.
  function drawRival(q, r, text, busy, area) {
    c.save();
    c.font = '900 12px "Nunito Variable", sans-serif';
    c.textAlign = "center";
    c.textBaseline = "middle";
    const w = Math.ceil(c.measureText(text).width) + 14,
      { x, y } = placeTag({ x: q.x, y: q.y, r }, busy, area, -1, w),
      far = Math.hypot(x - q.x, y - q.y);
    c.beginPath();
    c.moveTo(q.x + ((x - q.x) / far) * r, q.y + ((y - q.y) / far) * r);
    c.lineTo(x, y);
    c.lineWidth = 1.8;
    c.strokeStyle = "#0a2141";
    c.stroke();
    c.beginPath();
    c.roundRect(x - w / 2, y - tag.h / 2, w, tag.h, 9);
    c.fillStyle = "#0a2141e6";
    c.fill();
    c.fillStyle = "#fffdf4";
    c.fillText(text, x, y + 0.5);
    c.restore();
    busy.push(...[-w / 3, 0, w / 3].map((dx) => ({ x: x + dx, y, r: 13 })));
  }
  function drawZone({ x, z }, r) {
    for (let i = 5; i >= 1; i--) {
      const size = (r * i) / 5;
      c.beginPath();
      for (let j = 0; j <= 44; j++) {
        const p = project(x + size * Math.cos((j * tau) / 44), 0.005, z + size * Math.sin((j * tau) / 44));
        c.lineTo(p.x, p.y);
      }
      c.fillStyle = "#fffce71f";
      c.fill();
    }
    c.save();
    c.setLineDash([5, 6]);
    drawRing(x, z, r, "#0c254c88", 3.4);
    drawRing(x, z, r, "#fffce7d0", 1.6);
    c.restore();
  }
  // The boxes that the page puts over the ground, in points. Read again now and then: they follow the screen and the turn.
  let coversAt = -Infinity,
    boxes = [],
    // Bottom of the score of a phone: lower under a notch or a camera. Top of the commands of a boule.
    scoreEnd = 0,
    // The same for all that is written there for good, on a phone.
    bannersEnd = 0;
  function covers() {
    const now = performance.now();
    if (now - coversAt < 250) return boxes;
    coversAt = now;
    const from = hud.getBoundingClientRect();
    const score = hud.parentElement.querySelector(".topscore");
    scoreEnd = score ? score.getBoundingClientRect().bottom - from.top : 0;
    bannersEnd = Math.max(0, ...[...hud.parentElement.querySelectorAll(banners)].map((el) => el.getBoundingClientRect()).filter((r) => r.height && r.top - from.top < H * 0.25).map((r) => r.bottom - from.top));
    boxes = [...hud.parentElement.querySelectorAll(panels)]
      .map((el) => el.getBoundingClientRect())
      .filter((r) => r.width && r.height)
      .map((r) => ({ left: r.left - from.left, right: r.right - from.left, top: r.top - from.top, bottom: r.bottom - from.top }));
    return boxes;
  }
  // How visible the marks are for the one who throws. Their time runs only while he can throw, in front of a still view and
  // with nothing written over the ground. It never starts again for the same throw, even if he pulls back or lets go.
  function marksNow(now, still) {
    const { g, ready } = state;
    return fadeOf(zoneMarks, g.id + ":" + g.seq, ready && still, now);
  }
  // How visible is something that stays 3 s, then fades: 1, less, then 0. `clock` keeps its time, which runs while `on`
  // and starts again with another `key`.
  function fadeOf(clock, key, on, now) {
    clearTimeout(clock.wake);
    if (clock.key !== key) Object.assign(clock, { key, seen: 0, at: 0 });
    if (clock.at) clock.seen += now - clock.at;
    clock.at = on ? now : 0;
    const shown = marksAt(clock.seen);
    // Between two throws, nothing else asks for a new picture.
    if (on && shown === 1) clock.wake = setTimeout(redraw, tuning.jack.marks.stay - clock.seen);
    return shown;
  }
  // How visible the help on the ground is: « Le point », the gaps, the circles, the rings. Real terrains have none (Julian,
  // 2026-12-27): 3 s once the boules have stopped, then nothing. Looking closer, or touching the terrain while someone
  // else plays, brings it back for 3 s. Always there during a throw, at the end of a mène, and for a child.
  function aidsNow(now, running, close) {
    const { g, canPlay, ready } = state;
    if (close && !wasClose) aids.key = "";
    wasClose = close;
    const lasting = running || !isLive(g) || isKid(g) || !!g.tir,
      // Its time runs only while it can be read.
      seen = !lasting && !opening && !ringUntil && !returning && !star && !readAt.u && !measuring() && !["wide", "player", "own"].includes(cut) && (!canPlay || ready),
      shown = fadeOf(aids, [g.id, g.seq, canPlay, skipped].join(":"), seen, now);
    return lasting ? 1 : shown;
  }
  // Where the jack must stop, between 6 and 10 m. It never tells where it goes. `ball`: the jack now, if it is there.
  // Each figure keeps its place on the ground while the camera moves. It is chosen for the view where the throw begins,
  // clear of what the page shows, and then only slides along its line to stay on the screen.
  let written = { key: "", spots: [null, null] };
  function jackZone(shown, ball) {
    if (!shown) return null;
    const { origin } = state.g,
      { left, right, far } = bounds(origin),
      narrow = W / H < 0.83,
      middle = { x: -origin.x * 0.55, z: 8.25 },
      from = cut === "plan" ? null : (gl ? jackView : flatView)(middle, narrow, H),
      seen = (p) => (from ? screenAt(from, p, W, H) : project(p.x, 0.004, p.z)),
      spotAt = (d, a) => {
        const x = (d + 0.25) * Math.sin(a),
          z = Math.min((d + 0.25) * Math.cos(a), far - backstop);
        return { x, y: heightAt(x, z), z };
      },
      arcs = range.map((d) => {
        const angles = [];
        for (let i = -40; i <= 40; i++) {
          const { x } = spotAt(d, i / 80);
          if (x >= left && x <= right) angles.push(i / 80);
        }
        return angles;
      }),
      ground = `${origin.x}:${origin.z}:${state.g.round % 2}:${!!relief}`,
      key = `${ground}:${W}:${H}:${cut === "plan"}`;
    if (written.key !== key) written = { key, spots: [null, null] };
    const taken = covers(),
      at = ball && project(ball.x, ball.y, ball.z);
    return {
      key: ground,
      shown,
      lines: arcs.map((angles, i) => angles.map((a) => spotAt(range[i], a))),
      figures: range.map((d, i) => {
        const line = arcs[i].map((a) => ({ a, ...seen(spotAt(d, a)) }));
        if (!flight || written.spots[i] == null) written.spots[i] = keepOnLine(line, 50, 26, { w: W, h: H }, taken, written.spots[i]);
        const text = d + " m";
        if (written.spots[i] == null) return { text, x: 0, z: 0, scale: 0, alpha: 0 };
        const a = slideIn((a) => project(spotAt(d, a).x, 0.004, spotAt(d, a).z).x, line[written.spots[i]].a, 31, W - 31, [arcs[i][0], arcs[i].at(-1)]),
          spot = spotAt(d, a),
          p = project(spot.x, 0.004, spot.z);
        // It fades while the jack goes by, and never hides it.
        const near = at ? Math.max(Math.abs(at.x - p.x) - 25, Math.abs(at.y - p.y) - 13) : Infinity;
        return { text, ...spot, scale: p.scale, alpha: clamp((near - 8) / 24, 0, 1) };
      }),
    };
  }
  // Without WebGL, the ground is not a picture of its own: the lines go with the rest.
  function drawJackZone({ lines, figures, shown }) {
    const [near, end] = lines.map((line) => line.map((p) => project(p.x, 0.004, p.z)));
    const trace = (points, color, width) => {
      c.beginPath();
      for (const p of points) c.lineTo(p.x, p.y);
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke();
    };
    c.save();
    c.globalAlpha = shown;
    c.lineCap = "round";
    c.beginPath();
    for (const p of [...near, ...end.slice().reverse()]) c.lineTo(p.x, p.y);
    c.fillStyle = "#fffce724";
    c.fill();
    for (const points of [near, end]) {
      trace(points, "#0c254c99", 5);
      trace(points, "#fffce7", 2.2);
    }
    for (const { text, x, z, alpha } of figures) {
      if (!alpha) continue;
      const p = project(x, 0.004, z);
      c.globalAlpha = shown * alpha;
      label(text, p.x, p.y, "#0a2141", "#fffade");
    }
    c.restore();
  }
  // Where the ring may go, in the frame of the ring as it lies now.
  function drawRoom() {
    const { g } = state,
      { side, near, far } = room,
      [left, right] = [-side, side].map((x) => x + Math.sign(x) * outer - g.origin.x),
      [low, high] = [near - outer - g.origin.z, far + outer - g.origin.z];
    c.save();
    c.beginPath();
    for (const [x, z] of [[left, low], [right, low], [right, high], [left, high]]) {
      const p = project(x, 0.004, z);
      c.lineTo(p.x, p.y);
    }
    c.closePath();
    c.fillStyle = "#fffce71c";
    c.fill();
    c.lineJoin = "round";
    c.setLineDash([9, 8]);
    for (const [ink, width] of [["#0c254c99", 5], ["#fffce7", 2.2]]) {
      c.strokeStyle = ink;
      c.lineWidth = width;
      c.stroke();
    }
    c.restore();
    // The fallback without WebGL has no ring of its own.
    if (!gl) drawRing(0, 0, outer, "#ff5630", 4);
  }
  // A painted wooden ball and its shadow, without any outline: the jack in hand, or everywhere without WebGL.
  function drawJack(g, x, y, r) {
    const [light, paint, dark, band] = flatJack(faceOf(g));
    const wood = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    wood.addColorStop(0, light);
    wood.addColorStop(0.45, paint);
    wood.addColorStop(1, dark);
    c.beginPath();
    c.ellipse(x + r * 0.35, y + r * 0.6, r * 1.1, r * 0.75, 0, 0, tau);
    c.fillStyle = "#3a1d0866";
    c.fill();
    circle(c, x, y, r, wood);
    // Its painted band, bent as on the ball and darker on the side away from the light.
    const shade = c.createLinearGradient(x - r, y - r, x + r, y + r);
    shade.addColorStop(0.3, band);
    shade.addColorStop(1, dark);
    c.save();
    c.clip();
    c.beginPath();
    c.ellipse(x, y - r * 0.12, r * 1.02, r * 0.42, -0.35, 0, PI);
    c.strokeStyle = shade;
    c.lineWidth = r * 0.3;
    c.stroke();
    c.restore();
  }
  // The throw of the jack: an arrow for the direction and the strength.
  function drawRun(g, aim, run, now) {
    // The strength: an arrow that leaves the ring, grows, rises and turns from cream to gold. It always
    // stops well before the zone and changes evenly, so that it never tells where the jack will land.
    // Cream and yellow are the colors of no team.
    const real = run == null ? { d: tuning.jack.from, turn: 0 } : tremble(run, now),
      power = powerOf(real.d),
      angle = Math.atan2(aim.x, aim.z) + real.turn,
      [sin, cos] = [Math.sin(angle), Math.cos(angle)],
      tail = 0.16,
      reach = 0.95 + 1.9 * power,
      head = 0.3 + 0.16 * power,
      neck = reach - head,
      wide = 0.06 + 0.06 * power,
      wing = 0.17 + 0.13 * power,
      lift = 0.04 + 0.2 * power,
      // Up from the hand, then level.
      on = (along, aside, high) => {
        const t = clamp((along - tail) / (reach - tail), 0, 1);
        return project(along * sin + aside * cos, 0.01 + high * lift * Math.sin((t * Math.PI) / 2), along * cos - aside * sin);
      },
      // One side of the arrow, from the tail to the tip, a little hollow then a little round.
      side = (way, high) => {
        const points = [];
        for (let i = 0; i <= 10; i++) {
          const t = i / 10;
          points.push(on(tail + (neck - tail) * t, way * wide * (0.35 + 0.65 * t * t), high));
        }
        for (let i = 0; i <= 8; i++) {
          const t = i / 8;
          points.push(on(neck - 0.07 + (head + 0.07) * t, way * wing * (1 - t) * (1 + 0.35 * t), high));
        }
        return points;
      },
      shape = (points) => {
        c.beginPath();
        for (const p of points) c.lineTo(p.x, p.y);
        c.closePath();
      },
      [left, right] = [-1, 1].map((way) => side(way, 1)),
      whole = [...left, ...right.slice().reverse()],
      from = on(tail, 0, 1),
      tip = on(reach, 0, 1),
      // Everything fades in from the ring.
      fade = (...stops) => {
        const paint = c.createLinearGradient(from.x, from.y, tip.x, tip.y);
        stops.forEach(([at, color]) => paint.addColorStop(at, color));
        return paint;
      },
      mix = (a, b) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * power)).join(" ")})`,
      gold = run == null ? "#fffce7" : mix([255, 240, 178], [255, 190, 28]);
    c.save();
    c.lineJoin = "round";
    c.lineCap = "round";
    // Its shadow, on the ground.
    shape([...side(-1, 0), ...side(1, 0).reverse()]);
    c.fillStyle = c.strokeStyle = fade([0, "#3a1d0800"], [0.5, "#3a1d0838"]);
    c.lineWidth = 7;
    c.stroke();
    c.fill();
    shape(whole);
    c.lineWidth = 6.5;
    c.strokeStyle = fade([0, "#0c254c00"], [0.4, "#0c254ccc"]);
    c.stroke();
    c.lineWidth = 3.4;
    c.strokeStyle = fade([0, "#fffce700"], [0.3, "#fffce7"]);
    c.stroke();
    c.fillStyle = fade([0, "#fffce700"], [0.35, "#fff3c4"], [1, gold]);
    c.fill();
    // The light on one of its two slopes.
    shape([...left, from]);
    c.fillStyle = fade([0, "#ffffff00"], [0.5, "#ffffff70"]);
    c.fill();
    // It is in the hand of the player, when he is there. The size it keeps in flight.
    const hand = project(0, 0.03, 0);
    if (!player) drawJack(g, hand.x, hand.y, drawn3d({ k: 3 }, hand.scale));
    c.restore();
  }
  function label(text, x, y, bg, fg) {
    c.font = "900 " + (W < 600 ? 12 : 14) + 'px "Nunito Variable", sans-serif';
    c.textAlign = "center";
    c.textBaseline = "middle";
    let w = c.measureText(text).width + 18;
    x = clamp(x, w / 2 + 6, W - w / 2 - 6);
    c.beginPath();
    c.roundRect(x - w / 2, y - 13, w, 26, 10);
    c.fillStyle = bg;
    c.fill();
    c.fillStyle = fg;
    c.fillText(text, x, y + 0.5);
  }
  // The jack to hit: a yellow sight with four points towards it, unlike the brackets of a boule. Yellow is no team's color.
  function drawSight(x, y, r) {
    c.save();
    c.lineCap = "round";
    for (const [ink, more] of [["#071c43", 3.4], ["#ffd21f", 0]]) {
      c.strokeStyle = ink;
      c.lineWidth = 3.2 + more;
      c.beginPath();
      c.arc(x, y, r, 0, tau);
      for (let i = 0; i < 4; i++) {
        const [a, b] = [Math.cos((i * PI) / 2), Math.sin((i * PI) / 2)];
        c.moveTo(x + a * (r + 7), y + b * (r + 7));
        c.lineTo(x + a * (r - 4), y + b * (r - 4));
      }
      c.stroke();
    }
    c.restore();
  }
  // From here to the next `restore`, nothing is drawn over the jack, `r` around (x, y): a mark must never hide it.
  function spareJack({ x, y }, r) {
    c.beginPath();
    c.rect(0, 0, W, H);
    c.arc(x, y, r, 0, tau);
    c.clip("evenodd");
  }
  // What a teammate shows, in the magnifier, where the boules are large enough to tell which one it is.
  function drawLensPing(lens, { x, z, shoot, seat, goal }, balls) {
    const struck = shoot && struckBy({ x, z }, balls),
      p = onLens(lens, struck || { x, z }),
      r = shoot ? Math.max(13, struck ? p.scale * radius(struck.k) + 6 : 0) : 9;
    c.save();
    c.beginPath();
    c.rect(lens.x + 3, lens.y + 3, lens.w - 6, lens.h - 6);
    c.clip();
    const but = balls.find((b) => b.k === 3 && !b.out),
      seen = but && onLens(lens, but);
    if (seen) spareJack(seen, seen.scale * radius(3) + 2);
    c.lineCap = "round";
    if (goal) drawSight(p.x, p.y, r);
    else for (const [ink, width] of [["#fff", 5.5], [colorHex[seat % 2], 3]])
      for (let i = 0; i < 4; i++) {
        const gap = shoot ? 0.42 : 0;
        c.beginPath();
        c.arc(p.x, p.y, r, (i * PI) / 2 + gap, ((i + 1) * PI) / 2 - gap);
        c.lineWidth = width;
        c.strokeStyle = ink;
        c.stroke();
      }
    if (!shoot) circle(c, p.x, p.y, 3, colorHex[seat % 2], "#fff", 1.6);
    c.restore();
  }
  // The same on the ground: brackets around the boule to hit, or a target, and who says it. True while it moves.
  // `taken`: room already used on the plan. `tags`: the labels of the other spots.
  function drawPing({ x, z, shoot, seat, text, at, goal }, balls, now, busy, taken, tags) {
    const p = project(x, 0, z),
      color = goal ? "#071c43" : colorHex[seat % 2],
      age = calm ? 1 : clamp((now - at) / 260, 0, 1),
      pop = 1 + 0.7 * (1 - age) ** 2;
    if (p.x < 0 || p.x > W || p.y < 0 || p.y > H) return false;
    const struck = shoot && struckBy({ x, z }, balls),
      but = balls.find((b) => b.k === 3 && !b.out),
      jackAt = but && seenAs(but);
    let top;
    c.save();
    if (jackAt) spareJack(jackAt, jackAt.size + 3);
    c.lineCap = "round";
    if (shoot) {
      const at = struck ? seenAs(struck) : { ...p, size: 10 },
        r = at.size + (goal ? 10 : 8),
        y = at.y;
      if (goal) drawSight(at.x, y, r * pop);
      else for (const [ink, width] of [["#fff", 6.5], [color, 3.4]])
        for (let i = 0; i < 4; i++) {
          c.beginPath();
          c.arc(at.x, y, r * pop, (i * PI) / 2 + 0.42, ((i + 1) * PI) / 2 - 0.42);
          c.lineWidth = width;
          c.strokeStyle = ink;
          c.stroke();
        }
      top = y - r;
      busy.push({ x: at.x, y, r: r + 4 });
      // The stem and the label follow the brackets.
      p.x = at.x;
      p.y = y;
    } else {
      const r = clamp(20 / p.scale, 0.1, 0.4) * pop;
      drawRing(x, z, r, "#fff", 6.5, color + "38");
      drawRing(x, z, r, color, 3.4);
      circle(c, p.x, p.y, 4, color, "#fff", 2);
      top = p.y - 6;
      busy.push({ x: p.x, y: p.y, r: 22 });
    }
    if (!text) {
      c.restore();
      return age < 1;
    }
    c.font = '900 13px "Nunito Variable", sans-serif';
    c.textAlign = "center";
    c.textBaseline = "middle";
    const w = c.measureText(text).width + 20,
      // Seen from above, beside the boules and the jack. From the ring, over them, on the scenery.
      reach = p.y - top,
      places = [[0, -reach - 34], [0, reach + 34], [reach + 30 + w / 2, 0], [-reach - 30 - w / 2, 0], [0, -reach - 80], [0, reach + 80]].map(([dx, dy]) => ({
        x: clamp(p.x + dx, w / 2 + 6, W - w / 2 - 6),
        y: p.y + dy,
      })),
      free = ({ x: a, y: b }) =>
        !balls.some((one) => {
          const q = project(one.x, 0, one.z);
          return !one.out && Math.abs(q.x - a) < w / 2 + 14 && Math.abs(q.y - b) < 28;
        }) && !taken.some((t) => Math.abs(t.x - a) < (t.w + w) / 2 + 3 && Math.abs(t.y - b) < (t.h + 26) / 2 + 3),
      apart = ({ x: a, y: b }) => !tags.some((t) => Math.abs(t.x - a) < (t.w + w) / 2 + 3 && Math.abs(t.y - b) < 29),
      // Neither the label nor its stem over the jack: it often lies just behind the spot where the boule should land.
      clear = (q) => !jackAt || goal || keepsClear(jackAt, jackAt.size + 6, { x: q.x, y: q.y, w, h: 26 }, p),
      { x: tx, y: ty } =
        (cut === "plan" && places.find((q) => free(q) && apart(q) && clear(q))) || places.find((q) => apart(q) && clear(q)) || places.find(clear) ||
        // Marked at the very foot of the jack: on the other side of it.
        places[jackAt && !goal && jackAt.y <= p.y ? 1 : 0],
      beside = Math.abs(ty - p.y) < 1;
    for (const [ink, width] of [["#fff", 4.6], [color, 2.2]]) {
      c.beginPath();
      c.moveTo(beside ? p.x + Math.sign(tx - p.x) * reach : p.x, beside ? p.y : ty > p.y ? p.y + reach : top);
      c.lineTo(clamp(p.x, tx - w / 2 + 12, tx + w / 2 - 12), ty);
      c.lineWidth = width;
      c.strokeStyle = ink;
      c.stroke();
    }
    c.beginPath();
    c.roundRect(tx - w / 2, ty - 13, w, 26, 10);
    c.fillStyle = goal ? "#ffd21f" : "#fffdf4";
    c.fill();
    c.lineWidth = 2.4;
    c.strokeStyle = color;
    c.stroke();
    c.fillStyle = "#071c43";
    c.fillText(text, tx, ty + 0.5);
    c.restore();
    tags.push({ x: tx, y: ty, w });
    for (const dx of [-w / 3, 0, w / 3]) busy.push({ x: tx + dx, y: ty, r: 18 });
    return age < 1;
  }
  // « Le point » next to the boule that holds it, linked by a short stem. `far`: its gap, when it is written.
  // What the tag of the boule `one` says: who threw it, and how far it is. A child, precision shooting and training need no name.
  function tagText(one, far) {
    const { g } = state,
      gap = far == null ? "" : " · " + fmtGap(far);
    if (isKid(g) || g.tir || g.drill) return "Le point" + gap;
    const name = g.players[one.player].name;
    return "Le point · " + (name.length > 12 ? name.slice(0, 11) + "…" : name) + gap;
  }
  // The tag, in the color of the team, centred on (x, y).
  function drawLabel(text, color, x, y, w, h) {
    c.beginPath();
    c.roundRect(x - w / 2, y - h / 2, w, h, 9);
    c.fillStyle = color;
    c.fill();
    c.lineWidth = 1.6;
    c.strokeStyle = "#fff";
    c.stroke();
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "#fff";
    c.fillText(text, x, y + 0.5);
  }
  // On the screen of a child, « Le point » is larger, with the face of whoever holds it and `n`, the points on the ground.
  const childTag = { h: 34, face: 40, font: '900 16px "Nunito Variable", sans-serif' };
  function drawTag(q, r, one, busy, area, far, n) {
    const { child, cast } = state,
      face = child && cast?.[one.player],
      count = child && n > 0 ? "+" + n : "",
      h = child ? childTag.h : tag.h;
    c.font = child ? childTag.font : '900 12px "Nunito Variable", sans-serif';
    const text = child ? "Le point" : tagText(one, far),
      color = colorHex[one.player % 2],
      wide = Math.ceil(c.measureText(text).width),
      room = face ? childTag.face - 6 : 0,
      more = count ? Math.ceil(c.measureText(count).width) + 12 : 0,
      w = Math.max(tag.w, wide + room + more + (child ? 20 : 16)),
      p = placeTag({ x: q.x, y: q.y, r }, busy, area, tagSpot, w, h),
      dx = p.x - q.x,
      dy = p.y - q.y,
      len = Math.hypot(dx, dy);
    tagSpot = p.spot;
    c.lineCap = "round";
    for (const [width, ink] of [[3.8, "#fff"], [1.8, color]]) {
      c.beginPath();
      c.moveTo(q.x + (dx / len) * (r + 2), q.y + (dy / len) * (r + 2));
      c.lineTo(p.x, p.y);
      c.lineWidth = width;
      c.strokeStyle = ink;
      c.stroke();
    }
    if (!child) return drawLabel(text, color, p.x, p.y, w, h);
    drawLabel("", color, p.x, p.y, w, h);
    const left = p.x - w / 2;
    c.textAlign = "left";
    c.fillText(text, left + room + 10, p.y + 1);
    if (count) {
      c.fillStyle = "#071c43";
      c.beginPath();
      c.roundRect(left + w - more - 5, p.y - h / 2 + 5, more, h - 10, 8);
      c.fill();
      c.fillStyle = "#ffde39";
      c.fillText(count, left + w - more + 1, p.y + 1);
    }
    if (face) c.drawImage(face, left - 5, p.y - childTag.face / 2 - 1, childTag.face, childTag.face);
  }
  // All that is on the ground: the boules in play, and the null ones, left outside until the next mène.
  const onGround = (g) => [...g.balls, ...(g.gone ?? [])];
  // How far, from 0 to 1, a shot has sent a boule behind the impact, struck or thrown. Both cameras
  // look up to follow it. Never comes back during the throw.
  function runAway(balls) {
    const { move, frames } = flight,
      start = (id) => frames[0].find((p) => p.id === id)?.z ?? 0;
    if (calm || !isShot(move.aim.style) || move.k === 3) return 0;
    const farthest = Math.max(
      0,
      ...balls.filter((p) => p.k !== 3 && p.z - start(p.id) > 0.05).map((p) => p.z - move.aim.z),
    );
    flight.away = Math.max(flight.away ?? 0, clamp((farthest - 0.5) / 4, 0, 1));
    return flight.away;
  }
  // The view that stays on the thrown boule when it ends far from `goal`, the jack or the target, or null when
  // the usual views show it to the end. A shot that hits keeps the view of the impact. Known as soon as it is
  // asked for: `share` tells where the boule comes in, at its landing or further on.
  function chase(goal, share, thrown, narrow) {
    const { frames, firstDrop, duration, move, clean } = flight;
    if (flight.chased === undefined) {
      const at = (list) => list.find((p) => p.id === move.id),
        end = at(frames.at(-1)),
        flying = firstDrop && firstDrop.t > share * duration;
      flight.chased = move.k !== 3 && !(isShot(move.aim.style) && clean != null) && end && strays(end, goal) ? (flying ? firstDrop : at(between(frames, share))) : null;
    }
    if (!flight.chased || !thrown) return null;
    flight.far = Math.max(flight.far ?? -Infinity, thrown.z);
    return chaseView(flight.chased, thrown, flight.far, narrow);
  }
  // Once a shot has hit something, the camera goes to the jack and the boule that holds the point, and stays on them
  // until everything has stopped. Null before that, and when `usual`, the view of the impact, shows them to the end.
  // It glides from the view on screen, or cuts when that one is of something else (`cutTo`).
  function gameAfter(g, balls, time, now, usual, cutTo = false) {
    const { move, touch, frames, duration } = flight,
      from = touch + timing.blow,
      // A boule in the air does not hold the point.
      inPlay = (list) => list.filter((p) => p.k !== 3 && !p.out && p.y < 0.09),
      jackIn = (list) => list.find((p) => p.k === 3 && !p.out),
      wide = W / H;
    if (!gl || g.tir || move.k === 3 || !isShot(move.aim.style) || touch == null || move.call === "carreau" || time < from) return null;
    if (flight.leaves === undefined) {
      // The whole end is known: one decision for the throw, so that the camera moves once at most.
      const steps = Array.from({ length: 9 }, (_, i) => between(frames, Math.min(1, (from + ((duration - from) * i) / 8) / duration))),
        shows = (list) => {
          const spot = jackIn(list),
            first = spot && inPlay(list).sort((a, b) => dist(a, spot) - dist(b, spot))[0];
          return !spot || [spot, ...(first ? [first] : [])].every((p) => usual.every((view) => holds(view, p, wide)));
        };
      flight.leaves = !!jackIn(steps[0]) && !(usual && steps.every(shows));
    }
    if (!flight.leaves) return null;
    // Without movement: one fixed view, right for the end.
    const list = calm ? frames.at(-1) : balls,
      spot = jackIn(list),
      // A jack that leaves the terrain ends the mène: the camera stays where it was.
      goal = spot ? gameView(spot, inPlay(list), wide) : flight.game?.goal;
    if (!goal) return null;
    if (!flight.game) {
      const { x, y, z } = cam.position;
      flight.game = { since: now, at: now, view: cutTo || calm ? { ...goal } : { x, y, z: -z, yaw: -cam.rotation.y, pitch: -cam.rotation.x, fov: cam.fov } };
    }
    const { game } = flight;
    game.goal = goal;
    if (!calm) {
      const u = clamp((now - game.since) / timing.turn, 0, 1),
        mix = 1 - Math.exp((-(now - game.at) * 7 * smooth(u)) / 1000);
      for (const k in game.view) game.view[k] += (goal[k] - game.view[k]) * mix;
    }
    game.at = now;
    return game.view;
  }
  // The view of the impact, level and looking up: what both show never leaves the picture.
  const impactViews = (b, narrow) => [0, 1].map((away) => shotView(flight.move.aim, b, narrow, away));
  function react(g, now) {
    if (flight.felt) return;
    flight.felt = true;
    const { k, call, id, fault } = flight.move;
    const kind = k === 3 ? (fault && "aie") : moodFor(call, g.tir ? g.result?.points >= 3 : ranking(g)[0]?.id === id);
    if (!kind) return;
    stir(kind, stakes(g), now);
  }
  // The public reacts: what it does and what is heard start together, and last as long. See lib/applause.mjs.
  function stir(kind, heat, now) {
    mood = moodOf(kind, heat, maps[mapOf(map)], now, mood);
    fx("crowd", { mood: kind, heat });
  }
  // Plays the contacts of the throw up to `time`, in seconds, and keeps them for the drawing.
  function contacts(time, now) {
    const { move, sounds, noises, touch, start, shown, duration, impact, look } = flight,
      callOf = (s) => s.type === "hit" && s.t === touch && move.call,
      // Seconds before a noise must leave for the ear to get it when the picture shows the blow. Given to
      // the audio clock a little ahead, it stays with the voice even if the picture stutters.
      // In slow motion, a noise the pictures do not show is never played.
      wait = (s) => (start + (look ? (shownAt(look, s.t) ?? 1e9) : screenTime(s.t, impact) * (shown / duration)) - performance.now()) / 1000 - lag();
    while (noises.length && (noises[0].t <= time || wait(noises[0]) < 0.1)) {
      const s = noises.shift();
      fx(s.type, { ...s, when: Math.max(0, wait(s)) });
    }
    while (sounds.length && sounds[0].t <= time) {
      const s = sounds.shift(),
        call = callOf(s);
      const plume = digs(s, move.aim.style, flight.contacts);
      flight.contacts.push({ ...s, time: now, call });
      if (s.type === "ground" || s.type === "hit") {
        const { g } = state;
        // The dust rises where the jack is seen.
        const at = move.k === 3 && !flight.review ? flownAt(s, s.t) : s;
        render.raise?.(at, zoneAt(soilOf(g), g.origin, tuning.ground, s.x, s.z), now / 1000, slow, plume);
      }
      if (call === "carreau" && !flight.review) {
        flight.crack = now;
        fx("shake");
      }
    }
  }
  // A carreau shakes the camera for a third of a second, just enough to feel the blow.
  function shake(now) {
    const u = flight?.crack ? (now - flight.crack) / 330 : 1;
    if (calm || u >= 1) return;
    const swing = 0.0075 * (1 - u) ** 2;
    cam.rotation.x += swing * Math.cos(u * 26);
    cam.rotation.z += 0.6 * swing * Math.sin(u * 21);
    cam.updateMatrixWorld();
  }
  // The crack of a carreau, drawn where the steel meets: a flash, a ring on the ground and sparks.
  // Gone in under half a second, so that the boules stay readable.
  function drawCrack(s, now) {
    const u = (now - s.time) / 450;
    if (u >= 1) return;
    const p = project(s.x, 0.04, s.z),
      out = 1 - (1 - u) ** 3,
      reach = clamp(p.scale * 0.42, 52, 120);
    c.save();
    c.lineCap = "round";
    if (u < 0.3) {
      c.globalAlpha = 0.85 * (1 - u / 0.3);
      const r = reach * 0.6,
        glow = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      glow.addColorStop(0, "#fffef2");
      glow.addColorStop(0.35, "#ffe9a0aa");
      glow.addColorStop(1, "#ffd95a00");
      circle(c, p.x, p.y, r, glow);
    }
    c.globalAlpha = 0.9 * (1 - u) ** 1.5;
    drawRing(s.x, s.z, 0.06 + 0.5 * out, "#fff7d6", 1 + 4 * (1 - u));
    if (!calm) {
      c.strokeStyle = "#fff3b8";
      for (let i = 0; i < 12; i++) {
        // Fixed angles, mostly upwards: nothing here depends on chance.
        const angle = -Math.PI * (0.06 + 0.08 * i) + 0.1 * Math.sin(i * 5),
          far = reach * (0.55 + 0.45 * Math.abs(Math.sin(i * 2.3))),
          from = far * out * 0.7,
          to = far * out;
        c.lineWidth = 2.6 * (1 - u) + 0.4;
        c.beginPath();
        c.moveTo(p.x + Math.cos(angle) * from, p.y + Math.sin(angle) * from + 18 * u * u);
        c.lineTo(p.x + Math.cos(angle) * to, p.y + Math.sin(angle) * to + 18 * u * u);
        c.stroke();
      }
    }
    c.restore();
  }
  // At the Vieux-Port the camera then rises to its usual place; in the final it is a cut.
  function leaveRing() {
    if (!ringUntil) return;
    ringUntil = 0;
    returning = !televised && !calm;
    dirty = true;
  }
  // Seconds into the throw in progress, once the boule has left.
  const thrownFor = (now) => clamp(throwTime(Math.max(0, now - flight.start) / (flight.shown / flight.duration), flight.impact), 0, flight.duration);
  // Seconds into a pointed throw when the boule comes near the jack `goal`: time for the close view.
  function arrival({ frames, duration, firstDrop, move }, goal) {
    const near = frames.findIndex((list) => list.some((p) => p.id === move.id && dist(p, goal) < 2.2)),
      lands = firstDrop?.t ?? 1;
    if (move.aim.style === 1) return lands * timing.cutPoint;
    // Far too short: the view from the circle keeps it in sight.
    return near < 0 ? Infinity : Math.max(lands * timing.cutPoint, (near / frames.length) * duration);
  }
  // The same for a shot, just before it hits. One that hits nothing there: before it lands, or when one that came down early rolls by.
  function strikes(flight) {
    const { clean, firstDrop, move } = flight;
    const target = clean == null && move.before.find((p) => p.id === move.raspe);
    return target ? (flight.near ??= arrival(flight, target)) : (clean ?? firstDrop?.t ?? 1) - timing.lead;
  }
  // The camera draws in when the player holds a boule that can end the game, and stays there until it has
  // stopped. It waits for the end of a gauge, which comes first.
  function drawIn(now) {
    const dt = clamp(now - pressedAt, 0, 50);
    pressedAt = now;
    if (flight) return;
    if (calm || !state.canPlay || !decisive(state.g)) press = 0;
    else if (press < 1 && !gauging) press = Math.min(1, press + dt / timing.press);
  }
  // Before one plays, the camera goes and reads the words of the floor, then comes back: at once when he touches anything.
  // One step of the way, before a picture. Those who watch keep their own cameras.
  function read(now) {
    const plate = render.reads,
      { g } = state,
      dt = clamp(now - readAt.at, 0, 50);
    readAt.at = now;
    if (flight || gauging || opening || state.zoom || view > 0 || !isLive(g) || watching()) {
      if (readAt.u) dirty = true;
      readAt.u = 0;
      return;
    }
    if (plate && readAt.u === 0) readAt.plate = plate;
    if (!plate && readAt.u === 0) readAt.hurry = false;
    if (state.pull || state.run != null) readAt.hurry = true;
    const goal = plate && !readAt.hurry ? 1 : 0;
    if (readAt.u === goal) return;
    const step = calm ? 1 : dt / (readAt.hurry ? timing.unread : timing.read);
    readAt.u = goal ? Math.min(1, readAt.u + step) : Math.max(0, readAt.u - step);
    dirty = true;
  }
  // `view`, on its way to the words of the floor.
  function reading(view, narrow) {
    if (!readAt.u) return view;
    const { left, right, top } = free(narrow),
      // Under the banner of the turn, above the commands: fewer of them for the jack.
      area = { left, right, top: narrow || H <= 550 ? top : 160, bottom: H - (state.g.phase === "jack" ? Math.min(140 + (state.foot || 0), commands(narrow)) : commands(narrow)) },
      to = floorView(readAt.plate, -state.g.origin.x, area, W, H),
      from = { fov: usualFov, ...view },
      u = smooth(readAt.u);
    return Object.fromEntries(Object.keys(to).map((k) => [k, from[k] + (to[k] - from[k]) * u]));
  }
  // A device may take a moment to draw again after a gauge. One's own gesture waits for it, to be seen whole: the pause at the
  // end is shorter by as much.
  function awaken(now) {
    const own = flight?.own;
    if (!own || now >= flight.start) return;
    const late = clamp(now - own.seen - 34, 0, own.spare);
    own.seen = now;
    own.spare -= late;
    flight.start += late;
    flight.end -= late;
  }
  // The last shot again, in slow motion, for the throw `id`: lib/replay.mjs.
  let rerunFor = null;
  function rerun(id) {
    rerunFor = id;
    const move = state.g.last,
      sim = simulate(move, "fine"),
      detail = detailOf(move, sim),
      looks = looksOf(detail.at, sim.duration),
      { x, z } = sim.frames[0].find((p) => p.id === move.id),
      end = sim.frames.at(-1);
    flight = {
      ...sim,
      move, looks,
      review: id,
      look: null,
      eye: null,
      start: performance.now(),
      end: replayTime,
      shown: replayTime,
      contacts: [],
      noises: [],
      heard: sim.sounds,
      track: contactTrack(mapOf(map), move, sim),
      touch: sim.sounds.find((s) => s.type === "hit")?.t,
      // The crowd has already cheered.
      felt: true,
      spot: detail.spot,
      way: Math.atan2(detail.spot.x - x, detail.spot.z - z),
      box: reviewBox(detail.spot, end.filter((p) => !p.out && (p.k === 3 || p.id === move.id || p.id === detail.target?.id))),
    };
    opening = ringUntil = 0;
    returning = false;
  }
  function reviewed(now) {
    const { move, looks, start, frames, duration } = flight,
      age = clamp(now - start, 0, replayTime),
      shot = looks.findLast((l) => age >= l.from),
      time = timeAt(shot, age),
      narrow = W / H < 0.83,
      b = bounds(state.g.origin);
    if (flight.look !== shot) {
      flight.look = shot;
      // What came before the pictures leaves its hole, without a sound nor dust.
      const { heard: sounds } = flight;
      flight.contacts = sounds.filter((s) => s.t < time).map((s) => ({ ...s, time: -Infinity }));
      flight.sounds = sounds.filter((s) => s.t >= time);
      flight.noises = flight.track.filter((s) => s.t >= time && shownAt(shot, s.t) != null);
    }
    flight.share = time / duration;
    const balls = between(frames, flight.share);
    contacts(time, now);
    lastAt = now;
    dirty = false;
    view = 0;
    cut = gl ? shot.name : "play";
    if (!gl) look(flatView(focusOf(state.g) ?? flight.spot, narrow));
    else if (cut === "slow")
      look((flight.eye ??= slowView(flight.spot, flight.way, move.before.filter((p) => dist(p, flight.spot) > 0.1), b, W / H)));
    else look(planView(flight.box, free(narrow), W, H));
    back.style.display = "none";
    return { balls, running: true, moving: true };
  }
  // Back to the game. A computer that plays next begins its turn on screen from here.
  function settleReview(id) {
    turn.key = 0;
    returning = !televised && !calm;
    finish(id, true);
  }
  function shoulderArea(narrow, shooting) {
    const area = stage(narrow, commands(narrow));
    // Allow for the empty hand coming towards the camera in portrait training shots.
    if (narrow && aerial && shooting && state.g.drill) area.right -= W * 0.1;
    return area;
  }
  // Some places where the boule thrown passes in the air: the views from behind keep them in the picture.
  function wayOf(flight) {
    const { move, frames, firstDrop, duration } = flight,
      lands = (firstDrop?.t ?? duration) / duration;
    return (flight.passes ??= [0.15, 0.3, 0.45, 0.6, 0.8, 1].map((k) => between(frames, k * lands).find((p) => p.id === move.id)).filter(Boolean));
  }
  // The view behind one's own player, for the throw in progress. Null when he is not there, or once the player touched the
  // screen: the usual cameras do without him.
  function ownShot(narrow) {
    const { own, move, frames } = flight;
    if (!own || move.k === 3 || skipped === move.id) return null;
    const goal = (!isShot(move.aim.style) && jack({ balls: frames[0] })) || move.aim;
    return ownView(gestureFor(move), goal, wayOf(flight), shoulderArea(narrow, isShot(move.aim.style)), W, H, render.size(flight.person, flight.dress.look) * (headIn(gestureFor(move)) / gestures[gestureFor(move)].head), aerial);
  }
  // What the ring stays above, besides the usual commands: the field of the chat, and the larger console of a child.
  const underRing = (narrow) => (state.foot || 0) + (state.child && state.g.players[flight ? flight.move.actor : standing(state.g)]?.kid ? childFoot(narrow, H) : 0);
  // The height of the eye behind the ring, over the head of whoever stands there: see `overHead`. It goes up as they stand up, and never
  // moves during a gauge, a throw, nor while the player slides the target or marks a spot: both are drawn over everything anyway.
  let eyeAt = { y: eye.y, now: 0 },
    rising = false;
  function eyeNow(spot, narrow, now) {
    const { g, aim } = state,
      same = now - eyeAt.now < 1000;
    rising = false;
    if (flight || (gauging && same)) return eyeAt.y;
    let goal = eye.y;
    if (g.phase !== "jack" && settles(g)) {
      const who = standing(g);
      goal = overHead(spot, narrow, H, underRing(narrow), smooth(press), (headIn(gestureOf(isShot(aim.style))) + 0.2) * render.size(personOf(g, who), dressOf(g, who).look), g.balls.filter((p) => !p.out));
    }
    const y = !same || calm ? goal : eyeAt.y + (goal - eyeAt.y) * (1 - Math.exp((eyeAt.now - now) / 150));
    rising = Math.abs(goal - y) > 0.004;
    eyeAt = { y: rising ? y : goal, now };
    return eyeAt.y;
  }
  // The camera of the Vieux-Port: it follows the boule, then comes back above the circle.
  function followed(now) {
    const { g, aim, zoom } = state,
      b = bounds(g.origin),
      narrow = W / H < 0.83,
      // After a precision shot, the camera comes above the circle to show what is left in it.
      close = zoom || (!!g.tir && g.phase === "end");
    let balls = onGround(g),
      follow = 0,
      focus = focusOf(g) || aim;
    const running = !!flight;
    if (flight) {
      const age = Math.max(0, now - flight.start),
        time = throwTime(age / (flight.shown / flight.duration), flight.impact),
        t = time / flight.duration;
      flight.pictured = time;
      balls = between(flight.frames, clamp(t, 0, 1));
      const p = balls.find((p) => p.id === flight.move.id);
      if (p) flight.pos = p;
      focus = flight.pos || focus;
      if (flight.move.k !== 3 && t > 0.6)
        focus = (g.tir ? g.tir.spot : balls.find((p) => p.k === 3)) || focus;
      follow = smooth(clamp(t * 1.45, 0, 1));
      contacts(time, now);
    }
    const dt = clamp((now - lastAt) * 0.001, 0.001, 0.1);
    lastAt = now;
    let targetZoom = close && !running ? 1 : 0;
    view += (targetZoom - view) * (1 - Math.exp(-dt * 12));
    if (Math.abs(view - targetZoom) < 0.002) view = targetZoom;
    if (ringUntil && !opening && now > ringUntil) leaveRing();
    if (!dirty && !running && !returning && !opening && !ringUntil && view === targetZoom) return null;
    dirty = false;
    // High enough to tell apart the boules around the jack, from a constant distance.
    const seen = focusOf(g) || { x: -g.origin.x * 0.55, z: 8.25 };
    const throwing = flight ? flight.move.k === 3 : g.phase === "jack",
      from = throwing ? { x: -g.origin.x * 0.55, z: 8.25 } : seen,
      own = flight && ownShot(narrow);
    if (own) follow = ownFollow(follow, flight.pictured);
    let { x: cx, y: cy, z: cz, pitch, yaw, fov = usualFov } = own || (g.tir ? tirView : !gl ? flatView : throwing ? jackView : playView)(from, narrow, H, underRing(narrow), smooth(press), eyeNow(from, narrow, now));
    if (close && !running && view > 0) {
      const pivot = focusOf(g) || { x: 0, z: 8.25 };
      const h = focusOf(g) ? (narrow ? 3.9 : 2.7) : narrow ? 8.2 : 7;
      const nextPitch = 1.18;
      cx += (pivot.x - cx) * view;
      cy += (h - cy) * view;
      cz += (pivot.z - h / Math.tan(nextPitch) - cz) * view;
      pitch += (nextPitch - pitch) * view;
      yaw -= yaw * view;
      fov += (usualFov - fov) * view;
    } else if (flight && (!throwing || !gl)) {
      // A pointed boule is aimed well before the jack: the camera goes to where it is headed.
      const aimAt = (!g.tir && !isShot(flight.move.aim.style) && jack({ balls: flight.frames[0] })) || flight.move.aim;
      const goalZ = Math.max(0.2, aimAt.z - followView.back),
        gone = gl && chase(aimAt, 0, flight.pos, narrow),
        to = gone || { x: aimAt.x, z: goalZ, y: followView.y, pitch: followView.pitch, yaw: 0, fov: eye.fov };
      cx += (to.x - cx) * follow;
      cz += (to.z - cz) * follow;
      cy += (to.y - cy) * follow;
      pitch += (to.pitch - pitch) * follow;
      yaw += (to.yaw - yaw) * follow;
      fov += (to.fov - fov) * follow;
      if (!gone && follow > 0.86) {
        const f = smooth((follow - 0.86) / 0.14);
        cz += clamp(focus.z - aimAt.z, -1.2, 1.2) * f;
        cx += clamp(focus.x - aimAt.x, -0.82, 0.82) * f;
      }
      pitch -= 0.21 * runAway(balls);
    } else if (flight?.swing && gl && !calm) {
      ({ x: cx, z: cz, yaw } = follows({ x: cx, z: cz, yaw }, now));
    }
    // Between two mènes, the boules, above the result.
    const resting = gl && !running && g.phase === "end" && !g.tir && !isLaidOut(g) && !!focusOf(g) && view === 0;
    // The camera leaves with the boule and goes past him: he is in the picture until then.
    cut = resting ? "result" : own && cz < 0.5 ? "own" : "play";
    if (resting) ({ x: cx, y: cy, z: cz, pitch, yaw, fov = usualFov } = resultView(seen, narrow));
    if (opening && !running) ({ x: cx, y: cy, z: cz, pitch, yaw, fov = usualFov } = parkView(b, narrow));
    else if (tracing(g)) ({ x: cx, y: cy, z: cz, pitch, yaw, fov } = traceView(b, narrow));
    else if (ringUntil && !running) ({ x: cx, y: cy, z: cz, pitch, yaw, fov = usualFov } = ringView(narrow));
    else if (returning) {
      const mix = 1 - Math.exp(-9 * dt),
        goal = { y: cy, z: cz };
      cx = cam.position.x + (cx - cam.position.x) * mix;
      cy = cam.position.y + (cy - cam.position.y) * mix;
      cz = -cam.position.z + (cz + cam.position.z) * mix;
      pitch = -cam.rotation.x + (pitch + cam.rotation.x) * mix;
      yaw = -cam.rotation.y + (yaw + cam.rotation.y) * mix;
      fov = cam.fov + (fov - cam.fov) * mix;
      if (Math.hypot(cz - goal.z, cy - goal.y) < 0.025 || zoom || running) returning = false;
    }
    const game = flight && gameAfter(g, balls, flight.pictured, now, null);
    if (game) cut = "game";
    look(game || { x: cx, y: cy, z: cz, yaw, pitch, fov });
    const horizon = project(0, 0, b.far + 0.72).y;
    back.style.height = Math.max(1, horizon + 6) + "px";
    back.style.display = horizon < 0 ? "none" : "block";
    return { balls, running, moving: returning || opening || ringUntil || view !== targetZoom };
  }
  // Someone else plays, a person or a computer: the plan of the game, on all maps. Between friends on
  // the same screen, everyone keeps the view from the circle.
  const watching = () => {
    const { g, canPlay, rival } = state;
    return !!gl && !!rival && !canPlay && !g.tir && (isLive(g) || !!flight);
  };
  // What the plan shows now, on its way to what it should show.
  let plan = null,
    // The views of the turn of someone else: the throw they are for, since when, the one on air when the
    // boule left, and the throw for which the player asked for the plan. `player`: whether the one in the ring is shown.
    // `view`: the name of the one on screen. `helps`: a teammate gets ready. `stays`: the plan then
    // stays until the throw, when there are boules to judge or once someone has shown a spot.
    turn = { key: 0, since: 0, gesture: null, player: false, view: "", helps: false, stays: false },
    skipped = 0,
    // The names of the views already shown during the turns of others, the latest first, and how many there have been.
    aired = [],
    airedCount = 0,
    // Whether the last picture was of someone else's turn.
    watchedLast = false,
    // The same for the measures.
    measuredLast = false;
  // Whether this game can show the player in the ring, not alone against a target, and whether the one of the
  // seat `who` can be there. A slow moment never takes him away for good, nor in the middle of a view from close by.
  const staged = (g) => !!gl && !calm && !g.tir,
    present = (g, who = g.turn) => staged(g) && render.has(personOf(g, who), dressOf(g, who).look),
    // Who celebrates a won game: the one who threw the last boule, if his team won, or the first of the winners.
    winner = (g) => (g.last && g.last.actor % 2 === g.lead ? g.last.actor : g.lead);
  // Where he throws: towards the jack or the boule to hit, then along the true way of the boule.
  // The view behind the ring turns with the jack that leaves his hand.
  function follows(view, now) {
    const wait = 1000 * flight.swing.long;
    return behindThrow(view, facing(state.g) * goesBehind(now - flight.start + wait, wait, flight.end + wait, !!state.g.last?.fault));
  }
  function facing(g) {
    if (flight) {
      const p = between(flight.frames, Math.min(1, 0.25 / flight.duration)).find((p) => p.id === flight.move.id);
      return (flight.yaw ??= Math.atan2(p.x, p.z));
    }
    const spot = shownAim(g) || (g.call && foe(g)) || jack(g) || { x: -g.origin.x * 0.55, z: 8.25 };
    return Math.atan2(spot.x, spot.z);
  }
  // His moments: at the entrance of a hall, at the end of a carreau, and once the game is won if the page asks for it.
  // `who`: his seat. `since`: when the moment began.
  function honour(now) {
    const { g } = state,
      moment = (name, who, since) => (present(g, who) ? { ...(star?.name === name ? star : { name, yaw: facing(g) }), who, since } : null);
    hailed = state.hail ? hailed || now : 0;
    if (gauging || !staged(g) || flight?.review) return null;
    if (flight) {
      const { move, start } = flight;
      if (move.call !== "carreau" || state.zoom || skipped === move.id || !present(g, move.actor)) return null;
      const at = (flight.praised ??= praiseAt(flight) ?? Infinity),
        since = start + at;
      if (now < since) return null;
      // The crowd behind him is on its feet.
      react(g, now);
      return moment("carreau", move.actor, since);
    }
    if (opening) {
      const since = opening - (1 - timing.entrance) * openingTime;
      return site.intro && now >= since ? moment("entrance", g.turn, since) : null;
    }
    return hailed ? moment("victory", winner(g), hailed) : null;
  }
  // Puts one of the views of `pool` on air: see `nextView`.
  function air(pool) {
    const name = nextView(pool, aired, drawOf(state.g.id, airedCount++));
    aired = [name, ...aired].slice(0, 12);
    return name;
  }
  // The view to show now while someone else plays: its name, its number and since when, in ms.
  function watchNow(now) {
    const { g, zoom } = state,
      key = flight ? flight.move.id : g.seq + 1,
      above = { name: "plan", n: 0, age: 0 },
      computer = !!g.players[flight ? flight.move.actor : g.turn]?.bot,
      // A call may hand the turn over to a teammate, who then stands up or crouches. The computer may take a place.
      said = flight ? turn.said : `${g.turn} ${g.call} ${personOf(g, g.turn)}`;
    if (turn.key !== key || (turn.player && turn.said !== said)) {
      const cheer = flight || turn.key === key || isReplayed(g) ? 0 : cheerOf(g),
        yaw = facing(g);
      turn = {
        key, said, since: now, gesture: null, last: null, scenes: [], cheer, yaw, turned: now,
        player: false,
        // When a computer throws, on the clock of `now`.
        due: computer ? now + Math.max(state.pause ?? 0, cheer) : null,
      };
    }
    // Once the boule has left, the game already knows who comes next.
    if (!flight) {
      turn.helps = !!state.helps;
      turn.stays = turn.helps && (turn.stays || hasGame(g) || !!state.pings?.length);
    }
    // The first time, he may turn up in the middle of a turn: there must be time left to see him throw. Without him, no view
    // comes close to an empty ring.
    if (!flight) turn.player = present(g) && (turn.player || turn.due === null || turn.since === now || turn.due - now > timing.swing);
    if (zoom || skipped === key || (turn.stays && !flight)) return above;
    const age = now - turn.since,
      alone = flight ? !flight.player : !turn.player;
    // The scenery stays around the terrain: the plan would hide it, and there is no boule to compare yet.
    if (tracing(g)) return { name: "trace", n: 0, age };
    if (flight?.move.k === 3) return { name: "jack", n: 0, age };
    // A hall that celebrates a shot: the whole of it, before the views of the next throw. A computer throws right after:
    // its gesture is seen from the start.
    if (!flight && age < turn.cheer - (turn.player && computer ? timing.swing : 0)) return { name: "hall", n: 0, age };
    // One view of the place is enough before the jack.
    if (!flight && g.phase === "jack") return { name: "wide", n: 0, age };
    if (!flight) {
      const { n, plan } = watchTurn(age),
        // Bare ground from above says nothing to a teammate: another view of the place instead.
        fromTop = plan && !turn.helps;
      // The one who can be shown has just come, or gone.
      if (turn.alone !== alone) turn.scenes = [];
      turn.alone = alone;
      const name = fromTop
        ? "plan"
        : (turn.scenes[n] ??= air(
            // A computer throws at once: the view that sees it get ready goes on during its gesture.
            alone ? pools.alone.ready : computer ? pools.ready.filter((name) => name !== "side") : pools.ready,
          ));
      turn.on = name;
      turn.pose = nextGesture(g);
      return { name, n: name === "player" ? portrait(frameOf(g, g.turn, nextGesture(g)), key, !computer, true) : n, age };
    }
    const { move, duration, share = 0 } = flight,
      shot = isShot(move.aim.style),
      kind = shot ? "shot" : "point",
      // The right throw of a challenge is there to be learnt: the gesture, then its whole way from above.
      learns = flight.player && g.cent?.mirror;
    // The view does not change during the gesture.
    if (!turn.gesture) {
      const pool = learns ? ["player"] : alone ? pools.alone.throws : pools.throws[kind],
        // The one on screen goes on when a computer throws from the pose it was in, unless a shot has not been seen from the front for a while. Nobody knows
        // when a person throws: another view then hides that the gesture jumps.
        stays = computer && pool.includes(turn.on) && turn.pose === gestureFor(move) && !(shot && !alone && !aired.slice(0, 6).includes("face")),
        name = stays ? turn.on : air(pool);
      // It turns to the true way of the boule while his arm comes forward.
      turn.joins = stays && turn.framed?.name === name ? { from: turn.framed.view, at: now } : null;
      turn.gesture = { name, n: name === "player" ? portrait(frameOf(g, move.actor, gestureFor(move)), key, !computer) : (turn.scenes.length || 1) - 1 };
    }
    const { name } = turn.gesture,
      until = shot ? strikes(flight) : (flight.near ??= arrival(flight, jack({ balls: flight.frames[0] }) ?? move.aim));
    if (share * duration < Math.min(until, 0.7 * duration, name === "player" ? timing.leave : Infinity)) return { ...turn.gesture, age };
    flight.closeAt ??= now;
    turn.last ??= learns ? "plan" : !alone && lasts(name) ? name : air(alone ? pools.ends[kind].filter((name) => !lasts(name)) : pools.ends[kind]);
    return { name: turn.last, n: 0, age: now - flight.closeAt, end: true };
  }
  const stand = (key, since, now, narrow) => {
    const { g } = state;
    cut = "wide";
    look(grandView(mapOf(map), key, g.origin, jack(g), narrow, calm ? 0 : (now - since) / 9000, isTurned(site, g)));
    back.style.display = "none";
  };
  // What the banners leave free of the screen while someone else plays, in points.
  const free = (narrow) => {
    const low = H <= 550;
    if (narrow) covers();
    return { left: 8, right: W - 8, top: narrow ? Math.max(128, scoreEnd + 8) : low ? 56 : 84, bottom: H - (narrow ? 74 + (state.foot || 0) : low ? 82 : 92) };
  };
  // The same for a person: his head fits between the score and the buttons of a screen held sideways, and under the turn.
  // `panel`: what the page shows at the bottom of the screen, in points, when it is more than a message. `offer`: the button
  // « Ralenti » is in the middle, 182 points wide. He stands under it on a phone held upright, beside it elsewhere.
  const stage = (narrow, panel = 0, offer = false) => {
    const area = narrow
      ? { ...free(narrow), ...(offer && { top: scoreEnd + 80 }) }
      : H <= 550
        ? { left: offer ? W / 2 + 50 : 290, right: W - 170, top: 12, bottom: H - 62 }
        : { left: offer ? W / 2 + 100 : 8, right: W - 8, top: W <= 1100 ? 166 : offer ? 100 : 76, bottom: H - 78 };
    return { ...area, bottom: Math.min(area.bottom, H - panel) };
  };
  // What the commands of whoever throws take at the bottom of the screen, then the gauges they stopped, in points.
  const commands = (narrow) => (narrow ? 196 : H <= 550 ? 112 : 198) + (state.foot || 0);
  // Every view of someone else's turn but the plan.
  function scene({ name, n, age, end }, now, balls, narrow) {
    const { g } = state;
    if (name === "player") {
      const gesture = frameOf(g, flight ? flight.move.actor : g.turn, flight ? gestureFor(flight.move) : nextGesture(g)),
        id = gesture + n;
      // The camera stays where it was put, even when he turns a little to throw.
      if (turn.stand?.id !== id) turn.stand = { id, yaw: facing(g), since: now, offer: !flight && mayReplay(g, state.viewer) };
      cut = name;
      look(playerView(gesture, n, turn.stand.yaw, bounds(g.origin), stage(narrow, 0, turn.stand.offer), W, H, clamp((now - turn.stand.since) / 9000, 0, 1), render.size(flight ? flight.person : personOf(g, g.turn), flight ? flight.dress.look : dressOf(g, g.turn).look)));
      back.style.display = "none";
      return;
    }
    if (name === "wide") return stand(turn.key + n, turn.since, now, narrow);
    // The view of the first mène.
    if (name === "hall") return stand(1, turn.since, now, narrow);
    const b = bounds(g.origin),
      middle = { x: -g.origin.x * 0.55, z: 8.25 };
    if (name === "trace" || name === "jack") {
      const ball = flight && !calm && balls.find((p) => p.id === flight.move.id);
      cut = name;
      look(name === "trace" ? traceView(b, narrow) : ball ? jackFollow(middle, ball, narrow) : jackView(middle, narrow));
      back.style.display = "none";
      return;
    }
    // The jack where it is on screen: a boule may push it.
    const spot = balls.find((p) => p.k === 3 && !p.out) ?? middle,
      thrown = flight && balls.find((p) => p.id === flight.move.id),
      push = calm ? 0 : clamp(age / 9000, 0, 1),
      shoots = flight && isShot(flight.move.aim.style),
      // What this throw is about: the camera does not move when the boules do.
      aimed = (shoots && flight.move.aim) || (flight && jack({ balls: flight.frames[0] })) || spot,
      beyond = lasts(name) ? acrossView(aimed, b, stage(narrow), W, H, 0, name) : null,
      gone = end && chase((!isShot(flight.move.aim.style) && jack({ balls: flight.frames[0] })) || flight.move.aim, flight.share, thrown, narrow),
      game = end && gameAfter(g, balls, flight.share * flight.duration, now, gone ? null : beyond ? [beyond] : impactViews(b, narrow), !["shot", "chase", "game"].includes(cut));
    cut = game ? "game" : gone ? "chase" : name;
    let shown =
      game || gone || beyond || (name === "back"
        ? backView(narrow, aimed)
        : name === "circle"
        ? playView(jack({ balls: flight?.frames[0] ?? balls }) ?? spot, narrow, H, underRing(narrow))
        : name === "low"
          ? turn.player
            ? acrossView(turn.goal ??= spot, b, stage(narrow), W, H, push)
            : lowView(spot, b, narrow, push)
          : name === "side"
            ? sideView(shoots ? aimed : spot, b, narrow, push, thrown)
            : name === "shot"
              ? shotView(flight.move.aim, b, narrow, runAway(balls))
              : closeOn(spot, thrown, calm ? 0 : clamp(age / 1500, 0, 1), narrow));
    if (!end && ["back", "face", "corner"].includes(name)) {
      const { joins } = turn,
        u = flight && joins ? smooth(clamp((now - joins.at) / 400, 0, 1)) : 1;
      if (u < 1) shown = Object.fromEntries(Object.entries(shown).map(([k, to]) => [k, joins.from[k] + (to - joins.from[k]) * u]));
      if (!flight) turn.framed = { name, view: shown };
    }
    look(shown);
    back.style.display = "none";
  }
  // Behind whoever plays, as for one's own throw: them on the left, the game and the way of the boule on the right.
  function backView(narrow, goal) {
    const { g } = state,
      gesture = frameOf(g, flight ? flight.move.actor : g.turn, flight ? gestureFor(flight.move) : nextGesture(g)),
      [person, { look: worn }] = flight ? [flight.person, flight.dress] : [personOf(g, g.turn), dressOf(g, g.turn)];
    return ownView(gesture, goal, flight ? wayOf(flight) : [], stage(narrow), W, H, render.size(person, worn));
  }
  // Close to the jack, but the thrown boule stays in the picture when it stops far from it.
  function closeOn(goal, thrown, push, narrow) {
    const p = thrown || goal,
      far = 0.35 * clamp(Math.hypot(p.x - goal.x, p.z - goal.z) / 2, 0, 1);
    return closeView({ x: goal.x + (p.x - goal.x) * far, z: goal.z + (p.z - goal.z) * far }, push, narrow);
  }
  function spectate(now) {
    const { g, zoom } = state,
      b = bounds(g.origin),
      narrow = W / H < 0.83,
      dt = clamp((now - lastAt) * 0.001, 0.001, 0.1);
    lastAt = now;
    let balls = onGround(g),
      thrown = null,
      spot = jack(g);
    if (flight) {
      const time = thrownFor(now);
      flight.share = time / flight.duration;
      balls = between(flight.frames, flight.share);
      contacts(time, now);
      // The plan does not move while the jack flies: nothing tells where it will stop.
      if (flight.move.k === 3) spot = flight.share < 1 || g.last.fault ? null : spot;
      else {
        spot = balls.find((p) => p.k === 3);
        thrown = calm ? { x: 0, z: 0 } : balls.find((p) => p.id === flight.move.id);
      }
    }
    dirty = false;
    const shown = watchNow(now);
    turn.view = shown.name;
    if (shown.name !== "plan") {
      scene(shown, now, balls, narrow);
      returning = false;
      view = 0;
      return { balls, running: !!flight, moving: true };
    }
    const goal = planBox(spot, balls.filter((p) => p.k !== 3 && !p.out && p !== thrown), thrown, b, zoom, turn.helps && !flight, flight?.move.k === 3);
    let moving = false;
    if (cut !== "plan" || calm || !plan) plan = goal;
    else {
      const u = 1 - Math.exp(-dt * 6);
      plan = { ...plan };
      for (const k in goal) {
        plan[k] += (goal[k] - plan[k]) * u;
        if (Math.abs(goal[k] - plan[k]) < 0.003) plan[k] = goal[k];
        else moving = true;
      }
    }
    cut = "plan";
    returning = false;
    view = 0;
    look(planView(plan, free(narrow), W, H));
    back.style.display = "none";
    return { balls, running: !!flight, moving };
  }
  // The player has opened the measures: the game from straight above, whoever plays, beside their list.
  const measuring = () => !!gl && !!state.measure && !flight && !state.g.tir && !!jack(state.g);
  // The part of the screen that the list and the score leave free, in points.
  function besideList() {
    const from = hud.getBoundingClientRect(),
      list = hud.parentElement.querySelector(".measures > aside")?.getBoundingClientRect(),
      score = hud.parentElement.querySelector(".topscore, .score, .tirscore")?.getBoundingClientRect(),
      // On a phone held sideways, the score is beside the game. Elsewhere, above.
      low = H <= 550;
    return {
      left: (low && score ? score.right - from.left : 0) + 8,
      right: (list ? list.left - from.left : W) - 8,
      top: (!low && score ? score.bottom - from.top : 0) + 10,
      bottom: H - 12,
    };
  }
  function measured(now) {
    const { g } = state,
      spot = jack(g),
      best = ranking(g)[0],
      area = besideList(),
      // Room for the ranks of the boules on the edge.
      room = 16;
    lastAt = now;
    dirty = returning = false;
    view = 0;
    cut = "plan";
    look(planView(measureBox(spot, g.balls.filter((p) => p.k !== 3), best ? dist(best, spot) - radius(best.k) : 0), { left: area.left + room, right: area.right - room, top: area.top + room, bottom: area.bottom - room }, W, H));
    back.style.display = "none";
    return { balls: onGround(g), running: false, moving: false };
  }
  // The circle to beat, in the color of the team that has the point, and the rank of each boule, the same as in the list.
  function drawMeasures() {
    const { g } = state,
      spot = jack(g),
      at = project(spot.x, 0, spot.z),
      area = besideList(),
      places = ranking(g).map((p) => ({ p, q: seenAs(p) })),
      best = places[0]?.p;
    if (best) {
      const r = dist(best, spot) - radius(best.k);
      c.save();
      // It goes under the boules, which are sometimes drawn larger than they are.
      c.beginPath();
      c.rect(0, 0, W, H);
      for (const { q } of places) {
        c.moveTo(q.x + q.size, q.y);
        c.arc(q.x, q.y, q.size, 0, tau);
      }
      c.clip("evenodd");
      drawRing(spot.x, spot.z, r, "#fffdf4", 5);
      drawRing(spot.x, spot.z, r, points(g).n ? colorHex[best.team] : "#0a2141", 2.6);
      c.restore();
    }
    c.font = '900 13px "Nunito Variable", sans-serif';
    const taken = [{ x: at.x, y: at.y, r: 7 }, ...places.map(({ q }) => ({ x: q.x, y: q.y, r: q.size + 3 }))],
      half = 10;
    places.forEach(({ p, q }, i) => {
      const away = Math.atan2(q.y - at.y, q.x - at.x),
        inside = (x, y) => x > area.left + half && x < area.right - half && y > area.top + half && y < area.bottom - half,
        seen = inside(q.x, q.y),
        free = ({ x, y }) => inside(x, y) && !taken.some((t) => Math.hypot(t.x - x, t.y - y) < t.r + half),
        spots = [0, 12, 26, 42].flatMap((far) =>
          [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2.1, -2.1, 2.6, -2.6, PI].map((turn) => ({
            x: q.x + Math.cos(away + turn) * (q.size + half + 4 + far),
            y: q.y + Math.sin(away + turn) * (q.size + half + 4 + far),
            far,
          })),
        ),
        // Outside the picture: on its edge, with a point towards the boule.
        { x, y, far } = seen
          ? (spots.find(free) ?? spots[0])
          : { x: clamp(q.x, area.left + half + 8, area.right - half - 8), y: clamp(q.y, area.top + half + 8, area.bottom - half - 8), far: 0 };
      taken.push({ x, y, r: half });
      const color = rankHex[p.team];
      if (far) {
        for (const [width, ink] of [[3.8, "#fff"], [1.8, color]]) {
          c.beginPath();
          c.moveTo(q.x, q.y);
          c.lineTo(x, y);
          c.lineWidth = width;
          c.strokeStyle = ink;
          c.stroke();
        }
      }
      if (!seen) {
        const to = Math.atan2(q.y - y, q.x - x);
        c.beginPath();
        c.moveTo(x + Math.cos(to) * (half + 8), y + Math.sin(to) * (half + 8));
        c.lineTo(x + Math.cos(to + 0.7) * half, y + Math.sin(to + 0.7) * half);
        c.lineTo(x + Math.cos(to - 0.7) * half, y + Math.sin(to - 0.7) * half);
        c.closePath();
        c.fillStyle = color;
        c.fill();
      }
      circle(c, x, y, half, color, "#fff", 1.6);
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillStyle = "#fff";
      c.fillText(i + 1, x, y + 0.5);
    });
  }
  // A boule in the hand of `who`, among those of the game.
  const holding = (who) => (id, k, { p, q }) => ({ id, k, player: who, x: p.x, y: p.y, z: -p.z, q });
  // His gesture in one of his moments. The boules on the ground stay as they are.
  let praised = { id: 0, t: 0, now: 0 };
  function celebrate(now, balls) {
    const { g } = state,
      { name, who, since, yaw } = star,
      { gesture } = moments[name],
      t = momentAt(name, now - since),
      { right, left } = render.pose({ gesture, t, yaw, team: who % 2, ...dressOf(g, who) }),
      { kit } = g.players[who],
      hold = holding(who),
      list = [...balls];
    // A hall that celebrates a shot goes on with the same gesture: see `cast`.
    if (name === "carreau") praised = { id: g.last.id, t, now };
    player = { t };
    onStage = who;
    // The winner has his two fists up.
    if (name === "victory") return list;
    if (t < 0) list.push(hold(-2, kit, right));
    if (g.left[who] > (t < 0 ? 1 : 0)) list.push(hold(-1, kit, left));
    return list;
  }
  // Puts the player in his gesture when the view shows him. Returns the boules as they are then drawn: the next one is in his
  // hand, and flies from there to where it lands. The rest of the game only knows the true way. `before`: the last view.
  function cast(now, balls, before) {
    const last = player;
    player = null;
    onStage = -1;
    if (star) return celebrate(now, balls);
    if (cut === "own") return tossed(now, balls, facing(state.g));
    // The view behind the ring, whoever throws, and the wide one that opens one's own game.
    if (cut === "play" || cut === "jack" || (cut === "wide" && !watching())) {
      const same = before === cut ? last : undefined;
      return flight ? leaving(now, balls, same) : settles(state.g) ? ready(now, balls, same) : balls;
    }
    if (!turn.player || !["player", "low", "wide", "back", "face", "corner"].includes(cut)) return inTheAir(now, balls);
    const { g } = state,
      { key } = turn,
      // The hall celebrates a shot: the one who threw it is still in the ring.
      glad = !flight && turn.view === "hall",
      who = flight ? flight.move.actor : glad ? g.last.actor : g.turn;
    if (flight ? !render.has(flight.person, flight.dress.look) : !present(g, who)) return inTheAir(now, balls);
    const { kit, bot } = g.players[who],
      waits = !flight && g.phase === "jack",
      gesture = waits || glad ? "tire" : nextGesture(g),
      age = now - turn.since,
      t = glad
        ? praised.id === g.last.id ? gladAt(now - praised.now, praised.t) : gladAt(age)
        : waits
          ? idleAt(age)
          : waitingAt(gesture, age, bot ? turn.due - turn.since : null),
      hold = holding(who);
    // He turns to where he throws.
    turn.yaw += (facing(g) - turn.yaw) * (1 - Math.exp((turn.turned - now) / 70));
    turn.turned = now;
    if (flight) return tossed(now, balls, turn.yaw);
    const { right, left } = render.pose({ gesture, t, yaw: turn.yaw, free: g.left[who] <= (glad || waits ? 0 : 1), jack: waits, team: who % 2, ...dressOf(g, who) }),
      list = [...balls];
    if (!glad) list.push(hold(key, waits ? 3 : kit, right));
    // Another one waits in his left hand.
    if (g.left[who] > (glad || waits ? 0 : 1)) list.push(hold(-1, kit, left));
    player = { t };
    onStage = who;
    return list;
  }
  // Who stands in the ring, when it is seen: whoever plays, then whoever has just thrown, who looks at the boules (#271).
  const standing = (g) => (isLive(g) || !g.last || !g.players[g.last.actor] ? g.turn : g.last.actor);
  // Whether they are there while one aims, in the view from behind it.
  const settles = (g) => present(g, standing(g)) && !tracing(g) && !(opening && cut === "play") && !(state.zoom && view === 1);
  // While one aims, he is in front of the camera, from behind (#39): crouched to point, standing to shoot, turned to where one
  // aims. His arm goes back with the jack that one pulls. `last`: who was there on the last picture, if it was this very view:
  // he never comes nor changes at once. Undefined after a cut.
  function ready(now, balls, last) {
    // The camera glides back from the jack: he comes with it.
    if (cam.position.z < 0.4) return balls;
    const { g, aim, run } = state,
      who = standing(g),
      // The boule has gone, the next one is not there yet.
      empty = !isLive(g),
      { kit } = g.players[who],
      waits = g.phase === "jack",
      power = !waits ? null : run != null ? powerOf(tremble(run, now).d) : now - loose.at < 1200 ? loose.power : null,
      does = power != null ? "pulls" : waits ? "tire" : gestureOf(isShot(aim.style)),
      gesture = waits ? "tire" : does,
      // The time stands still during a gauge.
      at = sidelines.time(now),
      yaw = aim.idle ? facing(g) : Math.atan2(aim.x, aim.z),
      stays = last?.who === who;
    if (!mine || !stays || last.thrown) {
      if (stays) render.keep();
      mine = { does, since: at, yaw: stays ? last.yaw : yaw, seen: now, rises: stays ? now : -Infinity, takes: manner.rises };
    } else if (mine.does !== does) {
      render.keep();
      Object.assign(mine, { does, since: at, rises: now, takes: power == null ? manner.rises : manner.pulls });
    }
    // The last picture before a gauge stays there: he is at the end of what he was doing.
    mine.yaw += (yaw - mine.yaw) * (gauging ? 1 : 1 - Math.exp((mine.seen - now) / manner.turns));
    // Seen from behind the ring, someone else keeps their own gestures (`motion` of their look).
    const his = state.local ? !g.players[who].bot : who === state.viewer,
      own = his ? styleIn(gesture, g.drill, waits) ?? usualOwn : null;
    const wind = preparing && gesture === "tire" && !waits ? preparing.sample(now) : null,
      much = wind ? 1 - smooth(wind.blend) : gauging ? 0 : 1 - smooth(clamp((now - mine.rises) / mine.takes, 0, 1)),
      { right, left } = render.pose({ gesture, profile: own, breath: !wind && his && profile?.ritual && !waits && gesture === "tire" && power == null ? breathAt(g.seq, who, at - mine.since, profile) : 0, t: wind ? wind.t : power == null ? idleAt(at - mine.since, gesture, own?.of === gesture ? own.calm : undefined) : armAt(power), yaw: mine.yaw, team: who % 2, ...dressOf(g, who), much }),
      hold = holding(who),
      held = empty ? [] : [hold(-2, waits ? 3 : kit, right)];
    // Another one waits in his left hand.
    if (!(g.drill && gesture === "tire" && profile) && g.left[who] > (waits || empty ? 0 : 1)) held.push(hold(-1, kit, left));
    player = { t: -1, who, yaw: mine.yaw, behind: cut === "play", idle: !wind && !much && power == null };
    return [...balls, ...held];
  }
  // His throw, when the view behind the ring shows it: the jack, or a boule that takes long to land. `last`: as for `ready`.
  function leaving(now, balls, last) {
    const { move, own } = flight;
    if (!(own || (flight.player && move.k === 3)) || cam.position.z < 0.4) return inTheAir(now, balls);
    // From where he was.
    if (last && !last.thrown) {
      render.keep();
      flight.joins = { at: now, yaw: last.yaw };
    }
    const { joins } = flight,
      much = joins ? 1 - smooth(clamp((now - joins.at) / manner.joins, 0, 1)) : 0,
      yaw = facing(state.g),
      list = tossed(now, balls, yaw + (joins ? (joins.yaw - yaw) * much : 0), much);
    Object.assign(player, { who: move.actor, yaw: flight.yaw, behind: true, thrown: true });
    return list;
  }
  // The edge of the soft patch that shows where one aims.
  const patch = (style, kit) => tuning[isShot(style) ? "shot" : "point"].zone[kit] * (style === 4 ? tuning.point.roll.zone : 1);
  // Where the boule thrown is seen, `time` seconds into the throw. `p`: where the game has it.
  const flownAt = (p, time) => (flight.release && (time < flight.lands || flight.release.side) ? fromHand(p, flight.release, 1 - time / flight.lands) : p);
  // The boules once one of them has left his hand. In every view: the camera may go past him before it lands.
  function inTheAir(now, balls) {
    if (!flight) return balls;
    const { move, start, own, player } = flight;
    // Out of the picture, his arm still comes forward: no boule waits in the air.
    if (now < start) return own || player ? balls.filter((p) => p.id !== move.id) : balls;
    const time = thrownFor(now);
    return balls.map((p) => (p.id === move.id ? flownAt(p, time) : p));
  }
  // The noises of his gesture (#67), like those of the throw: given to the audio clock a little ahead. Only when he looks close:
  // none from the far end of the terrain. One that would come too late, after a slow picture or in wireless headphones, is left out.
  function rustle() {
    const { start, rustles } = flight,
      wait = () => start / 1000 + rustles[0].t - performance.now() / 1000 - lag();
    while (rustles?.length && wait() < 0.1) {
      const when = wait(),
        { what, force } = rustles.shift(),
        // Share of the height of the screen that he would take, standing.
        tall = (1.7 * project(0, 1, 0).scale) / H,
        near = force * clamp((tall - 0.1) / 0.25, 0, 1);
      if (when > -0.1 && near > 0) fx(what, { near, when: Math.max(0, when) });
    }
  }
  // The same during the throw: the boule, or the jack, leaves his hand. `much`: what is left of the pose he was in.
  function tossed(now, balls, yaw, much) {
    const { g } = state,
      { move, start, swing } = flight,
      who = move.actor,
      { kit } = g.players[who],
      t = (now - start) / 1000,
      hold = holding(who),
      // He stands to throw the jack.
      gesture = move.k === 3 ? "tire" : gestureFor(move),
      ownStyle = flight.own ? styleIn(gesture, g.drill, move.k === 3) ?? usualOwn : null,
      pose = (t, yaw, much) => render.pose({ gesture, t, yaw, team: who % 2, ...flight.dress, free: !g.left[who], jack: move.k === 3, much, profile: ownStyle, lean: ownStyle?.reaction ? tensionAt(g.left, scoreShown(g, true), move, t, profile ?? undefined) : 0 });
    // By then, he has turned to where he throws.
    flight.release ??= { ...releaseOf(flight, (t) => hold(move.id, move.k, pose(t, facing(g)).right)), ...swing };
    const { right, left } = pose(throwingAt(flight.release, t), yaw, much),
      list = t < 0 ? [...balls.filter((p) => p.id !== move.id), inHand(hold(move.id, move.k, right), flight.release, t)] : [...inTheAir(now, balls)];
    if (!(ownStyle?.empty && gesture === "tire") && g.left[who] > 0) list.push(hold(-1, kit, left));
    player = { t };
    rustle();
    return list;
  }
  // The way of the boule thrown, seen from above: dotted in the air, plain once it rolls. It never
  // goes further than the boule.
  function drawTrail(color) {
    const { frames, firstDrop, duration, move, share } = flight,
      last = Math.floor(share * (frames.length - 1)),
      drop = Math.min(last, Math.round(((firstDrop?.t ?? duration) / duration) * (frames.length - 1))),
      line = (from, to, dash) => {
        const step = Math.max(1, Math.floor((to - from) / 40)),
          points = [];
        for (let i = from; i <= to; i += step) points.push(i);
        points.push(to);
        c.setLineDash(dash);
        for (const [ink, width] of [["#fffdf4", 5], [color, 2.6]]) {
          c.beginPath();
          for (const i of points) {
            const at = frames[i].find((p) => p.id === move.id);
            if (!at) continue;
            const p = flownAt(at, (i / (frames.length - 1)) * duration);
            // On the ground, under the boule: its height would bend the line.
            const q = project(p.x, 0, p.z);
            c.lineTo(q.x, q.y);
          }
          c.strokeStyle = ink;
          c.lineWidth = width;
          c.stroke();
        }
      };
    c.save();
    c.lineCap = c.lineJoin = "round";
    c.globalAlpha = 0.8;
    line(0, drop, [1, 9]);
    if (last > drop) line(drop, last, []);
    c.restore();
  }
  // The boule that has the point: its gap, the same as on the tape measure, and a circle around the jack
  // that touches its near edge. Whoever comes inside takes the point. Nothing on the others.
  // `holder`: the boule that has the point, or null.
  function drawPlan(balls, holder) {
    const spot = balls.find((p) => p.k === 3 && !p.out);
    if (!spot || flight?.move.k === 3) return;
    const at = project(spot.x, 0, spot.z),
      taken = [{ x: at.x, y: at.y - 8, w: 24, h: 40 }],
      places = balls
        .filter((p) => p.k !== 3 && !p.out && p.y < 0.09)
        .map((p) => ({ p, q: project(p.x, 0, p.z), d: gap(p, spot) }))
        .sort((a, b) => a.d - b.d),
      free = (x, y, w, h) =>
        x > w / 2 + 4 && x < W - w / 2 - 4 && !taken.some((t) => Math.abs(t.x - x) < (t.w + w) / 2 && Math.abs(t.y - y) < (t.h + h) / 2);
    for (const { p, q } of places) {
      const d = 2 * drawn3d(p, q.scale) + 8;
      taken.push({ x: q.x, y: q.y, w: d, h: d });
    }
    const first = places.find(({ p }) => p.id === holder?.id)?.p;
    if (first) {
      const r = Math.hypot(first.x - spot.x, first.z - spot.z) - radius(first.k);
      // Boules are drawn larger than they are: this close, the circle would run over them and say nothing more.
      if (r * at.scale > 2.5 * drawn3d(first, at.scale)) drawRing(spot.x, spot.z, r, "#fffdf4cc", 1.8);
    }
    c.font = '900 13px "Nunito Variable", sans-serif';
    c.textAlign = "center";
    c.textBaseline = "middle";
    const fine = at.scale >= 60;
    for (const { p, q, d } of places) {
      if (p.id !== holder?.id) continue;
      const text = tagText(p, fine ? d : null),
        w = c.measureText(text).width + 18,
        away = Math.atan2(q.y - at.y, q.x - at.x),
        r = drawn3d(p, q.scale) + 8,
        around = (far) =>
          [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2.1, -2.1, 2.6, -2.6, PI].map((turn) => ({
            x: q.x + Math.cos(away + turn) * (r + far + w / 2),
            y: q.y + Math.sin(away + turn) * (r + far + 13),
            far,
          })),
        // Away from the jack first, then around the boule. It always shows, further away if
        // needed, at the end of a stem.
        spotted = [0, 26, 52, 80].flatMap(around).find(({ x, y }) => free(x, y, w, 25)) ?? around(80)[0];
      const { x, y } = spotted;
      taken.push({ x, y, w, h: 25 });
      if (spotted.far) {
        c.beginPath();
        c.moveTo(q.x, q.y);
        c.lineTo(x, y);
        c.lineWidth = 1.8;
        c.strokeStyle = "#0a2141";
        c.stroke();
      }
      drawLabel(text, colorHex[p.player % 2], x, y, w, 24);
    }
    return taken;
  }
  function look({ x, y, z, yaw, pitch, fov = usualFov, near = 0.05 }) {
    cam.near = near;
    if (relief) {
      // The views are made for a level ground. The camera follows the real one, and still looks at the same spot.
      const up = heightAt(x, z),
        ahead = pitch > 0.02 ? y / Math.tan(pitch) : Infinity;
      if (ahead < 14) pitch = Math.atan2(y + up - heightAt(x + ahead * Math.sin(yaw), z + ahead * Math.cos(yaw)), ahead);
      y += up;
    }
    cam.position.set(x, y, -z);
    cam.rotation.set(-pitch, -yaw, 0, "YXZ");
    cam.fov = fov;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }
  // The end of a mène on screen: which one, and since when. `at` is Infinity once the player asked for the boules.
  let ended = { id: "", at: 0 };
  // The view level with the ground for the end of this throw, or false when the boule stops too far from the jack.
  function lowEnd({ frames, move }, goal) {
    const end = frames.at(-1),
      last = end.find((p) => p.id === move.id),
      spot = end.find((p) => p.k === 3);
    if (!last || last.out || !spot || spot.out || Math.hypot(last.x - spot.x, last.z - spot.z) > groundReach) return false;
    const path = frames.map((f) => f.find((p) => p.id === move.id)).filter((p) => p && p.y < 0.5 && Math.hypot(p.x - goal.x, p.z - goal.z) < 4);
    return groundView(spot, last, path, end.filter((p) => p !== last && p !== spot && !p.out), W / H);
  }
  // The cameras of a televised final, and its slow motion.
  function broadcast(now) {
    const { g, zoom } = state,
      b = bounds(g.origin),
      narrow = W / H < 0.83,
      middle = { x: -g.origin.x * 0.55, z: 8.25 };
    const throwing = flight ? flight.move.k === 3 : g.phase === "jack",
      circleView = g.tir ? tirView : !gl ? flatView : throwing ? jackView : playView;
    const running = !!flight;
    let balls = onGround(g),
      share = 0;
    if (flight) {
      const time = thrownFor(now);
      share = time / flight.duration;
      balls = between(flight.frames, share);
      contacts(time, now);
    }
    const dt = clamp((now - lastAt) * 0.001, 0.001, 0.1);
    lastAt = now;
    const targetZoom = zoom && !running ? 1 : 0;
    view += (targetZoom - view) * (1 - Math.exp(-dt * 12));
    if (Math.abs(view - targetZoom) < 0.002) view = targetZoom;
    if (opening && now > opening) {
      opening = 0;
      dirty = true;
    }
    if (ringUntil && !opening && now > ringUntil) leaveRing();
    if (!dirty && !running && !opening && !ringUntil && !mood && view === targetZoom) return null;
    dirty = false;

    // Picks the camera. Changing camera is a cut, as on television: nothing slides across the piste.
    const spot = focusOf(g) || middle;
    let next, shot;
    if (!gl) {
      // The fallback only knows how to draw the piste from the circle.
      next = "play";
      shot = circleView(spot, narrow, H, underRing(narrow), smooth(press));
    } else if (flight) {
      const { move, start } = flight,
        before = g.tir ? spot : jack({ balls: flight.frames[0] }),
        goal = move.k === 3 || !before ? move.aim : before,
        hits = isShot(move.aim.style) && move.k !== 3,
        cutAt = hits ? strikes(flight) : (flight.near ??= arrival(flight, goal));
      if (share * flight.duration < cutAt || move.k === 3) {
        shot = (now - start) / 1000 < ownStay((cutAt * flight.shown) / flight.duration / 1000) && ownShot(narrow);
        next = shot ? "own" : "play";
        shot ||= circleView(throwing ? middle : before || middle, narrow, H, underRing(narrow), smooth(press), eyeNow(before || middle, narrow, now));
        if (flight.swing && gl && !calm) shot = follows(shot, now);
      } else if ((shot = chase(goal, share, balls.find((p) => p.id === move.id), narrow))) {
        next = "chase";
        const game = gameAfter(g, balls, share * flight.duration, now, null);
        if (game) [next, shot] = ["game", game];
      } else if (hits && (shot = gameAfter(g, balls, share * flight.duration, now, impactViews(b, narrow)))) {
        next = "game";
      } else if (hits) {
        next = "shot";
        shot = shotView(move.aim, b, narrow, runAway(balls));
      } else if ((flight.low ??= high && lowEnd(flight, goal))) {
        next = "ground";
        shot = flight.low;
      } else {
        next = "close";
        flight.closeAt ??= now;
        shot = closeOn(
          goal,
          balls.find((p) => p.id === move.id),
          calm ? 0 : clamp((now - flight.closeAt) / Math.max(400, flight.end - (flight.closeAt - start)), 0, 1),
          narrow,
        );
      }
    } else if (opening) {
      next = "wide";
      shot = grandView(mapOf(map), g.round, g.origin, jack(g), narrow, calm ? 0 : 1 - (opening - now) / openingTime, isTurned(site, g));
    } else if (tracing(g)) {
      next = "play";
      shot = traceView(b, narrow);
    } else if (ringUntil && view === 0) {
      next = "ring";
      shot = ringView(narrow);
    } else if (!isLive(g) && g.phase !== "won" && focusOf(g) && view === 0) {
      // The boules first, then the whole place, until the player goes on or touches the ground.
      if (ended.id !== g.id + g.round) ended = { id: g.id + g.round, at: now };
      if (now - ended.at > timing.boules) {
        stand(g.round + 1, ended.at + timing.boules, now, narrow);
        return { balls, running, moving: true };
      }
      next = "result";
      shot = resultView(spot, narrow);
    } else {
      next = "play";
      shot = circleView(spot, narrow, H, underRing(narrow), smooth(press), eyeNow(spot, narrow, now));
      if (view > 0) {
        const top = { fov: usualFov, ...topView(focusOf(g) || { x: 0, z: 8.25 }, !!focusOf(g), narrow) };
        shot = { fov: usualFov, ...shot };
        for (const k in shot) shot[k] += (top[k] - shot[k]) * view;
      }
      shot = reading(shot, narrow);
    }
    cut = next;
    look(shot);
    const horizon = project(
      shot.x + 24 * Math.sin(shot.yaw),
      0,
      shot.z + 24 * Math.cos(shot.yaw),
    ).y;
    back.style.height = Math.max(1, horizon + 6) + "px";
    back.style.display = horizon < 0 ? "none" : "block";
    return { balls, running, moving: opening || ringUntil || mood || next === "result" || view !== targetZoom };
  }
  // The needle needs all the power of the device. The high picture leaves too little of it, even on a powerful one: seen on
  // a Galaxy S25 Ultra, 120 pictures a second became 30 to 60, unevenly. On an iPhone 13, 2 a second (Julian, 2027-01-01).
  // So nothing is drawn again while it runs, on any device.
  const still = () => gauging;
  let measuredAt = 0;
  function measureUpdate(now) {
    const gap = now - measuredAt;
    measuredAt = now;
    // Intervals between terrain updates only. Never infer needle or display FPS.
    const meter = metrics?.current;
    if (meter) {
      if (!gl || covered || document.hidden || opening || render.busy || !render.ready ||
          state.g.halt?.on || (gauging && (!preparing || preparing.done))) meter.reset();
      else if (flight) {
        if (flight.move.k === 3) meter.reset();
        else meter.sample(flight.review ? 4 : isShot(flight.move.aim.style) ? 2 : 3, quality.level, gap);
      } else if (gauging || (state.canPlay && isLive(state.g))) meter.sample(gauging ? 1 : 0, quality.level, gap);
      else meter.reset();
    }
  }
  function keepPace(now) {
    const gap = now - drawnAt;
    // Files still on their way hold everything up, like bringing in the one in the ring: nothing of it decides.
    if (drawnAt && !hindered && !render.busy) {
      if (party && staged(state.g) && cut !== "plan" && cut !== "above" && !state.zoom) party.saw(gap);
      // The 30 Hz wind-up is deliberate. A slow aim, including the player, counts.
      if (gl && !gauging && cut !== "wide" && cut !== "low" && render.ready !== false) quality.observe(gap);
    }
    drawnAt = now;
    hindered = false;
    // The end of a cheer would keep the scenery moving. One last picture with their hands down, and silence.
    if (mood && still()) {
      mood = null;
      dirty = true;
      fx("uncrowd");
    }
    // Changing the size takes a moment: never during a throw or a gauge.
    if (quality.lower(flight || gauging || state.aim?.sliding || state.run != null)) {
      slow = true;
      drawnAt = 0;
      if (high && !wish) {
        high = false;
        render.simplify();
        keep("rendu-lent", Date.now());
      }
      resize();
    }
  }
  // The players of the ring come last, once the place is there: a little of them with each picture.
  function welcome() {
    const chore = chores.shift();
    if (chore) {
      chore();
      hindered = true;
    }
    const { g } = state;
    if (!render.ready || !staged(g)) return;
    if (!asked) {
      asked = true;
      render.invite((run) => chores.push(run), () => (covered ? 8 : 3), !high);
    }
    // One shared thrower still needs each seat's clothes and motion before
    // their turn. Only the sideline copies, poses and shadows are optional.
    if (guests !== g.players) {
      guests = g.players;
      render.gather(personsOf(g), guestsOf(g), printsOf(g));
    }
  }
  // The throw on screen is over, or its slow motion. The page then says who comes next, and so which view to show: the last
  // picture stays until its answer, a moment at most, or another view would flash. Returns whether it stays.
  function conclude(now) {
    // The boules have just stopped: the page can already tell what they are worth.
    if (flight && !flight.review && !flight.still && now - flight.start >= Math.min(flight.end, screenTime(flight.duration, flight.impact) * (flight.shown / flight.duration))) {
      flight.still = true;
      finish(flight.move.id, "still");
    }
    if (flight && now - flight.start >= flight.end) {
      const { g, zoom } = state,
        { review } = flight;
      if (!review) {
        react(g, now);
        if (!watching()) {
          view = zoom || (!televised && g.tir && g.phase === "end") ? 1 : 0;
          // The camera comes back to the same player. For another one, a cut: nobody comes or goes in front of it.
          returning = !televised && (standing(g) === flight.move.actor || !staged(g));
        }
      }
      flight = null;
      dirty = true;
      over = now;
      if (review) settleReview(review);
      else {
        party?.next();
        finish(g.seq);
      }
    }
    return now - over < 150;
  }
  const scaleAt = (a) => project(a.x, a.y, a.z).scale;
  // Size of a boule on screen, as drawn.
  // The spot of the ground under a point of the screen, or null.
  const level = new T.Plane(new T.Vector3(0, 1, 0), 0);
  function groundUnder(x, y) {
    ray.setFromCamera(new T.Vector2((x / W) * 2 - 1, 1 - (y / H) * 2), cam);
    level.constant = 0;
    let p = ray.ray.intersectPlane(level, v);
    // On a slope, step by step: the height where the ray falls, then where it falls at that height.
    for (let i = 0; relief && p && i < 12; i++) {
      level.constant = -heightAt(p.x, -p.z);
      p = ray.ray.intersectPlane(level, v);
    }
    return p && { x: p.x, z: -p.z };
  }
  const drawn3d = (a, scale) =>
    scale * drawnRadius(a, scale, cut === "plan" ? smallestInPlan : smallest, lastSeen);
  // The middle of a boule and its size on screen, as drawn, in every view. Drawn larger than it is, it still rests on
  // the ground: its middle is higher, which shows from the side and hardly from above.
  const seenAs = (a) => {
    const { scale } = project(a.x, a.y, a.z),
      size = drawn3d(a, scale);
    return { ...project(a.x, gl && scale ? a.y + size / scale - radius(a.k) : a.y, a.z), size };
  };
  // The boule, or the jack, that a mark points at.
  const struckBy = (spot, balls) => balls.find((b) => !b.out && isSame({ x: b.x, z: b.z, shoot: true }, { ...spot, shoot: true }));
  let lensAt = { now: 0 };
  // The magnifier, while nothing rolls. On a phone, over the game, in the scenery: it hides neither the player, nor the ground (#271).
  function lensOf(g, running, moving, help) {
    const spot = jack(g);
    if (preparing || !gl || running || moving || g.tir || state.zoom || !isWhole(part) || !spot || !isLive(g)) return null;
    if (cut !== "play" || readAt.u) return null;
    const boules = g.balls.filter((p) => p.k !== 3 && !p.out),
      narrow = W / H < 0.83,
      wide = W >= 700 && W > 1.3 * H;
    if (!boules.length || (!narrow && !wide)) return null;
    const { aim, canPlay } = state,
      shot = canPlay && isShot(aim.style);
    // To shoot, a zoom on the marker, once the player has put it on a boule. Until then, nothing: a picture of the boules
    // around the jack would show the one to shoot.
    if (shot && (aim.idle || !boules.some((p) => Math.hypot(p.x - aim.x, p.z - aim.z) < zoomReach))) return null;
    // The game from above is a help like the others. The zoom follows the marker of the player.
    if (!shot && !help) return null;
    const low = shot ? heightAt(aim.x, aim.z) : heightAt(spot.x, spot.z),
      flat = shot ? zoomView({ x: cam.position.x, y: cam.position.y - low, z: -cam.position.z }, aim) : lensView(spot, boules),
      view = { ...flat, y: flat.y + low },
      sized = (h) => ({ w: Math.round(shot ? h * 1.45 : h), h: Math.round(h), view });
    if (wide) {
      const size = sized(shot ? Math.min(H * 0.3, W * 0.17) : Math.min(H * 0.38, W * 0.21));
      return { x: Math.round(W - 90 - size.w), y: H > 550 ? 132 : 66, ...size };
    }
    covers();
    // The marker: its sides and its far edge.
    const round = patch(aim.style, g.players[g.turn].kit),
      marker = !canPlay || aim.idle ? [] : shot ? [{ ...project(aim.x, 0, aim.z), r: 14 }] : [[-round, 0], [round, 0], [0, round]].map(([x, z]) => ({ ...project(aim.x + x, 0, aim.z + z), r: 4 }));
    const things = [...g.balls.filter((p) => !p.out).map((p) => ({ ...seenAs(p), r: seenAs(p).size + 3 })), ...marker];
    const goal = lensPlace(shot ? Math.min(W * 0.335, H * 0.155) : Math.min(W * 0.4, H * 0.2), shot ? 1.45 : 1, W, bannersEnd + 10, things),
      now = performance.now(),
      was = lensAt.shot === shot && now - lensAt.now < 200 && !calm && Math.abs(lensAt.x - goal.x) < W / 4 ? lensAt : null;
    lensAt = { ...goal, now, shot };
    // It slides when something comes or goes over it, like the button « Ralenti ».
    if (was && !gauging) {
      const u = 1 - Math.exp((was.now - now) / 90);
      for (const k of ["x", "y", "w", "h"]) if (Math.abs(goal[k] - was[k]) > 0.7) {
        lensAt[k] = was[k] + (goal[k] - was[k]) * u;
        rising = true;
      }
    }
    return { x: lensAt.x, y: lensAt.y, w: lensAt.w, h: lensAt.h, view };
  }
  function frame(now) {
    raf = 0;
    if (!state || disposed) return;
    // The time goes on without this picture: the next one is where it should be, and `keepPace` sees the delay.
    if (render.full?.(!!preparing)) {
      again();
      return;
    }
    // Only breathing while waiting for input. An aim update sets dirty and
    // bypasses this limit. Do not count deliberately skipped frames as slow.
    if (slow && !dirty && !covered && !flight && !gauging && player?.idle && state.canPlay && !state.aim?.sliding && !render.busy && !chores.length && now - lastIdle < 32) {
      drawnAt = 0;
      again();
      return;
    }
    lastIdle = now;
    if (covered) {
      metrics?.current?.reset();
      // The game starts when the curtain rises: the opening view has not begun. Behind it, a picture is only drawn
      // when a file has just arrived, to leave the device to the curtain, then twice once everything is there: the
      // first one is slow, it sends all the pictures to the graphics card.
      if (opening) opening = now + openingTime;
      if (ringUntil) ringUntil = (opening || now) + timing.ring;
      if (render.ready !== false && warm < 2) {
        warm++;
        dirty = true;
      }
      if (!dirty) {
        // Nothing to draw: the best time to bring in the player in the ring.
        if (warm > 1) {
          welcome();
          render.rehearse?.(sides && state && staged(state.g) ? wantedNow(state.g) : null);
        }
        again();
        return;
      }
    } else keepPace(now);
    // The wide view waits for the scenery that it is there to show.
    if (opening && !render.ready && now < patience) {
      opening = now + openingTime;
    }
    // The great blow of the entrance falls when the lights come on. A player who goes on at once cuts it short.
    if (opening && !covered && site.intro === openingTime && !heralded && (render.ready || now >= patience)) {
      heralded = opening;
      fx("entrance", { when: (opening - now - (1 - lightsOn) * openingTime) / 1000 - lag() });
    } else if (heralded && !opening) {
      if (now < heralded - 50) fx("hush");
      heralded = 0;
    }
    // Over the measures, nothing of the throw is drawn.
    const measures = measuring(),
      { g, aim } = state,
      zoom = state.zoom && !measures,
      canPlay = state.canPlay && !measures;
    if (conclude(now)) {
      again();
      return;
    }
    if (gl) relief = reliefOf(soilOf(g), g.origin, tuning.ground);
    if (!flight && !gauging) welcome();
    if (mood && isOver(mood, now)) {
      mood = null;
      dirty = true;
    }
    const crowd = (balls) => {
      const near = cut === "player",
        // Behind one's own player, the game stays as sharp as while aiming.
        focus = near ? { x: 0, z: 0 } : (flight && cut !== "own" && balls?.find((b) => b.id === flight.move.id)) || focusOf(g) || aim;
      return {
        plan: cut === "plan" || cut === "above",
        ground: cut === "ground" || cut === "slow",
        // The player in the ring, when the picture shows him, and whether it is all about him.
        player,
        sidelines,
        edge: sides ? sidelines.edge(() => edgeNow(now, balls, cut === "plan" || cut === "above")) : null,
        near,
        target: { x: g.origin.x + focus.x, z: g.origin.z + focus.z },
        attention: near ? 0.8 : flight ? Math.sin(PI * clamp((now - flight.start) / flight.end, 0, 1)) : 0,
        rolling: !!flight, mood: null, age: 9, ...ageOf(mood, now), time: sidelines.time(now) / 1000, calm,
        now: now / 1000,
        // The wind leaves the court clear for the one who aims. A gauge, a slow device and the closer look go without gusts.
        aiming: !flight && !!canPlay,
        still: gauging || slow || !!zoom,
        // While the target slides, every picture takes the same time: the shadows of those who sit or wait keep still.
        steady: !!canPlay && !flight && !mood && !!aim?.sliding,
        gauging,
        // How far the opening view is, up to 1, and what the player aims at: for a hall that has a show.
        entry: opening ? clamp(1 - (opening - now) / openingTime, 0, 1) : 1,
        wide: cut === "wide",
        // The jack pulled back counts at once, whatever its direction.
        aim: aim && canPlay ? (state.pull || state.run != null ? "pulled" : `${aim.x},${aim.z},${aim.style}`) : "",
      };
    };
    read(now);
    // The page then only says that a touch brings the camera back.
    const reads = readAt.u > 0 && !readAt.hurry && !!render.reads;
    if (readAt.told !== reads) onReading((readAt.told = reads));
    // The last picture stays until the gauge is over.
    if (!dirty && still() && !preparing?.due(now)) {
      if (preparing && !preparing.done) again();
      drawnAt = 0;
      return;
    }
    // Entre les coups, la trajectoire, les repères et le HUD ne changent pas.
    if (!dirty && render.refresh) {
      // He breathes, and his boules follow his hands.
      const lives = !!player && cut === "play" && !flight;
      if (lives) lastSeen.splice(0, Infinity, ...cast(now, onGround(g), cut));
      if (metrics?.current) measureUpdate(now);
      render.refresh(g, lastHero, crowd(), lastLens, scaleAt, lives);
      again();
      return;
    }
    // The wide view that opens a mène in the final comes first, then the plan at once.
    if (opening && now > opening) opening = 0;
    awaken(now);
    // The public does not wait for the boules to stop: it reacts to what it has just seen.
    if (flight && !flight.review && !flight.felt && flight.reacts != null && now >= flight.start + 1000 * flight.reacts) react(state.g, now);
    star = measures ? null : honour(now);
    if (star) dirty = true;
    approach(now);
    const before = cut,
      watched = watching() && !opening && !measures;
    if (watched) ringUntil = 0;
    else if (watchedLast || (measuredLast && !measures) || cut === "player") cut = "play";
    if (measures && !measuredLast) widen(true);
    watchedLast = watched;
    measuredLast = measures;
    drawIn(now);
    rising = false;
    const drawn = flight?.review ? reviewed(now) : measures ? measured(now) : watched ? spectate(now) : televised ? broadcast(now) : followed(now);
    if (!drawn) return;
    const narrow = W / H < 0.83;
    // Both broadcast and follow maps use the player's shoulder once the aim is locked.
    if (preparing && !flight && cut === "play") {
      look(ownView("tire", aim, [], shoulderArea(narrow, true), W, H, render.size(personOf(g, g.turn), dressOf(g, g.turn).look), aerial));
    }
    // The usual cameras go on by themselves: this one only takes the picture. It gives it back with a cut.
    if (star) {
      const { name, yaw, since, who } = star,
        n = name === "victory" && momentAt(name, now - since) > moments.victory.near ? 1 : 0,
        // The name of the winners (app/winner.css), or what whoever throws has there.
        foot = name === "victory" ? (narrow || H > 550 ? 176 : 84) + (state.foot || 0) : watching() ? 0 : commands(narrow);
      cut = "player";
      look(playerView(name, n, yaw, bounds(g.origin), stage(narrow, foot), W, H, clamp((now - since) / 9000, 0, 1), render.size(personOf(g, who), dressOf(g, who).look)));
      back.style.display = "none";
      drawn.moving = true;
      returning = false;
    }
    // Another view: its whole picture at once.
    if (cut !== before && !isWhole(part)) {
      widen(true);
      crop();
    }
    shake(now);
    const { balls, running, moving } = drawn,
      above = watched && cut === "plan",
      // A slow motion only shows the boules.
      seen = !flight?.review && (watched || star || ["own", "play", "wide"].includes(cut) || flight?.release) ? cast(now, balls, before) : balls;
    if (seen === balls) {
      player = null;
      onStage = -1;
    }
    // A copy of its own: the pictures in between only change it.
    lastSeen = [...seen];
    const currentKit = g.phase === "jack" ? 3 : g.players[g.turn]?.kit;
    const heroSize = Math.min(96, H * 0.115);
    // The boule in hand sits above the throw button, so that the end of the flight stays clear.
    const hero =
      !running && canPlay && !isKid(g) && !tracing(g) && !zoom && !readAt.u && state.run == null && !state.pull && H > 530 && W > 690
        ? currentKit === 3
          ? { x: W * 0.5 + 205, y: H - 82, d: (heroSize * radius(3)) / radius(0), k: 3 }
          : {
              x: W * 0.5 + Math.min(W * 0.95, 790) / 2 - 90,
              y: H * 0.956 - 104 - heroSize / 2,
              d: heroSize,
              k: currentKit,
            }
        : null;
    const rank = ranking(g),
      // Boules that would score now. This states who holds the point, not what to play.
      scoring = new Set(
        running ? [] : rank.slice(0, points(g).n).map((a) => a.id),
      ),
      // Who holds the point right now, even while the boules roll. A boule in the air does not.
      holder = running
        ? ranking({ ...g, balls: balls.filter((p) => !p.out && (p.k === 3 || p.y < 0.09)) })[0]
        : points(g).n
          ? rank[0]
          : null;
    // For the one who points: the best boule of the other team, the one to beat. To shoot, nothing singles out a boule:
    // finding the right one is up to the player.
    const spot = jack(g),
      rival = !running && canPlay && spot && !g.tir && !isShot(aim.style) ? rank.find((a) => a.team !== g.turn % 2) : null,
      // For a child, the zone where a boule takes the point stays while theirs rolls.
      kidRolls = running && !!flight && isKid(g, flight.move.actor) && flight.move.k !== 3 && !isShot(flight.move.aim.style) && !["ground", "slow"].includes(cut),
      rolled = kidRolls ? balls.filter((p) => !p.out) : [],
      rollingJack = rolled.find((p) => p.k === 3),
      beaten = rollingJack && ranking({ ...g, balls: rolled }).find((a) => a.team !== flight.move.actor % 2),
      // The player asked for a closer look, with the button, the wheel or two fingers.
      closeLook = !running && (zoom || !isWhole(part)),
      help = aidsNow(now, running, closeLook),
      // The boule that has the point, as long as the game says so.
      // A child always sees it, whoever plays.
      named = help || state.child ? holder : null;
    const marks = new Map();
    // None close to the ground: the boules are seen there as they are, and « Le point » tells the team.
    for (const a of cut === "ground" || cut === "slow" ? [] : balls)
      if (g.tir) {
        // The target and the boule just thrown stand out. The obstacles stay plain.
        if (a.y < 0.09 && !a.out && (a.id === g.tir.target || a.id === g.last?.id))
          marks.set(a.id, { color: a.id === g.tir.target ? targetHex : colorHex[0], ...thin });
      } else if (a.k !== 3 && a.y < 0.09 && !a.out)
{
        // The measures tell everything, with the colors of both teams (Julian, 2026-12-28).
        if (measures) {
          marks.set(a.id, { color: colorHex[a.player % 2], ...thick });
          continue;
        }
        if (!running && state.markedPoint != null && a.id === state.markedPoint && a.id === holder?.id) {
          marks.set(a.id, { color: colorHex[a.player % 2], ...thick });
          continue;
        }
        // No color around the boules, except on a closer look. A child, and the fallback without WebGL, always have it.
        if (gl && !isKid(g) && (!closeLook || !help)) continue;
        // The beach ones are already in the color of their team: a ring only when they would score.
        // From above, only the boule that has the point stands out, even while they roll. In every view, the boules of
        // the other team stay plain: fewer colors, and the tag already tells who has the point. A child keeps both colors.
        if (gl && !isKid(g) && state.mine >= 0 && a.player % 2 !== state.mine) continue;
        if (above ? a.id === holder?.id : scoring.has(a.id)) marks.set(a.id, { color: colorHex[a.player % 2], ...thick, alpha: help });
        else if (!gl || seriesFor(g, a.player, a.k) !== "plage") marks.set(a.id, { color: colorHex[a.player % 2], ...(above ? faint : thin), alpha: help * (above ? faint.alpha : 1) });
      }
    // Size of a boule on screen, as drawn.
    const floor = cut === "plan" ? smallestInPlan : smallest;
    lastHero = hero;
    const lens = (lastLens = lensOf(g, running, moving, help));
    // The state already knows the holes of the throw in progress: each one waits for its impact.
    const holes = (g.holes ?? []).filter((p) => p.id !== flight?.move.id);
    if (flight) holes.push(...holesOf(flight.contacts));
    // The lines of the throw of the jack: for a moment for the one who throws, all along for those who watch.
    const aiming = !tracing(g) && !running && canPlay && throwing(g),
      shown = aiming ? marksNow(now, !opening && !ringUntil && !returning && !star && !readAt.u) * (1 - readAt.u) : 0,
      fading = (help > 0 && help < 1) || (shown > 0 && shown < 1),
      watchingIt = cut === "jack" || (above && (flight ? flight.move.k === 3 : g.phase === "jack" && !tracing(g))),
      zone = jackZone(watchingIt ? 1 : shown, balls.find((p) => p.k === 3 && !p.out));
    if (gl) render.measure(zone);
    if (metrics?.current) measureUpdate(now);
    render.render(g, lastSeen, hero, crowd(balls), marks, scaleAt, holes, stonesOf(soilOf(g), g.origin, tuning.ground), heapsOf(soilOf(g), g.origin, tuning.ground), lens, floor, above && named ? named.id : null, relief);
    c.clearRect(0, 0, W, H);
    // What the « Le point » tag must not hide. The head of whoever throws, where it will be once he has stood up or crouched.
    const busy = [];
    if (player?.behind && !running) {
      const high = headIn(gestureOf(g.phase === "jack" || isShot(aim.style))) * render.size(personOf(g, g.turn), dressOf(g, g.turn).look);
      // Then the body.
      for (const [up, r] of [[1, 0.15], [0.72, 0.26]]) {
        const at = project(0, up * high, 0);
        busy.push({ x: at.x, y: at.y, r: r * at.scale });
      }
    }
    if (lens) {
      const { x, y, w, h } = lens;
      busy.push({ x: x + w / 2, y: y + h / 2, r: w * 0.62 });
      if (rival) {
        c.globalAlpha = help;
        const inside = { left: x + 5, right: x + w - 5, top: y + 5, bottom: y + h - 5 },
          size = h / 2 / Math.tan((lens.view.fov * Math.PI) / 360) / lens.view.far,
          seenAt = (p) => ({ ...onLens(lens, p), r: size * radius(p.k) + 3 }),
          at = seenAt(rival);
        drawGoal(lens, spot, rival);
        if (!isKid(g) && at.x > x + at.r && at.x < x + w - at.r && at.y > y + at.r && at.y < y + h - at.r)
          drawRival(at, at.r, fmtGap(rival.d), g.balls.filter((p) => !p.out).map(seenAt), inside);
        c.globalAlpha = 1;
      }
      if (canPlay && !isKid(g) && !aim.idle && isShot(aim.style)) drawLensZone(lens, aim, tuning.shot.zone[currentKit]);
      c.lineWidth = 7;
      c.strokeStyle = "#0c254c";
      c.strokeRect(x, y, w, h);
      c.lineWidth = 3.5;
      c.strokeStyle = "#fffdf4";
      c.strokeRect(x, y, w, h);
    }
    if (hero) {
      circle(c, hero.x, hero.y, hero.d * 0.48, null, "#fff4c292", 1.5);
    }
    if (zone && !gl) drawJackZone(zone);
    if (tracing(g)) {
      if (canPlay && !opening) drawRoom();
    } else if (aiming) {
      drawRun(g, aim, state.run, now);
      if (state.run != null) seenRuns = [...seenRuns.slice(-7), { now, run: state.run }];
    }
    else if (!running && canPlay && !aim.idle) {
      // Only the marker is drawn: neither the way nor what comes after. The eye does the rest. For a child, it is
      // where the boule stops.
      const p = project(aim.x, 0, aim.z),
        // In the child mode, what to touch next breathes: the eye goes there. Still while the needle runs.
        little = isKid(g),
        still = calm || gauging,
        // Small for a child: it hides neither the boules nor the jack, and a gesture may start anywhere.
        r = little
          ? ((still ? 1 : 1 + 0.12 * Math.sin((now / 1300) * tau)) * 13) / p.scale
          : currentKit === 3
            ? clamp(22 / p.scale, 0.052, 0.23)
            : patch(aim.style, currentKit);
      if (little) {
        // Around the boule to shoot, never across it. Elsewhere, flat on the ground.
        const prey = isShot(aim.style) && g.balls.find((b) => b.k !== 3 && b.x === aim.x && b.z === aim.z);
        if (prey) {
          const { x, y, size } = seenAs(prey),
            around = size + (still ? 5 : 5 + 1.5 * Math.sin((now / 1300) * tau));
          circle(c, x, y, around, null, "#071c43", 4.5);
          circle(c, x, y, around, null, "#ffca1c", 2.4);
        } else {
          drawRing(aim.x, aim.z, r, "#071c43", 4.5);
          drawRing(aim.x, aim.z, r, "#ffca1c", 2.4);
        }
      } else if (currentKit === 3) {
        // Placed by hand, the jack stops right there.
        drawRing(aim.x, aim.z, r, "#0c254caa", 5);
        drawRing(aim.x, aim.z, r, "#fffce7", 2.4, "#ffda2229");
        circle(c, p.x, p.y, 3.8, "#ffcd0c", "#0c2442", 1.6);
      } else drawZone(aim, r);
      busy.push({ x: p.x, y: p.y, r: r * p.scale + 3 });
      if (!zoom && !little && g.phase === "jack")
        label("Cochonnet", p.x, p.y - 33, "#0a2141", "#fffade");
    } else if (!running && canPlay && isKid(g) && !zoom) {
      // Until a child has aimed, an arrow shows where: the jack to point, the best boule of the other team to shoot.
      const at = kidTarget(g, isShot(aim.style)),
        p = project(at.x, 0, at.z),
        y = p.y - 2 * drawn3d({ ...at, k: at.style ? 1 : 3 }, p.scale) - 4;
      drawPointer(p.x, y, calm ? 0 : 4 + 4 * Math.sin((now / 650) * tau));
      busy.push({ x: p.x, y: y - 15, r: 16 });
    }
    if (cut === "above" && flight) drawTrail(colorHex[flight.move.actor % 2]);
    // Room taken by the figures of the plan.
    let figures = [];
    if (above) {
      if (flight) drawTrail(flight.move.k === 3 ? "#0c254c" : colorHex[flight.move.actor % 2]);
      c.globalAlpha = help;
      figures = drawPlan(balls, named) ?? [];
      c.globalAlpha = 1;
    }
    if (measures) drawMeasures();
    // Only once it has stopped: until then, nothing says how far the jack goes.
    const stopped = flight?.move.k === 3 && now - flight.start >= flight.shown && balls.find((b) => b.id === flight.move.id);
    const arrow = hopping(g, {
      now, running, gauging, calm,
      stopped: !!stopped && !flight.move.fault,
      mine: canPlay && g.phase === "play" && !opening && !ringUntil && !covered && !isKid(g),
    });
    // The jack comes last, so that no ring hides it.
    for (let a of balls.slice().sort((a, b) => (a.k === 3) - (b.k === 3))) {
      const q = seenAs(a),
        { size } = q;
      if (q.x < 0 || q.x > W || q.y < 0 || q.y > H) continue;
      if (a.k === 3 && !a.out) {
        if (!gl) drawJack(g, q.x, q.y, size);
        // With the arrow above it.
        busy.push({ x: q.x, y: q.y, r: size + 3 }, { x: q.x, y: q.y - size - 9, r: 8 });
        if (arrow && !(canPlay && isKid(g)) && (!g.tir || a.id === g.tir.target)) {
          const y = q.y - size - 4 - arrow.up;
          c.globalAlpha = arrow.solid;
          // Neither team's color, so that the jack is never taken for a boule.
          c.fillStyle = "#fffdf4";
          c.strokeStyle = "#071c43";
          c.lineWidth = 2;
          c.beginPath();
          c.moveTo(q.x, y);
          c.lineTo(q.x - 5.5, y - 11);
          c.lineTo(q.x + 5.5, y - 11);
          c.closePath();
          c.stroke();
          c.fill();
          c.globalAlpha = 1;
        }
      } else if (marks.has(a.id)) {
        const { color, away, width } = marks.get(a.id);
        if (!gl) {
          // Without WebGL there is no ground to paint on: the ring goes around the boule.
          if (q.scale * radius(a.k) < size) softBall(c, q.x, q.y, size, lookOf(g, a));
          circle(c, q.x, q.y, size + width / 2 + 0.4, null, "#fff", width + 2);
          circle(c, q.x, q.y, size + width / 2, null, color, width);
        }
        busy.push({ x: q.x, y: q.y, r: size + away + width + 1 });
      } else if (!a.out) busy.push({ x: q.x, y: q.y, r: size + 2 });
    }
    let popping = false;
    const tags = [];
    if (!flight && cut !== "wide" && cut !== "player")
      for (const one of state.pings ?? []) {
        popping = drawPing(one, balls, now, busy, figures, tags) || popping;
        if (lens) drawLensPing(lens, one, balls);
      }
    if (beaten) drawGoal(null, rollingJack, beaten);
    if (rival && isKid(g)) drawGoal(null, spot, rival);
    else if (rival && zoom && help) {
      c.globalAlpha = help;
      // The figures stay out of the circle: that is where the player looks.
      const at = project(spot.x, 0, spot.z);
      busy.push({ x: at.x, y: at.y, r: 0.8 * drawGoal(null, spot, rival) * at.scale });
      const q = seenAs(rival),
        size = q.size + 4;
      // When it has the point, « Le point » already gives its gap.
      if (rival.id !== holder?.id) {
        drawRival(q, size, fmtGap(rival.d), busy, { left: 6, right: W - (W < 706 ? 66 : 6), top: H * 0.2, bottom: H * 0.76 });
      }
      c.globalAlpha = 1;
    }
    const held = named && project(named.x, named.y, named.z);
    c.globalAlpha = state.child ? 1 : help;
    if ((!above || state.child) && !measures && !["wide", "player", "own", "back", "slow"].includes(cut) && held && held.x > 0 && held.x < W && held.y > 0 && held.y < H)
      drawTag(held, drawn3d(holder, held.scale) + 5, holder, busy, {
        left: 6,
        // On a phone, the tools take the right edge.
        right: W - (W < 706 ? 66 : 6),
        // Under the banners, which are lower on a phone.
        top: narrow ? Math.min(150, H * 0.28) : Math.min(130, H * 0.2),
        bottom: H * (narrow ? 0.76 : 0.8),
        // On a phone, nothing else tells the gap to the one who plays. On a computer, a banner does.
      }, canPlay && !running && !isKid(g) && !g.tir && (W < 706 || H <= 550) ? gap(holder, jack(g)) : null,
      // Like the score, the count waits for the boules.
      running ? 0 : points(g).n);
    else tagSpot = -1;
    c.globalAlpha = 1;
    if (stopped && !stopped.out) {
      const p = project(stopped.x, 0, stopped.z);
      label(fmtM(Math.hypot(stopped.x, stopped.z) - 0.25), p.x, p.y + 28, "#0a2141", "#fffade");
    }
    if (flight) {
      for (const s of flight.contacts) {
        if (s.call === "carreau") drawCrack(s, now);
        // Real dust does it. Without WebGL there is none: a few dots stand for it.
        if (gl || s.type !== "ground") continue;
        let p = project(s.x, 0.02, s.z);
        let u = (now - s.time) / 360;
        if (u > 1) continue;
        c.globalAlpha = (1 - u) * 0.74;
        for (let i = 0; i < 13; i++)
          circle(
            c,
            p.x + Math.sin(i * 3.6) * u * (8 + i * 1.95),
            p.y - u * (15 + ((i * 7) % 26)) + u * u * 22,
            2.3 * (1 - u) + 0.6,
            "#ffdf99",
          );
        c.globalAlpha = 1;
      }
    }
    if (covered) again();
    else if (flight || moving || rising || part !== wanted || mood || popping || fading || state.run != null || (press > 0 && press < 1 && !gauging)) redraw();
    else if (flight || moving || part !== wanted || mood || popping || arrow || state.run != null || (press > 0 && press < 1 && !gauging)) redraw();
    else if (!zoom && !calm) {
      if (render.refresh || gauging) again();
      else redraw();
    }
    // Nothing more to draw for now: the time until the next picture says nothing of the device.
    if (!raf) {
      drawnAt = 0;
      metrics?.current?.reset();
    }
  }
  return {
    update(data) {
      over = -Infinity;
      // The page has just changed: what it covers is read again.
      coversAt = -Infinity;
      // Anything the player does ends the opening view, and brings the camera back from the words of the floor.
      if (state && state.aim !== data.aim && readAt.u > 0.3) readAt.hurry = true;
      if (state && !covered && (state.aim !== data.aim || state.zoom !== data.zoom) && state.g === data.g) {
        opening = 0;
        leaveRing();
      }
      // The same when the player moves the ring. Once it is down, the camera glides to the next view.
      if (state && tracing(state.g) && state.g.id === data.g.id) {
        if (tracing(data.g) && state.g.origin !== data.g.origin) opening = 0;
        else if (!tracing(data.g) && !televised && !calm) returning = true;
      }
      // The target moves back for the next precision shot: the camera glides to it.
      if (state?.g.tir && data.g.tir && state.g.seq !== data.g.seq && !data.g.last) returning = true;
      // News from the game must not let go of a jack that the player is pulling back.
      // The measures always show the whole game, whatever was enlarged before.
      if (data.measure && !state?.measure) widen(true);
      state = state?.pull && data.canPlay ? { ...data, aim: state.aim, run: state.run, pull: state.pull } : data;
      const { g } = state;
      // The game begins: the whole place, once. The other mènes go straight to the view of the throw: nothing
      // comes between the player and the jack. Precision shooting shows the ring before the first shot.
      if (!g.last && !data.animate && g.round !== round) {
        round = g.round;
        if (round === 1) {
          // Whoever waits for someone else's jack already has a wide view. An entrance is for everybody.
          const wide = (televised || (gl && site.turns)) && g.phase === "jack" && (site.intro || !watching() || tracing(g));
          opening = wide ? performance.now() + openingTime : 0;
          patience = performance.now() + timing.patience;
          // The fallback without WebGL has no ring to show.
          ringUntil = gl && g.tir ? (opening || performance.now()) + timing.ring : 0;
        }
      }
      if (data.review && !flight && g.last && rerunFor !== data.review) rerun(data.review);
      else if (!data.review && flight?.review) {
        // The player has seen enough.
        const { review } = flight;
        flight = null;
        settleReview(review);
      }
      if (g.last && g.last.id !== played && data.animate) {
        const move = g.last;
        const sim = simulate(move, true),
          end = durationFor(g),
          slowed = move.call === "carreau",
          struck = sim.sounds.find((s) => s.type === "hit"),
          touch = struck?.t;
        flight = {
          ...sim,
          move,
          // Whoever throws stays the same until the end, even if the computer takes their place.
          person: personOf(g, move.actor),
          dress: dressOf(g, move.actor),
          start: performance.now(),
          end,
          // Time on screen for the throw itself, slow motion left out.
          shown: end - 750 - verdictOn(g) - (slowed ? slowExtra : 0),
          touch,
          // When the boule first touches something. Until then, nothing else moves: the first noise is its own.
          lands: Math.min(sim.firstDrop?.t ?? sim.duration, sim.sounds[0]?.t ?? sim.duration),
          // When a shot hits where it was aimed, or the boule it rolled to. Further on, it is a miss that ran into another boule.
          clean: struck && !strays(struck, move.before.find((p) => p.id === move.raspe) ?? move.aim) ? touch : undefined,
          impact: (slowed && touch) || null,
          contacts: [],
          noises: contactTrack(mapOf(map), move, sim),
          reacts: reactionOf(g, data).at,
        };
        played = move.id;
        returning = false;
        opening = ringUntil = 0;
        // His arm comes forward first. The pause at the end is shorter by as much: the turns keep their length.
        const theirs = watching(),
          small = move.k === 3;
        if (present(g, move.actor) && (small || !theirs || (turn.player && turn.key === move.id && !state.zoom && skipped !== move.id))) {
          let wait = lead;
          // `own`: his own throw. `seen`: the last picture before the boule leaves, `spare`: how long it may still wait, in ms.
          if (theirs) flight.player = true;
          else flight.own = { seen: flight.start, spare: timing.own.late };
          if (small) {
            // His arm was already behind him, as far as the jack was pulled.
            flight.swing = swingOf(!theirs && flight.start - loose.at < 5000 ? loose.power : 1);
            wait = 1000 * flight.swing.long;
            loose.at = -Infinity;
          }
          flight.start += wait;
          flight.end -= wait;
          flight.rustles = rustlesOf(move);
        }
      }
      if (!g.last) {
        played = -1;
        flight = null;
      }
      redraw();
    },
    // The end of a mène, "score", or of a game, "win": the public claps.
    applaud(kind) {
      if (!state) return;
      stir(kind, stakes(state.g), performance.now());
      redraw();
    },
    // Whether the court can be shown: everything has arrived, and has been drawn once.
    // Where the head of whoever sits at `seat` is on screen, in points, for a bubble over it: { x, y }, or null when the picture
    // does not show them. While one aims, the one in the ring has the game right above their head: null too.
    headOf(seat) {
      if (disposed || !state) return null;
      const { g } = state,
        tall = () => 1.83 * render.size(personOf(g, seat), dressOf(g, seat).look),
        p = shownEdge.find((one) => one.seat === seat && one.drawn),
        ringed = !p && onStage === seat && player && cut === "player",
        at = p ? project(p.x, tall(), p.z) : ringed ? project(0, tall(), 0) : null;
      return at && at.x > -10 && at.x < W + 10 && at.y > 0 && at.y < H ? { x: at.x, y: at.y } : null;
    },
    get settled() {
      return warm >= 2;
    },
    get share() {
      return render.share ?? 1;
    },
    // The curtain comes down again, for the draw of a return game. To call before the update that brings the game.
    // Another style chosen from the result, for the return game.
    style(id, point) {
      preparing = null;
      profile = profileOf(id);
      pointer = pointerOf(point, profile);
      aerial = profile?.hand === "left";
      dirty = true;
    },
    cover() {
      covered = true;
    },
    // The curtain rises: the opening view starts now.
    reveal() {
      if (!covered) return;
      covered = false;
      drawnAt = 0;
      // So does the turn of whoever plays: a computer has waited too.
      turn.key = 0;
      if (opening) patience = performance.now() + timing.patience;
      redraw();
    },
    // A gauge runs, or stops: its needle comes before the scenery.
    gauge(on) {
      if (gauging === on) return;
      gauging = on;
      // The terrain may stop without another draw, even for a cancelled gauge.
      metrics?.current?.reset();
      sidelines.gauge(on, performance.now());
      preparing = null;
      if (on) {
        if (profile?.ritual && player && !calm && !flight && state.canPlay && state.g.phase === "play" && isShot(state.aim.style)) {
          render.keep();
          preparing = windupAt(performance.now());
        }
        if (site.intro || preparing) redraw();
        else again();
        return;
      }
      redraw();
    },
    // When the throw on screen began, for the voice to follow the same clock.
    started: () => flight?.start,
    // A touch that aims at nothing still ends the opening view, and brings the camera back from the words of the floor.
    wake() {
      if (!state || covered) return;
      if (readAt.u > 0.3) readAt.hurry = true;
      opening = 0;
      leaveRing();
      redraw();
    },
    // Whether the winner can show up: the page then leaves him a moment before the result.
    present: () => !!state && present(state.g, winner(state.g)),
    // A touch while there is nothing to play: back to the boules at once.
    skip() {
      if (opening && (cut === "wide" || star)) opening = 0;
      else if (flight && (star || cut === "own")) skipped = flight.move.id;
      else if (watching()) skipped = turn.key;
      else if (cut !== "wide") return;
      else ended.at = Infinity;
      redraw();
    },
    // Enlarges the picture `times` more around the point `x`, `y` of the screen, and drags it by `dx`, `dy` points.
    // `soft`: it gets there in a moment, for the steps of a wheel. Not while a boule flies or a gauge runs, nor before
    // the jack is down. A view of the place gives way to the boules first, as for a touch.
    closer(times, x, y, dx = 0, dy = 0, soft = false) {
      if (!gl || !state || covered || flight || gauging || star || opening || ringUntil || !focusOf(state.g)) return;
      const other = watching();
      if (cut !== "play" && cut !== "result" && cut !== "plan") {
        if (times > 1) this.skip();
        return;
      }
      if (partFor !== situation()) widen(true);
      partFor = situation();
      const next = closer(wanted, times, x, y, W, H, dx, dy);
      if (isWhole(next) && isWhole(wanted)) return;
      // The view stays there until the throw.
      if (other) skipped = turn.key;
      else if (cut === "result") ended.at = Infinity;
      if (part === wanted) partAt = performance.now();
      wanted = next;
      if (!soft || calm) part = next;
      redraw();
    },
    // Back to the usual view.
    widen() {
      if (isWhole(wanted)) return;
      partAt = performance.now();
      widen();
      redraw();
    },
    get enlarged() {
      return !isWhole(wanted);
    },
    // Distance of the jack while the player holds it back, or null once it is over.
    run(d) {
      if (d == null) seenRuns = [];
      if (!state || (state.run === d && !state.pull)) return;
      opening = 0;
      leaveRing();
      state = { ...state, run: d, pull: null };
      redraw();
    },
    // Where the jack lands if the player lets go at `time`, with the tremor last seen on screen.
    letGo(time) {
      const { aim, run, pull } = state,
        last = seenRuns.findLast((s) => s.now <= time) ?? { now: time, run },
        d = pull ? run : last.run;
      loose = { power: powerOf(tremble(d, last.now).d), at: performance.now() };
      return landing(aim, d, last.now);
    },
    // The jack pulled back by `x`, `y` points. Returns the throw it gives, or null if it stays in hand.
    pull(x, y) {
      if (!state) return null;
      opening = 0;
      leaveRing();
      const { g } = state,
        run = pullAt(x, y, H),
        view = (gl ? jackView : flatView)({ x: -g.origin.x * 0.55, z: 8.25 }, W / H < 0.83, H);
      let aim = state.aim;
      if (run != null) {
        const to = opposite(view, x, y);
        aim = { ...aim, ...headTo(g, { x: (to.x * 8.25) / to.z, z: 8.25 }) };
      }
      state = { ...state, aim, run, pull: { x, y } };
      redraw();
      return run == null ? null : { aim, run };
    },
    // Where a spot of the ground is on screen, the opposite of `pick`.
    where({ x, z }) {
      const p = project(x, 0, z);
      return { x: p.x, y: p.y };
    },
    // While the player puts the ring down, spots are on the terrain, not in the frame of the ring, which moves.
    // A first touch only ends the opening view.
    tracing() {
      if (!opening) return true;
      opening = 0;
      redraw();
      return false;
    },
    ground(x, y) {
      return groundAt(traceView(bounds({ x: 0, z: 0 }), W / H < 0.83), x, y, W, H);
    },
    // Where a gesture of `dx`, `dy` points takes the ring from `spot`.
    slide(spot, dx, dy) {
      const p = screenAt(traceView(bounds({ x: 0, z: 0 }), W / H < 0.83), spot, W, H);
      return this.ground(p.x + dx, p.y + dy);
    },
    // Whether a touch falls in the small window: it shows the game from elsewhere, there is nothing to aim at there.
    onWindow: (x, y) => !!lastLens && x > lastLens.x && x < lastLens.x + lastLens.w && y > lastLens.y && y < lastLens.y + lastLens.h,
    // What a touch shows to a teammate, on the view from above: an opposing boule to hit, or a spot of the ground.
    // Null elsewhere. `own`: the thrower marks for themselves, from the view they aim with too.
    // `reach`: a click, which marks only a boule, of either team, this close to its middle, in points. The small window
    // counts too: `lens` says that the click fell there, not on the ground behind it.
    show(x, y, rivals, own, reach) {
      if (!(cut === "plan" || (own && cut === "play" && !readAt.u && !opening)) || flight || !state || !focusOf(state.g)) return null;
      const box = reach && lastLens,
        lens = !!box && x > box.x && x < box.x + box.w && y > box.y && y < box.y + box.h,
        near = state.g.balls
          .filter((p) => !p.out && (p.k === 3 || reach || p.player % 2 === rivals))
          .map((p) => {
            const at = lens ? onLens(box, p) : seenAs(p);
            const size = lens ? at.scale * radius(p.k) : at.size;
            // Close to the jack is where one plays most: it takes a touch right on it.
            return { p, d: Math.hypot(at.x - x, at.y - y), within: p.k === 3 ? Math.max((reach ?? 19) - 5, size + 3) : reach ? Math.max(reach, size + 4) : 24 };
          })
          .filter((one) => one.d < one.within)
          .sort((a, b) => a.d - b.d)[0];
      if (near) return { x: near.p.x, z: near.p.z, shoot: near.p.k === 3 || near.p.player % 2 === rivals, ...(lens && { lens }) };
      if (reach) return null;
      const p = groundUnder(x, y),
        b = bounds(state.g.origin);
      return p && p.x > b.left && p.x < b.right && p.z > 0 && p.z < b.far ? { ...p, shoot: false } : null;
    },
    pick(x, y) {
      if (televised && cut !== "play") {
        opening = 0;
        redraw();
        return null;
      }
      // A first touch only brings the camera back.
      if (readAt.u) {
        readAt.hurry = true;
        redraw();
        return null;
      }
      const p = groundUnder(x, y);
      return p && p.z > 0 ? p : null;
    },
    dispose() {
      disposed = true;
      clearTimeout(zoneMarks.wake);
      clearTimeout(aids.wake);
      obs.disconnect();
      dropPicture(raf);
      stopTrace?.();
      if (gl && metrics) target.canvas.removeEventListener("webglcontextlost", lostContext);
      render.dispose();
    },
  };
}
