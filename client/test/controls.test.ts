import { setLanguage } from '../src/i18n.ts'
import assert from 'node:assert/strict'
import test from 'node:test'
import { controls } from '../src/controls.ts'
import { setupBindings } from '../src/bindings.ts'

function player(geo = 1n, z = 0, settings?: Parameters<typeof controls>[3]) {
  const keyboard = new EventTarget()
  const ui = { open: false, returns: 0, captured: 0 }
  Object.assign(globalThis, { window: keyboard, document: { querySelector: (selector: string) => {
    assert.equal(selector, 'dialog[open], input:focus, select:focus, textarea:focus, [contenteditable]:focus')
    return ui.open
  } } })
  const canvas = new EventTarget() as HTMLCanvasElement
  Object.assign(canvas, { style: {}, setPointerCapture(id: number) { ui.captured = id } })
  const pose = { geo, x: 0, z, yaw: 0, pitch: 0 }
  const movement = controls(canvas, (x, y) => movement.walk(x, y), () => ui.returns++, settings)
  function pointer(type: string, clientX = 0, clientY = 0, options = {}) {
    return canvas.dispatchEvent(Object.assign(new Event(type, { cancelable: true }),
      { clientX, clientY, button: 0, pointerId: 1, isPrimary: true }, options))
  }
  return {
    pose, ui, keyboard, canvas, press: movement.press, reset: movement.reset, backdrop: movement.backdrop,
    step: (dt = 0.1) => movement.step(pose, dt),
    pointer,
    key(key: string, down = true, code = '') {
      return keyboard.dispatchEvent(Object.assign(new Event(down ? 'keydown' : 'keyup', { cancelable: true }), { key, code }))
    },
    click(clientX: number, clientY: number) {
      for (const type of ['pointerdown', 'pointerup']) {
        pointer(type, clientX, clientY)
      }
    },
  }
}

test('touch and keyboard releases are independent, including aliases and both shift keys', () => {
  const { key, press, pose, step, reset, click } = player()
  click(5, 0)
  press('w', true)
  key('w')
  key('w', false)
  step()
  assert.ok(Math.abs(pose.z + 0.3) < 1e-9)
  key('z')
  key('w')
  press('w', false)
  key('z', false)
  key('Shift', true, 'ShiftLeft')
  key('Shift', true, 'ShiftRight')
  key('Shift', false, 'ShiftLeft')
  step()
  assert.ok(Math.abs(pose.z + 0.9) < 1e-9)
  key('Shift', false, 'ShiftRight')
  key('w', false)
  step()
  assert.equal(pose.x, 0)
  press('d', true)
  reset()
  step()
  assert.equal(pose.x, 0)
  press('a', true)
  step()
  assert.ok(Math.abs(pose.x + 0.3) < 1e-9)
})

test('a second finger can look while walking, without stealing an active canvas drag', () => {
  const { pointer, press, step, pose, ui } = player()
  const finger = { pointerId: 2, pointerType: 'touch', isPrimary: false }
  press('w', true)
  pointer('pointerdown', 0, 0, finger)
  pointer('pointerdown', 50, 0, { ...finger, pointerId: 3 })
  assert.equal(ui.captured, 2)
  pointer('pointermove', 10, 0, finger)
  pointer('pointerup', 10, 0, finger)
  step()
  assert.equal(pose.yaw, -0.06)
  assert.ok(pose.z < 0)
})

