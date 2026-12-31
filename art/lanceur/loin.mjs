// Le lanceur vu de loin : pour chaque pièce, une seconde liste de triangles, bien plus courte, sur les mêmes points.
// node loin.mjs [../../public/lanceur] [marius,fanny]   en tout dernier, après « alleger.py jeu » : complète les paquets sur place.
// Puis, pour la bibliothèque de coiffes.py : node loin.mjs ../../public/lanceur/coiffes
// Avec des noms : seulement ces paquets.
// Vus d'en bas du terrain, ses 59 000 triangles sont plus petits qu'un point de l'écran : la carte graphique peine pour rien.
// Chaque point retiré rejoint un voisin, là où la forme, le reflet et les os qui le portent changent le moins (Garland et
// Heckbert, 1997, et la façon de faire de meshoptimizer : https://github.com/zeux/meshoptimizer, MIT).
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gunzipSync, gzipSync } from 'node:zlib'
import { unpack } from '../../lib/pack.mjs'
import { tablesOf } from '../../lib/tables.mjs'

const ici = dirname(fileURLToPath(import.meta.url)), dossier = process.argv[2] || join(ici, '../../public/lanceur'), noms = process.argv[3]?.split(',')
// L'écart permis, et le plus long côté d'un triangle, en mètres. Le tissu garde de quoi faire ses plis.
const pieces = {
  corps: { peau: [0.0024, 0.09] },
  pieds: { chaussures: [0.0032, 0.08], chaussettes: [0.002, 0.06] },
  polo: { polo: [0.0032, 0.045] },
  bermuda: { bermuda: [0.0032, 0.05] },
}
// Ce que chacun est seul à porter, selon sa matière. Un ruban de cheveux perd des rangs, jamais de largeur : c'est un bord partout.
const siens = { metal: [0.0016, 0.05], coiffure: [0.0024, 0.12], meches: [0.002, 0.12], tissu: [0.0022, 0.06], dur: [0.0016, 0.05] }
const lire = (nom) => { const brut = gunzipSync(readFileSync(join(dossier, nom + '.bin'))); return { brut, taille: brut.readUInt32LE(0) } }
for (const f of readdirSync(dossier).filter((f) => f.endsWith('.bin') && !pieces[f.slice(0, -4)])) {
  const nom = f.slice(0, -4), { brut, taille } = lire(nom), a_lui = JSON.parse(brut.subarray(4, 4 + taille).toString()).pieces
  if (a_lui) pieces[nom] = Object.fromEntries(Object.entries(a_lui).filter(([, m]) => siens[m.matiere]).map(([x, m]) => [x, siens[m.matiere]]))
}

