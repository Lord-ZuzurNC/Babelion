// node scripts/perf/portability.mjs [client/dist] [tauri-save.json]
// A .json argument is the save exported by the desktop app after naming a favourite "Tauri test" in ::1 with French selected:
// it is imported on a third origin, which must end up in French, in ::1, with the favourite "Tauri test".
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join, resolve } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const args = process.argv.slice(2)
const tauri = args.find(arg => arg.endsWith('.json'))
const dist = resolve(args.find(arg => arg !== tauri) || 'client/dist')
// The save tools only report through translated text: compare with the catalogues the build was made from.
const [fr, en] = await Promise.all(['fr', 'en'].map(async lang =>
  JSON.parse(await readFile(new URL(`../../client/src/locales/${lang}.json`, import.meta.url), 'utf8'))))

// Never bound: every request is answered from dist, so the three origins only differ by port and share nothing.
const [a, b, c] = [4101, 4102, 4103].map(port => 'http://localhost:' + port)
const dir = await mkdtemp(join(tmpdir(), 'babelion-portability-'))
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const context = await browser.newContext({ viewport: { width: 960, height: 540 }, offline: true })
  context.setDefaultTimeout(12000)
  await context.route('**/*', route => {
    const url = new URL(route.request().url())
    assert([a, b, c].includes(url.origin), 'request left the test origins: ' + url)
    return route.fulfill({ path: dist + (url.pathname === '/' ? '/index.html' : url.pathname) })
  })
  // Headless Chromium has no say in persistence: origin A is refused, the others are granted.
  await context.addInitScript(refused => {
    let granted = false
    window.persistCalls = 0
    StorageManager.prototype.persisted = async () => granted
    StorageManager.prototype.persist = async () => {
      window.persistCalls++
      return granted = location.origin !== refused
    }
  }, a)
  const errors = []
  const open = async (origin, lang) => {
    const page = await context.newPage()
    page.on('pageerror', error => errors.push(error))
    await page.goto(origin + '/')
    await page.click(`[data-lang=${lang}]`)
    await page.waitForSelector('#continue:focus')
    assert(!await page.isVisible('#saveExport'), 'save tools shown in the first-start panel')
    return page
  }
  const enter = async page => {
    await page.focus('#continue')
    await page.keyboard.press('Enter')
    await page.waitForSelector('#comfort', { state: 'hidden' })
    await page.waitForSelector('#location:not(:empty)')
  }
  // The save tools live in the settings view of Comfort, reached from the phone's home screen.
  const tools = async page => {
    if (await page.isVisible('#saveExport')) return
    if (!await page.evaluate(() => document.querySelector('dialog.phone').open)) await page.click('#phone')
    await page.click('#settings')
    await page.waitForSelector('#saveExport')
  }
  // An import reloads the page: a check that throws mid-navigation is simply tried again.
  const until = async (label, check) => {
    for (const end = Date.now() + 12000; ;) {
      try {
        if (await check()) return
      } catch { /* Navigation in progress. */ }
      assert(Date.now() < end, label + ' timed out')
      await sleep(100)
    }
  }
  const said = (page, words, key, name) =>
    until(key, async () => await page.textContent('#saveStatus') === words[key].replace('{name}', name))
  // Read straight from storage, so the comparison does not depend on the save format.
  const snapshot = page => page.evaluate(async () => {
    const db = await new Promise((done, fail) => {
      const request = indexedDB.open('babelion-navigation', 1)
      request.onupgradeneeded = () => request.result.createObjectStore('lists')
      request.onsuccess = () => done(request.result)
      request.onerror = request.onblocked = fail
    })
    const store = db.transaction('lists').objectStore('lists')
    const [recent, stars] = await Promise.all(['recent', 'stars'].map(key => new Promise((done, fail) => {
      const request = store.get(key)
      request.onsuccess = () => done(request.result ?? [])
      request.onerror = fail
    })))
    db.close()
    return {
      language: localStorage.getItem('babelion.language'),
      comfort: JSON.parse(localStorage.getItem('babelion.comfort') || 'null'),
      recent, stars, location: document.querySelector('#location').textContent
    }
  })
  const persistence = async (page, words, granted) => {
    await tools(page)
    await page.waitForSelector('#persist') // shown once the browser said the storage is not persistent yet
    assert.equal(await page.textContent('#persistState'), words.sVolatile)
    await page.click('#persist')
    await until('persistence answer', async () => await page.textContent('#persistState') === words[granted ? 'sPersisted' : 'sDenied'])
    assert.equal(await page.isVisible('#persist'), !granted, 'the request button stays only after a refusal')
    assert(await page.evaluate(() => window.persistCalls) > 0, 'navigator.storage.persist() never called')
  }
  // Choosing a file changes nothing yet: the app asks first, with the safe answer focused.
  const pick = async (page, file) => {
    await tools(page)
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.click('#saveImport')])
    await chooser.setFiles(file)
  }
  const asked = async (page, words, file) => {
    await said(page, words, 'sAsk', basename(file))
    await page.waitForSelector('#saveCancel:focus')
  }

  // Origin A: French, comfort settings, room ::1 visited and starred. Persistence refused.
  const first = await open(a, 'fr')
  await first.click('#shapes button:nth-child(3)')
  await first.click('#colors button:last-child')
  await enter(first)
  await first.click('#phone')
  await first.click('#settings')
  await first.selectOption('#limit', '180')
  await first.selectOption('#pixels', '360')
  await first.selectOption('#motion', 'off')
  await first.check('#invertX')
  await first.click('#continue')
  await first.click('[data-target="::1"]')
  await until('arrival in ::1', async () => await first.innerText('#location') === '::1')
  await first.click('#phone')
  await first.click('#coordinates')
  await first.fill('#notebook input', 'Maison')
  await first.press('#notebook input', 'Enter')
  await first.waitForSelector('#notebook button:has-text("Maison")')
  await first.click('#home') // the favourites list hides the phone's home screen
  await persistence(first, fr, false)
  const source = await snapshot(first)
  assert.equal(source.language, 'fr')
  assert.deepEqual([source.comfort.shape, source.comfort.limit, source.comfort.motion, source.comfort.invertX], ['Four', 180, 'off', true])
  assert.deepEqual(source.stars, [{ address: '::1', name: 'Maison' }])
  assert.deepEqual(source.recent, [{ address: '::1', name: '' }])

  // A real download, in spite of the refusal.
  const [download] = await Promise.all([first.waitForEvent('download'), first.click('#saveExport')])
  assert.equal(download.suggestedFilename(), 'babelion-save.json')
  await said(first, fr, 'sExported')
  const save = join(dir, 'save.json')
  await download.saveAs(save)
  const text = await readFile(save, 'utf8')
  const data = JSON.parse(text)
  assert.deepEqual(Object.keys(data).sort(), ['location', 'recent', 'settings', 'stars', 'version'])
  assert.equal(data.version, 1)
  assert.deepEqual([data.settings.language, data.settings.comfort, data.stars, data.recent, data.location],
    ['fr', source.comfort, source.stars, source.recent, { geo: '::1' }])
  assert.deepEqual(await snapshot(first), source, 'exporting changed the data')
  await first.reload()
  await first.waitForSelector('#location:not(:empty)')
  assert.deepEqual({ ...await snapshot(first), location: 0 }, { ...source, location: 0 }, 'refused persistence lost data on reload')

  // Origin B: another origin, English, nothing else. Persistence granted.
  const second = await open(b, 'en')
  await enter(second)
  await persistence(second, en, true)
  const empty = await snapshot(second)
  assert.equal(empty.language, 'en')
  assert.deepEqual([empty.stars, empty.recent], [[], []], 'origins share storage')
  await second.evaluate(() => { window.stayed = true }) // lost if a refused or cancelled import reloads anyway

  // Refused files. The newer one is A's whole save: accepting it would visibly replace B's data.
  const bad = {
    truncated: text.slice(0, text.length / 2),
    shapeless: '[]',
    newer: JSON.stringify({ ...data, version: data.version + 1 }),
    huge: ' '.repeat(4 * 1024 * 1024) + text, // over the size limit: refused before the question is even asked
  }
  for (const [name, content] of Object.entries(bad)) {
    const file = join(dir, name + '.json')
    await writeFile(file, content)
    await pick(second, file)
    if (name === 'huge') await said(second, en, 'sTooBig')
    else {
      await asked(second, en, file)
      await second.click('#saveReplace')
      await said(second, en, 'sImportFail')
    }
    assert(!await second.isVisible('#saveConfirm'), name + ' import left the question open')
    assert.deepEqual(await snapshot(second), empty, name + ' import changed existing data')
  }

  // Cancelling the real save: the question goes away and nothing changes.
  await pick(second, save)
  await asked(second, en, save)
  await second.click('#saveCancel')
  await second.waitForSelector('#saveConfirm', { state: 'hidden' })
  await second.waitForSelector('#saveImport:focus')
  assert.equal(await second.textContent('#saveStatus'), '')
  assert.deepEqual(await snapshot(second), empty, 'cancelled import changed existing data')
  assert(await second.evaluate(() => window.stayed), 'a refused or cancelled import reloaded the page')

  // The real save: B reloads by itself with A's settings, favourites and recent rooms, in the room of the save.
  await pick(second, save)
  await asked(second, en, save)
  await second.click('#saveReplace')
  await until('import', async () => await second.innerText('#location') === '::1' && await second.getAttribute('html', 'lang') === 'fr')
  assert(!await second.evaluate(() => window.stayed), 'import did not reload the page')
  assert.equal(await second.evaluate(() => localStorage.getItem('babelion.arrival')), null, 'imported location not consumed at start')
  assert(!await second.isVisible('#comfort'), 'imported comfort not applied: first-visit panel shown')
  assert.deepEqual(await snapshot(second), source)
  // The imported location is used once: the next visit starts in Aleph like any other, and keeps the rest.
  await second.reload()
  await second.waitForSelector('#location:not(:empty)')
  assert.notEqual(await second.innerText('#location'), '::1', 'imported location used twice')
  assert.deepEqual({ ...await snapshot(second), location: 0 }, { ...source, location: 0 }, 'imported data lost on reload')
  assert.equal(await second.getAttribute('html', 'lang'), 'fr')
  assert.equal(await second.getAttribute('#sight', 'class'), 'Four')
  assert.equal(await second.inputValue('#limit'), '180')
  assert.equal(await second.inputValue('#pixels'), '360')
  assert.equal(await second.locator('canvas.world').evaluate(canvas => canvas.height), 360)
  assert.equal(await second.inputValue('#motion'), 'off')
  assert(await second.isChecked('#invertX'))
  await second.click('#phone')
  await second.click('#stars')
  await second.waitForSelector('#notebook button:has-text("Maison")')

  // Check the desktop fixture. Fixed messages only: nothing from the file is printed.
  if (tauri) {
    const third = await open(c, 'en')
    await enter(third)
    await pick(third, resolve(tauri))
    await asked(third, en, tauri)
    await third.click('#saveReplace')
    await until('Tauri import', async () => await third.innerText('#location') === '::1' && await third.getAttribute('html', 'lang') === 'fr')
    const after = await snapshot(third)
    assert(after.language === 'fr', 'Tauri save: language is not French')
    assert(after.stars.some(star => star.address === '::1' && star.name === 'Tauri test'), 'Tauri save: favourite "Tauri test" in ::1 missing')
  }
  assert.deepEqual(errors.map(String), [])
  console.log('Export download, import on another origin, cancelled import, refused newer, malformed and oversized saves, persistence refused and granted OK' + (tauri ? ', Tauri save import OK' : ''))
} finally {
  await browser.close()
  await rm(dir, { recursive: true, force: true })
}
