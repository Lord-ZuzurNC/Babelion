import assert from 'node:assert/strict'
import test from 'node:test'
import { crawl, draw, groupColors, groupPalette, H, planMatrix, position, radius, W, wallBox, wallPosition, wallRadius, wallSvg } from '../src/atlas.ts'
import { destination, exits } from '../src/circulation.ts'

test('group colours are deterministic, permuted by block of six, then repeat', () => {
  const a = groupColors('alpha', 13)
  assert.deepEqual(a, groupColors('alpha', 13))
  assert.deepEqual([...a.slice(0, 6)].sort(), [...groupPalette].sort())
  assert.deepEqual(a.slice(6, 12), a.slice(0, 6))
  assert.equal(a[12], a[0])
  const orders = new Set(['a', 'b', 'c', 'd', 'e', 'f', 'g'].map(g => groupColors(g, 6).join()))
  assert.ok(orders.size > 1)
})

test('the atlas graph is exactly what exits() provides and is fully reachable', () => {
  const key = (p: { zone?: string, geo: bigint }) => p.zone ?? (p.geo & 15n).toString(16)
  for (const floor of [0n, 0x30n]) {
    const { nodes, edges } = crawl(floor)
    const seen = new Set(edges.map(([a, b]) => a + '|' + b))
    for (const [k, pose] of nodes) {
      for (const exit of exits(pose.geo, pose.zone).values()) {
        const n = key(destination(pose.geo, exit))
        assert.ok(seen.has([k, n].sort().join('|')), k + ' -> ' + n)
        assert.ok(nodes.has(n))
      }
    }
    for (const [a, b] of edges) assert.ok(nodes.has(a) && nodes.has(b))
    assert.ok(nodes.has('Atrium'))
  }
  assert.equal(crawl(0n).nodes.has('0'), false)
  assert.equal(crawl(0x30n).nodes.has('0'), true)
})

test('plan projection maps pixel corners and the centre to the diagonal intersection', () => {
  const points = [{ x: 10, y: 20 }, { x: 110, y: 20 }, { x: 10, y: 100 }, { x: 90, y: 68 }]
  const m = planMatrix(points)
  assert.equal(m.length, 16)
  function check(x: number, y: number, target: { x: number, y: number }) {
    const w = m[3] * x + m[7] * y + m[15]
    assert.ok(Math.abs((m[0] * x + m[4] * y + m[12]) / w - target.x) < 1e-6)
    assert.ok(Math.abs((m[1] * x + m[5] * y + m[13]) / w - target.y) < 1e-6)
  }
  check(0, 0, points[0])
  check(256, 0, points[1])
  check(0, 192, points[2])
  check(256, 192, points[3])
  check(128, 96, { x: 10 + 400 / 7, y: 20 + 240 / 7 })
  // A custom box (the wall plan's 1200 x 1040) lands its far corner on the same point.
  const n = planMatrix(points, undefined, 1200, 1040)
  const w = n[3] * 1200 + n[7] * 1040 + n[15]
  assert.ok(Math.abs((n[0] * 1200 + n[4] * 1040 + n[12]) / w - 90) < 1e-6)
  assert.ok(Math.abs((n[1] * 1200 + n[5] * 1040 + n[13]) / w - 68) < 1e-6)
})

const texts = (svg: string) => [...svg.matchAll(/<text[^>]*font-size="([\d.]+)"[^>]*>([^<]*)<\/text>/g)]
  .map(([, px, s]) => ({ s, px: Number(px) }))

test('the wall slab plan is static vector art with a planet-to-floor header and large room digits', () => {
  const svg = wallSvg(0x123456789abcdef3n)
  assert.ok(svg.startsWith('<svg') && !/gradient|filter|<image|animate/.test(svg))
  const all = texts(svg)
  const header = all.find(t => t.s.includes(' · '))!
  assert.equal(header.s, '1234567 · 89ABCDEF') // planet then continent to floor, room digit left out
  assert.ok(header.px >= 14)
  for (const c of '0123456789ABCDEF') assert.ok(all.some(t => t.s === c && t.px >= 22), 'room ' + c)
  assert.equal(svg.match(/fill="#ffbf5b"/g)?.length, 1, 'one fixed Atrium highlight')
  // Only the header differs between floors and planets.
  const strip = (s: string) => s.replace(/>[0-9A-F]{7} · [0-9A-F]{8}</, '><')
  assert.equal(strip(wallSvg(0x40n)), strip(svg))
  assert.equal(strip(wallSvg(0x3n)), strip(wallSvg(0x0n))) // same floor whatever the room
  assert.ok(!wallSvg(0n).includes('>0<') && wallSvg(0x10n).includes('>0<'))
})

test('wall slab nodes stay inside the bevelled hexagon, below the header, with clear gaps', () => {
  const { cx, cy, r, inset } = wallBox
  const apothem = r * Math.sqrt(3) / 2 - inset
  for (const floor of [0n, 0x30n]) {
    const keys = [...crawl(floor).nodes.keys()]
    assert.ok(keys.every(k => wallPosition(k)), 'every place is drawn')
    for (const [i, a] of keys.entries()) {
      const [x, y] = wallPosition(a)!, ra = wallRadius(a)
      const dx = Math.abs(x - cx), dy = Math.abs(y - cy)
      assert.ok(dy <= apothem - ra + 1e-9 && dx * Math.sqrt(3) / 2 + dy / 2 <= apothem - ra + 1e-9, a)
      assert.ok(y - ra >= 40, a + ' under header')
      for (const b of keys.slice(i + 1)) {
        const [u, v] = wallPosition(b)!
        assert.ok(Math.hypot(x - u, y - v) >= ra + wallRadius(b) + 3 - 1e-9, a + ' / ' + b)
      }
    }
  }
})

test('plan nodes keep clear gaps and stay inside the board below the address', () => {
  const keys = [...crawl(0x30n).nodes.keys()].filter(k => position(k))
  assert.ok(keys.length >= 16 + 8 + 3)
  for (const [i, a] of keys.entries()) {
    const [x, y] = position(a)!, r = radius(a)
    assert.ok(x - r >= 4 && x + r <= W - 4 && y - r >= 22 && y + r <= H - 3, a)
    for (const b of keys.slice(i + 1)) {
      const [u, v] = position(b)!
      assert.ok(Math.hypot(x - u, y - v) >= r + radius(b) + 3, a + ' / ' + b)
    }
  }
})

test('the dialog plan is drawn at high density with real type for the address and every label', () => {
  const S = 4
  const texts: { s: string, px: number }[] = []
  let scale = 0
  const target: any = {
    canvas: { width: W * S, height: H * S }, font: '',
    setTransform(a: number) { scale = a },
    fillText(s: string) { texts.push({ s, px: Number(/(\d+)px/.exec(target.font)![1]) * scale }) }
  }
  const ctx = new Proxy(target, { get: (o, k) => k in o ? o[k] : () => {} })
  draw(ctx, { geo: 0x30n, zone: 'Atrium', x: 0, z: 0, yaw: 0, pitch: 0 }, [])
  assert.equal(scale, S)
  assert.ok(texts.some(t => t.s.includes(' · ') && t.px >= 48), 'address')
  for (const c of '0123456789ABCDEF') assert.ok(texts.some(t => t.s === c && t.px >= 48), 'room ' + c)
  // Room A-D, its corridor and its crossing: the smallest corridor letter is still 40 device px.
  for (const c of 'ABCD') assert.equal(texts.filter(t => t.s === c && t.px >= 40).length, 3, 'wing ' + c)
})
