// Le petit film du lanceur, dans le vrai Vieux-Port, avec la version légère. Tout est calculé à partir du numéro de l'image.
// ?de=0&a=120 : les images à prendre. ?pas=30 : une vignette toutes les 30 images, sur une seule planche (?nom=).
// Il pointe à un bout du terrain (?tourne=1) et tire à l'autre : une page ne prend que les plans de son bout.
import * as T from 'three'
import { plateau } from './plateau.mjs'
import { lanceur } from './lanceur.mjs'

const q = new URLSearchParams(location.search), get = (k, d) => q.get(k) ?? d, W = +get('w', 1080), H = +get('h', 1920), IPS = 60, R = 0.037, G = 9.81
const canvas = document.createElement('canvas')
document.body.append(canvas)
const CIGALES = { club: 'cigales', equipe: '#0d62bf' }, FADAS = { club: 'fadas', equipe: '#d8431a' }
const p = await plateau({ canvas, lieu: get('lieu', 'port'), W, H, tourne: get('tourne', '') === '1' })
const homme = await lanceur({ plateau: p, pieces: 'peau,yeux,dents,ombre_yeux,cils,sourcils,cheveux,meches,chaussures,chaussettes,polo,bermuda'.split(','), leger: true, base: get('base', '/leger/'), ciel: +get('ciel', 0.7), percee: +get('percee', 0.3), ...CIGALES })
const v3 = (...a) => new T.Vector3(...a), borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), doux = (a, b, x) => { const k = borne((x - a) / (b - a)); return k * k * (3 - 2 * k) }
const mix = (a, b, k) => a + (b - a) * k, X = v3(1, 0, 0), HAUT = v3(0, 1, 0)

// ---- Le temps : une allure par morceaux, [seconde du plan, vitesse], et l'heure du geste qui en découle
function allure(debut, ...cles) {
  return (u) => {
    let t = debut + Math.min(0, u) * cles[0][1]
    for (let i = 0; i < cles.length; i++) {
      const [a, va] = cles[i], [b, vb] = cles[i + 1] ?? [Infinity, va], x = Math.min(u, b) - a
      if (x <= 0) break
      t += va * x + (Number.isFinite(b) ? (vb - va) * x * x / (2 * (b - a)) : 0)
    }
    return t
  }
}

