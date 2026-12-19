import assert from 'node:assert/strict'
import test from 'node:test'
import { controls } from '../src/controls.ts'

function player(geo = 1n, z = 0) {
  const keyboard = new EventTarget()
  Object.assign(globalThis, { window: keyboard, document: { querySelector: () => null } })
  const canvas = new EventTarget() as HTMLCanvasElement
  Object.assign(canvas, { style: {}, setPointerCapture() {} })
  const pose = { geo, x: 0, z, yaw: 0, pitch: 0 }
  const movement = controls(canvas, (x, y) => movement.walk(x, y), () => {})
  return {
    pose,
    step: () => movement.step(pose, 0.1),
    key(key: string, down = true) {
      keyboard.dispatchEvent(Object.assign(new Event(down ? 'keydown' : 'keyup'), { key }))
    },
    click(clientX: number, clientY: number) {
      for (const type of ['pointerdown', 'pointerup']) {
        canvas.dispatchEvent(Object.assign(new Event(type), { clientX, clientY, button: 0, pointerId: 1, isPrimary: true }))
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
