import { islandApothem } from './aleph.ts'

type Point = { x: number, z: number }

// Arm's length on the ground plane, in metres. The player keeps human size in Aleph too.
export const reachDistance = 2.5

export function within(player: Point, target: Point, limit = reachDistance) {
  return Math.hypot(target.x - player.x, target.z - player.z) <= limit
}

// Side i faces this way, as scene.ts, controls.ts and circulation.ts orient it.
const normal = (side: number) => ({ x: Math.sin(side * Math.PI / 3), z: -Math.cos(side * Math.PI / 3) })
const rim = islandApothem - .3

// Aleph portals float beyond the island: reach one from the rim of its own side.
export function alephDoor(player: Point, side: number, limit = reachDistance) {
  const { x, z } = normal(side)
  return player.x * x + player.z * z >= rim - limit && Math.abs(player.z * x - player.x * z) <= rim / Math.sqrt(3)
}

// Where a walk toward a distant target stops. A room door: on its normal, short of the threshold at depth 7.
export function roomDoorStop(side: number) {
  const { x, z } = normal(side)
  return { x: 6.5 * x, z: 6.5 * z }
}

// An Aleph portal: in front of it, a step inside the rim.
export function alephDoorStop(side: number) {
  const { x, z } = normal(side)
  return { x: (rim - 1) * x, z: (rim - 1) * z }
}

// Anything else: short of it on the way from the player, clamped like the walk; else the nearest allowed point, if in reach.
export function approach(player: Point, target: Point, clamp: (point: Point) => void, limit = reachDistance) {
  const k = Math.min(1, (limit - .5) / (Math.hypot(player.x - target.x, player.z - target.z) || 1))
  for (const stop of [{ x: target.x + (player.x - target.x) * k, z: target.z + (player.z - target.z) * k }, { x: target.x, z: target.z }]) {
    clamp(stop)
    if (within(stop, target, limit)) return stop
  }
}
