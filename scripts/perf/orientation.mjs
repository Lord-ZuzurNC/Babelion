import { walk } from './approach.mjs'
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const dist = resolve(process.argv[2] || 'client/dist')
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  let page
  // A confirmed exit ends the session, so each one gets a fresh offline page.
  // French, no reticle (so no first-visit comfort panel).
  const open = async motion => {
    await page?.close()
    page = await browser.newPage({ viewport: { width: 960, height: 540 }, offline: true })
    page.setDefaultTimeout(12000)
    page.on('pageerror', error => { throw error })
    await page.route('**/*', route => {
      const url = new URL(route.request().url())
      assert.equal(url.origin, 'http://localhost')
      return route.fulfill({ path: dist + (url.pathname === '/' ? '/index.html' : url.pathname) })
    })
    await page.addInitScript(motion => {
      localStorage.setItem('babelion.language', 'fr')
      localStorage.setItem('babelion.comfort', JSON.stringify({ shape: 'None', motion }))
    }, motion)
    await page.clock.install()
    await page.goto('http://localhost/')
    await page.waitForSelector('#location:not(:empty)')
  }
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
    assert(!await page.isVisible('dialog.phone.exitView'), 'exit phone shown after cancel ' + place)
    assert.equal(await location(), before)
    assert(await page.isVisible('dialog.phone'), 'phone closed by cancel ' + place)
    await click('#close')
  }

  await open('off')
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

  // Normal motion, on Aleph then in a room: cancel first, then the real sequence.
  // Each step is awaited as a state, never as a delay: floating phone, Ø on its screen, end screen.
  for (const place of ['Aleph', 'Salle']) {
    await open('normal')
    if (place === 'Salle') {
      await click('#phone')
      await click('[data-target="::1"]')
      await page.waitForFunction(() => document.querySelector('#location').textContent === '::1')
      // arrive() closes the phone itself; wait for it and for the jump veil instead of clicking.
      await page.waitForSelector('dialog.phone', { state: 'hidden' })
      await page.waitForSelector('#jump', { state: 'hidden' })
    } else {
      // The fountain medallion asks the same question; Annuler gives the game back.
      const { width, height } = page.viewportSize()
      assert.equal(width * 9, height * 16, 'medallion mark needs a 16:9 viewport')
      await walk(page, 5.3, 'd')
      await walk(page, 15)
      await shot('Rune')
      await page.mouse.click(width * .46, height * .61)
      await page.waitForSelector('#exitAsk[open]')
      await click('#exitAsk button:last-of-type')
      assert(!await page.isVisible('#exitAsk'))
      assert(await page.isHidden('#exit'), 'exit overlay shown after medallion cancel')
      assert(!await page.$('dialog[open]'), 'dialog left open after medallion cancel')
      assert.equal(await location(), 'ℵ Aleph · ::')
      assert(await page.evaluate(() => !document.querySelector('canvas.world').inert && !document.body.classList.contains('exiting')), 'game not given back')
    }
    await cancelQuit(place + '-normal')
    await click('#phone')
    await click('#quit')
    await page.waitForSelector('#exitAsk[open]')
    await click('#exitAsk button:first-of-type')
    await page.waitForSelector('dialog.phone.exitView .display')
    assert(await page.isHidden('#exitEnd'), 'end screen before the exit sequence ' + place)
    // Both arms and the letter canvas must be on screen before the phone shows Ø.
    assert.equal(await page.locator('#exit i').count(), 2)
    for (const arm of await page.locator('#exit i').all()) await arm.waitFor()
    await page.waitForSelector('#exit canvas')
    assert(!await page.evaluate(() => document.querySelector('dialog.phone').classList.contains('blank')), 'Ø before the arms and letters ' + place)
    await page.waitForFunction(() => {
      const display = document.querySelector('dialog.phone.exitView .display')
      if (!display) return false
      const after = getComputedStyle(display, '::after')
      return display.innerText.trim() === 'Ø' || after.content.includes('Ø') && after.opacity === '1'
    })
    await shot('Sortie-' + place)
    await page.waitForSelector('#exitEnd:not([hidden])')
    assert.match(await page.innerText('#exitEnd'), /Session terminée/)
  }
  console.log('Offline atlas, quit confirmation, walk past threshold and exit sequence OK')
} finally {
  await browser.close()
}
