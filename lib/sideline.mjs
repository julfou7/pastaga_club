// The players who wait for their turn, on the edge of the terrain: where each one stands, walks, looks, and what they do with
// their hands. Only for show: nothing here changes the game, and nothing is sent to the others online. Drawn by lib/bystanders.js,
// documented in docs/GAMEPLAY.md. Everything is seen from the circle, in metres, as in lib/bag-spots.mjs.
import { bounds } from "./physics.mjs";

export const sideline = {
  aside: 3.05, // from the middle of the terrain: behind the boards, in front of the public
  stagger: 0.12, // one a little further than the next
  first: 9.3, // the first one waits behind their bag. Closer, the edge of an upright phone cuts them
  near: 8.4, // nobody stops closer to the circle
  gap: 0.95, // between two people who wait
  close: 0.8, // between two people who talk
  room: 0.6, // nobody comes closer to someone else
  pace: 1.15, // m/s
  boards: [2.45, 2.95], // where one lifts the feet to step over
};
const { PI } = Math,
  clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  turned = (a) => a - 2 * PI * Math.round(a / (2 * PI)),
  approach = (a, b, dt, time) => a + (b - a) * (1 - Math.exp(-dt / time));
// Even seats on the left, odd ones on the right, like their bags.
export const wayOf = (seat) => (seat % 2 ? 1 : -1);

// Those who hide something that counts from a camera, or that it would brush against. `spots`: { x, y, z } to keep in sight.
export function masks(cam, { x, z }, spots) {
  if (Math.hypot(cam.x - x, cam.z - z) < 1.5) return true;
  return spots.some((p) => {
    const [dx, dz] = [p.x - cam.x, p.z - cam.z],
      long = dx * dx + dz * dz,
      u = long ? ((x - cam.x) * dx + (z - cam.z) * dz) / long : 0;
    return u > 0 && u < 1 && Math.hypot(cam.x + u * dx - x, cam.z + u * dz - z) < 0.45 && cam.y + u * ((p.y ?? 0) - cam.y) < 1.95;
  });
}

