import { ownView } from '/lib/cameras.mjs'
import { cupLooks } from '/lib/cup-looks.mjs'
// Les joueurs côte à côte dans le vrai décor, dessinés par le code du jeu (lib/lanceur.js) avec les fichiers de public/lanceur.
// ?gens=:tire:-3:0,marius:pointe:-2:1:0.3&vues=pied,buste&lieu=port&ecart=0.8&w=1800&h=700&nom=x.jpg
// Un nom de lib/joueurs.mjs marche aussi : c’est la tête et les couleurs de ce joueur du tournoi. &dos=ANA écrit un prénom au dos.
// &film=1&vol=1&images=95:185 filme le geste, avec la boule qui part (vol) et seulement ces images : ce sont les films du menu.
// Un nom suivi de @coupe+barbe+cheveux+chapeau+lunettes porte ces pièces de lib/coiffe.js : « jo@raie+courte+b3511f ».
// Chacun : nom (vide pour l'homme de base) : geste : instant : équipe : de combien il tourne. Une rangée par vue.
import { pointerOf, profileOf } from '/lib/gesture-profiles.mjs'
import * as T from 'three'
import { createThrower } from '/lib/lanceur.js'
import { players } from '/lib/joueurs.mjs'
import { plateau } from './plateau.mjs'

