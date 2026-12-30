import assert from 'node:assert/strict'
import test from 'node:test'
import { controls } from '../src/controls.ts'
import { manualHeights, renderHeight, renderSize, turnScale, verticalFov } from '../src/view.ts'

test('auto preserves 68 degrees through 16:9 and bounds ultrawide horizontal FOV', () => {
  for (const aspect of [9 / 16, 1, 16 / 9]) assert.equal(verticalFov(aspect, 0), 68)
  for (const aspect of [21 / 9, 32 / 9]) {
    const horizontal = 360 / Math.PI * Math.atan(aspect * Math.tan(verticalFov(aspect, 0) * Math.PI / 360))
    assert(Math.abs(horizontal - 101) < 1e-10)
    for (const fov of [45, 70, 90]) assert.equal(verticalFov(aspect, fov), fov)
  }
  assert.equal(verticalFov(1, 40), 45)
  assert.equal(verticalFov(1, 99), 90)
})

test('height tiers and explicit resolution are independent of aspect', () => {
  for (const width of [320, 1920]) {
    for (const [height, expected] of [[404, 90], [405, 135], [539, 135], [540, 180]]) {
      assert.equal(renderHeight(width, height, 0), expected)
      for (const manual of [90, 135, 180, 240, 270, 360, 540]) assert.equal(renderHeight(width, height, manual), manual)
      for (const invalid of [1, 100, 720, -90, NaN]) assert.equal(renderHeight(width, height, invalid), expected)
    }
  }
})

test('auto resolution is a whole divisor of the physical pixels, nearest to the tier', () => {
  const key = ({ width, height, scale }: { width: number, height: number, scale: number }) => [width, height, scale]
  assert.deepEqual(key(renderSize(1680, 720, 1, 0)), [420, 180, 4])
  assert.deepEqual(key(renderSize(1536, 640, 1, 0)), [384, 160, 4])
  assert.deepEqual(key(renderSize(840, 360, 1, 0)), [210, 90, 4]) // small box keeps the 90p tier
  assert.deepEqual(key(renderSize(1536, 640, 2, 0)), [438, 182, 3.5]) // DPR 2: 3072×1280 physical, factor 7
  assert.deepEqual(key(renderSize(1000, 600, 1.5, 0)), [300, 180, 5 / 1.5]) // 1500×900 physical, factor 5
  for (const [w, h, dpr] of [[1920, 1080, 1], [1366, 768, 1], [390, 844, 3], [915, 412, 2.625], [3440, 1440, 1.25]]) {
    const { width, height, scale } = renderSize(w, h, dpr, 0)
    const factor = scale * dpr
    assert(Math.abs(factor - Math.round(factor)) < 1e-9 && factor >= 1)
    assert(width * scale <= w + 1e-9 && height * scale <= h + 1e-9) // fits the box
    assert(w - width * scale < 2 * scale + 1e-9 && h - height * scale < 2 * scale + 1e-9) // margin under one step per side
  }
})

test('an explicit resolution keeps its exact height and the box aspect', () => {
  assert.deepEqual(manualHeights, [90, 135, 180, 240, 270, 360, 540])
  for (const pixels of manualHeights) {
    assert.deepEqual(renderSize(1680, 720, 2, pixels), { width: pixels * 7 / 3, height: pixels, scale: 0 })
  }
})

test('a shared degrees-per-second limit respects small turns and zero time', () => {
  assert.equal(turnScale(0, 0, 60, 0), 1)
  assert.equal(turnScale(3, 4, 60, 0), 0)
  assert.equal(turnScale(3, 4, 0, 0.1), 1)
  assert.equal(turnScale(0.01, 0, 60, 0.1), 1)
  assert.equal(turnScale(3, 4, 180, 0.5), Math.PI / 10)
})

test('live sensitivity applies per axis and capped drag discards excess after the frame', () => {
  Object.assign(globalThis, { window: new EventTarget(), document: { querySelector: () => null } })
  const canvas = new EventTarget() as HTMLCanvasElement
  Object.assign(canvas, { style: {}, setPointerCapture() {} })
  const settings = { x: 50, y: 200, limit: 0 }
  const input = controls(canvas, () => {}, () => {}, settings)
  const pose = { x: 0, z: 0, yaw: 0, pitch: 0, geo: 1n }
  function pointer(type: string, clientX: number, clientY: number) {
    canvas.dispatchEvent(Object.assign(new Event(type), { clientX, clientY, isPrimary: true, button: 0, pointerId: 1 }))
  }
  pointer('pointerdown', 0, 0)
  pointer('pointermove', 10, 10)
  input.step(pose, 0.1)
  assert.equal(pose.yaw, -0.03)
  assert.equal(pose.pitch, -0.12)
  settings.limit = 90
  input.press('arrowright', true)
  pointer('pointermove', 110, 110)
  input.step(pose, 0.1)
  const scale = Math.PI / 20 / 1.3
  assert(Math.abs(pose.yaw + 0.03 + 0.5 * scale) < 1e-10)
  assert(Math.abs(pose.pitch + 0.12 + 1.2 * scale) < 1e-10)
  input.press('arrowright', false)
  const before = { ...pose }
  input.step(pose, 0.1)
  assert.deepEqual(pose, before)
})
