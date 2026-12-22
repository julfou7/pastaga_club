// Metric units throughout. +z runs from the circle towards the far string.
export const kits = [
  {
    role: "Pointeur",
    model: "Match IT",
    gram: 730,
    mm: 73,
    finish: "Inox strié",
    rebound: 0.145,
    grip: 1.13,
  },
  {
    role: "Milieu",
    model: "Match IT",
    gram: 710,
    mm: 74,
    finish: "Inox lisse",
    rebound: 0.15,
    grip: 1,
  },
  {
    role: "Tireur",
    model: "Match+",
    gram: 690,
    mm: 75,
    finish: "Carbone lisse",
    rebound: 0.11,
    grip: 0.96,
  },
  {
    role: "But",
    model: "Buis",
    gram: 15,
    mm: 30,
    finish: "Rouge",
    rebound: 0.28,
    grip: 1.15,
  },
];
export const types = ["Pointer", "Portée", "Tirer"];
export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
export const dist = (a, b = { x: 0, z: 0 }) => Math.hypot(a.x - b.x, a.z - b.z);
export const radius = (k) => kits[k].mm / 2000;
export const gap = (a, b) =>
  Math.max(
    0,
    Math.hypot(a.x - b.x, a.z - b.z, radius(a.k) - radius(b.k)) -
      radius(a.k) -
      radius(b.k),
  );
export function bounds(origin) {
  return {
    left: -2 - origin.x,
    right: 2 - origin.x,
    near: -origin.z,
    far: 15 - origin.z,
  };
}
export function legalAim(g, pos) {
  let b = bounds(g.origin),
    jack = g.phase === "jack";
  let x = clamp(pos.x, b.left + (jack ? 0.09 : 0), b.right - (jack ? 0.09 : 0));
  let z = clamp(pos.z, 1.3, b.far - (jack ? 0.58 : 0));
  if (jack) {
    // Leave room for rolling and measure from the inside edge of a 50 cm circle.
    z = clamp(
      z,
      Math.sqrt(Math.max(0, 6.31 ** 2 - x * x)),
      Math.min(b.far - 0.58, Math.sqrt(10.21 ** 2 - x * x)),
    );
  }
  return { x, z };
}
// Soft ground: increased contact load and striations raise the effective rolling resistance.
const brake = (k) =>
  k === 3
    ? 2.45 * kits[k].grip
    : 1.88 * kits[k].grip * (kits[k].gram / 710) ** 1.25;
const G = 9.81,
  dt = 1 / 360;
