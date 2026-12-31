// Cameras of the televised final. Described in docs/MISE-EN-SCENE.md.
// Each view is { x, y, z, yaw, pitch }, in the frame of the circle: z grows towards the jack.
// `yaw` 0 looks along the throw, π looks back at the thrower. A positive `pitch` looks down.
import { clamp } from "./physics.mjs";
import { outer } from "./rings.mjs";

export const timing = {
  opening: 1500, // wide view at the start of a game, in ms
  patience: 5000, // longest wait of that view for the files of the scenery, in ms
  scene: 5000, // length of each view of the place while someone else gets ready, in ms
  plan: 4000, // the same for the plan of the game, from above
  boules: 3000, // look at the boules at the end of a mène, before the wide view, in ms
  ring: 1300, // look at the throwing ring before the first precision shot, in ms
  press: 1200, // time the camera takes to draw in for a boule that can end the game, in ms
  lead: 0.4, // seconds between the cut to the boules and the impact of a shot
  cutPoint: 0.62, // share of the way to the ground before the same cut, when pointing
  leave: 0.55, // seconds the camera stays on the player after the boule left his hand
  // Behind one's own player, in seconds after the boule left his hand. `most` and `usual`: see `ownStay`. `hold` and `join`:
  // see `ownFollow`. `late`: how long his gesture may wait for a device slow to draw again after a gauge, in ms.
  own: { most: 1.4, usual: 1, hold: 0.15, join: 0.75, late: 200 },
  swing: 900, // a computer is on screen this long before it is due to throw, after the cheers of a hall, in ms
  entrance: 0.56, // share of the entrance of a hall after which the camera goes to the player, still in the dark
  praise: 1150, // look at the player at the end of a carreau, in ms: his boule has almost stopped
  victory: 4500, // the same for the winner, before the result, in ms
  blow: 0.45, // seconds a shot that hits keeps the camera, before it goes to the game
  turn: 700, // time the camera takes to get there, in ms
  read: 750, // the same to go and read the words of the floor of a hall, then to come back, in ms
  unread: 220, // to come back when the player touches anything meanwhile, in ms
  slow: 0.35, // speed of the pictures around the impact of a carreau
  before: 0.12, // seconds of slow motion before the impact
  after: 0.36, // and after
};
// Vertical angle of every other view, in degrees.
export const usualFov = 42;
const aimAt = (from, to) => {
  const dx = to.x - from.x,
    dz = to.z - from.z;
  return {
    ...from,
    yaw: Math.atan2(dx, dz),
    pitch: Math.atan2(from.y - (to.y ?? 0), Math.hypot(dx, dz)),
  };
};

// The same view turned up by `up`, and wider: the boules sit in the lower half, the scenery above them.
const lifted = (view, up) => ({ ...view, pitch: view.pitch - up, fov: eye.fov });
// Where the camera of the maps not filmed as on television ends, behind the place a boule is headed to.
export const followView = { y: 1.45, back: 2.85, pitch: 0.3 };

