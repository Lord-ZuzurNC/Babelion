import test from 'node:test'
import assert from 'node:assert/strict'
import { formatGeo } from '../src/geo.ts'

const store = new Map<string, string>()
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
  getItem: (key: string) => store.get(key) ?? null,
  setItem: (key: string, value: string) => { store.set(key, value) },
  removeItem: (key: string) => { store.delete(key) },
} })
const { exportSave, importSave, parseSave } = await import('../src/save.ts')
const { page } = await import('../src/notebook.ts')

const at = (geo: bigint, zone?: string) => ({ geo, zone, x: 0, z: 0, yaw: 0, pitch: 0 })
const file = (settings: object) => JSON.stringify({ version: 1, settings, recent: [], stars: [], location: { geo: formatGeo(1n) } })

test('a passage exports on its floor anchor, a room keeps its slot', async () => {
  for (const [geo, zone, saved] of [
    [0x11n, 'Escalier', 0x10n], [0x1f3n, 'Ascenseur', 0x1f0n], [0x1n, 'Escalier', 0x1n], [0x5n, 'Atrium', 0x1n],
    [0x11n, undefined, 0x11n],
  ] as const) {
    assert.deepEqual(parseSave(await exportSave(at(geo, zone))).location, { geo: formatGeo(saved), zone })
  }
})

test('the current comfort wins over the stored one and is not written', async () => {
  const stored = JSON.stringify({ fov: 90, shape: 'Dot' })
  store.set('babelion.comfort', stored)
  assert.deepEqual(parseSave(await exportSave(at(1n))).settings.comfort, { fov: 90, shape: 'Dot' })
  const save = parseSave(await exportSave(at(1n), { fov: 60, color: 'Cyan', direct: true, x: 33 }))
  assert.deepEqual(save.settings.comfort, { fov: 60, color: 'Cyan' })
  assert.equal(store.get('babelion.comfort'), stored)
  store.clear()
  assert.deepEqual(parseSave(await exportSave(at(1n), { motion: 'off' })).settings.comfort, { motion: 'off' })
  assert.equal(store.size, 0)
})

test('settings are checked with the lists and key rules of the app', () => {
  const valid = [{ keys: 'z/w,q/a,s,d,shift' }, { keys: 'e,q/a,s,d,r' },
    { comfort: { x: 200, shape: 'Cross', outline: false } }, { guide: { step: 'origin', paused: false } }]
  const invalid = [{ keys: 'w,q/a,s,d' }, { keys: 'a,q/a,s,d,shift' }, { keys: 'z/w,q/a,s,d,arrowup' },
    { keys: 'q/a,q/a,s,d,shift' }, { comfort: { x: 33 } }, { comfort: { shape: 'Star' } }, { comfort: { outline: 1 } },
    { comfort: { direct: true } }, { guide: { step: 'nope', paused: false } }]
  for (const settings of valid) assert.ok(parseSave(file(settings)))
  for (const settings of invalid) assert.throws(() => parseSave(file(settings)), /Invalid save/)
})

const limit = 4 * 1024 * 1024
const bytes = (text: string) => new TextEncoder().encode(text).length
const save = (parts: object = {}) => JSON.stringify({ version: 1, settings: {}, recent: [], stars: [], location: { geo: formatGeo(1n) }, ...parts })
const refused = (text: unknown) => assert.throws(() => parseSave(text as string), /Invalid save/, String(text).slice(0, 120))
const entries = (count: number, name = '') => Array.from({ length: count }, (_, i) => ({ address: formatGeo(BigInt(i + 1)), name }))

