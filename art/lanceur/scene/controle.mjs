// Contrôle des gestes : une planche d'images du corps nu, sous l'angle demandé.
import * as THREE from 'three'
import { read, Squelette } from './lire.mjs'
const q = new URLSearchParams(location.search), get = (k, d) => q.get(k) ?? d
const geste = get('geste', 'tire'), times = get('t', '-6,-3.4,-1.4,-0.6,-0.2,0,0.15,0.4').split(',').map(Number), vues = get('vues', 'droite,avant').split(',')
const W = +get('w', 300), H = +get('h', 420), out = get('nom', 'planche.png')
// place de la caméra, puis hauteur regardée
const views = { droite: [-4.6, 0.95, 0.1, 0.9], gauche: [4.6, 0.95, 0.1, 0.9], avant: [0.35, 1.0, 4.6, 0.9], trois: [-2.7, 1.25, 3.6, 0.85], dos: [0.4, 1.4, -4.6, 0.9], haut: [-0.3, 5, 0.6, 0.8] }
const pres = { main: ['middle_01_r', [-0.75, 0.12, 0.45], 26], main2: ['middle_01_r', [0.5, 0.1, 0.7], 26], main3: ['middle_01_r', [-0.2, -0.6, 0.6], 26], visage: ['head', [-0.45, 0.09, 1.2], 20], profil: ['head', [-1.3, 0.09, 0.1], 20] }
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
renderer.setSize(W * times.length, H * vues.length)
document.body.append(renderer.domElement)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap
const scene = new THREE.Scene()
scene.background = new THREE.Color('#9aa6ae')
scene.add(new THREE.HemisphereLight('#e4efff', '#b09070', 1.6))
const sun = new THREE.DirectionalLight('#fff0d8', 2.6)
sun.position.set(-3, 5, 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048)
Object.assign(sun.shadow.camera, { left: -2, bottom: -2, right: 2, top: 2 })
scene.add(sun)
const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#c9b08a', roughness: 1 }))
ground.receiveShadow = true
const grid = new THREE.GridHelper(4, 16, '#777766', '#aa9988'), ring = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.012, 8, 60).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#c0392b' }))
grid.position.y = 0.002; ring.position.y = 0.01
scene.add(ground, grid, ring)

const [corps, g] = await Promise.all([read('/data/corps.bin'), read(`/data/${geste}.bin`)])
const sq = new Squelette(corps.noms, corps.repos), geo = new THREE.BufferGeometry()
geo.setAttribute('position', new THREE.BufferAttribute(corps.points, 3))
geo.setAttribute('skinIndex', new THREE.BufferAttribute(corps.os, 4))
geo.setAttribute('skinWeight', new THREE.BufferAttribute(corps.poids, 4))
geo.setIndex(new THREE.BufferAttribute(corps.faces, 1))
geo.computeVertexNormals()
const body = new THREE.SkinnedMesh(geo, new THREE.MeshStandardMaterial({ color: '#d8a27e', roughness: 0.75 }))
body.castShadow = body.receiveShadow = true
body.frustumCulled = false
body.bind(sq.skeleton, new THREE.Matrix4())
scene.add(body)
const steel = new THREE.MeshStandardMaterial({ color: '#8d9399', roughness: 0.35, metalness: 0.6 })
const balls = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.037, 32, 20), steel); m.castShadow = true; scene.add(m); return m })
// Les vêtements simulés, image par image : ?habits=polo,bermuda
const tints = { polo: '#1d5fb0', bermuda: '#c8b48c' }
const habits = await Promise.all(get('habits', '').split(',').filter(Boolean).map(async (nom) => {
  const h = await read(`/data/${nom}_${geste}.bin`), geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(h.n * 3), 3)); geo.setIndex(new THREE.BufferAttribute(h.faces, 1))
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: tints[nom], roughness: 0.9, side: THREE.DoubleSide }))
  m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m)
  return (t) => { const i = Math.min(h.images.length / h.n / 3 - 1, Math.max(0, Math.round((t - g.t[0]) * h.ips))); geo.attributes.position.array.set(h.images.subarray(i * h.n * 3, (i + 1) * h.n * 3)); geo.attributes.position.needsUpdate = true; geo.computeVertexNormals() }
}))
const cam = new THREE.PerspectiveCamera(24, W / H, 0.05, 60)
renderer.setScissorTest(true)
times.forEach((t, i) => {
  const k = sq.pose(g, t), at = (n) => new THREE.Vector3().fromArray(g.places, (k * corps.noms.length + corps.noms.indexOf(n)) * 3)
  habits.forEach((f) => f(t))
  balls[0].position.fromArray(g.boule, k * 3)
  balls[1].position.fromArray(g.boule_g, k * 3)
  vues.forEach((v, j) => {
    if (pres[v]) {
      const [bone, from, fov] = pres[v], h = at(bone)
      if (bone === 'head') h.y += 0.07
      cam.position.copy(h).add(new THREE.Vector3(...from)); cam.lookAt(h); cam.fov = fov
    } else { const [x, y, z, h] = views[v]; cam.position.set(x, y, z); cam.lookAt(0, h, 0); cam.fov = 24 }
    cam.updateProjectionMatrix()
    const y = (vues.length - 1 - j) * H
    renderer.setViewport(i * W, y, W, H); renderer.setScissor(i * W, y, W, H)
    renderer.render(scene, cam)
  })
})
window.prises = async () => {
  const b = await new Promise((ok) => renderer.domElement.toBlob(ok))
  await fetch('/' + out, { method: 'POST', body: b })
  const gl = renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info')
  return out + ' ' + (e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : '')
}
window.pret = true
