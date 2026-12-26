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
export function playView(spot, narrow, height = narrow ? 844 : 870, foot = 0, press = 0) {
  // The throw panel keeps its size when the screen grows: the ring stays right above it. It is
  // smaller on a phone held sideways.
  const panel = foot + (narrow ? 190 : height > 550 ? 192 : 108),
    bottom = clamp((2 * panel) / height - 1, narrow ? -0.6 : -0.54, foot ? -0.02 : -0.15),
    away = clamp(Math.hypot(spot.x, spot.z), 4, 13),
    yaw = Math.atan2(spot.x, spot.z),
    fov = eye.fov + (eye.tight - eye.fov) * press,
    { z, pitch } = fromRing({ z: away }, eye.y, narrow ? 0.16 : 0.3, bottom, fov);
  return { x: z * Math.sin(yaw), y: eye.y, z: z * Math.cos(yaw), yaw, pitch, fov };
}
// The jack is thrown from further back: no boule to read yet, so the whole throw fits, from the ring
// to the 10 m line. `spot` is the middle of the legal zone.
export const jackView = (spot, narrow) => ({
  x: spot.x * 0.45,
  ...(narrow ? fromRing(spot, 4.6, 0.24, -0.42, eye.fov) : fromRing(spot, 4.6, 0.42, -0.42)),
  fov: narrow ? eye.fov : usualFov,
});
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
export function zoomView(from, at) {
  const { yaw, pitch } = aimAt(from, { x: at.x, y: 0.06, z: at.z }),
    far = Math.hypot(at.x - from.x, from.y - 0.06, at.z - from.z);
  return { x: from.x, y: from.y, z: from.z, yaw, pitch, fov: (Math.atan(zoomTall / 2 / far) * 360) / Math.PI, far };
}
// Where a spot of the ground is on screen, in the magnifier `lens`: { x, y, w, h, view }, in points.
export function inLens({ x, y, w, h, view }, spot) {
  const focal = h / 2 / Math.tan((view.fov * Math.PI) / 360),
    [dx, dz] = [spot.x - view.x, spot.z - view.z],
    side = dx * Math.cos(view.yaw) - dz * Math.sin(view.yaw),
    ahead = dx * Math.sin(view.yaw) + dz * Math.cos(view.yaw),
    depth = ahead * Math.cos(view.pitch) + view.y * Math.sin(view.pitch);
  return {
    x: x + w / 2 + (focal * side) / depth,
    y: y + h / 2 + (focal * (view.y * Math.cos(view.pitch) - ahead * Math.sin(view.pitch))) / depth,
  };
}
// While someone else plays: a plan of the game, from straight above, the ring at the bottom as when
// one plays. `box`: the ground to show, { left, right, near, far } in metres. `area`: the part of the
// screen left free by the banners, in points. `W`, `H`: the screen.
export const planBase = 2.3; // m, what stands higher is not drawn: lights, parasols, trees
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
// jack itself that is thrown, `spot` is then null until it stops. `zoom`: the magnifier button.
export const planReach = { least: 1.15, most: 2.5, zoom: 0.6 };
export function planBox(spot, boules, thrown, b, zoom) {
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
// End of a mène: every boule that counts, seen from above.
export function resultView(spot, narrow) {
  return aimAt(
    { x: spot.x, y: narrow ? 3.1 : 2.3, z: spot.z - (narrow ? 1.7 : 1.5) },
    // The banner hides the bottom of the screen.
    { x: spot.x, z: spot.z - (narrow ? 0.45 : 0.3) },
  );
}
// Whether words laid on the ground, written for the thrower, can be read from a view turned by `yaw`: neither upside
// down nor lying on their side.
export const readable = (yaw) => Math.cos(yaw) > 0.5;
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
// While someone else gets ready for the throw `id`, the views follow one another, as on television. Returns the
// name of the one to show after `age` ms, and its number `n`. The plan, which tells the gaps, comes back in second
// place, then every third view. `jack`: the jack is about to be thrown, one wide view is enough.
const scenes = ["wide", "low", "circle", "side"];
export function watchShot(id, age, jack = false) {
  if (jack) return { name: "wide", n: 0 };
  const { scene, plan } = timing,
    loop = 2 * scene + plan,
    round = Math.floor(age / loop),
    rest = age - round * loop,
    place = rest < scene ? 0 : rest < scene + plan ? 1 : 2,
    n = 3 * round + place;
  if (place === 1) return { name: "plan", n };
  const first = Math.floor(part(id * 0.618034) * 4);
  return { name: scenes[(first + 2 * round + (place ? 1 : 0)) % 4], n };
}
// The view of the end of that throw, once the boule reaches the game: the plan about one time in two.
export function watchEnd(id, shot) {
  const k = Math.floor(part(id * 0.754878 + 0.2) * 4);
  return k < 2 ? "plan" : shot ? "shot" : k === 2 ? "close" : "side";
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
// Extra time on screen for a carreau, in ms.
export const slowExtra = Math.round(
  (timing.before + timing.after) * (1 / timing.slow - 1) * 1000,
);
