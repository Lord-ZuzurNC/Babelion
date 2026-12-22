import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const dist = resolve(process.argv[2] || 'client/dist')
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 }, offline: true })
  page.setDefaultTimeout(12000)
  page.on('pageerror', error => { throw error })
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    assert.equal(url.origin, 'http://localhost')
    return route.fulfill({ path: dist + (url.pathname === '/' ? '/index.html' : url.pathname) })
  })
  // French, no reticle (so no first-visit comfort panel), motion off.
  await page.addInitScript(() => {
    localStorage.setItem('babelion.language', 'fr')
    localStorage.setItem('babelion.comfort', JSON.stringify({ shape: 'None', motion: 'off' }))
  })
  const click = selector => page.click(selector)
  const shot = async name => {
    if (process.env.SHOTS) await page.screenshot({ path: resolve(process.env.SHOTS, name + '.png') })
  }
  const location = () => page.innerText('#location')
  const atlas = 'dialog.atlas:not(.full)', full = 'dialog.atlas.full'
  // Open the phone, press Ø, check the confirmation defaults to Annuler, cancel and check nothing moved.
  const cancelQuit = async place => {
    const before = await location()
    await click('#phone')
    await click('#quit')
    await page.waitForSelector('#exitAsk[open]')
    assert(await page.evaluate(() => document.activeElement === document.querySelector('#exitAsk button:last-of-type')), 'Annuler focus ' + place)
    assert.equal(await page.innerText('#exitAsk button:last-of-type'), 'Annuler')
    await shot('Quitter-' + place)
    await click('#exitAsk button:last-of-type')
    assert(!await page.isVisible('#exitAsk'))
    assert(await page.isHidden('#exit'), 'exit overlay shown after cancel ' + place)
    assert.equal(await location(), before)
    assert(await page.isVisible('dialog.phone'), 'phone closed by cancel ' + place)
    await click('#close')
  }

  await page.goto('http://localhost/')
  await page.waitForSelector('#location:not(:empty)')
  assert.equal(await location(), 'ℵ Aleph · ::')
  await cancelQuit('Aleph')

  await click('#phone')
  await click('[data-target="::1"]')
  await page.waitForFunction(() => document.querySelector('#location').textContent === '::1')
  await cancelQuit('Salle')

  await click('#phone')
  await click('#map')
  await page.waitForSelector(atlas + '[open]')
  assert.deepEqual(await page.locator(atlas + ' li').allInnerTexts(), ['Carrefour A'])
  assert.match(await page.innerText(atlas + ' p:nth-of-type(2)'), /:\s*\S+/)
  await shot('Plan-local')
  await click(atlas + ' button:first-of-type')
  await page.waitForSelector(full + '[open] canvas')
  assert(!await page.isVisible(atlas))
  assert.equal(await page.innerText(full + ' button'), 'Fermer')
  await shot('Plan-deplie')
  await click(full + ' button')
  assert(!await page.isVisible(full))
  await click('#close')

  // Hold S from ::1: the door is at +z, the key must keep working after the threshold.
  await page.evaluate(() => document.querySelector('canvas.world').focus())
  const view = async () => JSON.stringify([
    await page.locator('.sign:visible').evaluateAll(els => els.map(el => { const r = el.getBoundingClientRect(); return [el.textContent, r.x, r.y, r.width] })),
    (await page.locator('canvas.world').screenshot()).toString('base64')
  ])
  await page.keyboard.down('s')
  await page.waitForFunction(() => /Carrefour A/.test(document.querySelector('#location').textContent))
  await shot('Carrefour-A')
  const first = await view()
  await page.waitForTimeout(500)
  assert.notEqual(await view(), first, 'walk stopped at the threshold')
  await page.keyboard.up('s')

  await click('#phone')
  await page.fill('#geo', 'Ø::')
  await page.press('#geo', 'Enter')
  await page.waitForSelector('#exitAsk[open]')
  await click('#exitAsk button:first-of-type')
  await page.waitForSelector('#exitEnd:not([hidden])')
  assert.match(await page.innerText('#exitEnd'), /Session terminée/)
  await shot('Fin')
  console.log('Offline atlas, quit confirmation and walk past threshold OK')
} finally {
  await browser.close()
}
