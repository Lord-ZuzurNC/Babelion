import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Usage: node scripts/perf/mobile.mjs <url> [chromium|firefox]
//   e.g. node scripts/perf/mobile.mjs https://lord-zuzurnc.github.io/Babelion/beta/
//        xvfb-run -a node scripts/perf/mobile.mjs http://127.0.0.1:4173/ firefox
// Checks the already-served demo on touch phones and tablets, portrait and landscape, in French at
// every size and in the other languages on one phone and one tablet: the open phone (default view)
// fits the screen without scrolling and the close button stays reachable and closes it.
const [address, engine = 'chromium'] = process.argv.slice(2)
assert(address, 'demo URL required, e.g. https://lord-zuzurnc.github.io/Babelion/beta/')
assert(['chromium', 'firefox'].includes(engine), 'engine must be chromium or firefox, not ' + engine)
const url = new URL(address.replace(/\/?$/, '/'))
const type = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')[engine]
const closeLabel = lang => JSON.parse(readFileSync(new URL(`../../client/src/locales/${lang}.json`, import.meta.url), 'utf8')).close
const sizes = [
  ['phone small', 375, 667], ['phone portrait', 390, 844], ['phone landscape', 844, 390],
  ['tablet portrait', 820, 1180], ['tablet landscape', 1180, 820],
  ['tablet landscape', 1024, 768], ['tablet landscape', 960, 600],
  // Check both sides of the switch between the two landscape layouts.
  ['tablet landscape', 1024, 700], ['tablet landscape', 1024, 701],
]
const cases = [
  ...sizes.map(size => ['fr', ...size]),
  ...['en', 'de', 'es', 'it', 'pt'].flatMap(lang => [[lang, 'phone portrait', 390, 844], [lang, 'tablet landscape', 1180, 820]]),
]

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
    // The element a finger meets at the centre of the close button: anything else covers or clips it.
    closeHit: close.contains(document.elementFromPoint(bounds.left + bounds.width / 2, bounds.top + bounds.height / 2)),
    dial: document.querySelector('dialog.phone').classList.contains('dial'),
  }
}

const browser = await type.launch({
  chromium: { executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  // Headless Firefox has no WebGL here: use the X display (Xvfb) when there is one.
  firefox: { headless: !process.env.DISPLAY, firefoxUserPrefs: { 'webgl.force-enabled': true } },
}[engine])
const problems = []
try {
  for (const [lang, kind, width, height] of cases) {
    const name = `${engine} ${lang} ${kind} ${width}×${height}`
    // A fresh context per case: first visit, nothing stored. Firefox refuses isMobile: there it is a touch screen of that size.
    const context = await browser.newContext({ viewport: { width, height }, locale: lang, hasTouch: true, ...engine !== 'firefox' && { isMobile: true } })
    context.setDefaultTimeout(20000)
    const page = await context.newPage()
    page.on('pageerror', error => { throw error })
    await page.goto(url.href)
    await page.tap(`#intro #languages button[data-lang="${lang}"]`)
    // First visit: the comfort panel asks for a reticle.
    await page.waitForSelector('#comfort[open]')
    await page.tap('#shapes button:nth-of-type(2)')
    await page.tap('#continue')
    await page.waitForSelector('#comfort', { state: 'hidden' })
    assert.equal(await page.getAttribute('html', 'lang'), lang)
    assert(await page.evaluate(() => matchMedia('(any-pointer: coarse)').matches), 'touch pointer not emulated')
    await page.waitForFunction(() => document.querySelector('#location').textContent === 'ℵ Aleph · ::')
    await page.tap('#phone')
    await page.waitForSelector('dialog.phone[open]')
    assert.equal(await page.innerText('#close'), closeLabel(lang))
    // Let the opening settle: two frames, and no running animation or transition in the phone.
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
    await page.waitForFunction(() => document.querySelector('dialog.phone').getAnimations({ subtree: true }).every(a => a.playState !== 'running'))

    const m = await page.evaluate(measure)
    const px = r => `${Math.round(r.width)}×${Math.round(r.height)} at ${Math.round(r.left)},${Math.round(r.top)} → ${Math.round(r.right)},${Math.round(r.bottom)}`
    console.log(name)
    console.log(`  page    scroll ${m.page.scrollWidth}×${m.page.scrollHeight} in ${m.page.clientWidth}×${m.page.clientHeight}, offset ${m.page.scrollX},${m.page.scrollY}`)
    console.log(`  phone   ${px(m.dialog)}`)
    console.log(`  shell   ${px(m.shell)}, content ${m.shell.scrollWidth}×${m.shell.scrollHeight} in ${m.shell.clientWidth}×${m.shell.clientHeight}`)
    console.log(`  apps    content ${m.apps.scrollWidth}×${m.apps.scrollHeight} in ${m.apps.clientWidth}×${m.apps.clientHeight}`)
    console.log(`  close   ${px(m.close)}, reachable ${m.closeHit}`)

    const fail = (bad, what) => { if (bad) problems.push(name + ': ' + what) }
    const outside = r => r.left < -1 || r.top < -1 || r.right > m.viewport.width + 1 || r.bottom > m.viewport.height + 1
    fail(m.viewport.width !== width || m.viewport.height !== height, `viewport is ${m.viewport.width}×${m.viewport.height}`)
    fail(m.dial, 'phone did not open on its default view')
    fail(m.page.scrollWidth > m.page.clientWidth + 1 || m.page.scrollHeight > m.page.clientHeight + 1 || m.page.scrollX || m.page.scrollY, 'page scrolls')
    fail(outside(m.shell), 'phone shell leaves the screen')
    fail(m.shell.scrollHeight > m.shell.clientHeight + 1, `phone scrolls vertically by ${m.shell.scrollHeight - m.shell.clientHeight} px`)
    fail(m.shell.scrollWidth > m.shell.clientWidth + 1, `phone scrolls horizontally by ${m.shell.scrollWidth - m.shell.clientWidth} px`)
    fail(m.apps.scrollHeight > m.apps.clientHeight + 1, 'apps clipped')
    fail(outside(m.close), 'close button leaves the screen')
    fail(m.close.width < 44 || m.close.height < 44, 'close button below the 44px touch target')
    fail(!m.closeHit, 'close button is covered or clipped')

    // The close button must put the phone away. A hidden or covered button fails here by timeout; keep the report.
    try {
      await page.tap('#close', { timeout: 5000 })
      await page.waitForSelector('dialog.phone', { state: 'hidden', timeout: 5000 })
    } catch (error) {
      problems.push(name + ': close button did not close the phone (' + error.message.split('\n')[0] + ')')
    }
    await context.close()
  }
} finally {
  await browser.close()
}
assert.deepEqual(problems, [], 'mobile phone layout')
console.log(`${engine}: ${cases.length} touch phone and tablet cases, portrait and landscape, six languages: phone fits without scrolling, close button reachable and closes OK`)
