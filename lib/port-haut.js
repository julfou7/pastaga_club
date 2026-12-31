// The ways to wear a top with a cut of its own: tucked in, collar up, sleeves up. Nothing is downloaded: its points are moved
// on the usual man it is tailored on, before it goes to anyone else (`fittedHabit`, lib/habit.js). Names and which top takes
// which way: `ways` in lib/garde-robe.mjs. Only for show.
const ramp = (x, a, b) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  },
  mix = (a, b, t) => a + (b - a) * t;

// Where the bottom stops on the usual man: 0.989 m for those with a cut (art/lanceur/bas.py). The usual shorts, `low`, are cut
// lower in front than behind.
const waistOf = (z, low) => (low ? 0.994 - 0.062 * Math.max(0, (z + 0.03) / 0.175) ** 1.6 : 0.985);
function tuck(p, low) {
  for (let i = 0; i < p.length; i += 3) {
    const [x, y, z] = [p[i], p[i + 1], p[i + 2]];
    if (y > 1.16 || Math.abs(x) > 0.24) continue;
    const mid = 0.026,
      waist = waistOf(z, low),
      // Inside the waistband, then a little cloth falls over it. Further in towards the hem, which is wider than the hips.
      inside = ramp(y, waist + 0.012, waist - 0.012),
      over = ramp(y, waist + 0.005, waist + 0.03) * ramp(y, 1.14, 1.04),
      k = 1 - 0.13 * inside - 0.24 * ramp(y, waist - 0.008, waist - 0.12) + 0.035 * over;
    p[i] = x * k;
    p[i + 2] = mid + (z - mid) * k;
    p[i + 1] = y < waist ? waist - (waist - y) * 0.3 : y - 0.012 * over;
  }
}

// The collar was sewn row by row (`col` in art/lanceur/couture.py), and its place on the pattern tells the row: in millimetres,
// the band up to 29, the fall from 29 to 74, its other side from 77 to 115 on the way back.
function collarUp(p, uv, { cote, boites: { col } }) {
  if (!col) return;
  const at = [],
    rows = new Map();
  for (let i = 0; i < uv.length / 2; i++) {
    const [u, v] = [uv[2 * i] * cote - col[0], (uv[2 * i + 1] * cote - col[1]) * 1000];
    if (u < -0.002 || v < -1.5 || u > col[2] + 0.002 || v > col[3] * 1000 + 1) continue;
    at.push({ i, u, v });
    const key = Math.round(v);
    if (!rows.has(key)) rows.set(key, []);
    rows.get(key).push({ i, u });
  }
  const spot = (i) => [p[3 * i], p[3 * i + 1], p[3 * i + 2]],
    near = (row, u) => spot(row.reduce((a, b) => (Math.abs(b.u - u) < Math.abs(a.u - u) ? b : a)).i),
    row = (v) => rows.get([...rows.keys()].reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a))),
    [foot, top, edge] = [row(0), row(29), row(74)],
    centre = foot.reduce((s, { i }) => spot(i).map((x, k) => s[k] + x / foot.length), [0, 0, 0]),
    was = new Map(at.map(({ i }) => [i, spot(i)])),
    // The thickness of the front edges has no row of its own: it goes with the point of the fall at the same place.
    twin = new Map(at.filter(({ v }) => Math.abs(v - 50) > 0.6).map((one) => [was.get(one.i).map((x) => Math.round(x * 4000)).join(), one]));
  const stand = new Map();
  for (const one of at) {
    let { u, v } = one;
    if (Math.abs(v - 50) < 0.6) {
      const same = twin.get(was.get(one.i).map((x) => Math.round(x * 4000)).join());
      if (same) v = same.v;
    }
    if (v < 28) continue;
    const back = v > 75.5,
      h = back ? 1 - (v - 77) / 38 : (v - 29) / 45,
      key = Math.round(u * 1000);
    if (!stand.has(key)) {
      const [a, b, c] = [near(foot, u), near(top, u), near(edge, u)],
        out = [b[0] - centre[0], 0, b[2] - centre[2]],
        l = Math.hypot(...out) || 1,
        long = Math.min(0.046, Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]));
      stand.set(key, { a, b, out: out.map((x) => x / l), long, band: Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) });
    }
    const { a, b, out, long, band } = stand.get(key),
      // The side that is seen from behind goes down over the band, which only has its inner side.
      way = back ? Math.max(0, h) * (long + band) - band : Math.max(0, h) * long,
      up = Math.max(0, way),
      down = Math.min(1, Math.max(0, -way / band)),
      foot_ = [0, 1, 2].map((k) => mix(b[k], a[k], down)),
      // It opens a little towards the top, like a corolla, more on the nape, where there is hair.
      wide = 0.5 * up + 1.5 * up * up + (back ? 0.0045 : 0) + 0.018 * Math.max(0, (-out[2] / Math.hypot(...out)) || 0) * Math.min(1, up / 0.02);
    for (let k = 0; k < 3; k++) p[3 * one.i + k] = foot_[k] + out[k] * wide + (k === 1 ? up : 0);
  }
}