// ---- Les boules : dans la main, en l'air, puis au sol
const mainD = homme.sq.noms.indexOf('hand_r'), mainG = homme.sq.noms.indexOf('hand_l')
function orientation(i) { const a = v3(), b = new T.Quaternion(), c = v3(); homme.sq.bones[i].matrixWorld.decompose(a, b, c); return homme.group.quaternion.clone().multiply(b) }
// Le vol, retrouvé à partir du geste : départ et vitesse
function depart(geste) {
  const a = homme.pose(geste, 0.1).boule.clone(), b = homme.pose(geste, 0.3).boule.clone()
  const v = b.clone().sub(a).divideScalar(0.2); v.y += G * 0.2  // la vitesse à 0,2 s est la moyenne ; on revient au départ
  const p0 = a.clone().addScaledVector(v, -0.1); p0.y += G * 0.005
  homme.pose(geste, 0)
  return { p0, v, q: orientation(mainD) }
}
const enVol = ({ p0, v }, t) => v3(p0.x + v.x * t, p0.y + v.y * t - G / 2 * t * t, p0.z + v.z * t)
// Suit une boule au sol à petits pas : bonds de plus en plus bas, puis elle roule et s'arrête. `frein` en m/s².
function chemin(p0, v0, q0, { rebond = 0.16, garde = 0.62, frein, duree = 6, vrille = 0 }) {
  const pas = 1 / 480, n = Math.ceil(duree / pas), out = [], p_ = p0.clone(), v = v0.clone(), o = q0.clone(), dq = new T.Quaternion(), axe = v3()
  let roule = false, w = vrille
  for (let i = 0; i <= n; i++) {
    out.push([p_.x, p_.y, p_.z, o.x, o.y, o.z, o.w])
    const vite = Math.hypot(v.x, v.z)
    if (!roule) {
      v.y -= G * pas
      p_.addScaledVector(v, pas)
      if (p_.y < R && v.y < 0) {
        p_.y = R
        const chute = -v.y
        v.y = chute * rebond; v.x *= garde; v.z *= garde; garde = 0.9
        w = -Math.hypot(v.x, v.z) / R
        if (v.y < 0.22) { roule = true; v.y = 0 }
      }
    } else {
      const reste = Math.max(0, vite - frein * pas)
      if (vite > 0) { v.x *= reste / vite; v.z *= reste / vite }
      p_.x += v.x * pas; p_.z += v.z * pas
      // Les graviers la font trembler, de moins en moins
      const loin = p_.z * 1000
      p_.y = R + 0.0011 * Math.min(1, reste) * (Math.sin(loin * 0.071) + 0.7 * Math.sin(loin * 0.173 + 1.3) + 0.5 * Math.sin(loin * 0.31))
      w = -reste / R
    }
    axe.set(-v.z, 0, v.x).multiplyScalar(-1)
    if (axe.lengthSq() < 1e-10) axe.copy(X); else axe.normalize()
    dq.setFromAxisAngle(axe, w * pas); o.premultiply(dq).normalize()
  }
  return (t) => {
    const x = borne(t / pas, 0, n - 1e-6), i = Math.floor(x), k = x - i, a = out[i], b = out[i + 1]
    return { p: v3(mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)), q: new T.Quaternion(...a.slice(3)) }
  }
}
const D = { pointe: depart('pointe'), tire: depart('tire') }
// Le point : elle tombe sur la donnée, roule et meurt contre le bouchon
const but = v3(-0.12, 0.015, -8.2)
{
  const d = D.pointe, t = (d.v.y + Math.sqrt(d.v.y ** 2 + 2 * G * (d.p0.y - R))) / G, ici = enVol(d, t), v = d.v.clone(); v.y -= G * t
  d.sol = t
  // Elle finit juste à côté du bouchon : un peu de sol tourne sa route
  const fin = v3(but.x + 0.031, R, but.z + 0.043), sens = fin.clone().sub(ici).setY(0), loin = sens.length(), vh = Math.hypot(v.x, v.z)
  sens.normalize(); v.x = sens.x * vh; v.z = sens.z * vh
  d.tourne = (x) => new T.Quaternion().setFromAxisAngle(X, 9 * x)
  const q0 = d.tourne(t).multiply(d.q)
  let bas = 0.2, haut = 6
  for (let i = 0; i < 24; i++) { const m = (bas + haut) / 2, f = chemin(ici, v, q0, { frein: m }); if (f(5.9).p.distanceTo(ici) > loin) bas = m; else haut = m }
  d.suite = chemin(ici, v, q0, { frein: haut })
  d.arret = (() => { let x = 0; while (x < 5.8 && d.suite(x + 0.02).p.distanceTo(d.suite(x).p) > 2e-5) x += 0.02; return t + x })()
}
// Le tir : un carreau. La boule visée part, la sienne prend la place
const visee = v3(0, R, -7.5)
{
  const d = D.tire
  let t = 0.5
  while (enVol(d, t).distanceTo(visee) > 2 * R && t < 3) t += 1 / 960
  d.sol = t
  d.tourne = (x) => new T.Quaternion().setFromAxisAngle(X, 24 * x)
  d.suite = chemin(enVol(d, t), v3(0.05, 1.25, -0.42), d.tourne(t).multiply(d.q), { frein: 1.6, rebond: 0.22, garde: 0.5, vrille: 6 })
  d.autre = chemin(visee, v3(0.3, 0.95, -5.2), new T.Quaternion(), { frein: 1.1, rebond: 0.3, garde: 0.86, vrille: -60 })
}
function bouleA(geste, t, e) {
  const d = D[geste]
  if (!d || t <= 0) return { p: e.boule, q: orientation(mainD) }
  if (t < d.sol) return { p: enVol(d, t), q: d.tourne(t).multiply(d.q) }
  return d.suite(t - d.sol)
}