const idle = ["hang", "hips", "back", "fold"];
export function createSideline(random = Math.random) {
  const between = (a, b) => a + (b - a) * random(),
    pick = (list) => list[Math.floor(random() * list.length)];
  let people = [],
    teams = [],
    key = null,
    origin = null,
    time = 0,
    was = false;
  const team = () => ({ base: null, moves: between(9, 20), talks: between(1, 3), until: 0, speaker: null, turn: 0 });
  // Someone new on the edge, `z` metres from the circle.
  function join(seat, x, z) {
    const way = wayOf(seat);
    return {
      seat, way, x, z, aside: sideline.aside, yaw: (-way * PI) / 2, goal: { x, z }, speed: 0, step: random(), turning: 0, late: 0,
      pose: pick(idle), until: between(5, 14), act: null, actEnds: 0, talk: 0,
      eyes: { at: "jack", until: 0 }, head: { yaw: 0, pitch: 0 }, seed: random(),
    };
  }
  function walk(p, dt, others) {
    const aside = p.way * p.aside - origin.x,
      // Across the boards first, then along them.
      to = Math.abs(p.x - aside) > 0.12 && Math.abs(p.goal.z - p.z) > 1.2 ? { x: aside, z: p.z + clamp(p.goal.z - p.z, -0.6, 0.6) } : { x: aside, z: p.goal.z },
      [dx, dz] = [to.x - p.x, to.z - p.z],
      far = Math.hypot(dx, dz),
      moving = p.speed > 0.02 || p.late <= 0,
      blocked = others.some((o) => o !== p && o.way === p.way && (o.z - p.z) * dz > 0 && Math.abs(o.z - p.z) < sideline.room + 0.05 && Math.abs(o.x - p.x) < 0.6),
      goes = far > (p.speed > 0.05 ? 0.03 : 0.12) && moving && !blocked;
    p.late = Math.max(0, p.late - dt);
    let wish = p.rest;
    if (goes) {
      const heading = Math.atan2(dx, dz),
        off = Math.abs(turned(heading - p.yaw));
      // One or two steps are made without turning round.
      wish = far < 0.35 && p.speed < 0.3 ? p.yaw : heading;
      const top = Math.min(sideline.pace, Math.max(0.25, 1.6 * far)) * (far < 0.35 && p.speed < 0.3 ? 0.6 : off > 1 ? 0.12 : 1);
      p.speed = approach(p.speed, top, dt, 0.25);
      const long = Math.min(far, p.speed * dt);
      p.x += (dx / far) * long;
      p.z += (dz / far) * long;
      p.drift = turned(heading - p.yaw);
    } else p.speed = blocked ? 0 : approach(p.speed, 0, dt, 0.12);
    if (p.speed < 0.02) p.speed = 0;
    const turn = turned(wish - p.yaw),
      rate = clamp(turn * 4, -3, 3);
    // Standing, one only turns for a good reason.
    if (goes || Math.abs(turn) > (p.turning ? 0.05 : 0.35)) {
      p.yaw = turned(p.yaw + clamp(rate * dt, -Math.abs(turn), Math.abs(turn)));
      p.turning = Math.min(1, Math.abs(rate) / 1.2);
    } else p.turning = 0;
    const effort = Math.max(p.speed / sideline.pace, 0.6 * p.turning);
    if (effort > 0.02) p.step = (p.step + dt * (0.55 + 0.4 * effort)) % 1;
  }
  return {
    get people() {
      return people;
    },
    // `now`: { g, dt, ring, ball, flying, over }. `ring`: the seats in the circle. `ball`: the boule in the air or rolling.
    // `over`: the mène is, with `won` the team that scored.
    step({ g, dt, ring, ball = null, flying = false, over = false, won = null }) {
      const place = `${g.id}|${g.round}`,
        b = bounds(g.origin),
        last = b.far - 0.45,
        spot = g.balls.find((p) => p.k === 3 && !p.out),
        seats = g.players.flatMap((p, i) => (p && !ring.includes(i) ? [i] : []));
      dt = clamp(dt, 0, 0.1);
      time += dt;
      if (key !== place) {
        // Everyone changes ends between two mènes: they come back a few steps from their place.
        key = place;
        origin = { ...g.origin };
        teams = [team(), team()];
        const behind = [between(1, 2.5), between(1, 2.5)];
        people = seats.map((i) => join(i, wayOf(i) * sideline.aside - origin.x, sideline.first + Math.floor(i / 2) * sideline.gap - behind[i % 2]));
        was = over;
      } else if (origin.x !== g.origin.x || origin.z !== g.origin.z) {
        // The circle moves, not they.
        for (const p of people) {
          p.x += origin.x - g.origin.x;
          p.z += origin.z - g.origin.z;
        }
        origin = { ...g.origin };
      }
      people = people.filter((p) => seats.includes(p.seat));
      for (const i of seats)
        if (!people.some((p) => p.seat === i))
          // Whoever has just thrown walks back from the circle. Once the mène is over, they are already on their way.
          people.push(over ? join(i, wayOf(i) * sideline.aside - origin.x, Math.min(5.5, (spot?.z ?? 9) - 2.5)) : join(i, clamp(wayOf(i) * 0.9, b.left, b.right), -0.1));
      if (over && !was && won != null)
        for (const p of people) {
          p.act = p.seat % 2 === won ? (random() < 0.6 ? "cheer" : "fist") : "sigh";
          p.actEnds = time + (p.act === "sigh" ? between(2, 3) : between(1.6, 2.6));
          p.late += between(0.3, 1);
        }
      was = over;
      for (const [side, t] of teams.entries()) {
        const row = people.filter((p) => p.seat % 2 === side).sort((p, q) => p.z - q.z);
        if (!row.length) continue;
        const most = Math.max(sideline.near, last - (row.length - 1) * sideline.gap),
          fits = (z) => clamp(z, Math.min(sideline.near, most), most);
        t.moves -= dt;
        if (over && t.base !== "end") {
          // They come and look at the boules.
          t.base = "end";
          t.at = fits((spot?.z ?? sideline.first) - 0.45 * (row.length - 1));
          for (const p of row) p.late += between(0, 0.8);
        } else if (t.at == null) t.at = fits(sideline.first);
        else if (t.moves <= 0 && !flying && !over) {
          const from = t.at;
          t.at = fits(pick([sideline.first, (spot?.z ?? 8) + 1, (spot?.z ?? 8) - 0.5, from - 1.2, from + 1.2]));
          t.moves = between(12, 26);
          for (const p of row) p.late += between(0, 1.2);
        }
        // Someone may have joined them since.
        t.at = fits(t.at);
        // Two of them have something to say. Nobody talks while a boule is on its way.
        const still = row.filter((p) => !p.speed && !p.turning);
        t.talks -= dt;
        if (row.length < 2 || flying) t.speaker = null;
        else if (t.speaker == null && t.talks <= 0 && still.length > 1) {
          t.pair = still.slice(0, 2).map((p) => p.seat);
          if (still.length > 2 && random() < 0.5) t.pair = still.slice(1, 3).map((p) => p.seat);
          t.speaker = pick(t.pair);
          t.until = time + between(7, 14);
          t.turn = time + between(1.4, 3.6);
        } else if (t.speaker != null && (time > t.until || !t.pair.every((i) => row.some((p) => p.seat === i)))) {
          t.speaker = null;
          t.talks = between(3, 8);
        } else if (t.speaker != null && time > t.turn) {
          t.speaker = t.pair.find((i) => i !== t.speaker);
          t.turn = time + between(1.4, 3.6);
        }
        const talking = (p) => t.speaker != null && t.pair.includes(p.seat);
        row.forEach((p, i) => {
          p.ox = origin.x;
          // Seen from the circle, whoever stands behind is not hidden.
          p.aside = sideline.aside + (row.length < 2 ? 0 : i % 2 ? -sideline.stagger : sideline.stagger);
          const mate = talking(p) ? row.find((q) => q !== p && t.pair.includes(q.seat)) : null,
            extra = mate ? ((mate.z > p.z ? 1 : -1) * (sideline.gap - sideline.close)) / 2 : 0;
          // Too small a step is not worth making.
          const z = t.at + i * sideline.gap + extra;
          if (Math.abs(z - p.goal.z) > 0.05) p.goal = { z };
          // Where the body faces: the court, turned towards the game, then half towards whoever one talks to.
          const game = spot && !flying ? Math.atan2(spot.x - p.x, spot.z - p.z) : Math.atan2(-p.x, 4 - p.z),
            court = (-p.way * PI) / 2,
            facing = court + clamp(turned(game - court), -0.7, 0.7);
          p.rest = mate ? court + turned((mate.z > p.z ? 0 : PI) - court) * 0.52 : facing;
          walk(p, dt, row);
          // The hands.
          if (time > p.until) {
            p.pose = pick(idle.filter((name) => name !== p.pose));
            p.until = time + between(6, 17);
          }
          if (p.act && time > p.actEnds) p.act = null;
          const speaks = !!mate && t.speaker === p.seat;
          if (speaks && !p.points && random() < dt * 0.12) p.points = time + between(1, 1.8);
          if (p.points && (time > p.points || !speaks)) p.points = 0;
          p.talk = approach(p.talk, speaks ? 1 : 0, dt, 0.25);
          p.nods = !!mate && !speaks;
          p.does = p.act ?? (p.speed > 0.25 ? "hang" : speaks ? (p.points && spot ? "point" : "talk") : p.pose);
          p.aims = spot ? { x: spot.x, y: 0.05, z: spot.z } : null;
          // The eyes: the boule on its way, whoever one talks to, or the game, now one thing, now another.
          if (time > p.eyes.until) p.eyes = { at: mate ? (random() < 0.8 ? "mate" : "jack") : pick(["jack", "ring", "ring", "front"]), until: time + between(1.2, 4) };
          const at = p.eyes.at,
            see = ball ?? (p.does === "point" ? p.aims : mate && at === "mate" ? { x: mate.x, y: 1.55, z: mate.z } : at === "jack" || over ? p.aims : at === "ring" ? { x: 0, y: 1.2, z: 0 } : null),
            looks = { yaw: 0, pitch: 0 };
          if (see && p.speed < 0.8) {
            const [x, z] = [see.x - p.x, see.z - p.z];
            looks.yaw = clamp(turned(Math.atan2(x, z) - p.yaw), -1.25, 1.25);
            looks.pitch = clamp(Math.atan2(1.6 - see.y, Math.hypot(x, z)), -0.4, 0.6);
          }
          if (p.act === "sigh") looks.pitch = 0.45;
          p.head.yaw = approach(p.head.yaw, looks.yaw, dt, 0.16);
          p.head.pitch = approach(p.head.pitch, looks.pitch, dt, 0.16);
        });
      }
      return people;
    },
  };
}
