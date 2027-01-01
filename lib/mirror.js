// The player's own character in « Mon joueur » (app/Player.jsx): the one of the game (lib/lanceur.js), dressed by the same
// `figureFor` (lib/people.mjs), alone on a clear background. Documented in docs/PERSO-3D.md.
import * as T from "three";
import { bitmap, bouleMaterial, texture } from "./boules.js";
import { ringModel } from "./gear.js";
import { handOf, pointerOf, profileOf } from "./gesture-profiles.mjs";
import { idleAt } from "./gesture.mjs";
import { bare, createThrower } from "./lanceur.js";
import { createPace } from "./pace.mjs";
import { figureFor, people } from "./people.mjs";
import { keepPortrait, keyOf, portraitOf } from "./portrait.mjs";
import { readyPrint } from "./sponsor-print.js";
import { backOf } from "./flocage.mjs";

const PI = Math.PI,
  usualHeight = 1.74,
  // From a little below: he looks at the ground in front of him, and so at us.
  head = { y: 0.9, tall: 0.5, from: -1.2, turn: 0.02 },
  // Closer: a nose is small.
  face = { ...head, y: 0.915, tall: 0.37, from: -0.7 },
  feet = { y: 0.09, tall: 0.55, wide: 0.6, from: 1.2 },
  chest = { y: 0.735, tall: 1.06, wide: 0.7, from: 0.12 },
  beside = { y: 0.49, tall: 2.02, wide: 0.72, from: 0.75, side: 0.24 },
  // What the picture shows while each group is being chosen: `y`, its middle, in part of his height, `tall`, how high it is and
  // `wide`, how wide at least, `from`, how much higher the camera is, in metres, `turn`, which way he faces. The groups left out show him whole.
  framing = {
    whole: { y: 0.49, tall: 2.02, wide: 0.72, from: 0.75 },
    // From the side: a back and a chin are nothing from the front.
    posture: { y: 0.49, tall: 2.02, wide: 0.72, from: 0.75, turn: 1.05 },
    ...Object.fromEntries(["peau", "coupe", "meche", "barbe", "lunettes"].map((group) => [group, head])),
    ...Object.fromEntries(["tete", "menton", "yeux", "sourcils", "nez", "bouche", "signe", "humeur", "moustache"].map((group) => [group, face])),
    // Turned a little: how far they stand out, and their lobe.
    oreilles: { ...face, turn: 0.6 },
    // His build while it is being set: a belly does not show from the front.
    reglage: { y: 0.49, tall: 2.02, wide: 0.72, from: 0.75, turn: 0.95 },
    // The marks of the skin: where each one is.
    bronzage: chest,
    brasdroit: { ...chest, turn: -0.75 },
    brasgauche: { ...chest, turn: 0.75 },
    molletdroit: { ...feet, y: 0.115, turn: -2.75, near: true },
    molletgauche: { ...feet, y: 0.115, turn: 2.75, near: true },
    doigt: { y: 0.6, tall: 0.46, wide: 0.4, from: 0.25, turn: -0.45, near: true },
    // The jewels are small: close to the hand that hangs, to the one that holds the boule, to an ear, to the hip. `over`: how
    // far to look on the side, in metres. `hand`: from the boule he holds, since that arm moves all the time.
    poignetgauche: { y: 0.525, tall: 0.32, from: 0.2, turn: 0.35, over: -0.25, near: true },
    poignetdroite: { hand: true, y: 0.03, tall: 0.36, from: 0.3, turn: -0.6, over: 0.09, near: true },
    bague: { y: 0.465, tall: 0.26, from: 0.2, turn: 0.35, over: -0.26, near: true },
    bouclegauche: { ...face, turn: 0.95, near: true },
    boucledroite: { ...face, turn: -0.95, near: true },
    ceinture: { y: 0.475, tall: 0.6, from: 0.3, turn: 2.2, near: true },
    cou: { y: 0.84, tall: 0.36, from: -0.1, turn: 0.02, near: true },
    cordon: { ...head, from: 0, turn: 2.3, near: true },
    // They come down on the chest.
    serviette: { y: 0.76, tall: 0.66, from: 0, turn: 0.25, near: true },
    foulard: { y: 0.82, tall: 0.42, from: -0.05, turn: 0.2, near: true },
    // Worn in front.
    banane: { y: 0.57, tall: 0.6, from: 0.15, turn: 0.45, near: true },
    // Under a hat seen from below, its peak would not show.
    chapeau: { ...head, tall: 0.54, from: 0.1 },
    port: { ...head, tall: 0.54, from: 0.1, turn: 0.5 },
    pieds: feet,
    chaussettes: feet,
    porthaut: { ...chest, turn: 0.45 },
    ...Object.fromEntries(["haut", "maillot", "nomdos", "numero", "role", "ecusson", "poitrail", "dossard", "manches"].map((group) => [group, chest])),
    // Room for what is shown large beside him. `side`: how far he stands from the middle, in part of the width.
    ...Object.fromEntries(["boules", "motif", "encre", "stries", "rond", "but", "sac"].map((group) => [group, beside])),
    // From the side of the arm that throws.
    geste: { y: 0.5, tall: 2.3, wide: 1.7, from: 0.5, turn: 1.15 },
    main: { y: 0.5, tall: 2.3, wide: 1.7, from: 0.5, turn: 1.15 },
    // From behind, on the side of the arm that does not throw.
    libre: { y: 0.5, tall: 2.3, wide: 1.7, from: 0.5, turn: 3.6 },
    pointage: { y: 0.42, tall: 2, wide: 1.7, from: 0.45, turn: 1.15 },
    // His entrance: the same throw, turned towards us.
    fin: { y: 0.5, tall: 2.3, wide: 1.5, from: 0.2, turn: 0.55 },
  },
  // What is chosen in some rows is not always at the same place.
  viewOf = (group, perso) => (group === "cou" && ["cordon", "serviette", "foulard"].includes(perso.cou) ? perso.cou : group === "ceinture" && perso.ceinture === "banane" ? "banane" : group === "posture" && perso.posture === "dehanche" ? "whole" : group === "poignet" ? `poignet${perso.poignetcote ?? "gauche"}` : group === "boucle" ? (perso.bouclecote === "gauche" ? "bouclegauche" : "boucledroite") : group === "tatouage" ? (perso.tatoulieu ?? "brasdroit") : group === "signe" && perso.signe === "doigt" ? "doigt" : group === "bronzage" && perso.bronzage === "lunettes" ? "tete" : group),
  // What is on his back shows his back first.
  backs = ["maillot", "nomdos", "numero", "role", "dossard"],
  // The throw he makes again and again, in seconds of the gesture: the boule leaves at 0. `rests`: he waits, his arms down.
  throwing = { tire: { from: -3.6, to: 2.5, rests: -5 }, pointe: { from: -3.6, to: 2.5, rests: -4 } },
  // Pixels per point of screen: as sharp as the screen first, then a step lower each time the device can't keep up (lib/pace.mjs).
  // A head of curls seen from close by costs twice as much as him from head to toe.
  steps = [2, 1.5, 1.1],
  // Nearly in front of us, his face in the sun.
  front = 0.24,
  // The late afternoon of the Vieux-Port, turned to light his face.
  site = {
    lights(target) {
      const sun = new T.DirectionalLight("#ffe6c0", 2.7);
      sun.position.set(-3.2, 6.4, -7.5);
      target.add(sun, new T.HemisphereLight("#dcebff", "#d8a876", 2));
    },
  };
