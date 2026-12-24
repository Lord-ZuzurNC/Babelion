import { validKeys } from './bindings.ts'
import { destination, exits } from './circulation.ts'
import { colors, options, shapes } from './comfort.ts'
import { formatGeo, parseGeo, type Pose } from './geo.ts'
import { names } from './i18n.ts'
import { page, replace } from './notebook.ts'
import { validRoom, type Entry } from './places.ts'
import { healthURL } from './server.ts'
import { steps } from './tour.ts'

// Save file, version 1:
// { version: 1, settings: { language?, comfort?, keys?, server?, guide? }, recent: Entry[], stars: Entry[],
//   location: { geo: canonical GEO string, zone?: passage name } }
// Every key is whitelisted. An absent setting means "default" and is removed on import.
// Limits: 64 recent entries and 4 MiB of UTF-8 for the whole file. Stars are bounded by the file size only.

const stored = { language: 'babelion.language', comfort: 'babelion.comfort', keys: 'babelion.keys',
  server: 'babelion.server', guide: 'babelion.guide' }
type Setting = keyof typeof stored
const arrival = 'babelion.arrival'
const maxBytes = 1 << 22

type Check = (value: unknown) => boolean
const one = (...values: unknown[]): Check => value => values.includes(value)
const flag: Check = value => typeof value === 'boolean'
const comfort: Record<string, Check> = {
  ...Object.fromEntries(Object.entries(options).map(([name, values]) => [name, one(...values)])),
  invertX: flag, invertY: flag, outline: flag, shape: one(...shapes), color: one(...Object.keys(colors)),
}

function fail(): never {
  throw Error('Invalid save')
}

function record(value: unknown, keys: string[]) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail()
  if (Object.keys(value).some(key => !keys.includes(key))) fail()
  return value as Record<string, unknown>
}

function holds(check: () => unknown) {
  try { return !!check() } catch { return false }
}

const isZone: Check = value => typeof value === 'string' && !!exits(1n, value)

const checks: Record<Setting, Check> = {
  language: value => typeof value === 'string' && Object.hasOwn(names, value),
  comfort: value => holds(() => Object.entries(record(value, Object.keys(comfort))).every(([key, item]) => comfort[key](item))),
  keys: value => typeof value === 'string' && validKeys(value),
  // Only a bare http(s) origin, exactly as server.ts stores it: no credentials, path, query or fragment.
  server: value => holds(() => typeof value === 'string' && value.length <= 255 && healthURL(value).origin === value),
  guide: value => holds(() => {
    const { step, paused, entry } = record(value, ['step', 'paused', 'entry'])
    return (steps as readonly unknown[]).includes(step) && flag(paused) && (entry === undefined || isZone(entry))
  }),
}

function list(value: unknown, max = Infinity): Entry[] {
  if (!Array.isArray(value) || value.length > max) fail()
  const seen = new Set<string>()
  return value.map(item => {
    const { address, name } = record(item, ['address', 'name'])
    if (!validRoom(address) || typeof name !== 'string' || name.length > 64 || seen.has(address)) fail()
    seen.add(address)
    return { address, name }
  })
}

// A passage is anchored to the first valid GEO of its floor, as circulation.ts does.
function place(value: unknown): Pick<Pose, 'geo' | 'zone'> {
  const { geo, zone } = record(value, ['geo', 'zone'])
  const parsed = typeof geo === 'string' ? parseGeo(geo) : null
  if (parsed?.kind !== 'geo' || formatGeo(parsed.geo) !== geo) fail()
  if (zone === undefined) return { geo: parsed.geo }
  if (!isZone(zone) || parsed.geo !== ((parsed.geo & ~15n) || 1n)) fail()
  return { geo: parsed.geo, zone: zone as string }
}

