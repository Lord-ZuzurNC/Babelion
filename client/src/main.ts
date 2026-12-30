import { comfort, setupComfort } from './comfort.ts'
import { verticalFov, renderSize } from './view.ts'
import './comfort.css'
import { guardian } from './guardian.ts'
import { setupGuide } from './guide.ts'
import { guidedExit, type Action } from './tour.ts'
import { t, onLanguage } from './i18n.ts'
import { page } from './notebook.ts'
import { recent, roomAddress } from './places.ts'
import { setupJump } from './jump.ts'
import { bookHand } from './hands.ts'
import { setupLamp } from './lamp.ts'
import { setupPhone } from './phone.ts'
import { alephScale } from './aleph.ts'
import { setupTouch } from './touch.ts'
import { setupBindings } from './bindings.ts'
import { alephDoor, alephDoorStop, approach, roomDoorStop, within } from './reach.ts'
import { Box3, type Intersection, PerspectiveCamera, Raycaster, Vector2, Vector3, WebGLRenderer } from 'three'
import { changeFloor, level, destination, exits, threshold, type Exit } from './circulation.ts'
import { formatGeo, parseGeo, randomGeo, travel, type Pose, type State } from './geo.ts'
import { createScene } from './scene.ts'
import { constrain, controls } from './controls.ts'
import { setupAtlas } from './atlas.ts'
import './atlas.css'
import { setupExit } from './exit.ts'
import { setupPortability } from './portability.ts'
import { takeArrival } from './save.ts'

const canvas = document.querySelector<HTMLCanvasElement>('canvas.world')!
const dialog = document.querySelector<HTMLDialogElement>('dialog.phone')!
const input = document.querySelector<HTMLInputElement>('#geo')!
const status = document.querySelector('#status')!
const message = document.querySelector('#message')!
const location = document.querySelector('#location')!
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const jump = setupJump(canvas, dialog, reducedMotion)
type Values = Parameters<typeof t>[1]
// Keep each shown message's key so a language change retranslates it.
const said = new Map<Element, { key: string, values: Values, text: string }>()
function say(el: Element, key?: string, values?: Values) {
  const text = key ? t(key, values) : ''
  el.textContent = text
  if (key) said.set(el, { key, values, text })
  else said.delete(el)
}
const failure = document.querySelector<HTMLDialogElement>('#failure')!
const retry = document.querySelector<HTMLButtonElement>('#retry')!
document.querySelector<HTMLButtonElement>('#stay')!.onclick = () => failure.close()
function failed(key: string, again: () => void) {
  movement.reset()
  say(document.querySelector('#problem')!, key)
  retry.onclick = () => {
    failure.close()
    again()
  }
  failure.showModal()
}
const renderer = new WebGLRenderer({ canvas })
const camera = new PerspectiveCamera(68, 1, 0.05, 32 * alephScale)
const { scene: lobby, animate } = createScene(true)
const { mesh: keeper, update: poseKeeper } = guardian(lobby)
const { scene: room, configure, bookAt, masonry, slab } = createScene(false)
let displayed = 0n, displayedZone: string | undefined
const monolith = lobby.getObjectByName('monolith')!
lobby.updateMatrixWorld(true)
// The keeper's world box hides signs behind it, gaps between book and arm included.
// It follows each new pose; the seat itself never moves.
const keeperBox = new Box3().setFromObject(keeper)
const keeperAt = keeper.getWorldPosition(new Vector3())
const arrival = { geo: 0n, x: -2.8 * alephScale, z: 6.4 * alephScale, yaw: -0.14, pitch: .14 }
let state: State = { current: { ...arrival }, last: null }
let scene = lobby