// `p`, `n` : la place et la normale de chaque point. `w` : ce que chaque os en porte, { os: part }. `f` : les triangles.
function simplifie({ p, n, w, f }, ecart, long) {
  const N = p.length / 3
  // Une couture compte plusieurs points au même endroit : un par côté.
  const lieu = new Int32Array(N), cases = new Map()
  for (let i = 0; i < N; i++) {
    const k = [0, 1, 2].map((c) => Math.round(p[i * 3 + c] * 2e5)).join()
    if (!cases.has(k)) cases.set(k, i)
    lieu[i] = cases.get(k)
  }
  const P = (i) => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]]
  const moins = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], croix = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  const point = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norme = (a) => Math.hypot(...a)
  let tri = f.slice()
  const Q = new Float64Array(N * 11) // la somme des plans autour de chaque lieu, et son aire
  const plan = (i, [a, b, c], d, s) => {
    const q = [a * a, a * b, a * c, a * d, b * b, b * c, b * d, c * c, c * d, d * d, 1]
    for (let k = 0; k < 11; k++) Q[i * 11 + k] += q[k] * s
  }
  const loin = (i, [x, y, z]) => {
    const o = i * 11
    return Math.abs(Q[o] * x * x + 2 * Q[o + 1] * x * y + 2 * Q[o + 2] * x * z + 2 * Q[o + 3] * x + Q[o + 4] * y * y + 2 * Q[o + 5] * y * z + 2 * Q[o + 6] * y + Q[o + 7] * z * z + 2 * Q[o + 8] * z + Q[o + 9]) / Math.max(1e-12, Q[o + 10])
  }
  // Les côtés d'un seul triangle : un bord, ou une couture si l'autre côté existe au même endroit.
  const cotes = (t) => {
    const libre = new Map()
    for (let i = 0; i < t.length; i += 3) for (let k = 0; k < 3; k++) libre.set(t[i + k] * 65536 + t[i + ((k + 1) % 3)], i)
    return libre
  }
  {
    const libre = cotes(tri)
    for (let i = 0; i < tri.length; i += 3) {
      const [a, b, c] = [P(tri[i]), P(tri[i + 1]), P(tri[i + 2])], m = croix(moins(b, a), moins(c, a)), s = norme(m)
      if (!s) continue
      const u = m.map((x) => x / s)
      for (let k = 0; k < 3; k++) plan(lieu[tri[i + k]], u, -point(u, a), s / 2)
      for (let k = 0; k < 3; k++) {
        const x = tri[i + k], y = tri[i + ((k + 1) % 3)]
        if (libre.has(y * 65536 + x)) continue
        // Le bord reste où il est : un plan debout le long de lui.
        const e = moins(P(y), P(x)), l = norme(e), v = croix(e, u), h = norme(v)
        if (!h) continue
        const g = v.map((z) => z / h)
        for (const q of [x, y]) plan(lieu[q], g, -point(g, P(x)), 2 * l * l)
      }
    }
  }
  const change = (a, b) => {
    // Le reflet qui tourne, puis les os qui le portent, en mètres.
    const d = Math.hypot(n[a * 3] - n[b * 3], n[a * 3 + 1] - n[b * 3 + 1], n[a * 3 + 2] - n[b * 3 + 2])
    let s = 0
    for (const o of new Set([...Object.keys(w[a]), ...Object.keys(w[b])])) s += Math.abs((w[a][o] ?? 0) - (w[b][o] ?? 0))
    return (0.0035 * d) ** 2 + (0.004 * s) ** 2
  }
  for (let tour = 0; tour < 60; tour++) {
    const libre = cotes(tri), autour = Array.from({ length: N }, () => []), freres = new Map()
    for (let i = 0; i < tri.length; i += 3) for (let k = 0; k < 3; k++) { autour[tri[i + k]].push(i); const l = lieu[tri[i + k]]; if (!freres.has(l)) freres.set(l, new Set()); freres.get(l).add(tri[i + k]) }
    // De chaque point, ses côtés ouverts : vers le suivant et depuis le précédent.
    const sort = new Map(), entre = new Map(), bloque = new Set()
    for (const k of libre.keys()) {
      const a = Math.floor(k / 65536), b = k % 65536
      if (libre.has(b * 65536 + a)) continue
      if (sort.has(a)) bloque.add(lieu[a]); else sort.set(a, b)
      if (entre.has(b)) bloque.add(lieu[b]); else entre.set(b, a)
    }
    const genre = (l) => {
      if (bloque.has(l)) return 'fixe'
      const q = [...freres.get(l)], ouverts = q.filter((x) => sort.has(x) || entre.has(x))
      if (q.length === 1) return ouverts.length ? 'bord' : 'plein'
      return q.length === 2 && ouverts.length === 2 ? 'couture' : 'fixe'
    }
    const genres = new Map([...freres.keys()].map((l) => [l, genre(l)]))
    // Ce que chaque point peut rejoindre.
    const choix = []
    const essaie = (a, b) => {
      const la = lieu[a], lb = lieu[b], ga = genres.get(la)
      if (la === lb || ga === 'fixe') return
      const paires = [[a, b]]
      if (ga === 'plein') { if (freres.get(la).size > 1) return }
      else {
        const suit = sort.get(a) === b, vient = entre.get(a) === b
        if (!suit && !vient) return
        if (ga === 'couture') {
          const a2 = [...freres.get(la)].find((x) => x !== a), b2 = suit ? entre.get(a2) : sort.get(a2)
          if (b2 === undefined || lieu[b2] !== lb) return
          paires.push([a2, b2])
        }
      }
      const c = loin(la, P(b)) + Math.max(...paires.map(([x, y]) => change(x, y))) + (0.02 * norme(moins(P(a), P(b)))) ** 2
      if (c < ecart * ecart) choix.push([c, paires])
    }
    for (let i = 0; i < tri.length; i += 3) for (let k = 0; k < 3; k++) { const a = tri[i + k], b = tri[i + ((k + 1) % 3)]; essaie(a, b); essaie(b, a) }
    choix.sort((x, y) => x[0] - y[0])
    const pris = new Set(), va = new Map()
    for (const [, paires] of choix) {
      const [a, b] = paires[0], la = lieu[a], lb = lieu[b]
      if (pris.has(la) || pris.has(lb)) continue
      const faces = [...freres.get(la)].flatMap((x) => autour[x]), voisins = new Set(faces.flatMap((i) => [0, 1, 2].map((k) => lieu[tri[i + k]])))
      // Un trou se bouche si les deux points ont d'autres voisins en commun que ceux des triangles qui partent.
      const partent = faces.filter((i) => [0, 1, 2].some((k) => lieu[tri[i + k]] === lb))
      const communs = [...new Set([...freres.get(lb)].flatMap((x) => autour[x]).flatMap((i) => [0, 1, 2].map((k) => lieu[tri[i + k]])))].filter((l) => l !== la && l !== lb && voisins.has(l))
      if (communs.length > partent.length) continue
      const to = P(b)
      const bon = faces.every((i) => {
        if (partent.includes(i)) return true
        const avant = [0, 1, 2].map((k) => P(tri[i + k])), apres = [0, 1, 2].map((k) => (lieu[tri[i + k]] === la ? to : P(tri[i + k])))
        const m0 = croix(moins(avant[1], avant[0]), moins(avant[2], avant[0])), m1 = croix(moins(apres[1], apres[0]), moins(apres[2], apres[0])), s1 = norme(m1)
        const l = Math.max(...[0, 1, 2].map((k) => norme(moins(apres[k], apres[(k + 1) % 3]))))
        return point(m0, m1) > 0.5 * norme(m0) * s1 && s1 > 0.06 * l * l && l < long
      })
      if (!bon) continue
      for (const l of voisins) pris.add(l)
      pris.add(la); pris.add(lb)
      for (const [x, y] of paires) va.set(x, y)
      for (let k = 0; k < 11; k++) Q[lb * 11 + k] += Q[la * 11 + k]
    }
    if (!va.size) break
    const reste = []
    for (let i = 0; i < tri.length; i += 3) {
      const t = [0, 1, 2].map((k) => va.get(tri[i + k]) ?? tri[i + k])
      if (new Set(t.map((x) => lieu[x])).size === 3) reste.push(...t)
    }
    tri = reste
  }
  return tri
}
// Dans l'ordre des points, comme `ranger` dans alleger.py : la carte les retrouve plus vite, et le fichier est plus serré.
function range(tri) {
  const l = []
  for (let i = 0; i < tri.length; i += 3) {
    const t = tri.slice(i, i + 3), k = t.indexOf(Math.min(...t))
    l.push([t[k], t[(k + 1) % 3], t[(k + 2) % 3]])
  }
  return l.sort((a, b) => a[0] - b[0] || a[1] - b[1])
}
// Une mèche sur `combien`, chacune entière.
function clairsemer(l, N, combien) {
  const chef = Int32Array.from({ length: N }, (_, i) => i), de = (i) => { while (chef[i] !== i) i = chef[i] = chef[chef[i]]; return i }
  for (const [a, b, c] of l) { chef[de(b)] = de(a); chef[de(c)] = de(a) }
  const rang = new Map()
  for (const [a] of l) if (!rang.has(de(a))) rang.set(de(a), rang.size)
  return l.filter(([a]) => rang.get(de(a)) % combien === 0)
}
// Le même rangement que `Paquet.entiers` : colonne après colonne, en écarts, les octets légers puis les lourds.
function ecrit(l) {
  const d = [0, 1, 2].flatMap((c) => l.map((t, i) => t[c] - (i ? l[i - 1][c] : 0))), out = Buffer.alloc(d.length * 2)
  d.forEach((x, i) => { const s = (x << 16) >> 16, z = ((s << 1) ^ (s >> 15)) & 65535; out[i] = z & 255; out[i + d.length] = z >> 8 })
  return out
}

