import assert from 'node:assert/strict'

// Wait for the camera matrices to follow the last move before raycasting.
const rendered = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))

// A far click only walks there: once the clock has run the walk, the target still has not answered, and a second click does.
export async function approach(page, target, idle) {
  await rendered(page)
  await page.clock.pauseAt(await page.evaluate(() => Date.now()) + 100)
  const before = await page.screenshot()
  await target()
  await page.clock.runFor(4000)
  assert(!before.equals(await page.screenshot()), 'a far click walks')
  await idle()
  await page.clock.resume()
  await rendered(page)
  await target()
}

// Fixed-duration movement on the game clock, independent of the test machine's frame rate.
export async function walk(page, metres, key = 'w') {
  await page.locator('canvas.world').focus()
  await page.clock.pauseAt(await page.evaluate(() => Date.now()) + 100)
  await page.keyboard.down('Shift')
  await page.keyboard.down(key)
  await page.clock.runFor(Math.round(metres / 6 * 1000))
  await page.keyboard.up(key)
  await page.keyboard.up('Shift')
  await page.clock.resume()
}

// Keep the benchmark on the real clock. The walk to Origin takes about 43 m at 3 m/s.
export async function enterOrigin(page) {
  await page.keyboard.press('Enter')
  assert.equal(await page.innerText('#location'), 'ℵ Aleph · ::')
  await page.evaluate(async () => {
    let last = await new Promise(requestAnimationFrame)
    for (let elapsed = 0; elapsed < 16000;) {
      const now = await new Promise(requestAnimationFrame)
      elapsed += Math.min(now - last, 50) // Same frame cap as main.ts.
      last = now
    }
  })
  assert.equal(await page.innerText('#location'), 'ℵ Aleph · ::')
  await page.keyboard.press('Enter')
  assert.equal(await page.innerText('#location'), '::1')
}
