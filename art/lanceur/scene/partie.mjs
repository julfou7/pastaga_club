// Regarde une vraie partie du jeu, entre ordis, dans un Chrome sans fenêtre : une planche d'images, ou une image à un moment donné.
// Le jeu doit déjà tourner sur ce PC : npm run dev -- --port 5190
// node partie.mjs <dossier des images> <nom> [clé=valeur]...
//   terrain=port  taille=1|2|3  coups=2 (boules déjà jouées)  mene=1  score=12-12  coup=carreau (la prochaine boule sera un coup de ce nom)  defi=90 (son coup miroir)  ecran=390x844x2  duree=12 (secondes filmées)
//   pas=0.4 (secondes entre deux vignettes)  colonnes=8  attente=6 (secondes avant de filmer)  rendu=haute|normale
//   garde=1 (écrit aussi chaque vignette en entier)  adresse=http://127.0.0.1:5190  ralenti=1 (processeur n fois plus lent)  journal=1 (heures de ses fichiers)
//   chaud=1 (ouvre la partie une première fois : ses fichiers sont alors déjà là, comme après un passage par le menu)
//   avant=fichier.js (du code à lire dans la page avant qu'elle ne s'ouvre)  lire=fichier.js (à lire une fois la partie ouverte, dont la réponse est écrite ici)  touche=8.5 (un appui au milieu de l'écran, à cette seconde du film)
//   moi=pointer|portee|fer|raspaille|rouler (la première place est à une personne, qui fait ce lancer comme au doigt : le repère, puis ses deux jauges.
//     Le film commence juste avant l'arrêt de la seconde)  ecart=0,0 (ce qu'elle rate, de -1 à 1, sur la ligne puis sur la force)  humains=2 (personnes sur cet appareil)
//   visee=fer (avec « moi » : le film commence dès la visée. Elle choisit d'abord ce lancer-là, puis le sien, et fait glisser son repère ; le même que « moi » : elle n'hésite pas)
//   cochonnet=8 (avec « moi » : elle lance d'abord le cochonnet au doigt, à cette distance en mètres, et le film commence là)
//   revoir=1 (avec « moi » qui tire : elle demande ensuite le ralenti de son tir)
//   tous=1 (avec « moi » et taille=3 : après son lancer, les cinq ordis passent dans le rond l'un après l'autre, chacun une fois)
//   personne=1 (sans « moi » : la première place est à une personne, et le film commence quand un ordi a une boule à tirer. « Ralenti » est donc proposé ensuite)
//   place=0 (sans « moi » : le second lancer du film est celui de cette place, de 0 à 5, que l'on voit de près)
//   profil=1 (écrit les plus longs travaux de la page pendant le film, et ce qui les occupe)
//   rivaux=Riton,Nanar (les adversaires : ces joueurs du tournoi, avec leur tête)
//   film=1 (écrit toutes les images et le son dans <nom>.film, que monter_jeu.py assemble ; avec « moi », dès la visée)  qualite=88 (celle des images)
//   mesure=1 (sans rien filmer, ce qui ralentirait : l'heure de chaque image du terrain, et les plus longues attentes, avant et après l'arrêt de la seconde jauge)
//   sons=1 (avec « mesure » : chaque bruit du jeu, son heure et sa force)  sobre=1 (pour quelqu'un qui demande moins de mouvements)
//   habitue=<dossier> (garde ce Chrome d'une fois à l'autre. Un Chrome neuf s'arrête 0,1 à 0,3 s, une seule fois, aux premiers dessins de chaque sorte)
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { browser } from './serveur.mjs'
import * as jeu from '../../../lib/game.mjs'
import { drawCup, rivalOf } from '../../../lib/tournoi.mjs'
import { startCent } from '../../../lib/cent.mjs'
import { playView, watchShot } from '../../../lib/cameras.mjs'
import { sweepOf, sweetSpot } from '../../../lib/physics.mjs'

