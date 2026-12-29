import test from 'node:test'
import assert from 'node:assert/strict'
import { islandApothem } from '../src/aleph.ts'
import { alephDoor, alephDoorStop, approach, reachDistance, roomDoorStop, within } from '../src/reach.ts'
import { constrain } from '../src/controls.ts'

test('a target answers within arm\'s length only', () => {
  const player = { x: 1, z: -2 }
  assert.ok(within(player, { x: 1, z: -2 }))
  assert.ok(within(player, { x: 1 + reachDistance, z: -2 }))
  assert.ok(!within(player, { x: 1 + reachDistance + .01, z: -2 }))
  assert.ok(!within(player, { x: 1 + 2, z: -2 + 2 }))
  // A room door seen from across the room no longer opens.
  assert.ok(!within({ x: 0, z: 7.2 }, { x: 0, z: -7.94 }))
})

const rim = islandApothem - .3
const at = (side: number, depth: number, along = 0) => {
  const x = Math.sin(side * Math.PI / 3), z = -Math.cos(side * Math.PI / 3)
  return { x: depth * x - along * z, z: depth * z + along * x }
}

test('each Aleph portal opens from the rim of its own side only', () => {
  for (let side = 0; side < 6; side++) {
    assert.ok(alephDoor(at(side, rim), side), `rim ${side}`)
    assert.ok(alephDoor(at(side, rim - reachDistance + .01), side), `edge of reach ${side}`)
    assert.ok(alephDoor(at(side, rim, rim / Math.sqrt(3) - .01), side), `corner ${side}`)
    assert.ok(!alephDoor(at(side, rim - reachDistance - .01), side), `too far in ${side}`)
    assert.ok(!alephDoor({ x: 0, z: 0 }, side), `centre ${side}`)
    assert.ok(!alephDoor(at(side + 3, rim), side), `opposite rim ${side}`)
    assert.ok(!alephDoor(at(side + 1, rim), side), `next rim ${side}`)
    assert.ok(!alephDoor(at(side + 5, rim), side), `previous rim ${side}`)
  }
})

test('a portal\'s reach includes its exact edges and nothing past its side', () => {
  // Side 0 faces -z, so depth and offset are exact here.
  assert.ok(alephDoor({ x: 0, z: -(rim - reachDistance) }, 0), 'depth edge')
  assert.ok(alephDoor({ x: rim / Math.sqrt(3), z: -rim }, 0), 'side edge')
  for (let side = 0; side < 6; side++) {
    assert.ok(!alephDoor(at(side, rim, rim / Math.sqrt(3) + .01), side), `past corner ${side}`)
    assert.ok(!alephDoor(at(side, rim, -rim / Math.sqrt(3) - .01), side), `past other corner ${side}`)
  }
})

test('the arrival point reaches no portal', () => {
  const arrival = { x: -2.8 * 3, z: 6.4 * 3 }
  for (let side = 0; side < 6; side++) assert.ok(!alephDoor(arrival, side))
})

const clamp = (lobby: boolean, zone?: string) => (point: { x: number, z: number }) => constrain(point, lobby, zone, point)
const kept = (point: { x: number, z: number }, lobby: boolean, zone?: string) => {
  const copy = { ...point }
  clamp(lobby, zone)(copy)
  return copy.x === point.x && copy.z === point.z
}

test('a room door stop sits on its normal, in reach of the whole door, short of the threshold', () => {
  for (let side = 0; side < 6; side++) {
    const stop = roomDoorStop(side), n = at(side, 1)
    assert.ok(stop.x ** 2 + stop.z ** 2 < 49, `threshold ${side}`)
    assert.ok(Math.abs(stop.z * n.x - stop.x * n.z) < 1e-9, `normal ${side}`)
    for (const along of [-1.6, 0, 1.6]) assert.ok(within(stop, at(side, 7.94, along)), `edge ${side} ${along}`)
    assert.ok(kept(stop, false), `walls ${side}`)
  }
  assert.ok(kept(roomDoorStop(3), false, 'Escalier') && kept(roomDoorStop(0), false, 'Couloir A'))
})

test('an Aleph portal stop reaches its own portal from inside the island', () => {
  for (let side = 0; side < 6; side++) {
    assert.ok(alephDoor(alephDoorStop(side), side), `portal ${side}`)
    assert.ok(kept(alephDoorStop(side), true), `rim ${side}`)
  }
})

test('an open approach stops on the line from the player, half a metre inside reach', () => {
  const free = () => {}, target = { x: 1, z: 2 }
  const stop = approach({ x: 7, z: 10 }, target, free)!
  assert.ok(Math.abs(stop.x - 2.2) < 1e-9 && Math.abs(stop.z - 3.6) < 1e-9, `${stop.x}, ${stop.z}`)
  assert.deepEqual(approach({ x: 2, z: 2 }, target, free), { x: 2, z: 2 }, 'already in reach stays put')
  assert.deepEqual(approach(target, target, free), target, 'on the target')
})

test('an approach stops within reach where the walk may stand, or not at all', () => {
  const keeper = { x: -.95 * 3, z: .66 * 3 }
  for (const player of [{ x: 20, z: -5 }, { x: -2.8 * 3, z: 6.4 * 3 }, { x: 0, z: -20 }]) {
    const stop = approach(player, keeper, clamp(true))!
    assert.ok(within(stop, keeper) && kept(stop, true), `keeper from ${player.x}`)
  }
  const stairs = { x: -3.5, z: 4 }
  const landing = approach({ x: 3, z: 7 }, stairs, clamp(false, 'Escalier'))!
  assert.ok(within(landing, stairs) && kept(landing, false, 'Escalier'))
  const book = at(1, 7.8, 2), player = { x: -5, z: 3 }
  const reader = approach(player, book, clamp(false))!
  assert.ok(!within(player, book) && within(reader, book) && kept(reader, false))
  assert.equal(approach({ x: 0, z: 0 }, at(2, 12), clamp(false)), undefined)
})