let pendingFrames = 1
const lamp = setupLamp(room, () => { pendingFrames ||= 1 })
function resize() {
  pendingFrames ||= 1
  const { clientWidth, clientHeight } = canvas // the box follows the viewport; only its padding changes below
  const { width, height, scale } = renderSize(clientWidth, clientHeight, devicePixelRatio, comfort.pixels)
  camera.aspect = width / height
  camera.fov = verticalFov(camera.aspect, comfort.fov)
  camera.updateProjectionMatrix()
  renderer.setSize(width, height, false)
  // Centre the buffer on whole device pixels; the leftover is a margin of under one pixel step per side.
  const left = scale ? (clientWidth - width * scale) / 2 : 0
  const top = scale ? (clientHeight - height * scale) / 2 : 0
  canvas.style.padding = scale ? `${top}px ${left}px` : ''
  atlas.resize(left, top, clientWidth - 2 * left, clientHeight - 2 * top)
}
const settings = setupComfort(resize)
window.addEventListener('resize', resize)
canvas.addEventListener('webglcontextrestored', resize)

const shaft = document.querySelector<HTMLElement>('#shaft')!
const up = document.querySelector<HTMLButtonElement>('#up')!
const down = document.querySelector<HTMLButtonElement>('#down')!
const panel = document.querySelector<HTMLButtonElement>('#panel')!
const lift = document.querySelector<HTMLDialogElement>('#lift')!
const keys = Array.from('0123456789ABCDEF', digit => {
  const button = document.createElement('button')
  button.textContent = digit
  button.onclick = () => ride(BigInt('0x' + digit))
  lift.querySelector('div')!.append(button)
  return button
})
document.querySelector<HTMLButtonElement>('#cancel')!.onclick = () => lift.close()
panel.onclick = () => {
  movement.reset()
  lift.showModal()
}
up.onclick = () => ride(level(state.current.geo) + 1n)
down.onclick = () => ride(level(state.current.geo) - 1n)

const zones: Record<string, string> = {
  Ascenseur: 'wLift', Escalier: 'wStairs', Atrium: 'wAtrium',
  Couloir: 'wHall', Carrefour: 'wJunction',
}
function zoneName(zone: string) {
  const [name, wing] = zone.split(' ')
  return t(zones[name], { wing })
}

function describe() {
  const { geo, zone } = state.current
  const n = level(geo)
  shaft.hidden = zone !== 'Ascenseur' && zone !== 'Escalier'
  panel.hidden = zone !== 'Ascenseur'
  up.hidden = down.hidden = zone !== 'Escalier'
  up.disabled = n === 15n
  down.disabled = n === 0n
  if (!panel.hidden) keys.forEach((button, i) => { button.disabled = BigInt(i) === n })
  location.textContent = zone ? t('wFloor', { zone: zoneName(zone), floor: n.toString(16).toUpperCase() })
    : geo === 0n ? 'ℵ Aleph · ::' : formatGeo(geo)
  if (scene === room) {
    for (const { door, label } of labels) {
      if (door.parent !== room) continue
      const side = door.userData.door
      const next = exits(geo, zone).get(side)?.to
      door.visible = next !== undefined
      door.layers.set(door.visible ? 0 : 1)
      if (next === undefined) continue
      if (typeof next === 'string') label.textContent = zoneName(next)
      else label.textContent = t(zone ? 'wRoom' : door.userData.label) + ' · ' + next.toString(16)
    }
  }
  atlas.sync()
}

function error(key: string) {
  say(dialog.open ? message : status, key)
}

function go(address: string, source: Action = 'arrive') {
  if (exit.active) return
  if (source === 'dial' && /^[Øø]::$/.test(address)) return document.querySelector('dialog[open]:not(.phone)') ? undefined : exit.ask()
  const parsed = parseGeo(address)
  if (source === 'dial' && guide.active === 'dial' && parsed?.kind !== 'geo' && address !== '*' && address !== '~') return error('gTip')
  if (parsed?.kind === 'path') return error('wAtlas')
  let target: bigint | '~' | undefined = address === '~' ? '~' : parsed?.geo
  if (address === '*') {
    try {
      target = randomGeo()
    } catch {
      return failed('wDraw', () => go(address))
    }
  }
  if (target === undefined) return error('wInvalid')
  if (target === '~' && !state.last) return error('wNoRoom')
  arrive(target, address === '*' ? 'chance' : 'geo', address === '*' ? 'random' : source)
}

