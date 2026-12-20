import { page } from './notebook.ts'
import { recent, roomAddress } from './places.ts'
import { setupJump } from './jump.ts'
import { bookHand } from './hands.ts'
import { setupLamp } from './lamp.ts'
import { setupPhone } from './phone.ts'
import { alephScale } from './aleph.ts'
import { setupTouch } from './touch.ts'
import { setupBindings } from './bindings.ts'
import { PerspectiveCamera, Raycaster, Vector2, Vector3, WebGLRenderer } from 'three'
import { changeFloor, level, destination, exits, threshold, type Exit } from './circulation.ts'
import { formatGeo, parseGeo, randomGeo, travel, type Pose, type State } from './geo.ts'
import { createScene } from './scene.ts'
import { controls } from './controls.ts'

const canvas = document.querySelector('canvas')!
const dialog = document.querySelector('dialog')!
const input = document.querySelector('input')!
const status = document.querySelector('#status')!
const message = document.querySelector('#message')!
const location = document.querySelector('#location')!
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const jump = setupJump(canvas, dialog, reducedMotion)
const failure = document.querySelector<HTMLDialogElement>('#failure')!
const retry = document.querySelector<HTMLButtonElement>('#retry')!
document.querySelector<HTMLButtonElement>('#stay')!.onclick = () => failure.close()
function failed(text: string, again: () => void) {
  movement.reset()
  document.querySelector('#problem')!.textContent = text
  retry.onclick = () => {
    failure.close()
    again()
  }
  failure.showModal()
}
const renderer = new WebGLRenderer({ canvas })
const camera = new PerspectiveCamera(68, 1, 0.05, 32 * alephScale)
const { scene: lobby, animate } = createScene(true)
const { scene: room, configure, bookAt, masonry, slab } = createScene(false)
let displayed = 0n, displayedZone: string | undefined
const monolith = lobby.getObjectByName('monolith')!
const arrival = { geo: 0n, x: -2.8 * alephScale, z: 6.4 * alephScale, yaw: -0.14, pitch: .14 }
let state: State = { current: { ...arrival }, last: null }
let scene = lobby

let dirty = true
const lamp = setupLamp(room, () => { dirty = true })
function resize() {
  dirty = true
  const aspect = canvas.clientWidth / canvas.clientHeight
  camera.aspect = aspect
  camera.updateProjectionMatrix()
  renderer.setSize(Math.round(90 * aspect), 90, false)
}
resize()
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

function describe() {
  const { geo, zone } = state.current
  const n = level(geo)
  shaft.hidden = zone !== 'Ascenseur' && zone !== 'Escalier'
  panel.hidden = zone !== 'Ascenseur'
  up.hidden = down.hidden = zone !== 'Escalier'
  up.disabled = n === 15n
  down.disabled = n === 0n
  if (!panel.hidden) keys.forEach((button, i) => { button.disabled = BigInt(i) === n })
  location.textContent = zone ? zone + ' · Étage ' + n.toString(16).toUpperCase()
    : geo === 0n ? 'ℵ Aleph · ::' : formatGeo(geo)
  status.textContent = ''
  document.querySelector<HTMLElement>('#counter')!.hidden = scene !== lobby
  if (scene === room) {
    for (const { door, label } of labels) {
      if (door.parent !== room) continue
      const side = door.userData.door
      const next = exits(geo, zone).get(side)?.to
      door.visible = next !== undefined
      door.layers.set(door.visible ? 0 : 1)
      if (next === undefined) continue
      if (typeof next === 'string') label.textContent = next
      else label.textContent = (zone ? 'Salle' : door.userData.label) + ' · ' + next.toString(16)
    }
  }
}

function error(text: string) {
  (dialog.open ? message : status).textContent = text
}

