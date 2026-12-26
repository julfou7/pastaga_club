// Regarde une vraie partie du jeu, entre ordis, dans un Chrome sans fenêtre : une planche d'images, ou une image à un moment donné.
// Le jeu doit déjà tourner sur ce PC : npm run dev -- --port 5190
// node partie.mjs <dossier des images> <nom> [clé=valeur]...
//   terrain=port  taille=1|2|3  coups=2 (boules déjà jouées)  mene=1  score=12-12  coup=carreau (la prochaine boule sera un coup de ce nom)  defi=90 (son coup miroir)  ecran=390x844x2  duree=12 (secondes filmées)
//   pas=0.4 (secondes entre deux vignettes)  colonnes=8  attente=6 (secondes avant de filmer)  rendu=haute|normale
//   garde=1 (écrit aussi chaque vignette en entier)  adresse=http://127.0.0.1:5190  ralenti=1 (processeur n fois plus lent)  journal=1 (heures de ses fichiers)
//   chaud=1 (ouvre la partie une première fois : ses fichiers sont alors déjà là, comme après un passage par le menu)
//   lire=fichier.js (du code à lire dans la page à la fin, dont la réponse est écrite ici)  touche=8.5 (un appui au milieu de l'écran, à cette seconde du film)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { browser } from './serveur.mjs'
import * as jeu from '../../../lib/game.mjs'
import { startCent } from '../../../lib/cent.mjs'

const [out, nom, ...reste] = process.argv.slice(2),
  o = { terrain: 'port', taille: 2, coups: 2, mene: 1, ecran: '390x844x2', duree: 12, pas: 0.4, colonnes: 8, attente: 6, rendu: 'haute', garde: 0, adresse: 'http://127.0.0.1:5190', ralenti: 1, journal: 0, chaud: 0, defi: 0, coup: '', score: '', touche: 0, ...Object.fromEntries(reste.map((r) => [r.slice(0, r.indexOf('=')), r.slice(r.indexOf('=') + 1)])) },
  [W, H, D = 1] = o.ecran.split('x').map(Number)

// Une partie entre ordis, déjà commencée.
export function partie({ terrain, taille, coups, mene, score, coup, defi }) {
  if (+defi) return { g: startCent('Nora', +defi, 0, { mirror: true }) }
  const g = jeu.lobby(+taille, terrain, 13, 'national')
  g.players = g.players.map((_, i) => jeu.bot(i))
  jeu.start(g)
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
  // Avec un hasard toujours égal, dans la page comme ici, l'ordi lance la boule essayée ici.
  const hasard = Math.random
  for (let i = 0; coup && i < 3000; i++) {
    if (g.phase === 'play' && g.last && g.last.style !== 3)
      for (const c of [0.5, 0.45, 0.55, 0.4, 0.6]) {
        const essai = structuredClone(g)
        Math.random = () => c
        jeu.perform(essai, { action: 'throw', aim: jeu.automatic(essai) }, essai.turn)
        Math.random = hasard
        if (essai.last.call === coup) return { g, fixe: c }
      }
    if (g.phase === 'jack' || g.phase === 'play') tour()
    else jeu.perform(g, { action: g.phase === 'won' ? 'again' : 'next' }, 0)
  }
  return { g }
}

mkdirSync(out, { recursive: true })
const pause = (ms) => new Promise((ok) => setTimeout(ok, ms))
const b = await browser(join(resolve(out), 'chrome-' + process.pid), [W, H])
try {
  await b.page('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: D, mobile: W < 900 })
  if (+o.ralenti > 1) await b.page('Emulation.setCPUThrottlingRate', { rate: +o.ralenti })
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
  await pause(+o.attente * 1000)
  if (fixe) await b.run('Math.random = () => ' + fixe)
  if (o.lire) console.log(await b.run(readFileSync(o.lire, 'utf8')))
  if (+o.journal) console.log(await b.run(`performance.getEntriesByType('resource').filter((r) => /lanceur/.test(r.name)).map((r) => (r.startTime / 1000).toFixed(2) + ' ' + (r.responseEnd / 1000).toFixed(2) + ' ' + r.name.split('/').pop()).join(' | ') + ' | ' + (performance.now() / 1000).toFixed(2) + ' maintenant'`))
  const images = []
  b.on.set('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    images.push({ at: metadata.timestamp, data })
    b.page('Page.screencastFrameAck', { sessionId })
  })
  await b.page('Page.startScreencast', { format: 'jpeg', quality: 88, everyNthFrame: 1, maxWidth: W * D, maxHeight: H * D })
  if (+o.touche) {
    await pause(+o.touche * 1000)
    for (const type of ['mousePressed', 'mouseReleased']) await b.page('Input.dispatchMouseEvent', { type, x: W / 2, y: H * 0.45, button: 'left', clickCount: 1 })
  }
  await pause((+o.duree - +o.touche) * 1000)
  await b.page('Page.stopScreencast')
  const debut = images[0]?.at ?? 0
  console.log(images.length, 'images en', ((images.at(-1)?.at ?? 0) - debut).toFixed(1), 's')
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
  console.log('RATÉ', e.message)
} finally {
  await b.close()
}
