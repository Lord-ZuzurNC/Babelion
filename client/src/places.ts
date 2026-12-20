import { formatGeo, parseGeo, type Pose } from './geo.ts'

export function roomAddress({ geo, zone }: Pose) {
  return zone || geo === 0n ? undefined : formatGeo(geo)
}

export function validRoom(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const parsed = parseGeo(value)
  return parsed?.kind === 'geo' && parsed.geo !== 0n && formatGeo(parsed.geo) === value
}

export type Entry = { address: string, name: string }

export function recent(entries: Entry[], address: string) {
  return [{ address, name: '' }, ...entries.filter(item => item.address !== address)].slice(0, 64)
}
