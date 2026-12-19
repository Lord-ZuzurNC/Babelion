import assert from 'node:assert/strict'
import test from 'node:test'
import { adjacent, formatGeo, parseGeo, randomGeo, travel, type State } from '../src/geo.ts'

const lobby: State = {
  current: { geo: 0n, x: 0, z: 0, yaw: 0, pitch: 0 },
  last: null,
}

test('only a full or compressed GEO is a destination', () => {
  assert.deepEqual(parseGeo('1.0.A'), { kind: 'path', path: '1.0.a' })
  assert.deepEqual(parseGeo('0'), { kind: 'path', path: '0' })
  assert.deepEqual(parseGeo('0.'.repeat(15) + '1'), { kind: 'geo', geo: 1n })
  assert.deepEqual(parseGeo('A::B.0.C'), { kind: 'geo', geo: 0xa000000000000b0cn })
})

test('canonical GEO compresses the first longest zero run, including a single zero', () => {
  const cases: [bigint, string][] = [
    [0n, '::'],
    [1n, '::1'],
    [0x10a0000000000000n, '1.0.a::'],
    [0x1234000056780000n, '1.2.3.4::5.6.7.8.0.0.0.0'],
    [0x1023456789abcdefn, '1::2.3.4.5.6.7.8.9.a.b.c.d.e.f'],
    [0xffffffffffffffffn, 'f.'.repeat(15) + 'f'],
  ]
  for (const [geo, address] of cases) {
    assert.equal(formatGeo(geo), address)
    assert.deepEqual(parseGeo(address), { kind: 'geo', geo })
  }
})

test('rejects malformed, oversized and out-of-range destinations', () => {
  for (const input of [
    '', '.', 'a.', '.a', 'a..b', '1::2::3', ':::', '1.::2', '1::.2', '1:2',
    '::12', '::g', '::/::1', '::1#1', '::1\n', ' -1', '1.'.repeat(16) + '1',
    '::' + '1.'.repeat(15) + '1', '1'.repeat(100_000),
  ]) {
    assert.equal(parseGeo(input), null, input)
  }
  for (const geo of [-1n, 1n << 64n]) {
    assert.throws(() => formatGeo(geo), { name: 'RangeError', message: /64 unsigned bits/ })
    assert.equal(travel(lobby, geo), lobby)
  }
})

test('door 5 restores the exact room pose through repeated lobby visits', () => {
  assert.equal(travel(lobby, '~'), lobby)
  const origin = travel(lobby, 1n)
  assert.deepEqual(origin.current, { ...lobby.current, geo: 1n })
  const pose = { geo: 1n, x: -0.5, z: 3.125, yaw: 1.7, pitch: -0.2 }
  const returned = travel({ ...origin, current: { ...pose } }, 0n)
  assert.deepEqual(returned.current, lobby.current)
  const restored = travel(travel(returned, 0n), '~')
  assert.deepEqual(restored.current, pose)
  restored.current.x += 1
  assert.deepEqual(returned.last, pose)
  assert.deepEqual(travel(travel(restored, 2n), '~').current, restored.current)
})

test('Chance draws eight bytes and retries the reserved lobby', (t) => {
  let draws = 0
  t.mock.method(crypto, 'getRandomValues', (bytes: Uint8Array) => {
    assert.equal(bytes.byteLength, 8)
    return bytes.fill(++draws === 1 ? 0 : 255)
  })
  assert.equal(randomGeo(), 0xffffffffffffffffn)
  assert.equal(draws, 2)
})

test('the highest room is reachable and the lobby never replaces history', () => {
  const max = 0xffffffffffffffffn
  const room = travel(lobby, max)
  assert.equal(room.current.geo, max)
  assert.equal(room.last, null)
  const back = travel(room, 0n)
  back.current.x = 2
  assert.deepEqual(travel(back, 0n), back)
  assert.deepEqual(travel(back, 1n).last, room.current)
})

test('passages are reciprocal and never overflow into another floor', () => {
  for (const base of [0n, 16n, 0xfffffffffffffff0n]) {
    const first = base || 1n
    assert.equal(adjacent(first, false), 0n)
    for (let geo = first; geo < base + 15n; geo++) {
      const next = adjacent(geo, true)
      assert.equal(next, geo + 1n)
      assert.equal(adjacent(next, false), geo)
    }
    assert.equal(adjacent(base + 15n, true), 0n)
  }
})