let riding: ((now: number) => void) | undefined
function ride(target: bigint) {
  const from = state.current
  const to = changeFloor(from, target)
  if (to === from || riding) return
  lift.close()
  movement.reset()
  const stairs = from.zone === 'Escalier'
  const start = performance.now()
  const origin = level(from.geo)
  const delta = Number(target - origin)
  const duration = stairs ? 3400 : 650 + Math.abs(delta) * 210
  const reduced = reducedMotion.matches || comfort.motion === 'off'
  shaft.hidden = true
  say(status, 'wToFloor', { floor: target.toString(16).toUpperCase() })
  for (const { label } of labels) label.hidden = true
  if (stairs) Object.assign(to, { x: 0, z: 5.5, yaw: 0, pitch: 0 })
  const side = delta * 2.5
  const points = [[from.x, 0, from.z], [-side, 0, 4], [-side, 4 * delta, -4.6],
    [side, 4 * delta, -4.6], [side, 8 * delta, 4], [0, 8 * delta, 5.5]]
  let offset = 0
  atlas.place()
  riding = now => {
    const t = reduced ? 1 : Math.max(0, (now - start) / duration)
    if (t >= 1) {
      riding = undefined
      arrive(to)
      return
    }
    const progress = t * t * (3 - 2 * t)
    if (stairs) {
      const p = progress * 5
      const i = Math.min(4, Math.floor(p))
      camera.position.fromArray(points[i]).lerp(point.fromArray(points[i + 1]), p - i)
      camera.position.y += 1.65
      camera.rotation.set(-.16, -Math.PI * delta * Math.max(0, Math.min(1, p - 2, 5 - p)), 0, 'YXZ')
    } else {
      const step = Math.round(progress * delta)
      if (step !== offset) {
        offset = step
        configure(changeFloor(from, origin + BigInt(step)).geo, from.zone)
      }
      masonry.position.y = (offset - progress * delta) * 8
    }
    renderer.render(room, camera)
  }
}

type Effect = 'chance' | 'geo'
let reveal: Effect | undefined
function stopJump() {
  reveal = undefined
  jump.stop()
}
window.addEventListener('pointerdown', stopJump, true)
window.addEventListener('keydown', stopJump, true)
reducedMotion.addEventListener('change', stopJump)
function arrive(target: Pose | bigint | '~' | Exit, effect?: Effect, source: Action = 'arrive', walking = false) {
  stopJump()
  const next = typeof target === 'object'
    ? { current: 'geo' in target ? target : destination(state.current.geo, target), last: { ...state.current } }
    : travel(state, target)
  const { geo, zone } = next.current
  const animateJump = effect && !reducedMotion.matches && comfort.motion !== 'off'
  if (animateJump) {
    renderer.render(scene, camera)
    jump.capture()
  }
  if (geo === 0n) next.current = { ...arrival }
  else if (displayed !== geo || displayedZone !== zone) {
    try {
      configure(geo, zone)
    } catch {
      return failed('wFailed', () => arrive(target, effect, source))
    }
    displayedZone = zone
    displayed = geo
  }
  if (riding) displayedZone = undefined
  riding = undefined
  putBack()
  // WebKit can present the previous scene when drawing stops on the first new frame.
  pendingFrames = 2
  const previous = state.current.zone
  state = next
  const address = roomAddress(state.current)
  if (address) void page('recent', entries => recent(entries, address))
  scene = geo === 0n ? lobby : room
  if (animateJump) {
    reveal = effect
    if (dialog.open) {
      dialog.classList.add('depart')
      dialog.inert = true
    }
  }
  movement.reset(walking)
  dialog.close()
  canvas.focus()
  describe()
  guide.act(source, previous)
}

