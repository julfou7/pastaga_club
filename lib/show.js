// The show of the Pastaga Masters: the hall in the dark before the game, moving beams, phones that light up in the
// stands, and what the floor displays between two boules. See docs/MISE-EN-SCENE.md.
import { isLaidOut } from "./solo.mjs";
import { fmtM, isLive, sideName } from "./game.mjs";
import { chances } from "./odds.mjs";
import { isShot } from "./physics.mjs";
import { headline, retake } from "./stakes.mjs";
import * as T from "three";

const PI = Math.PI,
  mix = (a, b, k) => a + (b - a) * k,
  ramp = (from, to, v) => {
    const k = Math.min(1, Math.max(0, (v - from) / (to - from)));
    return k * k * (3 - 2 * k);
  };
export const team = ["#1598fa", "#ff5924"];

// What is left of each colour when `v` of the light is, as shown on a screen. The dark is blue, never grey.
export const dusk = (v) => [v * mix(0.72, 1, v), v * mix(0.86, 1, v), Math.min(1, v * mix(1.25, 1, v))];
// Darkens everything drawn before it, whatever its material. What must keep shining is drawn after.
export function curtain(fine) {
  const level = { value: new T.Color(1, 1, 1) },
    mesh = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        uniforms: { level },
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: T.CustomBlending,
        blendSrc: T.ZeroFactor,
        blendDst: T.SrcColorFactor,
        vertexShader: "void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }",
        fragmentShader: "uniform vec3 level;\nvoid main() { gl_FragColor = vec4(level, 1.0); }",
      }),
    );
  mesh.frustumCulled = false;
  mesh.renderOrder = 50;
  mesh.visible = false;
  // The high picture still holds light, the usual one already holds colours of the screen.
  const at = (v) => (fine ? v ** 2.2 : v);
  return {
    mesh,
    set(v) {
      mesh.visible = v < 0.995;
      level.value.setRGB(...dusk(v).map(at));
    },
  };
}