// The view of the fallback without WebGL, which draws no ring: from above the circle. `spot` is the
// jack, or the middle of the legal zone.
export function flatView(spot, narrow) {
  return {
    x: spot.x * 0.8,
    y: narrow ? 5 : 3.9,
    z: clamp(spot.z, 4, 13) - (narrow ? 7.7 : 7),
    yaw: 0,
    // The jack sits a third of the way down: more of the approach, less of the empty end.
    pitch: narrow ? 0.66 : 0.61,
  };
}
// Behind the thrower, at the height `y`: `spot` at `top` on screen and the near edge of the ring at
// `bottom`, both from -1 to 1.
function fromRing(spot, y, top, bottom, fov = usualFov) {
  const half = Math.tan((fov * Math.PI) / 360),
    up = Math.atan(top * half),
    down = Math.atan(-bottom * half);
  let z = -0.4,
    pitch;
  do {
    z -= 0.05;
    pitch = Math.atan(y / (spot.z - z)) + up;
  } while (Math.atan(y / (-outer - z)) - pitch > down);
  return { y, z, yaw: 0, pitch };
}
// The player's view: low behind the ring, turned towards the jack, both in the middle of the screen.
// Their distance tells the force, and the magnifier shows the boules. The lower the eye, the
// stronger the feeling of being in the ring, but the flatter the ground, and the harder it is to
// place the landing spot with a finger. `spot` is the jack, or the middle of the legal zone, and
// `height` the points of the screen. `foot`: what the chat takes under the throw panel.
// `press`, from 0 to 1: the camera draws in for a boule that can end the game. It narrows its angle and steps
// back, so that the ring and the jack keep their height on screen while everything around them grows.
export const eye = { y: 3, fov: 58, tight: 48 };
// `y`: the height of the eye, see `overHead`.
export function playView(spot, narrow, height = narrow ? 844 : 870, foot = 0, press = 0, y = eye.y) {
  // The throw panel keeps its size when the screen grows: the ring stays right above it. It is
  // smaller on a phone held sideways.
  const panel = foot + (narrow ? 190 : height > 550 ? 192 : 108),
    bottom = clamp((2 * panel) / height - 1, narrow ? -0.6 : -0.54, foot ? -0.02 : -0.15),
    away = clamp(Math.hypot(spot.x, spot.z), 4, 13),
    yaw = Math.atan2(spot.x, spot.z),
    fov = eye.fov + (eye.tight - eye.fov) * press,
    { z, pitch } = fromRing({ z: away }, y, narrow ? 0.16 : 0.3, bottom, fov);
  return { x: z * Math.sin(yaw), y, z: z * Math.cos(yaw), yaw, pitch, fov };
}
// What the console of the child mode (app/kid.css) takes above the usual one, in points: the ring stays above it, and so does
// the child who stands there (#330). On a phone held sideways, nothing would be left of the ground: the ring stays behind it.
export const childFoot = (narrow, height) => (!narrow && height <= 550 ? 0 : clamp(0.11 * height, 70, 108) + (narrow ? 18 : 26));
// The player stands in front of this eye, and hides nothing that counts (#271): it rises until every spot of `seen` is over his head,
// `room` points higher at least. `tall`: the top of his head, in metres. `seen`: { x, z } on the ground. Only what is right behind him asks
// for it: what is on his sides shows. Never the marker of the one who aims: the eye must not move while the target does.
// The ring and the jack stay where they are on screen. At most `most`: only a small phone with the field of the chat goes there.
export const above = { most: 5.4, step: 0.1, room: 10, beside: 0.5 };
export function overHead(spot, narrow, height, foot, press, tall, seen) {
  const far = Math.hypot(spot.x, spot.z) || 1,
    along = (p) => (p.x * spot.x + p.z * spot.z) / far,
    aside = (p) => Math.abs(p.x * spot.z - p.z * spot.x) / far;
  for (let i = 0; ; i++) {
    const y = Math.min(above.most, eye.y + i * above.step),
      { x, z, pitch, fov } = playView(spot, narrow, height, foot, press, y),
      back = Math.hypot(x, z),
      focal = height / 2 / Math.tan((fov * Math.PI) / 360),
      down = (high, ahead) => focal * Math.tan(Math.atan2(y - high, back + ahead) - pitch),
      head = down(tall, 0);
    if (y === above.most || seen.every((p) => {
      const ahead = along(p);
      return ahead < 1 || (aside(p) * back) / (back + ahead) > above.beside || down(0, ahead) + above.room <= head;
    })) return y;
  }
}
// The jack is thrown from further back: no boule to read yet, so the whole throw fits, from the ring
// to the 10 m line. `spot` is the middle of the legal zone.
export const jackView = (spot, narrow) => ({
  x: spot.x * 0.45,
  ...(narrow ? fromRing(spot, 4.6, 0.24, -0.42, eye.fov) : fromRing(spot, 4.6, 0.42, -0.42)),
  fov: narrow ? eye.fov : usualFov,
});
// The same view once the jack is let go: the camera has gone round the ring by `turn` radians, to be right behind the player.
// From above, a throw to the side would look twice as slanted as it is: the jack would seem to leave his arm sideways.
export const behindThrow = (view, turn) => ({
  ...view,
  x: view.x * Math.cos(turn) + view.z * Math.sin(turn),
  z: view.z * Math.cos(turn) - view.x * Math.sin(turn),
  yaw: (view.yaw ?? 0) + turn,
});
// How far it has gone, from 0 to 1, `t` ms after the finger let go, when the jack leaves his hand after `wait` ms. A missed
// jack is thrown again from the same view: the camera is back `before` ms before the `end`.
export function goesBehind(t, wait, end, missed, before = 600) {
  const part = (u) => clamp(u, 0, 1) ** 2 * (3 - 2 * clamp(u, 0, 1));
  return part(t / wait) * (missed ? 1 - part((t - end + before) / before) : 1);
}
// Someone else throws the jack: the same view, which comes down and moves forward along with it. `ball`: where the
// jack is now, so that nothing tells where it will stop.
export function jackFollow(spot, ball, narrow) {
  const from = jackView(spot, narrow),
    go = clamp(ball.z / 10, 0, 1),
    u = go * go * (3 - 2 * go),
    to = { x: ball.x * 0.7, y: narrow ? 2.1 : 1.8, z: ball.z - (narrow ? 3.3 : 3), yaw: 0, pitch: narrow ? 0.4 : 0.34, fov: narrow ? eye.fov : 50 };
  return Object.fromEntries(Object.keys(to).map((k) => [k, from[k] + (to[k] - from[k]) * u]));
}
// The team that opens the game chooses the place of the ring: the end of the terrain, from behind and
// above, over the commands. The camera stays still over the ground while the ring moves.
export const traceView = (b, narrow) => ({
  x: (b.left + b.right) / 2,
  y: narrow ? 6 : 5,
  z: b.near - (narrow ? 4.4 : 4.6),
  yaw: 0,
  pitch: narrow ? 0.72 : 0.63,
  fov: narrow ? eye.fov : usualFov,
});
// The spot of the ground under the point `px`, `py` of a screen of `W` by `H`, for a `view` that looks straight along
// the court. Worked out from the view itself: the camera on screen may be one picture late.
export function groundAt({ x, y, z, pitch, fov = usualFov }, px, py, W, H) {
  const focal = H / 2 / Math.tan((fov * Math.PI) / 360),
    // Never up to the horizon, which is at no distance.
    down = Math.max(0.05, pitch + Math.atan((py - H / 2) / focal)),
    ahead = y / Math.tan(down),
    depth = ahead * Math.cos(pitch) + y * Math.sin(pitch);
  return { x: x + ((px - W / 2) * depth) / focal, z: z + ahead };
}
// The other way round.
export function screenAt({ x, y, z, pitch, fov = usualFov }, spot, W, H) {
  const focal = H / 2 / Math.tan((fov * Math.PI) / 360),
    ahead = spot.z - z,
    depth = ahead * Math.cos(pitch) + y * Math.sin(pitch);
  return {
    x: W / 2 + (focal * (spot.x - x)) / depth,
    y: H / 2 + focal * Math.tan(Math.atan2(y, ahead) - pitch),
  };
}
// Direction on the ground, from the middle of the ring, that looks on screen like the opposite of a
// pull of `dx`, `dy` points (y grows downwards). `view` looks straight along the court. The jack then
// leaves in line with the gesture, in spite of the perspective.
export function opposite({ x, y, z, pitch }, dx, dy) {
  const cos = Math.cos(pitch),
    deep = Math.sin(pitch) * y - cos * z,
    ahead = (dy * deep * deep) / y;
  return { x: -dx * deep - (x * cos * ahead) / deep, z: ahead };
}
// Makes a three.js camera draw nothing on its side of the wall `z` = `at` (three.js world, where the
// court runs towards -z). Its near plane is tilted onto that wall (Lengyel's oblique near plane):
// moving the usual near plane further would cut the people of the stands into pieces.
// Call `updateProjectionMatrix` to undo it.
export function startAt(cam, at) {
  const p = cam.projectionMatrix.elements,
    v = cam.matrixWorldInverse.elements,
    // The wall seen by the camera: its normal, along -z, then its distance.
    [a, b, c] = [-v[8], -v[9], -v[10]],
    d = at - cam.position.z,
    // The corner of the view furthest from the wall.
    corner = [(Math.sign(a) + p[8]) / p[0], (Math.sign(b) + p[9]) / p[5], -1, (1 + p[10]) / p[14]],
    k = 2 / (a * corner[0] + b * corner[1] + c * corner[2] + d * corner[3]);
  p[2] = a * k;
  p[6] = b * k;
  p[10] = c * k + 1;
  p[14] = d * k;
}
// Draws the scene for a camera behind the end of the court, where the tent, the flags and the lights would hide the game.
// The view starts at that end, `at` (three.js world), but keeps the floor. Nothing is cut on the sides.
// Every camera that may stand there goes through here, the magnifier too. The projection stays tilted: see `startAt`.
export function drawFrom(engine, scene, cam, at) {
  if (cam.position.z > at + 0.3) {
    cam.layers.set(1);
    engine.render(scene, cam);
    engine.clearDepth();
    cam.layers.set(0);
    startAt(cam, at);
  }
  engine.render(scene, cam);
}
// At the feet of the thrower, before the first precision shot: the ring in front, the terrain beyond.
export const ringView = (narrow) => ({
  x: 0,
  y: narrow ? 1.8 : 1.2,
  z: narrow ? -1.7 : -1.2,
  yaw: 0,
  pitch: narrow ? 0.82 : 0.8,
});
// Precision shooting: closer, to tell the target from the obstacles around it.
export function tirView(spot, narrow) {
  return {
    x: spot.x * 0.8,
    y: narrow ? 3.5 : 2.7,
    z: spot.z - (narrow ? 5 : 4.5),
    yaw: 0,
    pitch: narrow ? 0.56 : 0.5,
  };
}
// Straight above the jack, for the magnifier button.
export function topView(pivot, close, narrow) {
  const y = close ? (narrow ? 3.9 : 2.7) : narrow ? 8.2 : 7,
    pitch = 1.18;
  return { x: pivot.x, y, z: pivot.z - y / Math.tan(pitch), yaw: 0, pitch };
}
// The magnifier in a corner of the screen. To point, the jack and the boules around it, almost from above:
// the boule lands well before them, so a zoom on the marker would only show bare ground.
// Returns the view, `far`, its distance to what it looks at, and `span`, the width of ground it shows, in metres.
export const lensFov = 20;
export function lensView(spot, boules) {
  // As close as the boules allow. The one that holds the point is always in, however far it is.
  const away = (p) => Math.hypot(p.x - spot.x, p.z - spot.z),
    least = Math.min(...boules.map(away)),
    shown = [spot, ...boules.filter((p) => away(p) < Math.max(0.9, least + 0.01))],
    [x, z] = ["x", "z"].map((k) => {
      const all = shown.map((p) => p[k]),
        [low, high] = [Math.min(...all), Math.max(...all)];
      return { middle: (low + high) / 2, size: high - low };
    }),
    span = Math.max(0.7, 1.08 * Math.max(x.size, z.size) + 0.25),
    far = span / 2 / Math.tan((lensFov * Math.PI) / 360),
    pitch = 1.12;
  return {
    x: x.middle,
    y: far * Math.sin(pitch),
    z: z.middle - far * Math.cos(pitch),
    yaw: 0,
    pitch,
    fov: lensFov,
    far,
    span,
  };
}
// To shoot, the magnifier is a zoom of the player's own view `from`, on the marker `at`: the boule is seen
// as it will be hit, with what stands before and behind it.
export const zoomTall = 0.5; // m, height of the picture at the marker
export const zoomReach = 0.4; // m, a boule closer than this to the marker is in that picture
export function zoomView(from, at) {
  const { yaw, pitch } = aimAt(from, { x: at.x, y: 0.06, z: at.z }),
    far = Math.hypot(at.x - from.x, from.y - 0.06, at.z - from.z);
  return { x: from.x, y: from.y, z: from.z, yaw, pitch, fov: (Math.atan(zoomTall / 2 / far) * 360) / Math.PI, far };
}
// Where a spot is on screen, in the magnifier `lens`: { x, y, w, h, view }, in points. On the ground, or the middle of
// a boule when `spot` has its height `y`. `scale`: points per metre there.
export function inLens({ x, y, w, h, view }, spot) {
  const focal = h / 2 / Math.tan((view.fov * Math.PI) / 360),
    [dx, dz] = [spot.x - view.x, spot.z - view.z],
    side = dx * Math.cos(view.yaw) - dz * Math.sin(view.yaw),
    ahead = dx * Math.sin(view.yaw) + dz * Math.cos(view.yaw),
    down = view.y - (spot.y ?? 0),
    depth = ahead * Math.cos(view.pitch) + down * Math.sin(view.pitch);
  return {
    x: x + w / 2 + (focal * side) / depth,
    y: y + h / 2 + (focal * (down * Math.cos(view.pitch) - ahead * Math.sin(view.pitch))) / depth,
    scale: focal / depth,
  };
}
// While someone else plays: a plan of the game, from straight above, the ring at the bottom as when
// one plays. `box`: the ground to show, { left, right, near, far } in metres. `area`: the part of the
// screen left free by the banners, in points. `W`, `H`: the screen.
export const planBase = 2.3; // m, what stands higher is not drawn: lights, parasols, the top of the trunks
export function planView(box, area, W, H) {
  const scale = Math.min(
      (area.right - area.left) / (box.right - box.left),
      (area.bottom - area.top) / (box.far - box.near),
    ),
    y = H / scale / 2 / Math.tan((usualFov * Math.PI) / 360);
  return {
    x: (box.left + box.right) / 2 - ((area.left + area.right) / 2 - W / 2) / scale,
    y,
    z: (box.near + box.far) / 2 + ((area.top + area.bottom) / 2 - H / 2) / scale,
    yaw: 0,
    pitch: Math.PI / 2,
    // Never closer than this: the people around the court are not cut in the magnified plan either.
    near: Math.max(0.05, y - planBase),
  };
}
// What the plan shows. Around the jack `spot`, the boules that matter. `thrown`: the boule on its way,
// always in the picture: the plan starts from the ring and tightens as it comes. `jack`: it is the
// jack itself that is thrown, `spot` is then null until it stops. `zoom`: the magnifier button. `helps`: a teammate
// gets ready, the ground where a pointed boule lands is in the picture too, to show a spot there. `landed`: the jack has
// just stopped, the lines of 6 and 10 m stay in the picture with it.
export const planReach = { least: 1.15, most: 2.5, zoom: 0.6, landing: 0.7, lines: [5.8, 10.5] };
export function planBox(spot, boules, thrown, b, zoom, helps = false, landed = false) {
  if (!spot) return { left: b.left, right: b.right, near: -0.6, far: Math.min(11, b.far + 0.2) };
  if (zoom && !thrown) {
    const r = planReach.zoom;
    return { left: spot.x - r, right: spot.x + r, near: spot.z - r, far: spot.z + r };
  }
  const far = boules
      .map((p) => Math.hypot(p.x - spot.x, p.z - spot.z) + 0.25)
      .filter((d) => d < planReach.most)
      .reduce((a, d) => Math.max(a, d), planReach.least),
    box = { left: spot.x - far, right: spot.x + far, near: spot.z - far, far: spot.z + far };
  if (landed) {
    box.near = Math.min(box.near, planReach.lines[0]);
    box.far = Math.max(box.far, Math.min(planReach.lines[1], b.far + 0.2));
  }
  if (helps) box.near = Math.min(box.near, spot.z * planReach.landing);
  if (thrown) {
    // A boule that runs out of the terrain stops at the edge of the picture.
    const x = clamp(thrown.x, b.left, b.right),
      z = clamp(thrown.z, 0, b.far);
    box.left = Math.min(box.left, x - 0.4);
    box.right = Math.max(box.right, x + 0.4);
    box.near = Math.min(box.near, z - 0.6);
    box.far = Math.max(box.far, z + 0.4);
  }
  return box;
}
// What the measures show: the whole circle that touches the best boule, `r` metres around the jack, and every boule up to
// `planReach.most`, no wider than that. The page writes further ones on the edge.
export const measureRoom = { least: 0.45, around: 0.16 };
export function measureBox(spot, boules, r = 0) {
  const half = Math.max(measureRoom.least, Math.min(r, planReach.most) + 0.06),
    box = { left: spot.x - half, right: spot.x + half, near: spot.z - half, far: spot.z + half };
  for (const { x, z } of boules) {
    if (Math.hypot(x - spot.x, z - spot.z) > planReach.most) continue;
    box.left = Math.min(box.left, x - measureRoom.around);
    box.right = Math.max(box.right, x + measureRoom.around);
    box.near = Math.min(box.near, z - measureRoom.around);
    box.far = Math.max(box.far, z + measureRoom.around);
  }
  return box;
}
// Close view of the boules when a pointed one arrives. `push` goes from 0 to 1.
export function closeView(spot, push, narrow) {
  const back = 3.6 - 0.35 * push;
  return lifted(
    aimAt(
      { x: spot.x * 0.9, y: (narrow ? 1.8 : 1.6) - 0.15 * push, z: spot.z - back },
      { x: spot.x, z: spot.z + 0.12 },
    ),
    0.13,
  );
}
// Level with the boules, for a boule that comes to rest near the jack. The camera waits on the side from which
// nothing hides them, and away from the path of the boule. `last` is where the boule stops, `path` where it passes,
// `others` the boules already there. `wide`: width of the picture for a height of 1.
export const groundReach = 0.9; // farthest stop from the jack for this view, in metres: beyond, see `strays`
export function groundView(spot, last, path, others, wide) {
  const fov = 40,
    apart = Math.hypot(last.x - spot.x, last.z - spot.z),
    middle = { x: (last.x + spot.x) / 2, y: 0.09, z: (last.z + spot.z) / 2 },
    // Both ends in the picture, with some ground around them.
    back = Math.max(1.15, (apart / 2 + 0.12) / (Math.tan((fov * Math.PI) / 360) * Math.min(1, wide)) + 0.2),
    toLine = (p, from, to) => {
      const dx = to.x - from.x,
        dz = to.z - from.z,
        t = clamp(((p.x - from.x) * dx + (p.z - from.z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
      return Math.hypot(p.x - from.x - t * dx, p.z - from.z - t * dz);
    };
  let best = null;
  for (const turn of [0.25, -0.25, 0.5, -0.5, 0.75, -0.75, 1, -1]) {
    const from = { x: middle.x + back * Math.sin(turn), z: middle.z - back * Math.cos(turn) },
      room = Math.min(0.4, ...path.map((p) => Math.hypot(p.x - from.x, p.z - from.z))),
      clear = Math.min(0.12, toLine(last, from, spot), toLine(spot, from, last), ...others.flatMap((p) => [toLine(p, from, spot), toLine(p, from, last)])),
      score = room / 0.4 + clear / 0.12 - 0.1 * Math.abs(turn);
    if (!best || score > best.score + 1e-9) best = { score, from };
  }
  const view = aimAt({ ...best.from, y: 0.24 }, middle);
  // On a phone held upright, less empty ground at the bottom.
  return { ...view, pitch: view.pitch - (wide < 1 ? 0.06 : 0), fov };
}
// Whether the views of the jack or of the target would lose the thrown boule: it ends far from `goal`, or
// leaves the terrain. `end`: where it stops, or goes out.
export const strays = (end, goal) => Math.hypot(end.x - goal.x, end.z - goal.z) > 0.9;
// Then the camera is on the boule. It waits for it behind the place `from` where it comes in, sees it land, and
// moves along once it runs away: `far`, the furthest it has been. `ball`: where it is now.
export function chaseView(from, ball, far, narrow) {
  const x = from.x + clamp(ball.x - from.x, -0.4, 0.4) * 0.6,
    y = narrow ? 1.6 : 1.45,
    z = Math.max(from.z - 3, far - 3.7),
    ahead = clamp(ball.z - z, 2.2, 3.7);
  return {
    x,
    y,
    z,
    // Turns just enough to keep it in the picture.
    yaw: Math.atan2(ball.x - x, ahead) * 0.7,
    // Looks up for a high one.
    pitch: Math.min(0.24, 0.42 - Math.atan(((ball.y ?? 0) - y) / ahead)),
    fov: eye.fov,
  };
}
// Whether `spot` is well inside the picture of `view`, clear of the banners. `wide`: width of the picture for a height of 1.
export function holds({ x, y, z, yaw, pitch, fov = usualFov }, spot, wide) {
  const [dx, dz] = [spot.x - x, spot.z - z],
    side = dx * Math.cos(yaw) - dz * Math.sin(yaw),
    ahead = dx * Math.sin(yaw) + dz * Math.cos(yaw),
    depth = ahead * Math.cos(pitch) + y * Math.sin(pitch),
    room = depth * Math.tan((fov * Math.PI) / 360);
  return depth > 0.3 && Math.abs(side) < 0.85 * room * wide && Math.abs(ahead * Math.sin(pitch) - y * Math.cos(pitch)) < 0.7 * room;
}
// After a shot has hit, what matters is around the jack `spot`, not the boule that runs away: the jack, the boule
// that holds the point and the best one of the other team when it is close. From behind and above, as near as they allow.
// `boules`: all those in play. `wide`: see `holds`.
export const gameReach = { rival: 1.5, far: 9 }; // m: the other team's best boule counts up to here, longest step back
export function gameView(spot, boules, wide) {
  const away = (p) => Math.hypot(p.x - spot.x, p.z - spot.z),
    [first, ...others] = [...boules].sort((a, b) => away(a) - away(b)),
    rival = first && others.find((p) => p.player % 2 !== first.player % 2),
    shown = [spot, ...(first ? [first] : []), ...(rival && away(rival) < gameReach.rival ? [rival] : [])],
    [x, z] = ["x", "z"].map((k) => {
      const all = shown.map((p) => p[k]),
        [low, high] = [Math.min(...all), Math.max(...all)];
      return { middle: (low + high) / 2, half: (high - low) / 2 };
    }),
    pitch = 0.5,
    half = Math.tan((eye.fov * Math.PI) / 360),
    // Wide enough for the nearest of them, tall enough for the two ends.
    back = clamp(Math.max((x.half + 0.3) / (0.85 * half * wide) + z.half * Math.cos(pitch), (z.half + 0.3) * 1.75), 3.2, gameReach.far);
  return {
    x: x.middle,
    y: back * Math.sin(pitch),
    z: z.middle - back * Math.cos(pitch),
    yaw: 0,
    // The game a little under the middle: the scenery stays above it.
    pitch: pitch - 0.1,
    fov: eye.fov,
  };
}
// Low view from the side, for a boule that comes to hit another one. `away` goes from 0 to 1 as a
// boule leaves the impact: the camera looks up to follow it, and keeps the impact in the picture.
export function shotView(spot, b, narrow, away = 0) {
  // From the side that leaves the most room.
  const side = spot.x > (b.left + b.right) / 2 ? -1 : 1;
  const view = aimAt(
    { x: spot.x + side * (narrow ? 1.35 : 1.6), y: narrow ? 1.35 : 0.95, z: spot.z - (narrow ? 2.6 : 2.1) },
    { x: spot.x, y: 0.05, z: spot.z + 0.15 },
  );
  return lifted(view, 0.05 + 0.2 * away);
}
// The slow motion of a shot seen again, level with the boules, from the side: `spot` is where it happens, `way` the direction of
// the throw, `others` the boules that could hide it. `wide`: see `holds`. The camera stays over the terrain `b`.
export function slowView(spot, way, others, b, wide) {
  const fov = wide < 1 ? 50 : 36,
    back = clamp(0.32 / (Math.tan((fov * Math.PI) / 360) * Math.min(1, wide)), 1.2, 1.8);
  let best = null;
  for (const turn of [1.15, -1.15, 0.85, -0.85, 1.45, -1.45]) {
    const angle = way + Math.PI + turn,
      from = { x: spot.x + back * Math.sin(angle), z: spot.z + back * Math.cos(angle) },
      out = Math.max(0, b.left + 0.15 - from.x, from.x - b.right + 0.15),
      hides = others.filter((p) => {
        const t = ((p.x - from.x) * (spot.x - from.x) + (p.z - from.z) * (spot.z - from.z)) / back ** 2;
        return t > 0 && t < 0.93 && Math.hypot(p.x - from.x - t * (spot.x - from.x), p.z - from.z - t * (spot.z - from.z)) < 0.12;
      }).length,
      score = -2 * out - hides;
    if (!best || score > best.score + 1e-9) best = { score, from };
  }
  return { ...aimAt({ ...best.from, y: 0.34 }, { ...spot, y: 0.1 }), fov };
}
// The same from above: what the shot left, around the blow and the jack when it is not far.
export function reviewBox(spot, shown) {
  const list = [spot, ...shown.filter((p) => Math.hypot(p.x - spot.x, p.z - spot.z) < 2.2)],
    [x, z] = ["x", "z"].map((k) => list.map((p) => p[k]));
  return { left: Math.min(...x) - 0.4, right: Math.max(...x) + 0.4, near: Math.min(...z) - 0.5, far: Math.max(...z) + 0.4 };
}
// End of a mène: every boule that counts, seen from above.
export function resultView(spot, narrow) {
  return aimAt(
    { x: spot.x, y: narrow ? 3.1 : 2.3, z: spot.z - (narrow ? 1.7 : 1.5) },
    // The banner hides the bottom of the screen.
    { x: spot.x, z: spot.z - (narrow ? 0.45 : 0.3) },
  );
}
// Over the words of the floor, from the side of the thrower: `plate` ({ near, far, half }, in metres in front of the ring) as
// large as it can be in `area`, what the page leaves free of the screen, in points. `x`: the middle of the court.
export function floorView({ near, far, half }, x, area, W, H) {
  const fov = W / H < 0.83 || H <= 550 ? eye.fov : usualFov,
    tilt = 0.95,
    focal = H / 2 / Math.tan((fov * Math.PI) / 360),
    middle = (near + far) / 2,
    pitch = tilt - Math.atan(((area.top + area.bottom) / 2 - H / 2) / focal);
  let view;
  for (let away = 3; away < 11; away += 0.1) {
    view = { x, y: away * Math.sin(tilt), z: middle - away * Math.cos(tilt), yaw: 0, pitch, fov };
    const [a, b] = [near, far].map((z) => screenAt(view, { x: x + half, z }, W, H));
    if (Math.max(a.x, b.x) <= area.right && a.y <= area.bottom && b.y >= area.top) break;
  }
  return view;
}
// Whether words laid on the ground, written for the thrower, can be read from a view turned by `yaw`: neither upside
// down nor lying on their side.
export const readable = (yaw) => Math.cos(yaw) > 0.5;
// Whether a view turned down by `pitch` looks at the ground from above. What hangs over the court is then out of the picture,
// or between the camera and the ground: it must not be drawn.
export const fromAbove = (pitch) => pitch > 0.6;
// Wide views of the whole place, as on television between two gestures. For each map, where the camera
// stands and what it looks at, in metres on the court: x to the right, z from the first circle to the far
// line. Chosen by eye, clear of trees and lights, for both ends of the maps that go round (`turns`).
// `across`: from the side, level with the jack.
const quayside = [
    { from: [-3.2, 6, -4], to: [1, 0.5, 9] },
    { from: [0, 7.5, -6], to: [0, 1.2, 10] },
    { from: [-7.5, 5, 7], to: [2, 0.4, 8], across: true },
    { from: [-2.4, 3.2, -3], to: [0.6, 1.8, 11] },
  ],
  stands = {
    port: quayside,
    nuit: quayside,
    candou: [
      { from: [0, 7.5, -6], to: [0, 1.2, 10] },
      { from: [-2.4, 3.2, -3], to: [0.6, 1.8, 11] },
    ],
    vague: [
      { from: [0, 7.5, -6], to: [0, 1.2, 10] },
      { from: [-3.2, 6, -4], to: [1, 0.5, 9] },
      { from: [-2.4, 3.2, -3], to: [0.6, 1.8, 11] },
      { from: [2.8, 5.5, 18], to: [-0.6, 0.3, 8] },
    ],
    finale: [
      { from: [0, 7.5, -6], to: [0, 1.2, 10] },
      { from: [2.8, 5.5, 18], to: [-0.6, 0.3, 8] },
      { from: [-3.2, 6, -4], to: [1, 0.5, 9] },
      { from: [-2.4, 3.2, -3], to: [0.6, 1.8, 11] },
    ],
    masters: [
      { from: [-6.4, 5.4, 7], to: [1.5, 0.6, 8], across: true },
      { from: [-5, 4.6, -2.5], to: [1.6, 1.2, 10] },
      { from: [4.6, 2.2, -2], to: [-1.2, 2.4, 11] },
      // The first mène gets this one: the whole hall, for the entrance.
      { from: [0, 6.4, -4.5], to: [0, 1.6, 11] },
    ],
  };
const part = (n) => n - Math.floor(n);
// While someone else gets ready, the views follow one another, as on television: two of the place, then the plan, which tells
// the gaps, and so on. Returns the number `n` of the one to show after `age` ms, and whether it is the plan.
export function watchTurn(age) {
  const { scene, plan } = timing,
    loop = 2 * scene + plan,
    round = Math.floor(age / loop),
    rest = age - round * loop,
    place = rest < scene ? 0 : rest < 2 * scene ? 1 : 2;
  return { n: 3 * round + place, plan: place === 2 };
}
// The views to choose from at each moment of that turn: while they get ready (`ready`), during the gesture (`throws`) and when the
// boule reaches the game (`ends`), to point or to shoot. `alone`: nobody can be shown in the ring (lib/lanceur.js), and no view may
// be about them. A name written twice comes back more often. The plan never ends a shot.
export const watched = {
  ready: ["player", "back", "corner", "low", "wide", "side"],
  throws: { point: ["player", "back", "corner", "low", "wide", "face"], shot: ["face", "face", "back", "corner", "wide", "low", "player"] },
  ends: { point: ["close", "close", "side", "side", "corner", "corner", "face", "face", "plan"], shot: ["shot", "face", "corner", "side"] },
  alone: { ready: ["wide", "low", "circle", "side"], throws: ["wide", "low", "circle"] },
};
// These two show the thrower at the end of the terrain and the game in front: once the boule has left, they stay to the end.
export const lasts = (name) => name === "face" || name === "corner";
// The next view among `pool`. `aired`: the names of the last ones, the latest first. None comes back while half of the others
// have not been seen since: never the same twice in a row. `u`, from 0 to 1, chooses among what is left.
export function nextView(pool, aired, u) {
  const names = [...new Set(pool)],
    since = (name) => (aired.includes(name) ? aired.indexOf(name) : Infinity),
    last = names.filter((name) => since(name) < Infinity).sort((a, b) => since(a) - since(b)).slice(0, Math.floor(names.length / 2)),
    left = pool.filter((name) => !last.includes(name) && name !== aired[0]);
  return left[Math.min(left.length - 1, Math.floor(u * left.length))] ?? pool[0];
}
// A number from 0 to 1 for the choice number `n` of the game `id`: the views of two games do not follow the same order.
export function drawOf(id, n) {
  let h = 2166136261;
  for (const c of `${id}:${n}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
// Near the ground, behind the jack: the boules in front, the thrower at the other end.
export function lowView(spot, b, narrow, push = 0) {
  const side = spot.x > (b.left + b.right) / 2 ? -1 : 1;
  return {
    ...aimAt(
      { x: spot.x + side * (1.1 - 0.3 * push), y: 0.75, z: Math.min(spot.z + (narrow ? 2.7 : 2.3), b.far + 0.2) },
      { x: spot.x, y: narrow ? 0.5 : 0.35, z: spot.z - 1.5 },
    ),
    fov: narrow ? 62 : 46,
  };
}
// From the edge of the terrain, level with the jack. `thrown`: a boule on its way, kept in the picture.
export function sideView(spot, b, narrow, push = 0, thrown = null) {
  const side = spot.x > (b.left + b.right) / 2 ? -1 : 1,
    x = thrown ? clamp((thrown.x - spot.x) / 2, -0.7, 0.7) : 0,
    z = thrown ? clamp((thrown.z - spot.z) / 2, -0.8, 0.8) : 0;
  return {
    ...aimAt(
      { x: side > 0 ? b.right - 0.1 : b.left + 0.1, y: narrow ? 1.15 : 1, z: spot.z - 2.3 + 0.5 * push + z },
      { x: spot.x + x, y: narrow ? 0.7 : 0.45, z: spot.z + z },
    ),
    fov: narrow ? 66 : 48,
  };
}
// ---- Around the player in the ring (lib/lanceur.js), while someone else plays
// Turns and opens the camera so that what stands between two angles above the horizon, `feet` and `head`, goes from `down`
// to `up` on screen, both from -1 at the bottom to 1 at the top. `zoom` is 1 / tan(half of the vertical angle of the view).
function between(feet, head, down, up) {
  let [a, b] = [-head, -feet];
  for (let i = 0; i < 24; i++) {
    const p = (a + b) / 2;
    if (Math.tan(head + p) * down - Math.tan(feet + p) * up > 0) a = p;
    else b = p;
  }
  const pitch = (a + b) / 2;
  return { pitch, zoom: up / Math.tan(head + pitch) };
}
const fovOf = (zoom) => (Math.atan(1 / zoom) * 360) / Math.PI;
// A camera that stands at `from` shows him as large as what the banners leave free of the screen: `area`, in points of a
// screen of `W` by `H`. He is in the middle of the ring, between the heights `low` and `high`, `half` wide on each side.
// `aside`, from -1 to 1: how far from the middle he stands, to leave room where he throws.
function framed(from, { low, high, half }, { left, right, top, bottom }, W, H, aside) {
  const far = Math.hypot(from.x, from.z),
    [up, down] = [top, bottom].map((v) => 1 - (2 * v) / H),
    [middle, room] = [(left + right - W) / H, (right - left) / H],
    to = (y) => Math.atan2(y - from.y, far);
  let { pitch, zoom } = between(to(low), to(high), down, up);
  const widest = (0.97 * room * far) / half;
  if (zoom > widest) {
    zoom = widest;
    pitch = Math.atan((up + down) / 2 / zoom) - to((low + high) / 2);
  }
  const x = middle + aside * Math.max(0, room - (half * zoom) / far);
  return { ...from, yaw: Math.atan2(-from.x, -from.z) - Math.atan(x / zoom), pitch, fov: fovOf(zoom) };
}
// Where the cameras stand for each gesture. `turn`: the angle with his throw, in degrees, towards his right, the side of the
// arm that throws. From the front they stand a little to his left: his hand would hide his face. `away` and `y`: how far and
// how high, in metres. The rest is what must stay in the picture. `knees`: no lower than this on a screen held sideways, he
// would be small. `still`: only while he gets ready, he would come out of it.
const around = {
  pointe: [
    { turn: 64, away: 2.75, y: 0.62, low: -0.04, high: 1.24, half: 0.5 },
    { turn: -34, away: 2.6, y: 0.62, low: -0.04, high: 1.26, half: 0.42 },
    { turn: -13, away: 4.6, y: 0.22, low: -0.05, high: 1.3, half: 0.44 },
  ],
  tire: [
    { turn: 46, away: 3.55, y: 0.95, low: -0.04, high: 1.88, half: 0.46 },
    { turn: 72, away: 3.1, y: 1.05, low: -0.04, high: 1.88, half: 0.5, knees: 0.42 },
    { turn: -14, away: 3, y: 0.4, low: -0.04, high: 1.9, half: 0.42, knees: 0.42 },
    { turn: 9, away: 2.5, y: 1.36, low: 1.02, high: 1.88, half: 0.33, still: true },
  ],
  // The moments of lib/gesture.mjs. For the last one, there is room for his raised fists, then the camera goes closer.
  entrance: [{ turn: -14, away: 3, y: 0.4, low: -0.04, high: 1.94, half: 0.42, knees: 0.42 }],
  carreau: [{ turn: -24, away: 2.9, y: 1.2, low: 0.84, high: 1.95, half: 0.44 }],
  victory: [
    { turn: -24, away: 3.4, y: 1.25, low: 0.72, high: 2.4, half: 0.62 },
    { turn: -20, away: 2, y: 1.5, low: 1.16, high: 1.92, half: 0.31 },
  ],
};
// The number of the camera for the throw `id`. A computer gets one for the whole throw. A person gets ready in front of
// one, and throws in front of another: nobody knows when, and the cut hides that the gesture jumps to its end. `ready`:
// before the throw.
export function portrait(gesture, id, person = false, ready = false) {
  const all = around[gesture],
    moving = all.filter((v) => !v.still).length,
    n = Math.floor(part(id * 0.618034) * moving);
  if (!person || !ready) return n;
  return all.length > moving && id % 2 ? moving : (n + 1) % moving;
}
// The camera number `n` around him, for a gesture or a moment. `yaw`: where he throws. `b`: the terrain. The camera never goes further than `margin`
// beyond the boards: it comes round to his front instead, or to his other side when a board is too close. `tall`: his size
// next to the usual man, whom these numbers are for. From head to foot, a small one looks small. Closer up, the camera comes
// to the height of each.
const margin = 0.4;
export function playerView(gesture, n, yaw, b, area, W, H, push = 0, tall = 1, aerial = false) {
  const { turn: base, away, knees, y: usual, low, high, half } = around[gesture][n],
    turn = aerial ? -base : base,
    size = low < 0 ? Math.max(1, tall) : tall,
    body = { low: low * size, high: high * size, half: half * size },
    y = low < 0 ? usual : usual * tall,
    far = away * (1 - 0.05 * push),
    // Share of the angle that fits on each side.
    fits = (side) => {
      for (let k = 1; k > 0; k -= 0.04) {
        const x = away * Math.sin(yaw + (side * k * turn * Math.PI) / 180);
        if (x < b.right + margin && x > b.left - margin) return k;
      }
      return 0;
    },
    [first, other] = [fits(1), fits(-1)],
    angle = ((first > 0.6 || first >= other ? first : -other) * turn * Math.PI) / 180,
    from = { x: far * Math.sin(yaw + angle), y, z: far * Math.cos(yaw + angle) };
  if (knees && H <= 550) {
    body.low = knees;
    area = { ...area, bottom: H };
  }
  return framed(from, body, area, W, H, -Math.sign(angle) * Math.min(0.45, 0.6 * Math.abs(Math.sin(angle))));
}
// One's own throw, once the last gauge is stopped. The camera stands behind him, over the shoulder of the arm that throws,
// and looks the way the player was aiming: he is on the left of the picture, the game on the right, and nothing stands
// before the boule. `back`, `side` and `y`: where the camera is from the middle of the ring, in metres. The rest is what must stay
// in the picture, as above.
const shoulder = {
  pointe: { back: 2.7, side: 1, y: 1.6, low: -0.04, high: 1.72, half: 0.5 },
  tire: { back: 3, side: 1, y: 1.65, low: -0.04, high: 1.95, half: 0.5 },
};
// `goal`: the jack, or the boule to hit. `way`: some places where the boule passes in the air, which stay in the picture too.
// `tall`: his size next to the usual man.
export function ownView(gesture, goal, way, { left, right, top, bottom }, W, H, tall = 1, aerial = false) {
  const { back, side: offset, y, low, half } = shoulder[gesture],
    side = aerial ? -offset : offset,
    high = shoulder[gesture].high * Math.max(1, tall),
    far = Math.hypot(goal.x, goal.z),
    [ux, uz] = [goal.x / far, goal.z / far],
    [up, down] = [top, bottom].map((v) => 1 - (2 * v) / H),
    [middle, room] = [(left + right - W) / H, (right - left) / H],
    // A place as the camera has it: how far on its right and ahead, then as angles, on the right and above the horizon.
    at = (p) => [p.x * uz - p.z * ux - side, p.x * ux + p.z * uz + back],
    across = (p) => Math.atan2(...at(p)),
    above = (p) => Math.atan2(p.y - y, Math.hypot(...at(p))),
    away = Math.hypot(side, back),
    from = Math.min(Math.atan2(-side, back) - Math.atan(half / away), ...(aerial ? [goal, ...way].map(p => across(p) - 0.045) : [])),
    to = Math.max(aerial ? Math.atan2(-side, back) + Math.atan(half / away) : -Infinity, ...[goal, ...way].map(p => across(p) + 0.045)),
    feet = Math.atan2(low - y, away),
    head = Math.max(Math.atan2(high - y, away), ...way.map((p) => above(p) + 0.03));
  let { pitch, zoom } = between(feet, head, down, up);
  const widest = room / Math.tan((to - from) / 2);
  if (zoom > widest) {
    zoom = widest;
    pitch = Math.atan((up + down) / 2 / zoom) - (feet + head) / 2;
  }
  return {
    x: side * uz - back * ux,
    y,
    z: -side * ux - back * uz,
    yaw: Math.atan2(ux, uz) + (from + to) / 2 - Math.atan(middle / zoom),
    pitch,
    fov: fovOf(zoom),
  };
}
// How long that camera stays after the boule left his hand, on the maps filmed as on television, in seconds on screen: until
// the next one, `cut` seconds after the same moment. When that is too long, the view from the ring comes back in between.
export const ownStay = (cut) => (cut <= timing.own.most ? cut : timing.own.usual);
// On the other maps, the camera leaves with the boule. It first lets him finish his gesture, then catches up with where it
// goes for any throw, `follow` from 0 to 1, before the boule comes down. `time`: seconds since it left his hand.
export function ownFollow(follow, time) {
  const { hold, join } = timing.own,
    k = clamp((time - hold) / (join - hold), 0, 1);
  return follow * k * k * (3 - 2 * k);
}
// From the other side of the game `spot`, the jack or the boule to hit, with him in the ring: from further away than `lowView`, and
// closer up. The boules are at the bottom of `area`, he stands above them.
// `low`: near the ground, the jack on one side of the picture and him on the other. `face`: he throws straight at the camera, the
// game right in front of it. `corner`: from higher up, above a corner of the terrain, both far apart.
// `y`: height of the camera. `back`: how far behind the game, at most. `apart`: angle between the game and him. `room`: ground kept before the game. `half`: the same on each
// side of it.
const beyond = {
  low: { y: 0.6, back: 4.4, apart: 0.24, room: 0.3, half: 0.55 },
  face: { y: 0.34, back: 2.9, apart: 0.035, room: 0.35, half: 0.42 },
  corner: { y: 1.95, back: 4.8, apart: 0.34, room: 0.6, half: 0.55 },
};
export function acrossView(spot, b, { left, right, top, bottom }, W, H, push = 0, name = "low") {
  const { y, back: most, apart: wanted, room: before, half } = beyond[name],
    far = Math.hypot(spot.x, spot.z),
    [ux, uz] = [spot.x / far, spot.z / far],
    back = clamp((b.far + 0.2 - spot.z) / uz, 1.2, most - 0.4 * push),
    [up, down] = [top, bottom].map((v) => 1 - (2 * v) / H),
    room = (right - left) / H,
    // Some ground before the jack, and the boules beside it.
    [feet, head] = [Math.atan2(-y, Math.max(Math.min(1.5, back), back - before)), Math.atan2(1.95 - y, back + far)],
    usual = Math.min(between(feet, head, down, up).zoom, (room * Math.max(2.6, back)) / half),
    // The camera steps aside until the jack and he are this far apart, as an angle.
    apart = Math.min(wanted, 0.8 * Math.atan(room / usual)),
    side = spot.x > (b.left + b.right) / 2 ? -1 : 1,
    aside = (side * Math.tan(apart) * back * (back + far)) / far,
    x = clamp(spot.x + ux * back + uz * aside, b.left + 0.1, b.right - 0.1),
    z = spot.z + uz * back - ux * aside,
    yaw = (p) => Math.atan2(p.x - x, p.z - z),
    // From one to the other the short way: both are close to π, where the angle changes sign.
    [him, goal] = [yaw({ x: 0, z: 0 }), yaw(spot)].map((a) => (a < 0 ? a + 2 * Math.PI : a)),
    // Along the edge, the boards push the camera aside: it opens to keep both.
    zoom = Math.min(usual, (0.82 * room) / Math.tan(Math.abs(him - goal) / 2)),
    pitch = Math.atan((up + down) / 2 / zoom) - (feet + head) / 2;
  return { x, y, z, yaw: (him + goal) / 2 - Math.atan((left + right - W) / H / zoom), pitch, fov: fovOf(zoom) };
}
// The view number `id`, for a mène or a throw. `spot` is the jack, or nothing before it is thrown. `push`, from 0 to 1: the camera moves slowly forward.
// `turned`: the scenery has turned round. On the quay, the camera then crosses over to stay above the same stand.
export function grandView(map, id, origin, spot, narrow, push = 0, turned = false) {
  const all = stands[map] ?? quayside,
    side = turned && all === quayside ? -1 : 1,
    { from, to, across } = all[Math.floor(part(id * 0.754878) * all.length)],
    go = 0.12 * clamp(push, 0, 1),
    along = across && spot ? clamp(spot.z + origin.z - 8, -3, 5) : 0,
    at = ([x, y, z]) => ({ x: side * x - origin.x, y, z: z + along - origin.z }),
    [a, b] = [at(from), at(to)];
  return {
    ...aimAt({ x: a.x + (b.x - a.x) * go, y: a.y - 0.5 * go * a.y, z: a.z + (b.z - a.z) * go }, b),
    fov: narrow ? 74 : 56,
  };
}

// A park seen from behind the circle, at the height of the eyes: the trees, and the end that the teams now
// face. Before the first throw of a game, on the maps that go round with them.
export const parkView = (b, narrow) => ({
  x: (b.left + b.right) / 2,
  y: 2.1,
  z: b.near - 2.1,
  yaw: 0,
  pitch: narrow ? 0.02 : -0.03,
  fov: narrow ? 58 : 50,
});

// Time in the throw, in seconds, after `age` seconds on screen. Only the pictures of a carreau
// slow down: `impact` is the moment of the hit, or null.
export function throwTime(age, impact) {
  if (impact == null) return age;
  const start = Math.max(0, impact - timing.before),
    span = impact + timing.after - start,
    shown = span / timing.slow;
  if (age <= start) return age;
  if (age <= start + shown) return start + (age - start) * timing.slow;
  return age - shown + span;
}
// The other way round: when a moment of the throw shows on screen, in seconds.
export function screenTime(time, impact) {
  if (impact == null) return time;
  const start = Math.max(0, impact - timing.before),
    span = impact + timing.after - start;
  if (time <= start) return time;
  if (time <= start + span) return start + (time - start) / timing.slow;
  return time - span + span / timing.slow;
}
// When the picture goes to the player at the end of a carreau, in ms after the throw began: once the slow motion has shown
// the boule in its place. Null when that would leave no time to see him. `end`: how long the throw stays on screen, `shown`:
// the same for the throw itself, slow motion left out.
export function praiseAt({ end, shown, duration, impact }) {
  const at = Math.max(end - timing.praise, (screenTime((impact ?? 0) + timing.after, impact) * shown) / duration + 300);
  return end - at < 0.7 * timing.praise ? null : at;
}
// Extra time on screen for a carreau, in ms.
export const slowExtra = Math.round(
  (timing.before + timing.after) * (1 / timing.slow - 1) * 1000,
);