// ---- Les plans. `cam(u, t)` rend la place de la caméra, ce qu'elle regarde, son ouverture et ce qui est net.
const CHANGE = 3.9  // juste après le clin d'œil, il change d'équipe
const entre = (a, b, k) => a.map((x, i) => mix(x, b[i], k))
const plans = [
  { nom: 'saute', geste: 'pointe', tourne: true, duree: 2.7, temps: allure(-6.2, [0, 1]), cam(u) {
    const k = doux(0, 2.7, u)
    return [entre([1.05, 0.62, -2.05], [0.8, 0.72, -1.72], k), entre([-0.02, 0.62, -0.12], [-0.02, 0.7, -0.1], k), 36, 'spine_03']
  } },
  { nom: 'point', geste: 'pointe', tourne: true, duree: 3.1, temps: allure(-1.75, [0, 1], [1.05, 1], [1.4, 0.26], [2.55, 0.26], [2.8, 1]), cam(u) {
    const k = doux(0, 3.1, u)
    return [entre([2.45, 0.62, -1.2], [2.3, 0.6, -1.55], k), entre([0, 0.62, -0.05], [0, 0.66, -0.32], k), 35, 'spine_03']
  } },
  { nom: 'roule', geste: 'pointe', tourne: true, duree: 3.0, temps: allure(0.75, [0, 1]), etat: () => ({ rolling: true, attention: 1 }), cam(u) {
    const k = doux(0, 3, u)
    return [entre([-0.11, 0.18, -9.85], [-0.1, 0.17, -9.7], k), [0.0, 0.36, 0], 16.5, 'boule']
  } },
  { nom: 'releve', geste: 'releve', tourne: true, duree: 3.5, temps: allure(0.55, [0, 1]), cam(u) {
    const k = doux(0, 2.2, u)
    return [entre([-1.35, 0.8, -2.75], [-1.5, 1.35, -2.95], k), entre([0, 0.66, -0.05], [0, 0.98, 0], k), 36, 'spine_03']
  } },
  { nom: 'vise', geste: 'tire', duree: 1.9, temps: allure(-3.9, [0, 1]), cam(u) {
    const k = doux(0, 1.9, u)
    return [entre([0.34, 1.36, -2.45], [0.3, 1.38, -2.3], k), [0.06, 1.49, -0.1], 20, 'head']
  } },
  { nom: 'tire', geste: 'tire', duree: 3.7, temps: allure(-1.7, [0, 1], [1.3, 1], [1.6, 0.24], [3.15, 0.24], [3.35, 1]), cam(u) {
    const k = doux(0, 3.7, u)
    return [entre([2.55, 0.95, -2.5], [2.35, 0.85, -2.75], k), entre([0.05, 0.93, -0.02], [0.05, 1.0, -0.25], k), 33, 'spine_03']
  } },
  { nom: 'carreau', geste: 'tire', duree: 2.5, temps: allure(0.62, [0, 1], [0.32, 1], [0.44, 0.22], [1.0, 0.22], [1.25, 1]), etat: (t) => (t > D.tire.sol ? { mood: 'ole', heat: 1, age: t - D.tire.sol } : { rolling: true, attention: 1 }), cam() {
    return [[0.05, 0.16, -9.2], [0.0, 0.55, 0], 20, 'visee']
  } },
  { nom: 'souffle', geste: 'tire', tenue: (t) => (t < CHANGE ? CIGALES : FADAS), duree: 2.3, temps: allure(2.35, [0, 1]), etat: () => ({ mood: 'clap', heat: 1, age: 0.6 }), cam(u) {
    const k = doux(0, 2.3, u)
    return [entre([-0.62, 1.55, -1.45], [-0.55, 1.56, -1.28], k), entre([0.0, 1.5, -0.05], [0.0, 1.53, -0.05], k), 27, 'head']
  } },
  { nom: 'fadas', geste: 'tire', tenue: () => FADAS, duree: 1.6, temps: allure(4.0, [0, 1]), etat: () => ({ mood: 'clap', heat: 1, age: 0.6 }), cam(u) {
    const k = doux(0, 1.6, u)
    return [entre([-1.35, 1.35, -3.1], [-1.3, 1.35, -2.95], k), [0.0, 0.92, 0], 36, 'spine_03']
  } },
]
let debut = 0
for (const s of plans) { s.debut = debut; s.images = Math.round(s.duree * IPS); debut += s.images }
const total = debut

