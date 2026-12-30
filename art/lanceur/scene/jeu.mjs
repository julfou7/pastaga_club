// Le vrai terrain du jeu (lib/court.js), sans l'interface, avec une horloge que l'on tient : chaque image tombe à l'instant voulu.
// jeu.html?terrain=port&mene=2&prises=tire:0:-0.7,pointe:1:0.1,low:-:-0.5&ecrans=390x844x2&large=300&nom=x.jpg
//   prises : <geste>:<numéro de caméra>:<seconde du geste, 0 au lâcher>, ou <vue>:<geste>:<seconde>, avec vue = low, wide ou hall.
//     Un « p » après le numéro : une personne se prépare, au lieu d'un ordi.
//     Ou un de ses moments : entree:<seconde de l'ouverture>, carreau:<seconde>, victoire:<seconde>, avec « p » si c'est à toi.
//     Ou ton propre lancer : moi:<lancer, de 0 à 4, ou « carreau »>:<seconde du geste, ou « vise »>.
//     Pendant que tu vises : vise:<lancer, de 0 à 4>:<ce que tu fais>, avec « x/z » pour l'endroit visé, « rien » avant de viser, « >n@ms » pour
//     un autre lancer choisi il y a tant de ms. « jauge@ms » : la jauge tourne depuis tant de ms.
//     Le cochonnet : cochonnet:<force, de 0 à 1, ou rien>:<direction x> tant que tu le tires, puis jet:<force, ou « ordi »>:<seconde, 0 au lâcher>.
//     Le sol du Pastaga Masters : sol:<carreau, tir ou point>:<lancer> au début de ton tour, ou sol:fin:<seconde> après la mène.
//     À la fin d'une prise, un numéro de siège, de 0 à 5 : qui lance (lib/people.mjs), comme tire:0:-0.7:3 ou victoire:1::4.
//   taille : 1, 2 ou 3 joueurs par équipe, 2 d'habitude. rivaux=Riton,Nanar : les adversaires, des joueurs du tournoi.
//   but=x,z : la place du cochonnet pendant que tu vises, et des boules autour de lui avec lui. court=1 : une boule courte dans l'axe.
//   mene : 1 ou 2, un bout ou l'autre. rond=x,z : la place du rond. cadres=1 : la place des bandeaux.
//   geste=aerien : ton style de tir, dans « moi », « vise », « cochonnet » et « jet ». point=grue : ton style de pointage, dans « moi » et « vise ».
//   cout=1 : ce que coûte une image tant que l'on vise, au lieu d'une planche. sans=1 : le jeu sans le lanceur.
import * as jeu from '/lib/game.mjs'
import { portrait, watchShot } from '/lib/cameras.mjs'
import { gestures, lead, swingOf } from '/lib/gesture.mjs'
import { sweetSpot, tuning } from '/lib/physics.mjs'
import { headTo } from '/lib/jack.mjs'
import { createCourt } from '/lib/court.js'
import { drawCup, rivalOf } from '/lib/tournoi.mjs'

const q = new URLSearchParams(location.search), get = (k, d) => q.get(k) ?? d
const $ = (id) => document.getElementById(id), ecran = $('ecran')

