// Rendus hors jeu. Une seule scène, les mêmes habits et les mêmes poses que dans le rond.
import * as T from 'three'
import { plateau } from './plateau.mjs'
import { createThrower } from '/lib/lanceur.js'
import { players } from '/lib/joueurs.mjs'
import { cupLooks } from '/lib/cup-looks.mjs'

window.pret = true
window.prises = async () => {
  const canvas = document.createElement('canvas')
  const p = await plateau({canvas, W: 352, H: 560, foule: false, ombre: 512})
  const { engine, site, env, daylight } = p
  engine.shadowMap.enabled = false
  const actor = createThrower({ engine, site, env, daylight, lite: true, next: f => setTimeout(f), spare: () => 40 })
  const cam = new T.PerspectiveCamera(20, 1, 0.05, 60)
  cam.position.set(0, 1.45, -7)
  cam.lookAt(0, 1.25, 0)
  await actor.load()
  const roster = Object.values(players)
  const names = [...new Set(roster.map(p => p.body))]
  actor.invite(names)
  while (!names.every(n => actor.has(n))) {
    for (let i = 0; i < 12; i++) actor.prepare(cam, false)
    await new Promise(ok => setTimeout(ok, 10))
  }
  const only = new URLSearchParams(location.search).get('only')?.split(',').map(Number)
  const seen = [...roster.entries()].filter(([i]) => !only || only.includes(i))
  actor.groom(seen.map(([, p]) => ({ name: p.body, look: cupLooks[p.name] })))
  while (!seen.every(([, p]) => actor.has(p.body, cupLooks[p.name]))) await new Promise(ok => setTimeout(ok, 10))
  const props = new T.Scene()
  const ball = p.boule({kit: 0, set:'inox', team:1, name:''})
  props.add(ball.o, new T.HemisphereLight(0xffffff,0x96826e,2))
  const key = new T.DirectionalLight(0xffffff,2)
  key.position.set(-1,2,-1)
  props.add(key)
  const pose = (gesture,t,angle) => {
    const {right} = actor.pose(gesture,t,angle,0,null,0,0,true)
    ball.mettre(right.p.clone(), right.q)
    ball.o.visible = t < 0
  }
  const photo = async (file, w, h, center, span) => {
    engine.setRenderTarget(null)
    engine.setSize(w,h,false)
    engine.setClearColor(0xe3e7e4, 1)
    engine.clear()
    cam.aspect = w/h
    cam.position.set(0,center,-7)
    cam.lookAt(0,center,0)
    cam.fov = 2 * Math.atan(span/14) * 180/Math.PI
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    actor.draw(cam,{ turn: 0, behind: false })
    engine.render(props,cam)
    const blob = await new Promise(ok => canvas.toBlob(ok,'image/jpeg',0.97))
    await fetch('/'+file+'.jpg',{method:'POST',body:blob})
  }
  for (const [i, person] of seen) {
    const look = cupLooks[person.name]
    actor.dress(1, person.body, person.tint, '', look)
    pose('tire',-3,0.22)
    await photo('face'+i,256,256,look.height/100-0.135,0.42)
    await photo('silhouette'+i,352,560,1.00,2.14)
    if ([0,13,25,32,33,46].includes(i)) {
      for (const [j,t] of [-1.6,-0.56,0.19].entries()) {
        pose(person.role ? 'tire' : 'pointe',t,look.motion.hand==='left' ? -1.12 : 1.12)
        await photo('geste'+i+'-'+j,420,440,0.97,2.10)
      }
    }
  }
  actor.dispose()
  return roster.length
}
