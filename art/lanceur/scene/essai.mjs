// Le lanceur dans le vrai décor, sous plusieurs angles : ?geste=tire&t=-3,0&vues=face,profil&lieu=port&tourne=1&nom=x.png
import * as T from 'three'
import { plateau } from './plateau.mjs'
import { lanceur } from './lanceur.mjs'
const q = new URLSearchParams(location.search), get = (k, d) => q.get(k) ?? d, liste = (k, d) => get(k, d).split(',').filter(Boolean)
const geste = get('geste', 'tire'), times = liste('t', '-3').map(Number), vues = liste('vues', 'pied'), W = +get('w', 720), H = +get('h', 960), out = get('nom', 'essai.png')
const canvas = document.createElement('canvas'), planche = document.createElement('canvas')
planche.width = W * times.length; planche.height = H * vues.length
document.body.append(planche)
const p = await plateau({ canvas, lieu: get('lieu', 'port'), W, H, tourne: get('tourne', '') === '1', foule: get('foule', '1') === '1' })
const leger = get('leger', '') === '1', tout = 'peau,yeux,ombre_yeux,cils,sourcils,cheveux,meches,chaussures,chaussettes' + (leger ? ',polo,bermuda' : '')
const homme = await lanceur({ plateau: p, pieces: liste('pieces', tout), gestes: [geste], leger, base: get('base', '/data/'), ...(get('club', '') === 'fadas' ? { club: 'fadas', equipe: '#d8431a' } : {}) })
for (const n of liste('tissus', '')) await homme.brut(n)
// Pour chercher un défaut : ?sans=ombre,relief
for (const n of liste('sans', '')) for (const o of Object.values(homme.meshes)) {
  if (n === 'ombre') o.receiveShadow = false
  if (n === 'relief') o.material.normalScale?.set(0, 0)
  if (n === 'photo' && o.material.map) o.material = new T.MeshBasicMaterial({ map: o.material.map, side: T.DoubleSide })
}
const look = { kit: 0, set: 'inox', team: 0, name: '' }, b = [p.boule(look), p.boule(look)]
const cam = new T.PerspectiveCamera(30, W / H, 0.05, 300)
// Où se met la caméra : [os visé, décalage du regard, place de la caméra par rapport à lui, ouverture]
const angles = {
  pied: [null, [0, 0.86, 0], [1.6, 0.35, -3.4], 30], dos: [null, [0, 0.9, 0], [0.8, 0.6, 3.6], 30], profil: [null, [0, 0.88, 0], [3.7, 0.25, -0.1], 30], gauche: [null, [0, 0.88, 0], [-3.7, 0.25, -0.1], 30],
  bas: [null, [0, 0.5, 0], [1.7, 0.1, -2.6], 32],
  face: ['head', [0, 0.045, 0], [0.12, 0.0, -0.95], 24], trois: ['head', [0, 0.045, 0], [0.62, 0.02, -0.72], 24], trois2: ['head', [0, 0.045, 0], [-0.62, 0.02, -0.72], 24], cote: ['head', [0, 0.045, 0], [0.95, 0.02, -0.06], 24], nuque: ['head', [0, 0.02, 0], [0.45, 0.1, 0.82], 24],
  talons: ['foot_r', [0.08, 0, 0.02], [0.55, 0.35, 1.0], 26], lacets: ['ball_r', [0, 0.05, 0], [0.12, 0.42, -0.42], 26],
  oeil: ['eye_r', [0, 0, 0], [0.22, 0.01, -0.55], 9], tempe: ['head', [-0.055, 0.075, -0.04], [0.16, 0.02, -0.95], 9], oreille: ['head', [0.07, 0.04, 0], [0.9, 0.06, -0.3], 10], crane: ['head', [0, 0.1, 0], [0.45, 0.42, -0.72], 22],
  main: ['middle_01_r', [0, 0, 0], [0.42, 0.12, -0.45], 26], main2: ['middle_01_r', [0, 0, 0], [-0.4, 0.3, -0.35], 26], avant: ['lowerarm_r', [0, 0, 0], [0.8, 0.2, -0.5], 26], genou: ['calf_r', [0, 0, 0], [0.5, 0.1, -1.0], 30], pieds: ['foot_r', [0.08, 0, -0.05], [0.7, 0.35, -0.9], 26], buste: ['spine_03', [0, 0.12, 0], [0.7, 0.05, -1.6], 28], maing: ['middle_01_l', [0, 0, 0], [-0.35, -0.12, 0.45], 24], maing2: ['middle_01_l', [0, 0, 0], [-0.45, 0.05, -0.35], 24], avantg: ['lowerarm_l', [0, -0.08, 0], [-0.5, 0.1, 0.8], 24], col: ['neck_01', [0, -0.05, 0], [0.12, 0.03, -0.8], 20], manche: ['upperarm_l', [0, -0.12, 0], [0.1, 0.0, -0.9], 20], dos2: ['spine_03', [0, 0.08, 0], [-0.7, 0.15, 1.7], 30], hanche: ['pelvis', [0, 0, 0], [0.9, 0.15, 1.1], 32], hancheg: ['pelvis', [0, 0, 0], [-0.9, 0.15, 1.1], 32], giron: ['pelvis', [0, 0, -0.15], [0.25, 0.75, -0.95], 34], flanc: ['pelvis', [0, 0.05, -0.05], [1.25, 0.2, -0.45], 32], flancg: ['pelvis', [0, 0.05, -0.05], [-1.25, 0.2, -0.45], 32],
}
const attend = async () => { const fin = performance.now() + 25000; while (!p.ready() && performance.now() < fin) await new Promise((ok) => setTimeout(ok, 30)) }
await attend()
const c = planche.getContext('2d')
let cpu = 0
times.forEach((t, i) => {
  const e = homme.pose(geste, t)
  b[0].mettre(e.boule); b[1].mettre(e.boule_g)
  vues.forEach((v, j) => {
    const [os, vise, place, fov] = angles[v], h = (os ? homme.ou(os) : new T.Vector3()).add(new T.Vector3(...vise))
    cam.position.copy(h).add(new T.Vector3(...place)); cam.lookAt(h); cam.fov = fov
    const a = performance.now()
    p.dessiner(cam, 10 + t, { net: cam.position.distanceTo(h), flou: +get('flou', 0.5) })
    cpu += performance.now() - a
    c.drawImage(canvas, i * W, j * H)
  })
})
window.prises = async () => {
  const blob = await new Promise((ok) => planche.toBlob(ok))
  await fetch('/' + out, { method: 'POST', body: blob })
  const r = p.engine.info
  return `${out} ${r.render.triangles} triangles au dernier dessin`
}
window.pret = true