test('anything that is not a whole version 1 save object is refused', () => {
  assert.ok(parseSave(save()))
  for (const text of ['', ' ', '{', '{"version":1,', 'null', 'true', '1', '"save"', '[]', '[1]', 'undefined', "{'version':1}",
    save().slice(0, -1), save() + '}', undefined, null, 1, {}, JSON.parse(save())]) refused(text)
  // A missing or unknown field is refused, never defaulted or ignored.
  for (const field of ['version', 'settings', 'recent', 'stars', 'location']) refused(save({ [field]: undefined }))
  for (const parts of [{ extra: 1 }, { settings: null }, { settings: [] }, { settings: { theme: 'dark' } }, { recent: {} },
    { stars: 'none' }, { location: null }, { location: [] }, { location: {} }, { location: { geo: formatGeo(1n), x: 0 } },
    { stars: [null] }, { stars: [['::1', '']] }, { stars: [{ address: '::1' }] }, { stars: [{ address: '::1', name: 1 }] },
    { stars: [{ address: '::1', name: '', note: '' }] }, { stars: [{ address: '::1', name: 'x'.repeat(65) }] }]) refused(save(parts))
  assert.ok(parseSave(save({ stars: [{ address: '::1', name: 'x'.repeat(64) }] })))
})

test('only version 1 is read: a future or malformed version is refused', () => {
  for (const version of [2, 1.5, 0, -1, 99, '1', '1.0', true, null, [1], { major: 1 }]) refused(save({ version }))
  refused('{"version":1e999,"settings":{},"recent":[],"stars":[],"location":{"geo":"::1"}}')
})

test('a GEO must be written in its canonical form', () => {
  assert.equal(formatGeo(1n), '::1')
  const loose = ['0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.1', '::0.1', '0::1', '::A', '::1 ', ' ::1', '1', 'a.b', '', ':::1', '::g',
    '::1::', '0x1', 1, null, ['::1'], { geo: '::1' }]
  for (const geo of loose) {
    refused(save({ location: { geo } }))
    refused(save({ stars: [{ address: geo, name: '' }] }))
    refused(save({ recent: [{ address: geo, name: '' }] }))
  }
  for (const geo of [1n, 0xan, 0x10n, 0xffffffffffffffffn, 0x1000000000000000n]) {
    const address = formatGeo(geo)
    const parsed = parseSave(save({ location: { geo: address }, stars: [{ address, name: 'a' }], recent: [{ address, name: '' }] }))
    assert.deepEqual(parsed, { settings: {}, recent: [{ address, name: '' }], stars: [{ address, name: 'a' }], location: { geo: address, zone: undefined } })
  }
  // Aleph is a location, never a room of a list.
  assert.equal(parseSave(save({ location: { geo: '::' } })).location.geo, '::')
  refused(save({ stars: [{ address: '::', name: '' }] }))
})

test('a zone must be a passage name on the anchor of its floor', () => {
  for (const zone of ['Atrium', 'Escalier', 'Ascenseur', 'Couloir A', 'Carrefour D']) {
    for (const geo of [1n, 0x10n, 0x1f0n]) {
      assert.deepEqual(parseSave(save({ location: { geo: formatGeo(geo), zone } })).location, { geo: formatGeo(geo), zone })
    }
    assert.ok(parseSave(file({ guide: { step: 'origin', paused: true, entry: zone } })))
  }
  for (const zone of ['Cave', '', 'atrium', 'Atrium ', 'Couloir E', '1', 'constructor', '__proto__', 1, 0, null, true, ['Atrium'], {}]) {
    refused(save({ location: { geo: formatGeo(1n), zone } }))
    refused(file({ guide: { step: 'origin', paused: true, entry: zone } }))
  }
  // A real passage, but on a room slot or in Aleph.
  for (const geo of [0x11n, 0x5n, 0x1f3n, 0n, 0x2n]) refused(save({ location: { geo: formatGeo(geo), zone: 'Escalier' } }))
})

test('lists refuse duplicates; recent stops at 64, stars only at the file size', () => {
  const twice = [{ address: '::1', name: 'a' }, { address: '::2', name: '' }, { address: '::1', name: 'b' }]
  refused(save({ stars: twice }))
  refused(save({ recent: twice }))
  refused(save({ stars: [twice[0], twice[0]] }))
  // The same room may be both recent and starred.
  const both = parseSave(save({ recent: twice.slice(0, 2), stars: twice.slice(0, 2) }))
  assert.deepEqual(both.recent, both.stars)
  assert.equal(parseSave(save({ recent: entries(64) })).recent.length, 64)
  refused(save({ recent: entries(65) }))
  assert.equal(parseSave(save({ stars: entries(4096) })).stars.length, 4096)
  assert.equal(parseSave(save({ stars: entries(4097) })).stars.length, 4097)
  assert.equal(parseSave(save({ stars: entries(20000) })).stars.length, 20000)
})