const inBox = (uv, i, cote, [x, y, w, h]) => {
    const [u, v] = [uv[2 * i] * cote, uv[2 * i + 1] * cote];
    return u > x - 0.002 && u < x + w + 0.002 && v > y - 0.002 && v < y + h + 0.002;
  },
  // Two directions across the arm, which goes along `d`.
  across = (d) => {
    const l = Math.hypot(d[0], d[1]),
      f = [d[1] / l, -d[0] / l, 0];
    return [f, [d[1] * f[2] - d[2] * f[1], d[2] * f[0] - d[0] * f[2], d[0] * f[1] - d[1] * f[0]]];
  };
// `arms`: for each side, shoulder, elbow and wrist. A shirt sleeve is rolled, a sweat's is pushed up and creases.
function sleevesUp(p, uv, { cote, boites }, arms, end, { rolled, stop = 1.24, cuff = 0.045 }) {
  const n = p.length / 3,
    from = new Int32Array(n).fill(-1);
  for (const [a, b, c] of arms) {
    // The pattern of this sleeve: its height tells the place along the arm, smooth at the elbow.
    const box = Object.entries(boites).find(([name, [x, y, w, h]]) => name.startsWith("manche") && p.some((_, i) => i % 3 === 0 && p[i] * b[0] > 0 && Math.abs(p[i]) > 0.3 && inBox(uv, i / 3, cote, [x, y, w, h])))?.[1];
    if (!box) continue;
    const span = [
        [a, b],
        [b, c],
      ].map(([s, e]) => {
        const d = e.map((x, k) => x - s[k]),
          l = Math.hypot(...d);
        return { s, d: d.map((x) => x / l), l };
      }),
      raw = (t) => {
        const { s, d, l } = span[t > 1 ? 1 : 0],
          r = (t > 1 ? t - 1 : t) * l;
        return s.map((x, k) => x + d[k] * r);
      },
      // The middle of the arm, rounded at the elbow, and which way it goes.
      soft = (t) => [-0.16, -0.08, 0, 0.08, 0.16].map((o) => raw(t + o)).reduce((sum, q) => sum.map((v, k) => v + q[k] / 5), [0, 0, 0]),
      on = (t) => {
        const [q0, q1] = [soft(t - 0.03), soft(t + 0.03)],
          l = Math.hypot(...q1.map((v, k) => v - q0[k]));
        return { q: soft(t), d: q1.map((v, k) => (v - q0[k]) / l) };
      },
      sleeve = [];
    let [shift, all] = [0, 0];
    const inside = [];
    for (let i = 0; i < n; i++) {
      if (p[3 * i] * b[0] < 0 || !inBox(uv, i, cote, box)) continue;
      const y = uv[2 * i + 1] * cote,
        t = [0, 1, 2].reduce((sum, k) => sum + (p[3 * i + k] - a[k]) * span[0].d[k], 0) / span[0].l;
      inside.push({ i, y });
      if (t > 0.45 && t < 0.8) [shift, all] = [shift + y + t * span[0].l, all + 1];
    }
    if (!all) continue;
    for (const { i, y } of inside) {
      const far_ = shift / all - y,
        t = far_ < span[0].l ? far_ / span[0].l : 1 + (far_ - span[0].l) / span[1].l;
      if (t < 0.5) continue;
      const { q, d } = on(t),
        off = q.map((v, k) => p[3 * i + k] - v),
        [f1, f2] = across(d),
        [cos, sin] = [f1, f2].map((f) => off.reduce((sum, v, k) => sum + v * f[k], 0));
      sleeve.push({ i, t, turn: Math.atan2(sin, cos), far: Math.hypot(cos, sin) });
    }
    const low = span[1].l,
      // The usual sleeve, by place along the arm and around it: its width, and a point that stands there.
      T_ = 40,
      A_ = 16,
      cell = (t, turn) => Math.min(T_ - 1, Math.max(0, Math.floor((t - 0.5) * 25))) * A_ + (Math.floor(((turn + Math.PI) / (2 * Math.PI)) * A_) % A_),
      wide = new Float32Array(T_ * A_),
      many = new Uint16Array(T_ * A_),
      someone = new Int32Array(T_ * A_).fill(-1);
    for (const s of sleeve) {
      const k = cell(s.t, s.turn);
      wide[k] += s.far;
      many[k]++;
      someone[k] = s.i;
    }
    // Between the middles of the cells, over three of them each way: a cuff made of steps would look torn.
    const width = (t, turn) => {
        const [x, y] = [(t - 0.5) * 25 - 0.5, ((turn + Math.PI) / (2 * Math.PI)) * A_ - 0.5],
          [x0, y0] = [Math.floor(x), Math.floor(y)];
        let [sum, all] = [0, 0];
        for (let a_ = -1; a_ < 3; a_++) for (let b_ = -1; b_ < 3; b_++) {
          if (x0 + a_ < 0 || x0 + a_ >= T_) continue;
          const k = (x0 + a_) * A_ + ((y0 + b_ + 2 * A_) % A_),
            w = Math.max(0, 1 - Math.abs(x - x0 - a_) / 2) * Math.max(0, 1 - Math.abs(y - y0 - b_) / 2);
          if (many[k]) [sum, all] = [sum + (w * wide[k]) / many[k], all + w];
        }
        return all ? sum / all : 0.05;
      },
      put = (s, t, far) => {
        const { q, d } = on(t),
          [f1, f2] = across(d),
          [cos, sin] = [Math.cos(s.turn) * far, Math.sin(s.turn) * far];
        for (let k = 0; k < 3; k++) p[3 * s.i + k] = q[k] + f1[k] * cos + f2[k] * sin;
        // The bones that hold the place where it is now.
        const k = cell(t, s.turn);
        if (Math.abs(t - s.t) > 0.03) from[s.i] = [0, 1, -1, 2, -2, 3, -3].map((o) => someone[Math.floor(k / A_) * A_ + ((k + o + A_) % A_)]).find((i) => i >= 0) ?? -1;
      };
    for (const s of sleeve) {
      if (rolled) {
        if (s.t <= stop) continue;
        // Up, down, up again inside: what shows is the right side of the cloth. A point next to a fold goes on it.
        const past = [cuff, 2 * cuff].reduce((x, fold) => (Math.abs(x - fold) < 0.007 ? fold : x), (s.t - stop) * low),
          [back, lift] = past <= cuff ? [past, 0.0015 + 0.002 * (past / cuff)] : past <= 2 * cuff ? [2 * cuff - past, 0.0075 - 0.001 * Math.abs(3 - (2 * past) / cuff)] : [Math.min(cuff * 0.7, past - 2 * cuff) + 0.002, 0.0042];
        put(s, stop - back / low, width(stop - back / low, s.turn) + lift);
      } else {
        const start = 0.82,
          band = end - 0.2;
        if (s.t <= start) continue;
        const t = s.t < band ? mix(start, stop, (s.t - start) / (band - start)) : stop + (s.t - band) * 0.9,
          crease = ramp(s.t, start, start + 0.15) * ramp(s.t, band, band - 0.06),
          wave = Math.sin((s.t - start) * 38 + 1.1 * Math.sin(s.turn * 2 + 0.6) + 0.7 * Math.sin(s.turn * 3)),
          // Snug where the ribs hold the forearm, which is wider there than at the wrist.
          far = s.t < band ? s.far + 0.007 * ramp(s.t, 1.1, band) : s.far + 0.009;
        put(s, t, far + crease * (0.005 + 0.0045 * wave));
      }
    }
  }
  return from;
}

// The points of a top as it is worn. `how`: { tucked, collar, sleeves }. `from`: for each point that went elsewhere along the
// arm, the one whose bones it takes, or -1.
export function wornTop(points, uv, patron, arms, how) {
  const p = points.slice();
  let from = null;
  if (how.sleeves) from = sleevesUp(p, uv, patron, arms, how.end, how.sleeves);
  if (how.tucked) tuck(p, how.low);
  if (how.collar) collarUp(p, uv, patron);
  return { points: p, from };
}