function specs(k, style, len) {
  const grip = kits[k].grip,
    isJack = k === 3;
  const T =
    (isJack ? 1.12 : [0.94, 1.37, 0.91][style]) *
    Math.sqrt(clamp(len / 8, 0.5, 1.65));
  const n = Math.round(T / dt),
    t = n * dt,
    h = isJack ? 0.82 : 0.87;
  const drop = h - radius(k),
    vy = (0.5 * G * t * t - drop) / t;
  const loss = (isJack ? 0.37 : [0.405, 0.198, 0.56][style]) / Math.sqrt(grip);
  const decel = brake(k);
  // Invert the range on an unobstructed piste. "Au fer" aims directly at first impact.
  let air = t,
    mult = 1,
    impact = G * t - vy;
  for (let bounce = 0; bounce < 5; bounce++) {
    mult *= bounce === 0 ? loss : 0.72;
    impact *= kits[k].rebound;
    if (impact < 0.29) break;
    air += mult * Math.ceil((2 * impact) / G / dt - 1e-8) * dt;
  }
  const roll = (mult * mult) / (2 * decel);
  const v =
    style === 2
      ? len / t
      : (2 * len) / (air + Math.sqrt(air * air + 4 * roll * len));
  return { v, vy, h, loss, decel, t };
}
// Returns world coordinates for the dashed guide (first bounce to estimated stop).
// The power needle represents release effort, not a pre-compensated distance.
// E = m v² / 2. At a given needle position all three sets receive the same horizontal energy.
export function sweetSpot(k, style, len) {
  if (k === 3 || k === 1) return 0;
  return (
    ((specs(k, style, len).v / specs(1, style, len).v) *
      Math.sqrt(kits[k].gram / 710) -
      1) /
    0.122
  );
}
export function trajectory(a, k) {
  const len = dist(a),
    { v, vy, h, t } = specs(k, a.style, len);
  const pts = [];
  for (let i = 0; i <= 36; i++) {
    const u = (i * t) / 36,
      d = (v * u) / len;
    pts.push([
      a.x * d,
      Math.max(radius(k), h + vy * u - (G * u * u) / 2),
      a.z * d,
    ]);
  }
  if (a.style !== 2)
    for (let i = 1; i <= 9; i++) {
      const d = (v * t) / len + ((1 - (v * t) / len) * i) / 9;
      pts.push([a.x * d, 0.018, a.z * d]);
    }
  return pts;
}
function body(p) {
  return {
    ...p,
    r: radius(p.k),
    mass: kits[p.k].gram / 1000,
    y: radius(p.k),
    vx: 0,
    vz: 0,
    vy: 0,
    decel: brake(p.k),
    active: false,
    bounces: 2,
  };
}
function snap(list) {
  return list
    .filter((p) => !p.out)
    .map((p) => ({
      id: p.id,
      k: p.k,
      player: p.player,
      x: p.x,
      y: p.y,
      z: p.z,
    }));
}
export function simulate(move, record = false) {
  const { before, actor, k, aim, origin, id } = move,
    b = bounds(origin);
  const length = dist(aim),
    { v, vy, h, loss, decel } = specs(k, aim.style, length);
  const jack = k === 3;
  const aimError = jack ? 0 : aim.error - sweetSpot(k, aim.style, length);
  // Same effort gives less speed to the heavier ball. A slight line error accompanies mistiming.
  const speed = jack
    ? v
    : specs(1, aim.style, length).v *
      (1 + aim.error * 0.122) *
      Math.sqrt(710 / kits[k].gram);
  const angle = Math.atan2(aim.x, aim.z) + aimError * (k === 2 ? 0.02 : 0.025);
  const thrown = {
    ...body({ k, id, player: actor, x: 0, z: 0 }),
    vy,
    y: h,
    vx: speed * Math.sin(angle),
    vz: speed * Math.cos(angle),
    loss,
    decel,
    bounces: 0,
    active: true,
  };
  let balls = before.map(body);
  balls.push(thrown);
  const frames = [],
    sounds = [];
  let firstHit = null,
    firstDrop = null;
  if (record) frames.push(snap(balls));
  let step = 0;
  for (; step < 360 * 8; step++) {
    let moving = false;
    for (const p of balls) {
      if (p.out || !p.active) continue;
      moving = true;
      const airborne = p.y > p.r + 0.0000001 || p.vy > 0;
      if (airborne) {
        p.y += p.vy * dt - (G * dt * dt) / 2;
        p.vy -= G * dt;
      } else {
        let v0 = Math.hypot(p.vx, p.vz);
        const ratio = v0 > 0.005 ? Math.max(0, 1 - (p.decel * dt) / v0) : 0;
        p.vx *= ratio;
        p.vz *= ratio;
        if (!ratio) {
          p.active = false;
          continue;
        }
      }
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      if (airborne && p.y <= p.r + 1e-8) {
        if (!p.bounces && !firstDrop)
          firstDrop = { x: p.x, z: p.z, t: step * dt };
        if (p.vy < -0.95)
          sounds.push({
            t: step * dt,
            type: "ground",
            x: p.x,
            z: p.z,
            a: Math.min(1, -p.vy / 5),
          });
        p.y = p.r;
        p.vy = Math.abs(p.vy) * kits[p.k].rebound;
        if (p.vy < 0.29) p.vy = 0;
        const retain = p.bounces === 0 ? p.loss : 0.72;
        p.bounces++;
        p.vx *= retain;
        p.vz *= retain;
      }
      if (
        p.x + p.r < b.left ||
        p.x - p.r > b.right ||
        p.z + p.r < b.near ||
        p.z - p.r > b.far
      )
        p.out = true;
    }
    if (!moving) break;
    for (let i = 0; i < balls.length; i++) {
      const p = balls[i];
      if (p.out) continue;
      for (let j = i + 1; j < balls.length; j++) {
        const q = balls[j];
        if (q.out || (!p.active && !q.active)) continue;
        let x = q.x - p.x,
          y = q.y - p.y,
          z = q.z - p.z,
          rr = p.r + q.r;
        const d2 = x * x + y * y + z * z;
        if (d2 >= rr * rr) continue;
        let d = Math.max(1e-7, Math.sqrt(d2));
        x /= d;
        y /= d;
        z /= d;
        let u = (q.vx - p.vx) * x + (q.vy - p.vy) * y + (q.vz - p.vz) * z;
        const ap = q.mass / (q.mass + p.mass),
          aq = 1 - ap;
        // Project overlapped spheres apart in inverse proportion to mass.
        const push = rr - d + 0.000001;
        p.x -= ap * push * x;
        p.z -= ap * push * z;
        p.y = Math.max(p.r, p.y - ap * push * y);
        q.x += aq * push * x;
        q.z += aq * push * z;
        q.y = Math.max(q.r, q.y + aq * push * y);
        if (u >= -0.00001) continue;
        const wood = p.k === 3 || q.k === 3;
        let restitution = wood ? 0.42 : p.k === 2 || q.k === 2 ? 0.52 : 0.67;
        let impulse = -(1 + restitution) * u;
        p.vx -= impulse * ap * x;
        p.vy -= impulse * ap * y;
        p.vz -= impulse * ap * z;
        q.vx += impulse * aq * x;
        q.vy += impulse * aq * y;
        q.vz += impulse * aq * z;
        p.active = q.active = true;
        if (-u > 0.1) {
          sounds.push({
            t: step * dt,
            type: wood ? "jack" : "hit",
            x: p.x,
            z: p.z,
            a: Math.min(1, -u / 3 + 0.18),
          });
          if (!firstHit) firstHit = wood ? "jack" : "hit";
          if (!wood && q === thrown && aim.style === 2 && q.bounces === 0)
            q.loss *= k === 2 ? 0.37 : 0.64;
        }
        for (const s of [p, q]) {
          if (s.y <= s.r + 0.00001 && s.vy < 0) {
            // Impact with compacted gravel dissipates energy even during a carreau.
            const factor = 1 / (1 + Math.min(9, -s.vy) * 0.053);
            s.vx *= factor;
            s.vz *= factor;
            s.vy = 0;
          }
        }
      }
    }
    if (record && step % 6 === 5) frames.push(snap(balls));
  }
  let end = snap(balls);
  if (record) frames.push(end);
  return {
    end,
    frames,
    firstHit,
    sounds,
    firstDrop,
    out: !!thrown.out,
    duration: step * dt,
  };
}
