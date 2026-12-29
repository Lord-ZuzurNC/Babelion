import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'

// Atrium hex plans: 15 rooms on ::1 (no room 0), 16 on a regular floor, same vector near and far, readable at an angle,
// clicks open the map, signs behind stay hidden. Rooms are wallSvg's 24-unit glyphs.
const PLAN = '.plans svg', ROOM = 'text[font-size="24"]'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const dist = resolve(process.argv[2] || 'client/dist')
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })

// Fresh page arriving in the Atrium of a floor; once loaded, time only moves through page.clock.runFor.
async function visit(geo) {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 }, offline: true })
  page.setDefaultTimeout(12000)
  page.on('pageerror', error => { throw error })
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    assert.equal(url.origin, 'http://localhost')
    return route.fulfill({ path: dist + (url.pathname === '/' ? '/index.html' : url.pathname) })
  })
  // Save arrival: door side 3, at (0, 5.5), facing the centre.
  await page.addInitScript(geo => {
    localStorage.setItem('babelion.language', 'fr')
    localStorage.setItem('babelion.comfort', JSON.stringify({ shape: 'None', motion: 'off' }))
    localStorage.setItem('babelion.arrival', JSON.stringify({ geo, zone: 'Atrium' }))
  }, geo)
  await page.clock.install()
  await page.goto('http://localhost/')
  await page.waitForFunction(() => /Atrium/.test(document.querySelector('#location').textContent))
  await page.clock.pauseAt(await page.evaluate(() => Date.now()) + 1000)
  await page.evaluate(() => document.querySelector('canvas.world').focus())
  await page.clock.runFor(50)
  return page
}

const rendered = page => page.clock.runFor(50)
const hold = async (page, key, ms) => { await page.keyboard.down(key); await page.clock.runFor(ms); await page.keyboard.up(key); await rendered(page) }
const shot = async (page, name) => {
  if (process.env.HEX_SHOTS) await page.screenshot({ path: resolve(process.env.HEX_SHOTS, name + '.png') })
}
// Walk to the centre (3 m/s), turn 90° right (0.006 rad/px) to face the +x plan.
async function faceBoard(page) {
  await hold(page, 'w', 1830)
  await page.mouse.move(300, 270)
  await page.mouse.down()
  await page.mouse.move(562, 270, { steps: 5 })
  await page.mouse.up()
}

// Each visible plan: its markup, screen box and room boxes; signs still shown.
const look = page => page.evaluate(([PLAN, ROOM]) => {
  const box = el => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height } }
  const seen = el => el.checkVisibility() && box(el).w > 0 && box(el).h > 0
  const plans = [...document.querySelectorAll(PLAN)].filter(seen).map(svg => ({
    markup: svg.innerHTML, box: box(svg), raster: !!svg.querySelector('image, canvas'),
    rooms: [...svg.querySelectorAll(ROOM)].filter(seen).map(box)
  }))
  const signs = [...document.querySelectorAll('.sign')].filter(seen).map(el => [el.textContent, box(el)])
  return { plans, signs }
}, [PLAN, ROOM])

try {
  const page = await visit('::1')

  const check = async place => {
    await rendered(page)
    const view = await look(page)
    assert(view.plans.length, 'no plan visible ' + place)
    for (const plan of view.plans) {
      assert.equal(plan.rooms.length, 15, 'rooms ' + place)
      assert(!plan.raster, 'raster inside the plan ' + place)
      // A sign whose centre falls on a room is behind the plan and must be hidden.
      for (const [text, s] of view.signs) {
        const cx = s.x + s.w / 2, cy = s.y + s.h / 2
        assert(!plan.rooms.some(r => cx > r.x && cx < r.x + r.w && cy > r.y && cy < r.y + r.h), `sign ${text} over the plan ${place}`)
      }
    }
    await shot(page, place)
    return view
  }

  assert.equal((await check('angle')).plans.length, 2, 'angled view shows both plans')

  // Face the +x plan, then step close and back away.
  await faceBoard(page)
  await hold(page, 'w', 300)
  const near = await check('near')
  await hold(page, 's', 600)
  const far = await check('far')
  assert.equal(near.plans.length, 1, 'frontal view shows one plan')
  assert.equal(far.plans[0].markup, near.plans[0].markup, 'plan markup changes with distance')
  assert(far.plans[0].box.w < near.plans[0].box.w * .8, 'far plan not smaller: positioning failed')

  // A click at the plan centre goes through to the board and opens the full map (near, rooms can sit off screen).
  const clickCentre = async place => {
    const { box } = (await look(page)).plans[0]
    const x = box.x + box.w / 2, y = box.y + box.h / 2
    assert(x > 0 && x < 960 && y > 0 && y < 540, 'plan centre off screen ' + place)
    await page.mouse.click(x, y)
    if (place === 'far') {
      assert(!await page.isVisible('dialog.atlas.full[open]'), 'plan beyond reach')
      return
    }
    await page.waitForSelector('dialog.atlas.full[open]')
    await page.click('dialog.atlas.full button')
    assert(!await page.isVisible('dialog.atlas.full'), 'full map left open ' + place)
    await page.evaluate(() => document.querySelector('canvas.world').focus())
  }
  await clickCentre('far')
  await hold(page, 'w', 600)
  await clickCentre('near')

  // Regular floor 0x10 (canonical form of formatGeo(16n); '::10' is invalid).
  const REGULAR = '::1.0'
  const regular = await visit(REGULAR)
  const { plans } = await look(regular)
  assert(plans.length, 'no plan visible on ' + REGULAR)
  for (const plan of plans) assert.equal(plan.rooms.length, 16, 'rooms on ' + REGULAR)
  // Distant frontal view: back from the centre until the camera is 3.2 m from the board face (x = 1.845).
  await faceBoard(regular)
  await hold(regular, 's', Math.round((3.2 - 1.845) / 3 * 1000))
  const front = await look(regular)
  assert.equal(front.plans.length, 1, 'frontal view shows one plan on ' + REGULAR)
  assert.equal(front.plans[0].rooms.length, 16, 'frontal rooms on ' + REGULAR)
  await shot(regular, 'regular-far')
  console.log(`Offline atrium hex plans: 15 rooms on ::1, 16 on ${REGULAR}, same vector near and far, angle, occlusion, clicks and regular frontal OK`)
} finally {
  await browser.close()
}