const [out, nom, ...reste] = process.argv.slice(2),
  o = { terrain: 'port', taille: 2, coups: 2, mene: 1, ecran: '390x844x2', duree: 12, pas: 0.4, colonnes: 8, attente: 6, rendu: 'haute', garde: 0, adresse: 'http://127.0.0.1:5190', ralenti: 1, journal: 0, chaud: 0, defi: 0, coup: '', score: '', touche: 0, moi: '', visee: '', cochonnet: 0, ecart: '0,0', humains: 1, rivaux: '', profil: 0, film: 0, qualite: 88, mesure: 0, sons: 0, sobre: 0, habitue: '', revoir: 0, tous: 0, personne: 0, place: '', ...Object.fromEntries(reste.map((r) => [r.slice(0, r.indexOf('=')), r.slice(r.indexOf('=') + 1)])) },
  [W, H, D = 1] = o.ecran.split('x').map(Number)

// Les lancers dans l'ordre de lib/physics.mjs, la touche de chacun, et la part du chemin où la boule doit tomber.
const lancers = ['pointer', 'portee', 'fer', 'raspaille', 'rouler'], touches = [2, 3, 4, 5, 1], chutes = [0.72, 0.95, 1, 1, 0.53]
// Une partie entre ordis, déjà commencée. Avec « moi », elle s'arrête au tour de la première place.
export function partie({ terrain, taille, coups, mene, score, coup, defi, moi, humains, cochonnet, tous, personne, place, rivaux }) {
  if (+defi) return { g: startCent('Nora', +defi, 0, { mirror: !moi }) }
  const g = jeu.lobby(+taille, terrain, 13, 'national')
  g.players = g.players.map((_, i) => ((moi || +personne) && i < +humains ? { ...jeu.bot(i), name: ['Nora', 'Karim', 'Lou'][i], bot: false } : jeu.bot(i)))
  if (rivaux) {
    rivaux.split(',').forEach((name, i) => (g.players[2 * i + 1] = { ...jeu.bot(2 * i + 1), name }))
    g.cup = drawCup()
    g.cup.teams[rivalOf(g.cup)] = rivaux.split(',')
  }
  jeu.start(g)
  // Un tournoi tire son terrain au sort : ici, c'est celui qu'on demande.
  if (rivaux) g.map = terrain
  const tour = () => {
    if (g.tracing) jeu.perform(g, { action: 'circle', spot: jeu.automaticCircle() }, g.turn)
    else jeu.perform(g, { action: 'throw', aim: jeu.automatic(g) }, g.turn)
  }
  while (g.round < +mene) {
    while (g.phase === 'jack' || g.phase === 'play') tour()
    jeu.perform(g, { action: 'next' }, 0)
  }
  // Pendant un lancer, le jeu refait le score à partir des mènes passées.
  if (score) {
    g.score = score.split('-').map(Number)
    g.history = g.score.map((n, team) => ({ team, n }))
  }
  for (let i = 0; i < +coups && (g.phase === 'jack' || g.phase === 'play'); ) {
    const rond = g.tracing
    tour()
    if (!rond) i++
  }
  // Avec « moi », son tour, avec une boule à tirer si elle tire.
  const tire = moi === 'fer' || moi === 'raspaille',
    prete = () => (+cochonnet ? g.phase === 'jack' && g.turn === 0 && !g.tracing && g.round > 1 : g.phase === 'play' && g.last && (moi ? g.turn === 0 && g.seq > +coups && (!tire || jeu.foe(g)) : g.last.style !== 3))
  // Avec un hasard toujours égal, dans la page comme ici, l'ordi lance la boule essayée ici.
  const hasard = Math.random
  for (let i = 0; (+personne || place) && i < 3000; i++) {
    // Deux joueurs de cette équipe ont encore une boule : après le tir de l'un, l'autre ordi joue.
    const suite = g.left.filter((n, i) => i && i % 2 === g.turn % 2 && n > 0).length
    if (place && g.phase === 'play' && g.last) {
      const essai = structuredClone(g)
      Math.random = () => 0.5
      jeu.perform(essai, { action: 'throw', aim: jeu.automatic(essai) }, essai.turn)
      Math.random = hasard
      if (essai.phase === 'play' && essai.turn === +place && watchShot(essai.seq + 1, 0, false, true).name === 'player') return { g, fixe: 0.5 }
    }
    if (+personne && g.phase === 'play' && g.turn && g.last && suite > 1 && jeu.foe(g) && jeu.ranking(g)[0]?.d < 0.15) return { g }
    if (g.phase === 'jack' || g.phase === 'play') tour()
    else jeu.perform(g, { action: g.phase === 'won' ? 'again' : 'next' }, 0)
  }
  const seront = (c, [ligne, force]) => {
    const essai = structuredClone(g), aim = mienne(essai, moi), vus = []
    Math.random = () => c
    jeu.perform(essai, { action: 'throw', aim: { ...aim, x: aim.x + ligne / 3, line: ligne, error: aim.error + force } }, 0)
    while (essai.phase === 'play' && essai.turn && vus.length < 5) {
      vus.push(essai.turn)
      jeu.perform(essai, { action: 'throw', aim: jeu.automatic(essai) }, essai.turn)
    }
    Math.random = hasard
    return new Set(vus).size === 5
  }
  for (let i = 0; (moi || coup) && i < 3000; i++) {
    if (prete()) {
      if (+tous) {
        const fixe = [0.5, 0.45, 0.55, 0.4, 0.6].find((c) => [[0, 0], [0.03, 0], [-0.03, 0], [0, 0.03], [0, -0.03]].every((e) => seront(c, e)))
        if (fixe) return { g, fixe }
      } else if (!coup) {
        // Avec « rivaux », on veut les voir : l'un d'eux joue juste après.
        const essai = structuredClone(g)
        if (rivaux && moi) jeu.perform(essai, { action: 'throw', aim: mienne(essai, moi) }, 0)
        if (essai.turn % 2 || !rivaux || !moi) return { g }
      }
      for (const c of coup ? [0.5, 0.45, 0.55, 0.4, 0.6] : []) {
        // Un vrai geste ne tombe jamais au même endroit : son coup doit réussir aussi un peu à côté.
        const reussit = ([ligne, force]) => {
          const essai = structuredClone(g)
          Math.random = () => c
          const aim = moi ? mienne(essai, moi) : jeu.automatic(essai)
          jeu.perform(essai, { action: 'throw', aim: moi ? { ...aim, x: aim.x + ligne / 3, line: ligne, error: aim.error + force } : aim }, essai.turn)
          Math.random = hasard
          return essai.last.call === coup
        }
        if (reussit([0, 0]) && (!moi || [[0.03, 0], [-0.03, 0], [0, 0.03], [0, -0.03]].filter(reussit).length > 2)) return { g, fixe: c }
      }
    }
    if (g.phase === 'jack' || g.phase === 'play') tour()
    else jeu.perform(g, { action: g.phase === 'won' ? 'again' : 'next' }, 0)
  }
  return { g }
}
// Le lancer d'une personne qui s'arrête au milieu du vert, et ce qu'elle vise.
function mienne(g, moi) {
  const style = lancers.indexOf(moi), but = g.tir ? g.tir.spot : jeu.jack(g), k = chutes[style],
    { x, z } = style === 2 || style === 3 ? jeu.foe(g) : { x: but.x * k, z: but.z * k }
  return { x, z, style, line: 0, error: sweetSpot(g.players[0].kit, style, Math.hypot(x, z)) }
}

