// Lecture des fichiers du lanceur, et son squelette : une pose par image, mélangée entre deux images.
import * as THREE from 'three'
const kinds = { f4: Float32Array, u4: Uint32Array, u2: Uint16Array, i2: Int16Array, u1: Uint8Array, i1: Int8Array }

export async function read(url) {
  const b = await (await fetch(url)).arrayBuffer(), n = new Uint32Array(b, 0, 1)[0], head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)))
  const { tables, ...out } = head
  for (const [name, [at, shape, kind]] of Object.entries(tables)) out[name] = new kinds[kind](b, 4 + n + at, shape.reduce((a, c) => a * c, 1))
  return out
}

export class Squelette {
  constructor(noms, repos) {
    this.noms = noms
    const inverses = noms.map((_, i) => new THREE.Matrix4().makeTranslation(-repos[i * 3], -repos[i * 3 + 1], -repos[i * 3 + 2]))
    this.bones = noms.map((n) => { const b = new THREE.Bone(); b.name = n; b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; return b })
    this.skeleton = new THREE.Skeleton(this.bones, inverses)
  }
  // Rend l'image la plus proche, pour lire le reste au même endroit.
  pose(g, t) {
    const n = this.noms.length, last = g.t.length - 1, step = g.t[1] - g.t[0], x = Math.min(last, Math.max(0, (t - g.t[0]) / step)), i = Math.min(last - 1, Math.floor(x)), k = x - i
    const a = new THREE.Quaternion(), b = new THREE.Quaternion(), p = new THREE.Vector3(), q = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1)
    this.bones.forEach((bone, o) => {
      a.fromArray(g.tours, (i * n + o) * 4).slerp(b.fromArray(g.tours, ((i + 1) * n + o) * 4), k)
      p.fromArray(g.places, (i * n + o) * 3).lerp(q.fromArray(g.places, ((i + 1) * n + o) * 3), k)
      bone.matrixWorld.compose(p, a, one)
    })
    this.skeleton.update()
    return Math.round(x)
  }
}