const lampButton = document.querySelector<HTMLButtonElement>('#lamp')!
const book = document.querySelector<HTMLButtonElement>('#book')!
const take = document.querySelector<HTMLButtonElement>('#take')!
let held: number | undefined
function describeBook() {
  take.textContent = t(held ? 'wPut' : 'wBook')
  if (held) book.textContent = t('wHeld', { volume: held })
}
function putBack() {
  if (held) guide.act('put')
  say(status)
  book.hidden = true
  held = undefined
  describeBook()
  lampButton.disabled = false
  say(message)
}
book.onclick = putBack
function hand(phone: boolean) {
  return bookHand(phone, lampButton.ariaPressed === 'true')
}
function hold(volume?: number) {
  const side = hand(dialog.open)
  if (!side) return error('wBusy')
  if (!volume) return error('wAim')
  held = volume
  guide.act('take')
  describeBook()
  book.classList.toggle('left', side === 'left')
  book.hidden = false
  lampButton.disabled = dialog.open
  if (dialog.open) say(message, 'wLeft', { volume })
}
function reach(x: number, y: number) {
  ray.setFromCamera(screen.set(x, y), camera)
  const hit = ray.intersectObjects(room.children)[0]
  const volume = hit && bookAt(hit)
  if (!volume || within(state.current, hit.point)) return hold(volume)
  // Out of reach: put the phone away and walk now, so no walk waits for a later close.
  const stop = approach(state.current, hit.point, clamp)
  if (!stop) return hold()
  dialog.close()
  movement.walk(stop.x, stop.z)
}
take.onclick = () => book.hidden ? reach(0, 0) : putBack()
// A still click on the phone's backdrop: the visible held book goes back first, so the shelf behind it is never taken.
function pick(x: number, y: number) {
  const { left, right, top, bottom } = book.getBoundingClientRect()
  if (!book.hidden && x >= left && x <= right && y >= top && y <= bottom) return putBack()
  if (scene === room && !state.current.zone && x < dialog.getBoundingClientRect().left) {
    reach(2 * x / canvas.clientWidth - 1, 1 - 2 * y / canvas.clientHeight)
  }
}
dialog.onclose = () => {
  book.classList.remove('left')
  lampButton.disabled = false
}
const ray = new Raycaster()
const screen = new Vector2()
const hits: Intersection[] = []
function interact(x: number, y: number) {
  ray.setFromCamera(screen.set(2 * x / canvas.clientWidth - 1, 1 - 2 * y / canvas.clientHeight), camera)
  if (riding || exit.active) return
  const hit = ray.intersectObjects(scene.children)[0]
  if (!hit) return
  const { door, floor, quit } = hit.object.userData
  if (floor) return movement.walk(hit.point.x, hit.point.z)
  const { geo, zone } = state.current
  const portal = scene === lobby && door !== undefined
  const path = scene === room && door !== undefined ? exits(geo, zone).get(door) : undefined
  const stairs = zone === 'Escalier' && hit.point.z < 4 && Math.abs(hit.point.x) < 3.8
  const volume = door === undefined && zone !== 'Escalier' && zone !== 'Ascenseur' ? bookAt(hit) : undefined
  const act = hit.object === keeper ? () => guide.talkToGuide()
    : quit ? exit.ask
    : atlas.boards.some(board => board === hit.object) ? () => atlas.openFull()
    : portal ? () => {
      const target = ['::1', '*', null, null, null, '~'][door]
      if (target) go(target)
      else error('wClosed')
    }
    : path ? () => arrive(path)
    : stairs ? () => (hit.point.x < 0 ? up : down).click()
    : zone === 'Ascenseur' && hit.object === slab ? () => panel.click()
    : volume ? () => hold(volume)
    : undefined
  if (!act) return // scenery
  // The flight answers from its foot, which the landing (z >= 4.3) reaches.
  const goal = stairs ? { x: hit.point.x, z: 4 } : hit.object === keeper ? keeperAt : hit.point
  if (portal ? alephDoor(state.current, door) : within(state.current, goal)) return act()
  // Beyond arm's length: walk into reach and stop there; only a new click acts.
  const stop = portal ? alephDoorStop(door) : path ? roomDoorStop(door) : approach(state.current, goal, clamp)
  if (stop) movement.walk(stop.x, stop.z)
}
const clamp = (point: { x: number, z: number }) => constrain(point, scene === lobby, state.current.zone, state.current)