// Beams that turn, each with its pool of light on the floor.
export function beams(lamps, pool, fine) {
  const group = new T.Group(),
    down = new T.Vector3(0, -1, 0),
    way = new T.Vector3(),
    cone = new T.CylinderGeometry(0.1, 1, 1, 28, 1, true).translate(0, -0.5, 0),
    disc = new T.PlaneGeometry(1, 1).rotateX(-PI / 2),
    list = lamps.map((from) => {
      const color = { value: new T.Color() },
        light = new T.Mesh(
          cone,
          new T.ShaderMaterial({
            uniforms: { color },
            transparent: true,
            depthWrite: false,
            side: T.DoubleSide,
            blending: T.AdditiveBlending,
            vertexShader: `varying float down;
              varying vec3 out1, toEye;
              void main() {
                vec4 p = modelViewMatrix * vec4(position, 1.0);
                down = 1.0 - uv.y;
                out1 = normalMatrix * normal;
                toEye = -p.xyz;
                gl_Position = projectionMatrix * p;
              }`,
            fragmentShader: `uniform vec3 color;
              varying float down;
              varying vec3 out1, toEye;
              void main() {
                float edge = abs(dot(normalize(out1), normalize(toEye)));
                gl_FragColor = vec4(color * pow(min(edge, 1.0), 2.2) * mix(1.0, 0.18, clamp(down, 0.0, 1.0)), 1.0);
              }`,
          }),
        ),
        spot = new T.Mesh(disc, new T.MeshBasicMaterial({ map: pool, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
      light.renderOrder = spot.renderOrder = 52;
      light.frustumCulled = false;
      light.position.copy(from);
      group.add(light, spot);
      return { from, light, spot, color };
    });
  group.visible = false;
  return {
    group,
    // `aim(i)`: where the beam goes on the floor, [x, z], and its colour. `force`, from 0 to 1.
    // `pools`: less on a floor already lit, or it burns to white.
    set(force, aim, pools = 1) {
      group.visible = force > 0.01;
      if (!group.visible) return;
      list.forEach(({ from, light, spot, color }, i) => {
        const { x, z, ink, share = 1 } = aim(i);
        way.set(x, 0, -z).sub(from);
        const long = way.length(),
          wide = 0.085 * long;
        light.quaternion.setFromUnitVectors(down, way.normalize());
        light.scale.set(wide, long, wide);
        color.value.set(ink).multiplyScalar((fine ? 0.24 : 0.36) * force * share);
        spot.position.set(x, 0.03, -z);
        spot.scale.set(4.4 * wide, 1, 4.4 * wide);
        spot.material.color.set(ink).multiplyScalar(0.8 * force * share * pools);
      });
    },
  };
}

// Phones held up in the stands. `seats`: { x, y, z } in the frame of the scene.
export function phones(seats, few) {
  const g = new T.BufferGeometry(),
    chance = (i) => { const v = Math.sin((i + 1) * 78.233) * 43758.5453; return v - Math.floor(v); },
    on = seats.filter((_, i) => chance(i) < (few ? 0.3 : 0.45)),
    force = { value: 0 },
    time = { value: 0 },
    // In pixels, for a light seen at one metre.
    size = { value: 60 };
  g.setAttribute("position", new T.Float32BufferAttribute(on.flatMap((p) => [p.x, p.y, p.z]), 3));
  g.setAttribute("own", new T.Float32BufferAttribute(on.map((_, i) => chance(i + 999)), 1));
  const mesh = new T.Points(
    g,
    new T.ShaderMaterial({
      uniforms: { force, time, size },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `attribute float own;
        uniform float force, time, size;
        varying float lit;
        void main() {
          vec3 p = position + vec3(0.07 * sin(time * (0.8 + own) + 40.0 * own), 0.03 * sin(time + 60.0 * own), 0.0);
          vec4 eye = modelViewMatrix * vec4(p, 1.0);
          // They do not all come on together.
          lit = smoothstep(own * 0.7, own * 0.7 + 0.3, force) * (0.75 + 0.25 * sin(time * 1.7 + 90.0 * own));
          gl_PointSize = clamp(size / -eye.z, 2.0, 16.0);
          gl_Position = projectionMatrix * eye;
        }`,
      fragmentShader: `varying float lit;
        void main() {
          float r = 2.0 * length(gl_PointCoord - 0.5);
          gl_FragColor = vec4(vec3(0.86, 0.94, 1.0) * lit * (smoothstep(0.45, 0.1, r) + 0.28 * pow(max(0.0, 1.0 - r), 2.0)), 1.0);
        }`,
    }),
  );
  mesh.renderOrder = 53;
  mesh.frustumCulled = false;
  mesh.visible = false;
  return {
    mesh,
    set(v, now, tall) {
      mesh.visible = v > 0.01;
      force.value = v;
      time.value = now % 1000;
      size.value = tall * 0.14;
    },
  };
}

// The floor of light: from `near` to `far` in front of the ring, and half its width, in metres.
export const video = { near: 0.9, far: 5.5, half: 1.75 };
// The part of it that shows: [left, top, right, bottom], from 0 to 1, read from the ring. The whole floor when nobody is in
// the way. On a wide screen, what is over the head of the one who crouches. Else a card right beside him: he hides the
// middle when he stands, and a phone covers the left with its magnifier.
export const plates = { whole: [0.02, 0.015, 0.98, 0.985], above: [0.02, 0.015, 0.98, 0.555], right: [0.655, 0.015, 1, 0.77], left: [0, 0.015, 0.345, 0.77] };
// The furthest a card on the right goes with him, to stay on the court, and how much closer to him it may then be.
const reach = { most: 0.75, closer: 0.2 };
// Which one, and how far the floor goes from the middle of the court, in metres. `ring`: { narrow } while someone is in the
// ring, null otherwise. `low`: he crouches. `across`: where he is over the floor. No plate at all where a phone has no room.
export function plateFor(ring, low, across) {
  if (!ring) return { plate: "whole", x: 0 };
  if (low && !ring.narrow) return { plate: "above", x: 0 };
  if (across <= reach.most + reach.closer) return { plate: "right", x: Math.min(across, reach.most) };
  return { plate: low ? null : "left", x: across };
}

const percent = (v) => Math.round(100 * v) + " %";
// What the floor says once everything has stopped, or null. It never says anything of the throw to come: the shots
// are those already played, and the chances only change between two mènes. `brief`: the last line, when room is short.
export function floorNews(g) {
  if (g.tir || isLaidOut(g) || g.kid) return null;
  const names = [0, 1].map((t) => sideName(g, t).toUpperCase()),
    { last, result } = g;
  if (g.phase === "won") return { kind: "words", big: "VICTOIRE", small: names[g.lead], ink: team[g.lead] };
  if (g.phase === "end" || (g.phase === "jack" && !last?.fault && g.round > 1))
    return { kind: "chances", names, share: chances(g), ...(g.phase === "end" && result?.n > 0 && { gain: `+${result.n}`, ink: team[result.team] }) };
  if (!isLive(g) || g.phase !== "play" || !last) return null;
  if (last.call === "carreau") return { kind: "words", big: "CARREAU !", small: g.players[last.actor]?.name.toUpperCase(), ink: team[last.actor % 2] };
  const taken = retake(g);
  if (taken) return { kind: "words", big: "POINT REPRIS", small: taken.name.toUpperCase(), ink: team[taken.team] };
  if (headline(g)) return { kind: "words", big: headline(g), small: names[g.turn % 2], ink: "#f4d23e" };
  const deeds = g.players[last.actor]?.bot ? g.botDeeds?.[last.actor] : g.deeds?.[last.actor],
    name = g.players[last.actor]?.name.toUpperCase();
  if (isShot(last.aim.style)) {
    if (!deeds?.shots) return null;
    const hits = deeds.hits ?? 0;
    return { kind: "figure", label: "AU TIR", name, big: percent(hits / deeds.shots), small: `${hits} sur ${deeds.shots}`, ink: team[last.actor % 2] };
  }
  // Now and then: one pointed boule out of three, once there is an average to show.
  if (deeds?.points > 1 && deeds.points % 3 === 2) return { kind: "figure", label: "AU POINT", name, big: fmtM(deeds.gap / deeds.points / 1000), small: "du cochonnet en moyenne", brief: "en moyenne", ink: team[last.actor % 2] };
  return null;
}
export { mix, percent, ramp };