test('the phone validates, saves and resets bindings independently of the touch pad and arrows', () => {
  setLanguage('fr')
  const { key, press, step, pose } = player()
  let saved: string | null = null
  const storage = {
    getItem: (name: string) => name === 'babelion.keys' ? saved : null,
    setItem(name: string, value: string) { saved = value },
  }
  class Field {
    value = ''
    textContent = ''
    onchange?: () => void
    onclick?: () => void
    role = ''
    children: (Field | string)[] = []
    options = new Map<string, string>()
    append(...items: (Field | string)[]) { this.children.push(...items) }
    add(option: { text: string, value: string }) { this.options.set(option.value, option.text) }
  }
  const selects: Field[] = []
  let reset: Field, status: Field
  function createElement(tag: string) {
    assert.ok(['p', 'label', 'select', 'button'].includes(tag))
    const element = new Field()
    if (tag === 'select') selects.push(element)
    if (tag === 'button') reset = element
    if (tag === 'p') status = element
    return element
  }
  Object.assign(document, { createElement })
  Object.assign(window, { localStorage: storage, Option: class { constructor(text: string, value: string) { Object.assign(this, { text, value }) } } })
  function open() {
    selects.length = 0
    const container = new Field()
    setupBindings(container as unknown as HTMLElement)
    return { reset, status, container }
  }
  function bind(i: number, value: string) {
    selects[i].value = value
    selects[i].onchange!()
  }
  const first = open()
  assert.equal(first.status.textContent, '')
  assert.equal(first.status.role, 'status')
  assert.match(first.reset.textContent, /Réinitialiser/)
  assert.deepEqual(first.container.children.slice(5), [first.reset, first.status])
  for (const [i, select] of selects.entries()) {
    const label = first.container.children[i] as Field
    assert.ok(label.children[0])
    assert.equal(label.children[1], select)
    assert.equal(select.options.get('i'), 'I')
    assert.equal(select.options.get('shift'), 'Maj')
  }
  saved = 'i,j'
  assert.equal(open().container.children.length, 7)
  assert.equal(selects[0].value, 'z/w')
  saved = 'i,j,k,l,Tab'
  const panel = open()
  assert.equal(key('Tab'), true)
  assert.equal(selects[0].value, 'z/w')
  bind(0, 'q')
  assert.match(panel.status.textContent, /déjà utilisée/)
  assert.equal(selects[0].value, 'z/w')
  const custom = ['i', 'j', 'k', 'l', 'r']
  custom.forEach((value, i) => bind(i, value))
  assert.match(panel.status.textContent, /mises à jour/)
  assert.equal(saved, custom.join(','))
  const restored = open()
  assert.deepEqual(selects.map(select => select.value), custom)
  for (const old of ['w', 'z', 'a', 'q', 's', 'd', 'Shift']) assert.equal(key(old), true)
  key('I')
  key('r')
  step()
  assert.ok(Math.abs(pose.z + 0.6) < 1e-9)
  key('i', false)
  key('r', false)
  press('shift', true)
  press('s', true)
  step()
  assert.equal(pose.z, 0)
  press('s', false)
  press('shift', false)
  key('ArrowUp')
  step()
  assert.ok(Math.abs(pose.z + 0.3) < 1e-9)
  key('ArrowUp', false)
  storage.setItem = () => { throw Error('unavailable') }
  restored.reset.onclick!()
  assert.match(restored.status.textContent, /session/)
  assert.equal(key('i'), true)
  assert.equal(key('z'), false)
  storage.getItem = () => { throw Error('unavailable') }
  assert.match(open().status.textContent, /indisponible/)
})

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
    const { pose, key, step } = player(geo, 6)
    key('ArrowUp')
    for (let frame = 0; frame < 20; frame++) step()
    assert.ok(Math.abs(pose.z - (geo === 0n ? 4.5 : 0)) < 1e-9)
  }
})

test('a ground click across the fountain reaches the target without jumping or clipping', () => {
  const { pose, click, step } = player(0n, 4.65)
  click(0, -7)
  for (let frame = 0; frame < 100; frame++) {
    const { x, z } = pose
    step()
    assert.ok(Math.hypot(pose.x - x, pose.z - z) <= 0.3 + 1e-9)
    assert.ok(Math.hypot(pose.x, pose.z) >= 4.5 - 1e-9)
  }
  assert.equal(pose.x, 0)
  assert.equal(pose.z, -7)
})