function back() {
  if (dialog.open) dialog.close()
  else if (scene === room) go('::')
  else openPhone()
}
const movement = controls(canvas, interact, back, comfort)
movement.backdrop(dialog, pick)
const exit = setupExit(() => scene === lobby, () => {
  stopJump()
  movement.reset()
  dialog.close()
  atlas.place()
  // The lamp is already off: draw the room once more so the dark frame is not stale.
  if (scene === room) renderer.render(room, camera)
})
setupBindings(document.querySelector('#keys')!)
setupTouch(movement.press)

let updateRoute = true
const guide = setupGuide(() => state.current, openPhone, () => {
  updateRoute = true
  pendingFrames ||= 1
})
const wake = setupPhone(dialog, input, go, (address, removed) => {
  if (address === 'b::') guide.act(removed ? 'remove' : 'save')
})
function openPhone() {
  stopJump()
  if (riding || exit.active) return
  say(status)
  if (!book.hidden && !hand(true)) return error('wFree')
  take.hidden = scene === lobby || !!state.current.zone
  if (!book.hidden) {
    book.classList.add('left')
    lampButton.disabled = true
  }
  movement.reset()
  say(message)
  input.value = ''
  wake(location.textContent!, state.current)
  void guide.checkFavorite()
}
document.querySelector('#back')!.addEventListener('click', back)
const phoneButton = document.querySelector<HTMLButtonElement>('#phone')!
document.querySelector('#quit')!.addEventListener('click', exit.ask)
phoneButton.addEventListener('click', openPhone)
document.querySelector('#close')!.addEventListener('click', () => dialog.close())
input.form!.onsubmit = event => {
  event.preventDefault()
  go(input.value, 'dial')
}
for (const button of document.querySelectorAll<HTMLButtonElement>('[data-target]')) {
  button.onclick = () => go(button.dataset.target!)
}
window.addEventListener('keydown', event => {
  if (settings.open || document.querySelector('dialog[open]') || riding || exit.active || event.repeat || event.ctrlKey || event.altKey || event.metaKey) return
  const world = document.activeElement === document.body || document.activeElement === canvas
  if (!shaft.hidden && !up.hidden && event.key === 'PageUp') up.click()
  else if (!shaft.hidden && !up.hidden && event.key === 'PageDown') down.click()
  else if (!shaft.hidden && !panel.hidden && event.key === 'Enter' && document.activeElement === canvas && Math.cos(state.current.yaw) > 0) {
    event.preventDefault()
    panel.click()
  } else if (world && event.key === 'Tab' && event.shiftKey) {
    event.preventDefault()
    phoneButton.focus()
  } else if (event.key === 'Escape' || (event.key === 'Tab' && world)) {
    event.preventDefault()
    openPhone()
  } else if (event.key === 'Enter' && world) {
    interact(canvas.clientWidth / 2, canvas.clientHeight / 2)
  }
})

const labels = [...lobby.children, ...room.children].filter(object => object.userData.label).map(door => {
  const label = document.createElement('span')
  label.className = 'sign'
  document.body.append(label)
  return { door, label }
})
const atlas = setupAtlas(() => state.current, () => guide.act('map'), zoneName)
room.add(...atlas.boards)
resize()
function refreshLanguage() {
  for (const { door, label } of labels) {
    if (door.parent === lobby) label.textContent = t(door.userData.label)
  }
  describe()
  describeBook()
  document.querySelector('#here')!.textContent = location.textContent
  for (const [el, { key, values, text }] of said) {
    // Text cleared or replaced elsewhere (e.g. the phone's dial) is no longer ours to restore.
    if (el.textContent === text) say(el, key, values)
    else said.delete(el)
  }
}
onLanguage(refreshLanguage)
refreshLanguage()
const point = new Vector3()
setupPortability(() => state.current)
// An imported save reloads the app: resume where the save was made.
const restored = takeArrival()
if (restored) {
  arrive(restored)
  state.last = null // Aleph, left a moment ago, is not a room to recall
}

