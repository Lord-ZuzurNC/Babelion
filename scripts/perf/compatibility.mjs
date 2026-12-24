// node scripts/perf/compatibility.mjs <chromium|firefox|webkit> <url>
// Walks the served build once per input mode, each on a first visit:
// French intro -> comfort -> Aleph -> phone -> Origin ::1.
// A failed mode is reported and the others still run; exit code 1 if any failed.
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'

const [engine, address] = process.argv.slice(2)
assert(['chromium', 'firefox', 'webkit'].includes(engine) && address, 'usage: compatibility.mjs <chromium|firefox|webkit> <url>')
const url = new URL(address)
const type = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')[engine]
const browser = await type.launch({
  chromium: { executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  // Headless Firefox has no WebGL here: use the X display (Xvfb) when there is one.
  firefox: { headless: !process.env.DISPLAY, firefoxUserPrefs: { 'webgl.force-enabled': true } },
  webkit: {},
}[engine])

const desktop = { viewport: { width: 960, height: 540 } }
// Firefox refuses isMobile: there the touch modes are a touch screen of that size.
const touch = (width, height) => ({ viewport: { width, height }, hasTouch: true, ...engine !== 'firefox' && { isMobile: true } })
const modes = [
  ['mouse only', desktop, 'mouse'],
  ['keyboard only', desktop, 'keys'],
  ['touch phone', touch(390, 844), 'touch'],
  ['touch tablet', touch(820, 1180), 'touch'],
  ['online, no service worker, no install', desktop, 'mouse', true],
]

const focused = (page, selector) => page.evaluate(s => !!document.activeElement?.matches(s), selector)
async function tabTo(page, selector) {
  for (let i = 0; i < 80; i++) {
    if (await focused(page, selector)) return
    await page.keyboard.press('Tab')
  }
  throw Error('Tab never reached ' + selector)
}
const press = {
  mouse: (page, selector) => page.click(selector),
  touch: (page, selector) => page.tap(selector),
  keys: async (page, selector) => {
    await tabTo(page, selector)
    await page.keyboard.press('Enter')
  },
}
const at = (page, place) => page.waitForFunction(text => document.querySelector('#location')?.textContent === text, place)

async function journey(page, input, bare) {
  const use = selector => press[input](page, selector)
  await page.goto(url.href)
  await use('#languages button[data-lang="fr"]')
  await page.waitForSelector('#comfort[open]')
  await use('#shapes button:nth-of-type(2)')
  await use('#continue')
  await page.waitForSelector('#comfort', { state: 'hidden' })
  assert.equal(await page.getAttribute('html', 'lang'), 'fr')
  await at(page, 'ℵ Aleph · ::')
  const open = () => page.evaluate(() => document.querySelector('dialog.phone').open)
  if (input === 'touch') {
    const keys = await page.$$eval('.touch button', buttons => buttons.map(button => button.dataset.key))
    for (const key of ['w', 'a', 's', 'd', 'shift']) assert(keys.includes(key), `touch pad has no ${key} button (found: ${keys.join(' ') || 'none'})`)
    // tap() needs the arrow visible and uncovered. It proves the control takes a tap, not that the walker moved.
    await page.tap('.touch [data-key=w]')
    assert(!await open(), 'forward arrow tap opened the phone')
    // Not stuck: the phone must still open and travel below.
  }
  if (input === 'keys') {
    // Tab from the world opens the phone; from anywhere else it walks to the phone button.
    for (let i = 0; i < 80 && !await open(); i++) await page.keyboard.press(await focused(page, '#phone') ? 'Enter' : 'Tab')
  } else await use('#phone')
  await page.waitForSelector('dialog.phone[open]')
  if (input === 'touch') assert(await page.evaluate(() => matchMedia('(any-pointer: coarse)').matches), 'touch pointer not emulated')
  if (bare) {
    assert(!await page.evaluate(() => 'serviceWorker' in navigator), 'service worker not masked')
    assert(!await page.isVisible('#install') && !await page.isVisible('#offline'), 'install or offline notice shown without a worker')
  }
  await use('[data-target="::1"]')
  await at(page, '::1')
}

let failed = 0
for (const [name, options, input, bare] of modes) {
  const errors = []
  // A fresh context per mode: first visit, nothing stored.
  let context
  try {
    // Inside the try: a dead browser fails this mode by name instead of ending the run on a stack trace.
    context = await browser.newContext({ ...options, locale: 'fr-FR' })
    context.setDefaultTimeout(30000)
    if (bare) await context.addInitScript(() => {
      delete Navigator.prototype.serviceWorker
      addEventListener('beforeinstallprompt', event => event.stopImmediatePropagation(), true)
    })
    const page = await context.newPage()
    page.on('pageerror', error => errors.push('page error: ' + error.message))
    page.on('crash', () => errors.push('page crashed'))
    await journey(page, input, bare)
  } catch (error) {
    errors.unshift(error.message.split('\n')[0])
  }
  if (!browser.isConnected()) errors.push('browser crashed or disconnected')
  await context?.close().catch(() => { /* The browser may be gone: the mode already failed. */ })
  if (errors.length) failed++
  console.log(`${errors.length ? 'FAIL' : 'OK  '} ${engine} · ${name}`)
  for (const error of errors) console.log('     ' + error)
}
await browser.close().catch(() => {})
console.log(failed ? `${failed}/${modes.length} modes failed` : `${engine}: all ${modes.length} modes reach Origin ::1 in French`)
process.exitCode = failed ? 1 : 0
