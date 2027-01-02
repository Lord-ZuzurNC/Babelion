import assert from 'node:assert/strict'
import test from 'node:test'
import { comfort } from '../src/comfort.ts'
import { setupJump } from '../src/jump.ts'

const globals = ['document', 'requestAnimationFrame', 'cancelAnimationFrame']
const saved = globals.map(key => Object.getOwnPropertyDescriptor(globalThis, key))
const motion = comfort.motion
test.after(() => {
  globals.forEach((key, i) => saved[i] ? Object.defineProperty(globalThis, key, saved[i]) : Reflect.deleteProperty(globalThis, key))
  comfort.motion = motion
})

type Canvas = { name: string, width: number, height: number, hidden?: boolean, style: Record<string, string>, draws: string[], getContext(): unknown }

function scene() {
  const names = ['view', 'source', 'destination']
  const canvas = (name: string): Canvas => {
    const self: Canvas = { name, width: 0, height: 0, style: {}, draws: [], getContext: () => context }
    const context = { drawImage: (image: Canvas) => self.draws.push(image.name), fillRect() {}, fillText() {} }
    return self
  }
  const created: Canvas[] = []
  Object.assign(globalThis, {
    document: { createElement: () => { const c = canvas(names[created.length]); created.push(c); return c }, body: { append() {} } },
    requestAnimationFrame: () => 1, cancelAnimationFrame() {},
  })
  const game = { ...canvas('game'), width: 8, height: 4 }
  const phone = { inert: false, classList: { remove() {} } }
  const jump = setupJump(game as unknown as HTMLCanvasElement, phone as unknown as HTMLDialogElement, { matches: false } as MediaQueryList)
  const [view, source, destination] = created
  return { jump, view, source, destination }
}

test('soft ordinary jumps fade the source without copying the destination', () => {
  comfort.motion = 'soft'
  const { jump, view, source, destination } = scene()
  jump.capture()
  jump.play()
  assert.deepEqual(source.draws, ['game'])
  assert.deepEqual(destination.draws, [])
  assert.deepEqual(view.draws, ['source'])
  assert.deepEqual([view.width, view.height], [8, 4])
  jump.stop()
  assert.equal(view.hidden, true)
})

test('normal and chance jumps still copy the destination', () => {
  for (const [motion, chance] of [['normal', undefined], ['soft', 0n], ['normal', 0n], ['soft', 5n]] as const) {
    comfort.motion = motion
    const { jump, destination } = scene()
    jump.play(chance)
    assert.deepEqual(destination.draws, ['game'], `${motion} ${chance}`)
    assert.deepEqual([destination.width, destination.height], [8, 4])
  }
})