let previous = performance.now()
renderer.setAnimationLoop(now => {
  if (riding) {
    previous = now
    riding(now)
    return
  }
  if (exit.active) {
    previous = now
    // Once ended (or in a room, already repainted dark by begin) nothing is left to draw.
    if (exit.tick(now) === 1 || scene !== lobby) return
    const animated = animate!(now)
    if (animated || pendingFrames) {
      if (pendingFrames) pendingFrames--
      renderer.render(scene, camera)
    }
    return
  }
  let pose = state.current
  const { x, z } = pose
  movement.step(pose, Math.min(0.05, (now - previous) / 1000)) // behind the phone, only a backdrop drag turns
  previous = now
  if (scene === room && (pose.x !== x || pose.z !== z) && pose.x ** 2 + pose.z ** 2 >= 49) {
    const path = threshold(pose)
    if (path) {
      arrive(path, undefined, 'arrive', true)
      pose = state.current
    }
  }
  const animated = scene === lobby && animate!(now)
  const posed = scene === lobby &&
    poseKeeper(now, within(pose, keeperAt), guide.talking, reducedMotion.matches ? 'off' : comfort.motion)
  if (posed) keeperBox.copy(keeper.boundingBox!).applyMatrix4(keeper.matrixWorld)
  if (!pendingFrames && !animated && !posed && camera.position.x === pose.x && camera.position.z === pose.z &&
      camera.rotation.y === pose.yaw && camera.rotation.x === pose.pitch) {
    return
  }
  if (pendingFrames) pendingFrames--
  camera.position.set(pose.x, 1.65, pose.z)
  camera.rotation.set(pose.pitch, pose.yaw, 0, 'YXZ')
  if (scene === room) lamp(pose.x, pose.z)
  renderer.render(scene, camera)
  atlas.place(scene === room ? camera : undefined)
  if (reveal) {
    jump.play(reveal === 'chance' ? pose.geo : undefined)
    reveal = undefined
  }
  if (updateRoute) {
    updateRoute = false
    const routes = scene === room && guide.active ? exits(pose.geo, pose.zone) : undefined
    for (const { door, label } of labels) {
      const side = door.userData.door
      const next = routes?.get(side)?.to
      label.classList.toggle('guided', door.parent === scene &&
        guidedExit(guide.active, pose.zone, side, next, guide.entry))
    }
  }
  let direction = ''
  if (scene === lobby && !guide.talk.hidden) {
    point.copy(keeperAt)
    const near = within(pose, point)
    point.project(camera)
    guide.talk.style.visibility = near && Math.abs(point.x) <= 1 && Math.abs(point.z) <= 1 ? '' : 'hidden'
    guide.talk.style.left = `clamp(106px, ${(point.x + 1) * 50}%, 100% - 106px)`
  }
  for (const { door, label } of labels) {
    if (door.parent !== scene || !door.visible) {
      if (!label.hidden) label.hidden = true
      continue
    }
    door.getWorldPosition(point)
    point.y -= .95 * scene.scale.y
    point.project(camera)
    let hidden = Math.abs(point.z) > 1 || Math.abs(point.x) > .95 || Math.abs(point.y) > .9
    if (!hidden && (scene === lobby || pose.zone === 'Atrium')) {
      ray.setFromCamera(screen.set(point.x, point.y), camera)
      hidden = scene === lobby
        ? ray.ray.intersectsBox(keeperBox) || ray.intersectObject(monolith, true, hits).length > 0
        : ray.intersectObjects(atlas.boards, false, hits).length > 0
      hits.length = 0
    }
    if (label.hidden !== hidden) label.hidden = hidden
    if (guide.active && label.classList.contains('guided')) {
      if (!hidden) direction = 'visible'
      else if (!direction) direction = (point.z > 1 ? -point.x : point.x) < 0 ? '←' : '→'
    }
    if (!hidden) {
      label.style.left = (point.x + 1) * 50 + '%'
      label.style.top = (1 - point.y) * 50 + '%'
    }
  }
  if (direction === 'visible') direction = ''
  if (guide.hint.dataset.direction !== direction) guide.hint.dataset.direction = direction
})
