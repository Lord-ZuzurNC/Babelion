// Touch Run on a phone: a tap toggles it until the next tap, it never walks alone, it works while another finger
// holds a direction and a third looks around, keyboard Shift leaves it alone, and the phone or a lost focus release it.
// Usage: node scripts/perf/run-toggle.mjs [client/dist]   (Chromium: several fingers go through CDP touch events)
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const dist = resolve(process.argv[2] || 'client/dist')
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce', offline: true })
  const page = await context.newPage()
  page.setDefaultTimeout(12000)
  page.on('pageerror', error => { throw error })
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    assert.equal(url.origin, 'http://localhost')
    return route.fulfill({ path: dist + (url.pathname === '/' ? '/index.html' : url.pathname) })
  })
  await page.goto('http://localhost/')
  await page.tap('[data-lang=fr]')
  await page.waitForSelector('#comfort[open]')
  await page.tap('#shapes button:nth-of-type(2)')
  await page.tap('#continue')
  await page.waitForSelector('#location:not(:empty)')

  const run = page.locator('.touch [data-key=shift]')
  const pressed = () => run.getAttribute('aria-pressed')
  const rendered = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
  const view = () => page.screenshot({ clip: { x: 0, y: 0, width: 390, height: 400 } })
  assert.equal(await run.getAttribute('aria-label'), 'Courir')
  assert.equal(await pressed(), 'false')

  await rendered()
  const still = await view()
  await run.tap()
  assert.equal(await pressed(), 'true', 'a tap turns Run on')
  await page.waitForTimeout(600)
  await rendered()
  assert(still.equals(await view()), 'Run alone never walks or turns')
  assert.equal(await pressed(), 'true', 'Run stays on until tapped again')
  await run.tap()
  assert.equal(await pressed(), 'false', 'a second tap turns Run off')

  await run.tap()
  await page.keyboard.down('Shift')
  await page.keyboard.up('Shift')
  assert.equal(await pressed(), 'true', 'keyboard Shift leaves the touch toggle alone')

  // Three fingers at once: first move and look with two fingers, then tap Run off with a third.
  const box = async selector => {
    const b = await page.locator(selector).boundingBox()
    return { x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2) }
  }
  const forward = { ...await box('.touch [data-key=w]'), id: 1 }
  const runAt = { ...await box('.touch [data-key=shift]'), id: 3 }
  const look = { x: 195, y: 200, id: 2 }
  const cdp = await context.newCDPSession(page)
  const touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  const before = await view()
  await touch('touchStart', [forward])
  await touch('touchStart', [forward, look])
  for (let i = 1; i <= 6; i++) await touch('touchMove', [forward, { ...look, x: look.x + i * 10 }])
  assert.equal(await pressed(), 'true', 'two fingers can move and look without holding Run')
  await touch('touchStart', [forward, { ...look, x: look.x + 60 }, runAt])
  assert.equal(await pressed(), 'false', 'Run toggles while a direction and the camera are held')
  await page.waitForTimeout(300)
  await touch('touchEnd', [])
  await rendered()
  assert(!before.equals(await view()), 'walking and looking work with Run on the pad')
  await run.tap()
  assert.equal(await pressed(), 'true')

  await page.tap('#phone')
  await page.waitForSelector('dialog.phone[open]')
  await page.tap('#close')
  await page.waitForSelector('dialog.phone', { state: 'hidden' })
  assert.equal(await pressed(), 'false', 'opening the phone releases Run')

  await run.tap()
  await page.evaluate(() => dispatchEvent(new Event('blur')))
  assert.equal(await pressed(), 'false', 'losing focus releases Run')
  console.log('run toggle: tap on/off, no walk alone, works with a held direction and a looking finger, Shift independent, phone and blur release it')
} finally {
  await browser.close()
}
