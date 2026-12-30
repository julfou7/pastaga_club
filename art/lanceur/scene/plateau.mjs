// Le vrai décor du jeu, autour du lanceur : le même code que lib/court.js, sans la partie. Le lanceur est dans le rond, à
// l'origine, et lance vers -z. `tourne` : l'autre bout du terrain, comme une mène sur deux.
import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { bitmap, bouleMaterial, seeded, texture } from '/lib/boules.js'
import { candou } from '/lib/candou.js'
import { ciotat } from '/lib/ciotat.js'
import { createDust } from '/lib/dust.js'
import { ringModel, towel } from '/lib/gear.js'
import { createPeople } from '/lib/gens.js'
import { bot, lobby, start } from '/lib/game.mjs'
import { masters } from '/lib/masters.js'
import { nuit, port } from '/lib/port.js'
import { createPicture, groundOf, mirrored, shadowPaint } from '/lib/tele.js'
import { vague } from '/lib/vague.js'

const PI = Math.PI, sites = { port, nuit, candou, vague, finale: ciotat, masters }

export async function plateau({ canvas, lieu = 'port', W, H, tourne = false, rond = 'corail', foule = true, ombre = 2048 }) {
  const site = sites[lieu], engine = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true })
  engine.setClearColor(0, 0)
  engine.setPixelRatio(1)
  engine.setSize(W, H, false)
  engine.shadowMap.enabled = true
  engine.shadowMap.type = T.PCFShadowMap
  engine.autoClear = false
  const scene = new T.Scene(), arena = new T.Group(), redraw = () => {}
  scene.add(arena)
  const material = (color, opts = {}) => new T.MeshStandardMaterial({ color, ...opts }), plain = (color, opts = {}) => new T.MeshBasicMaterial({ color, ...opts })
  const plane = new T.PlaneGeometry(1, 1), cube = new T.BoxGeometry(1, 1, 1), fixed = []
  const make = (geometry, m, x, y, z, parent = arena) => { const o = new T.Mesh(geometry, m); parent.add(o); o.position.set(x, y, -z); return o }
  const box = (x, y, z, w, h, d, m, rot = 0) => { const o = make(cube, m, x, y, z); o.scale.set(w, h, d); o.rotation.z = rot; fixed.push(o); return o }
  const tube = (x, y, z, top, bottom, h, m, seg = 12) => { const o = make(new T.CylinderGeometry(top, bottom, h, seg), m, x, y, z); fixed.push(o); return o }
  const ground = (x, z, w, d, m, alt = 0.003, parent = arena) => { const o = make(plane, m, x, alt, z, parent); o.rotation.x = -PI / 2; o.scale.set(w, d, 1); return o }
  const suns = new T.Group()
  site.lights(suns)
  scene.add(suns)
  const scenery = site.build({ make, box, tube, ground, material, plain, fixed, arena, plane, texture, bitmap, seeded, redraw, engine, high: true })
  const fans = createPeople(site, redraw, engine)
  if (foule) arena.add(fans.mesh)
  arena.add(towel(site.towel))
  const batches = new Map()
  for (const o of fixed) {
    o.updateMatrix()
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    geo.applyMatrix4(o.matrix); o.removeFromParent()
    batches.set(o.material, [...(batches.get(o.material) ?? []), geo])
  }
  batches.forEach((v, m) => make(mergeGeometries(v), m, 0, 0, 0))
  const air = createDust(lieu, scene, arena), picture = createPicture(engine, site.night)
  picture.resize(W, H, 1)
  const envCanvas = bitmap(1024, 512, site.sky), env = texture(envCanvas)
  env.mapping = T.EquirectangularReflectionMapping
  let reflet = !site.reflect
  site.reflect?.(envCanvas, env, () => (reflet = true))
  // Une mène sur deux, tout le décor a tourné autour des joueurs
  arena.rotation.y = suns.rotation.y = tourne ? PI : 0
  arena.position.set(0, 0, tourne ? -15 : 0)
  arena.updateMatrixWorld()
  const drift = (site.sun ?? [-0.68, -0.46]).map((v) => (tourne ? -v : v)), turn = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), arena.rotation.y)
  const daylight = { ground: { value: fans.light.ground }, corner: { value: fans.light.corner }, gap: { value: fans.light.gap }, court: { value: new T.Matrix4().copy(arena.matrixWorld).invert() }, sunWay: { value: new T.Vector3(-drift[0], 1, drift[1]).normalize() } }
  const earth = scenery.court ? groundOf(scenery.court) : null
  earth?.uniforms.toCourt.value.copy(daylight.court.value)
  const lamps = suns.children.filter((l) => l.isDirectionalLight), all = lamps.reduce((a, l) => a + l.intensity, 0), share = lamps.map((l) => 0.72 * l.intensity / all)
  // Le soleil du jeu porte aussi l'ombre du lanceur, sur lui-même et sur le sol
  const cadre = 1.25
  lamps.slice(0, site.night ? 3 : 1).forEach((l) => {
    const mid = new T.Vector3(0, 0.8, 0)
    l.position.add(mid); l.target.position.copy(mid)
    suns.add(l.target)
    l.castShadow = true
    l.shadow.mapSize.set(ombre, ombre)
    Object.assign(l.shadow.camera, { left: -cadre, right: cadre, bottom: -cadre, top: cadre, near: 1, far: 22 })
    l.shadow.bias = -0.0005; l.shadow.normalBias = 0.009; l.shadow.radius = 1.6
  })
  suns.updateMatrixWorld(true)
  const sol = new T.ShadowMaterial({ transparent: true, depthWrite: false })
  sol.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, daylight)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSpot;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvSpot = (modelMatrix * vec4(position, 1.0)).xyz;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSpot;\nuniform sampler2D ground; uniform vec3 corner; uniform vec2 gap; uniform mat4 court;')
      .replace('gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );', `
        vec3 foot = (court * vec4(vSpot, 1.0)).xyz;
        float open = smoothstep(gap.x * 0.75, gap.y * 0.9, dot(texture2D(ground, (vec2(foot.x, -foot.z) + corner.xy) / corner.z).rgb, vec3(0.34)));
        float dark = 1.0 - getShadowMask();
        gl_FragColor = vec4(0.075, 0.046, 0.04, dark * (0.1 + 0.56 * open) * (1.0 - smoothstep(2.6, 3.4, length(vSpot.xz))));`)
  }
  const tapis = new T.Mesh(new T.PlaneGeometry(7, 7).rotateX(-PI / 2), sol)
  tapis.position.y = 0.004; tapis.receiveShadow = true; tapis.renderOrder = -1
  scene.add(tapis)
  // Le rond, posé par terre
  if (rond !== null) {
    const hoop = ringModel(rond)
    hoop.rotation.x = -PI / 2; hoop.position.y = 0.006
    hoop.traverse((o) => { o.castShadow = o.receiveShadow = true })
    scene.add(hoop)
  }
  const sphere = new T.SphereGeometry(1, 64, 44), skins = new Map()
  const drop = plain('#ffffff', { transparent: true, depthWrite: false, map: texture(bitmap(96, 96, (c) => { const g = c.createRadialGradient(48, 48, 1, 48, 48, 48); g.addColorStop(0, '#261626c9'); g.addColorStop(0.55, '#1c102995'); g.addColorStop(1, '#25161e00'); c.fillStyle = g; c.fillRect(0, 0, 96, 96) })) })
  // Une boule du jeu. `mettre(place, tour)` : la bouge, avec son ombre.
  function boule(look, r = 0.037) {
    const key = JSON.stringify(look)
    if (!skins.has(key)) { const m = bouleMaterial(look, env, 1024, daylight); m.envMapRotation.y = arena.rotation.y; skins.set(key, earth && look.kit !== 3 ? mirrored(m, earth) : m) }
    const o = new T.Mesh(sphere, skins.get(key)), s = new T.Mesh(plane, earth ? shadowPaint(earth, lamps, share) : drop)
    o.scale.setScalar(r); o.castShadow = true
    s.rotation.x = -PI / 2; s.renderOrder = -1
    scene.add(o, s)
    return { o, r, mettre(p, q) {
      o.position.copy(p)
      if (q) o.quaternion.copy(q)
      const wide = 9 * r + 3.6 * p.y
      s.visible = p.y < 1.2
      s.position.set(p.x, 0.005, p.z); s.scale.set(wide, wide, 1)
      const u = s.material.uniforms
      if (u) { u.heart.value.set(p.x, p.y, p.z, r); lamps.forEach((l, k) => u.ways.value[k].copy(l.position).sub(l.target.position).applyQuaternion(turn).normalize()) }
    } }
  }
  const g = lobby(1, lieu)
  g.players[0] = { ...bot(0), name: 'Julian' }; g.players[1] = { ...bot(1), name: 'Marius' }
  start(g, 0)
  const cible = new T.Vector3()
  return {
    engine, scene, arena, env, daylight, site, earth, lamps, boule, tourne, g, air,
    ready: () => (scenery.ready?.() ?? true) && (!foule || fans.ready()) && reflet,
    // Le ciel et ce qui brille, pour les matières du lanceur
    tour: arena.rotation.y,
    // Après un dessin fait ailleurs, comme les ombres d'un joueur : revient à l'image en cours
    reprendre() { picture.begin(); engine.setViewport(0, 0, W, H) },
    dessiner(cam, time, { flou = 0.5, net = 3, regarde = [0, 0, -7], etat = {}, avant } = {}) {
      const crowd = { time, now: time, calm: false, plan: false, rolling: false, target: { x: regarde[0], z: -regarde[2] }, age: 9, heat: 1, entry: 1, gauging: false, wide: false, aim: 0, ...etat }
      cam.updateProjectionMatrix(); cam.updateMatrixWorld()
      scenery.update?.({ g, rolling: crowd.rolling, time, calm: false, plan: false, mood: crowd, turned: tourne, eye: cam.position, now: time, gauging: false, entry: 1, wide: false, aim: 0 })
      air.update({ ...crowd, turned: tourne })
      const { x, z } = crowd.target
      if (foule) fans.update(cam, tourne ? { ...crowd, target: { x: -x, z: 15 - z } } : crowd)
      picture.begin()
      engine.setViewport(0, 0, W, H)
      engine.clear()
      engine.render(scene, cam)
      avant?.()
      picture.seen(cam)
      picture.end(cam, [null, null], flou, net, time)
    },
    cible,
  }
}
