import test from 'node:test'
import assert from 'node:assert/strict'
import { level, changeFloor, destination, exits, threshold } from '../src/circulation.ts'
import { travel, type Pose } from '../src/geo.ts'

test('every passage is reciprocal and all rooms are reachable on each floor', () => {
  for (const floor of [0n, 16n, 0xfffffffffffffff0n]) {
    const first = floor || 1n
    const seen = new Set<string | bigint>(['Atrium'])
    for (const id of seen) {
      const room = typeof id === 'bigint'
      const geo = room ? floor + id : first
      const paths = exits(geo, room ? undefined : id)
      assert.equal(paths.size, room ? (geo === 1n ? 1 : 2) : id.startsWith('Couloir') ? 2 :
        id === 'Atrium' ? 6 : id.startsWith('Carrefour') ? (id === 'Carrefour A' && !floor ? 4 : 5) : 1)
      for (const [side, path] of paths) {
        assert.ok(side >= 0 && side < 6)
        const pose: Pose = destination(geo, path)
        assert.equal(pose.geo & ~15n, floor)
        assert.notEqual(pose.geo, 0n)
        assert.equal(pose.geo, typeof path.to === 'bigint' ? floor + path.to : first)
        assert.equal(pose.yaw, (3 - path.entry) * Math.PI / 3)
        assert.equal(pose.x, 5.5 * Math.sin(pose.yaw))
        assert.equal(pose.z, 5.5 * Math.cos(pose.yaw))
        assert.equal(pose.pitch, 0)
        assert.deepEqual(exits(pose.geo, pose.zone).get(path.entry), { to: id, entry: side })
        seen.add(path.to)
      }
    }
    assert.equal(seen.size, floor ? 27 : 26)
    for (let n = first; n < floor + 16n; n++) assert.ok(seen.has(n & 15n))
  }
})

test('the first room enters carrefour A and recall preserves the passage', () => {
  const pose = destination(1n, exits(1n).get(3)!)
  assert.equal(pose.zone, 'Carrefour A')
  assert.equal(exits(1n).get(2), undefined)
  assert.equal(exits(15n).get(2)!.to, 14n)
  assert.equal(exits(16n).get(3)!.to, 'Carrefour A')
  const lobby = travel({ current: pose, last: null }, 0n)
  assert.deepEqual(travel(lobby, '~').current, pose)
  assert.equal(travel(lobby, pose.geo).current.zone, undefined)
})

test('walk through the opening, never through the wall', () => {
  const pose = { x: 0, z: 7, geo: 1n, yaw: 0, pitch: 0 }
  assert.equal(threshold(pose)?.to, 'Carrefour A')
  assert.equal(threshold({ ...pose, z: 6.99 }), undefined)
  assert.equal(threshold({ ...pose, x: -1.4 }), undefined)
  assert.equal(threshold({ ...pose, x: 1.39 })?.to, 'Carrefour A')
  assert.equal(threshold({ ...pose, z: -7, zone: 'Couloir A' })?.to, 'Carrefour A')
  for (const side of [0, 1, 2, 3, 4, 5]) {
    const angle = side * Math.PI / 3
    const x = 7.15 * Math.sin(angle), z = -7.15 * Math.cos(angle)
    assert.equal(threshold({ ...pose, zone: 'Atrium', x, z }), exits(1n, 'Atrium').get(side))
    assert.equal(threshold({ ...pose, zone: 'Atrium', x: x + .24 * z, z: z - .24 * x }), undefined)
  }
})

test('the B wing opens diagonally only at its threshold', () => {
  const pose = { x: 6 * Math.sin(Math.PI / 3), z: -3, geo: 1n, zone: 'Atrium', yaw: 0, pitch: 0 }
  assert.equal(threshold(pose), undefined)
  assert.equal(exits(1n, 'Atrium').get(1)!.to, 'Couloir B')
  assert.equal(threshold({ ...pose, x: 1.4, z: -7 }), undefined)
})

test('both shafts connect to their atrium and preserve the building at every level', () => {
  for (const base of [0n, 0x100n, 0xffffffffffffffffn & ~255n]) {
    const lift = destination(base || 1n, exits(base || 1n, 'Atrium').get(5)!)
    const stairs = destination(base || 1n, exits(base || 1n, 'Atrium').get(2)!)
    assert.equal(lift.zone, 'Ascenseur')
    assert.equal(stairs.zone, 'Escalier')
    for (let n = 0n; n < 16n; n++) {
      const expected = base + 16n * n || 1n
      const landing = changeFloor(lift, n)
      assert.equal(level(expected + 7n), n)
      assert.deepEqual(landing, { ...lift, geo: expected })
      assert.deepEqual(changeFloor(landing, 0n), lift)
      const step = { ...stairs, geo: expected }
      for (const delta of [-2n, -1n, 0n, 1n, 2n]) {
        const to = n + delta
        const moved = changeFloor(step, to)
        if (to < 0n || to > 15n || delta === 0n || delta ** 2n > 1n) assert.equal(moved, step)
        else assert.deepEqual(moved, { ...step, geo: base + 16n * to || 1n })
      }
    }
    for (const n of [-1n, 0n, 16n]) assert.equal(changeFloor(lift, n), lift)
    const hall = { ...lift, zone: 'Atrium' }
    assert.equal(changeFloor(hall, 1n), hall)
  }
})
