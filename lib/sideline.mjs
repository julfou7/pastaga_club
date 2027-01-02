// The players who wait for their turn, on the edge of the terrain: where each one stands, walks, looks, and what they do with
// their hands. Only for show: nothing here changes the game, and nothing is sent to the others online. As in a real game, nobody
// moves while someone gets ready to throw, nor reacts to what the others do. Drawn by lib/bystanders.js, documented in
// docs/GAMEPLAY.md. Everything is seen from the circle, in metres, as in lib/bag-spots.mjs.
import { advance, depart, reaches, settle, stance, stoop, turned } from "./gait.mjs";
import { bounds } from "./physics.mjs";

// Hold one sideline picture across both gauges, including an empty sideline.
// The thrower uses the live clock instead. Keep the figures for drawing, not
// just their positions: placing them again also updates their shadows.
export function sidelineClock() {
  let since = null, paused = 0, picture;
  return {
    gauge(on, now) {
      if (on) since ??= now;
      else if (since !== null) {
        paused += now - since;
        since = null;
        picture = undefined;
      }
    },
    time: now => (since ?? now) - paused,
    edge(read) {
      if (since === null) return read();
      if (picture === undefined) picture = read();
      return picture;
    },
    figures(place) {
      return picture ? (picture.figures ??= place()) : place();
    },
  };
}

export const sideline = {
  aside: 3.05, // from the middle of the terrain: behind the boards, in front of the public
  stagger: 0.12, // one a little further than the next
  first: 9.3, // the first one waits behind their bag. Closer, the edge of an upright phone cuts them
  near: 8.4, // nobody stops closer to the circle
  gap: 0.95, // between two people who wait
  back: 1.75, // whoever has just thrown is seen on their last steps
  stroll: 2.4, // nobody goes further during a mène: they stand still well before the next throw
  free: 1, // seconds to leave in, once a boule has stopped
};
const { PI } = Math,
  clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  approach = (a, b, dt, time) => a + (b - a) * (1 - Math.exp(-dt / time));
// Even seats on the left, odd ones on the right, like their bags.
export const wayOf = (seat) => (seat % 2 ? 1 : -1);
const rank = (seat) => Math.floor(seat / 2);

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

const idle = ["hang", "hips", "back", "fold"],
  // The hands leave the back, or go there, with the arms hanging in between.
  after = (pose) => (pose === "back" ? ["hang"] : idle.filter((name) => name !== pose && (name !== "back" || pose === "hang")));