test('grazing the fountain cannot accelerate a running step', () => {
  const { pose, key, step } = player(0n, 4.5)
  pose.yaw = 1.2
  key('Shift')
  key('w')
  step()
  assert.ok(Math.hypot(pose.x, pose.z - 4.5) <= 0.6 + 1e-9)
  assert.ok(Math.hypot(pose.x, pose.z) >= 4.5 - 1e-9)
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

test('a finger looks the way it moves unless its invert option is on, leaving mouse and pen alone', () => {
  for (const pointerType of ['touch', 'mouse', 'pen']) for (const invertX of [false, true]) for (const invertY of [false, true]) {
    const { pointer, step, pose } = player(1n, 0, { x: 100, y: 100, limit: 0, invertX, invertY })
    pointer('pointerdown', 0, 0, { pointerType })
    pointer('pointermove', 10, 10, { pointerType })
    pointer('pointerup', 10, 10, { pointerType })
    step()
    const touch = pointerType === 'touch', label = `${pointerType} ${invertX} ${invertY}`
    assert.equal(pose.yaw, touch && invertX ? 0.06 : -0.06, label)
    assert.equal(pose.pitch, touch && invertY ? 0.06 : -0.06, label)
  }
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
    const { pose, click, step } = player(0n, 5)
    click(0, 0)
    for (let i = 0; i < 4; i++) step()
    assert.ok(Math.abs(pose.z - 4.5) < 1e-9)
    click(side, -4)
    step()
    assert.ok(pose.x * side > 0)
  }
})

test('the fountain also blocks a sideways approach and off-center clicks', () => {
  const { pose, key, step, click } = player(0n)
  pose.x = 4.95
  key('a')
  step()
  assert.ok(Math.abs(pose.x - 4.65) < 1e-9)
  step()
  assert.ok(Math.abs(pose.x - 4.5) < 1e-9)
  key('a', false)
  click(0.3, 0.4)
  for (let i = 0; i < 20; i++) step()
  assert.ok(Math.abs(pose.x - 2.7) < 1e-9)
  assert.ok(Math.abs(pose.z - 3.6) < 1e-9)
})

test('a glancing impact slides along the tangent from the east', () => {
  const { pose, step, key } = player(0n)
  pose.x = 4.5
  key('a')
  key('w')
  step()
  assert.ok(Math.abs(pose.x - 4.5) < 1e-9)
  assert.ok(Math.abs(pose.z + 0.3 / Math.SQRT2) < 1e-9)
})

test('Aleph fits 32 separated positions with a clear path to every island edge', () => {
  const ring = Array.from({ length: 32 }, (_, i) => {
    const angle = i * Math.PI / 16
    return { x: 8 * Math.sin(angle), z: 8 * Math.cos(angle) }
  })
  for (const [i, start] of ring.entries()) {
    const { pose, click, step } = player(0n)
    Object.assign(pose, start)
    const next = ring[(i + 1) % ring.length]
    assert.ok(Math.hypot(next.x - pose.x, next.z - pose.z) > 1.5)
    click(-start.x, -start.z)
    for (let frame = 0; frame < 110; frame++) {
      step()
      assert.ok(Math.hypot(pose.x, pose.z) >= 4.5 - 1e-9)
    }
    assert.ok(Math.hypot(pose.x + start.x, pose.z + start.z) < 1e-9)
  }
  for (let i = 0; i < 6; i++) {
    const { pose, click, step } = player(0n)
    Object.assign(pose, ring[0])
    const x = Math.sin(i * Math.PI / 3), z = -Math.cos(i * Math.PI / 3)
    click(40 * x, 40 * z)
    for (let frame = 0; frame < 160; frame++) step()
    assert.ok(Math.hypot(pose.x - 23.7 * x, pose.z - 23.7 * z) < 1e-9)
  }
})

test('corridor walls stop movement and ground targets on both sides', () => {
  for (const sign of [-1, 1]) {
    const { pose, step, click, press } = player()
    Object.assign(pose, { zone: 'Couloir A' })
    click(sign * 8, 4)
    for (let i = 0; i < 30; i++) step()
    assert.equal(pose.x, sign * 2.44)
    assert.equal(pose.z, 4)
    press(sign > 0 ? 'd' : 'a', true)
    step()
    assert.equal(pose.x, sign * 2.44)
  }
})

test('crossroads retain their full width', () => {
  const { pose, step, click } = player()
  Object.assign(pose, { zone: 'Carrefour A' })
  click(5, 0)
  for (let i = 0; i < 20; i++) step()
  assert.equal(pose.x, 5)
})

test('atrium map walls block a running avatar at dt=.1 from both sides and never tunnel', () => {
  for (const sign of [-1, 1]) {
    const { pose, step, press } = player()
    Object.assign(pose, { zone: 'Atrium' })
    press('shift', true)
    press(sign > 0 ? 'd' : 'a', true)
    for (let i = 0; i < 30; i++) step()
    assert.ok(Math.abs(pose.x - sign * 1.55) < 1e-9)
    Object.assign(pose, { x: sign * 3.5 })
    press(sign > 0 ? 'd' : 'a', false)
    press(sign > 0 ? 'a' : 'd', true)
    for (let i = 0; i < 30; i++) step()
    assert.ok(Math.abs(pose.x - sign * 2.45) < 1e-9)
  }
})

test('atrium map walls let the avatar slide along them and keep the central axis free', () => {
  const slide = player()
  Object.assign(slide.pose, { zone: 'Atrium', x: 1.4 })
  slide.press('w', true)
  slide.press('d', true)
  for (let i = 0; i < 5; i++) slide.step()
  assert.ok(Math.abs(slide.pose.x - 1.55) < 1e-9)
  assert.ok(slide.pose.z < -.5 && slide.pose.z > -1.5)
  const axis = player(1n, 6)
  Object.assign(axis.pose, { zone: 'Atrium' })
  axis.press('shift', true)
  axis.press('w', true)
  for (let i = 0; i < 20; i++) axis.step()
  assert.equal(axis.pose.x, 0)
  assert.ok(Math.abs(axis.pose.z + 6) < 1e-9)
  const door = player()
  Object.assign(door.pose, { zone: 'Atrium' })
  door.click(0, 3)
  for (let i = 0; i < 20; i++) door.step()
  assert.deepEqual([door.pose.x, door.pose.z], [0, 3])
})

test('atrium map slabs block their whole 3 m width and leave the space beyond it free', () => {
  for (const [z, x] of [[1.7, 1.55], [-1.7, 1.55], [1.85, 3]]) {
    const { pose, step, click } = player(1n, z)
    Object.assign(pose, { zone: 'Atrium' })
    click(3, z)
    for (let i = 0; i < 30; i++) step()
    assert.ok(Math.abs(pose.x - x) < 1e-9, `z ${z}`)
  }
})

test('atrium clicks behind or inside a map wall stop at its face without sticking', () => {
  for (const x of [3, 2]) {
    const { pose, step, click } = player()
    Object.assign(pose, { zone: 'Atrium' })
    click(x, 0)
    for (let i = 0; i < 30; i++) step()
    assert.ok(Math.abs(pose.x - 1.55) < 1e-9)
    assert.equal(pose.z, 0)
    click(-0.5, 2)
    for (let i = 0; i < 30; i++) step()
    assert.deepEqual([pose.x, pose.z], [-0.5, 2])
  }
})

test('both shaft landings keep walkers on the slab and allow retreat', () => {
  for (const zone of ['Escalier', 'Ascenseur']) {
    const { pose, step, click } = player(1n, 5.5)
    Object.assign(pose, { zone })
    for (const x of [-7, 7]) {
      click(x, -6)
      for (let i = 0; i < 32; i++) step()
      assert.equal(pose.x, Math.sign(x) * 3.2)
      assert.equal(pose.z, 4.3)
    }
    click(0, 7)
    for (let i = 0; i < 20; i++) step()
    assert.equal(pose.z, 7)
  }
})

test('reset(true) cancels target, pointer and deltas but keeps held keys until release or blur', () => {
  const { key, press, pointer, click, reset, step, pose, keyboard } = player()
  click(5, 0)
  key('w')
  pointer('pointerdown', 0, 0)
  pointer('pointermove', 10, 0)
  reset(true)
  step()
  assert.equal(pose.yaw, 0)
  assert.ok(Math.abs(pose.z + 0.3) < 1e-9)
  pointer('pointermove', 20, 0)
  pointer('pointerup', 20, 0)
  step()
  assert.equal(pose.yaw, 0)
  assert.ok(Math.abs(pose.z + 0.6) < 1e-9)
  press('d', true)
  reset(true)
  key('w', false)
  press('d', false)
  step()
  assert.ok(Math.abs(pose.z + 0.6) < 1e-9)
  key('w')
  reset(true)
  keyboard.dispatchEvent(new Event('blur'))
  step()
  assert.ok(Math.abs(pose.z + 0.6) < 1e-9)
})

// An open phone pauses the world; its box spans x 100..200, the backdrop is everything else.
function phone(settings = { x: 100, y: 100, limit: 0 }) {
  const world = player(1n, 0, settings)
  world.ui.open = true
  const dialog = new EventTarget() as HTMLDialogElement
  Object.assign(dialog, {
    getBoundingClientRect: () => ({ left: 100, right: 200, top: 0, bottom: 100 }),
    setPointerCapture(id: number) { world.ui.captured = id },
  })
  const picks: number[][] = []
  world.backdrop(dialog, (x, y) => picks.push([x, y]))
  function send(type: string, clientX: number, clientY: number, options = {}) {
    dialog.dispatchEvent(Object.assign(new Event(type), { clientX, clientY, button: 0, pointerId: 7, pointerType: 'mouse' }, options))
  }
  return { ...world, dialog, picks, send, settings }
}

test('a mouse dragged on the phone backdrop turns with comfort settings, never walks, and never picks', () => {
  const { send, step, pose, picks, ui, settings } = phone({ x: 50, y: 100, limit: 0 })
  send('pointerdown', 10, 50)
  assert.equal(ui.captured, 7)
  send('pointermove', 13, 50)
  step(.05)
  assert.equal(pose.yaw, 0)
  send('pointermove', 30, 50)
  send('pointerdown', 40, 50, { pointerId: 8 })
  step(.05)
  assert.ok(Math.abs(pose.yaw + .06) < 1e-9)
  send('pointermove', 30, 60)
  step(.05)
  assert.ok(Math.abs(pose.pitch + .06) < 1e-9)
  send('pointerup', 30, 60)
  send('click', 30, 60)
  assert.deepEqual(picks, [])
  assert.deepEqual([pose.x, pose.z], [0, 0])
  settings.limit = 90
  send('pointerdown', 10, 50)
  send('pointermove', 110, 50)
  step(.05)
  assert.ok(Math.abs(pose.yaw + .06 + Math.PI / 2 * .05) < 1e-9)
  send('pointerup', 110, 50)
  send('pointerdown', 20, 20)
  send('pointerup', 20, 20)
  send('click', 20, 20)
  assert.deepEqual(picks, [[20, 20]])
  send('pointerdown', 150, 50, { pointerId: 9 })
  assert.equal(ui.captured, 7)
  send('click', 150, 50)
  assert.deepEqual(picks, [[20, 20]])
})

test('behind the phone, touch taps still pick while touch, other buttons, cancels and closing never turn', () => {
  const { send, step, pose, picks, dialog } = phone()
  send('pointerdown', 10, 50, { pointerType: 'touch' })
  send('pointermove', 60, 50, { pointerType: 'touch' })
  send('click', 10, 50)
  send('pointerdown', 10, 50, { button: 2 })
  send('pointermove', 60, 50)
  step()
  assert.deepEqual(picks, [[10, 50]])
  send('pointerdown', 10, 50)
  send('pointermove', 60, 50)
  send('pointercancel', 60, 50)
  step()
  send('pointerdown', 10, 50)
  send('pointermove', 60, 50)
  dialog.dispatchEvent(new Event('close'))
  send('pointermove', 90, 50)
  step()
  assert.equal(pose.yaw, 0)
  send('click', 90, 50)
  assert.deepEqual(picks, [[10, 50]])
})

test('a backdrop drag starts at exactly five pixels from the press and then counts every pixel', () => {
  const { send, step, pose } = phone()
  send('pointerdown', 10, 50)
  for (const [x, y] of [[12, 50], [13, 53]]) send('pointermove', x, y)
  step(.05)
  assert.equal(pose.yaw, 0)
  send('pointermove', 13, 54)
  send('pointermove', 14, 54)
  step(.05)
  assert.ok(Math.abs(pose.yaw + .024) < 1e-9)
  assert.ok(Math.abs(pose.pitch + .024) < 1e-9)
})

test('another pointer, lost capture and blur cannot steer or end a backdrop drag wrongly', () => {
  const { send, step, pose, ui, keyboard, picks } = phone()
  send('pointerdown', 10, 50)
  send('pointermove', 20, 50)
  for (const type of ['pointermove', 'pointerup', 'lostpointercapture', 'pointercancel']) send(type, 90, 90, { pointerId: 8 })
  send('pointermove', 30, 50)
  step(.05)
  assert.ok(Math.abs(pose.yaw + .12) < 1e-9)
  assert.equal(pose.pitch, 0)
  send('lostpointercapture', 30, 50)
  send('pointermove', 80, 50)
  step(.05)
  assert.ok(Math.abs(pose.yaw + .12) < 1e-9)
  send('click', 30, 50)
  assert.deepEqual(picks, [])
  send('pointerdown', 10, 50, { pointerId: 9 })
  assert.equal(ui.captured, 9)
  send('pointermove', 30, 50, { pointerId: 9 })
  keyboard.dispatchEvent(new Event('blur'))
  send('pointermove', 60, 50, { pointerId: 9 })
  step(.05)
  assert.ok(Math.abs(pose.yaw + .12) < 1e-9)
  send('pointerdown', 10, 50, { pointerId: 10 })
  assert.equal(ui.captured, 10)
})

test('backdrop clicks pick only strictly outside the phone box and only on the dialog itself', () => {
  const { send, step, pose, picks, ui, dialog } = phone()
  const outside = [[201, 50], [150, -1], [150, 101], [99, 50]]
  const edges = [[100, 50], [200, 50], [150, 0], [150, 100], [150, 50]]
  for (const [x, y] of [...outside, ...edges]) send('click', x, y)
  assert.deepEqual(picks, outside)
  for (const [x, y] of edges) {
    send('pointerdown', x, y)
    send('pointermove', x + 50, y)
    send('pointerup', x + 50, y)
  }
  // Dialog content is the real target even where its coordinates fall on the backdrop.
  const content = (type: string, x: number) => dialog.dispatchEvent(Object.defineProperty(
    Object.assign(new Event(type), { clientX: x, clientY: 50, button: 0, pointerId: 7, pointerType: 'mouse' }), 'target', { value: {} }))
  content('pointerdown', 10)
  content('pointermove', 60)
  content('pointerup', 60)
  content('click', 10)
  step()
  assert.equal(ui.captured, 0)
  assert.equal(pose.yaw, 0)
  assert.deepEqual(picks, outside)
})
