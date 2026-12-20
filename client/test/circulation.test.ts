import test from 'node:test'
import assert from 'node:assert/strict'
import { destination, exits, threshold } from '../src/circulation.ts'
import { travel, type Pose } from '../src/geo.ts'

test('every passage is reciprocal and all rooms are reachable on each floor', () => {
  for (const floor of [0n, 16n, 0xfffffffffffffff0n]) {
    const first = floor || 1n
    const seen = new Set<string | bigint>(['Atrium'])
    for (const id of seen) {
      const room = typeof id === 'bigint'
      const geo = room ? floor + id : first
      const paths = exits(geo, room ? undefined : id)
      assert.equal(paths.size, room || id.startsWith('Couloir') ? 2 :
        id === 'Atrium' || id.startsWith('Vestibule') ? 4 : 3)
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
    assert.equal(seen.size, floor ? 25 : 24)
    for (let n = first; n < floor + 16n; n++) assert.ok(seen.has(n & 15n))
  }
})

test('the first room enters vestibule A and recall preserves the passage', () => {
  const pose = destination(1n, exits(1n).get(3)!)
  assert.equal(pose.zone, 'Vestibule A')
  assert.equal(exits(15n).get(2)!.to, 'Carrefour D')
  assert.equal(exits(16n).get(3)!.to, 'Vestibule A')
  const lobby = travel({ current: pose, last: null }, 0n)
  assert.deepEqual(travel(lobby, '~').current, pose)
  assert.equal(travel(lobby, pose.geo).current.zone, undefined)
})

test('walk through the opening, never the wall or a closed shaft', () => {
  const pose = { x: 0, z: 7, geo: 1n, yaw: 0, pitch: 0 }
  assert.equal(threshold(pose)?.to, 'Vestibule A')
  assert.equal(threshold({ ...pose, z: 6.99 }), undefined)
  assert.equal(threshold({ ...pose, x: -1.4 }), undefined)
  assert.equal(threshold({ ...pose, x: 1.39 })?.to, 'Vestibule A')
  assert.equal(threshold({ ...pose, z: -7, zone: 'Couloir A' })?.to, 'Vestibule A')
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
