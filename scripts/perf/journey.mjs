import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const dist = resolve(process.argv[2] || 'client/dist')
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
  await page.route('**/*', route => {
    const path = new URL(route.request().url()).pathname
    return path === '/' || /^\/assets\/[\w.-]+$/.test(path)
      ? route.fulfill({ path: dist + (path === '/' ? '/index.html' : path) }) : route.abort()
  })
  await page.addInitScript(() => {
    localStorage.setItem('babelion.language', 'fr')
    const proto = WebGL2RenderingContext.prototype
    const update = proto.bufferSubData
    window.uploads = 0
    proto.bufferSubData = function (target, offset, data, start = 0, length = 0) {
      window.uploads += (length || data.length - start) * data.BYTES_PER_ELEMENT
      return update.apply(this, arguments)
    }
  })
  await page.goto('http://localhost/')
  await page.click('#continue')
  await page.waitForSelector('.sign:visible')
  await page.waitForSelector('#location:not(:empty)')
  const session = await page.context().newCDPSession(page)
  async function heap() {
    await session.send('HeapProfiler.collectGarbage')
    return session.send('Runtime.getHeapUsage')
  }
  const trip = count => page.evaluate(async count => {
    const click = selector => document.querySelector(selector).click()
    const frame = () => new Promise(requestAnimationFrame)
    const samples = []
    for (let i = 0; i < count; i++) {
      const start = performance.now()
      click('#back')
      await frame()
      if (document.querySelector('#location').textContent !== 'ℵ Aleph · ::') throw Error('Aleph')
      click('#phone')
      click('[data-target="~"]')
      await frame()
      if (document.querySelector('#location').textContent !== '::1') throw Error('Recall')
      samples.push(performance.now() - start)
    }
    return samples
  }, count)
  await page.keyboard.press('Enter')
  assert.equal(await page.innerText('#location'), '::1')
  await trip(10)
  const before = await heap()
  const samples = await trip(100)
  const after = await heap()
  const uploads = await page.evaluate(async () => {
    const bytes = []
    for (const geo of ['::2', '::1']) {
      window.uploads = 0
      document.querySelector('#phone').click()
      const input = document.querySelector('dialog input')
      input.value = geo
      input.form.requestSubmit()
      await new Promise(requestAnimationFrame)
      if (document.querySelector('#location').textContent !== geo) throw Error(geo)
      bytes.push(window.uploads)
    }
    return bytes
  })
  assert(uploads.every(n => n > 0))
  function summarize(times) {
    const total = times.reduce((a, b) => a + b)
    times.sort((a, b) => a - b)
    return { total, ms: [50, 95, 99].map(p => times[Math.ceil(times.length * p / 100) - 1]) }
  }
  await page.keyboard.down('z')
  const intervals = await page.evaluate(async () => {
    const times = []
    let last = await new Promise(requestAnimationFrame)
    for (let i = 0; i < 120; i++) {
      const now = await new Promise(requestAnimationFrame)
      times.push(now - last)
      last = now
    }
    return times
  })
  await page.keyboard.up('z')
  console.log({ before, after, trips: summarize(samples), uploads, walk: summarize(intervals) })
  // Regression probe: standing still in Aleph, door signs should not keep flipping `hidden`.
  // No threshold on purpose, so the same script can be compared against older builds.
  assert.match(await page.innerText('#location'), /^::[12]$/)
  const signs = await page.evaluate(async () => {
    const frame = () => new Promise(requestAnimationFrame)
    document.querySelector('#back').click()
    await frame()
    if (document.querySelector('#location').textContent !== 'ℵ Aleph · ::') throw Error('Aleph')
    // Pin the fountain value so its auto sequence cannot vary between runs; absent on older builds.
    const sample = document.querySelector('#sample')
    if (sample) {
      sample.value = '0'
      sample.dispatchEvent(new Event('change'))
    }
    for (let i = 0; i < 30; i++) await frame()
    let mutations = 0
    const count = records => { mutations += records.filter(record => record.target.matches('.sign')).length }
    const observer = new MutationObserver(count)
    observer.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['hidden'] })
    for (let i = 0; i < 120; i++) await frame()
    count(observer.takeRecords())
    observer.disconnect()
    return { mutations, visible: document.querySelectorAll('.sign:not([hidden])').length }
  })
  console.log({ signs })
  assert(signs.visible > 0)
} finally {
  await browser.close()
}
