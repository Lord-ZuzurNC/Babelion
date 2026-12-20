import test from 'node:test'
import assert from 'node:assert/strict'
import { InstancedMesh, Mesh } from 'three'
import { createScene } from '../src/scene.ts'

test('failed generation preserves the live room, retry matches a clean build', t => {
  const noop = () => {}
  const context = {
    beginPath: noop, arc: noop, lineTo: noop, fill: noop, stroke: noop, fillRect: noop,
    createLinearGradient: () => ({ addColorStop: noop }),
  }
  const original = globalThis.document
  t.after(() => { globalThis.document = original })
  Object.assign(globalThis, { document: { createElement: () => ({ getContext: () => context }) } })
  const room = createScene(false)
  const doors = room.scene.children.filter((child): child is Mesh => child instanceof Mesh && child.userData.door !== undefined)
  assert.equal(doors.length, 6)
  assert.equal(new Set(doors.map(door => door.material)).size, 1)
  assert.equal(new Set(doors.map(door => door.geometry)).size, 1)
  const snapshot = () => ({
    count: room.masonry.count,
    matrices: room.masonry.instanceMatrix.array.slice(0, room.masonry.count * 16),
    colors: room.masonry.instanceColor!.array.slice(0, room.masonry.count * 3),
    fog: room.scene.fog!.color.getHex(),
    bounds: room.masonry.boundingSphere!.clone(),
    slab: room.slab.visible,
  })
  room.configure(0x8000000000000000n)
  const expected = snapshot()
  room.configure(1n)
  const before = snapshot()
  const fail = t.mock.method(InstancedMesh.prototype, 'setMatrixAt')
  fail.mock.mockImplementationOnce(() => { throw Error('interrupted') }, 700)
  assert.throws(() => room.configure(0x8000000000000000n), /interrupted/)
  assert.deepEqual(snapshot(), before)
  fail.mock.restore()
  room.configure(0x8000000000000000n)
  assert.deepEqual(snapshot(), expected)
  for (const attr of [room.masonry.instanceMatrix, room.masonry.instanceColor!]) {
    assert.deepEqual(attr.updateRanges, [{ start: 0, count: expected.count * attr.itemSize }])
  }
})
