const maxGeo = 0xffffffffffffffffn
const dottedDigits = /^[0-9a-f](?:\.[0-9a-f])*$/i

type Address = { kind: 'path', path: string } | { kind: 'geo', geo: bigint }

export function parseGeo(input: string): Address | null {
  if (!input || input.length > 31) return null
  const parts = input.split('::')
  if (parts.length > 2 || parts.some(part => part && !dottedDigits.test(part))) return null

  const [left, right] = parts
  const prefix = left.replaceAll('.', '')
  if (right === undefined) {
    if (prefix.length < 16) return { kind: 'path', path: left.toLowerCase() }
    return { kind: 'geo', geo: BigInt('0x' + prefix) }
  }
  const suffix = right.replaceAll('.', '')
  const zeros = 16 - prefix.length - suffix.length
  if (zeros < 1) return null
  return { kind: 'geo', geo: BigInt('0x' + prefix + '0'.repeat(zeros) + suffix) }
}

export function formatGeo(geo: bigint): string {
  if (geo < 0n || geo > maxGeo) throw new RangeError('GEO must fit in 64 unsigned bits')
  const digits = geo.toString(16).padStart(16, '0')
  let start = 0
  let length = 0
  for (const match of digits.matchAll(/0+/g)) {
    if (match[0].length > length) {
      start = match.index
      length = match[0].length
    }
  }
  if (!length) return [...digits].join('.')
  return [...digits.slice(0, start)].join('.') + '::' + [...digits.slice(start + length)].join('.')
}

export type Pose = { geo: bigint, x: number, z: number, yaw: number, pitch: number }
export type State = { current: Pose, last: Pose | null }

export function travel(state: State, target: bigint | '~'): State {
  const { current, last } = state
  const destination = target === '~' ? last : { geo: target, x: 0, z: 0, yaw: 0, pitch: 0 }
  if (!destination || destination.geo < 0n || destination.geo > maxGeo) return state
  if (destination.geo === 0n && current.geo === 0n) return state
  return { current: { ...destination }, last: current.geo === 0n ? last : { ...current } }
}

export function randomGeo(): bigint {
  const bytes = new Uint8Array(8)
  const view = new DataView(bytes.buffer)
  while (true) {
    crypto.getRandomValues(bytes)
    const geo = view.getBigUint64(0)
    if (geo !== 0n) return geo
  }
}

// A floor is a chain of rooms. Both ends lead back to the lobby.
export function adjacent(geo: bigint, forward: boolean): bigint {
  const room = geo & 15n
  if (forward) return room === 15n ? 0n : geo + 1n
  return room === 0n ? 0n : geo - 1n
}
