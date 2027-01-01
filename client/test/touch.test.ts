import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import test from 'node:test'
import { controls } from '../src/controls.ts'
import { catalogs, setLanguage } from '../src/i18n.ts'

// Vite bundles the pad's stylesheet; under Node it is an empty module.
registerHooks({ load: (url, context, next) => url.endsWith('.css') ? { format: 'module', source: '', shortCircuit: true } : next(url, context) })
const { setupTouch } = await import('../src/touch.ts')

type Pointer = { button: number, pointerId: number, prevented: boolean, preventDefault(): void }
type Handler = (event: Pointer) => void
type Node = {
  tag: string, className?: string, attributes: Record<string, string>, captured: number[], children: Node[],
  dataset: { key?: string }, ariaPressed?: string, ariaLabel?: string, textContent?: string,
  onpointerdown: Handler, onpointerup: Handler, onpointercancel: Handler, onlostpointercapture: Handler,
  oncontextmenu: Handler, onclick(event: { detail: number }): void,
}

const pointer = (pointerId: number, button = 0): Pointer =>
  ({ button, pointerId, prevented: false, preventDefault() { this.prevented = true } })

function pad(coarse = true) {
  const footer = { children: [] as Node[], append(child: Node) { footer.children.push(child) } }
  const queries: string[] = []
  const node = (tag: string) => ({ tag, dataset: {}, attributes: {} as Record<string, string>, captured: [] as number[],
    children: [] as Node[], setAttribute(name: string, value: string) { this.attributes[name] = value },
    setPointerCapture(id: number) { this.captured.push(id) }, append(...children: Node[]) { this.children.push(...children) } })
  Object.assign(globalThis, {
    window: new EventTarget(),
    matchMedia: (query: string) => { queries.push(query); return { matches: coarse } },
    document: { createElement: node, querySelector: (selector: string) => selector === 'footer' ? footer : null },
  })
  const canvas = Object.assign(new EventTarget(), { style: {}, setPointerCapture() {} }) as unknown as HTMLCanvasElement
  const movement = controls(canvas, () => {}, () => {})
  const presses: [string, boolean][] = []
  setupTouch((key, down) => { presses.push([key, down]); movement.press(key, down) })
  const group = footer.children[0]
  const buttons = group?.children ?? []
  const button = (key: string) => buttons.find(b => b.dataset.key === key)!
  const pose = { geo: 1n, x: 0, z: 0, yaw: 0, pitch: 0 }
  const tap = pointer(1)
  return {
    footer, queries, group, buttons, presses,
    pose, movement, canvas, run: button('shift'), button, tap,
    step: () => movement.step(pose, 0.1),
    key: (down: boolean, code = 'ShiftLeft') => window.dispatchEvent(Object.assign(new Event(down ? 'keydown' : 'keyup', { cancelable: true }), { key: 'Shift', code })),
    // Distance walked forward in one 0.1 s step: 0.3 m walking, 0.6 m running.
    stride() {
      const before = pose.z
      movement.press('w', true, 'probe')
      movement.step(pose, 0.1)
      movement.press('w', false, 'probe')
      return Math.round((before - pose.z) * 10) / 10
    },
  }
}

test('the pad appears only when a coarse pointer is available', () => {
  const mouse = pad(false)
  assert.deepEqual(mouse.queries, ['(any-pointer: coarse)'])
  assert.equal(mouse.footer.children.length, 0)
  const touch = pad()
  assert.deepEqual(touch.queries, ['(any-pointer: coarse)'])
  assert.equal(touch.footer.children.length, 1)
})

test('the pad is a labelled group of native buttons whose labels follow the language', () => {
  const { group, buttons } = pad()
  assert.deepEqual([group.tag, group.className, group.attributes], ['div', 'touch', { role: 'group' }])
  assert.deepEqual(buttons.map(b => [b.tag, b.dataset.key]),
    [['button', 'w'], ['button', 'a'], ['button', 's'], ['button', 'd'], ['button', 'shift']])
  const keys = ['pForward', 'pLeft', 'pBackward', 'pRight', 'pRun'] as const
  const expect = (language: keyof typeof catalogs) => assert.deepEqual(
    { group: group.ariaLabel, labels: buttons.map(b => b.ariaLabel), text: buttons.map(b => b.textContent) },
    { group: catalogs[language].pMove, labels: keys.map(k => catalogs[language][k]), text: ['↑', '←', '↓', '→', catalogs[language].pRun] })
  try {
    expect('en')
    setLanguage('fr')
    expect('fr')
    assert.notEqual(catalogs.fr.pMove, catalogs.en.pMove)
    setLanguage('en')
    expect('en')
  } finally {
    setLanguage('en')
  }
})

test('every button blocks the long-press menu', () => {
  for (const button of pad().buttons) {
    const event = pointer(1)
    button.oncontextmenu(event)
    assert.ok(event.prevented, button.dataset.key)
  }
})

