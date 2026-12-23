import { createRequire } from 'node:module'
import assert from 'node:assert/strict'

// Usage: node scripts/perf/mobile.mjs https://lord-zuzurnc.github.io/Babelion/beta/
// Checks the already-served beta demo on a touch phone, portrait then landscape, in French:
// the open phone (default view) fits the screen without scrolling and Ranger stays reachable.
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
assert(process.argv[2], 'beta demo URL required, e.g. https://lord-zuzurnc.github.io/Babelion/beta/')
const url = new URL(process.argv[2].replace(/\/?$/, '/'))

function measure() {
  const box = selector => {
    const r = document.querySelector(selector).getBoundingClientRect()
    return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height }
  }
  const scroll = el => ({ scrollWidth: el.scrollWidth, clientWidth: el.clientWidth, scrollHeight: el.scrollHeight, clientHeight: el.clientHeight })
  const close = document.querySelector('#close'), bounds = close.getBoundingClientRect()
  return {
    viewport: { width: innerWidth, height: innerHeight },
    page: { ...scroll(document.scrollingElement), scrollX, scrollY },
    dialog: box('dialog.phone'),
    shell: { ...box('.shell'), ...scroll(document.querySelector('.shell')) },
    apps: scroll(document.querySelector('#apps')),
    close: box('#close'),
    // The element a finger meets at the centre of Ranger: anything else covers or clips it.
    closeHit: close.contains(document.elementFromPoint(bounds.left + bounds.width / 2, bounds.top + bounds.height / 2)),
    dial: document.querySelector('dialog.phone').classList.contains('dial'),
  }
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const problems = []
try {
  for (const [name, width, height] of [['small', 375, 667], ['portrait', 390, 844], ['landscape', 844, 390]]) {
    // A fresh context per orientation: first visit, nothing stored.
    const context = await browser.newContext({ viewport: { width, height }, locale: 'fr-FR', hasTouch: true, isMobile: true })
    context.setDefaultTimeout(20000)
    const page = await context.newPage()
    page.on('pageerror', error => { throw error })
    await page.goto(url.href)
    await page.tap('#intro #languages button[data-lang="fr"]')
    // First visit: the comfort panel asks for a reticle.
    await page.waitForSelector('#comfort[open]')
    await page.tap('#shapes button:nth-of-type(2)')
    await page.tap('#continue')
    await page.waitForSelector('#comfort', { state: 'hidden' })
    assert.equal(await page.getAttribute('html', 'lang'), 'fr')
    assert(await page.evaluate(() => matchMedia('(any-pointer: coarse)').matches), 'touch pointer not emulated')
    await page.waitForFunction(() => document.querySelector('#location').textContent === 'ℵ Aleph · ::')
    await page.tap('#phone')
    await page.waitForSelector('dialog.phone[open]')
    assert.equal(await page.innerText('#close'), 'Ranger')
    // Let the opening settle: two frames, and no running animation or transition in the phone.
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
    await page.waitForFunction(() => document.querySelector('dialog.phone').getAnimations({ subtree: true }).every(a => a.playState !== 'running'))

    const m = await page.evaluate(measure)
    const px = r => `${Math.round(r.width)}×${Math.round(r.height)} at ${Math.round(r.left)},${Math.round(r.top)} → ${Math.round(r.right)},${Math.round(r.bottom)}`
    console.log(`${name} ${m.viewport.width}×${m.viewport.height}`)
    console.log(`  page    scroll ${m.page.scrollWidth}×${m.page.scrollHeight} in ${m.page.clientWidth}×${m.page.clientHeight}, offset ${m.page.scrollX},${m.page.scrollY}`)
    console.log(`  phone   ${px(m.dialog)}`)
    console.log(`  shell   ${px(m.shell)}, content ${m.shell.scrollWidth}×${m.shell.scrollHeight} in ${m.shell.clientWidth}×${m.shell.clientHeight}`)
    console.log(`  apps    content ${m.apps.scrollWidth}×${m.apps.scrollHeight} in ${m.apps.clientWidth}×${m.apps.clientHeight}`)
    console.log(`  Ranger  ${px(m.close)}, reachable ${m.closeHit}`)

    const fail = (bad, what) => { if (bad) problems.push(name + ': ' + what) }
    const outside = r => r.left < -1 || r.top < -1 || r.right > m.viewport.width + 1 || r.bottom > m.viewport.height + 1
    fail(m.viewport.width !== width || m.viewport.height !== height, `viewport is ${m.viewport.width}×${m.viewport.height}`)
    fail(m.dial, 'phone did not open on its default view')
    fail(m.page.scrollWidth > m.page.clientWidth + 1 || m.page.scrollHeight > m.page.clientHeight + 1 || m.page.scrollX || m.page.scrollY, 'page scrolls')
    fail(outside(m.shell), 'phone shell leaves the screen')
    fail(m.shell.scrollHeight > m.shell.clientHeight + 1, `phone scrolls vertically by ${m.shell.scrollHeight - m.shell.clientHeight} px`)
    fail(m.shell.scrollWidth > m.shell.clientWidth + 1, `phone scrolls horizontally by ${m.shell.scrollWidth - m.shell.clientWidth} px`)
    fail(m.apps.scrollHeight > m.apps.clientHeight + 1, 'apps clipped')
    fail(outside(m.close), 'Ranger leaves the screen')
    fail(m.close.width < 1 || m.close.height < 1, 'Ranger has no size')
    fail(!m.closeHit, 'Ranger is covered or clipped')

    // Ranger must put the phone away. A hidden or covered button fails here by timeout; keep the report.
    try {
      await page.tap('#close', { timeout: 5000 })
      await page.waitForSelector('dialog.phone', { state: 'hidden', timeout: 5000 })
    } catch (error) {
      problems.push(name + ': Ranger did not close the phone (' + error.message.split('\n')[0] + ')')
    }
    await context.close()
  }
} finally {
  await browser.close()
}
assert.deepEqual(problems, [], 'mobile phone layout')
console.log('Beta mobile touch, portrait and landscape: French phone fits without scrolling, Ranger reachable and closes OK')