function go(address: string) {
  const parsed = parseGeo(address)
  if (parsed?.kind === 'path') return error('Chemin d’atlas. Ajoutez :: pour voyager.')
  let target: bigint | '~' | undefined = address === '~' ? '~' : parsed?.geo
  if (address === '*') {
    try {
      target = randomGeo()
    } catch {
      return failed('Tirage indisponible. Vous restez sur place.', () => go(address))
    }
  }
  if (target === undefined) return error('Adresse GEO invalide.')
  if (target === '~' && !state.last) return error('Aucune salle mémorisée.')
  arrive(target, address === '*' ? 'chance' : 'geo')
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
  const reduced = reducedMotion.matches
  shaft.hidden = true
  status.textContent = 'Vers l’étage ' + target.toString(16).toUpperCase()
  for (const { label } of labels) label.hidden = true
  if (stairs) Object.assign(to, { x: 0, z: 5.5, yaw: 0, pitch: 0 })
  const side = delta * 2.5
  const points = [[from.x, 0, from.z], [-side, 0, 4], [-side, 4 * delta, -4.6],
    [side, 4 * delta, -4.6], [side, 8 * delta, 4], [0, 8 * delta, 5.5]]
  let offset = 0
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
function arrive(target: Pose | bigint | '~' | Exit, effect?: Effect) {
  stopJump()
  const next = typeof target === 'object'
    ? { current: 'geo' in target ? target : destination(state.current.geo, target), last: { ...state.current } }
    : travel(state, target)
  const { geo, zone } = next.current
  const animateJump = effect && !reducedMotion.matches
  if (animateJump) {
    renderer.render(scene, camera)
    jump.capture()
  }
  if (geo === 0n) next.current = { ...arrival }
  else if (displayed !== geo || displayedZone !== zone) {
    try {
      configure(geo, zone)
    } catch {
      return failed('Impossible de préparer la destination. Position conservée.', () => arrive(target, effect))
    }
    displayedZone = zone
    displayed = geo
  }
  if (riding) displayedZone = undefined
  riding = undefined
  putBack()
  dirty = true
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
  movement.reset()
  dialog.close()
  canvas.focus()
  describe()
}

const lampButton = document.querySelector<HTMLButtonElement>('#lamp')!
const book = document.querySelector<HTMLButtonElement>('#book')!
const take = document.querySelector<HTMLButtonElement>('#take')!
function putBack() {
  status.textContent = ''
  book.hidden = true
  take.textContent = 'Livre'
  lampButton.disabled = false
  message.textContent = ''
}
book.onclick = putBack
function hand(phone: boolean) {
  return bookHand(phone, lampButton.ariaPressed === 'true')
}
function hold(volume?: number) {
  const side = hand(dialog.open)
  if (!side) return error('Mains occupées. Rangez la lampe ou le téléphone.')
  if (!volume) return error('Visez une reliure ou touchez un livre à gauche du téléphone.')
  book.textContent = 'Volume ' + volume + ' · Reposer'
  book.classList.toggle('left', side === 'left')
  book.hidden = false
  lampButton.disabled = dialog.open
  take.textContent = 'Reposer'
  if (dialog.open) message.textContent = 'Volume ' + volume + ' en main gauche.'
}
function reach(x: number, y: number) {
  ray.setFromCamera(screen.set(x, y), camera)
  const hit = ray.intersectObjects(room.children)[0]
  hold(hit && bookAt(hit))
}
take.onclick = () => book.hidden ? reach(0, 0) : putBack()
dialog.onclick = event => {
  if (event.target === dialog && scene === room && !state.current.zone && event.clientX < dialog.getBoundingClientRect().left) {
    reach(2 * event.clientX / canvas.clientWidth - 1, 1 - 2 * event.clientY / canvas.clientHeight)
  }
}
dialog.onclose = () => {
  book.classList.remove('left')
  lampButton.disabled = false
}
const ray = new Raycaster()
const screen = new Vector2()
function interact(x: number, y: number) {
  ray.setFromCamera(screen.set(2 * x / canvas.clientWidth - 1, 1 - 2 * y / canvas.clientHeight), camera)
  if (riding) return
  const hit = ray.intersectObjects(scene.children)[0]
  if (!hit) return
  const { door, floor } = hit.object.userData
  if (floor) return movement.walk(hit.point.x, hit.point.z)
  if (door === undefined) {
    if (state.current.zone === 'Ascenseur') {
      if (hit.object === slab) panel.click()
      return
    }
    if (state.current.zone === 'Escalier') {
      if (hit.point.z < 4 && Math.abs(hit.point.x) < 3.8) (hit.point.x < 0 ? up : down).click()
      return
    }
    const volume = bookAt(hit)
    if (volume) hold(volume)
    return
  }
  if (scene === room) {
    const path = exits(state.current.geo, state.current.zone).get(door)
    if (!path) return
    arrive(path)
    return
  }
  const target = ['::1', '*', null, null, null, '~'][door]
  if (target) go(target)
  else error('Porte indisponible dans Genesis.')
}

function back() {
  if (dialog.open) dialog.close()
  else if (scene === room) go('::')
  else openPhone()
}
const movement = controls(canvas, interact, back)
setupBindings(document.querySelector('#keys')!)
setupTouch(movement.press)

const wake = setupPhone(dialog, input, go)
function openPhone() {
  stopJump()
  if (riding) return
  status.textContent = ''
  if (!book.hidden && !hand(true)) return error('Reposez le livre ou rangez la lampe.')
  take.hidden = scene === lobby || !!state.current.zone
  if (!book.hidden) {
    book.classList.add('left')
    lampButton.disabled = true
  }
  movement.reset()
  message.textContent = ''
  input.value = ''
  wake(location.textContent!, state.current)
}
document.querySelector('#back')!.addEventListener('click', back)
document.querySelector('#phone')!.addEventListener('click', openPhone)
document.querySelector('#close')!.addEventListener('click', () => dialog.close())
document.querySelector('form')!.onsubmit = event => {
  event.preventDefault()
  go(input.value)
}
for (const button of document.querySelectorAll<HTMLButtonElement>('[data-target]')) {
  button.onclick = () => go(button.dataset.target!)
}
window.addEventListener('keydown', event => {
  if (failure.open || dialog.open || lift.open || riding || event.repeat || event.ctrlKey || event.altKey || event.metaKey) return
  if (!shaft.hidden && !up.hidden && event.key === 'PageUp') up.click()
  else if (!shaft.hidden && !up.hidden && event.key === 'PageDown') down.click()
  else if (!shaft.hidden && !panel.hidden && event.key === 'Enter' && document.activeElement === canvas && Math.cos(state.current.yaw) > 0) {
    event.preventDefault()
    panel.click()
  } else if (event.key === 'Tab' || event.key === 'Escape') {
    event.preventDefault()
    openPhone()
  } else if (event.key === 'Enter' && (document.activeElement === document.body || document.activeElement === canvas)) {
    interact(canvas.clientWidth / 2, canvas.clientHeight / 2)
  }
})

const labels = [...lobby.children, ...room.children].filter(object => object.userData.label).map(door => {
  const label = document.createElement('span')
  label.className = 'sign'
  label.textContent = door.userData.label
  document.body.append(label)
  return { door, label }
})
describe()
const point = new Vector3()

let previous = performance.now()
renderer.setAnimationLoop(now => {
  if (riding) {
    previous = now
    riding(now)
    return
  }
  let pose = state.current
  const { x, z } = pose
  if (!dialog.open) movement.step(pose, Math.min(0.05, (now - previous) / 1000))
  previous = now
  if (scene === room && (pose.x !== x || pose.z !== z) && pose.x ** 2 + pose.z ** 2 >= 49) {
    const path = threshold(pose)
    if (path) {
      arrive(path)
      pose = state.current
    }
  }
  const animated = scene === lobby && animate!(now)
  if (!dirty && !animated && camera.position.x === pose.x && camera.position.z === pose.z &&
      camera.rotation.y === pose.yaw && camera.rotation.x === pose.pitch) {
    return
  }
  dirty = false
  camera.position.set(pose.x, 1.65, pose.z)
  camera.rotation.set(pose.pitch, pose.yaw, 0, 'YXZ')
  if (scene === room) lamp(pose.x, pose.z)
  renderer.render(scene, camera)
  if (reveal) {
    jump.play(reveal === 'chance' ? pose.geo : undefined)
    reveal = undefined
  }
  for (const { door, label } of labels) {
    if (door.parent !== scene || !door.visible) {
      label.hidden = true
      continue
    }
    door.getWorldPosition(point)
    point.y -= .95 * scene.scale.y
    point.project(camera)
    label.hidden = Math.abs(point.z) > 1 || Math.abs(point.x) > .95 || Math.abs(point.y) > .9
    if (!label.hidden && scene === lobby) {
      ray.setFromCamera(screen.set(point.x, point.y), camera)
      label.hidden = ray.intersectObject(monolith).length > 0
    }
    if (!label.hidden) {
      label.style.left = (point.x + 1) * 50 + '%'
      label.style.top = (1 - point.y) * 50 + '%'
    }
  }
})