test('the server is a bare http(s) origin: no credentials, path, query or fragment', () => {
  for (const server of ['https://example.com', 'http://localhost:8080', 'http://127.0.0.1:3000', 'https://[::1]:8443']) {
    assert.equal(parseSave(file({ server })).settings.server, server)
  }
  for (const server of ['https://user:pass@example.com', 'https://user@example.com', 'https://:pass@example.com',
    'http://admin:admin@localhost:8080', 'https://example.com@evil.example', 'https://user:pass@example.com/',
    'https://example.com/', 'https://example.com/health', 'https://example.com?a=1', 'https://example.com#a',
    'HTTPS://example.com', 'https://EXAMPLE.com', 'https://example.com:443', ' https://example.com', 'example.com',
    '//example.com', 'ftp://example.com', 'file:///etc/passwd', 'javascript:alert(1)', 'data:text/html,x', '',
    'https://' + 'a'.repeat(250) + '.com', 1, null, ['https://example.com'], { origin: 'https://example.com' }]) {
    refused(file({ server }))
  }
})

test('prototype keys are refused everywhere and pollute nothing', () => {
  // JSON.parse makes "__proto__" an own key, which JSON.stringify writes back: the file really carries it.
  const evil = JSON.parse('{"__proto__":{"polluted":true}}')
  assert.ok(Object.hasOwn(evil, '__proto__'))
  const texts = [
    '{"__proto__":{"polluted":true},"version":1,"settings":{},"recent":[],"stars":[],"location":{"geo":"::1"}}',
    '{"__proto__":{"version":1,"settings":{},"recent":[],"stars":[],"location":{"geo":"::1"}}}',
    save({ settings: evil }), file({ comfort: evil }), file({ guide: { step: 'origin', paused: false, ...evil } }),
    save({ location: { geo: '::1', ...evil } }), save({ stars: [{ address: '::1', name: '', ...evil }] }),
    save({ recent: [evil] }), save({ location: evil }),
  ]
  for (const text of texts) {
    assert.match(text, /"__proto__"/)
    refused(text)
  }
  for (const key of ['constructor', 'prototype', 'toString', 'hasOwnProperty', 'valueOf']) {
    refused(save({ [key]: {} }))
    refused(save({ settings: { [key]: {} } }))
    refused(file({ comfort: { [key]: true } }))
    refused(file({ comfort: { color: key } }))
    refused(file({ comfort: { shape: key } }))
    refused(file({ language: key }))
    refused(file({ guide: { step: key, paused: false } }))
    refused(save({ location: { geo: '::1', [key]: 1 } }))
    refused(save({ location: { geo: '::1', zone: key } }))
  }
  refused(file({ language: '__proto__' }))
  refused(file({ comfort: { color: '__proto__' } }))
  refused(file({ comfort: { constructor: { prototype: { polluted: true } } } }))
  assert.equal(({} as Record<string, unknown>).polluted, undefined)
  assert.equal(Object.hasOwn(Object.prototype, 'polluted'), false)
  // An accepted save is plain data: nothing inherited sneaks in.
  const kept = parseSave(save({ stars: [{ address: '::1', name: '__proto__' }] }))
  assert.deepEqual(kept.stars, [{ address: '::1', name: '__proto__' }])
  assert.equal(Object.getPrototypeOf(kept.stars[0]), Object.prototype)
})

