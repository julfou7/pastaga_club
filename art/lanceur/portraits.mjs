// Le studio ne charge les six bases ensemble que pour le catalogue hors jeu.
// CHROME, CHROME_FLAGS : voir scene/serveur.mjs. PYTHON : Python avec Pillow.
import { spawnSync } from 'node:child_process'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { browser, serve } from './scene/serveur.mjs'
import { players } from '../../lib/joueurs.mjs'

const here = fileURLToPath(new URL('.', import.meta.url))
const out = resolve(process.argv[2] ?? 'portraits-temp')
const {server, port} = await serve(out, join(here,'../../public/lanceur'))
let chrome
try {
  chrome = await browser(join(out, 'chrome-' + process.pid), [800, 620])
  await chrome.go('http://127.0.0.1:' + port + '/scene/studio.html')
  const limit = Date.now() + 60000
  while (!(await chrome.run('window.pret === true'))) {
    if (chrome.casse() || Date.now() > limit) throw new Error('Impossible de démarrer le studio')
    await new Promise(ok => setTimeout(ok, 100))
  }
  const count = await chrome.run('window.prises()')
  if (count !== Object.keys(players).length) throw new Error('Casting incomplet')
} finally {
  if (chrome) await chrome.close()
  server.close()
}
const result = spawnSync(process.env.PYTHON ?? 'python3', [join(here,'planche.py'),out], {stdio:'inherit'})
if (result.error) throw result.error
if (result.status !== 0) throw new Error('Échec de l’assemblage')
