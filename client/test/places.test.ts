import assert from 'node:assert/strict'
import test from 'node:test'
import { recent, type Entry, roomAddress, validRoom } from '../src/places.ts'

const pose = { x: 0, z: 0, pitch: 0, yaw: 0, geo: 1n }

test('a passage anchor and Aleph are never recorded as rooms', () => {
  assert.equal(roomAddress(pose), '::1')
  assert.equal(roomAddress({ ...pose, zone: 'Atrium' }), undefined)
  assert.equal(roomAddress({ ...pose, geo: 0n }), undefined)
})

test('stored rooms require canonical GEO strings and preserve the low bit', () => {
  for (const bad of [1, null, {}, '::', '::0', '::A', '1.0', 'a::b::c', '*', '~', '::0.1']) {
    assert.equal(validRoom(bad), false)
  }
  const last = roomAddress({ ...pose, geo: 0xffffffffffffffffn })
  const before = roomAddress({ ...pose, geo: 0xfffffffffffffffen })
  assert.notEqual(before, last)
  for (const valid of ['::1', '::a', last, before]) assert.equal(validRoom(valid), true)
})

test('revisiting moves one room to the front and only 64 rooms survive', () => {
  let items: Entry[] = []
  for (let n = 1n; n <= 65n; n++) items = recent(items, roomAddress({ ...pose, geo: n })!)
  assert.equal(items.length, 64)
  assert.equal(items.at(-1)?.address, '::2')
  const seen = recent(items, '::3')
  assert.deepEqual(seen[0], { address: '::3', name: '' })
  assert.equal(seen[1].address, '::4.1')
  assert.equal(seen.filter(item => item.address === '::3').length, 1)
})