let avant = 0, apres = 0
for (const [nom, liste] of Object.entries(pieces)) {
  if (!existsSync(join(dossier, nom + '.bin'))) continue // la bibliothèque n'a pas les paquets du corps
  if (noms && !noms.includes(nom)) continue
  const chemin = join(dossier, nom + '.bin'), { brut, taille } = lire(nom)
  const pack = tablesOf(unpack(brut.buffer.slice(brut.byteOffset, brut.byteOffset + brut.length)), async () => {})
  const tete = JSON.parse(brut.subarray(4, 4 + taille).toString()), corps = [brut.subarray(4 + taille)]
  // Refait à neuf s'il y était déjà : il est toujours à la fin.
  const debuts = Object.entries(tete.tables).filter(([k]) => k.endsWith('.loin')).map(([, t]) => t.ou)
  if (debuts.length) corps[0] = corps[0].subarray(0, Math.min(...debuts))
  for (const k of Object.keys(tete.tables)) if (k.endsWith('.loin')) delete tete.tables[k]
  let ou = corps[0].length
  for (const [piece, [ecart, long]] of Object.entries(liste)) {
    const p = await pack.real(piece + '.points'), n = Array.from(await pack.whole(piece + '.normales'), (x) => x / 127), os = await pack.whole(piece + '.os'), poids = await pack.whole(piece + '.poids'), f = Array.from(await pack.whole(piece + '.faces'))
    const w = Array.from({ length: p.length / 3 }, (_, i) => { const m = {}; for (let k = 0; k < 4; k++) if (poids[i * 4 + k]) m[os[i * 4 + k]] = (m[os[i * 4 + k]] ?? 0) + poids[i * 4 + k] / 255; return m })
    let l = range(simplifie({ p, n, w, f }, ecart, long))
    // Une coiffure bouclée demande plus de tolérance pour devenir légère.
    if (siens.meches.includes(ecart)) for (let e = ecart; l.length > 2200 && e < 0.006; ) l = range(simplifie({ p, n, w, f }, (e *= 1.25), long))
    // De longues mèches ou des boucles ne perdent plus de points sans se casser : de loin, une sur deux ou trois suffit.
    if (siens.coiffure.includes(ecart) && l.length > 3500) l = clairsemer(l, p.length / 3, Math.ceil(l.length / 3500))
    const b = ecrit(l)
    tete.tables[piece + '.loin'] = { ou, forme: [l.length, 3], genre: 'u2' }
    corps.push(b)
    ou += b.length
    avant += f.length / 3; apres += l.length
    console.log(piece.padEnd(12), String(f.length / 3).padStart(6), 'triangles, de loin', String(l.length).padStart(5))
  }
  let j = Buffer.from(JSON.stringify(tete))
  j = Buffer.concat([j, Buffer.alloc((4 - (j.length % 4)) % 4, ' ')])
  const long = Buffer.alloc(4)
  long.writeUInt32LE(j.length)
  const fini = gzipSync(Buffer.concat([long, j, ...corps]), { level: 9 })
  console.log(`  ${nom}.bin : ${(readFileSync(chemin).length / 1024).toFixed(0)} Ko, puis ${(fini.length / 1024).toFixed(0)} Ko`)
  writeFileSync(chemin, fini)
}
console.log(`en tout ${avant} triangles, de loin ${apres}`)
