import assert from 'node:assert/strict'
import test from 'node:test'
import { controls } from '../src/controls.ts'

function player(geo = 1n, z = 0) {
  const keyboard = new EventTarget()
  const ui = { open: false, returns: 0, captured: 0 }
  Object.assign(globalThis, { window: keyboard, document: { querySelector: (selector: string) => {
    assert.ok(selector)
    return ui.open
  } } })
  const canvas = new EventTarget() as HTMLCanvasElement
  Object.assign(canvas, { style: {}, setPointerCapture(id: number) { ui.captured = id } })
  const pose = { geo, x: 0, z, yaw: 0, pitch: 0 }
  const movement = controls(canvas, (x, y) => movement.walk(x, y), () => ui.returns++)
  function pointer(type: string, clientX = 0, clientY = 0, options = {}) {
    return canvas.dispatchEvent(Object.assign(new Event(type, { cancelable: true }),
      { clientX, clientY, button: 0, pointerId: 1, isPrimary: true }, options))
  }
  return {
    pose, ui, keyboard, canvas,
    step: (dt = 0.1) => movement.step(pose, dt),
    pointer,
    key(key: string, down = true) {
      return keyboard.dispatchEvent(Object.assign(new Event(down ? 'keydown' : 'keyup', { cancelable: true }), { key }))
    },
    click(clientX: number, clientY: number) {
      for (const type of ['pointerdown', 'pointerup']) {
        pointer(type, clientX, clientY)
      }
    },
  }
}

test('running and ground clicks stop at all six walls and corners', () => {
  for (let i = 0; i < 12; i++) {
    const yaw = i * Math.PI / 6
    const x = -Math.sin(yaw), z = -Math.cos(yaw)
    const limit = i % 2 ? 7.2 / Math.cos(Math.PI / 6) : 7.2
    for (const keyboard of [true, false]) {
      const { pose, key, click, step } = player()
      pose.yaw = yaw
      if (keyboard) {
        key('Shift')
        key('w')
      } else click(x * 9, z * 9)
      for (let frame = 0; frame < 40; frame++) step()
      assert.ok(Math.hypot(pose.x - x * limit, pose.z - z * limit) < 1e-9)
    }
  }
})

test('manual AZERTY movement cancels a click and normalizes diagonal speed', () => {
  const { pose, key, click, step } = player()
  click(5, 0)
  step()
  const start = pose.x
  assert.ok(start > 0)
  key('z')
  key('q')
  step()
  assert.ok(pose.x < start && pose.z < 0)
  assert.ok(Math.abs(Math.hypot(pose.x - start, pose.z) - 0.3) < 1e-9)
  key('z', false)
  key('q', false)
  const stopped = { ...pose }
  step()
  assert.deepEqual(pose, stopped)
})

test('only the lobby blocks keyboard movement through the fountain', () => {
  for (const geo of [0n, 1n]) {
    const { pose, key, step } = player(geo, 3)
    key('ArrowUp')
    for (let frame = 0; frame < 10; frame++) step()
    assert.ok(Math.abs(pose.z - (geo === 0n ? 1.65 : 0)) < 1e-9)
  }
})

test('a ground click across the fountain reaches the target without jumping or clipping', () => {
  const { pose, click, step } = player(0n, 1.8)
  click(0, -4)
  for (let frame = 0; frame < 50; frame++) {
    const { x, z } = pose
    step()
    assert.ok(Math.hypot(pose.x - x, pose.z - z) <= 0.3 + 1e-9)
    assert.ok(Math.hypot(pose.x, pose.z) >= 1.65 - 1e-9)
  }
  assert.equal(pose.x, 0)
  assert.equal(pose.z, -4)
})

test('grazing the fountain cannot accelerate a running step', () => {
  const { pose, key, step } = player(0n, 1.65)
  pose.yaw = 1.2
  key('Shift')
  key('w')
  step()
  assert.ok(Math.hypot(pose.x, pose.z - 1.65) <= 0.6 + 1e-9)
  assert.ok(Math.hypot(pose.x, pose.z) >= 1.65 - 1e-9)
})

test('drag starts at five pixels, accumulates motion and clamps pitch without walking', () => {
  const { pointer, step, pose, canvas, ui } = player()
  assert.equal(canvas.style.touchAction, 'none')
  pointer('pointermove', 40, 50)
  pointer('pointerdown', 10, 20)
  assert.equal(ui.captured, 1)
  pointer('pointermove', 11, 22)
  step()
  assert.equal(pose.yaw, 0)
  pointer('pointermove', 13, 24)
  step()
  assert.ok(Math.abs(pose.yaw + 0.018) < 1e-9)
  pointer('pointermove', 15, 25)
  pointer('pointerup', 15, 25)
  step()
  assert.ok(Math.abs(pose.yaw + 0.03) < 1e-9)
  assert.equal(pose.pitch, -0.03)
  assert.equal(pose.x, 0)
  pointer('lostpointercapture')
  pointer('pointerdown')
  pointer('pointermove', 0, 400)
  step()
  assert.equal(pose.pitch, -1.45)
  pointer('pointermove', 0, -400)
  pointer('pointerup')
  step()
  assert.equal(pose.pitch, 1.45)
})

