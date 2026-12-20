import { alephScale } from './aleph.ts'
import { setupTouch } from './touch.ts'
import { setupBindings } from './bindings.ts'
import { PerspectiveCamera, Raycaster, Vector2, Vector3, WebGLRenderer } from 'three'
import { adjacent, formatGeo, parseGeo, randomGeo, travel, type State } from './geo.ts'
import { createScene } from './scene.ts'
import { controls } from './controls.ts'

const canvas = document.querySelector('canvas')!
const dialog = document.querySelector('dialog')!
const input = document.querySelector('input')!
const status = document.querySelector('#status')!
const message = document.querySelector('#message')!
const location = document.querySelector('#location')!
const renderer = new WebGLRenderer({ canvas })
const camera = new PerspectiveCamera(68, 1, 0.05, 32 * alephScale)
const { scene: lobby, animate } = createScene(true)
const { scene: room, configure } = createScene(false)
let displayed = 0n
const monolith = lobby.getObjectByName('monolith')!
const arrival = { geo: 0n, x: -2.8 * alephScale, z: 6.4 * alephScale, yaw: -0.14, pitch: .14 }
let state: State = { current: { ...arrival }, last: null }
let scene = lobby

let dirty = true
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

function describe() {
  location.textContent = state.current.geo === 0n ? 'ℵ Aleph · ::' : formatGeo(state.current.geo)
  status.textContent = ''
  document.querySelector<HTMLElement>('#counter')!.hidden = scene !== lobby
  if (scene === room) {
    for (const { door, label } of labels) {
      if (door.parent !== room) continue
      const next = adjacent(state.current.geo, door.userData.door === 2)
      label.textContent = next === 0n ? 'ℵ Aleph' : door.userData.label + ' · ' + (next & 15n).toString(16)
    }
  }
}

function error(text: string) {
  (dialog.open ? message : status).textContent = text
}

function go(address: string) {
  const parsed = parseGeo(address)
  if (parsed?.kind === 'path') return error('Chemin d’atlas. Ajoutez :: pour voyager.')
  const target = address === '*' ? randomGeo() : address === '~' ? '~' : parsed?.geo
  if (target === undefined) return error('Adresse GEO invalide.')
  if (target === '~' && !state.last) return error('Aucune salle mémorisée.')
  arrive(target)
}

function arrive(target: bigint | '~') {
  dirty = true
  state = travel(state, target)
  scene = state.current.geo === 0n ? lobby : room
  if (scene === lobby) state.current = { ...arrival }
  else if (displayed !== state.current.geo) {
    configure(state.current.geo)
    displayed = state.current.geo
  }
  movement.reset()
  dialog.close()
  canvas.focus()
  describe()
}

const ray = new Raycaster()
const screen = new Vector2()
function interact(x: number, y: number) {
  ray.setFromCamera(screen.set(2 * x / canvas.clientWidth - 1, 1 - 2 * y / canvas.clientHeight), camera)
  const hit = ray.intersectObjects(scene.children)[0]
  if (!hit) return
  const { door, floor } = hit.object.userData
  if (floor) return movement.walk(hit.point.x, hit.point.z)
  if (door === undefined) return
  if (scene === room) {
    const forward = door === 2
    arrive(adjacent(state.current.geo, forward))
    if (scene === room) {
      // Start inside the reciprocal arch, facing into the new room.
      const yaw = forward ? 0 : Math.PI / 3
      Object.assign(state.current, { x: 5.5 * Math.sin(yaw), z: 5.5 * Math.cos(yaw), yaw })
    }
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

function openPhone() {
  movement.reset()
  message.textContent = ''
  input.value = ''
  dialog.showModal()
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
  if (dialog.open || event.repeat || event.ctrlKey || event.altKey || event.metaKey) return
  if (event.key === 'Tab' || event.key === 'Escape') {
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
  const pose = state.current
  if (!dialog.open) movement.step(pose, Math.min(0.05, (now - previous) / 1000))
  previous = now
  const animated = scene === lobby && animate!(now)
  if (!dirty && camera.position.x === pose.x && camera.position.z === pose.z &&
      camera.rotation.y === pose.yaw && camera.rotation.x === pose.pitch) {
    if (animated) renderer.render(scene, camera)
    return
  }
  dirty = false
  camera.position.set(pose.x, 1.65, pose.z)
  camera.rotation.set(pose.pitch, pose.yaw, 0, 'YXZ')
  renderer.render(scene, camera)
  for (const { door, label } of labels) {
    if (door.parent !== scene) {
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
