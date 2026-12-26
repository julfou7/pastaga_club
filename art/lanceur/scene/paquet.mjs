// Relit les paquets d'alleger.py : des tableaux d'entiers écrits en écarts, les plis des habits, et les gestes à 30 images par seconde.
// Le geste se lit selon l'heure, jamais selon le nombre d'images : une courbe passe par les images gardées.
import * as T from 'three'
const genres = { i1: Int8Array, u1: Uint8Array, i2: Int16Array, u2: Uint16Array }

// Pour chaque point, ses voisins écrits avant lui : leur moyenne le prédit
function avant(faces, n) {
  const vus = new Set(), compte = new Uint32Array(n + 1), paires = []
  for (let i = 0; i < faces.length; i += 3) for (let k = 0; k < 3; k++) {
    let a = faces[i + k], b = faces[i + (k + 1) % 3]
    if (a > b) [a, b] = [b, a]
    const cle = a * 65536 + b
    if (!vus.has(cle)) { vus.add(cle); paires.push(a, b); compte[b + 1]++ }
  }
  for (let i = 0; i < n; i++) compte[i + 1] += compte[i]
  const at = compte.slice(), liste = new Uint16Array(paires.length / 2)
  for (let i = 0; i < paires.length; i += 2) liste[at[paires[i + 1]]++] = paires[i]
  return { debut: compte, liste }
}

export async function paquet(url) {
  const b = await (await fetch(url)).arrayBuffer(), n = new Uint32Array(b, 0, 1)[0], tete = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), brut = new Uint8Array(b, 4 + n), liens = new Map()
  // Les nombres tels quels ; `reels` les remet à leur vraie échelle
  function entiers(nom) {
    const { ou, forme: [lignes, colonnes], genre, ordre = 1, voisins } = tete.tables[nom], total = lignes * colonnes, out = new genres[genre](total), deux = out.BYTES_PER_ELEMENT === 2
    let lien = null, at = ou
    if (voisins) {
      const piece = nom.split('.')[0]
      if (!liens.has(piece)) liens.set(piece, avant(entiers(piece + '.faces'), lignes))
      lien = liens.get(piece)
    }
    for (let c = 0; c < colonnes; c++) {
      let v = 0, elan = 0
      for (let l = c, i = 0; l < total; l += colonnes, at++, i++) {
        const z = deux ? brut[at] | brut[at + total] << 8 : brut[at], e = (z >>> 1) ^ -(z & 1)
        if (lien) {
          const { debut, liste } = lien, a = debut[i], f = debut[i + 1]
          let s = 0
          for (let k = a; k < f; k++) s += out[liste[k] * colonnes + c]
          out[l] = (f > a ? Math.floor(s / (f - a)) : i ? out[l - colonnes] : 0) + e
        } else out[l] = v += ordre === 2 ? elan += e : e
      }
    }
    return out
  }
  function reels(nom) {
    const { forme: [, colonnes], bas, pas } = tete.tables[nom], a = entiers(nom), out = new Float32Array(a.length), seul = !Array.isArray(pas)
    for (let i = 0; i < a.length; i++) { const c = i % colonnes; out[i] = (bas ? bas[c] : 0) + a[i] * (seul ? pas : pas[c]) }
    return out
  }
  return { tete, entiers, reels, noms: Object.keys(tete.tables), a: (nom) => nom in tete.tables, colonnes: (nom) => tete.tables[nom].forme[1] }
}

