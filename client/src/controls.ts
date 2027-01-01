import { islandApothem, basinRadius } from './aleph.ts'
import type { Pose } from './geo.ts'
import { turnScale } from './view.ts'
import { actionFor } from './bindings.ts'

// Atrium map slabs (drawn by atlas.ts): two flat-top hexagons (R 1.5 m) face to face at x = ±2, floating from .45 m.
export const boardSize = { width: 3, height: 1.5 * Math.sqrt(3), depth: .3, y: 1.75, x: 2 }

const walls = Array.from({ length: 6 }, (_, i) => ({
  x: Math.sin(i * Math.PI / 3), z: -Math.cos(i * Math.PI / 3),
}))
const radius = basinRadius + .3
type Point = { x: number, z: number }

// Atrium map slabs: their footprint grown by the avatar radius .3 (the hexagon's widest row, as it floats low).
const atriumHalfX = boardSize.depth / 2 + .3, atriumHalfZ = boardSize.width / 2 + .3

// Push a point out of the nearest side, choosing the side `prev` came from so fast steps never tunnel.
function atriumWalls(point: Point, prev: Point) {
  for (const cx of [-boardSize.x, boardSize.x]) {
    if (Math.abs(point.x - cx) >= atriumHalfX || Math.abs(point.z) >= atriumHalfZ) continue
    const outX = Math.abs(prev.x - cx) >= atriumHalfX, outZ = Math.abs(prev.z) >= atriumHalfZ
    const sx = (outX ? prev.x : point.x) < cx ? -1 : 1, sz = (outZ ? prev.z : point.z) < 0 ? -1 : 1
    const mx = cx + sx * atriumHalfX - point.x, mz = sz * atriumHalfZ - point.z
    if (outX !== outZ ? outX : Math.abs(mx) <= Math.abs(mz)) point.x += mx
    else point.z += mz
  }
}

export function constrain(point: Point, lobby: boolean, zone: string | undefined, prev: Point) {
  if (zone?.startsWith('Couloir')) point.x = Math.max(-2.44, Math.min(2.44, point.x))
  if (zone === 'Atrium') atriumWalls(point, prev)
  if (zone === 'Escalier' || zone === 'Ascenseur') {
    point.x = Math.max(-3.2, Math.min(3.2, point.x))
    point.z = Math.max(4.3, point.z)
  }
  const wallLimit = lobby ? islandApothem - .3 : 7.2
  let nearest: Point | undefined
  let max = wallLimit
  for (const wall of walls) {
    const distance = point.x * wall.x + point.z * wall.z
    if (distance > max) {
      max = distance
      nearest = wall
    }
  }
  if (nearest) {
    // Project onto the finite side so both walls agree at a corner.
    const { x, z } = nearest
    const halfSide = wallLimit / Math.sqrt(3)
    const along = Math.max(-halfSide, Math.min(halfSide, point.z * x - point.x * z))
    point.x = wallLimit * x - along * z
    point.z = wallLimit * z + along * x
  }
  if (!lobby) return
  const distance = Math.hypot(point.x, point.z)
  if (distance < radius) {
    point.x = distance ? point.x * radius / distance : 0
    point.z = distance ? point.z * radius / distance : radius
  }
}