const q = new URLSearchParams(location.search), get = (k, d) => q.get(k) ?? d, W = +get('w', 1800), H = +get('h', 700), ecart = +get('ecart', 0.8), out = get('nom', 'famille.jpg')
const coiffe = (t) => { const [coupe, barbe, cheveux = '74513a', chapeau, lunettes, poils] = t.split('+'); return { key: t, coiffe: { coupe, barbe, cheveux: '#' + cheveux, poils: '#' + (poils ?? cheveux), chapeau: chapeau || undefined, lunettes: lunettes || undefined } } }
const gens = get('gens', ',marius,fanny,jo,zezette,tonton,nine').split(',').map((x, i) => { const [qui, geste = 'tire', t = '-3', equipe = i % 2, tour = 0, style, lean = 0, breath = 0] = x.split(':'); const [nom, tete] = qui.split('@'); const joueur = players[nom]; return { look: tete ? coiffe(tete) : joueur ? cupLooks[nom] : null, nom: joueur ? joueur.body : nom, teinte: joueur?.tint ?? null, geste: geste || 'tire', t: +t, equipe: +equipe, tour: +tour, profile: geste === 'pointe' ? pointerOf(style?.split('+')[0], profileOf(style?.replace(/^[^+]*/, ''))) : profileOf(style), lean: +lean, breath: +breath } })
// Hauteur visée, distance, ouverture, hauteur de la caméra, tour de chacun
const vues = { portrait: [1.6, 7, 0.37, 1.6, 0.3], pied: [0.92, 7, 0, 1.25, 0], trois: [0.92, 7, 0, 1.25, 0.65], profil: [0.92, 7, 0, 1.25, 1.571], dos: [0.92, 7, 0, 1.5, 3.1416], buste: [1.42, 7, 0.62, 1.5, 0], busted: [1.42, 7, 0.62, 1.5, 0.75], buste3: [1.42, 7, 0.62, 1.5, -0.75], bustep: [1.42, 7, 0.62, 1.5, 1.571], tete: [1.56, 7, 0.34, 1.62, 0], tete3: [1.56, 7, 0.34, 1.62, 0.7], tetep: [1.56, 7, 0.34, 1.62, 1.571], teted: [1.56, 7, 0.34, 1.75, 2.6], bas: [0.55, 7, 1.15, 0.9, 0.5], basd: [0.55, 7, 1.15, 0.9, 2.6] }
const rangees = get('vues', 'pied').split(',')
// Épreuve du vestiaire avec la caméra joueur sur téléphone.
vues.moi = [1, 2, 0, 1, 0]
if (get('sponsors','')) {
  const { figureOf } = await import('/lib/people.mjs')
  const { readyPrint } = await import('/lib/sponsor-print.js')
  for (const [i,id] of get('sponsors','').split(',').entries()) {
    const kit = figureOf({pieds:get("pieds","").split(",")[i]||"baskets",haut:'mistral',bas:get("bas","survet"),coupe:'court',poitrail:id,dossard:id,manches:id})
    await readyPrint(kit.look.tenue)
    Object.assign(gens[i],{nom:kit.name,teinte:kit.tint,look:kit.look})
  }
}
const tailles = { '': 1.75, marius: 1.69, fanny: 1.68, jo: 1.81, zezette: 1.58, tonton: 1.85, nine: 1.72 } // les vues serrées visent chacun à sa hauteur
const canvas = document.createElement('canvas'), planche = document.createElement('canvas')
planche.width = W; planche.height = H * rangees.length
document.body.append(planche)
const seul = get('seul', '') === '1' // chacun dans sa case, pour les vues serrées
const large = seul ? Math.floor(W / gens.length) : W
const p = await plateau({ canvas, lieu: get('lieu', 'port'), W: large, H, tourne: get('tourne', '') === '1', foule: get('foule', '0') === '1' })
const thrower = createThrower({ engine: p.engine, site: p.site, env: p.env, daylight: p.daylight, lite: get('lite', '') === '1', next: (run) => setTimeout(run), spare: () => 40 })
const cam = new T.PerspectiveCamera(30, large / H, 0.05, 160), autre = new T.PerspectiveCamera(30, large / H, 0.05, 160)
const noms = [...new Set(gens.map((g) => g.nom))], t0 = performance.now()
const dos = get('dos', '')
await thrower.load()
// Chaque style de tir a son fichier : attendre qu'il soit là, puis le prendre au repos
for (const { profile } of gens) if (profile) {
  while (!thrower.learn(profile)) await new Promise((ok) => setTimeout(ok, 20))
  thrower.pose(profile.of ?? 'tire', -5, 0, 0, profile)
}
thrower.invite(noms); thrower.groom(gens.map((g) => ({ name: g.nom, look: g.look })))
if (dos) for (const equipe of [0, 1]) thrower.print(equipe, dos)
while (!noms.every((n) => thrower.has(n)) || !gens.every((g) => thrower.has(g.nom, g.look)) || !p.ready()) {
  if (performance.now() - t0 > 600000) throw new Error('pas prêts : ' + noms.filter((n) => !thrower.has(n)))
  p.dessiner(cam, 1, { avant: () => { for (let i = 0; i < 12; i++) thrower.prepare(cam, false) } })
  await new Promise((ok) => setTimeout(ok))
}
const c = planche.getContext('2d'), look = (g) => ({ kit: 0, set: 'inox', team: g.equipe, name: '' })
const boules = gens.map((g) => [p.boule(look(g)), p.boule(look(g))])
const vol = get('vol', '') === '1' // vu de profil seulement : la boule part le long de l'image
const place = (i) => (seul ? 0 : (i - (gens.length - 1) / 2) * ecart)
const dessiner = () => rangees.forEach((nom, j) => {
  const [vise, loin, haut, oeil, tour] = vues[nom], recul = +get('recul', loin)
  const montre = haut ? haut / +get('zoom', 1) : +get('montre', 2.1), monte = haut ? +get('monte', 0) : 0
  cam.fov = (2 * Math.atan(montre / 2 / recul) * 180) / Math.PI
  const cote = +get('cote', 0), viser = (plus) => { cam.position.set(cote, oeil + plus, -recul); cam.lookAt(cote, vise + monte + plus, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld() }
  viser(0)
  if (nom === 'moi') {
    const shot = ownView('tire',{x:0,z:8},[],{left:8,right:large-8,top:128,bottom:H-196},large,H)
    cam.position.set(shot.x,shot.y,-shot.z)
    cam.rotation.set(-shot.pitch,-shot.yaw,0,'YXZ')
    cam.fov=shot.fov
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
  }
  const poser = (g) => {
    thrower.dress(g.equipe, g.nom, g.teinte, dos, g.look)
    return thrower.pose(g.geste, g.t, g.tour + (g.profile?.hand === "left" && nom === "profil" ? -tour : tour), 0, g.profile, g.lean, g.breath)
  }
  for (const groupe of seul ? gens.map((g, i) => [i]) : [gens.map((g, i) => i)]) {
    if (seul && haut) viser((gens[groupe[0]].look?.height ? gens[groupe[0]].look.height / 100 : tailles[gens[groupe[0]].nom] ?? 1.75) - 1.75)
    boules.forEach((b, i) => {
      const ici = groupe.includes(i), mains = ici && poser(gens[i])
      for (const [k, main] of ['right', 'left'].entries()) {
        const o = b[k].o
        const g = gens[i], part = ici && !k && vol && g.geste !== 'gagne' && g.t >= 0 && g.main
        o.visible = ici && (k === 0 ? g.t < 0 || !!part : true) && g.geste !== 'gagne'
        const ou = ici ? mains[main].p.clone() : new T.Vector3(0, -9, 0)
        if (ici && !k && g.t < 0) { g.sens = Math.sign(ou.x - (g.main?.x ?? ou.x)) || g.sens; g.main = ou.clone(); g.quand = g.t }
        if (part) { const s = g.t - g.quand; ou.copy(g.main).add(new T.Vector3(7 * g.sens * s, 3 * s - 4.9 * s * s, 0)) }
        b[k].mettre(ici ? ou.add(new T.Vector3(-place(i), 0, 0)) : ou, ici ? mains[main].q : null)
      }
    })
    p.dessiner(cam, 10, {
      net: recul, flou: +get('flou', 0.4), regarde: [0, 0, 3],
      avant: () => {
        for (const i of groupe) {
          poser(gens[i])
          autre.copy(cam); autre.position.x += place(i); autre.updateMatrixWorld()
          thrower.shade({ turn: p.tour, held: gens[i].t < 0 && gens[i].geste !== 'gagne' })
          p.reprendre()
          thrower.draw(autre, { turn: p.tour, behind: nom === 'moi' || get('derriere', '') === '1' })
        }
      },
    })
    c.drawImage(canvas, seul ? groupe[0] * large : 0, j * H)
  }
})
dessiner()
window.prises = async () => {
  // Séquence de contrôle du clip debout, 25 i/s, lâcher à l’image 160.
  if (get('film', '') === '1') {
    const { breathAt, tensionAt } = await import('/lib/gesture.mjs')
    const [de, a] = get('images', '0:200').split(':').map(Number)
    for (let i = de; i < a; i++) {
      for (const g of gens) {
        g.t = (i - 160) / 25
        if (!g.profile || g.geste !== 'tire') continue
        if (vol) continue // le menu montre le geste seul, sans le souffle ni la réaction
        g.breath = breathAt(1, 0, 40 * i, g.profile)
        g.lean = tensionAt([0], [6, 6], { actor: 0, id: 3, k: 1, aim: { style: 2 } }, g.t, g.profile)
      }
      dessiner()
      const frame = await new Promise(ok => planche.toBlob(ok, 'image/jpeg', 0.96))
      await fetch('/pose' + i + '.jpg', { method: 'POST', body: frame })
    }
    return `${a - de} images à 25 i/s`
  }
  const blob = await new Promise((ok) => planche.toBlob(ok, 'image/jpeg', 0.92))
  await fetch('/' + out, { method: 'POST', body: blob })
  return `${out} ${p.engine.info.render.triangles} triangles au dernier dessin, prêts en ${Math.round(performance.now() - t0)} ms, ${p.engine.info.programs.length} programmes`
}
window.pret = true