export function createSideline(random = Math.random) {
  const between = (a, b) => a + (b - a) * random(),
    pick = (list) => list[Math.floor(random() * list.length)];
  let people = [],
    teams = [],
    key = null,
    origin = null,
    time = 0,
    flew = false,
    threw = -1, // the team of whoever threw last: they still have to come back
    freed = -Infinity; // when the last boule stopped
  const team = () => ({ at: null, moves: between(15, 40), stoops: between(20, 60), says: between(4, 12), until: 0, speaker: null, turn: 0, over: false }),
    asideOf = (seat) => wayOf(seat) * (sideline.aside + (rank(seat) % 2 ? -sideline.stagger : sideline.stagger)) - origin.x,
    court = (seat) => (-wayOf(seat) * PI) / 2;
  function join(seat, z) {
    const p = {
      seat, way: wayOf(seat), x: asideOf(seat), z, yaw: court(seat), goal: z, seed: random(), speed: 0, walks: 0, swings: 0, trip: null, shift: null, late: 0, hangs: 0,
      pose: pick(idle), until: between(10, 25), talk: 0, whisper: 0, calm: 1, eyes: { at: "jack", until: 0 }, head: { yaw: 0, pitch: 0 },
    };
    p.feet = stance(p, p.yaw);
    return p;
  }
  // The circle moves, not they.
  function carry(dx, dz) {
    for (const p of people)
      for (const at of [p, p.feet.l, p.feet.r, p.trip?.from, p.trip?.to, p.trip?.feet.l.stood, p.trip?.feet.r.stood, p.shift?.from, p.shift?.to]) if (at) {
        at.x += dx;
        at.z += dz;
      }
    for (const p of people) p.goal += dz;
    for (const t of teams) if (t.at != null) t.at += dz;
  }
  return {
    get people() {
      return people;
    },
    // `now`: { g, dt, ring, ball, flying, over }. `ring`: the seats in the circle. `ball`: the boule in the air or rolling.
    // `over`: the mène is.
    step({ g, dt, ring, ball = null, flying = false, over = false }) {
      const place = `${g.id}|${g.round}`,
        b = bounds(g.origin),
        last = b.far - 0.45,
        spot = g.balls.find((p) => p.k === 3 && !p.out),
        seats = g.players.flatMap((p, i) => (p && !ring.includes(i) ? [i] : []));
      dt = clamp(dt, 0, 0.1);
      time += dt;
      const fresh = key !== place;
      if (fresh) {
        // Everyone changes ends between two mènes: they are already there.
        key = place;
        origin = { ...g.origin };
        teams = [team(), team()];
        people = [];
      } else if (origin.x !== g.origin.x || origin.z !== g.origin.z) {
        carry(origin.x - g.origin.x, origin.z - g.origin.z);
        origin = { ...g.origin };
      }
      if (flew && !flying) freed = time;
      flew = flying;
      if (flying && ring[0] >= 0) threw = ring[0] % 2;
      // Whether anyone may set off: once the boule has stopped, before the next one gets ready. Then everybody stands still.
      const free = over || (!flying && time - freed < sideline.free);
      people = people.filter((p) => seats.includes(p.seat));
      for (const [side, t] of teams.entries()) {
        const all = g.players.flatMap((p, i) => (p && i % 2 === side ? [i] : [])),
          most = Math.max(sideline.near, last - (all.length - 1) * sideline.gap),
          fits = (z) => clamp(z, sideline.near, most),
          slot = (seat) => t.at + rank(seat) * sideline.gap;
        if (t.at == null) t.at = fits(sideline.first);
        t.moves -= dt;
        let to = null;
        // The mène is over: they come and look at the boules.
        if (over && !t.over) to = fits((spot?.z ?? sideline.first) - 0.45 * (all.length - 1));
        else if (!over && free && !flying && t.moves <= 0 && threw !== side && !people.some((p) => p.seat % 2 === side && p.trip)) {
          to = fits(t.at + clamp(pick([sideline.first, (spot?.z ?? 8) + 1.2, sideline.first - 0.9, t.at - 1.3, t.at + 1.3]) - t.at, -sideline.stroll, sideline.stroll));
          t.moves = between(20, 45);
        }
        t.over = over;
        // Now and then, someone picks up a pebble at their feet.
        t.stoops -= dt;
        if (free && !flying && to == null && t.stoops <= 0) {
          const able = people.filter((p) => p.seat % 2 === side && !p.trip && !p.shift && !p.late && Math.abs(p.goal - p.z) <= reaches[0] && p.pose !== "back" && !(t.speaker != null && t.pair.includes(p.seat)));
          if (able.length) {
            const p = pick(able);
            p.trip = stoop(p, random());
            t.stoops = between(50, 110);
          }
        }
        if (to != null && Math.abs(to - t.at) > reaches[0]) {
          const ahead = Math.sign(to - t.at);
          t.at = to;
          // Whoever is in front leaves first.
          const row = people.filter((p) => p.seat % 2 === side).sort((p, q) => (q.z - p.z) * ahead);
          row.forEach((p, i) => (p.late = between(0.05, 0.4) + 0.45 * i));
        }
        for (const seat of all) {
          if (!seats.includes(seat) || people.some((p) => p.seat === seat)) continue;
          const z = slot(seat),
            mates = people.filter((p) => p.seat % 2 === side);
          // Not in the way of those who are walking.
          if (mates.some((p) => (p.trip && p.trip.gait.style !== "ramasse") || p.late)) continue;
          // Whoever has just thrown comes back from the circle, when nobody stands in the way.
          const clear = !fresh && !mates.some((p) => p.z < z);
          people.push(join(seat, clear ? z - sideline.back : z));
        }
        const row = people.filter((p) => p.seat % 2 === side).sort((p, q) => p.z - q.z);
        for (const p of row) p.goal = slot(p.seat);
        // Two of them have a word: whispered during a mène, with their hands once it is over. Never while a boule is on its way.
        const next = row.slice(1).flatMap((p, i) => (!p.trip && !row[i].trip && !p.late && !row[i].late && p.z - row[i].z < sideline.gap + 0.1 ? [[row[i].seat, p.seat]] : []));
        t.says -= dt;
        if (over && t.speaker == null) t.says = Math.min(t.says, 1.2);
        if (flying || (t.speaker != null && (time > t.until || !next.some(([a, c]) => t.pair[0] === a && t.pair[1] === c) || (t.aloud && !over)))) {
          if (t.speaker != null) t.says = over ? between(2, 4) : between(9, 24);
          t.speaker = null;
        } else if (t.speaker == null && t.says <= 0 && next.length) {
          t.pair = pick(next);
          t.speaker = pick(t.pair);
          t.aloud = over;
          t.until = time + (over ? between(7, 14) : between(1.8, 3.6));
          t.turn = time + between(1.4, 3.6);
        } else if (t.speaker != null && over && time > t.turn) {
          t.speaker = t.pair.find((i) => i !== t.speaker);
          t.turn = time + between(1.4, 3.6);
        }
        for (const p of row) {
          const mate = t.speaker != null && t.pair.includes(p.seat) ? row.find((q) => q !== p && t.pair.includes(q.seat)) : null,
            loud = !!mate && t.aloud,
            speaks = !!mate && t.speaker === p.seat,
            // Where the body faces: the court, turned towards the game, then half towards whoever one talks to.
            game = spot ? Math.atan2(spot.x - p.x, spot.z - p.z) : Math.atan2(-p.x, 4 - p.z),
            facing = court(p.seat) + clamp(turned(game - court(p.seat)), -0.5, 0.5);
          p.ox = origin.x;
          p.late = Math.max(0, p.late - dt);
          if (!p.trip && !p.shift && !p.late && Math.abs(p.goal - p.z) > reaches[0]) p.trip = depart(p, { x: asideOf(p.seat), z: p.goal, yaw: facing }, random());
          if (p.trip) {
            if (!advance(p, dt)) {
              p.hangs = p.trip.gait.style === "dos" ? 0 : time + between(0.6, 2);
              p.trip = null;
            }
          } else {
            p.speed = 0;
            const wish = loud ? court(p.seat) + turned((mate.z > p.z ? 0 : PI) - court(p.seat)) * 0.5 : facing;
            settle(p, wish, dt, !flying);
          }
          p.calm = approach(p.calm, over ? 0 : 1, dt, 0.8);
          // The hands. They only change once a boule has stopped.
          p.until -= dt;
          if (p.until <= 0 && free) {
            p.pose = pick(after(p.pose));
            p.until = between(12, 35);
          }
          if (speaks && loud && !p.points && random() < dt * 0.12) p.points = time + between(1, 1.8);
          if (p.points && (time > p.points || !speaks || !loud)) p.points = 0;
          p.talk = approach(p.talk, speaks && loud ? 1 : 0, dt, 0.25);
          p.whisper = approach(p.whisper, mate && !loud ? (speaks ? 1 : 0.6) : 0, dt, 0.35);
          p.mate = mate ? Math.sign(mate.z - p.z) : p.mate ?? 0;
          p.nods = loud && !speaks;
          // Whoever arrives lets their arms hang for a moment first.
          p.does = speaks && loud ? (p.points && spot ? "point" : "talk") : p.trip?.gait.style === "dos" ? "back" : p.trip || time < p.hangs ? "hang" : p.pose;
          p.aims = spot ? { x: spot.x, y: 0.05, z: spot.z } : null;
          // The eyes: the boule on its way, whoever one talks to, or the game. While someone gets ready, them above all.
          if (time > p.eyes.until) p.eyes = { at: mate ? (random() < (loud ? 0.8 : speaks ? 0.7 : 0.35) ? "mate" : "jack") : pick(over ? ["jack", "jack", "front"] : ["ring", "ring", "ring", "jack"]), until: time + (mate ? between(0.8, 2) : between(2.5, 7)) };
          const at = p.eyes.at,
            see = ball ?? (p.does === "point" ? p.aims : mate && at === "mate" ? { x: mate.x, y: 1.55, z: mate.z } : at === "ring" && !over ? { x: 0, y: 1.2, z: 0 } : at === "front" ? null : p.aims),
            looks = { yaw: 0, pitch: 0 };
          if (see && p.walks < 0.5) {
            const [x, z] = [see.x - p.x, see.z - p.z];
            looks.yaw = clamp(turned(Math.atan2(x, z) - p.yaw), -1.2, 1.2);
            looks.pitch = clamp(Math.atan2(1.6 - see.y, Math.hypot(x, z)), -0.4, 0.6);
          }
          const pace = ball ? 0.16 : 0.3;
          p.head.yaw = approach(p.head.yaw, looks.yaw, dt, pace);
          p.head.pitch = approach(p.head.pitch, looks.pitch, dt, pace);
        }
      }
      return people;
    },
  };
}