// ---- Une image
const inox = { kit: 0, set: 'inox', team: 0, name: '' }, noire = { kit: 1, set: 'inox', team: 1, name: '' }
const boule = p.boule(inox), autre = p.boule(inox), cible = p.boule(noire), bouchon = p.boule({ kit: 3 }, 0.015)
const cam = new T.PerspectiveCamera(30, W / H, 0.05, 300), loin = v3(0, -50, 0)
let tenue = CIGALES
async function image(n) {
  const s = plans.findLast((x) => n >= x.debut) ?? plans[0], u = (n - s.debut) / IPS, t = s.temps(u), e = homme.pose(s.geste, t), veut = s.tenue?.(t) ?? CIGALES
  if (veut !== tenue) { await homme.habiller(veut); tenue = veut }
  const b = s.geste === 'releve' ? D.pointe.suite(6) : bouleA(s.geste, t, e)
  boule.mettre(b.p, b.q); autre.mettre(e.boule_g, orientation(mainG))
  const pointe = s.geste !== 'tire'
  bouchon.mettre(pointe ? but : v3(0.42, 0.015, -8.3))
  if (pointe) cible.mettre(loin)
  else { const a = t < D.tire.sol ? { p: visee, q: new T.Quaternion() } : D.tire.autre(t - D.tire.sol); cible.mettre(a.p, a.q) }
  const [place, vise, fov, net] = s.cam(u, t), sec = n / IPS
  // Une caméra tenue par quelqu'un : elle respire un peu
  const tremble = 0.0016 * fov / 30
  cam.position.set(...place)
  cam.up.copy(HAUT)
  cam.lookAt(v3(...vise))
  cam.rotateY(tremble * (Math.sin(sec * 1.7 + s.debut) + 0.5 * Math.sin(sec * 4.1 + 2))); cam.rotateX(tremble * (Math.sin(sec * 1.3 + 1 + s.debut) + 0.5 * Math.sin(sec * 3.7)))
  cam.fov = fov
  const nette = net === 'boule' ? b.p : net === 'visee' ? visee : homme.ou(net)
  p.dessiner(cam, 20 + sec, { net: cam.position.distanceTo(nette), flou: 0.5, regarde: [b.p.x, 0, Math.min(-1, b.p.z)], etat: s.etat?.(t) ?? {} })
}

// ---- Le son : quoi, à quelle seconde du film
function sons() {
  const heure = (nom, t) => { const s = plans.find((x) => x.nom === nom); let u = 0; while (u < s.duree && s.temps(u) < t) u += 1 / 960; return s.debut / IPS + u }
  return { heure, plans: plans.map((s) => ({ nom: s.nom, debut: s.debut / IPS, duree: s.images / IPS })), evenements: { donnee: heure('roule', D.pointe.sol), arret: heure('roule', D.pointe.arret), lache_point: heure('point', 0), lache_tir: heure('tire', 0), carreau: heure('carreau', D.tire.sol), souffle: heure('souffle', 2.85), change: heure('souffle', CHANGE) }, sols: { pointe: D.pointe.sol, arret: D.pointe.arret, tire: D.tire.sol } }
}

const attend = async () => { const fin = performance.now() + 25000; while (!p.ready() && performance.now() < fin) await new Promise((ok) => setTimeout(ok, 30)) }
await attend()
await homme.habiller(FADAS); await homme.habiller(CIGALES)  // les deux images sont chargées d'avance
const envoie = (nom, corps) => fetch('/' + nom, { method: 'POST', body: corps })
window.prises = async () => {
  await image(0)
  const pas = +get('pas', 0)
  if (pas) {
    const choix = get('plans', '').split(',').filter(Boolean), liste = []
    for (const s of plans) if (!choix.length || choix.includes(s.nom)) for (let i = Math.floor(pas / 4); i < s.images; i += pas) liste.push(s.debut + i)
    const large = +get('large', 8), k = +get('echelle', 0.25), c = document.createElement('canvas'), g = c.getContext('2d')
    c.width = large * W * k; c.height = Math.ceil(liste.length / large) * H * k
    g.imageSmoothingQuality = 'high'
    for (const [i, n] of liste.entries()) { await image(n); g.drawImage(canvas, (i % large) * W * k, Math.floor(i / large) * H * k, W * k, H * k) }
    await envoie(get('nom', 'planche.png'), await new Promise((ok) => c.toBlob(ok)))
    return JSON.stringify({ total, secondes: total / IPS, ...sons() })
  }
  // ?part=0/2 : la moitié des plans de ce bout du terrain, pour aller plus vite à plusieurs
  const [part, parts] = get('part', '0/1').split('/').map(Number), ici = plans.filter((s) => !!s.tourne === p.tourne), cours = new Set(), de = +get('de', 0), a = Math.min(total, +get('a', total))
  const somme = ici.reduce((x, s) => x + s.images, 0), liste = []
  let fait = 0
  for (const s of ici) { if (Math.floor((fait + s.images / 2) / somme * parts) === part) for (let i = 0; i < s.images; i++) liste.push(s.debut + i); fait += s.images }
  for (const n of liste) {
    if (n < de || n >= a) continue
    await image(n)
    const envoi = new Promise((ok) => canvas.toBlob(ok, 'image/jpeg', 0.95)).then((b) => envoie(`${String(n + 1).padStart(5, '0')}.jpg`, b)).finally(() => cours.delete(envoi))
    cours.add(envoi)
    if (cours.size > 5) await Promise.race(cours)
  }
  await Promise.all(cours)
  if (liste[0] === 0) await envoie('film.json', JSON.stringify({ total, ips: IPS, ...sons() }))
  return `${liste.length} images sur ${total}`
}
window.pret = true