export function controls(canvas: HTMLCanvasElement, interact: (x: number, y: number) => void, back: () => void,
  settings: { x: number, y: number, limit: number, invertX?: boolean, invertY?: boolean } = { x: 100, y: 100, limit: 0 }) {
  const keys = new Map<string, string>()
  function held(action: string) {
    for (const key of keys.values()) if (key === action) return 1
    return 0
  }
  const paused = () => document.querySelector('dialog[open], input:focus, select:focus, textarea:focus, [contenteditable]:focus')
  let target: Point | undefined
  let pointer: PointerEvent | undefined
  let dragging = false
  let dx = 0, dy = 0
  // A mouse drag on a modal's backdrop; `looked` stays set until the next press so its click never picks.
  let look: PointerEvent | undefined
  let looked = false

  function reset(preserveKeys = false) {
    // A dropped touch Run toggle tells its button, so it never stays pressed once running stops.
    if (!preserveKeys && keys.delete('touch:shift')) window.dispatchEvent(new Event('runreset'))
    if (!preserveKeys) keys.clear()
    pointer = target = undefined
    dx = dy = 0
  }

  function press(key: string, down: boolean, source = 'touch:' + key) {
    if (!down) return void keys.delete(source)
    keys.set(source, key)
    if (key !== 'shift') target = undefined
  }

  window.addEventListener('blur', () => {
    look = undefined
    reset()
  })
  window.addEventListener('keydown', event => {
    if (paused() || event.ctrlKey || event.altKey || event.metaKey) return
    const key = actionFor(event.key.toLowerCase())
    if (!key) return
    event.preventDefault()
    press(key, true, event.code || event.key.toLowerCase())
  })
  window.addEventListener('keyup', event => keys.delete(event.code || event.key.toLowerCase()))

  canvas.style.touchAction = 'none'
  canvas.addEventListener('pointerdown', event => {
    if (pointer || (!event.isPrimary && event.pointerType !== 'touch') || event.button !== 0 || paused()) return
    canvas.setPointerCapture(event.pointerId)
    pointer = event
    dragging = false
  })
  canvas.addEventListener('pointermove', event => {
    if (!pointer || pointer.pointerId !== event.pointerId) return
    const x = event.clientX - pointer.clientX, y = event.clientY - pointer.clientY
    if (!dragging && Math.hypot(x, y) < 5) return
    dragging = true
    // A finger looks the way it moves, like the mouse, unless the visitor inverts that touch axis.
    const touch = event.pointerType === 'touch'
    dx += touch && settings.invertX ? -x : x
    dy += touch && settings.invertY ? -y : y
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

  // Looks around with the world's sensitivity and comfort limit, from mouse deltas plus held arrows.
  function turn(pose: Pose, dt: number, arrows: number) {
    const yaw = arrows * dt * 2 - dx * 0.006 * (settings.x / 100)
    const pitch = -dy * 0.006 * (settings.y / 100)
    const scale = turnScale(yaw, pitch, settings.limit, dt)
    pose.yaw += yaw * scale
    pose.pitch = Math.max(-1.45, Math.min(1.45, pose.pitch + pitch * scale))
    dx = dy = 0
  }

  // A mouse dragged across an open modal's backdrop turns the camera; touch, keys and a still click keep their roles.
  function backdrop(dialog: HTMLElement, pick: (x: number, y: number) => void) {
    const outside = (event: MouseEvent) => {
      const box = dialog.getBoundingClientRect()
      return event.target === dialog && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom)
    }
    dialog.addEventListener('pointerdown', event => {
      if (look) return
      looked = false
      if (event.pointerType !== 'mouse' || event.button !== 0 || !outside(event)) return
      dialog.setPointerCapture(event.pointerId)
      look = event
    })
    dialog.addEventListener('pointermove', event => {
      if (look?.pointerId !== event.pointerId) return
      const x = event.clientX - look.clientX, y = event.clientY - look.clientY
      if (!looked && Math.hypot(x, y) < 5) return
      looked = true
      dx += x
      dy += y
      look = event
    })
    const end = (event: PointerEvent) => {
      if (look?.pointerId === event.pointerId) look = undefined
    }
    dialog.addEventListener('pointerup', end)
    dialog.addEventListener('lostpointercapture', end)
    dialog.addEventListener('pointercancel', event => {
      if (look?.pointerId !== event.pointerId) return
      look = undefined
      dx = dy = 0
    })
    dialog.addEventListener('close', () => {
      look = undefined
      dx = dy = 0
    })
    dialog.addEventListener('click', event => {
      if (!looked && outside(event)) pick(event.clientX, event.clientY)
    })
  }

  function step(pose: Pose, dt: number) {
    if (!keys.size && !target && !dx && !dy && !pointer) return
    dt = Math.min(dt, 0.1)
    if (paused()) {
      // Behind a dialog only a backdrop drag turns; nothing walks.
      if (looked) turn(pose, dt, 0)
      return reset()
    }
    turn(pose, dt, held('arrowleft') - held('arrowright'))

    const forward = held('w') - held('s')
    const right = held('d') - held('a')
    const lobby = pose.geo === 0n
    const speed = held('shift') ? 6 : 3
    const before = { x: pose.x, z: pose.z }
    if (forward || right) {
      target = undefined
      const sin = Math.sin(pose.yaw), cos = Math.cos(pose.yaw)
      const stride = speed * dt / Math.hypot(forward, right)
      const x = pose.x, z = pose.z
      pose.x += (right * cos - forward * sin) * stride
      pose.z -= (right * sin + forward * cos) * stride
      if (lobby && (x || z) && Math.hypot(pose.x, pose.z) < radius) {
        // Slide along the tangent without adding speed on glancing impacts.
        const distance = Math.hypot(x, z)
        const correction = (radius - (pose.x * x + pose.z * z) / distance) / distance
        pose.x += x * correction
        pose.z += z * correction
      }
    } else if (target) {
      constrain(target, lobby, pose.zone, pose)
      const x = target.x - pose.x, z = target.z - pose.z
      const distance = Math.hypot(x, z)
      if (distance <= speed * dt) {
        pose.x = target.x
        pose.z = target.z
        target = undefined
      } else {
        const stride = speed * dt / distance
        if (lobby && Math.hypot(pose.x + x * stride, pose.z + z * stride) < radius) {
          // Spend only the remaining stride on the arc after reaching the rim.
          const side = pose.x * z < pose.z * x ? -1 : 1
          const arc = speed * dt - (Math.hypot(pose.x, pose.z) - radius)
          const angle = Math.atan2(pose.z, pose.x) + side * arc / radius
          pose.x = radius * Math.cos(angle)
          pose.z = radius * Math.sin(angle)
        } else {
          pose.x += x * stride
          pose.z += z * stride
        }
      }
    } else return
    constrain(pose, lobby, pose.zone, before)
    // A click target behind a map wall would push forever: stop once the wall absorbs the stride.
    if (target && pose.zone === 'Atrium' && Math.hypot(pose.x - before.x, pose.z - before.z) < .05 * speed * dt) target = undefined
  }

  return { step, walk(x: number, z: number) { target = { x, z } }, reset, press, backdrop }
}
