// Ce que coûte le lanceur à l'image : le même plan, à la taille du téléphone, avec et sans lui.
// node serveur.mjs 'cout.html' dossier 1440 3120
import * as T from 'three'
import { plateau } from './plateau.mjs'
import { lanceur } from './lanceur.mjs'

const q = new URLSearchParams(location.search), W = +(q.get('w') ?? 1440), H = +(q.get('h') ?? 3120)
const canvas = document.createElement('canvas')
document.body.append(canvas)
const p = await plateau({ canvas, lieu: q.get('lieu') ?? 'port', W, H })
const avant = { ...p.engine.info.memory }, debut = performance.now()
const homme = await lanceur({ plateau: p, pieces: 'peau,yeux,dents,ombre_yeux,cils,sourcils,cheveux,meches,chaussures,chaussettes,polo,bermuda'.split(','), leger: true, base: '/leger/', ciel: 0.7, percee: 0.3 })
const charge = performance.now() - debut
const gl = p.engine.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2')
const cam = new T.PerspectiveCamera(34, W / H, 0.05, 300)
cam.position.set(1.1, 1.3, 3.1); cam.lookAt(0, 0.95, -0.4)
const fin = performance.now() + 25000
while (!p.ready() && performance.now() < fin) await new Promise((ok) => setTimeout(ok, 30))
const attends = () => new Promise((ok) => setTimeout(ok, 0)), milieu = (a) => a.sort((x, y) => x - y)[a.length >> 1]

async function mesure(la, ombre) {
  homme.group.visible = la
  p.lamps.forEach((l) => { if (l.shadow.map || l.castShadow) l.castShadow = ombre })
  const gpu = [], cpu = [], dessins = []
  for (let i = 0; i < 90; i++) {
    const t = -1.9 + (i % 60) / 24, r = ext && gl.createQuery()
    const a = performance.now()
    if (la) homme.pose('tire', t)
    p.engine.info.autoReset = false; p.engine.info.reset()
    if (ext) gl.beginQuery(ext.TIME_ELAPSED_EXT, r)
    p.dessiner(cam, 10 + i / 120, { net: 3, flou: 0.5 })
    if (ext) gl.endQuery(ext.TIME_ELAPSED_EXT)
    cpu.push(performance.now() - a)
    dessins.push([p.engine.info.render.calls, p.engine.info.render.triangles])
    gl.flush()
    if (ext) {
      while (!gl.getQueryParameter(r, gl.QUERY_RESULT_AVAILABLE)) await attends()
      if (i > 20 && !gl.getParameter(ext.GPU_DISJOINT_EXT)) gpu.push(gl.getQueryParameter(r, gl.QUERY_RESULT) / 1e6)
      gl.deleteQuery(r)
    }
  }
  return { gpu: gpu.length ? +milieu(gpu).toFixed(2) : null, cpu: +milieu(cpu.slice(20)).toFixed(2), dessins: dessins.at(-1)[0], triangles: dessins.at(-1)[1] }
}
window.prises = async () => {
  const carte = gl.getExtension('WEBGL_debug_renderer_info'), tours = []
  await mesure(true, true)
  for (let i = 0; i < 3; i++) tours.push({ sans: await mesure(false, false), avec: await mesure(true, true) })
  const m = (k, c) => milieu(tours.map((t) => t[k][c]))
  // Le calcul du geste seul, sans dessin
  const a = performance.now()
  for (let i = 0; i < 2000; i++) homme.pose('tire', -6 + (i % 1100) / 100)
  const pose = (performance.now() - a) / 2000
  return JSON.stringify({ carte: carte && gl.getParameter(carte.UNMASKED_RENDERER_WEBGL), taille: [W, H], chargement_ms: Math.round(charge), sans: { gpu: m('sans', 'gpu'), cpu: m('sans', 'cpu'), dessins: m('sans', 'dessins'), triangles: m('sans', 'triangles') }, avec: { gpu: m('avec', 'gpu'), cpu: m('avec', 'cpu'), dessins: m('avec', 'dessins'), triangles: m('avec', 'triangles') }, geste_ms: +pose.toFixed(3), images_en_memoire: p.engine.info.memory.textures - avant.textures, formes: p.engine.info.memory.geometries - avant.geometries }, null, 1)
}
window.pret = true
