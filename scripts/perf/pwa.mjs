import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { extname, join, resolve, sep } from 'node:path'

const name = process.env.BROWSER || 'chromium'
const options = {
  chromium: { executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  // Headed whenever a display exists (Xvfb on Linux): headless Firefox gets no WebGL there.
  firefox: { headless: !process.env.DISPLAY, firefoxUserPrefs: { 'webgl.force-enabled': true } },
  webkit: {}
}[name]
assert(options, 'BROWSER must be chromium, firefox or webkit, not ' + name)
const browser = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')[name]
const dist = resolve(process.argv[2] || 'client/dist')
for (const file of ['index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'sw.js']) {
  await readFile(join(dist, file)).catch(() => assert.fail(`${file} missing from ${dist}: build the client first`))
}

const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.wasm': 'application/wasm'
}
// The next release, in memory only: index.html gains a meta, and the first line of the real sw.js is
// rebuilt the way client/vite.config.ts does it (new index.html hash, hence a new build id).
const sha256 = data => createHash('sha256').update(data).digest('hex')
const [script, index] = await Promise.all(['sw.js', 'index.html'].map(file => readFile(join(dist, file), 'utf8')))
const head = 'const MANIFEST = ', line = script.indexOf('\n'), template = script.slice(line + 1)
assert(script.startsWith(head), 'sw.js does not start with its MANIFEST line')
const shell = JSON.parse(script.slice(head.length, line))
const buildOf = files => sha256(JSON.stringify(files) + template).slice(0, 16)
assert.equal(shell.files['index.html'], sha256(index), 'sw.js does not describe this index.html: rebuild the client')
assert.equal(shell.build, buildOf(shell.files), 'build id formula differs from client/vite.config.ts')
const nextIndex = index.replace('</head>', '<meta name="test-version" content="next"></head>')
assert.notEqual(nextIndex, index, 'index.html has no </head>')
const nextFiles = { ...shell.files, 'index.html': sha256(nextIndex) }
const nextBuild = buildOf(nextFiles)
assert.notEqual(nextBuild, shell.build)
const nextScript = `${head}${JSON.stringify({ build: nextBuild, files: nextFiles })}\n${template}`

const hits = {}
let next = false, port = 0, origin
const server = createServer(async (request, response) => {
  // no-store: once the server is down only the service worker may answer, never the HTTP cache.
  const send = (status, type, body) => response.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' }).end(body)
  try {
    const { pathname } = new URL(request.url, 'http://localhost')
    hits[pathname] = (hits[pathname] || 0) + 1
    if (pathname === '/health') return send(200, 'application/json', JSON.stringify({ version: '0.0.0', hit: hits[pathname] }))
    const file = join(dist, decodeURIComponent(pathname === '/' ? '/index.html' : pathname))
    assert(file.startsWith(dist + sep))
    const body = next && file === join(dist, 'index.html') ? nextIndex : next && pathname === '/sw.js' ? nextScript : await readFile(file)
    send(200, types[extname(file)] || 'application/octet-stream', body)
  } catch {
    send(404, 'text/plain', 'Not found')
  }
})
const start = async () => {
  server.listen(port, 'localhost')
  await once(server, 'listening')
  port = server.address().port
  origin = 'http://localhost:' + port
}
const stop = async () => {
  const closed = once(server, 'close')
  server.close()
  server.closeAllConnections()
  await closed
  await assert.rejects(fetch(origin + '/health', { signal: AbortSignal.timeout(3000) }), 'server still answers after stop')
}

const within = (promise, label, ms = 15000) => {
  let timer
  return Promise.race([promise, new Promise((_, fail) => {
    timer = setTimeout(() => fail(Error(`${label} timed out after ${ms} ms`)), ms)
  })]).finally(() => clearTimeout(timer))
}
// page.evaluate has no timeout of its own.
const evaluate = (page, label, fn, arg) => within(page.evaluate(fn, arg), label)

const profile = await mkdtemp(join(tmpdir(), 'babelion-pwa-'))
const errors = []
let context
// Same profile directory every time: closing and launching again is a real browser restart.
const launch = async () => {
  context = await browser.launchPersistentContext(profile, { ...options, viewport: { width: 960, height: 540 } })
  context.setDefaultTimeout(12000)
  // French, no reticle (so no first-visit comfort panel), no motion.
  await context.addInitScript(() => {
    localStorage.setItem('babelion.language', 'fr')
    localStorage.setItem('babelion.comfort', JSON.stringify({ shape: 'None', motion: 'off' }))
  })
}
const restart = async () => {
  await context.close()
  await launch()
}
const open = async () => {
  const page = await context.newPage()
  page.on('pageerror', error => errors.push(error))
  return page
}
const aleph = async (page, url, controlled) => {
  await page.goto(url)
  await page.waitForSelector('#location:not(:empty)')
  assert.equal(await page.innerText('#location'), 'ℵ Aleph · ::')
  assert(await page.isVisible('canvas.world'), 'no world canvas')
  if (controlled) assert(await page.evaluate(() => !!navigator.serviceWorker.controller), 'page not served by the service worker')
  return page
}
const travel = async page => {
  await page.click('#phone')
  await page.click('[data-target="::1"]')
  await page.waitForFunction(() => document.querySelector('#location').textContent === '::1')
}
const health = page => evaluate(page, '/health', () =>
  fetch('/health', { signal: AbortSignal.timeout(5000) }).then(reply => reply.ok ? reply.json() : null).catch(() => null))
const healthCaches = page => evaluate(page, 'cache scan', async () => {
  const names = []
  for (const name of await caches.keys()) {
    for (const request of await (await caches.open(name)).keys()) if (new URL(request.url).pathname === '/health') names.push(name)
  }
  return names
})
const activated = async () => {
  const registration = await navigator.serviceWorker.ready
  const { active } = registration
  while (active.state !== 'activated') await new Promise(done => active.addEventListener('statechange', done, { once: true }))
  await registration.update()
  // After update(), an idle registration proves the active worker is byte-identical to the served sw.js.
  return { script: new URL(active.scriptURL).pathname, scope: registration.scope, pending: !!(registration.installing || registration.waiting) }
}
const foreign = 'pwa.mjs-foreign'
const version = page => evaluate(page, 'test-version', () => document.querySelector('meta[name="test-version"]')?.content ?? null)
const shellCaches = page => evaluate(page, 'shell caches', async () => (await caches.keys()).filter(key => key.startsWith('babelion ')))
const cacheOf = build => `babelion ${origin}/ ${build}`

try {
  await start()

  // First visit, online: manifest, icons, installation.
  await launch()
  let page = await aleph(await open(), origin + '/')
  console.log(name, context.browser()?.version() ?? '(version: see user agent)', await evaluate(page, 'user agent', () => navigator.userAgent))
  const manifestURL = new URL(await page.getAttribute('link[rel="manifest"]', 'href'), origin + '/')
  assert.equal(manifestURL.pathname, '/manifest.webmanifest')
  const manifest = await evaluate(page, 'manifest', async url => {
    const reply = await fetch(url)
    if (!reply.ok) throw Error('manifest HTTP ' + reply.status)
    return reply.json()
  }, manifestURL.href)
  assert(manifest.name || manifest.short_name, 'manifest has no name')
  assert(['standalone', 'fullscreen', 'minimal-ui'].includes(manifest.display), 'manifest display ' + manifest.display)
  assert.equal(typeof manifest.start_url, 'string', 'manifest has no start_url')
  const startURL = new URL(manifest.start_url, manifestURL)
  const scope = new URL(manifest.scope || '.', manifestURL)
  assert.equal(startURL.origin, origin)
  assert(startURL.href.startsWith(scope.href), 'start_url outside the manifest scope')
  for (const size of [192, 512]) {
    const icon = manifest.icons?.find(icon => icon.sizes?.split(' ').includes(`${size}x${size}`))
    assert(icon, `manifest has no ${size}x${size} icon`)
    const { pathname } = new URL(icon.src, manifestURL)
    assert.equal(pathname, `/icon-${size}.png`)
    assert.equal(icon.type, 'image/png')
    const png = await readFile(join(dist, pathname))
    assert(png.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])), pathname + ' is not a PNG')
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [size, size], pathname + ' dimensions')
  }
  assert.deepEqual(await evaluate(page, 'serviceWorker.ready', activated), { script: '/sw.js', scope: origin + '/', pending: false })
  // What the browser itself makes of the manifest, beyond our own reading of the JSON: CDP, so Chromium only.
  if (name === 'chromium') {
    const cdp = await context.newCDPSession(page)
    const parsed = await within(cdp.send('Page.getAppManifest'), 'Page.getAppManifest')
    assert.equal(parsed.url, manifestURL.href)
    assert.deepEqual(parsed.errors, [], 'manifest parse errors')
    const { installabilityErrors } = await within(cdp.send('Page.getInstallabilityErrors'), 'Page.getInstallabilityErrors')
    assert.deepEqual(installabilityErrors, [], 'not installable')
    await cdp.detach()
  }
  // The real request, whatever the browser answers: a permission prompt nobody clicks ends as 'timeout'.
  console.log(name, 'navigator.storage.persist():', await evaluate(page, 'storage.persist', () => navigator.storage?.persist
    ? Promise.race([navigator.storage.persist(), new Promise(done => setTimeout(done, 5000, 'timeout'))]).catch(String)
    : 'unsupported'))
  // The offline status sits in the closed phone: attached and no longer [hidden], not necessarily visible.
  await page.waitForSelector('#offline:not([hidden])', { state: 'attached' })
  assert.deepEqual(await shellCaches(page), [cacheOf(shell.build)])
  assert.equal((await health(page))?.hit, hits['/health'], '/health online')
  await evaluate(page, 'foreign cache', async name => (await caches.open(name)).put('/foreign', new Response('kept')), foreign)

  // Server really stopped, browser restarted: the installed start_url, then a second tab of the same profile.
  await stop()
  await restart()
  page = await aleph(await open(), startURL.href, true)
  await page.reload()
  await page.waitForSelector('#location:not(:empty)')
  assert(await page.evaluate(() => !!navigator.serviceWorker.controller), 'offline reload not served by the service worker')
  await travel(page)
  await travel(await aleph(await open(), origin + '/', true))
  assert.equal((await health(page))?.version, undefined, '/health answered while the server is down')
  assert.deepEqual(await healthCaches(page), [], '/health stored in a cache')

  // Server back with the next release: /health hits the network every time, even from a controlled page.
  const unchanged = Object.keys(shell.files).filter(file => file.endsWith('.js'))
  assert(unchanged.length > 0)
  const before = { ...hits }
  next = true
  await start()
  const seen = hits['/health']
  const first = (await health(page))?.hit
  assert.deepEqual([first, (await health(page))?.hit], [seen + 1, seen + 2],'/health not answered by the network each time')
  assert.deepEqual(await healthCaches(page), [], '/health stored in a cache')
  const scripts = hits['/sw.js']
  const update = await evaluate(page, 'update install', async () => {
    const registration = await navigator.serviceWorker.ready
    const old = registration.active
    await registration.update()
    // A failed install (hash mismatch) leaves neither a waiting nor a new active worker: the loop times out.
    while (!registration.waiting && (registration.active === old || registration.installing)) await new Promise(done => setTimeout(done, 50))
    return registration.waiting ? 'waiting' : 'active'
  })
  assert(hits['/sw.js'] > scripts, 'update never fetched sw.js')
  for (const file of unchanged) assert.equal(hits['/' + file], before['/' + file], 're-downloaded ' + file)
  assert(hits['/index.html'] > before['/index.html'], 'the new index was never fetched')
  assert.equal(update, 'waiting', 'the next worker took over open tabs')
  // The open tab keeps its game and its release: same place, old index.html from the old cache.
  assert.equal(await page.innerText('#location'), '::1')
  assert.equal(await version(page), null)
  assert(!(await evaluate(page, 'old index', () => fetch('./').then(reply => reply.text()))).includes('test-version'), 'old worker served the next index.html')
  assert.deepEqual((await shellCaches(page)).sort(), [shell.build, nextBuild].map(cacheOf).sort())
  // A navigation through the old worker leaves the waiting worker's cache alone.
  const second = await aleph(await open(), origin + '/', true)
  assert.equal(await version(second), null)
  assert.deepEqual((await shellCaches(second)).sort(), [shell.build, nextBuild].map(cacheOf).sort(), 'navigation deleted the waiting cache')
  await second.close()

  // Browser restarted: the new worker is in charge and left the cache it does not own alone.
  await restart()
  page = await aleph(await open(), origin + '/', true)
  assert.equal(await version(page), 'next', 'restart did not bring the next index.html')
  assert.deepEqual(await shellCaches(page), [cacheOf(nextBuild)])
  assert.deepEqual(await evaluate(page, 'updated worker', activated), { script: '/sw.js', scope: origin + '/', pending: false })
  assert.equal(await evaluate(page, 'foreign cache', async name =>
    await caches.has(name) && (await (await caches.open(name)).match('/foreign'))?.text(), foreign), 'kept', 'activation deleted a cache it does not own')
  // Activation cut short by a restart (seen in WebKit) leaves the old cache: the next navigation prunes it.
  await evaluate(page, 'stale cache', async name => (await caches.open(name)).put('/stale', new Response('old')), cacheOf(shell.build))
  await aleph(await open(), origin + '/', true)
  assert.deepEqual(await shellCaches(page), [cacheOf(nextBuild)], 'navigation kept a stale shell cache')
  assert(await evaluate(page, 'foreign cache', name => caches.has(name), foreign), 'navigation deleted a cache it does not own')

  // The updated worker still carries the whole game offline.
  await stop()
  const offline = await aleph(await open(), startURL.href, true)
  assert.equal(await version(offline), 'next')
  await travel(offline)
  assert.deepEqual(await healthCaches(page), [], '/health stored in a cache')
  assert.deepEqual(errors.map(String), [])
  console.log(name + ': PWA manifest, ' + (name === 'chromium' ? 'installability, ' : '') + 'offline restart, offline status, offline reload, second tab, /health uncached, waiting update, next content after restart and foreign cache OK')
} finally {
  await context?.close().catch(() => {})
  if (server.listening) {
    server.close()
    server.closeAllConnections()
  }
  await rm(profile, { recursive: true, force: true })
}
