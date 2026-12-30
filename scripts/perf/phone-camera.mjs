// Desktop mouse behind the open phone: a backdrop drag turns the camera without picking, and a click on the held book puts it back.
import { approach } from './approach.mjs'
import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const dist = resolve(process.argv[2] || 'client/dist')
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 }, reducedMotion: 'reduce', offline: true })
  page.setDefaultTimeout(12000)
  page.on('pageerror', error => { throw error })
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    assert.equal(url.origin, 'http://localhost')
    return route.fulfill({ path: dist + (url.pathname === '/' ? '/index.html' : url.pathname) })
  })
  const click = selector => page.click(selector)
  const rendered = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  const view = () => page.screenshot({ clip: { x: 0, y: 0, width: 200, height: 540 } })
  await page.clock.install()
  await page.goto('http://localhost/')
  await click('[data-lang=fr]')
  await click('#continue')
  await page.waitForSelector('#location:not(:empty)')
  await click('#phone')
  await click('[data-target="::1"]')
  await page.waitForSelector('dialog.phone', { state: 'hidden' })
  await approach(page, () => page.mouse.click(440, 225), async () => assert(!await page.isVisible('#book'), 'shelf out of reach'))
  assert(await page.isVisible('#book'), 'a shelf click takes a book')

  await click('#phone')
  await page.waitForSelector('dialog.phone[open]')
  const phone = await page.locator('dialog.phone').boundingBox()
  const held = await page.locator('#book').boundingBox()
  assert(phone && held && held.x + held.width < phone.x, 'the held book shows on the backdrop')
  await rendered()
  const before = await view()
  // Drag above the book so a stray pick would show as a put-back.
  const y = Math.max(20, held.y - 40)
  await page.mouse.move(40, y)
  await page.mouse.down()
  await page.mouse.move(140, y + 20, { steps: 6 })
  await page.mouse.up()
  await rendered()
  assert(!before.equals(await view()), 'a backdrop drag turns the camera')
  assert(await page.isVisible('#book'), 'a drag never picks or puts back')
  assert(await page.isVisible('dialog.phone'), 'a drag keeps the phone open')

  await page.mouse.click(held.x + held.width / 2, held.y + held.height / 2)
  assert(await page.isHidden('#book'), 'clicking the held book puts it back, taking no shelf behind it')
  assert(await page.isVisible('dialog.phone'))
  await page.keyboard.press('Escape')
  await page.waitForSelector('dialog.phone', { state: 'hidden' })
  console.log('phone camera: drag turns, click on held book puts it back')
} finally {
  await browser.close()
}