test('a press claims its pointer and blocks page gestures; a right click does nothing', () => {
  const { button, run, presses } = pad()
  const w = button('w')
  const right = pointer(5, 2)
  w.onpointerdown(right)
  run.onpointerdown(right)
  assert.equal(right.prevented, false)
  assert.deepEqual(w.captured, [])
  assert.deepEqual(presses, [])
  assert.equal(run.ariaPressed, 'false')
  const down = pointer(7)
  w.onpointerdown(down)
  assert.ok(down.prevented)
  assert.deepEqual(w.captured, [7])
  const runDown = pointer(8)
  run.onpointerdown(runDown)
  assert.ok(runDown.prevented)
  assert.deepEqual(presses, [['w', true], ['shift', true]])
})

test('two fingers on one arrow walk until the last leaves, by lift, cancel or lost capture', () => {
  const { button, presses } = pad()
  const w = button('w')
  w.onpointerdown(pointer(1))
  w.onpointerdown(pointer(2))
  w.onpointerup(pointer(3)) // a finger that never pressed this arrow
  w.onpointerup(pointer(1))
  assert.deepEqual(presses, [['w', true], ['w', true]])
  w.onpointercancel(pointer(2))
  assert.deepEqual(presses.at(-1), ['w', false])
  w.onlostpointercapture(pointer(2)) // already released: no second release
  w.onpointerup(pointer(2))
  assert.equal(presses.length, 3)
  w.onpointerdown(pointer(4))
  w.onlostpointercapture(pointer(4))
  assert.deepEqual(presses.slice(3), [['w', true], ['w', false]])
})

test('touch Run toggles on each tap, shows its state and never walks alone', () => {
  const { run, tap, pose, step, stride } = pad()
  assert.equal(run.ariaPressed, 'false')
  assert.equal(run.ariaLabel, run.textContent)
  run.onpointerdown(tap)
  assert.equal(run.ariaPressed, 'true')
  step()
  assert.deepEqual([pose.x, pose.z, pose.yaw], [0, 0, 0])
  assert.equal(stride(), 0.6)
  run.onpointerdown({ ...tap, pointerId: 2 })
  assert.equal(run.ariaPressed, 'false')
  assert.equal(stride(), 0.3)
  run.onpointerdown({ ...tap, button: 2 })
  assert.equal(run.ariaPressed, 'false')
})

test('a keyboard or assistive click toggles Run once, a tap click does not toggle it again', () => {
  const { run, tap, stride } = pad()
  run.onpointerdown(tap)
  run.onclick({ detail: 1 })
  assert.equal(run.ariaPressed, 'true')
  run.onclick({ detail: 0 })
  assert.equal(run.ariaPressed, 'false')
  assert.equal(stride(), 0.3)
  run.onclick({ detail: 0 })
  assert.equal(stride(), 0.6)
})

test('keyboard Shift held stays independent of the touch Run toggle', () => {
  const { run, tap, key, stride } = pad()
  run.onpointerdown(tap)
  key(true)
  key(false)
  assert.equal(stride(), 0.6)
  key(true)
  run.onpointerdown(tap)
  assert.equal(run.ariaPressed, 'false')
  assert.equal(stride(), 0.6)
  key(false)
  assert.equal(stride(), 0.3)
})

test('resets and losing focus release Run and its button; a walk that keeps keys keeps it', () => {
  const { run, tap, movement, stride } = pad()
  run.onpointerdown(tap)
  movement.reset(true)
  assert.equal(run.ariaPressed, 'true')
  assert.equal(stride(), 0.6)
  movement.reset()
  assert.equal(run.ariaPressed, 'false')
  assert.equal(stride(), 0.3)
  run.onpointerdown(tap)
  window.dispatchEvent(new Event('blur'))
  assert.equal(run.ariaPressed, 'false')
  assert.equal(stride(), 0.3)
  // The next tap starts a fresh toggle instead of undoing a stale one.
  run.onpointerdown(tap)
  assert.equal(run.ariaPressed, 'true')
  assert.equal(stride(), 0.6)
})

test('a held direction, toggled Run and a looking finger all work together', () => {
  const { run, button, tap, canvas, pose, step } = pad()
  button('w').onpointerdown(tap)
  run.onpointerdown({ ...tap, pointerId: 2 })
  const finger = (type: string, clientX: number) => canvas.dispatchEvent(Object.assign(new Event(type),
    { clientX, clientY: 0, button: 0, pointerId: 3, pointerType: 'touch', isPrimary: false }))
  finger('pointerdown', 0)
  finger('pointermove', 10)
  step()
  assert.equal(pose.yaw, -0.06)
  assert.ok(Math.abs(Math.hypot(pose.x, pose.z) - 0.6) < 1e-9)
  finger('pointerup', 10)
  button('w').onpointerup(tap)
  const { x, z } = pose
  step()
  assert.deepEqual([pose.x, pose.z], [x, z])
  assert.equal(run.ariaPressed, 'true')
})
