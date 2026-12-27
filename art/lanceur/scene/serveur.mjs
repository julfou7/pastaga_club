// Un petit serveur local pour les pages d'essai, et Chrome sans fenêtre pour les photographier.
// node serveur.mjs <page?query> <dossier des images> [largeur] [hauteur]
// THREE_DIR : le dossier de three. LANCEUR_DATA : les fichiers du lanceur (sinon « data » à côté des images).
// CHROME_FLAGS : d'autres options de Chrome, comme --use-adapter-luid=0,1234 pour choisir la carte graphique.
import http from 'node:http'
import { spawn } from 'node:child_process'
import { createReadStream, existsSync, mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, extname, join, normalize, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = dirname(dirname(dirname(HERE)))
const THREE = process.env.THREE_DIR || join(ROOT, 'node_modules/three')
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.bin': 'application/octet-stream', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' }

export function serve(out, data, port = 0) {
  mkdirSync(out, { recursive: true })
  const roots = { '/three/': THREE, '/lib/': join(ROOT, 'lib'), '/scene/': HERE, '/data/': data, '/leger/': process.env.LANCEUR_LEGER || join(dirname(data), 'leger') }
  const server = http.createServer((q, r) => {
    const path = decodeURIComponent(new URL(q.url, 'http://x').pathname)
    if (q.method === 'POST') {
      const parts = []
      q.on('data', (c) => parts.push(c)).on('end', () => { writeFileSync(join(out, path.replace(/[^\w.-]/g, '')), Buffer.concat(parts)); r.end('ok') })
      return
    }
    const key = Object.keys(roots).find((k) => path.startsWith(k))
    const base = key ? roots[key] : join(ROOT, 'public'), file = normalize(join(base, key ? path.slice(key.length) : path))
    if (!file.startsWith(normalize(base)) || !existsSync(file) || !statSync(file).isFile()) { r.writeHead(404); r.end(); return }
    r.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' })
    createReadStream(file).pipe(r)
  })
  return new Promise((ok) => server.listen(port, '127.0.0.1', () => ok({ server, port: server.address().port })))
}

// Un Chrome à part, avec son propre dossier, sans toucher à celui de la personne. `garde` : laisse ce dossier pour la fois suivante.
export async function browser(profile, size = [1280, 720], flags = [], garde = false) {
  mkdirSync(profile, { recursive: true })
  const child = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, `--window-size=${size[0]},${size[1]}`, '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--mute-audio', '--disable-extensions', '--force-device-scale-factor=1', '--use-angle=d3d11', '--enable-gpu', ...(process.env.CHROME_FLAGS?.split(' ') ?? []), ...flags, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] })
  const ws = await new Promise((ok, no) => {
    let text = ''
    child.stderr.on('data', (d) => { text += d; const m = text.match(/ws:\/\/\S+/); if (m) ok(m[0]) })
    child.on('exit', () => no(new Error('Chrome ne démarre pas : ' + text.slice(-400))))
  })
  const s = new WebSocket(ws), wait = new Map(), on = new Map()
  let id = 0
  await new Promise((ok) => (s.onopen = ok))
  s.onmessage = (e) => {
    const m = JSON.parse(e.data)
    if (!m.id) return on.get(m.method)?.(m.params)
    const w = wait.get(m.id)
    wait.delete(m.id)
    if (m.error) w[1](new Error(m.error.message))
    else w[0](m.result)
  }
  const send = (method, params = {}, sessionId) => new Promise((ok, no) => { wait.set(++id, [ok, no]); s.send(JSON.stringify({ id, method, params, sessionId })) })
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
  const page = (m, p) => send(m, p, sessionId)
  await page('Page.enable'); await page('Runtime.enable'); await page('Log.enable')
  await page('Emulation.setDeviceMetricsOverride', { width: size[0], height: size[1], deviceScaleFactor: 1, mobile: false })
  const say = (t) => console.log('[page]', t)
  on.set('Runtime.consoleAPICalled', (p) => say(p.args.map((a) => a.value ?? a.description ?? '').join(' ')))
  let casse = false
  on.set('Runtime.exceptionThrown', (p) => { casse = true; say('ERREUR ' + (p.exceptionDetails.exception?.description || p.exceptionDetails.text)) })
  on.set('Log.entryAdded', (p) => { if (p.entry.level === 'error') say('ERREUR ' + p.entry.text + ' ' + (p.entry.url || '')) })
  const run = async (expression) => {
    const r = await page('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text)
    return r.result.value
  }
  const close = async () => {
    try { await send('Browser.close') } catch {}
    await new Promise((ok) => setTimeout(ok, 400))
    child.kill()
    if (!garde) try { rmSync(profile, { recursive: true, force: true }) } catch {}
  }
  return { page, run, on, close, casse: () => casse, go: (url) => page('Page.navigate', { url }) }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [page, out, w = 1280, h = 720] = process.argv.slice(2)
  const { server, port } = await serve(out, process.env.LANCEUR_DATA || join(dirname(resolve(out)), 'data'))
  const b = await browser(join(dirname(resolve(out)), 'chrome-' + process.pid), [+w, +h])
  const start = Date.now()
  try {
    await b.go(`http://127.0.0.1:${port}/scene/${page}`)
    while (!(await b.run('window.pret === true'))) {
      if (b.casse() || Date.now() - start > 60000) throw new Error('la page ne répond pas')
      await new Promise((ok) => setTimeout(ok, 60))
    }
    const r = await b.run('window.prises ? window.prises() : "rien"')
    console.log('fini en', ((Date.now() - start) / 1000).toFixed(1), 's', typeof r === 'string' ? r : JSON.stringify(r))
  } catch (e) { console.log('RATÉ', e.message) } finally { await b.close(); server.close() }
}