// Une pièce prête à dessiner. `mimiques` : ses mouvements du visage ; `plis` : ceux du tissu, s'il en a.
export function piece(p, nom) {
  const geo = new T.BufferGeometry(), points = p.reels(nom + '.points'), n = points.length / 3
  const quatre = (a) => { const o = new Int8Array(n * 4); for (let i = 0; i < n; i++) o.set(a.subarray(i * 3, i * 3 + 3), i * 4); return o }
  geo.setAttribute('position', new T.BufferAttribute(points, 3))
  geo.setAttribute('normal', new T.BufferAttribute(quatre(p.entiers(nom + '.normales')), 4, true))
  geo.setAttribute('uv', new T.BufferAttribute(p.reels(nom + '.uv'), 2))
  geo.setAttribute('skinIndex', new T.BufferAttribute(p.entiers(nom + '.os'), 4))
  geo.setAttribute('skinWeight', new T.BufferAttribute(p.entiers(nom + '.poids'), 4, true))
  geo.setIndex(new T.BufferAttribute(p.entiers(nom + '.faces'), 1))
  for (const k of p.noms) if (k.startsWith(nom + '.a_')) geo.setAttribute(k.slice(nom.length + 3), new T.BufferAttribute(p.reels(k), p.colonnes(k)))
  const mimiques = p.noms.filter((k) => k.startsWith(nom + '.mine_') && k.endsWith('.qui')).map((k) => k.slice(nom.length + 6, -4)), dv = [], dn = []
  for (const m of mimiques) {
    const qui = p.entiers(`${nom}.mine_${m}.qui`), a = p.reels(`${nom}.mine_${m}.p`), b = p.reels(`${nom}.mine_${m}.n`), v = new Float32Array(n * 3), w = new Float32Array(n * 3)
    qui.forEach((i, j) => { v.set(a.subarray(j * 3, j * 3 + 3), i * 3); w.set(b.subarray(j * 3, j * 3 + 3), i * 3) })
    dv.push(v); dn.push(w)
  }
  if (dv.length) {
    geo.morphTargetsRelative = true
    geo.morphAttributes.position = dv.map((a) => new T.BufferAttribute(a, 3))
    geo.morphAttributes.normal = dn.map((a) => new T.BufferAttribute(a, 3))
  }
  return { geo, mimiques, plis: p.a(nom + '.plis_p') ? plis(p, nom, geo, n) : null }
}

