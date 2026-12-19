import type { Pose } from './geo.ts'

const walls = Array.from({ length: 6 }, (_, i) => ({
  x: Math.sin(i * Math.PI / 3), z: -Math.cos(i * Math.PI / 3),
}))
const radius = 1.4
type Point = { x: number, z: number }

function constrain(point: Point, lobby: boolean) {
  for (const { x, z } of walls) {
    const excess = Math.max(0, point.x * x + point.z * z - 7.7)
    point.x -= excess * x
    point.z -= excess * z
  }
  const distance = Math.hypot(point.x, point.z)
  if (lobby && distance < radius) {
    point.x = distance ? point.x * radius / distance : 0
    point.z = distance ? point.z * radius / distance : radius
  }
}

export function controls(canvas: HTMLCanvasElement, interact: (x: number, y: number) => void, back: () => void) {
  const keys = new Set<string>()
  const held = (...names: string[]) => Number(names.some(name => keys.has(name)))
  const paused = () => document.querySelector('dialog[open], input:focus, textarea:focus, [contenteditable]:focus')
  let target: Point | undefined
  let pointer: PointerEvent | undefined
  let dragging = false
  let dx = 0, dy = 0

  function reset() {
    keys.clear()
    pointer = target = undefined
    dx = dy = 0
  }

  window.addEventListener('blur', reset)
  window.addEventListener('keydown', event => {
    if (paused() || event.ctrlKey || event.altKey || event.metaKey) return
    const key = event.key.toLowerCase()
    if (!/^(w|a|s|d|z|q|shift|arrow(up|down|left|right))$/.test(key)) return
    event.preventDefault()
    keys.add(key)
    if (key !== 'shift') target = undefined
  })
  window.addEventListener('keyup', event => keys.delete(event.key.toLowerCase()))

  canvas.style.touchAction = 'none'
  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || paused()) return
    canvas.setPointerCapture(event.pointerId)
    pointer = event
    dragging = false
  })
  canvas.addEventListener('pointermove', event => {
    if (!pointer || pointer.pointerId !== event.pointerId) return
    const x = event.clientX - pointer.clientX, y = event.clientY - pointer.clientY
    if (!dragging && Math.hypot(x, y) < 5) return
    dragging = true
    dx += x
    dy += y
    pointer = event
  })
  canvas.addEventListener('pointerup', event => {
    if (pointer?.pointerId !== event.pointerId) return
    pointer = undefined
    if (!dragging && !paused()) interact(event.clientX, event.clientY)
  })
  canvas.addEventListener('lostpointercapture', event => {
    if (pointer?.pointerId === event.pointerId) pointer = undefined
  })
  canvas.addEventListener('contextmenu', event => {
    event.preventDefault()
    if (!paused()) back()
  })

  function step(pose: Pose, dt: number) {
    if (!keys.size && !target && !dx && !dy && !pointer) return
    if (paused()) return reset()
    dt = Math.min(dt, 0.1)
    pose.yaw += (held('arrowleft') - held('arrowright')) * dt * 2 - dx * 0.006
    pose.pitch = Math.max(-1.45, Math.min(1.45, pose.pitch - dy * 0.006))
    dx = dy = 0

    const forward = held('w', 'z', 'arrowup') - held('s', 'arrowdown')
    const right = held('d') - held('a', 'q')
    const lobby = pose.geo === 0n
    const speed = held('shift') ? 6 : 3
    if (forward || right) {
      target = undefined
      const sin = Math.sin(pose.yaw), cos = Math.cos(pose.yaw)
      const stride = speed * dt / Math.hypot(forward, right)
      pose.x += (right * cos - forward * sin) * stride
      pose.z -= (right * sin + forward * cos) * stride
    } else if (target) {
      constrain(target, lobby)
      const x = target.x - pose.x, z = target.z - pose.z
      const distance = Math.hypot(x, z)
      if (distance <= speed * dt) {
        pose.x = target.x
        pose.z = target.z
        target = undefined
      } else {
        const stride = speed * dt / distance
        if (lobby && Math.hypot(pose.x + x * stride, pose.z + z * stride) < radius) {
          // Follow the shorter arc until a straight step clears the fountain.
          const side = pose.x * z < pose.z * x ? -1 : 1
          const angle = Math.atan2(pose.z, pose.x) + side * speed * dt / radius
          pose.x = radius * Math.cos(angle)
          pose.z = radius * Math.sin(angle)
        } else {
          pose.x += x * stride
          pose.z += z * stride
        }
      }
    } else return
    constrain(pose, lobby)
  }

  return { step, walk(x: number, z: number) { target = { x, z } }, reset }
}
