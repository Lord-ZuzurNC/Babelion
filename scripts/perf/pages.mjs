import { createRequire } from 'node:module'
import assert from 'node:assert/strict'

// Usage: node scripts/perf/pages.mjs http://127.0.0.1:8941/Babelion/
// Checks the already-served Pages site (root, then beta/) shows its version label, keeps nothing
// on the visitor's device and never asks for persistent storage.
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
assert(process.argv[2], 'base URL required, e.g. http://127.0.0.1:8941/Babelion/')
const base = new URL(process.argv[2].replace(/\/?$/, '/'))
const seed = [['babelion.language', 'de'], ['pages.witness', 'intact']]
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  // A fresh context is a throwaway profile; root and beta/ share it, as they share the origin.
  const context = await browser.newContext({ viewport: { width: 960, height: 540 }, locale: 'fr-FR' })
  context.setDefaultTimeout(20000)
  const asked = []
  await context.exposeFunction('asked', what => { asked.push(what) })
  await context.addInitScript(() => {
    for (const [proto, method] of [[IDBFactory.prototype, 'open'], [self.StorageManager?.prototype, 'persist']]) {
      const original = proto?.[method]
      if (original) proto[method] = function (...args) {
        window.asked([method, ...args].join(' '))
        return original.apply(this, args)
      }
    }
  })
  const visit = async url => {
    const page = await context.newPage()
    page.on('pageerror', error => { throw error })
    await page.goto(url.href)
    return page
  }
  // The stored German must be ignored: the intro and its picker come back on every opening.
  const intro = async (page, label) => {
    await page.waitForSelector('#intro #languages button[data-lang="fr"]')
    assert.equal(await page.textContent('#demo-note b'), label)
    assert.notEqual(await page.getAttribute('html', 'lang'), 'de', 'stored language was read')
  }
  const untouched = async (page, where) => {
    const state = await page.evaluate(async () => ({
      local: Object.entries(localStorage).sort(),
      session: sessionStorage.length,
      databases: await indexedDB.databases(),
      persisted: await navigator.storage?.persisted() ?? false,
      workers: (await navigator.serviceWorker?.getRegistrations())?.length ?? 0,
      caches: await self.caches?.keys() ?? [],
      manifest: document.querySelectorAll('link[rel~="manifest"]').length,
    }))
    assert.deepEqual(state, { local: seed, session: 0, databases: [], persisted: false, workers: 0, caches: [], manifest: 0 }, where)
    assert.deepEqual(asked, [], 'IndexedDB opened or persistent storage requested ' + where)
    assert.equal(context.serviceWorkers().length, 0, 'service worker ' + where)
  }

  // Seed the origin's localStorage from a blank page, so the app never runs before the test.
  const blank = await context.newPage()
  await blank.route('**/__seed', route => route.fulfill({ contentType: 'text/html', body: '' }))
  await blank.goto(new URL('__seed', base).href)
  await blank.evaluate(seed => { for (const [key, value] of seed) localStorage.setItem(key, value) }, seed)
  await blank.close()

  // Exact labels from scripts/build-pages.sh: stable v0.1.0 at root, rc.5 tag on beta/.
  // ROOT_PREVIEW=1 / BETA_PREVIEW=1 check a build made before that tag's release was published.
  const tag = (name, flag) => 'Démo bêta · ' + name + (process.env[flag] === '1' ? ' preview' : '')
  const root = process.env.ROOT_PREVIEW === '1' ? tag('v0.1.0', 'ROOT_PREVIEW') : 'Démo stable · v0.1.0'
  for (const [path, label] of [['', root], ['beta/', tag('v0.1.0-rc.5', 'BETA_PREVIEW')]]) {
    const url = new URL(path, base), where = path || 'root'
    let page = await visit(url)
    await intro(page, label)
    await page.click('#languages button[data-lang="fr"]')
    // First visit: the comfort panel asks for a reticle.
    await page.waitForSelector('#comfort[open]')
    await page.click('#shapes button:nth-of-type(2)')
    await page.click('#continue')
    await page.waitForSelector('#comfort', { state: 'hidden' })
    assert.equal(await page.getAttribute('html', 'lang'), 'fr')
    assert.equal(await page.getAttribute('#sight', 'class'), 'Dot')
    await page.waitForFunction(() => document.querySelector('#location').textContent === 'ℵ Aleph · ::')
    await page.click('#phone')
    assert.equal(await page.innerText('#close'), 'Ranger')
    await page.click('[data-target="::1"]')
    await page.waitForFunction(() => document.querySelector('#location').textContent === '::1')
    await untouched(page, where)
    await page.close()

    page = await visit(url)
    await intro(page, label)
    await untouched(page, where + ' reopened')
    await page.close()
  }
  console.log('Pages root and beta: labels, intro, language, comfort, phone, ::1 without persistent storage or a request for it OK')
} finally {
  await browser.close()
}
