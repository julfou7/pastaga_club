// Les visages des 50 joueurs du tournoi, en une seule image : public/joueurs.webp, dix par ligne, dans l'ordre de
// lib/joueurs.mjs (app/Cup.jsx y découpe chacun). À refaire quand une tête, une couleur ou l'ordre change.
// node art/lanceur/portraits.mjs [dossier de travail]. Mêmes réglages de Chrome que scene/serveur.mjs (CHROME, CHROME_FLAGS).
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { players } from '../../lib/joueurs.mjs'

const ici = fileURLToPath(new URL('.', import.meta.url)), sortie = process.argv[2] ?? '/tmp/portraits', noms = Object.keys(players), cote = 224
mkdirSync(sortie, { recursive: true })
const lancer = (cmd, args) => new Promise((ok, no) => spawn(cmd, args, { stdio: 'inherit' }).on('exit', (code) => (code ? no(new Error(cmd + ' ' + code)) : ok())))
const ligne = (n) => {
  const gens = noms.slice(10 * n, 10 * n + 10).map((nom) => `${encodeURIComponent(nom)}:tire:-3:1`).join(',')
  return lancer(process.execPath, [join(ici, 'scene/serveur.mjs'), `famille.html?gens=${gens}&vues=portrait&seul=1&lieu=port&w=${10 * cote}&h=${cote}&nom=ligne${n}.jpg`, join(sortie, 'l' + n), String(10 * cote), String(cote)])
}
// Deux à la fois : chacun occupe déjà plusieurs cœurs.
for (let n = 0; n < 5; n += 2) await Promise.all([n, n + 1].filter((k) => k < 5).map(ligne))
const montage = `
from PIL import Image, ImageEnhance
import sys
d = sys.argv[1]
planche = Image.new('RGB', (${10 * cote}, ${5 * cote}))
for n in range(5):
    planche.paste(Image.open(f'{d}/l{n}/ligne{n}.jpg'), (0, n * ${cote}))
planche = planche.resize((1280, 640), Image.LANCZOS)
# Vus en petit, sur une carte claire.
ImageEnhance.Brightness(planche).enhance(1.3).save(sys.argv[2], quality=80, method=6)
`
await lancer('python3', ['-c', montage, sortie, join(ici, '../../public/joueurs.webp')])