test('the 4 MiB limit counts UTF-8 bytes, not characters', () => {
  const small = save({ stars: entries(5000, 'é'.repeat(64)) })
  const exact = small + ' '.repeat(limit - bytes(small))
  assert.equal(bytes(exact), limit)
  assert.ok(exact.length < limit)
  assert.equal(parseSave(exact).stars.length, 5000)
  refused(exact + ' ')
  refused(exact.slice(0, -1) + 'é')
  // Under the limit in characters, over it in bytes.
  const wide = save({ stars: entries(19000, '漢'.repeat(64)) })
  assert.ok(wide.length < limit / 2)
  assert.ok(bytes(wide) > limit)
  refused(wide)
  refused(' '.repeat(limit + 1))
  assert.equal(parseSave(save({ stars: entries(19000, 'x'.repeat(64)) })).stars.length, 19000)
})

test('an export keeps more than 4096 stars but never writes a file over 4 MiB', async () => {
  try {
    const many = entries(5000, '漢'.repeat(64))
    await page('stars', () => many)
    const text = await exportSave(at(1n))
    assert.ok(bytes(text) <= limit)
    assert.deepEqual(parseSave(text).stars, many)

    // Short of the limit in characters is not enough.
    const heavy = entries(19000, '漢'.repeat(64))
    const written = JSON.stringify({ version: 1, settings: {}, recent: [], stars: heavy, location: { geo: '::1' } }, null, 2)
    assert.ok(written.length < limit && bytes(written) > limit)
    await page('stars', () => heavy)
    await assert.rejects(exportSave(at(1n)), /Invalid save/)

    // A history the app could not have written is not exported either.
    await page('stars', () => [])
    await page('recent', () => entries(65))
    await assert.rejects(exportSave(at(1n)), /Invalid save/)
    await page('recent', () => entries(64))
    assert.equal(parseSave(await exportSave(at(1n))).recent.length, 64)
  } finally {
    await page('stars', () => [])
    await page('recent', () => [])
  }
})

test('a valid import is rolled back when IndexedDB is unavailable', async () => {
  assert.equal('indexedDB' in globalThis, false)
  store.clear()
  const before: [string, string][] = [['babelion.language', 'fr'], ['babelion.comfort', JSON.stringify({ fov: 90, shape: 'Dot' })],
    ['babelion.keys', 'z/w,q/a,s,d,shift'], ['babelion.arrival', JSON.stringify({ geo: '::2' })], ['other.app', 'kept']]
  for (const [key, value] of before) store.set(key, value)
  const incoming = save({
    settings: { language: 'en', comfort: { fov: 60 }, server: 'https://example.com', guide: { step: 'origin', paused: true } },
    recent: entries(2), stars: entries(3, 'star'), location: { geo: formatGeo(0x10n), zone: 'Escalier' },
  })
  assert.ok(parseSave(incoming))

  const written: string[] = []
  const removed: string[] = []
  const { setItem, removeItem } = localStorage
  const spy = () => {
    localStorage.setItem = (key, value) => { written.push(key); setItem(key, value) }
    localStorage.removeItem = key => { removed.push(key); removeItem(key) }
  }
  spy()
  try {
    await assert.rejects(importSave(incoming), /Storage unavailable/)
  } finally {
    Object.assign(localStorage, { setItem, removeItem })
  }
  // The settings were really written, then put back: this is a rollback, not an early refusal.
  for (const key of ['babelion.arrival', 'babelion.language', 'babelion.comfort', 'babelion.server', 'babelion.guide']) {
    assert.ok(written.includes(key), key)
  }
  assert.ok(removed.includes('babelion.keys'))
  assert.deepEqual([...store].sort(), [...before].sort())
  assert.equal(store.has('babelion.server'), false)
  assert.equal(store.has('babelion.guide'), false)
  assert.deepEqual((await page('recent')).entries, [])
  assert.deepEqual((await page('stars')).entries, [])

  // An invalid file is refused before anything is written.
  written.length = removed.length = 0
  spy()
  try {
    await assert.rejects(importSave(save({ version: 2 })), /Invalid save/)
    await assert.rejects(importSave('{'), /Invalid save/)
  } finally {
    Object.assign(localStorage, { setItem, removeItem })
  }
  assert.deepEqual([written, removed], [[], []])
  assert.deepEqual([...store].sort(), [...before].sort())
  store.clear()
})