// The style of the throw he shows: his shot, or his way to point with the hand of that shot.
const styleOf = ({ style, point }) => (point == null ? profileOf(style) : pointerOf(point, profileOf(style)));
function sky(c, w, h) {
  const g = c.createLinearGradient(0, 0, 0, h);
  [[0, "#6fbdf0"], [0.48, "#e8f1f2"], [0.52, "#d9bf92"], [1, "#a88455"]].forEach(([at, colour]) => g.addColorStop(at, colour));
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
}

// The background of the page behind the canvas, the same as `.perso` in app/perso.css: hair melts into what is drawn behind it,
// so the canvas has to be full.
function backdrop(canvas) {
  const page = canvas.closest(".perso").getBoundingClientRect(),
    { left, top, width, height } = canvas.getBoundingClientRect(),
    k = Math.min(steps[step], devicePixelRatio),
    [w, h] = [page.width, page.height];
  return texture(bitmap(Math.ceil(width * k), Math.ceil(height * k), (c) => {
    c.scale(k, k);
    c.translate(page.left - left, page.top - top);
    const day = c.createLinearGradient(0, 0, 0, h);
    [[0, "#58b7e8"], [0.46, "#bfe6f2"], [0.463, "#e9d3a0"], [1, "#d9bd84"]].forEach(([at, colour]) => day.addColorStop(at, colour));
    c.fillStyle = day;
    c.fillRect(0, 0, w, h);
    c.translate(0.5 * w, 0.38 * h);
    c.scale(0.9 * w, 0.6 * h);
    const glow = c.createRadialGradient(0, 0, 0, 0, 0, 0.7);
    glow.addColorStop(0, "#fff3c9");
    glow.addColorStop(1, "#fff3c900");
    c.fillStyle = glow;
    c.fillRect(-1, -1, 2, 2);
  }));
}