const pause = (ms) => new Promise((ok) => setTimeout(ok, ms))
// Où se voit à l'écran un endroit du sol, dans la vue de celui qui joue.
function pixel(g, { x, z }) {
  const v = playView(jeu.focusOf(g), W / H < 0.83, H), k = H / 2 / Math.tan((v.fov * Math.PI) / 360),
    dx = x - v.x, dz = z - v.z, cote = dx * Math.cos(v.yaw) - dz * Math.sin(v.yaw), devant = dx * Math.sin(v.yaw) + dz * Math.cos(v.yaw),
    fond = devant * Math.cos(v.pitch) + v.y * Math.sin(v.pitch)
  return { x: W / 2 + (k * cote) / fond, y: H / 2 + (k * (v.y * Math.cos(v.pitch) - devant * Math.sin(v.pitch))) / fond }
}
// Un doigt qui passe par des endroits de l'écran, { x, y, ms } : `ms` pour y arriver, en douceur. Un même endroit deux fois : il attend.
async function glisse(b, [de, ...suite]) {
  const doigt = (type, { x, y }) => b.page('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 })
  await doigt('mousePressed', de)
  for (const a of suite) {
    for (const debut = Date.now(); ; await pause(12)) {
      const u = Math.min(1, (Date.now() - debut) / a.ms), k = u * u * (3 - 2 * u)
      await doigt('mouseMoved', { x: de.x + (a.x - de.x) * k, y: de.y + (a.y - de.y) * k })
      if (u === 1) break
    }
    de = a
  }
  await doigt('mouseReleased', de)
}
// Son cochonnet : le doigt tire vers le bas de l'écran, de 5 % de sa hauteur pour 3 m à 24 % pour 13 m, hésite, puis lâche.
// Rend la partie une fois que c'est à elle de jouer sa boule.
async function lanceCochonnet(b, metres) {
  const x = W * 0.55, y = H * 0.56, bas = y + H * (0.05 + (0.19 * (metres - 3)) / 10)
  await glisse(b, [{ x, y }, { x, y: bas + H * 0.03, ms: 900 }, { x, y: bas, ms: 450 }, { x, y: bas, ms: 350 }])
  for (const fin = Date.now() + 15000; Date.now() < fin; await pause(100)) {
    const g = JSON.parse(await b.run(`sessionStorage.getItem('pastaga')`)).game
    if (g.phase !== 'play') continue
    // Le cochonnet s'arrête, puis la caméra revient.
    await pause(jeu.durationFor(g) + 1200)
    return g
  }
  throw new Error('le cochonnet est raté')
}
// Son lancer, avec les vrais gestes : un appui pose le repère, puis la barre d'espace lance l'aiguille et l'arrête, sur la ligne puis sur la force.
// `filme` : à faire juste avant la première jauge, ou dès la visée. Filmer ralentit la page : sur un PC lent, le jeu peut alors renoncer au lanceur.
async function lance(b, g, filme) {
  const coup = mienne(g, o.moi), { style } = coup, { x, y } = pixel(g, coup),
    choisit = (n) => b.run(`document.dispatchEvent(new KeyboardEvent('keydown', { key: '${touches[n]}', bubbles: true })); 1`)
  if (o.visee) {
    await filme()
    await pause(1100)
    if (o.visee !== o.moi) {
      await choisit(lancers.indexOf(o.visee))
      await pause(1300)
      await choisit(style)
      await pause(900)
    }
    await glisse(b, [{ x: x - W * 0.2, y: y + H * 0.1 }, { x: x + W * 0.05, y: y - H * 0.012, ms: 800 }, { x, y, ms: 500 }, { x, y, ms: 250 }])
    await pause(700)
  } else {
    await choisit(style)
    await pause(400)
    await glisse(b, [{ x, y }])
    await pause(1200)
  }
  const ecart = o.ecart.split(',').map(Number),
    attentes = [ecart[0], coup.error + ecart[1]].map((e) => ((Math.max(-1, Math.min(1, e)) + 1) / 2) * sweepOf(style))
  if (!o.visee) await filme()
  if (+o.film && !o.visee) await pause(700)
  return b.run(`(async () => {
    const appui = () => ['keydown', 'keyup'].forEach((type) => document.dispatchEvent(new KeyboardEvent(type, { code: 'Space', key: ' ', bubbles: true }))),
      jusque = (t) => new Promise((ok) => { const vois = () => (performance.now() >= t ? ok() : setTimeout(vois, Math.max(0, t - performance.now() - 6))); vois() })
    let t = performance.now()
    appui()
    for (const attente of ${JSON.stringify(attentes)}) { await jusque(t + attente + 6); t = performance.now(); appui() }
    return (performance.timeOrigin + t) / 1000
  })()`)
}

// Tout ce que le jeu envoie aux haut-parleurs passe aussi par ici. À lire dans la page avant qu'elle ne s'ouvre.
const ecoute = `{
  const relie = AudioNode.prototype.connect
  let sortie
  AudioNode.prototype.connect = function (vers, ...reste) {
    if (vers instanceof AudioDestinationNode) relie.call(this, (sortie ??= vers.context.createMediaStreamDestination()))
    return relie.call(this, vers, ...reste)
  }
  globalThis.enregistre = () => new Promise((parti) => {
    if (!sortie) return parti(0)
    const machine = new MediaRecorder(sortie.stream, { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 256000 }), parts = []
    machine.ondataavailable = (e) => parts.push(e.data)
    machine.onstart = () => parti((performance.timeOrigin + performance.now()) / 1000)
    globalThis.fini = () => new Promise((ok) => {
      machine.onstop = async () => {
        const octets = new Uint8Array(await new Blob(parts).arrayBuffer())
        let texte = ''
        for (let i = 0; i < octets.length; i += 32768) texte += String.fromCharCode(...octets.subarray(i, i + 32768))
        ok(btoa(texte))
      }
      machine.stop()
    })
    machine.start()
  })
}`

// Le nom de chaque bruit que le jeu joue, l'heure où il sort et sa force. À lire dans la page avant qu'elle ne s'ouvre.
const oreille = `{
  const bruits = (globalThis.bruits = []), noms = new WeakMap(), forces = new WeakMap()
  const lit = Response.prototype.arrayBuffer
  Response.prototype.arrayBuffer = async function () { const d = await lit.call(this); noms.set(d, this.url.split('/').pop()); return d }
  const decode = BaseAudioContext.prototype.decodeAudioData
  BaseAudioContext.prototype.decodeAudioData = async function (d, ...r) { const nom = noms.get(d), prise = await decode.call(this, d, ...r); noms.set(prise, nom ?? '?'); return prise }
  const relie = AudioNode.prototype.connect
  AudioNode.prototype.connect = function (vers, ...r) { if (vers instanceof AudioNode && !forces.has(this)) forces.set(this, vers); return relie.call(this, vers, ...r) }
  const part = AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start = function (quand = 0, ...r) {
    let noeud = this, gain = 1
    for (let i = 0; i < 4 && (noeud = forces.get(noeud)); i++) if (noeud instanceof GainNode) { gain = noeud.gain.value; break }
    bruits.push([(performance.timeOrigin + performance.now()) / 1000 + Math.max(0, quand - this.context.currentTime), noms.get(this.buffer) ?? '?', gain, this.buffer.duration])
    return part.call(this, quand, ...r)
  }
}`

// L'heure de chaque image du terrain, sans rien filmer : filmer ralentit la page.
const compteur = `{
  const heures = (globalThis.heures = []), ecran = (globalThis.ecran = [])
  let dessine = false
  for (const nom of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
    const vrai = WebGL2RenderingContext.prototype[nom]
    WebGL2RenderingContext.prototype[nom] = function (...a) {
      if (!dessine) { dessine = true; heures.push((performance.timeOrigin + performance.now()) / 1000) }
      return vrai.apply(this, a)
    }
  }
  const suite = () => { dessine = false; ecran.push((performance.timeOrigin + performance.now()) / 1000); requestAnimationFrame(suite) }
  requestAnimationFrame(suite)
}`

// Les plus longs travaux de la page sans une pause, et les fonctions qui les occupent, avec ce qu'elles appellent.
function travail({ nodes, samples, timeDeltas, startTime }) {
  const par = new Map(nodes.map((n) => [n.id, n])), parent = new Map(nodes.flatMap((n) => (n.children ?? []).map((c) => [c, n.id])))
  let t = startTime, bloc = null
  const blocs = []
  samples.forEach((id, i) => {
    t += timeDeltas[i]
    const libre = /^\((idle|program|root)\)$/.test(par.get(id).callFrame.functionName)
    if (libre) bloc = null
    else {
      if (!bloc) blocs.push((bloc = { de: t, a: t, ou: [] }))
      bloc.a = t
      bloc.ou.push([id, timeDeltas[i + 1] ?? 0])
    }
  })
  for (const { de, a, ou } of blocs.sort((p, q) => q.a - q.de - (p.a - p.de)).slice(0, 4)) {
    const total = new Map()
    for (const [id, dt] of ou) {
      const vus = new Set()
      for (let n = id; n; n = parent.get(n)) {
        const { functionName, url, lineNumber } = par.get(n).callFrame, nom = `${functionName || '?'} ${url.split('/').pop().split('?')[0]}:${lineNumber + 1}`
        if (!vus.has(nom)) total.set(nom, (total.get(nom) ?? 0) + dt)
        vus.add(nom)
      }
    }
    console.log(`${Math.round((a - de) / 1000)} ms de travail, ${((de - startTime) / 1e6).toFixed(2)} s après le début de la mesure :`)
    console.log([...total].filter(([nom]) => !/^\(root\)/.test(nom)).sort((p, q) => q[1] - p[1]).slice(0, 26).map(([nom, dt]) => `  ${(dt / 1000).toFixed(0).padStart(4)} ms  ${nom}`).join('\n'))
  }
}

mkdirSync(out, { recursive: true })
// Chrome filme à la finesse de son propre écran, pas à celle de la page. Le son n'attend pas le doigt d'une personne.
const b = await browser(o.habitue ? resolve(o.habitue) : join(resolve(out), 'chrome-' + process.pid), [W, H], ['--autoplay-policy=no-user-gesture-required', ...(+o.film ? ['--force-device-scale-factor=' + D] : [])], !!o.habitue)
try {
  await b.page('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: D, mobile: W < 900 })
  if (+o.ralenti > 1) await b.page('Emulation.setCPUThrottlingRate', { rate: +o.ralenti })
  if (+o.film) await b.page('Page.addScriptToEvaluateOnNewDocument', { source: ecoute })
  if (+o.mesure) await b.page('Page.addScriptToEvaluateOnNewDocument', { source: compteur })
  if (+o.sons) await b.page('Page.addScriptToEvaluateOnNewDocument', { source: oreille })
  if (o.avant) await b.page('Page.addScriptToEvaluateOnNewDocument', { source: readFileSync(o.avant, 'utf8') })
  if (+o.sobre) await b.page('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  await b.go(o.adresse + '/logo.svg')
  await pause(300)
  const { g, fixe } = partie(o),
    etat = { local: true, game: g, me: -1, version: 1, at: Date.now(), ...(fixe && { skip: g.last.id }) }
  const pose = () => b.run(`localStorage.setItem('pc-rendu', JSON.stringify('${o.rendu}').slice(1, -1)); localStorage.setItem('pc-tips', 'false'); sessionStorage.setItem('pastaga', ${JSON.stringify(JSON.stringify(etat))}); 1`)
  await pose()
  await b.go(o.adresse + '/')
  if (+o.chaud) {
    await pause(6000)
    await b.go(o.adresse + '/logo.svg')
    await pause(300)
    await pose()
    await b.go(o.adresse + '/')
  }
  // Le son s'éveille au premier appui, 0,3 s sur un PC sans haut-parleur. Dans une vraie partie, cet appui est dans le menu.
  await pause(+o.attente * 500)
  await b.run(`document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); 1`)
  await pause(+o.attente * 500)
  if (fixe) await b.run('Math.random = () => ' + fixe)
  if (o.lire) console.log(await b.run(readFileSync(o.lire, 'utf8')))
  if (+o.journal) console.log(await b.run(`performance.getEntriesByType('resource').filter((r) => /lanceur/.test(r.name)).map((r) => (r.startTime / 1000).toFixed(2) + ' ' + (r.responseEnd / 1000).toFixed(2) + ' ' + r.name.split('/').pop()).join(' | ') + ' | ' + (performance.now() / 1000).toFixed(2) + ' maintenant'`))
  const images = []
  b.on.set('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    images.push({ at: metadata.timestamp, data })
    b.page('Page.screencastFrameAck', { sessionId })
  })
  let son = 0, filmee = false
  const fin = +o.garde || +o.film ? D : 1,
    filme = async () => {
      if (+o.mesure || filmee) return
      filmee = true
      // Chrome filme ce qui bouge le plus. Quand le terrain se fige, au début d'une jauge, il attend 0,25 s avant de filmer autre chose :
      // un voile invisible, qui change à chaque image, l'en empêche.
      await b.run(`{
        const voile = document.body.appendChild(document.createElement('i'))
        voile.style.cssText = 'position:fixed;inset:0;background:#000;z-index:99999;pointer-events:none;will-change:opacity'
        let n = 0
        const vit = () => { voile.style.opacity = n++ % 2 ? 0.001 : 0.002; requestAnimationFrame(vit) }
        vit()
      }`)
      if (+o.film) son = await b.run('enregistre()')
      await b.page('Page.startScreencast', { format: 'jpeg', quality: +o.qualite, everyNthFrame: 1, maxWidth: W * fin, maxHeight: H * fin })
    }
  const debute = Date.now() / 1000
  if (!o.moi) await filme()
  if (+o.profil) {
    await b.page('Profiler.enable')
    await b.page('Profiler.setSamplingInterval', { interval: 250 })
    await b.page('Profiler.start')
  }
  if (+o.cochonnet) await filme()
  const lancee = o.moi ? (await lance(b, +o.cochonnet ? await lanceCochonnet(b, +o.cochonnet) : g, filme)) - 0.4 : 0
  // Le bouton « Ralenti » arrive quand les boules s'arrêtent.
  if (+o.revoir)
    await b.run(`{
      const attend = () => { const bouton = document.querySelector('.rewatch'); if (bouton && !bouton.disabled) setTimeout(() => bouton.click(), 600); else setTimeout(attend, 50) }
      attend()
    }`)
  if (+o.touche) {
    await pause(+o.touche * 1000)
    for (const type of ['mousePressed', 'mouseReleased']) await b.page('Input.dispatchMouseEvent', { type, x: W / 2, y: H * 0.45, button: 'left', clickCount: 1 })
  }
  await pause((+o.duree - +o.touche) * 1000)
  if (+o.mesure) {
    // Sans « moi », depuis le début de la mesure.
    const arret = lancee ? lancee + 0.4 : debute, heures = (await b.run('heures')).filter((t) => t > arret - 0.02), trous = heures.slice(1).map((t, i) => [Math.round((t - heures[i]) * 1000), (heures[i] - arret).toFixed(2)]).sort((p, q) => q[0] - p[0])
    console.log(`${heures.length} images en ${o.duree} s ; la première ${Math.round((heures.find((t) => t > arret) - arret) * 1000)} ms après l'arrêt de la jauge ; les plus longues attentes : ${trous.slice(0, 5).map(([ms, s]) => `${ms} ms à ${s} s`).join(', ')} ; ${trous.filter(([ms]) => ms > 25).length} de plus de 25 ms, soit ${trous.reduce((n, [ms]) => n + (ms > 25 ? ms : 0), 0)} ms`)
    // Pendant qu'elle vise et dose, le terrain se fige : ce sont les images de l'écran qui comptent.
    if (lancee) {
      const avant = (await b.run('ecran')).filter((t) => t > debute + 0.5 && t < arret)
      console.log(`Avant : ${avant.slice(1).map((t, i) => [Math.round((t - avant[i]) * 1000), (avant[i] - arret).toFixed(2)]).sort((p, q) => q[0] - p[0]).slice(0, 4).map(([ms, s]) => `${ms} ms à ${s} s`).join(', ')}`)
    }
    if (+o.sons) console.log((await b.run('bruits')).filter(([t]) => t > arret - 3).map(([t, nom, gain, d]) => `  ${(t - arret).toFixed(2)} s ${nom} force ${gain.toFixed(2)} dure ${d.toFixed(2)} s`).join('\n'))
    if (+o.profil) travail((await b.page('Profiler.stop')).profile)
    throw null
  }
  await b.page('Page.stopScreencast')
  // Une dernière image arrive parfois après la fin.
  b.on.delete('Page.screencastFrame')
  if (+o.profil) travail((await b.page('Profiler.stop')).profile)
  if (+o.film) {
    const dossier = join(out, nom + '.film')
    rmSync(dossier, { recursive: true, force: true })
    mkdirSync(dossier)
    images.forEach((une, i) => writeFileSync(join(dossier, String(i).padStart(5, '0') + '.jpg'), Buffer.from(une.data, 'base64')))
    if (son) writeFileSync(join(dossier, 'son.webm'), Buffer.from(await b.run('fini()'), 'base64'))
    // En secondes depuis la première image. `lancee` : l'arrêt de la seconde jauge.
    writeFileSync(join(dossier, 'film.json'), JSON.stringify({ images: images.map((une) => une.at - images[0].at), son: son - images[0].at, lancee: lancee ? lancee + 0.4 - images[0].at : null }))
  } else while (images.length > 1 && images[1].at < lancee) images.shift()
  const debut = images[0]?.at ?? 0
  const trous = images.slice(1).map((une, i) => [Math.round((une.at - images[i].at) * 1000), (images[i].at - debut).toFixed(2)]).sort((p, q) => q[0] - p[0])
  console.log(images.length, 'images en', ((images.at(-1)?.at ?? 0) - debut).toFixed(1), 's ; les plus longues attentes entre deux :', trous.slice(0, 5).map(([ms, s]) => `${ms} ms à ${s} s`).join(', '))
  // Une image tous les « pas » secondes, sur une seule planche.
  const choix = []
  for (const one of images) if (one.at - debut >= choix.length * +o.pas) choix.push(one)
  if (+o.garde) choix.forEach((one, i) => writeFileSync(join(out, `${nom}-${String(i).padStart(4, '0')}-${(one.at - debut).toFixed(2)}.jpg`), Buffer.from(one.data, 'base64')))
  const large = Math.min(W, +o.colonnes > 5 ? 230 : 460), haut = Math.round((large * H) / W)
  await b.go('about:blank')
  const planche = await b.run(`(async () => {
    const list = ${JSON.stringify(choix.map((c) => ({ t: (c.at - debut).toFixed(1), src: 'data:image/jpeg;base64,' + c.data })))}
    const c = document.createElement('canvas'), n = ${+o.colonnes}
    c.width = n * ${large}; c.height = Math.ceil(list.length / n) * ${haut}
    const x = c.getContext('2d')
    x.font = '700 15px sans-serif'
    for (const [i, { t, src }] of list.entries()) {
      const im = new Image(); im.src = src; await im.decode()
      const l = (i % n) * ${large}, h = Math.floor(i / n) * ${haut}
      x.imageSmoothingQuality = 'high'
      x.drawImage(im, l, h, ${large}, ${haut})
      x.fillStyle = '#000a'; x.fillRect(l, h, 46, 20); x.fillStyle = '#fff'; x.fillText(t + ' s', l + 5, h + 15)
    }
    return c.toDataURL('image/jpeg', 0.9).split(',')[1]
  })()`)
  writeFileSync(join(out, nom + '.jpg'), Buffer.from(planche, 'base64'))
  console.log('planche', nom + '.jpg', choix.length, 'vignettes')
} catch (e) {
  if (e) console.log('RATÉ', e.message)
} finally {
  await b.close()
}