// ---- L'horloge et le hasard
let heure = 1000, suivant = 0, graine = +get('graine', 7)
const file = new Map(), vraie = performance.now.bind(performance), sans = get('sans', '') === '1'
if (sans) { const cherche = window.fetch; window.fetch = (u, ...a) => (String(u).includes('/lanceur/') ? Promise.reject(new Error('sans lui')) : cherche(u, ...a)) }
performance.now = () => heure
window.requestAnimationFrame = (f) => (file.set(++suivant, f), suivant)
window.cancelAnimationFrame = (n) => file.delete(n)
Math.random = () => { graine = (graine + 0x6d2b79f5) | 0; let t = Math.imul(graine ^ (graine >>> 15), 1 | graine); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const avance = (ms) => { heure += ms; const list = [...file.values()]; file.clear(); for (const f of list) f(heure) }
// Laisse passer du temps comme le ferait un bon appareil : lib/pace.mjs ne voit que des images à l'heure, ou une vraie pause.
const passe = (ms) => { while (ms > 1700) { avance(1200); ms -= 1200 } while (ms > 0) { avance(Math.min(16, ms)); ms -= 16 } }
const souffle = (ms = 0) => new Promise((ok) => setTimeout(ok, ms))

// ---- Une partie déjà commencée
const terrain = get('terrain', 'port'), mene = +get('mene', 1), rond = get('rond', ''), taille = +get('taille', 2)
// Le siège de celui qui lance, quand la prise le dit.
let siege = null
const lanceur = (g, tir, equipe) => {
  if (siege === null) return jeu.caller(g, tir, equipe)
  g.left[siege] ||= 1
  return siege
}, equipe_de = (g) => (siege !== null ? siege % 2 : [0, 1].find((e) => jeu.foe(g, e) && g.players.some((_, i) => i % 2 === e && g.left[i] > 0)) ?? 0)
function partie(coups) {
  const g = jeu.lobby(taille, terrain, 13, 'national')
  g.players = g.players.map((_, i) => jeu.bot(i))
  const rivaux = get('rivaux', '')
  if (rivaux) {
    rivaux.split(',').forEach((name, i) => (g.players[2 * i + 1] = { ...jeu.bot(2 * i + 1), name }))
    g.cup = drawCup()
    g.cup.teams[rivalOf(g.cup)] = rivaux.split(',')
  }
  jeu.start(g)
  const tour = () => (g.tracing ? jeu.perform(g, { action: 'circle', spot: rond ? { x: +rond.split(',')[0], z: +rond.split(',')[1] } : jeu.automaticCircle() }, g.turn) : jeu.perform(g, { action: 'throw', aim: jeu.automatic(g) }, g.turn))
  while (g.round < mene) { while (jeu.isLive(g)) tour(); jeu.perform(g, { action: 'next' }, 0) }
  for (let i = 0; i < coups && jeu.isLive(g); ) { const r = g.tracing; tour(); if (!r) i++ }
  return g
}
const base = partie(+get('coups', 5))

// ---- L'écran
const court = createCourt($('terrain'), $('hud'), $('fond'), () => {}, terrain)
court.style(get('geste', ''), get('point', ''))
async function pose_ecran([W, H, D = 1]) {
  Object.defineProperty(window, 'devicePixelRatio', { value: D, configurable: true })
  ecran.style.cssText = `width:${W}px;height:${H}px`
  // Le terrain prend sa nouvelle taille un peu plus tard, surtout quand plusieurs pages tournent.
  for (let i = 0; i < 40; i++) {
    await souffle(60)
    avance(8)
    const { width, height } = $('terrain')
    if (Math.abs((width * H) / (height * W) - 1) < 0.02) return
  }
}
const montre = (g, plus) => court.update({ pings: [], foot: 0, g, aim: jeu.startAim(g), zoom: false, canPlay: false, animate: false, rival: true, pause: 1250, ...plus })

const ecrans = get('ecrans', '390x844x2').split(',').map((e) => e.split('x').map(Number)), prises = get('prises', 'tire:0:-0.7').split(',').map((p) => p.split(':'))
await pose_ecran(ecrans[0])
montre(base)
// Le décor, puis tous ceux de la partie : leurs fichiers, leur lecture, leurs programmes.
for (const i of base.players.keys()) {
  montre({ ...base, last: { ...base.last, actor: i }, lead: i % 2 })
  for (const fin = Date.now() + (sans ? 5000 : 40000); !court.present(); ) {
    avance(8)
    await souffle(2)
    if (Date.now() < fin) continue
    if (sans) break
    throw new Error(`le lanceur ${i} ne vient pas`)
  }
}
montre(base)
// Dans le jeu, l'écran qui présente les joueurs s'ouvre ici (app/Intro.jsx).
court.reveal()

// ---- Une prise d'un de ses moments
let beau = null
function carreau() {
  if (beau) return beau
  for (let essai = 0; essai < 60; essai++) {
    const g = partie(0)
    while (jeu.isLive(g)) {
      jeu.perform(g, g.tracing ? { action: 'circle', spot: jeu.automaticCircle() } : { action: 'throw', aim: jeu.automatic(g) }, g.turn)
      if (g.last?.call === 'carreau' && jeu.isLive(g)) return (beau = g)
    }
  }
  throw new Error('aucun carreau')
}
function moment(quoi, t, moi) {
  const tour = { canPlay: false, rival: !moi }
  passe(9700)
  if (quoi === 'entree') {
    // L'ouverture ne vient qu'avec une nouvelle partie.
    const g = partie(0), avant = structuredClone(g)
    avant.round = 2
    montre(avant, tour)
    avance(8)
    montre(g, { ...tour, canPlay: moi })
    avance(8)
  } else if (quoi === 'carreau') {
    const g = structuredClone(carreau())
    g.last.id = g.seq = rang += 40
    montre({ ...g, last: { ...g.last, id: -1 } }, tour)
    avance(8)
    montre(g, { ...tour, animate: true })
    avance(8)
    t += Math.max(0, jeu.durationFor(g) - 1150) / 1000
  } else {
    const g = structuredClone(base)
    if (siege !== null) g.last.actor = siege
    g.phase = 'won'; g.lead = g.last.actor % 2; g.score[g.lead] = 13; g.result = { team: g.lead, n: 2, reason: 'Boules épuisées' }
    montre(g, tour)
    passe(400)
    montre(g, { ...tour, hail: true })
    avance(8)
  }
  passe(t * 1000)
}

// ---- Une prise
let rang = 0
// Ton propre lancer : la partie quand tu vises, ce que tu vises, et la partie d'après. `style` : le numéro du lancer (lib/physics.mjs).
function lancer(depart, style, ligne = 0.02) {
  const g = structuredClone(depart), tir = style === 2 || style === 3
  const equipe = equipe_de(g)
  g.phase = 'play'
  g.call = tir
  g.turn = lanceur(g, tir, equipe)
  g.players[g.turn] = { ...g.players[g.turn], bot: false }
  g.seq = 200 + rang
  const but = jeu.jack(g), cible = jeu.foe(g), part = [0.72, 0.95, 1, 1, 0.53][style], ou = tir ? cible : { x: but.x * part, z: but.z * part },
    aim = { x: ou.x, z: ou.z, style, line: ligne, error: sweetSpot(g.players[g.turn].kit, style, Math.hypot(ou.x, ou.z)) },
    lance = structuredClone(g)
  jeu.throwBall(lance, aim)
  return { g, aim, lance }
}
// Ton carreau : le premier d'une suite de parties où une boule est à tirer.
function mon_carreau() {
  for (let essai = 0; essai < 200; essai++) {
    const depart = partie(2 + (essai % 7))
    if (!jeu.isLive(depart) || depart.tracing || ![0, 1].some((e) => jeu.foe(depart, e) && depart.players.some((_, i) => i % 2 === e && depart.left[i] > 0))) continue
    for (const ligne of [0, 0.02, -0.02, 0.04, -0.04]) {
      const coup = lancer(depart, 2, ligne)
      if (coup.lance.last.call === 'carreau') return coup
    }
  }
  throw new Error('aucun carreau')
}
function mien(style, t) {
  passe(9700)
  rang += 40
  const { g, aim, lance } = style === 'carreau' ? mon_carreau() : lancer(base, +style)
  montre(g, { canPlay: true, rival: false, aim: { ...aim, idle: false } })
  passe(1600)
  if (t === 'vise') return
  montre(lance, { canPlay: false, rival: false, animate: true })
  avance(8)
  passe((+t + lead / 1000) * 1000 - 8)
}
// Pendant que l'on vise. `quoi` : l'endroit visé, un autre lancer choisi à l'instant, ou rien.
function pendant(style, quoi) {
  passe(9700)
  rang += 40
  const depart = structuredClone(base), but = get('but', '')
  if (but) {
    const [x, z] = but.split(',').map(Number), j = jeu.jack(depart), dx = x - j.x, dz = z - j.z
    for (const b of depart.balls) { b.x += dx; b.z += dz }
  }
  if (get('court', '') === '1') { const j = jeu.jack(depart), b = depart.balls.find((b) => b.k !== 3 && !b.out); b.x = j.x * 0.4 + 0.02; b.z = j.z * 0.4 }
  const { g, aim } = lancer(depart, +style), vue = (plus) => montre(g, { canPlay: true, rival: false, ...plus })
  if (quoi?.startsWith('jauge@')) { vue({ aim: { ...aim, idle: false } }); passe(1600); court.gauge(true); passe(+quoi.slice(6)); return }
  if (quoi === 'rien') { vue({ aim: { ...aim, idle: true } }); passe(1600); return }
  if (quoi?.startsWith('>')) {
    const [autre, ms] = quoi.slice(1).split('@').map(Number)
    vue({ aim: { ...aim, idle: false } }); passe(1600)
    vue({ aim: { ...aim, style: autre, idle: false } }); passe(ms)
    return
  }
  const [x, z] = quoi ? quoi.split('/').map(Number) : [aim.x, aim.z]
  vue({ aim: { ...aim, idle: false } }); passe(900)
  vue({ aim: { ...aim, x, z, idle: false } }); passe(1600)
}
// Le cochonnet dans la main, tiré en arrière ou non. Puis il part.
function cochonnet(force, x, ordi) {
  passe(9700)
  rang += 40
  const g = partie(0)
  while (g.tracing) jeu.perform(g, { action: 'circle', spot: jeu.automaticCircle() }, g.turn)
  if (siege !== null) g.turn = siege
  if (!ordi) g.players[g.turn] = { ...g.players[g.turn], bot: false }
  g.round = 3
  g.seq = 200 + rang
  const aim = { ...jeu.startAim(g), ...headTo(g, { x: +x || 0, z: 8.25 }) }
  montre(g, { canPlay: !ordi, rival: !!ordi, aim })
  passe(1600)
  if (force === undefined || force === '') return g
  // Le même calcul que `pullAt` (lib/jack.mjs), à l'envers.
  const { rest, full } = tuning.jack.pull, H = ecran.clientHeight, long = (rest + (full - rest) * +force) * H
  court.pull(-(+x || 0) * 8, long)
  passe(900)
  return g
}
function jet(force, t) {
  const ordi = force === 'ordi', g = cochonnet(ordi ? undefined : force, 0, ordi), lance = structuredClone(g)
  const but = ordi ? jeu.automatic(g) : { ...court.letGo(heure), style: 0, error: 0 }
  if (!ordi) court.run(null)
  jeu.perform(lance, { action: 'throw', aim: but }, lance.turn)
  montre(lance, { canPlay: false, rival: ordi, animate: true })
  avance(8)
  passe((+t + (ordi ? swingOf(1) : swingOf(+force)).long) * 1000 - 8)
}
// Au Masters, ce que le sol affiche au début de ton tour, après un carreau, un tir ou un point, ou bien une fois la mène finie.
let finie = null
function sol(quoi, style = 0) {
  passe(9700)
  rang += 40
  if (quoi === 'fin') {
    montre((finie ??= partie(99)), { rival: false })
    return passe(1000 * style)
  }
  const { g, aim } = lancer(base, +style), qui = (g.turn + 1) % g.players.length
  g.players[qui] = { ...g.players[qui], bot: false }
  g.last = { ...g.last, id: g.seq, actor: qui, call: quoi === 'carreau' ? 'carreau' : null, aim: { ...g.last.aim, style: quoi === 'point' ? 0 : 2 } }
  g.deeds = { ...g.deeds, [qui]: { ...g.deeds?.[qui], shots: 8, hits: 3, points: 2, gap: 1240 } }
  montre(g, { canPlay: true, rival: false, aim: { ...aim, idle: true } })
  passe(1600)
}
async function prise([quoi, n, t, qui]) {
  siege = qui ? +qui : null
  // Le cochonnet de la prise d'avant n'est plus dans la main.
  court.run(null)
  if (quoi === 'vise') { pendant(n, t); return (['Pointer', 'Portée', 'Au fer', 'Raspaille', 'Rouler'][n] ?? n) + ' ' + (t ?? '') }
  if (quoi === 'cochonnet') { cochonnet(n, t); return 'Cochonnet ' + (n ?? '') }
  if (quoi === 'sol') { sol(n, t); return `Sol ${n} ${t ?? ''}` }
  if (quoi === 'jet') { jet(n, t); return `Jet ${n} ${t}` }
  if (quoi === 'moi') {
    mien(n, t)
    return (['Pointer', 'Portée', 'Au fer', 'Raspaille', 'Rouler'][n] ?? n) + ' ' + t
  }
  if (['entree', 'carreau', 'victoire'].includes(quoi)) {
    moment(quoi, parseFloat(n), /p$/.test(n))
    return `${quoi} ${n}`
  }
  // Le lancer d'avant est fini.
  passe(9700)
  const personne = /p$/.test(n), vue = ['low', 'wide', 'hall'].includes(quoi) ? quoi : 'player', geste = vue === 'player' ? quoi : n === 'pointe' ? 'pointe' : 'tire', tir = geste === 'tire'
  const g = structuredClone(base)
  // Une équipe qui a encore des boules, et une boule à tirer en face.
  const equipe = equipe_de(g)
  g.phase = 'play'
  g.call = tir
  g.turn = lanceur(g, tir, equipe)
  if (personne) g.players[g.turn] = { ...g.players[g.turn], bot: false }
  t = +t
  const num = parseInt(n), pret = personne && t < -0.46
  rang += 40
  for (g.seq = 200 + rang; g.seq < 9000; g.seq++) {
    const id = g.seq + 1, v = watchShot(id, vue === 'wide' ? 9500 : 0, false, true)
    if (v.name === vue && (vue !== 'player' || !Number.isFinite(num) || portrait(geste, id, personne, pret) === num)) break
  }
  montre(g)
  avance(8)
  // Un ordi lance 1,25 s après son tour. Une personne vise d'abord.
  const [debut] = [gestures[geste].from]
  const attente = vue === 'wide' ? 9500 : pret ? (t - debut) / 0.85 * 1000 : 1250
  if (t < -0.46) passe(personne || vue === 'wide' ? attente : 1250 + (t + 0.46) * 1000)
  else {
    passe(attente)
    const lance = structuredClone(g)
    jeu.throwBall(lance, jeu.automatic(lance))
    montre(lance, { animate: true })
    passe((t + 0.46) * 1000)
  }
  return `${quoi} ${n} ${t}`
}

// ---- La planche
const large = +get('large', 300), nom = get('nom', 'jeu.jpg'), cadres = get('cadres', '') === '1'
window.prises = async () => {
  const debut = Date.now(), lignes = []
  for (const e of ecrans) {
    await pose_ecran(e)
    // Un style n'est demandé qu'à sa première image, et pris au repos : jamais pendant un lancer : il le faut avant la planche.
    if (get('geste', '') || get('point', '')) { await prise(['vise', '0', '0/8']); for (let i = 0; i < 80; i++) { avance(16); await souffle(20) } }
    const [W, H] = e, l = Math.round(large * Math.sqrt((W * H) / (390 * 844)) * (W / H > 1 ? 1.25 : 1)), h = Math.round((l * H) / W), ligne = []
    for (const p of prises) {
      const titre = (await prise([...p])) + (siege === null ? '' : ' ' + base.players[siege].name), c = document.createElement('canvas')
      c.width = l; c.height = h
      const x = c.getContext('2d')
      x.imageSmoothingQuality = 'high'
      for (const id of ['terrain', 'hud']) x.drawImage($(id), 0, 0, l, h)
      if (cadres) { const k = l / W, haut = W / H < 0.83 ? 110 : H <= 550 ? 56 : 84, bas = W / H < 0.83 ? 70 : H <= 550 ? 64 : 70; x.fillStyle = '#0a2a5c99'; x.fillRect(6 * k, 6 * k, (W / H < 0.83 ? 270 : 250) * k, haut * k); x.fillRect(W / 2 * k - 150 * k, (H - bas) * k, 300 * k, 50 * k) }
      x.fillStyle = '#000a'; x.fillRect(0, 0, siege === null ? 118 : 190, 18); x.fillStyle = '#fff'; x.font = '700 13px sans-serif'; x.fillText(titre, 4, 13)
      ligne.push(c)
      await souffle()
    }
    lignes.push(ligne)
  }
  const n = +get('colonnes', prises.length), rangs = lignes.flatMap((l) => Array.from({ length: Math.ceil(l.length / n) }, (_, i) => l.slice(i * n, i * n + n)))
  const S = document.createElement('canvas')
  S.width = Math.max(...rangs.map((r) => r.reduce((a, c) => a + c.width, 0))); S.height = rangs.reduce((a, r) => a + r[0].height, 0)
  const x = S.getContext('2d')
  let y = 0
  for (const r of rangs) { let k = 0; for (const c of r) { x.drawImage(c, k, y); k += c.width } y += r[0].height }
  const blob = await new Promise((ok) => S.toBlob(ok, 'image/jpeg', 0.92))
  await fetch('/' + nom, { method: 'POST', body: blob })
  return `${nom} ${S.width}x${S.height}, ${((Date.now() - debut) / 1000).toFixed(1)} s`
}
// Ce que coûte une image, pour la carte graphique et pour le processeur, en ms : la moitié des images fait moins, une sur vingt fait plus.
async function mesure(n, change) {
  const gl = $('terrain').getContext('webgl2'), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'), gpu = [], cpu = []
  for (let i = 0; i < n; i++) {
    const r = gl.createQuery()
    change?.(i)
    gl.beginQuery(ext.TIME_ELAPSED_EXT, r)
    const a = vraie()
    avance(8.33)
    cpu.push(vraie() - a)
    gl.endQuery(ext.TIME_ELAPSED_EXT)
    gl.flush()
    while (!gl.getQueryParameter(r, gl.QUERY_RESULT_AVAILABLE)) await souffle()
    if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) gpu.push(gl.getQueryParameter(r, gl.QUERY_RESULT) / 1e6)
    gl.deleteQuery(r)
  }
  const dit = (l) => { l = l.slice(n >> 3).sort((x, y) => x - y); return `${l[l.length >> 1]?.toFixed(2)} (${l[Math.floor(l.length * 0.95)]?.toFixed(2)})` }
  return `carte ${dit(gpu)}, processeur ${dit(cpu)}`
}
if (get('cout', '') === '1') window.prises = async () => {
  const gl = $('terrain').getContext('webgl2'), carte = gl.getExtension('WEBGL_debug_renderer_info'), lignes = [`${gl.getParameter(carte.UNMASKED_RENDERER_WEBGL)} ${gl.drawingBufferWidth}x${gl.drawingBufferHeight} ${terrain}${sans ? ' sans lui' : ''}`]
  for (const p of prises) {
    const titre = await prise([...p])
    // Les bonds de la flèche redessinent tout : on attend qu'ils soient finis.
    passe(3000)
    lignes.push(`  ${titre} : ${await mesure(160)}`)
  }
  return '\n' + lignes.join('\n')
}
window.pret = true