export function parseSave(text: string) {
  // The limit is on the UTF-8 file, as portability.ts checks it. A string is never longer in characters than in bytes.
  if (typeof text !== 'string' || text.length > maxBytes || new TextEncoder().encode(text).length > maxBytes) fail()
  let data: unknown
  try { data = JSON.parse(text) } catch { fail() }
  const { version, settings, recent, stars, location } = record(data, ['version', 'settings', 'recent', 'stars', 'location'])
  if (version !== 1) fail()
  const chosen = record(settings, Object.keys(stored))
  for (const [name, value] of Object.entries(chosen)) if (!checks[name as Setting](value)) fail()
  const { geo, zone } = place(location)
  return {
    settings: chosen as { language?: string, comfort?: Record<string, unknown>, keys?: string, server?: string, guide?: Record<string, unknown> },
    recent: list(recent, 64),
    stars: list(stars),
    location: { geo: formatGeo(geo), zone },
  }
}

// currentComfort, when given, wins over the stored comfort: the panel may not have saved it yet.
export async function exportSave(pose: Pose, currentComfort?: Record<string, unknown>): Promise<string> {
  const settings: Record<string, unknown> = {}
  for (const name of Object.keys(stored) as Setting[]) {
    let value: unknown = currentComfort
    if (name !== 'comfort' || !currentComfort) {
      const raw = localStorage.getItem(stored[name])
      if (raw === null) continue
      value = raw
      if (name === 'comfort' || name === 'guide') {
        try { value = JSON.parse(raw) } catch { continue }
      }
    }
    // Older comfort saves carry keys the app already ignores; the file keeps only what it still reads.
    if (name === 'comfort' && value && typeof value === 'object') {
      value = Object.fromEntries(Object.entries(value).filter(([key, item]) => Object.hasOwn(comfort, key) && comfort[key](item)))
    }
    if (checks[name](value)) settings[name] = value
  }
  const lists: Entry[][] = []
  for (const key of ['recent', 'stars'] as const) {
    lists.push((await page(key)).entries.map(({ address, name }) => ({ address, name })))
  }
  // changeFloor can leave a room slot under a passage (0x11 on the stairs); place() wants the floor anchor.
  const geo = pose.zone === undefined ? pose.geo : (pose.geo & ~15n) || 1n
  const text = JSON.stringify({ version: 1, settings, recent: lists[0], stars: lists[1],
    location: { geo: formatGeo(geo), zone: pose.zone } }, null, 2)
  // Refuse here, not on the other device, a file that would not import back: over 4 MiB, or not valid.
  parseSave(text)
  return text
}

export async function importSave(text: string): Promise<void> {
  const save = parseSave(text)
  const next: [string, string | null][] = [[arrival, JSON.stringify(save.location)]]
  for (const name of Object.keys(stored) as Setting[]) {
    const value = save.settings[name]
    next.push([stored[name], value === undefined ? null : typeof value === 'string' ? value : JSON.stringify(value)])
  }
  // Reading first: if storage cannot be read, nothing has been changed yet.
  const before = next.map(([key]): [string, string | null] => [key, localStorage.getItem(key)])
  const write = ([key, value]: [string, string | null]) => value === null ? localStorage.removeItem(key) : localStorage.setItem(key, value)
  try {
    next.forEach(write)
    await replace({ recent: save.recent, stars: save.stars })
  } catch (error) {
    for (const pair of before) {
      try { write(pair) } catch { /* Restore the other keys anyway. */ }
    }
    throw error
  }
}

// The imported location is used once, at the next start: a safe spawn inside the place, not the exact spot.
export function takeArrival(): Pose | undefined {
  try {
    const raw = localStorage.getItem(arrival)
    if (raw === null) return
    localStorage.removeItem(arrival)
    const { geo, zone } = place(JSON.parse(raw))
    // Every room and passage has a door on side 3; Aleph has its own arrival in main.ts.
    return geo ? destination(geo, { to: zone ?? (geo & 15n), entry: 3 }) : { geo, x: 0, z: 0, yaw: 0, pitch: 0 }
  } catch { /* An unreadable location must never block the start. */ }
}
