// Paints the marks of lib/marks.mjs on the skin of lib/lanceur.js. Apart from them, and not a .mjs: the build puts unbreakable
// spaces before the "?" and ":" of the texts it finds there (scripts/vite/french-spaces.mjs), and a shader would not survive.
const kinds = { ink: 1, plaster: 2, scar: 3, mole: 4 };
// The settings of the shader, as `uniforms` wants them, and what writes them.
export const markSettings = (T) => ({
  marks: { value: null },
  // 0 for whoever has none: nothing below is read. -1 for someone drawn the other way round (left-handed), so that no mark changes sides.
  marked: { value: 0 },
  turned: { value: 1 },
  spots: { value: new T.Vector3() },
  tanned: { value: new T.Vector2() },
  stampAt: { value: [new T.Vector4(), new T.Vector4()] },
  stampTo: { value: [new T.Vector4(), new T.Vector4()] },
  stampIs: { value: [new T.Vector4(), new T.Vector4()] },
});
export function mark(settings, look) {
  settings.marked.value = look && settings.marks.value ? 1 : 0;
  if (!look) return;
  settings.spots.value.set(look.freckles, look.lines, look.red);
  settings.tanned.value.set(look.shirt, look.shades);
  look.stamps.forEach((s, i) => {
    settings.stampIs.value[i].set(s ? kinds[s.kind] : 0, s?.cell ?? 0, s?.layer ?? 0, 0);
    if (!s) return;
    settings.stampAt.value[i].set(...s.at, s.side, 0);
    settings.stampTo.value[i].set(...s.to.map((v) => v / s.wide));
  });
}
export const markHead = `
  uniform sampler2D marks;
  uniform float marked, turned;
  uniform vec3 spots;
  uniform vec2 tanned;
  uniform vec4 stampAt[2], stampTo[2], stampIs[2];
  varying float vSide;
  // How much of the drawing \`i\` is here: its layer, then the next one, which holds its details.
  vec2 stampOf(int i, vec2 uv) {
    vec4 at = stampAt[i], is = stampIs[i];
    float flip = turned * (at.z == 0.0 ? 1.0 : at.z);
    vec2 d = (at.z == 0.0 && turned < 0.0 ? vec2(1.0 - uv.x, uv.y) : uv) - at.xy;
    vec2 q = vec2(dot(stampTo[i].xy, d) * (at.z == 0.0 ? 1.0 : flip), dot(stampTo[i].zw, d));
    float here = step(max(abs(q.x), abs(q.y)), 0.49) * (at.z == 0.0 ? 1.0 : step(0.0, vSide * at.z * turned));
    vec3 seen = texture2D(marks, vec2(0.4004 + 0.2002 * (is.y + 0.5 + clamp(q.x, -0.49, 0.49)), 0.2002 * (0.5 + clamp(q.y, -0.49, 0.49)))).rgb;
    if (is.x == ${kinds.mole}.0) return vec2(1.0 - smoothstep(0.32, 0.5, length(q)), 0.0);
    return here * (is.z < 0.5 ? seen.rg : is.z < 1.5 ? seen.gb : seen.br);
  }`;
// Under the hair, then over it.
export const markUnder = `
  vec2 stamp0 = vec2(0.0), stamp1 = vec2(0.0);
  if (marked > 0.5) {
    vec3 face = texture2D(marks, vMapUv).rgb, day = texture2D(marks, vMapUv * 0.4004).rgb;
    stamp0 = stampOf(0, vMapUv);
    stamp1 = stampOf(1, vMapUv);
    if (vMapUv.y < 0.404) face = vec3(0.0, 0.5, 0.0);
    // What the sun reaches is darker and warmer, what the shirt or the glasses hide stays pale.
    float shade = max(tanned.x * (1.0 - day.r), tanned.y * day.g);
    diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(0.84, 0.70, 0.57), vec3(1.18, 1.17, 1.16), shade), max(tanned.x, tanned.y));
    diffuseColor.rgb *= mix(vec3(1.0), vec3(1.10, 0.62, 0.58), 0.8 * face.b * spots.z);
    diffuseColor.rgb *= mix(vec3(1.0), vec3(0.60, 0.40, 0.29), min(1.0, face.r * spots.x));
    float line = (face.g - 0.5) * 2.0 * spots.y;
    diffuseColor.rgb *= vec3(1.0) + (line < 0.0 ? line * vec3(0.42, 0.52, 0.56) : vec3(0.30 * line));
    if (stampIs[0].x == ${kinds.mole}.0) diffuseColor.rgb *= mix(vec3(1.0), vec3(0.30, 0.20, 0.17), stamp0.x);
    // A scar is paler than the skin, and pink on its edges.
    if (stampIs[0].x == ${kinds.scar}.0) diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.70, 0.30, 0.30) + vec3(0.10, 0.04, 0.04), 1.0 * max(stamp0.x, 0.6 * stamp0.y));
    // The ink is under the skin: some of it still shows.
    if (stampIs[1].x == ${kinds.ink}.0) diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.20, 0.27, 0.30), 0.9 * stamp1.x);
  }`;
export const markOver = `
  if (marked > 0.5 && stampIs[0].x == ${kinds.plaster}.0) diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.56, 0.27, 0.13), vec3(0.88, 0.72, 0.55), stamp0.y), smoothstep(0.3, 0.7, stamp0.x));`;
