import type { Pose } from './geo.ts'

// Only rooms use hexadecimal slots. Passage names are local to one floor.
type Node = bigint | string
export type Exit = { to: Node, entry: number }

function layout(first: bigint) {
  const graph = new Map<Node, Map<number, Exit>>()
  function link(a: Node, side: number, b: Node, entry: number) {
    if (!graph.has(a)) graph.set(a, new Map())
    if (!graph.has(b)) graph.set(b, new Map())
    graph.get(a)!.set(side, { to: b, entry })
    graph.get(b)!.set(entry, { to: a, entry: side })
  }
  for (const [i, wing] of ['A', 'B', 'C', 'D'].entries()) {
    const hall = 'Couloir ' + wing
    const fork = 'Carrefour ' + wing
    const start = BigInt(i * 4)
    const head = start || first
    link('Atrium', [0, 1, 3, 4][i], hall, 3)
    link(hall, 0, fork, 3)
    for (let k = 0; k < 4; k++) {
      if (start + BigInt(k) >= head) link(fork, [4, 5, 1, 2][k], start + BigInt(k), 3)
    }
    // Rooms pair up on side 2; ::1 has no partner and is sealed by the renderer.
    for (const n of [start, start + 2n]) {
      if (n >= head) link(n, 2, n + 1n, 2)
    }
  }
  link('Atrium', 2, 'Escalier', 3)
  link('Atrium', 5, 'Ascenseur', 3)
  return graph
}

const origin = layout(1n)
const regular = layout(0n)
export function exits(geo: bigint, zone?: string) {
  return (geo < 16n ? origin : regular).get(zone ?? (geo & 15n))!
}

export function destination(geo: bigint, { to, entry }: Exit): Pose {
  const floor = geo & ~15n
  const yaw = (3 - entry) * Math.PI / 3
  const position = { x: 5.5 * Math.sin(yaw), z: 5.5 * Math.cos(yaw), yaw, pitch: 0 }
  // Anchor passages to the first valid GEO on this floor, never to Aleph.
  return typeof to === 'string'
    ? { ...position, geo: floor || 1n, zone: to }
    : { ...position, geo: floor + to }
}

const normals = Array.from({ length: 6 }, (_, i) => [Math.sin(i * Math.PI / 3), -Math.cos(i * Math.PI / 3)])

export function threshold({ x, z, geo, zone }: Pose) {
  for (const [side, path] of exits(geo, zone)) {
    const [nx, nz] = normals[side]
    if (x * nx + z * nz >= 7 && Math.abs(x * nz - z * nx) < 1.4) return path
  }
}

export function level(geo: bigint) {
  return (geo >> 4n) & 15n
}

export function changeFloor(pose: Pose, target: bigint): Pose {
  if (target < 0n || target > 15n || target === level(pose.geo)) return pose
  if (pose.zone !== 'Escalier' && pose.zone !== 'Ascenseur') return pose
  const delta = target - level(pose.geo)
  if (pose.zone === 'Escalier' && (delta < -1n || delta > 1n)) return pose
  const geo = (pose.geo & ~255n) | (target << 4n)
  return { ...pose, geo: geo || 1n }
}