test('secondary pointers and cancelled gestures cannot move the player', () => {
  const { pointer, step, pose } = player()
  for (const options of [{ isPrimary: false }, { button: 2 }]) {
    pointer('pointerdown', 1, 1, options)
    pointer('pointerup', 1, 1, options)
    step()
    assert.equal(pose.x, 0)
  }
  pointer('pointerdown')
  pointer('lostpointercapture')
  pointer('pointerup', 1)
  step()
  assert.equal(pose.x, 0)
  pointer('pointerdown')
  for (const event of ['pointermove', 'pointerup', 'lostpointercapture']) {
    pointer(event, 50, 20, { pointerId: 2 })
  }
  pointer('pointermove', 10)
  pointer('pointerup', 10)
  step()
  assert.equal(pose.yaw, -0.06)
  assert.equal(pose.x, 0)
})

test('modal input, shortcuts and losing focus release world controls', () => {
  const { ui, keyboard, key, pointer, step, pose } = player()
  assert.equal(pointer('contextmenu'), false)
  assert.equal(ui.returns, 1)
  assert.equal(key('w'), false)
  ui.open = true
  step()
  pointer('contextmenu')
  assert.equal(ui.returns, 1)
  pointer('pointerdown')
  key('a')
  ui.open = false
  pointer('pointerup', 3)
  step()
  assert.equal(pose.x, 0)
  assert.equal(pose.z, 0)
  pointer('pointerdown')
  ui.open = true
  pointer('pointerup', 3)
  ui.open = false
  for (const modifier of ['altKey', 'metaKey', 'ctrlKey']) {
    keyboard.dispatchEvent(Object.assign(new Event('keydown'), { key: 'w', [modifier]: true }))
  }
  step()
  assert.equal(pose.x, 0)
  assert.equal(pose.z, 0)
  key('w')
  keyboard.dispatchEvent(new Event('blur'))
  step()
  assert.equal(pose.z, 0)
})

test('turns, strafing and backwards motion respect frame time and heading', () => {
  const { key, step, pose } = player()
  key('ArrowLeft')
  step(1)
  assert.equal(pose.yaw, 0.2)
  key('ArrowLeft', false)
  key('ArrowRight')
  step(0.05)
  assert.equal(pose.yaw, 0.1)
  key('ArrowRight', false)
  pose.yaw = Math.PI / 2
  for (const [name, sign] of [['d', -1], ['a', 1]] as const) {
    key(name)
    step()
    assert.ok(Math.abs(pose.x) < 1e-9 && Math.abs(pose.z - sign * 0.3) < 1e-9)
    key(name, false)
    pose.z = 0
  }
  for (const name of ['s', 'ArrowDown']) {
    key(name)
    step()
    key(name, false)
  }
  assert.ok(Math.abs(pose.x - 0.6) < 1e-9)
})

test('Shift speeds up automatic walking and turning cancels it', () => {
  const { click, key, step, pose } = player()
  click(5, 0)
  key('Shift')
  key('End')
  key('Delete')
  step()
  assert.ok(Math.abs(pose.x - 0.6) < 1e-9)
  key('ArrowRight')
  step()
  assert.ok(Math.abs(pose.x - 0.6) < 1e-9)
})

test('clicks inside the fountain stop at its rim and detours take the nearer side', () => {
  for (const side of [-1, 1]) {
    const { pose, click, step } = player(0n, 2)
    click(0, 0)
    for (let i = 0; i < 4; i++) step()
    assert.equal(pose.z, 1.65)
    click(side, -4)
    step()
    assert.ok(pose.x * side > 0)
  }
})

test('the fountain also blocks a sideways approach and off-center clicks', () => {
  const { pose, key, step, click } = player(0n)
  pose.x = 2.1
  key('a')
  step()
  assert.ok(Math.abs(pose.x - 1.8) < 1e-9)
  step()
  assert.ok(Math.abs(pose.x - 1.65) < 1e-9)
  key('a', false)
  click(0.3, 0.4)
  for (let i = 0; i < 20; i++) step()
  assert.ok(Math.abs(pose.x - 0.99) < 1e-9)
  assert.ok(Math.abs(pose.z - 1.32) < 1e-9)
})

test('a glancing impact slides along the tangent from the east', () => {
  const { pose, step, key } = player(0n)
  pose.x = 1.65
  key('a')
  key('w')
  step()
  assert.ok(Math.abs(pose.x - 1.65) < 1e-9)
  assert.ok(Math.abs(pose.z + 0.3 / Math.SQRT2) < 1e-9)
})
