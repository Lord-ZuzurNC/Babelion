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
} finally {
  await browser.close()
}
