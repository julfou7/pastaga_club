// The player's own character in « Mon perso » (app/Perso.jsx): the one of the game (lib/lanceur.js), dressed by the same
// `figureFor` (lib/people.mjs), alone on a clear background. Documented in docs/PERSO-3D.md.
import * as T from "three";
import { bitmap, bouleMaterial, texture } from "./boules.js";
import { ringModel } from "./gear.js";
import { idleAt } from "./gesture.mjs";
import { createThrower } from "./lanceur.js";
import { figureFor, people } from "./people.mjs";
import { readyPrint } from "./sponsor-print.js";

const PI = Math.PI,
  usualHeight = 1.74,
  // From a little below: he looks at the ground in front of him, and so at us.
  head = { y: 0.9, tall: 0.5, from: -1.2, turn: 0.02 },
  feet = { y: 0.09, tall: 0.55, wide: 0.6, from: 1.2 },
  // What the picture shows while each group is being chosen: `y`, its middle, in part of his height, `tall`, how high it is and
  // `wide`, how wide at least, `from`, how much higher the camera is, in metres, `turn`, which way he faces. The groups left out show him whole.
  framing = {
    whole: { y: 0.49, tall: 2.02, wide: 0.72, from: 0.75 },
    ...Object.fromEntries(["peau", "tete", "yeux", "sourcils", "nez", "bouche", "oreilles", "signe", "coupe", "barbe", "lunettes", "cou", "humeur"].map((group) => [group, head])),
    // Under a hat seen from below, its peak would not show.
    chapeau: { ...head, tall: 0.54, from: 0.1 },
    pieds: feet,
    chaussettes: feet,
  },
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
    k = Math.min(2, devicePixelRatio),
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

// `ready()`: he is there. `set`, `ring`: the boules and the ring of the player. `calm`: nothing moves by itself.
// `failed(again)`: he will not come, or the device took its graphics chip back and it can be tried `again`.
export function createMirror(canvas, { set, ring, calm = false, ready, failed }) {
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
    hoop = ringModel(ring),
    queue = [];
  env.mapping = T.EquirectangularReflectionMapping;
  hoop.rotation.x = -PI / 2;
  hoop.position.y = 0.006;
  const ball = new T.Mesh(new T.SphereGeometry(0.037, 48, 32), bouleMaterial({ set, kit: 1, team: 0 }, env, 512));
  ball.visible = false;
  scene.add(hoop, ball);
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
    gone = false;
  him.load().then(() => {
    // Then the other bodies, so that a change shows at once. The one asked for comes first.
    him.invite([figure?.name, ...people]);
  }, () => !gone && failed?.(false));

  function fit() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return false;
    const k = Math.min(lite ? 2.5 : 2, devicePixelRatio);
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
      to = { y: aim.y * size * usualHeight, tall: aim.tall * (aim === framing.whole ? Math.max(1, size) : 1), from: aim.from ?? 0.4 };
    if (!view || calm) view = { ...to };
    const ease = 1 - Math.exp(-9 * dt);
    let moves = false;
    for (const key in to) {
      if (Math.abs(to[key] - view[key]) > 0.002) moves = true;
      view[key] += (to[key] - view[key]) * ease;
    }
    if (!held && Math.abs(facing - yaw) > 0.004) {
      yaw += (facing - yaw) * (calm ? 1 : ease);
      moves = true;
    }
    cam.aspect = canvas.clientWidth / canvas.clientHeight;
    // As wide as the ring when he shows whole.
    const tall = Math.max(view.tall, (aim.wide ?? 0) / cam.aspect),
      far = 7,
      // The picture goes on under the title, where nothing of him should be.
      title = Math.max(0, -canvas.offsetTop) / canvas.clientHeight,
      high = tall / (1 - title),
      middle = view.y + (high * title) / 2;
    cam.fov = (2 * Math.atan(high / 2 / far) * 180) / PI;
    cam.position.set(0, middle + view.from, -far);
    cam.lookAt(0, middle, 0);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    return moves;
  }
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (gone || document.hidden || !fit()) return;
    for (const run of queue.splice(0)) run();
    engine.setRenderTarget(null);
    // What gets ready is drawn in the same picture: he must be drawn again over it.
    if (him.prepare(cam, false)) left = Math.max(left, 1);
    if (figure && worn !== figure && him.has(figure.name, figure.look)) {
      worn = figure;
      left = 2;
    }
    if (!worn || !him.has(worn.name, worn.look)) return;
    // Breathing is slow: thirty pictures a second are enough for it.
    const busy = held || left > 0;
    if (!busy && (calm || now - drawn < 30)) return;
    const moves = look(Math.min(0.05, (now - drawn) / 1000));
    left = moves ? 2 : Math.max(0, left - 1);
    drawn = now;
    since ||= now;
    him.dress(0, worn.name, worn.tint, "", worn.look);
    const { right } = him.pose("tire", calm ? -5 : idleAt(now - since), yaw, 0, null, 0, 0, true);
    if (shoeView) him.shoeView(cam, shoeView === "left");
    ball.position.copy(right.p);
    ball.quaternion.copy(right.q);
    ball.visible = true;
    him.shade({ turn: 0, held: true });
    engine.setRenderTarget(null);
    engine.clear();
    engine.render(scene, cam);
    him.draw(cam, { turn: 0 });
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
    // `group`: what is being chosen, to look closer at it.
    show(perso, group, requested = "auto") {
      figure = figureFor(perso);
      readyPrint(figure.look.tenue).then(() => { if (!gone) left = 2; });
      const next = framing[group] ?? framing.whole;
      shoeView = ["left", "right"].includes(requested) && group === "pieds" && ["bouliste", "obtus"].includes(perso.pieds) ? requested : null;
      if (next !== aim || requested === "front" || requested === "back") {
        aim = next;
        // Back in front of us, by the shortest way.
        const ahead = (aim.turn ?? front) + (requested === "back" ? PI : 0);
        facing = ahead + 2 * PI * Math.round((yaw - ahead) / (2 * PI));
      }
      if (figure.name) him.invite([figure.name]);
      him.groom([figure]);
      left = 2;
    },
    dispose() {
      gone = true;
      cancelAnimationFrame(raf);
      for (const run of queue.splice(0)) run();
      for (const name in events) canvas.removeEventListener(name, events[name]);
      // three.js cannot lose a material it is still compiling.
      let tries = 0;
      (function free() {
        if (him.prepare(cam, true) && tries++ < 30) return void setTimeout(free, 100);
        him.dispose();
        scene.traverse((o) => {
          o.geometry?.dispose();
          for (const m of [o.material ?? []].flat()) {
            for (const v of Object.values(m)) if (v?.isTexture) v.dispose();
            m.dispose();
          }
        });
        scene.background?.dispose();
        open.dispose();
        env.dispose();
        engine.dispose();
        engine.forceContextLoss();
      })();
    },
  };
}
