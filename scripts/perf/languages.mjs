import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const dist = resolve(process.argv[2] || 'client/dist')
const languages = ['en', 'fr', 'de', 'es', 'it', 'pt']
const messages = Object.fromEntries(languages.map(lang => [
  lang, JSON.parse(readFileSync('client/src/locales/' + lang + '.json', 'utf8')),
]))
const issues = new Set()

function layout() {
  const problems = []
  for (const el of document.querySelectorAll('button, summary, select, .shell, .display, #apps, .rail, nav, #intro, #motto, #notebook, footer')) {
    if (!el.checkVisibility({ visibilityProperty: true }) || el.closest('[inert]')) continue
    const name = el.id || el.textContent.trim().slice(0, 40)
    const bounds = el.getBoundingClientRect()
    if (bounds.left < -1 || bounds.right > innerWidth + 1 || el.scrollWidth > el.clientWidth + 1) {
      problems.push('overflow ' + name)
    }
    if (el.id === 'apps' && el.scrollHeight > el.clientHeight + 1) problems.push('clipped apps')
    if (!el.matches('button, summary, #motto')) continue
    // Nav glyphs sit above labels on tall screens. Measure each text node separately.
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    const range = document.createRange()
    while (walker.nextNode()) {
      if (!walker.currentNode.textContent.trim()) continue
      range.selectNodeContents(walker.currentNode)
      const lines = [...range.getClientRects()].filter(r => r.width > 0)
      if (new Set(lines.map(r => Math.round(r.top))).size > 1) problems.push('wrapped ' + name)
    }
  }
  return problems
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  for (const [width, height] of [[960, 540], [390, 844], [844, 390], [320, 568], [360, 800]]) {
    const page = await browser.newPage({ viewport: { width, height }, locale: 'fr-FR', hasTouch: width < 960, reducedMotion: 'reduce', offline: true })
    page.setDefaultTimeout(12000)
    page.on('pageerror', error => issues.add(error.message))
    await page.route('**/*', route => {
      const url = new URL(route.request().url())
      if (url.origin !== 'http://localhost') return route.abort()
      return route.fulfill({ path: dist + (url.pathname === '/' ? '/index.html' : url.pathname) })
    })
    const check = async lang => {
      await page.evaluate(() => Promise.all([...document.images].map(img => img.decode())))
      for (const problem of await page.evaluate(layout)) issues.add(width + ' ' + lang + ' ' + problem)
    }
    await page.goto('http://localhost/')
    await page.waitForSelector('#intro button[data-lang="fr"]')
    assert.deepEqual(await page.locator('#intro button[data-lang]').evaluateAll(buttons => buttons.map(b => b.dataset.lang).sort()), [...languages].sort())
    assert.equal(await page.innerText('#motto'), messages.en.motto)
    for (const lang of languages) {
      await page.locator('#motto').evaluate((el, text) => { el.textContent = text }, messages[lang].motto)
      await check(lang)
    }
    await page.click('#intro button[data-lang="fr"]')
    await check('fr')
    await page.click('#continue')
    await page.waitForSelector('#location:not(:empty)')
    assert.equal(await page.getAttribute('html', 'lang'), 'fr')
    for (const lang of languages) {
      await page.click('#phone')
      await page.selectOption('#language', lang)
      await page.waitForFunction(lang => document.documentElement.lang === lang && localStorage.getItem('babelion.language') === lang, lang)
      await check(lang)
      await page.click('#settings')
      await check(lang)
      assert.equal(await page.inputValue('#motion'), 'off')
      await page.click('#continue')
      const label = await page.innerText('nav')
      const strings = await page.locator('[data-t]').evaluateAll(nodes => nodes.map(n => [n.dataset.t, n.textContent]))
      for (const [key, text] of strings) assert.equal(text, messages[lang][key], lang + ' ' + key)
      await page.click('#geo')
      await check(lang)
      await page.click('#home')
      await page.locator('#apps details').evaluateAll(details => details.forEach(el => { el.open = true }))
      await check(lang)
      await page.click('[data-target="::1"]')
      await check(lang)
      await page.click('#phone')
      await page.click('#coordinates')
      await page.waitForSelector('#notebook input')
      await check(lang)
      await page.reload()
      await page.waitForSelector('#intro', { state: 'hidden' })
      await page.waitForSelector('#location:not(:empty)')
      await check(lang)
      await page.click('#phone')
      assert.equal(await page.inputValue('#language'), lang)
      assert.equal(await page.innerText('nav'), label)
      await page.click('#close')
    }
    console.log(width, height, 'checked', languages.join(', '))
    if (width === 960) {
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await page.evaluate(() => localStorage.removeItem('babelion.language'))
      await page.reload()
      await page.waitForSelector('[data-lang=fr]:focus')
      await page.keyboard.press('Enter')
      await page.waitForSelector('#motto .noise')
      assert.equal(await page.locator('#motto .noise').evaluate(el => el.clientWidth), width)
      await page.waitForSelector('#location:not(:empty)')
      for (const id of ['phone', 'back', 'lamp']) {
        await page.keyboard.press('Shift+Tab')
        assert.equal(await page.evaluate(() => document.activeElement.id), id)
      }
      await page.keyboard.press('Enter')
      assert.equal(await page.getAttribute('#lamp', 'aria-pressed'), 'true')
      await page.click('#phone')
      await page.click('[data-target="~"]')
      assert.equal(await page.innerText('#message'), messages.fr.wNoRoom)
      // At 960x540 #close can sit below .shell; a large window keeps it inside for the mask checks.
      await page.setViewportSize({ width: 1920, height: 1080 })
      // Let focus-induced scrolling finish before testing the effect, which cancels on scroll.
      await page.focus('#language')
      await page.locator('#language').scrollIntoViewIfNeeded()
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
      await page.keyboard.press('ArrowDown')
      assert.equal(await page.inputValue('#language'), 'de')
      await page.waitForSelector('dialog .noise:visible')
      const masks = await page.evaluate(() => {
        const close = document.querySelector('#close')
        const node = [...close.childNodes].find(n => n.nodeType === Node.TEXT_NODE && n.textContent.trim())
        const range = document.createRange()
        range.selectNodeContents(node)
        const text = range.getBoundingClientRect()
        const copies = [...document.querySelectorAll('dialog > .noise')].filter(el => el.textContent === node.textContent.trim())
        const box = copies[0]?.getBoundingClientRect()
        const closed = [...document.querySelectorAll('details:not([open]) select')]
        const noise = [...document.querySelectorAll('.noise')]
        return {
          muted: close.classList.contains('muted-word'),
          copies: copies.length,
          delta: box ? [box.left - text.left, box.top - text.top, box.width - text.width, box.height - text.height].map(Math.abs) : [],
          closedMuted: closed.filter(el => el.classList.contains('muted-word')).length,
          closedCopies: closed.filter(el => noise.some(n => n.textContent === el.selectedOptions[0]?.text)).length,
        }
      })
      assert(masks.muted && masks.copies === 1 && masks.delta.length === 4 && masks.delta.every(d => d <= 1), JSON.stringify(masks))
      assert(masks.closedMuted === 0 && masks.closedCopies === 0, JSON.stringify(masks))
      assert(await page.locator('.noise').evaluateAll(nodes => nodes.length > 0 && nodes.every(el => getComputedStyle(el).backgroundColor === 'rgba(0, 0, 0, 0)')))
      await page.waitForSelector('.noise', { state: 'detached' })
      assert.equal(await page.innerText('#message'), messages.de.wNoRoom)
      assert(await page.locator('#language').evaluate(el => el === document.activeElement))
      assert.equal(await page.getAttribute('html', 'lang'), 'de')
      await page.reload()
      await page.waitForSelector('#motto')
      assert.equal(await page.innerText('#motto'), messages.de.motto)
      await page.waitForSelector('#motto .noise')
      assert.equal(await page.locator('#motto .noise').evaluate(el => el.clientWidth), 1920)
      await page.waitForSelector('#location:not(:empty)')
      assert.equal(await page.getAttribute('html', 'lang'), 'de')
    }
    await page.close()
  }
  assert.deepEqual([...issues], [])
} finally {
  await browser.close()
}
