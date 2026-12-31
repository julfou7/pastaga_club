// Moins de triangles pour une coupe de mint.py, sur les mêmes points, avec meshoptimizer (MIT). Lancé par mint.py.
// node mint.mjs points.f32 faces.u32 sortie.u32 triangles [loin]   (MESHOPT : le dossier de meshoptimizer 1.3, hors du dépôt)
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const { MeshoptSimplifier } = await import(pathToFileURL(process.env.MESHOPT + '/index.js').href)
await MeshoptSimplifier.ready
const lire = (nom, Genre) => { const b = readFileSync(nom); return new Genre(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }
const [, , points, faces, sortie, combien, loin] = process.argv, f = lire(faces, Uint32Array)
const p = lire(points, Float32Array), vise = Math.min(f.length, 3 * combien)
// De loin, des mèches entières peuvent se fondre l'une dans l'autre : seule la silhouette compte
const [g] = loin ? MeshoptSimplifier.simplifySloppy(f, p, 3, null, vise, 1) : MeshoptSimplifier.simplify(f, p, 3, vise, 1)
writeFileSync(sortie, Buffer.from(g.buffer, g.byteOffset, g.byteLength))