// Les plis d'un habit : une petite image, où chaque point trouve à la suite ses K mouvements puis ses K normales.
// Il les dose selon ses zones (la manche, le dos, le bas...), huit doses par pli, lues dans le geste.
const LARGE = 1024
function plis(p, nom, geo, n) {
  const a = p.entiers(nom + '.plis_p'), b = p.entiers(nom + '.plis_n'), K = p.colonnes(nom + '.plis_p') / 3, haut = Math.ceil(n * K * 2 / LARGE), t = new Int8Array(LARGE * haut * 4), zones = p.entiers(nom + '.zones')
  for (let i = 0; i < n; i++) for (let k = 0; k < K; k++) for (let c = 0; c < 3; c++) {
    t[(i * 2 * K + k) * 4 + c] = a[(i * K + k) * 3 + c]
    t[(i * 2 * K + K + k) * 4 + c] = b[(i * K + k) * 3 + c]
  }
  const image = new T.DataTexture(t, LARGE, haut, T.RGBAFormat, T.ByteType)
  image.internalFormat = 'RGBA8_SNORM'; image.needsUpdate = true
  const moitie = (d) => { const o = new Uint8Array(n * 4); for (let i = 0; i < n; i++) o.set(zones.subarray(i * 8 + d, i * 8 + d + 4), i * 4); return new T.BufferAttribute(o, 4, true) }
  geo.setAttribute('zoneA', moitie(0)); geo.setAttribute('zoneB', moitie(4))
  const uniforms = { lesPlis: { value: image }, doses: { value: new Float32Array(K * 8) }, pentes: { value: p.tete.tables[nom + '.plis_n'].pas.slice() } }
  return {
    K, uniforms,
    // `d` : les doses du geste, zone par zone
    doser(d) { const o = uniforms.doses.value; for (let z = 0; z < 8; z++) for (let k = 0; k < K; k++) o[k * 8 + z] = d[z * K + k] * 127 },
    // À appeler dans onBeforeCompile, pour l'image (`normales`) et pour l'ombre
    brancher(s, normales) {
      Object.assign(s.uniforms, uniforms)
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute vec4 zoneA, zoneB;
        uniform sampler2D lesPlis; uniform vec4 doses[${K * 2}]; uniform float pentes[${K}];
        vec3 lePli(int rang) { return texelFetch(lesPlis, ivec2(rang % ${LARGE}, rang / ${LARGE}), 0).xyz; }`)
      if (normales) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        for (int k = 0; k < ${K}; k++) objectNormal += lePli(gl_VertexID * ${2 * K} + ${K} + k) * (pentes[k] * (dot(zoneA, doses[2 * k]) + dot(zoneB, doses[2 * k + 1])));`)
      s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        for (int k = 0; k < ${K}; k++) transformed += lePli(gl_VertexID * ${2 * K} + k) * (dot(zoneA, doses[2 * k]) + dot(zoneB, doses[2 * k + 1]));`)
    },
  }
}

// Les os et les gestes. `pose(geste, t)` : place tout à l'heure `t` du geste (0 : la boule quitte la main).
export class Gestes {
  constructor(corps, p) {
    this.noms = corps.tete.noms; this.parents = corps.tete.parents
    const repos = this.repos = corps.reels('repos')
    const inverses = this.noms.map((_, i) => new T.Matrix4().makeTranslation(-repos[i * 3], -repos[i * 3 + 1], -repos[i * 3 + 2]))
    this.bones = this.noms.map((n) => { const b = new T.Bone(); b.name = n; b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; return b })
    this.skeleton = new T.Skeleton(this.bones, inverses)
    this.lien = this.noms.map((_, i) => { const a = this.parents[i]; return a < 0 ? null : new T.Vector3(repos[i * 3] - repos[a * 3], repos[i * 3 + 1] - repos[a * 3 + 1], repos[i * 3 + 2] - repos[a * 3 + 2]) })
    this.q = this.noms.map(() => new T.Quaternion()); this.p = this.noms.map(() => new T.Vector3())
    this.g = {}
    for (const [nom, g] of Object.entries(p.tete.gestes)) {
      const t = this.g[nom] = { ...g, pistes: {}, sortie: {} }
      for (const k of p.noms) if (k.startsWith(nom + '.')) {
        const piste = k.slice(nom.length + 1), large = p.colonnes(k)
        t.pistes[piste] = { large, a: piste === 'tours' ? p.entiers(k) : p.reels(k) }
        t.sortie[piste] = new Float32Array(large)
      }
      t.fin = g.debut + (g.images - 1) / g.ips
    }
  }
  // Une courbe douce entre les images : les deux voisines donnent la pente
  lire(g, piste, i, k) {
    const { a, large } = g.pistes[piste], out = g.sortie[piste], n = g.images, c1 = Math.max(0, i - 1) * large, c2 = i * large, c3 = Math.min(n - 1, i + 1) * large, c4 = Math.min(n - 1, i + 2) * large, k2 = k * k, k3 = k2 * k
    const w1 = -0.5 * k3 + k2 - 0.5 * k, w2 = 1.5 * k3 - 2.5 * k2 + 1, w3 = -1.5 * k3 + 2 * k2 + 0.5 * k, w4 = 0.5 * k3 - 0.5 * k2
    for (let j = 0; j < large; j++) out[j] = a[c1 + j] * w1 + a[c2 + j] * w2 + a[c3 + j] * w3 + a[c4 + j] * w4
    return out
  }
  // Rend la place des boules (repère du corps), les mimiques, et les doses des habits
  pose(nom, t) {
    const g = this.g[nom], x = Math.min(g.images - 1, Math.max(0, (t - g.debut) * g.ips)), i = Math.min(g.images - 2, Math.floor(x)), k = x - i, { q, p } = this, un = this.un ??= new T.Vector3(1, 1, 1)
    for (const piste in g.pistes) this.lire(g, piste, i, k)
    const o = g.sortie
    for (let b = 0; b < q.length; b++) {
      const a = this.parents[b]
      q[b].fromArray(o.tours, b * 4).normalize()
      if (a < 0) p[b].fromArray(o.bassin)
      else { q[b].premultiply(q[a]); p[b].copy(this.lien[b]).applyQuaternion(q[a]).add(p[a]) }
      if (this.noms[b] === 'ventre') p[b].fromArray(o.ventre)
      this.bones[b].matrixWorld.compose(p[b], q[b], un)
    }
    this.skeleton.update()
    return { boule: new T.Vector3().fromArray(o.boule), boule_g: new T.Vector3().fromArray(o.boule_g), mines: Object.fromEntries(g.mines.map((m, j) => [m, o.mines[j]])), doses: o }
  }
}
