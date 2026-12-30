import { enterOrigin } from './approach.mjs'
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const dist = resolve(process.argv[2] || 'client/dist')
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1680, height: 720 }, offline: true })
  page.setDefaultTimeout(12000)
  page.on('pageerror', error => { throw error })
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    assert.equal(url.origin, 'http://localhost')
    return route.fulfill({ path: dist + (url.pathname === '/' ? '/index.html' : url.pathname) })
  })
  const click = selector => page.click(selector)
  const shot = async name => {
    if (process.env.SHOTS) await page.screenshot({path: resolve(process.env.SHOTS, name + '.png')})
  }
  const size = () => page.locator('canvas.world').evaluate(c => [c.width, c.height])
  // A save from before the invert options: its false `direct` fields must not invert. Only when absent, so the reload keeps what the page saved.
  await page.addInitScript(() => {
    if (localStorage.getItem('babelion.comfort') === null) localStorage.setItem('babelion.comfort', '{"direct":false,"directX":false}')
  })
  await page.goto('http://localhost/')
  await click('[data-lang=fr]')
  await page.waitForSelector('#continue:focus')
  // Fresh PC (fine pointer): 360p by default, not Auto.
  assert.equal(await page.inputValue('#pixels'), '360')
  assert.deepEqual(await size(), [840, 360])
  assert.equal(await page.inputValue('#motion'), 'soft')
  assert.equal(await page.inputValue('#limit'), '0')
  assert.equal(await page.locator('#colors button').count(), 10)
  assert.equal(await page.locator('#shapes button').count(), 4)
  await click('#shapes button:nth-child(3)')
  await click('#colors button:last-child')
  await shot('Reticule')
  await page.focus('#continue')
  await page.keyboard.press('Enter')
  await page.waitForSelector('#comfort', {state:'hidden'})
  assert.equal(await page.getAttribute('#sight', 'class'), 'Four')
  const box = await page.locator('#sight').boundingBox()
  assert(box && box.x + box.width / 2 === 840 && box.y + box.height / 2 === 360)
  await shot('Aleph')
  await click('#phone')
  await click('#settings')
  await page.selectOption('#limit', '180')
  await page.selectOption('#x', '75')
  await page.selectOption('#y', '50')
  await page.selectOption('#fov', '60')
  await page.selectOption('#motion', 'off')
  await page.uncheck('#outline')
  const touch = page.locator('#tuning input[type=checkbox]')
  const horizontal = page.locator('#invertX')
  assert.equal(await touch.count(), 2)
  assert.deepEqual(await touch.evaluateAll(all => all.map(input => input.checked)), [false, false])
  await horizontal.check()
  assert(!await page.isChecked('#invertY'))
  assert.deepEqual(await page.locator('#pixels option').evaluateAll(all => all.map(o => o.value)), ['0', '90', '135', '180', '240', '270', '360', '540'])
  for (const height of [90, 135, 180, 240, 270, 360, 540]) {
    await page.selectOption('#pixels', String(height))
    assert.deepEqual(await size(), [height * 7 / 3, height])
  }
  await page.selectOption('#pixels', '270')
  await shot('Confort')
  await click('#continue')
  await click('#close')
  await page.reload()
  await page.waitForSelector('#location:not(:empty)')
  assert(!await page.isVisible('#comfort'))
  assert.equal(await page.getAttribute('#sight', 'class'), 'Four')
  assert.equal(await page.inputValue('#limit'), '180')
  assert.equal(await page.inputValue('#motion'), 'off')
  assert(!await page.isChecked('#outline'))
  assert(await horizontal.isChecked())
  assert(!await page.isChecked('#invertY'))
  // A manual height survives the reload.
  assert.equal(await page.inputValue('#pixels'), '270')
  assert.deepEqual(await size(), [630, 270])
  await page.waitForTimeout(300)
  const still = await page.screenshot()
  await page.waitForTimeout(5100)
  assert(still.equals(await page.screenshot()), 'Stationary Aleph changed with animations off')
  // Back to Auto so the small viewport below still checks the 90p tier.
  await click('#phone')
  await click('#settings')
  await page.selectOption('#pixels', '0')
  await click('#continue')
  await click('#close')
  // A saved Auto stays Auto after a reload instead of falling back to the PC 360p default.
  await page.reload()
  await page.waitForSelector('#location:not(:empty)')
  assert.equal(await page.inputValue('#pixels'), '0')
  assert.deepEqual(await size(), [420, 180])
  await page.setViewportSize({width:840,height:360})
  await page.waitForFunction(() => document.querySelector('canvas.world').height === 90)
  // Closing the phone gives focus back to its button, so Enter would not reach the world.
  await page.evaluate(() => document.querySelector('canvas.world').focus())
  await enterOrigin(page)
  // Fresh touch phone (coarse primary pointer): Auto by default.
  const phone = await browser.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, offline: true })
  phone.on('pageerror', error => { throw error })
  await phone.route('**/*', route => {
    const url = new URL(route.request().url())
    assert.equal(url.origin, 'http://localhost')
    return route.fulfill({ path: dist + (url.pathname === '/' ? '/index.html' : url.pathname) })
  })
  await phone.goto('http://localhost/')
  // main.ts only loads once a language is chosen (start.ts), so #pixels is not set before.
  await phone.click('[data-lang=fr]')
  await phone.waitForSelector('#continue:focus')
  assert(await phone.evaluate(() => matchMedia('(pointer: coarse)').matches), 'emulated phone has a coarse pointer')
  assert.equal(await phone.inputValue('#pixels'), '0')
  // Auto at DPR 1: floor(390 / 4) landscape, floor(844 / 5) portrait.
  await phone.waitForFunction(() => document.querySelector('canvas.world').height === 97)
  await phone.setViewportSize({width:390,height:844})
  await phone.waitForFunction(() => document.querySelector('canvas.world').height === 168)
  console.log('Fresh PC 360p, fresh touch Auto, saved Auto and manual reloads OK')
  console.log('Comfort, keyboard, ultrawide, persistence and stationary Aleph OK')
} finally {
  await browser.close()
}