// The step this device has come down to, until the page is closed: it would be as slow the next time.
let step = 0;

// `ready()`: he is there. `set`, `ring`: the boules and the ring of the player. `calm`: nothing moves by itself.
// `changing(on)`: what was asked for is not there yet, he keeps what he had.
// `failed(again)`: he will not come, or the device took its graphics chip back and it can be tried `again`.
export function createMirror(canvas, { set, ring, calm = false, ready, changing, failed }) {
  const engine = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  engine.setClearColor(0, 0);
  engine.autoClear = false;
  engine.shadowMap.enabled = true;
  engine.shadowMap.type = T.PCFShadowMap;
  const lite = Math.min(screen.width, screen.height) < 700,
    env = texture(bitmap(512, 256, sky)),
    // No tree over his head: the sun is everywhere.
    open = texture(bitmap(4, 4, (c, w, h) => {
      c.fillStyle = "#fff";
      c.fillRect(0, 0, w, h);
    })),
    daylight = {
      ground: { value: open }, corner: { value: new T.Vector3(0, 0, 1) }, gap: { value: new T.Vector2(0.2, 0.5) },
      court: { value: new T.Matrix4() }, sunWay: { value: new T.Vector3(-3.2, 6.4, -7.5).normalize() },
    },
    scene = new T.Scene(),
    cam = new T.PerspectiveCamera(20, 1, 0.1, 60),
    worth = (o) => {
      o.geometry?.dispose();
      for (const m of [o.material ?? []].flat()) {
        for (const v of Object.values(m)) if (v?.isTexture && v !== env) v.dispose();
        m.dispose();
      }
    },
    queue = [];
  env.mapping = T.EquirectangularReflectionMapping;
  const ball = new T.Mesh(new T.SphereGeometry(0.037, 48, 32));
  let hoop = null;
  ball.visible = false;
  // What he holds and where he stands. `ring`: null keeps the same.
  function equip(gear) {
    if (gear.set !== set || !hoop) {
      if (hoop) worth({ material: ball.material });
      ball.material = bouleMaterial({ set: gear.set, kit: 1, team: 0 }, env, 512);
    }
    if (gear.ring !== ring || !hoop) {
      if (hoop) {
        scene.remove(hoop);
        hoop.traverse(worth);
      }
      hoop = ringModel(gear.ring);
      hoop.rotation.x = -PI / 2;
      hoop.position.y = 0.006;
      scene.add(hoop);
    }
    ({ set, ring } = gear);
  }
  equip({ set, ring });
  scene.add(ball);
  site.lights(scene);
  const him = createThrower({ engine, site, env, daylight, lite, next: (run) => queue.push(run), spare: () => 9 });

  let figure = null,
    // The one shown, until the next is there.
    worn = null,
    view = null,
    aim = framing.whole,
    yaw = front,
    // Where he turns to by himself.
    facing = front,
    held = null,
    raf = 0,
    since = 0,
    // Pictures still to draw while nothing moves by itself.
    left = 0,
    drawn = 0,
    shoeView = null,
    late = false,
    // The bodies still to fetch, the last one asked for, and when.
    others = [],
    // Tells when the pictures come too slowly. `beat`: the last one, or 0 when the gap says nothing of the drawing.
    pace = createPace(),
    beat = 0,
    // Something was just asked of him: he changes at the picture after this one.
    touched = false,
    sent = null,
    invited = 0,
    // When he was last asked to change: nothing starts while someone is browsing.
    shown = 0,
    last = "",
    // The style of the throw he shows, or null when he only breathes. `begun`: when it started again. `blend`: when he left
    // the pose he goes on from.
    act = null,
    begun = 0,
    blend = -1e4,
    // The boule once thrown: { p, v }.
    flown = null,
    // He as he is kept, without what is only tried on: { figure, gear, key }. `pictured`: the key of his last portrait.
    own = null,
    pictured = null,
    // The place of the canvas on the page, still known once it has left it.
    box = null,
    // The first name on his back, and the one asked for.
    text = "",
    printed = "",
    gone = false;
  him.load().then(() => {
    if (figure?.name) him.invite([figure.name]);
    // Then the other bodies, so that a change shows at once: one at a time, or a haircut asked for would wait behind them all.
    // Each one costs dozens of heavy pictures: a phone only gets the one asked for, when it is asked for.
    others = people.filter((name) => name !== figure?.name);
    him.trace();
    him.stain();
  }, () => !gone && failed?.(false));

  function fit() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return false;
    box = { w, h, top: canvas.offsetTop };
    const k = Math.min(steps[step], devicePixelRatio);
    if (canvas.width === Math.round(w * k) && canvas.height === Math.round(h * k)) return true;
    engine.setPixelRatio(k);
    engine.setSize(w, h, false);
    canvas.width = Math.round(w * k);
    canvas.height = Math.round(h * k);
    engine.setViewport(0, 0, w, h);
    scene.background?.dispose();
    scene.background = backdrop(canvas);
    left = 2;
    return true;
  }
  // The middle of the picture, and `tall`: how much of it shows, in metres.
  function look(dt) {
    const size = him.size(worn.name, worn.look),
      to = { y: aim.y * size * usualHeight, tall: aim.tall * (aim === framing.whole || aim === framing.posture ? Math.max(1, size) : 1), from: aim.from ?? 0.4, side: aim.side ?? 0, over: aim.over ?? 0 };
    if (aim.hand) {
      to.y = ball.position.y + aim.y;
      to.over += ball.position.x;
    }
    if (!view || calm) view = { ...to };
    const ease = 1 - Math.exp(-9 * dt),
      turning = 1 - Math.exp(-6 * dt);
    let moves = false;
    for (const key in to) {
      // Following a hand that breathes needs no more pictures than breathing.
      if (Math.abs(to[key] - view[key]) > (aim.hand ? 0.02 : 0.002)) moves = true;
      view[key] += (to[key] - view[key]) * ease;
    }
    if (!held && Math.abs(facing - yaw) > 0.004) {
      yaw += (facing - yaw) * (calm ? 1 : turning);
      moves = true;
    }
    cam.aspect = box.w / box.h;
    // As wide as the ring when he shows whole.
    const tall = Math.max(view.tall, (aim.wide ?? 0) / cam.aspect),
      far = 7,
      // The picture goes on under the title, where nothing of him should be.
      title = Math.max(0, -box.top) / box.h,
      high = tall / (1 - title),
      middle = view.y + (high * title) / 2;
    cam.fov = (2 * Math.atan(high / 2 / far) * 180) / PI;
    cam.position.set(view.over, middle + view.from, -far);
    cam.lookAt(view.over, middle, 0);
    cam.setViewOffset(box.w, box.h, view.side * box.w, 0, box.w, box.h);
    cam.updateMatrixWorld();
    return moves;
  }
  // Where he is at `now`, and where his boule is. Tells whether it is still in his hand.
  function pose(now) {
    const much = calm ? 0 : Math.max(0, 1 - (now - blend) / 500),
      gesture = act?.point == null ? "tire" : "pointe",
      { from, to, rests } = throwing[gesture],
      profile = act && styleOf(act);
    // His style is on its way: he breathes until it is there.
    const waits = act && !him.learn(profile);
    if (waits) begun = now;
    if (!act || waits) {
      const { right } = him.pose("tire", calm ? -5 : idleAt(now - since), yaw, much, null, 0, 0, true);
      ball.position.copy(right.p);
      ball.quaternion.copy(right.q);
      return true;
    }
    const at = (t, left = 0) => him.pose(gesture, t, yaw, left, profile, 0, 0, true).right;
    // A style that has just come is only taken at rest (`pose`, lib/lanceur.js): nothing moves here, so he goes through it first.
    if (calm) at(rests);
    let t = calm ? -0.75 : from + (now - begun) / 1000;
    if (t > to) {
      him.keep();
      begun = blend = now;
      t = from;
      flown = null;
    }
    if (t < 0) {
      const { p, q } = at(t, much);
      ball.position.copy(p);
      ball.quaternion.copy(q);
      return true;
    }
    if (!flown) {
      const before = at(-0.03).p.clone(),
        p = at(0).p.clone();
      flown = { p, v: p.clone().sub(before).divideScalar(0.03) };
    }
    at(t);
    ball.position.copy(flown.p).addScaledVector(flown.v, t);
    ball.position.y = Math.max(0.037, ball.position.y - 4.9 * t * t);
    return false;
  }
  function draw(holds) {
    him.shade({ turn: 0, held: holds });
    ball.visible = true;
    engine.setRenderTarget(null);
    engine.clear();
    engine.render(scene, cam);
    him.draw(cam, { turn: 0 });
  }
  // Takes his portrait (lib/portrait.mjs), in the pose and the frame of the first picture drawn here when the screen opens.
  // The next one drawn puts everything back.
  function portrait() {
    if (!own || !since || !him.has(own.figure.name, own.figure.look)) return;
    pictured = own.key;
    const before = { worn, view, aim, yaw, facing, held, act, blend, gear: { set, ring } };
    worn = own.figure;
    view = held = act = null;
    aim = framing.whole;
    yaw = facing = front;
    blend = -1e4;
    equip(own.gear);
    look(0);
    him.dress(0, worn.name, worn.tint, text, worn.look);
    draw(pose(since));
    // Read before the browser takes the picture away, without its edge: half a pixel there may be empty, so black once kept.
    const k = Math.min(1, 1000 / canvas.width),
      copy = bitmap(Math.round(canvas.width * k), Math.round(canvas.height * k), (c, w, h) => c.drawImage(canvas, 2, 2, canvas.width - 4, canvas.height - 4, 0, 0, w, h));
    keepPortrait(own.key, copy.toDataURL("image/jpeg", 0.85));
    ({ worn, view, aim, yaw, facing, held, act, blend } = before);
    equip(before.gear);
    left = 2;
  }
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (gone || document.hidden || !fit()) return void (beat = 0);
    if (beat && step < steps.length - 1 && Math.min(steps[step], devicePixelRatio) > steps[step + 1] && pace(now - beat)) {
      step++;
      pace = createPace();
    }
    // Something that arrives holds the pictures up by itself, whatever their size.
    beat = queue.length || (figure && figure !== worn) ? 0 : now;
    for (const run of queue.splice(0)) run();
    // Dressing him takes a while on a phone: the screen shows first what was just touched.
    if (touched) return void ((touched = false), (beat = 0));
    engine.setRenderTarget(null);
    // What gets ready is drawn in the same picture: he must be drawn again over it.
    if (him.prepare(cam, false)) {
      left = Math.max(left, 1);
      beat = 0;
    }
    if (figure && worn !== figure && him.has(figure.name, figure.look)) {
      worn = figure;
      left = 2;
    }
    if (others.length && !lite && worn === figure && now - shown > 1500 && (!sent || him.has(sent) || now - invited > 6000)) {
      invited = now;
      him.invite([(sent = others.shift())]);
    }
    if (late !== (figure !== worn)) changing?.((late = figure !== worn));
    if (!worn || !him.has(worn.name, worn.look)) return;
    // Breathing is slow: thirty pictures a second are enough for it.
    const busy = held || left > 0 || (act && !calm);
    if (!busy && (calm || now - drawn < 30)) return;
    if (own && pictured !== own.key && own.figure === worn && figure === worn && !held && !act && since && now - shown > 1500) portrait();
    const moves = look(Math.min(0.05, (now - drawn) / 1000));
    left = moves ? 2 : Math.max(0, left - 1);
    drawn = now;
    since ||= now;
    if ((backOf(worn.look.tenue, text) ? bare : text) !== printed) {
      printed = backOf(worn.look.tenue, text) ? bare : text;
      if (printed) him.print(0, printed).then(() => (left = 2));
    }
    him.dress(0, worn.name, worn.tint, text, worn.look);
    const holds = pose(now);
    if (shoeView) him.shoeView(cam, shoeView === "left");
    draw(holds);
    if (since === now) ready?.();
  }
  raf = requestAnimationFrame(frame);

  const down = (e) => {
      held = { x: e.clientX, yaw };
      canvas.setPointerCapture(e.pointerId);
    },
    move = (e) => {
      if (held) facing = yaw = held.yaw + ((e.clientX - held.x) * PI) / Math.max(160, canvas.clientWidth * 0.7);
    },
    up = () => {
      held = null;
      left = 2;
    },
    lost = () => failed?.(true);
  const events = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, webglcontextlost: lost };
  for (const name in events) canvas.addEventListener(name, events[name]);
  return {
    // `group`: what is being chosen, to look closer at it. `requested`: "front", "back", a foot, or "auto". `gear`: his boules
    // and his ring, { set, ring }. `name`: on his back. `style`: the throw to show, while it is being chosen.
    // `called`: what he is called, for the name that anyone may have on their back.
    // `point`: his way to point, when it is the one to show: from the hand of that style.
    show(perso, group, requested, gear, name = "", style = null, point = null, called = "") {
      figure = figureFor(perso, called);
      touched = true;
      readyPrint(figure.look.tenue).then(() => { if (!gone) left = 2; });
      equip(gear);
      text = name;
      if (act?.style !== (style ?? undefined) || act?.point !== (style === null ? undefined : point)) {
        const turned = act && style !== null;
        act = style === null ? null : { style, point };
        // The other hand: the body is mirrored, nothing to go on from.
        if (worn && view && !turned) {
          him.keep();
          blend = performance.now();
        }
        begun = performance.now();
        flown = null;
      }
      const spot = viewOf(group, perso),
        next = framing[spot] ?? framing.whole,
        way = requested === "auto" && backs.includes(group) ? "back" : requested,
        asked = `${spot} ${way} ${style} ${point}`;
      shoeView = ["left", "right"].includes(requested) && group === "pieds" && perso.pieds === "bouliste" ? requested : null;
      if (asked !== last) {
        last = asked;
        aim = next;
        // Back in front of us, by the shortest way.
        const ahead = (style != null && handOf(style) === "left" ? -1 : 1) * (aim.turn ?? front) + (way === "back" ? PI : 0);
        facing = ahead + 2 * PI * Math.round((yaw - ahead) / (2 * PI));
      }
      shown = performance.now();
      if (figure.name) him.invite([figure.name]);
      him.groom([figure]);
      left = 2;
    },
    // Who he is once this screen is closed, whatever it shows now: for his portrait.
    keep(perso, called, gear) {
      const key = keyOf(perso, called, gear);
      if (own?.key === key) return;
      pictured ??= portraitOf(key) && key;
      own = { figure: figureFor(perso, called), gear, key };
    },
    // Once round, to show off. Not on a close view: only a blur would pass.
    spin() {
      if (calm || aim === head || aim === face || aim === feet || aim === framing.chapeau || aim.near) return;
      facing += 2 * PI;
      left = 2;
    },
    dispose() {
      gone = true;
      cancelAnimationFrame(raf);
      for (const run of queue.splice(0)) run();
      for (const name in events) canvas.removeEventListener(name, events[name]);
      // three.js cannot lose a material it is still compiling.
      let tries = 0;
      setTimeout(function free() {
        // Out of the way of the screen that comes back.
        if (!tries) try {
          portrait();
        } catch {
          // He is only shown a little later next time.
        }
        if (him.prepare(cam, true) && tries++ < 30) return void setTimeout(free, 100);
        him.dispose();
        scene.traverse(worth);
        scene.background?.dispose();
        open.dispose();
        env.dispose();
        engine.dispose();
        engine.forceContextLoss();
      }, 300);
    },
  };
}
